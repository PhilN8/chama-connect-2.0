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

async function adminWithChama() {
  const admin = await signedInUser(baseUrl, { name: 'Admin V' })
  const created = await createChama(admin)
  expect(created.status).toBe(201)
  return { admin, chamaId: created.body?.chama.id as string }
}

async function submitPending(
  j: CookieJar,
  chamaId: string,
  overrides: object = {},
): Promise<string> {
  const res = await j.post('/api/contributions', {
    chamaId,
    amount: 1000,
    paymentMethod: 'MPESA',
    ...overrides,
  })
  expect(res.status).toBe(201)
  return res.body?.contribution.id
}

function verify(j: CookieJar, contributionId: string, action = 'VERIFIED') {
  return j.post(`/api/contributions/${contributionId}/verify`, { action })
}

describe('contribution verification (ticket 05)', () => {
  it('lets a Treasurer verify and an Admin reject pending contributions', async () => {
    const { admin, chamaId } = await adminWithChama()
    const treasurer = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'TREASURER')
    ).invitee
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee

    const first = await submitPending(member, chamaId)
    const verified = await verify(treasurer, first, 'VERIFIED')
    expect(verified.status).toBe(200)
    expect(verified.body?.contribution?.status).toBe('VERIFIED')

    const second = await submitPending(member, chamaId, {
      paymentMethod: 'CASH',
    })
    const rejected = await verify(admin, second, 'REJECTED')
    expect(rejected.status).toBe(200)
    expect(rejected.body?.contribution?.status).toBe('REJECTED')

    const verifiedList = await admin.get(
      `/api/contributions?chamaId=${chamaId}&status=VERIFIED`,
    )
    expect(verifiedList.body?.contributions).toHaveLength(1)
  })

  it('forbids self-verification even for Admins and Treasurers', async () => {
    const { admin, chamaId } = await adminWithChama()
    const treasurer = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'TREASURER')
    ).invitee

    const adminOwn = await submitPending(admin, chamaId)
    expectClientError(await verify(admin, adminOwn), 403)

    const treasurerOwn = await submitPending(treasurer, chamaId)
    expectClientError(await verify(treasurer, treasurerOwn), 403)
    expectClientError(await verify(treasurer, treasurerOwn, 'REJECTED'), 403)
  })

  it('forbids Member and Secretary from verifying', async () => {
    const { admin, chamaId } = await adminWithChama()
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee
    const secretary = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'SECRETARY')
    ).invitee
    const otherMember = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee

    const pending = await submitPending(member, chamaId)
    expectClientError(await verify(otherMember, pending), 403)
    expectClientError(await verify(secretary, pending), 403)
  })

  it('forbids non-members and officers of other chamas', async () => {
    const { admin, chamaId } = await adminWithChama()
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee
    const pending = await submitPending(member, chamaId)

    // Outsiders and officers of unrelated chamas cannot learn the contribution exists.
    const outsider = await signedInUser(baseUrl)
    expectClientError(await verify(outsider, pending), 404)

    const otherAdmin = await signedInUser(baseUrl, { name: 'Other Admin' })
    expect(
      (await createChama(otherAdmin, { name: 'Unrelated Chama' })).status,
    ).toBe(201)
    expectClientError(await verify(otherAdmin, pending), 404)

    // An Admin elsewhere who is only a Member in this chama holds no officer rights.
    const lesserRole = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee
    expect(
      (await createChama(lesserRole, { name: 'Their Own Chama' })).status,
    ).toBe(201)
    expectClientError(await verify(lesserRole, pending), 403)
  })

  it('denies deactivated and pending officers', async () => {
    const { admin, chamaId } = await adminWithChama()
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee
    const pending = await submitPending(member, chamaId)

    const deactivated = await joinViaInvitation(
      admin,
      chamaId,
      uniqueEmail(),
      'TREASURER',
    )
    const membershipId = deactivated.accepted.body?.membership?.id
    const deactivation = await admin.post(
      `/api/chama/memberships/${membershipId}/deactivate`,
      {},
    )
    expect(deactivation.status).toBe(200)
    expectClientError(await verify(deactivated.invitee, pending), 404)

    const pendingOfficer = await signedInUser(baseUrl, {
      name: 'Pending Treasurer',
    })
    const pendingOfficerId = (await pendingOfficer.get('/api/auth/get-session'))
      .body?.user?.id
    await insertMembershipRow(
      databaseUrl,
      chamaId,
      pendingOfficerId,
      'TREASURER',
      'PENDING',
    )
    expectClientError(await verify(pendingOfficer, pending), 404)
  })

  it('rejects acting on already-decided contributions', async () => {
    const { admin, chamaId } = await adminWithChama()
    const treasurer = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'TREASURER')
    ).invitee
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee

    const first = await submitPending(member, chamaId)
    expect((await verify(treasurer, first)).status).toBe(200)
    expectClientError(await verify(admin, first), 409)
    expectClientError(await verify(admin, first, 'REJECTED'), 409)

    const second = await submitPending(member, chamaId)
    expect((await verify(admin, second, 'REJECTED')).status).toBe(200)
    expectClientError(await verify(treasurer, second), 409)
  })

  it('validates the request: unauthenticated, unknown contribution, invalid action', async () => {
    const { admin, chamaId } = await adminWithChama()
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee
    const pending = await submitPending(member, chamaId)

    expectClientError(await verify(jar(), pending), 401)
    expectClientError(await verify(admin, crypto.randomUUID()), 404)
    expectClientError(await verify(admin, pending, 'MAYBE'), 400)
    expectClientError(
      await admin.post(`/api/contributions/${pending}/verify`, {}),
      400,
    )
  })
})
