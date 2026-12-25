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
  const admin = await signedInUser(baseUrl, { name: 'Admin A' })
  const created = await createChama(admin, { minContributionAmount })
  expect(created.status).toBe(201)
  return { admin, chamaId: created.body?.chama.id as string }
}

function submit(j: CookieJar, chamaId: string, overrides: object = {}) {
  return j.post('/api/contributions', {
    chamaId,
    amount: 1000,
    paymentMethod: 'MPESA',
    ...overrides,
  })
}

function list(j: CookieJar, query: string) {
  return j.get(`/api/contributions?${query}`)
}

describe('contributions: submit & list (ticket 04)', () => {
  it('requires authentication to submit or list', async () => {
    expectClientError(await submit(jar(), crypto.randomUUID()), 401)
    expectClientError(await list(jar(), `chamaId=${crypto.randomUUID()}`), 401)
  })

  it('records a submission as PENDING for both payment methods, including exactly at the minimum', async () => {
    const { admin, chamaId } = await adminWithChama(500)

    const mpesa = await submit(admin, chamaId, { amount: 500 })
    expect(mpesa.status).toBe(201)
    expect(mpesa.body?.contribution?.status).toBe('PENDING')
    expect(mpesa.body?.contribution?.paymentMethod).toBe('MPESA')
    expect(mpesa.body?.contribution?.amount).toBe(500)

    const cash = await submit(admin, chamaId, {
      amount: 1500,
      paymentMethod: 'CASH',
    })
    expect(cash.status).toBe(201)
    expect(cash.body?.contribution?.status).toBe('PENDING')
    expect(cash.body?.contribution?.paymentMethod).toBe('CASH')
  })

  it('rejects amounts below the chama minimum and invalid payloads', async () => {
    const { admin, chamaId } = await adminWithChama(500)

    expectClientError(await submit(admin, chamaId, { amount: 499 }), 400)
    expectClientError(await submit(admin, chamaId, { amount: 0 }), 400)
    expectClientError(await submit(admin, chamaId, { amount: -100 }), 400)
    expectClientError(await submit(admin, chamaId, { amount: 10.5 }), 400)
    expectClientError(
      await submit(admin, chamaId, { paymentMethod: 'BANK' }),
      400,
    )
    expectClientError(
      await admin.post('/api/contributions', { amount: 1000 }),
      400,
    )

    const listed = await list(admin, `chamaId=${chamaId}`)
    expect(listed.body?.contributions).toHaveLength(0)
  })

  it('rejects submission by non-members to a chama they do not belong to', async () => {
    const { chamaId } = await adminWithChama()
    const outsider = await signedInUser(baseUrl)
    expectClientError(await submit(outsider, chamaId), 403)
    expectClientError(await submit(outsider, crypto.randomUUID()), 403)
  })

  it('forbids SECRETARY from submitting but lets MEMBER and TREASURER submit', async () => {
    const { admin, chamaId } = await adminWithChama()
    const secretary = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'SECRETARY')
    ).invitee
    const treasurer = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'TREASURER')
    ).invitee
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee

    expectClientError(await submit(secretary, chamaId), 403)
    expect((await submit(treasurer, chamaId)).status).toBe(201)
    expect((await submit(member, chamaId)).status).toBe(201)
  })

  it('scopes listing by role: Member sees only own, Secretary/Treasurer/Admin see all', async () => {
    const { admin, chamaId } = await adminWithChama()
    const adminId = (await admin.get('/api/auth/get-session')).body?.user?.id
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee
    const memberId = (await member.get('/api/auth/get-session')).body?.user?.id
    const secretary = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'SECRETARY')
    ).invitee
    const treasurer = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'TREASURER')
    ).invitee

    await submit(admin, chamaId, { amount: 1000 })
    await submit(member, chamaId, { amount: 2000 })

    const asAdmin = await list(admin, `chamaId=${chamaId}`)
    expect(asAdmin.body?.contributions).toHaveLength(2)

    const asSecretary = await list(secretary, `chamaId=${chamaId}`)
    expect(asSecretary.body?.contributions).toHaveLength(2)

    const asTreasurer = await list(treasurer, `chamaId=${chamaId}`)
    expect(asTreasurer.body?.contributions).toHaveLength(2)

    const asMember = await list(member, `chamaId=${chamaId}`)
    expect(asMember.body?.contributions).toHaveLength(1)
    expect(asMember.body?.contributions[0]?.userId).toBe(memberId)

    // A Member filtering by another member gets the empty intersection.
    const asMemberFiltered = await list(
      member,
      `chamaId=${chamaId}&memberId=${adminId}`,
    )
    expect(asMemberFiltered.status).toBe(200)
    expect(asMemberFiltered.body?.contributions).toHaveLength(0)

    // Filtering by their own member id still returns their own contributions.
    const asMemberOwn = await list(
      member,
      `chamaId=${chamaId}&memberId=${memberId}`,
    )
    expect(asMemberOwn.body?.contributions).toHaveLength(1)
    expect(asMemberOwn.body?.contributions[0]?.userId).toBe(memberId)
  })

  it('denies deactivated and pending memberships submission and listing', async () => {
    const { admin, chamaId } = await adminWithChama()
    const deactivated = await joinViaInvitation(
      admin,
      chamaId,
      uniqueEmail(),
      'MEMBER',
    )
    const membershipId = deactivated.accepted.body?.membership?.id
    const deactivation = await admin.post(
      `/api/chama/memberships/${membershipId}/deactivate`,
      {},
    )
    expect(deactivation.status).toBe(200)

    expectClientError(await submit(deactivated.invitee, chamaId), 403)
    expectClientError(
      await list(deactivated.invitee, `chamaId=${chamaId}`),
      403,
    )

    const pending = await signedInUser(baseUrl, { name: 'Pending Member' })
    const pendingId = (await pending.get('/api/auth/get-session')).body?.user
      ?.id
    await insertMembershipRow(
      databaseUrl,
      chamaId,
      pendingId,
      'MEMBER',
      'PENDING',
    )

    expectClientError(await submit(pending, chamaId), 403)
    expectClientError(await list(pending, `chamaId=${chamaId}`), 403)
  })

  it('filters by member, amount range, date range, and status', async () => {
    const { admin, chamaId } = await adminWithChama()
    const member = (
      await joinViaInvitation(admin, chamaId, uniqueEmail(), 'MEMBER')
    ).invitee
    const memberId = (await member.get('/api/auth/get-session')).body?.user?.id

    await submit(admin, chamaId, { amount: 600 })
    await submit(member, chamaId, { amount: 5000 })
    await submit(member, chamaId, { amount: 900, paymentMethod: 'CASH' })

    const byMember = await list(
      admin,
      `chamaId=${chamaId}&memberId=${memberId}`,
    )
    expect(byMember.body?.contributions).toHaveLength(2)

    const byMin = await list(admin, `chamaId=${chamaId}&minAmount=1000`)
    expect(byMin.body?.contributions).toHaveLength(1)
    expect(byMin.body?.contributions[0]?.amount).toBe(5000)

    const byRange = await list(
      admin,
      `chamaId=${chamaId}&minAmount=600&maxAmount=1000`,
    )
    expect(byRange.body?.contributions).toHaveLength(2)

    const byStatus = await list(admin, `chamaId=${chamaId}&status=PENDING`)
    expect(byStatus.body?.contributions).toHaveLength(3)

    const noneVerified = await list(admin, `chamaId=${chamaId}&status=VERIFIED`)
    expect(noneVerified.body?.contributions).toHaveLength(0)

    const past = new Date(Date.now() - 1000).toISOString()
    const future = new Date(Date.now() + 60_000).toISOString()
    const inRange = await list(
      admin,
      `chamaId=${chamaId}&from=${past}&to=${future}`,
    )
    expect(inRange.body?.contributions).toHaveLength(3)

    const futureOnly = await list(admin, `chamaId=${chamaId}&from=${future}`)
    expect(futureOnly.body?.contributions).toHaveLength(0)

    // Inverted ranges are valid filters that simply match nothing.
    const invertedAmounts = await list(
      admin,
      `chamaId=${chamaId}&minAmount=5000&maxAmount=600`,
    )
    expect(invertedAmounts.status).toBe(200)
    expect(invertedAmounts.body?.contributions).toHaveLength(0)

    const invertedDates = await list(
      admin,
      `chamaId=${chamaId}&from=${future}&to=${past}`,
    )
    expect(invertedDates.status).toBe(200)
    expect(invertedDates.body?.contributions).toHaveLength(0)
  })

  it('rejects invalid filter values', async () => {
    const { admin, chamaId } = await adminWithChama()
    expectClientError(await list(admin, `chamaId=${chamaId}&status=MAYBE`), 400)
    expectClientError(
      await list(admin, `chamaId=${chamaId}&from=not-a-date`),
      400,
    )
    expectClientError(
      await list(admin, `chamaId=${chamaId}&minAmount=abc`),
      400,
    )
    expectClientError(await list(admin, ''), 400)
  })

  it('denies listing to non-members', async () => {
    const { chamaId } = await adminWithChama()
    const outsider = await signedInUser(baseUrl)
    expectClientError(await list(outsider, `chamaId=${chamaId}`), 403)
  })
})
