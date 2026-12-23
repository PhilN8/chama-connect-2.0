import { describe, expect, inject, it } from 'vitest'

const baseUrl = inject('baseUrl')

type Json = Record<string, any>

class Jar {
  cookies = new Map<string, string>()
  rawSetCookie = ''

  async fetch(
    path: string,
    init: RequestInit = {},
  ): Promise<{ status: number; body: Json | null; text: string }> {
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

describe('auth & profile (ticket 01)', () => {
  it('rejects signup without a phone number', async () => {
    const jar = new Jar()
    const res = await jar.post('/api/auth/sign-up/email', {
      name: 'No Phone',
      email: uniqueEmail(),
      password: 'Password@123',
    })
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
    expect(typeof res.body?.error).toBe('string')
  })

  it('rejects signup with an invalid Kenyan phone number', async () => {
    const jar = new Jar()
    const res = await jar.post('/api/auth/sign-up/email', {
      name: 'Bad Phone',
      email: uniqueEmail(),
      phoneNumber: '12345',
      password: 'Password@123',
    })
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
    expect(typeof res.body?.error).toBe('string')
  })

  it('signs up with a Kenyan phone, sets a secure session cookie, and persists the session', async () => {
    const jar = new Jar()
    const email = uniqueEmail()
    const res = await jar.post('/api/auth/sign-up/email', {
      name: 'Wanjiru Kamau',
      email,
      phoneNumber: '0712345678',
      password: 'Password@123',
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

  it('rejects a duplicate email signup with the uniform error shape', async () => {
    const email = uniqueEmail()
    const first = await new Jar().post('/api/auth/sign-up/email', {
      name: 'First',
      email,
      phoneNumber: '+254700000001',
      password: 'Password@123',
    })
    expect(first.status).toBe(200)

    const dup = await new Jar().post('/api/auth/sign-up/email', {
      name: 'Second',
      email,
      phoneNumber: '+254700000002',
      password: 'Password@123',
    })
    expect(dup.status).toBeGreaterThanOrEqual(400)
    expect(dup.status).toBeLessThan(500)
    expect(typeof dup.body?.error).toBe('string')
  })

  it('requires authentication for profile updates', async () => {
    const res = await new Jar().put('/api/profile/update', { name: 'Nope' })
    expect(res.status).toBe(401)
    expect(typeof res.body?.error).toBe('string')
  })

  it('updates only the caller profile', async () => {
    const jarA = new Jar()
    const emailA = uniqueEmail()
    await jarA.post('/api/auth/sign-up/email', {
      name: 'User A',
      email: emailA,
      phoneNumber: '+254711111111',
      password: 'Password@123',
    })
    const jarB = new Jar()
    await jarB.post('/api/auth/sign-up/email', {
      name: 'User B',
      email: uniqueEmail(),
      phoneNumber: '+254722222222',
      password: 'Password@123',
    })

    const upd = await jarA.put('/api/profile/update', {
      name: 'User A Renamed',
      phoneNumber: '0798765432',
    })
    expect(upd.status).toBe(200)
    expect(upd.body?.user?.name).toBe('User A Renamed')
    expect(upd.body?.user?.phoneNumber).toBe('+254798765432')

    const sessionA = await jarA.get('/api/auth/get-session')
    expect(sessionA.body?.user?.name).toBe('User A Renamed')

    const sessionB = await jarB.get('/api/auth/get-session')
    expect(sessionB.body?.user?.name).toBe('User B')
    expect(sessionB.body?.user?.phoneNumber).toBe('+254722222222')
  })

  it('rejects a profile update with an invalid phone number', async () => {
    const jar = new Jar()
    await jar.post('/api/auth/sign-up/email', {
      name: 'Bad Update',
      email: uniqueEmail(),
      phoneNumber: '+254733333333',
      password: 'Password@123',
    })
    const res = await jar.put('/api/profile/update', { phoneNumber: '999' })
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
    expect(typeof res.body?.error).toBe('string')
  })

  it('changes password only with the correct current password, and the new password logs in', async () => {
    const jar = new Jar()
    const email = uniqueEmail()
    await jar.post('/api/auth/sign-up/email', {
      name: 'Pw User',
      email,
      phoneNumber: '+254744444444',
      password: 'OldPassword@1',
    })

    const wrong = await jar.put('/api/profile/change-password', {
      currentPassword: 'NotThePassword@1',
      newPassword: 'NewPassword@12',
    })
    expect(wrong.status).toBeGreaterThanOrEqual(400)
    expect(wrong.status).toBeLessThan(500)
    expect(typeof wrong.body?.error).toBe('string')

    const right = await jar.put('/api/profile/change-password', {
      currentPassword: 'OldPassword@1',
      newPassword: 'NewPassword@12',
    })
    expect(right.status).toBe(200)

    const oldLogin = await new Jar().post('/api/auth/sign-in/email', {
      email,
      password: 'OldPassword@1',
    })
    expect(oldLogin.status).toBeGreaterThanOrEqual(400)

    const newLogin = await new Jar().post('/api/auth/sign-in/email', {
      email,
      password: 'NewPassword@12',
    })
    expect(newLogin.status).toBe(200)
  })

  it('ends the session on logout', async () => {
    const jar = new Jar()
    await jar.post('/api/auth/sign-up/email', {
      name: 'Logout User',
      email: uniqueEmail(),
      phoneNumber: '+254755555555',
      password: 'Password@123',
    })
    const before = await jar.get('/api/auth/get-session')
    expect(before.body?.user).toBeTruthy()

    const out = await jar.post('/api/auth/sign-out', {})
    expect(out.status).toBe(200)

    const after = await jar.get('/api/auth/get-session')
    expect(after.body?.user).toBeFalsy()
  })
})
