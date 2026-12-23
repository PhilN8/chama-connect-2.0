import { Client } from 'pg'
import { describe, expect, inject, it } from 'vitest'

import {
  CookieJar,
  createChama,
  expectClientError,
  signUp,
  uniqueEmail,
} from './helpers'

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

async function adminWithChama() {
  const admin = await signedInUser({ name: 'Admin Ini' })
  const created = await createChama(admin)
  expect(created.status).toBe(201)
  return { admin, chamaId: created.body?.chama.id as string }
}

async function invite(
  admin: CookieJar,
  chamaId: string,
  email: string,
  role = 'MEMBER',
) {
  return admin.post('/api/profile/invite', { chamaId, email, role })
}

async function joinViaInvitation(
  admin: CookieJar,
  chamaId: string,
  email: string,
  role: string,
) {
  const invited = await invite(admin, chamaId, email, role)
  expect(invited.status).toBe(201)
  const invitee = jar()
  const signup = await signUp(invitee, { email })
  expect(signup.status).toBe(200)
  const accepted = await invitee.post('/api/profile/accept-invitation', {
    invitationId: invited.body?.invitation.id,
  })
  expect(accepted.status).toBe(200)
  return { invitee, invited, accepted }
}

describe('invitations & joining (ticket 03)', () => {
  it('requires authentication to invite', async () => {
    const res = await jar().post('/api/profile/invite', {
      chamaId: crypto.randomUUID(),
      email: uniqueEmail(),
      role: 'MEMBER',
    })
    expectClientError(res, 401)
  })

  it('creates a 48-hour PENDING invitation for a non-user without creating an account', async () => {
    const { admin, chamaId } = await adminWithChama()
    const email = uniqueEmail()
    const res = await invite(admin, chamaId, email, 'TREASURER')
    expect(res.status).toBe(201)
    expect(res.body?.invitation?.status).toBe('PENDING')
    expect(res.body?.invitation?.role).toBe('TREASURER')
    expect(res.body?.invitation?.email).toBe(email)
    expect(res.body?.invitation?.invitedById).toBeUndefined()
    const expiresInMs =
      new Date(res.body?.invitation?.expiresAt).getTime() - Date.now()
    expect(expiresInMs).toBeGreaterThan(47 * 60 * 60 * 1000)
    expect(expiresInMs).toBeLessThan(49 * 60 * 60 * 1000)

    // No credential account was created for the invitee.
    const login = await jar().post('/api/auth/sign-in/email', {
      email,
      password: 'Password@123',
    })
    expectClientError(login, 401)
  })

  it('rejects a second pending invitation for the same chama and email', async () => {
    const { admin, chamaId } = await adminWithChama()
    const email = uniqueEmail()
    expect((await invite(admin, chamaId, email)).status).toBe(201)
    const dup = await invite(admin, chamaId, email)
    expectClientError(dup, 409)
  })

  it('rejects invalid invite payloads', async () => {
    const { admin, chamaId } = await adminWithChama()
    expectClientError(await invite(admin, chamaId, uniqueEmail(), 'ROOT'), 400)
    expectClientError(await invite(admin, chamaId, 'not-an-email'), 400)
    expectClientError(
      await admin.post('/api/profile/invite', {
        email: uniqueEmail(),
        role: 'MEMBER',
      }),
      400,
    )
  })

  it('rejects inviting someone who is already an active member', async () => {
    const admin = await signedInUser({ name: 'Self Admin' })
    const created = await createChama(admin)
    const adminEmail = (await admin.get('/api/auth/get-session')).body?.user
      ?.email
    const res = await invite(admin, created.body?.chama.id, adminEmail)
    expectClientError(res, 409)
  })

  it('lets only the invited email list and accept the invitation; role is assigned on joining', async () => {
    const { admin, chamaId } = await adminWithChama()
    const email = uniqueEmail()
    const invited = await invite(admin, chamaId, email, 'SECRETARY')
    expect(invited.status).toBe(201)
    const invitationId = invited.body?.invitation.id

    const outsider = await signedInUser()
    const outsiderList = await outsider.get('/api/profile/invitations')
    expect(outsiderList.status).toBe(200)
    expect(
      (outsiderList.body?.invitations ?? []).some(
        (i: any) => i.id === invitationId,
      ),
    ).toBe(false)
    expectClientError(
      await outsider.post('/api/profile/accept-invitation', { invitationId }),
      403,
    )

    const invitee = jar()
    await signUp(invitee, { email })
    const list = await invitee.get('/api/profile/invitations')
    expect(list.status).toBe(200)
    expect(list.body?.invitations).toHaveLength(1)
    expect(list.body?.invitations[0]?.role).toBe('SECRETARY')
    expect(list.body?.invitations[0]?.chama?.id).toBe(chamaId)

    const accepted = await invitee.post('/api/profile/accept-invitation', {
      invitationId,
    })
    expect(accepted.status).toBe(200)
    expect(accepted.body?.membership?.role).toBe('SECRETARY')
    expect(accepted.body?.membership?.status).toBe('ACTIVE')
    expect(accepted.body?.invitation?.status).toBe('ACCEPTED')

    const after = await invitee.get('/api/profile/invitations')
    expect(after.body?.invitations).toHaveLength(0)

    const mine = await invitee.get('/api/chama/memberships')
    const row = (mine.body?.memberships ?? []).find(
      (m: any) => m.chamaId === chamaId,
    )
    expect(row?.role).toBe('SECRETARY')

    // Re-accepting a decided invitation is rejected.
    expectClientError(
      await invitee.post('/api/profile/accept-invitation', { invitationId }),
      409,
    )
  })

  it('forbids non-Admin members from inviting', async () => {
    const { admin, chamaId } = await adminWithChama()
    const { invitee } = await joinViaInvitation(
      admin,
      chamaId,
      uniqueEmail(),
      'MEMBER',
    )
    const res = await invite(invitee, chamaId, uniqueEmail())
    expectClientError(res, 403)
  })

  it('rejects accepting an expired invitation (lazily) and then allows a fresh invite', async () => {
    const { admin, chamaId } = await adminWithChama()
    const email = uniqueEmail()
    const invited = await invite(admin, chamaId, email)
    expect(invited.status).toBe(201)
    const invitationId = invited.body?.invitation.id

    // SETUP ONLY: age the invitation past its 48h expiry in the DB.
    const client = new Client({ connectionString: databaseUrl })
    await client.connect()
    try {
      await client.query(
        "update invitation set expires_at = now() - interval '1 hour' where id = $1",
        [invitationId],
      )
    } finally {
      await client.end()
    }

    const invitee = jar()
    await signUp(invitee, { email })

    // List-time expiry: listing transitions the stale invitation to EXPIRED.
    const list = await invitee.get('/api/profile/invitations')
    expect(list.body?.invitations).toHaveLength(0)
    expectClientError(
      await invitee.post('/api/profile/accept-invitation', { invitationId }),
      409,
    )

    // Accept-time expiry on a second, also-stale invitation.
    const second = await invite(admin, chamaId, email)
    expect(second.status).toBe(201)
    const secondId = second.body?.invitation.id
    const client2 = new Client({ connectionString: databaseUrl })
    await client2.connect()
    try {
      await client2.query(
        "update invitation set expires_at = now() - interval '1 hour' where id = $1",
        [secondId],
      )
    } finally {
      await client2.end()
    }
    expectClientError(
      await invitee.post('/api/profile/accept-invitation', {
        invitationId: secondId,
      }),
      410,
    )

    const fresh = await invite(admin, chamaId, email)
    expect(fresh.status).toBe(201)
  })

  it('reactivates a deactivated member on re-invitation without duplicating the membership', async () => {
    const { admin, chamaId } = await adminWithChama()
    const email = uniqueEmail()
    const { invitee, accepted } = await joinViaInvitation(
      admin,
      chamaId,
      email,
      'MEMBER',
    )
    const membershipId = accepted.body?.membership.id

    const deactivated = await admin.post(
      `/api/chama/memberships/${membershipId}/deactivate`,
      {},
    )
    expect(deactivated.status).toBe(200)

    const reinvited = await invite(admin, chamaId, email, 'TREASURER')
    expect(reinvited.status).toBe(201)

    const reaccepted = await invitee.post('/api/profile/accept-invitation', {
      invitationId: reinvited.body?.invitation.id,
    })
    expect(reaccepted.status).toBe(200)
    expect(reaccepted.body?.membership?.id).toBe(membershipId)
    expect(reaccepted.body?.membership?.role).toBe('TREASURER')
    expect(reaccepted.body?.membership?.status).toBe('ACTIVE')

    const mine = await invitee.get('/api/chama/memberships')
    const rowsForChama = (mine.body?.memberships ?? []).filter(
      (m: any) => m.chamaId === chamaId,
    )
    expect(rowsForChama).toHaveLength(1)
  })
})
