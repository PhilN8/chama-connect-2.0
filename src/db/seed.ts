import { config } from 'dotenv'

import {
  DEMO_USERS,
  SEED_CHAMAS,
  SEED_USERS,
  amountBelowMinimum,
  hasSharedOfficerChama,
  isDecidedStatus,
  isOfficerRole,
  minimumAmountProblem,
  missingRequiredRoles,
  missingRequiredStatuses,
  resolveVerifier,
  validateSeedPlan,
} from './seed-plan.ts'

import type { SeededContributionStatus, SeedUserKey } from './seed-plan.ts'
import type { ChamaType } from '#/db/schema'

config({ path: ['.env.local', '.env'] })

const { and, eq, inArray } = await import('drizzle-orm')
const { db, pool } = await import('#/db/index')
const { chama, CHAMA_TYPES, chamaMembership, contribution, user } =
  await import('#/db/schema')
const { auth } = await import('#/lib/auth')

function requireUserId(
  userIds: ReadonlyMap<string, string>,
  key: SeedUserKey,
): string {
  const id = userIds.get(key)
  if (!id) throw new Error(`Seed user ${key} was not created`)
  return id
}

async function resetSeedData() {
  await db.delete(chama).where(
    inArray(
      chama.id,
      SEED_CHAMAS.map((plan) => plan.id),
    ),
  )
  await db.delete(user).where(
    inArray(
      user.email,
      SEED_USERS.map((seedUser) => seedUser.email),
    ),
  )
}

async function createSeedUsers(): Promise<Map<string, string>> {
  const userIds = new Map<string, string>()
  for (const seedUser of SEED_USERS) {
    const result = await auth.api.signUpEmail({
      body: {
        name: seedUser.name,
        email: seedUser.email,
        password: seedUser.password,
        phoneNumber: seedUser.phoneNumber,
      },
    })
    userIds.set(seedUser.key, result.user.id)
  }
  return userIds
}

type SeededContribution = {
  id: string
  chamaId: string
  contributorId: string
  verifierId: string | null
  plannedStatus: SeededContributionStatus
}

async function writeSeedData(
  userIds: ReadonlyMap<string, string>,
): Promise<Array<SeededContribution>> {
  return db.transaction(async (tx) => {
    const seeded: Array<SeededContribution> = []
    for (const plan of SEED_CHAMAS) {
      await tx.insert(chama).values({
        id: plan.id,
        name: plan.name,
        description: plan.description,
        type: plan.type,
        minContributionAmount: plan.minContributionAmount,
      })
      await tx.insert(chamaMembership).values(
        plan.memberships.map((membership) => ({
          chamaId: plan.id,
          userId: requireUserId(userIds, membership.userKey),
          role: membership.role,
          status: 'ACTIVE' as const,
        })),
      )
      for (const item of plan.contributions) {
        const contributorId = requireUserId(userIds, item.contributorKey)
        const [created] = await tx
          .insert(contribution)
          .values({
            chamaId: plan.id,
            userId: contributorId,
            amount: item.amount,
            paymentMethod: item.paymentMethod,
            status: 'PENDING',
          })
          .returning()

        let verifierId: string | null = null
        if (isDecidedStatus(item.status)) {
          const resolution = resolveVerifier(plan, item)
          if (resolution.kind !== 'verifier') {
            throw new Error(
              `Seed invariant failed: ${
                resolution.kind === 'invalid'
                  ? resolution.problem
                  : `${plan.name} contribution by ${item.contributorKey} has no verifier`
              }`,
            )
          }
          verifierId = requireUserId(userIds, resolution.verifierKey)
          const decided = await tx
            .update(contribution)
            .set({ status: item.status })
            .where(
              and(
                eq(contribution.id, created.id),
                eq(contribution.status, 'PENDING'),
              ),
            )
            .returning()
          if (decided.length === 0) {
            throw new Error(
              `Seed invariant failed: ${plan.name} contribution ${created.id} was not pending`,
            )
          }
        }
        seeded.push({
          id: created.id,
          chamaId: plan.id,
          contributorId,
          verifierId,
          plannedStatus: item.status,
        })
      }
    }
    return seeded
  })
}

async function verifySeedData(
  userIds: ReadonlyMap<string, string>,
  seeded: ReadonlyArray<SeededContribution>,
) {
  const violations: Array<string> = []

  for (const demoUser of DEMO_USERS) {
    try {
      await auth.api.signInEmail({
        body: { email: demoUser.email, password: demoUser.password },
      })
    } catch (error) {
      violations.push(
        `Demo account ${demoUser.email} cannot sign in: ${
          error instanceof Error ? error.message : String(error)
        }`,
      )
    }
  }

  const seedChamaIds = SEED_CHAMAS.map((plan) => plan.id)
  const persistedChamas = await db
    .select()
    .from(chama)
    .where(inArray(chama.id, seedChamaIds))
  const persistedMemberships = await db
    .select()
    .from(chamaMembership)
    .where(inArray(chamaMembership.chamaId, seedChamaIds))
  const persistedContributions = await db
    .select()
    .from(contribution)
    .where(inArray(contribution.chamaId, seedChamaIds))

  if (persistedContributions.length !== seeded.length) {
    violations.push(
      `Expected ${seeded.length} seeded contributions, found ${persistedContributions.length}`,
    )
  }

  for (const plan of SEED_CHAMAS) {
    const dbChama = persistedChamas.find((row) => row.id === plan.id)
    if (!dbChama) {
      violations.push(`Seeded chama ${plan.name} is missing`)
      continue
    }
    if (!CHAMA_TYPES.includes(dbChama.type as ChamaType)) {
      violations.push(`${plan.name} has invalid type ${dbChama.type}`)
    }
    const minimumProblem = minimumAmountProblem(dbChama.minContributionAmount)
    if (minimumProblem) {
      violations.push(`${plan.name} has ${minimumProblem}`)
    }
    const chamaMemberships = persistedMemberships.filter(
      (membership) => membership.chamaId === plan.id,
    )
    for (const role of missingRequiredRoles(
      chamaMemberships
        .filter((membership) => membership.status === 'ACTIVE')
        .map((membership) => membership.role),
    )) {
      violations.push(`${plan.name} has no active ${role} member`)
    }
    for (const row of persistedContributions.filter(
      (item) => item.chamaId === plan.id,
    )) {
      if (amountBelowMinimum(dbChama.minContributionAmount, row.amount)) {
        violations.push(
          `${plan.name} contribution ${row.id} amount ${row.amount} is below minimum ${dbChama.minContributionAmount}`,
        )
      }
    }
  }

  for (const status of missingRequiredStatuses(
    persistedContributions.map((row) => row.status),
  )) {
    violations.push(`Seeded data has no ${status} contribution`)
  }

  for (const entry of seeded) {
    const row = persistedContributions.find((item) => item.id === entry.id)
    if (!row) {
      violations.push(`Seeded contribution ${entry.id} is missing`)
      continue
    }
    if (row.userId !== entry.contributorId) {
      violations.push(
        `Seeded contribution ${entry.id} belongs to user ${row.userId}, expected contributor ${entry.contributorId}`,
      )
    }
    if (row.status !== entry.plannedStatus) {
      violations.push(
        `Seeded contribution ${entry.id} has status ${row.status}, expected ${entry.plannedStatus}`,
      )
    }
    if (isDecidedStatus(row.status)) {
      if (!entry.verifierId) {
        violations.push(
          `Seeded contribution ${entry.id} has no verifier recorded`,
        )
      } else if (entry.verifierId === row.userId) {
        violations.push(
          `Seeded contribution ${entry.id} was verified by its contributor`,
        )
      } else {
        const verifierMembership = persistedMemberships.find(
          (membership) =>
            membership.chamaId === entry.chamaId &&
            membership.userId === entry.verifierId,
        )
        if (
          !verifierMembership ||
          verifierMembership.status !== 'ACTIVE' ||
          !isOfficerRole(verifierMembership.role)
        ) {
          violations.push(
            `Seeded contribution ${entry.id} verifier is not an active Admin or Treasurer`,
          )
        }
      }
    }
  }

  const demoIds = DEMO_USERS.map((demoUser) =>
    userIds.get(demoUser.key),
  ).filter((id): id is string => Boolean(id))
  const sharedOfficerChama =
    demoIds.length === DEMO_USERS.length &&
    hasSharedOfficerChama(
      SEED_CHAMAS.map((plan) =>
        persistedMemberships
          .filter((membership) => membership.chamaId === plan.id)
          .map((membership) => ({
            userKey: membership.userId,
            role: membership.role,
            active: membership.status === 'ACTIVE',
          })),
      ),
      demoIds,
    )
  if (!sharedOfficerChama) {
    violations.push(
      'Demo accounts share no chama where both are active Admin or Treasurer',
    )
  }

  if (violations.length > 0) {
    throw new Error(`Seed verification failed:\n- ${violations.join('\n- ')}`)
  }
}

async function main() {
  validateSeedPlan()
  await resetSeedData()
  const userIds = await createSeedUsers()
  const seeded = await writeSeedData(userIds)
  await verifySeedData(userIds, seeded)
  console.log(
    `Seeded ${SEED_USERS.length} users, ${SEED_CHAMAS.length} chamas, ${seeded.length} contributions`,
  )
}

try {
  await main()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await pool.end()
}
