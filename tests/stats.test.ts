import { describe, expect, inject, it } from 'vitest'

import {
  CookieJar,
  createChama,
  expectClientError,
  insertMembershipRow,
  joinViaInvitation,
  signedInUser,
  uniqueEmail,
} from './helpers'

const baseUrl = inject('baseUrl')
const databaseUrl = inject('databaseUrl')

function jar() {
  return new CookieJar(baseUrl)
}

async function adminWithChama(minContributionAmount = 500) {
  const admin = await signedInUser(baseUrl, { name: 'Stats Admin' })
  const created = await createChama(admin, { minContributionAmount })
  expect(created.status).toBe(201)
  return { admin, chamaId: created.body?.chama.id as string }
}

describe('chama stats (ticket 06)', () => {
  it('requires authentication and an active membership', async () => {
    const { admin, chamaId } = await adminWithChama()

    expectClientError(await jar().get(`/api/chama/${chamaId}/stats`), 401)

    const outsider = await signedInUser(baseUrl)
    expectClientError(await outsider.get(`/api/chama/${chamaId}/stats`), 403)
    expectClientError(
      await admin.get(`/api/chama/${crypto.randomUUID()}/stats`),
      403,
    )

    const deactivated = await joinViaInvitation(
      admin,
      chamaId,
      uniqueEmail(),
      'MEMBER',
    )
    const membershipId = deactivated.accepted.body?.membership?.id
    expect(
      (
        await admin.post(
          `/api/chama/memberships/${membershipId}/deactivate`,
          {},
        )
      ).status,
    ).toBe(200)
    expectClientError(
      await deactivated.invitee.get(`/api/chama/${chamaId}/stats`),
      403,
    )

    const pending = await signedInUser(baseUrl, { name: 'Pending Stats' })
    const pendingId = (await pending.get('/api/auth/get-session')).body?.user
      ?.id
    await insertMembershipRow(
      databaseUrl,
      chamaId,
      pendingId,
      'MEMBER',
      'PENDING',
    )
    expectClientError(await pending.get(`/api/chama/${chamaId}/stats`), 403)
  })

  it('reports zero totals and a null growth rate for a chama with no verified contributions', async () => {
    const { admin, chamaId } = await adminWithChama()

    const res = await admin.get(`/api/chama/${chamaId}/stats`)
    expect(res.status).toBe(200)
    expect(res.body?.stats).toEqual({
      activeMemberCount: 1,
      totalVerifiedContributions: 0,
      growthRate: null,
    })
    expect(typeof res.body?.stats?.activeMemberCount).toBe('number')
    expect(typeof res.body?.stats?.totalVerifiedContributions).toBe('number')
  })

  it('counts active members only and verified contributions only, updating after verification', async () => {
    const { admin, chamaId } = await adminWithChama(500)
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee

    const deactivated = await joinViaInvitation(
      admin,
      chamaId,
      uniqueEmail(),
      'MEMBER',
    )
    const membershipId = deactivated.accepted.body?.membership?.id
    expect(
      (
        await admin.post(
          `/api/chama/memberships/${membershipId}/deactivate`,
          {},
        )
      ).status,
    ).toBe(200)

    const pendingRow = await signedInUser(baseUrl, { name: 'Pending Stat' })
    const pendingId = (await pendingRow.get('/api/auth/get-session')).body?.user
      ?.id
    await insertMembershipRow(
      databaseUrl,
      chamaId,
      pendingId,
      'MEMBER',
      'PENDING',
    )

    const submit = (amount: number, paymentMethod: string) =>
      member.post('/api/contributions', { chamaId, amount, paymentMethod })
    const verified = await submit(1000, 'MPESA')
    const rejected = await submit(2000, 'CASH')
    const pending = await submit(500, 'MPESA')
    expect(verified.status).toBe(201)
    expect(rejected.status).toBe(201)
    expect(pending.status).toBe(201)

    const before = await admin.get(`/api/chama/${chamaId}/stats`)
    expect(before.status).toBe(200)
    expect(before.body?.stats).toEqual({
      activeMemberCount: 2,
      totalVerifiedContributions: 0,
      growthRate: null,
    })

    const verify = (id: string, action: string) =>
      admin.post(`/api/contributions/${id}/verify`, { action })
    expect(
      (await verify(verified.body?.contribution?.id, 'VERIFIED')).status,
    ).toBe(200)
    expect(
      (await verify(rejected.body?.contribution?.id, 'REJECTED')).status,
    ).toBe(200)

    const after = await admin.get(`/api/chama/${chamaId}/stats`)
    expect(after.status).toBe(200)
    expect(after.body?.stats).toEqual({
      activeMemberCount: 2,
      totalVerifiedContributions: 1000,
      growthRate: null,
    })

    const asMember = await member.get(`/api/chama/${chamaId}/stats`)
    expect(asMember.status).toBe(200)
    expect(asMember.body?.stats?.totalVerifiedContributions).toBe(1000)
  })
})
