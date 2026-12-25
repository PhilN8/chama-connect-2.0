import { describe, expect, inject, it } from 'vitest'

import { CookieJar, expectClientError, signUp, uniqueEmail } from './helpers'

const baseUrl = inject('baseUrl')

describe('auth & profile (ticket 01)', () => {
  it('rejects signup without a phone number', async () => {
    const res = await new CookieJar(baseUrl).post('/api/auth/sign-up/email', {
      name: 'No Phone',
      email: uniqueEmail(),
      password: 'Password@123',
    })
    expectClientError(res, 400)
  })

  it('rejects signup with an invalid Kenyan phone number', async () => {
    const res = await signUp(new CookieJar(baseUrl), { phoneNumber: '12345' })
    expectClientError(res, 400)
  })

  it.each([
    ['name', { name: undefined }],
    ['email', { email: undefined }],
    ['password', { password: undefined }],
  ])('rejects signup missing %s', async (_field, overrides) => {
    const res = await signUp(new CookieJar(baseUrl), overrides)
    expectClientError(res, 400)
  })

  it('signs up with a Kenyan phone, sets a secure session cookie, and persists the session', async () => {
    const jar = new CookieJar(baseUrl)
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
    const first = await signUp(new CookieJar(baseUrl), { email })
    expect(first.status).toBe(200)

    const dup = await signUp(new CookieJar(baseUrl), { email })
    expectClientError(dup, 422)
  })

  it('requires authentication for profile updates', async () => {
    const res = await new CookieJar(baseUrl).put('/api/profile/update', {
      name: 'Nope',
    })
    expectClientError(res, 401)
  })

  it('requires authentication for password changes', async () => {
    const res = await new CookieJar(baseUrl).put(
      '/api/profile/change-password',
      {
        currentPassword: 'Password@123',
        newPassword: 'NewPassword@12',
      },
    )
    expectClientError(res, 401)
  })

  it('updates only the caller profile, ignoring attempts to target another user', async () => {
    const jarA = new CookieJar(baseUrl)
    const emailA = uniqueEmail()
    await signUp(jarA, {
      name: 'User A',
      email: emailA,
      phoneNumber: '+254711111111',
    })
    const jarB = new CookieJar(baseUrl)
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
    const jar = new CookieJar(baseUrl)
    await signUp(jar)
    const res = await jar.put('/api/profile/update', { phoneNumber: '999' })
    expectClientError(res, 400)
  })

  it('changes password only with the correct current password, and the new password logs in', async () => {
    const jar = new CookieJar(baseUrl)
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

    const oldLogin = await new CookieJar(baseUrl).post(
      '/api/auth/sign-in/email',
      {
        email,
        password: 'OldPassword@1',
      },
    )
    expectClientError(oldLogin, 401)

    const newLogin = await new CookieJar(baseUrl).post(
      '/api/auth/sign-in/email',
      {
        email,
        password: 'NewPassword@12',
      },
    )
    expect(newLogin.status).toBe(200)
  })

  it('ends the session on logout', async () => {
    const jar = new CookieJar(baseUrl)
    await signUp(jar, { name: 'Logout User' })
    const before = await jar.get('/api/auth/get-session')
    expect(before.body?.user).toBeTruthy()

    const out = await jar.post('/api/auth/sign-out', {})
    expect(out.status).toBe(200)

    const after = await jar.get('/api/auth/get-session')
    expect(after.body?.user).toBeFalsy()
  })

  it('walks one user through signup → logout → fresh login (7-day session) → profile view → update → password change', async () => {
    const jar = new CookieJar(baseUrl)
    const email = uniqueEmail()
    const signup = await signUp(jar, {
      name: 'Journey User',
      email,
      phoneNumber: '0712000000',
      password: 'Password@123',
    })
    expect(signup.status).toBe(200)
    await jar.post('/api/auth/sign-out', {})

    const loginJar = new CookieJar(baseUrl)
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

    const unauthMe = await new CookieJar(baseUrl).get('/api/profile/me')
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

    const relogin = await new CookieJar(baseUrl).post(
      '/api/auth/sign-in/email',
      {
        email,
        password: 'NewPassword@12',
      },
    )
    expect(relogin.status).toBe(200)
  })
})
