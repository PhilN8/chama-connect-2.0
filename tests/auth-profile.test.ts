import { describe, expect, inject, it } from 'vitest'

const baseUrl = inject('baseUrl')

type Json = Record<string, any>
type HttpResult = {
  status: number
  body: Json | null
  text: string
}

class CookieJar {
  cookies = new Map<string, string>()
  rawSetCookie = ''

  async fetch(path: string, init: RequestInit = {}): Promise<HttpResult> {
    const headers = new Headers(init.headers)
    if (this.cookies.size > 0) {
      headers.set(
        'cookie',
        [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; '),
      )
    }
    if (init.body) headers.set('content-type', 'application/json')
    const res = await fetch(`${baseUrl}${path}`, { ...init, headers })
    const setCookies = res.headers.getSetCookie()
    if (setCookies.length > 0) this.rawSetCookie = setCookies.join(', ')
    for (const c of setCookies) {
      const [pair] = c.split(';')
      const idx = pair.indexOf('=')
      if (idx > 0) {
        const value = pair.slice(idx + 1)
        if (value) this.cookies.set(pair.slice(0, idx), value)
        else this.cookies.delete(pair.slice(0, idx))
      }
    }
    const text = await res.text()
    let body: Json | null = null
    try {
      body = JSON.parse(text)
    } catch {
      body = null
    }
    return { status: res.status, body, text }
  }

  post(path: string, data: unknown) {
    return this.fetch(path, { method: 'POST', body: JSON.stringify(data) })
  }
  put(path: string, data: unknown) {
    return this.fetch(path, { method: 'PUT', body: JSON.stringify(data) })
  }
  get(path: string) {
    return this.fetch(path, { method: 'GET' })
  }
}

let seq = 0
function uniqueEmail() {
  seq += 1
  return `user${Date.now()}-${seq}@example.com`
}

function expectClientError(res: HttpResult, status: number) {
  expect(res.status).toBe(status)
  expect(Object.keys(res.body ?? {})).toEqual(['error'])
  expect(typeof res.body?.error).toBe('string')
  expect(res.body?.error.length).toBeGreaterThan(0)
}

async function signUp(
  jar: CookieJar,
  overrides: Record<string, unknown> = {},
): Promise<HttpResult> {
  seq += 1
  return jar.post('/api/auth/sign-up/email', {
    name: `User ${seq}`,
    email: uniqueEmail(),
    phoneNumber: `+2547${String(10000000 + seq).slice(-8)}`,
    password: 'Password@123',
    ...overrides,
  })
}

describe('auth & profile (ticket 01)', () => {
  it('rejects signup without a phone number', async () => {
    const res = await new CookieJar().post('/api/auth/sign-up/email', {
      name: 'No Phone',
      email: uniqueEmail(),
      password: 'Password@123',
    })
    expectClientError(res, 400)
  })

  it('rejects signup with an invalid Kenyan phone number', async () => {
    const res = await signUp(new CookieJar(), { phoneNumber: '12345' })
    expectClientError(res, 400)
  })

  it.each([
    ['name', { name: undefined }],
    ['email', { email: undefined }],
    ['password', { password: undefined }],
  ])('rejects signup missing %s', async (_field, overrides) => {
    const res = await signUp(new CookieJar(), overrides)
    expectClientError(res, 400)
  })

  it('signs up with a Kenyan phone, sets a secure session cookie, and persists the session', async () => {
    const jar = new CookieJar()
    const email = uniqueEmail()
    const res = await signUp(jar, {
      name: 'Wanjiru Kamau',
      email,
      phoneNumber: '0712345678',
    })
    expect(res.status).toBe(200)
    expect(jar.rawSetCookie.toLowerCase()).toContain('httponly')
    expect(jar.rawSetCookie.toLowerCase()).toContain('samesite=lax')

    const session = await jar.get('/api/auth/get-session')
    expect(session.status).toBe(200)
    expect(session.body?.user?.email).toBe(email)
    expect(session.body?.user?.name).toBe('Wanjiru Kamau')
    expect(session.body?.user?.phoneNumber).toBe('+254712345678')
    expect(session.body?.user?.createdAt).toBeTruthy()
  })

  it('rejects a duplicate email signup with the uniform error shape and pinned status', async () => {
    const email = uniqueEmail()
    const first = await signUp(new CookieJar(), { email })
    expect(first.status).toBe(200)

    const dup = await signUp(new CookieJar(), { email })
    expectClientError(dup, 422)
  })

  it('requires authentication for profile updates', async () => {
    const res = await new CookieJar().put('/api/profile/update', {
      name: 'Nope',
    })
    expectClientError(res, 401)
  })

  it('requires authentication for password changes', async () => {
    const res = await new CookieJar().put('/api/profile/change-password', {
      currentPassword: 'Password@123',
      newPassword: 'NewPassword@12',
    })
    expectClientError(res, 401)
  })

  it('updates only the caller profile, ignoring attempts to target another user', async () => {
    const jarA = new CookieJar()
    const emailA = uniqueEmail()
    await signUp(jarA, {
      name: 'User A',
      email: emailA,
      phoneNumber: '+254711111111',
    })
    const jarB = new CookieJar()
    await signUp(jarB, { name: 'User B', phoneNumber: '+254722222222' })
    const userBId = (await jarB.get('/api/auth/get-session')).body?.user?.id

    const upd = await jarA.put('/api/profile/update', {
      name: 'User A Renamed',
      phoneNumber: '0798765432',
      // attack payload: target B and change A's email identity
      id: userBId,
      userId: userBId,
      email: 'hijacked@example.com',
    })
    expect(upd.status).toBe(200)
    expect(upd.body?.user?.name).toBe('User A Renamed')
    expect(upd.body?.user?.phoneNumber).toBe('+254798765432')
    expect(upd.body?.user?.email).toBe(emailA)

    const sessionB = await jarB.get('/api/auth/get-session')
    expect(sessionB.body?.user?.name).toBe('User B')
    expect(sessionB.body?.user?.phoneNumber).toBe('+254722222222')
  })

  it('rejects a profile update with an invalid phone number', async () => {
    const jar = new CookieJar()
    await signUp(jar)
    const res = await jar.put('/api/profile/update', { phoneNumber: '999' })
    expectClientError(res, 400)
  })

  it('changes password only with the correct current password, and the new password logs in', async () => {
    const jar = new CookieJar()
    const email = uniqueEmail()
    await signUp(jar, { email, password: 'OldPassword@1' })

    const wrong = await jar.put('/api/profile/change-password', {
      currentPassword: 'NotThePassword@1',
      newPassword: 'NewPassword@12',
    })
    expectClientError(wrong, 401)

    const right = await jar.put('/api/profile/change-password', {
      currentPassword: 'OldPassword@1',
      newPassword: 'NewPassword@12',
    })
    expect(right.status).toBe(200)

    const oldLogin = await new CookieJar().post('/api/auth/sign-in/email', {
      email,
      password: 'OldPassword@1',
    })
    expectClientError(oldLogin, 401)

    const newLogin = await new CookieJar().post('/api/auth/sign-in/email', {
      email,
      password: 'NewPassword@12',
    })
    expect(newLogin.status).toBe(200)
  })

  it('ends the session on logout', async () => {
    const jar = new CookieJar()
    await signUp(jar, { name: 'Logout User' })
    const before = await jar.get('/api/auth/get-session')
    expect(before.body?.user).toBeTruthy()

    const out = await jar.post('/api/auth/sign-out', {})
    expect(out.status).toBe(200)

    const after = await jar.get('/api/auth/get-session')
    expect(after.body?.user).toBeFalsy()
  })

  it('walks one user through signup → logout → fresh login (7-day session) → profile view → update → password change', async () => {
    const jar = new CookieJar()
    const email = uniqueEmail()
    const signup = await signUp(jar, {
      name: 'Journey User',
      email,
      phoneNumber: '0712000000',
      password: 'Password@123',
    })
    expect(signup.status).toBe(200)
    await jar.post('/api/auth/sign-out', {})

    const loginJar = new CookieJar()
    const login = await loginJar.post('/api/auth/sign-in/email', {
      email,
      password: 'Password@123',
    })
    expect(login.status).toBe(200)
    expect(loginJar.rawSetCookie.toLowerCase()).toContain('httponly')
    expect(loginJar.rawSetCookie.toLowerCase()).toContain('samesite=lax')

    const session = await loginJar.get('/api/auth/get-session')
    const expiresAt = new Date(session.body?.session?.expiresAt).getTime()
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000
    expect(expiresAt - Date.now()).toBeGreaterThan(sevenDaysMs - 60 * 60 * 1000)
    expect(expiresAt - Date.now()).toBeLessThan(sevenDaysMs + 60 * 60 * 1000)

    const unauthMe = await new CookieJar().get('/api/profile/me')
    expectClientError(unauthMe, 401)

    const me = await loginJar.get('/api/profile/me')
    expect(me.status).toBe(200)
    expect(me.body?.user?.email).toBe(email)
    expect(me.body?.user?.name).toBe('Journey User')
    expect(me.body?.user?.phoneNumber).toBe('+254712000000')
    expect(me.body?.user?.createdAt).toBeTruthy()

    const upd = await loginJar.put('/api/profile/update', {
      name: 'Journey Renamed',
    })
    expect(upd.status).toBe(200)

    const pw = await loginJar.put('/api/profile/change-password', {
      currentPassword: 'Password@123',
      newPassword: 'NewPassword@12',
    })
    expect(pw.status).toBe(200)

    const relogin = await new CookieJar().post('/api/auth/sign-in/email', {
      email,
      password: 'NewPassword@12',
    })
    expect(relogin.status).toBe(200)
  })
})
