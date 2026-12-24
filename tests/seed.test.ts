import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'

import { describe, expect, inject, it } from 'vitest'

import { DEMO_USERS, isOfficerRole } from '../src/db/seed-plan'
import { CookieJar } from './helpers'

const execFileAsync = promisify(execFile)
const baseUrl = inject('baseUrl')
const databaseUrl = inject('databaseUrl')

const DEMO_ACCOUNTS = DEMO_USERS.map(({ email, password }) => ({
  email,
  password,
}))

async function runSeed() {
  return execFileAsync(
    process.execPath,
    [
      join(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs'),
      join(process.cwd(), 'src', 'db', 'seed.ts'),
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
        BETTER_AUTH_URL: baseUrl,
        BETTER_AUTH_SECRET: 'test-secret-at-least-32-characters-long',
      },
      timeout: 120_000,
    },
  )
}

async function loginDemo(account: { email: string; password: string }) {
  const jar = new CookieJar(baseUrl)
  const res = await jar.post('/api/auth/sign-in/email', {
    email: account.email,
    password: account.password,
  })
  expect(res.status).toBe(200)
  return jar
}

type MembershipRow = {
  chamaId: string
  role: string
  chama: { id: string; type: string; minContributionAmount: number }
}

function findSharedOfficerChama(
  rows: ReadonlyArray<MembershipRow>,
  otherRows: ReadonlyArray<MembershipRow>,
) {
  const shared = rows.find(
    (m) =>
      isOfficerRole(m.role) &&
      otherRows.some((n) => n.chamaId === m.chamaId && isOfficerRole(n.role)),
  )
  expect(shared).toBeTruthy()
  if (!shared) throw new Error('Demo accounts share no officer chama')
  return shared
}

async function snapshot() {
  const [wajahiru, odhiambo] = await Promise.all(
    DEMO_ACCOUNTS.map((account) => loginDemo(account)),
  )
  const wajahiruMemberships = await wajahiru.get('/api/chama/memberships')
  const odhiamboMemberships = await odhiambo.get('/api/chama/memberships')
  expect(wajahiruMemberships.status).toBe(200)
  expect(odhiamboMemberships.status).toBe(200)

  const shared = findSharedOfficerChama(
    wajahiruMemberships.body?.memberships ?? [],
    odhiamboMemberships.body?.memberships ?? [],
  )
  expect(shared).toBeTruthy()

  const stats = await wajahiru.get(`/api/chama/${shared.chamaId}/stats`)
  const members = await wajahiru.get(`/api/chama/${shared.chamaId}/members`)
  const contributions = await wajahiru.get(
    `/api/contributions?chamaId=${shared.chamaId}`,
  )
  expect(stats.status).toBe(200)
  expect(members.status).toBe(200)
  expect(contributions.status).toBe(200)

  return {
    chamaId: shared.chamaId,
    stats: stats.body?.stats,
    memberRoles: (members.body?.members ?? []).map((m: any) => m.role).sort(),
    contributionCount: contributions.body?.contributions.length,
    statuses: (contributions.body?.contributions ?? [])
      .map((c: any) => c.status)
      .sort(),
  }
}

describe('demo seed (ticket 07)', () => {
  it('seeds loginable original demo accounts and a complete demo workflow', async () => {
    const seeded = await runSeed()
    expect(seeded.stderr).not.toContain('Error')

    const [wajahiru, odhiambo] = await Promise.all(
      DEMO_ACCOUNTS.map((account) => loginDemo(account)),
    )
    for (const [jar, account] of [
      [wajahiru, DEMO_ACCOUNTS[0]],
      [odhiambo, DEMO_ACCOUNTS[1]],
    ] as const) {
      const session = await jar.get('/api/auth/get-session')
      expect(session.body?.user?.email).toBe(account.email)
    }

    const wMemberships = await wajahiru.get('/api/chama/memberships')
    const oMemberships = await odhiambo.get('/api/chama/memberships')
    const wRows: Array<MembershipRow> = wMemberships.body?.memberships ?? []
    const oRows: Array<MembershipRow> = oMemberships.body?.memberships ?? []
    expect(wRows.length).toBeGreaterThan(0)
    expect(oRows.length).toBeGreaterThan(0)

    const chamaIds = new Set<string>()
    const chamas: Array<any> = []
    for (const membership of [...wRows, ...oRows]) {
      chamaIds.add(membership.chamaId)
      if (!chamas.some((c) => c.id === membership.chama.id)) {
        chamas.push(membership.chama)
      }
    }
    expect(chamaIds.size).toBeGreaterThanOrEqual(2)
    expect(new Set(chamas.map((c) => c.type))).toEqual(
      new Set(['TABLE_BANKING', 'MERRY_GO_ROUND']),
    )
    for (const chamaInfo of chamas) {
      expect(Number.isInteger(chamaInfo.minContributionAmount)).toBe(true)
      expect(chamaInfo.minContributionAmount).toBeGreaterThan(0)
    }

    // Both demo users are officers in at least one shared chama.
    const shared = findSharedOfficerChama(wRows, oRows)
    expect(shared).toBeTruthy()

    for (const jar of [wajahiru, odhiambo]) {
      for (const chamaId of chamaIds) {
        expect((await jar.get(`/api/chama/${chamaId}/members`)).status).toBe(
          200,
        )
        expect((await jar.get(`/api/chama/${chamaId}/stats`)).status).toBe(200)
        expect(
          (await jar.get(`/api/contributions?chamaId=${chamaId}`)).status,
        ).toBe(200)
      }
    }

    const members = await wajahiru.get(`/api/chama/${shared.chamaId}/members`)
    expect(
      new Set((members.body?.members ?? []).map((m: any) => m.role)),
    ).toEqual(new Set(['ADMIN', 'TREASURER', 'SECRETARY', 'MEMBER']))

    const contributions = await wajahiru.get(
      `/api/contributions?chamaId=${shared.chamaId}`,
    )
    const rows = contributions.body?.contributions ?? []
    expect(new Set(rows.map((c: any) => c.status))).toEqual(
      new Set(['PENDING', 'VERIFIED', 'REJECTED']),
    )
    for (const row of rows) {
      expect(row.amount).toBeGreaterThanOrEqual(
        shared.chama.minContributionAmount,
      )
    }

    const verifiedTotal = rows
      .filter((c: any) => c.status === 'VERIFIED')
      .reduce((sum: number, c: any) => sum + c.amount, 0)
    expect(verifiedTotal).toBeGreaterThan(0)

    const stats = await wajahiru.get(`/api/chama/${shared.chamaId}/stats`)
    expect(stats.body?.stats?.totalVerifiedContributions).toBe(verifiedTotal)
    expect(stats.body?.stats?.totalVerifiedContributions).toBeGreaterThan(0)
    expect(stats.body?.stats?.activeMemberCount).toBeGreaterThanOrEqual(4)
    expect(stats.body?.stats?.growthRate).toBeNull()
  })

  it('is re-runnable and leaves the same working demo data', async () => {
    await runSeed()
    const first = await snapshot()
    await runSeed()
    const second = await snapshot()
    expect(second).toEqual(first)
    expect(second.stats?.totalVerifiedContributions).toBeGreaterThan(0)
  })
})
