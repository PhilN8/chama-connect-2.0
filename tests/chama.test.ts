import { Client } from 'pg'
import { describe, expect, inject, it } from 'vitest'

import {
  CookieJar,
  expectClientError,
  signUp
  
} from './helpers'
import type {HttpResult} from './helpers';

const baseUrl = inject('baseUrl')
const databaseUrl = inject('databaseUrl')

function jar() {
  return new CookieJar(baseUrl)
}

async function signedInUser(overrides: Record<string, unknown> = {}) {
  const j = jar()
  const res = await signUp(j, overrides)
  expect(res.status).toBe(200)
  return j
}

async function createChama(
  j: CookieJar,
  overrides: Record<string, unknown> = {},
): Promise<HttpResult> {
  return j.post('/api/chama/create', {
    name: 'Thika Table Banking',
    description: 'Weekly savings group',
    type: 'TABLE_BANKING',
    minContributionAmount: 500,
    ...overrides,
  })
}

describe('chama creation & memberships (ticket 02)', () => {
  it('requires authentication to create a chama', async () => {
    const res = await createChama(jar())
    expectClientError(res, 401)
  })

  it.each([
    ['an unsupported type', { type: 'SACCO' }],
    ['a zero minimum', { minContributionAmount: 0 }],
    ['a negative minimum', { minContributionAmount: -5 }],
    ['a fractional minimum', { minContributionAmount: 12.5 }],
  ])('rejects creation with %s', async (_label, overrides) => {
    const j = await signedInUser()
    const res = await createChama(j, overrides)
    expectClientError(res, 400)
  })

  it('rejects creation missing a required field', async () => {
    const j = await signedInUser()
    const res = await j.post('/api/chama/create', {
      name: 'Incomplete',
      type: 'MERRY_GO_ROUND',
      minContributionAmount: 100,
    })
    expectClientError(res, 400)
  })

  it('creates a chama and makes the creator an ACTIVE ADMIN, visible in their memberships', async () => {
    const j = await signedInUser({ name: 'Creator One' })
    const res = await createChama(j)
    expect(res.status).toBe(201)
    expect(res.body?.chama?.type).toBe('TABLE_BANKING')
    expect(res.body?.chama?.minContributionAmount).toBe(500)
    expect(res.body?.chama?.id).toBeTruthy()

    const memberships = await j.get('/api/chama/memberships')
    expect(memberships.status).toBe(200)
    const mine = (memberships.body?.memberships ?? []).find(
      (m: any) => m.chamaId === res.body?.chama.id,
    )
    expect(mine?.role).toBe('ADMIN')
    expect(mine?.status).toBe('ACTIVE')
    expect(mine?.chama?.name).toBe('Thika Table Banking')
  })

  it('never lists anyone else memberships and denies member lists to non-members', async () => {
    const owner = await signedInUser()
    const created = await createChama(owner)
    const chamaId = created.body?.chama.id

    const outsider = await signedInUser()
    const mine = await outsider.get('/api/chama/memberships')
    expect(mine.status).toBe(200)
    expect(
      (mine.body?.memberships ?? []).some((m: any) => m.chamaId === chamaId),
    ).toBe(false)

    const members = await outsider.get(`/api/chama/${chamaId}/members`)
    expectClientError(members, 403)
  })

  it('lists members with search and role filtering for active members', async () => {
    const j = await signedInUser({ name: 'Zebra Creator' })
    const created = await createChama(j)
    const chamaId = created.body?.chama.id

    const all = await j.get(`/api/chama/${chamaId}/members`)
    expect(all.status).toBe(200)
    expect(all.body?.members).toHaveLength(1)
    expect(all.body?.members[0]?.name).toBe('Zebra Creator')
    expect(all.body?.members[0]?.role).toBe('ADMIN')

    const searched = await j.get(`/api/chama/${chamaId}/members?search=zebra`)
    expect(searched.body?.members).toHaveLength(1)

    const unmatched = await j.get(
      `/api/chama/${chamaId}/members?search=nobody-here`,
    )
    expect(unmatched.body?.members).toHaveLength(0)

    const admins = await j.get(`/api/chama/${chamaId}/members?role=ADMIN`)
    expect(admins.body?.members).toHaveLength(1)

    const membersOnly = await j.get(`/api/chama/${chamaId}/members?role=MEMBER`)
    expect(membersOnly.body?.members).toHaveLength(0)

    const badRole = await j.get(`/api/chama/${chamaId}/members?role=ROOT`)
    expectClientError(badRole, 400)
  })

  it('lets an Admin deactivate a member (row retained, access revoked) and rejects bad attempts', async () => {
    const admin = await signedInUser({ name: 'Admin A' })
    const created = await createChama(admin)
    const chamaId = created.body?.chama.id

    const member = await signedInUser({ name: 'Member B' })
    const memberUserId = (await member.get('/api/auth/get-session')).body?.user
      ?.id

    // SETUP ONLY (assertions below are all HTTP): seat B as a MEMBER.
    // Ticket 03 will provide the real invite path; it does not exist yet.
    const client = new Client({ connectionString: databaseUrl })
    await client.connect()
    const membershipId = crypto.randomUUID()
    try {
      await client.query(
        'insert into chama_membership (id, chama_id, user_id, role, status) values ($1,$2,$3,$4,$5)',
        [membershipId, chamaId, memberUserId, 'MEMBER', 'ACTIVE'],
      )
      // DB uniqueness: a second row for the same (chama, user) must fail.
      await expect(
        client.query(
          'insert into chama_membership (id, chama_id, user_id, role, status) values ($1,$2,$3,$4,$5)',
          [crypto.randomUUID(), chamaId, memberUserId, 'MEMBER', 'ACTIVE'],
        ),
      ).rejects.toMatchObject({ code: '23505' })
    } finally {
      await client.end()
    }

    // Non-admin (the member themselves) cannot deactivate.
    const forbidden = await member.post(
      `/api/chama/${chamaId}/deactivate-member`,
      { membershipId },
    )
    expectClientError(forbidden, 403)

    // Unknown membership in this chama.
    const missing = await admin.post(
      `/api/chama/${chamaId}/deactivate-member`,
      { membershipId: crypto.randomUUID() },
    )
    expectClientError(missing, 404)

    const done = await admin.post(`/api/chama/${chamaId}/deactivate-member`, {
      membershipId,
    })
    expect(done.status).toBe(200)
    expect(done.body?.membership?.status).toBe('DEACTIVATED')

    // Row retained and visible to the Admin with its new status.
    const members = await admin.get(`/api/chama/${chamaId}/members`)
    const retained = (members.body?.members ?? []).find(
      (m: any) => m.membershipId === membershipId,
    )
    expect(retained?.status).toBe('DEACTIVATED')

    // Deactivated membership grants no access to chama data.
    const denied = await member.get(`/api/chama/${chamaId}/members`)
    expectClientError(denied, 403)

    // …but their own membership list still shows the deactivated row.
    const mine = await member.get('/api/chama/memberships')
    const mineRow = (mine.body?.memberships ?? []).find(
      (m: any) => m.chamaId === chamaId,
    )
    expect(mineRow?.status).toBe('DEACTIVATED')
  })
})
