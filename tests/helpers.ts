import { Client } from 'pg'
import { expect } from 'vitest'

export type Json = Record<string, any>
export type HttpResult = {
  status: number
  body: Json | null
  text: string
}

export class CookieJar {
  cookies = new Map<string, string>()
  rawSetCookie = ''

  constructor(private baseUrl: string) {}

  spawn(): CookieJar {
    return new CookieJar(this.baseUrl)
  }

  async fetch(path: string, init: RequestInit = {}): Promise<HttpResult> {
    const headers = new Headers(init.headers)
    if (this.cookies.size > 0) {
      headers.set(
        'cookie',
        [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; '),
      )
    }
    if (init.body) headers.set('content-type', 'application/json')
    const res = await fetch(`${this.baseUrl}${path}`, { ...init, headers })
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

let emailSeq = 0
let phoneSeq = 0
export function uniqueEmail() {
  emailSeq += 1
  return `user${Date.now()}-${emailSeq}@example.com`
}

export function expectClientError(res: HttpResult, status: number) {
  expect(res.status).toBe(status)
  expect(Object.keys(res.body ?? {})).toEqual(['error'])
  expect(typeof res.body?.error).toBe('string')
  expect(res.body?.error.length).toBeGreaterThan(0)
}

export async function createChama(
  jar: CookieJar,
  overrides: Record<string, unknown> = {},
): Promise<HttpResult> {
  return jar.post('/api/chama/create', {
    name: 'Thika Table Banking',
    description: 'Weekly savings group',
    type: 'TABLE_BANKING',
    minContributionAmount: 500,
    ...overrides,
  })
}

export async function signedInUser(
  baseUrl: string,
  overrides: Record<string, unknown> = {},
): Promise<CookieJar> {
  const j = new CookieJar(baseUrl)
  const res = await signUp(j, overrides)
  expect(res.status).toBe(200)
  return j
}

export async function joinViaInvitation(
  admin: CookieJar,
  chamaId: string,
  email: string,
  role: string,
) {
  const invited = await admin.post('/api/profile/invite', {
    chamaId,
    email,
    role,
  })
  expect(invited.status).toBe(201)
  const invitee = admin.spawn()
  const signup = await signUp(invitee, { email })
  expect(signup.status).toBe(200)
  const accepted = await invitee.post('/api/profile/accept-invitation', {
    invitationId: invited.body?.invitation.id,
  })
  expect(accepted.status).toBe(200)
  return { invitee, invited, accepted }
}

/** SETUP ONLY: seat a membership directly in the DB when no HTTP flow creates that state (e.g. PENDING). */
export async function insertMembershipRow(
  databaseUrl: string,
  chamaId: string,
  userId: string,
  role: string,
  status: string,
) {
  const client = new Client({ connectionString: databaseUrl })
  await client.connect()
  try {
    await client.query(
      'insert into chama_membership (id, chama_id, user_id, role, status) values ($1,$2,$3,$4,$5)',
      [crypto.randomUUID(), chamaId, userId, role, status],
    )
  } finally {
    await client.end()
  }
}

export async function signUp(
  jar: CookieJar,
  overrides: Record<string, unknown> = {},
): Promise<HttpResult> {
  phoneSeq += 1
  return jar.post('/api/auth/sign-up/email', {
    name: `User ${phoneSeq}`,
    email: uniqueEmail(),
    phoneNumber: `+2547${String(10000000 + phoneSeq).slice(-8)}`,
    password: 'Password@123',
    ...overrides,
  })
}
