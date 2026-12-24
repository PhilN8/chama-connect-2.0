import { config } from 'dotenv'

import type {
  ChamaRole,
  ChamaType,
  ContributionStatus,
  PaymentMethod,
} from '#/db/schema'

config({ path: ['.env.local', '.env'] })

const { and, eq, inArray } = await import('drizzle-orm')
const { db, pool } = await import('#/db/index')
const {
  chama,
  CHAMA_ROLES,
  CHAMA_TYPES,
  chamaMembership,
  contribution,
  PAYMENT_METHODS,
  user,
} = await import('#/db/schema')
const { auth } = await import('#/lib/auth')

const DEMO_USERS = [
  {
    key: 'wajahiru',
    name: 'Wajahiru Kamau',
    email: 'wajahiru.kamau@chamaconnect.io',
    password: 'Password@123',
    phoneNumber: '+254712345678',
  },
  {
    key: 'odhiambo',
    name: 'Odhiambo Okoth',
    email: 'odhiambo.okoth@chamaconnect.io',
    password: 'Password@456',
    phoneNumber: '+254723456789',
  },
] as const

const ADDITIONAL_MEMBERS = [
  {
    key: 'amina',
    name: 'Amina Hassan',
    email: 'amina.hassan@chamaconnect.io',
    password: 'Password@123',
    phoneNumber: '+254711000001',
  },
  {
    key: 'brian',
    name: 'Brian Otieno',
    email: 'brian.otieno@chamaconnect.io',
    password: 'Password@123',
    phoneNumber: '+254711000002',
  },
  {
    key: 'cynthia',
    name: 'Cynthia Wambui',
    email: 'cynthia.wambui@chamaconnect.io',
    password: 'Password@123',
    phoneNumber: '+254711000003',
  },
  {
    key: 'david',
    name: 'David Kimani',
    email: 'david.kimani@chamaconnect.io',
    password: 'Password@123',
    phoneNumber: '+254711000004',
  },
] as const

const SEED_USERS = [...DEMO_USERS, ...ADDITIONAL_MEMBERS] as const
type SeedUserKey = (typeof SEED_USERS)[number]['key']

const SEED_CHAMA_IDS = {
  umoja: '11111111-1111-4111-8111-111111111111',
  kilimo: '22222222-2222-4222-8222-222222222222',
} as const

type SeedMembershipPlan = {
  userKey: SeedUserKey
  role: ChamaRole
}

type SeedContributionPlan = {
  contributorKey: SeedUserKey
  amount: number
  paymentMethod: PaymentMethod
  status: Exclude<ContributionStatus, 'SELF_VERIFIED'>
  verifierKey?: SeedUserKey
}

type SeedChamaPlan = {
  id: string
  name: string
  description: string
  type: ChamaType
  minContributionAmount: number
  memberships: ReadonlyArray<SeedMembershipPlan>
  contributions: ReadonlyArray<SeedContributionPlan>
}

const SEED_CHAMAS: ReadonlyArray<SeedChamaPlan> = [
  {
    id: SEED_CHAMA_IDS.umoja,
    name: 'Umoja Table Banking',
    description: 'Weekly savings and lending circle for Umoja market traders',
    type: 'TABLE_BANKING',
    minContributionAmount: 500,
    memberships: [
      { userKey: 'wajahiru', role: 'ADMIN' },
      { userKey: 'odhiambo', role: 'TREASURER' },
      { userKey: 'amina', role: 'SECRETARY' },
      { userKey: 'brian', role: 'MEMBER' },
    ],
    contributions: [
      {
        contributorKey: 'wajahiru',
        amount: 2000,
        paymentMethod: 'MPESA',
        status: 'VERIFIED',
        verifierKey: 'odhiambo',
      },
      {
        contributorKey: 'odhiambo',
        amount: 1500,
        paymentMethod: 'CASH',
        status: 'VERIFIED',
        verifierKey: 'wajahiru',
      },
      {
        contributorKey: 'amina',
        amount: 500,
        paymentMethod: 'MPESA',
        status: 'VERIFIED',
        verifierKey: 'wajahiru',
      },
      {
        contributorKey: 'brian',
        amount: 1000,
        paymentMethod: 'MPESA',
        status: 'PENDING',
      },
      {
        contributorKey: 'odhiambo',
        amount: 2500,
        paymentMethod: 'CASH',
        status: 'PENDING',
      },
      {
        contributorKey: 'wajahiru',
        amount: 700,
        paymentMethod: 'CASH',
        status: 'REJECTED',
        verifierKey: 'odhiambo',
      },
    ],
  },
  {
    id: SEED_CHAMA_IDS.kilimo,
    name: 'Kilimo Merry-Go-Round',
    description: 'Monthly rotating savings for smallholder farmers in Kiambu',
    type: 'MERRY_GO_ROUND',
    minContributionAmount: 1000,
    memberships: [
      { userKey: 'odhiambo', role: 'ADMIN' },
      { userKey: 'cynthia', role: 'TREASURER' },
      { userKey: 'amina', role: 'SECRETARY' },
      { userKey: 'wajahiru', role: 'MEMBER' },
      { userKey: 'david', role: 'MEMBER' },
    ],
    contributions: [
      {
        contributorKey: 'odhiambo',
        amount: 4000,
        paymentMethod: 'MPESA',
        status: 'VERIFIED',
        verifierKey: 'cynthia',
      },
      {
        contributorKey: 'cynthia',
        amount: 1000,
        paymentMethod: 'CASH',
        status: 'VERIFIED',
        verifierKey: 'odhiambo',
      },
      {
        contributorKey: 'david',
        amount: 2500,
        paymentMethod: 'CASH',
        status: 'VERIFIED',
        verifierKey: 'odhiambo',
      },
      {
        contributorKey: 'amina',
        amount: 1200,
        paymentMethod: 'MPESA',
        status: 'PENDING',
      },
      {
        contributorKey: 'wajahiru',
        amount: 1500,
        paymentMethod: 'CASH',
        status: 'PENDING',
      },
      {
        contributorKey: 'wajahiru',
        amount: 1100,
        paymentMethod: 'MPESA',
        status: 'REJECTED',
        verifierKey: 'odhiambo',
      },
    ],
  },
]

function verifierProblem(
  plan: SeedChamaPlan,
  item: SeedContributionPlan,
): string | null {
  const label = `${plan.name} ${item.status} contribution by ${item.contributorKey}`
  if (item.status === 'PENDING') {
    return item.verifierKey ? `${label} must not name a verifier` : null
  }
  if (!item.verifierKey) return `${label} must name a verifier`
  if (item.verifierKey === item.contributorKey) {
    return `${label} must be verified by someone other than its contributor`
  }
  const verifierMembership = plan.memberships.find(
    (membership) => membership.userKey === item.verifierKey,
  )
  if (
    !verifierMembership ||
    (verifierMembership.role !== 'ADMIN' &&
      verifierMembership.role !== 'TREASURER')
  ) {
    return `${label} verifier ${item.verifierKey} must be an active Admin or Treasurer`
  }
  return null
}

function validateSeedPlan() {
  const errors: Array<string> = []
  const seedUserKeys = new Set<SeedUserKey>(SEED_USERS.map((u) => u.key))

  for (const field of ['email', 'phoneNumber'] as const) {
    const seen = new Set<string>()
    for (const seedUser of SEED_USERS) {
      if (seen.has(seedUser[field])) {
        errors.push(`Duplicate seed user ${field}: ${seedUser[field]}`)
      }
      seen.add(seedUser[field])
    }
  }

  const allStatuses = new Set<ContributionStatus>()
  for (const plan of SEED_CHAMAS) {
    if (!CHAMA_TYPES.includes(plan.type)) {
      errors.push(`${plan.name} has invalid type ${plan.type}`)
    }
    if (
      !Number.isInteger(plan.minContributionAmount) ||
      plan.minContributionAmount <= 0
    ) {
      errors.push(
        `${plan.name} has invalid minimum ${plan.minContributionAmount}`,
      )
    }
    for (const membership of plan.memberships) {
      if (!seedUserKeys.has(membership.userKey)) {
        errors.push(
          `${plan.name} references unknown user ${membership.userKey}`,
        )
      }
    }
    for (const role of CHAMA_ROLES) {
      if (!plan.memberships.some((membership) => membership.role === role)) {
        errors.push(`${plan.name} has no ${role} member`)
      }
    }
    for (const item of plan.contributions) {
      allStatuses.add(item.status)
      if (
        !Number.isInteger(item.amount) ||
        item.amount < plan.minContributionAmount
      ) {
        errors.push(
          `${plan.name} contribution by ${item.contributorKey} amount ${item.amount} is below minimum ${plan.minContributionAmount}`,
        )
      }
      if (!PAYMENT_METHODS.includes(item.paymentMethod)) {
        errors.push(
          `${plan.name} contribution has invalid payment method ${item.paymentMethod}`,
        )
      }
      if (
        !plan.memberships.some(
          (membership) => membership.userKey === item.contributorKey,
        )
      ) {
        errors.push(
          `${plan.name} contribution contributor ${item.contributorKey} is not a member`,
        )
      }
      const problem = verifierProblem(plan, item)
      if (problem) errors.push(problem)
    }
  }

  for (const status of ['PENDING', 'VERIFIED', 'REJECTED'] as const) {
    if (!allStatuses.has(status)) {
      errors.push(`Seed contributions do not cover ${status}`)
    }
  }

  const demoKeys = DEMO_USERS.map((demoUser) => demoUser.key)
  const sharedOfficerChama = SEED_CHAMAS.some((plan) =>
    demoKeys.every((key) =>
      plan.memberships.some(
        (membership) =>
          membership.userKey === key &&
          (membership.role === 'ADMIN' || membership.role === 'TREASURER'),
      ),
    ),
  )
  if (!sharedOfficerChama) {
    errors.push(
      'Demo accounts share no chama where both are active Admin or Treasurer',
    )
  }

  if (errors.length > 0) {
    throw new Error(`Seed plan violates invariants:\n- ${errors.join('\n- ')}`)
  }
}

function requireUserId(
  userIds: ReadonlyMap<string, string>,
  key: SeedUserKey,
): string {
  const id = userIds.get(key)
  if (!id) throw new Error(`Seed user ${key} was not created`)
  return id
}

function assertVerifier(
  plan: SeedChamaPlan,
  item: SeedContributionPlan,
): SeedUserKey {
  const problem = verifierProblem(plan, item)
  if (problem) throw new Error(`Seed invariant failed: ${problem}`)
  if (!item.verifierKey) {
    throw new Error(
      `Seed invariant failed: ${plan.name} contribution by ${item.contributorKey} must name a verifier`,
    )
  }
  return item.verifierKey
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
  plannedStatus: ContributionStatus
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
        if (item.status !== 'PENDING') {
          const verifierKey = assertVerifier(plan, item)
          verifierId = requireUserId(userIds, verifierKey)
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

  for (const plan of SEED_CHAMAS) {
    const dbChama = persistedChamas.find((row) => row.id === plan.id)
    if (!dbChama) {
      violations.push(`Seeded chama ${plan.name} is missing`)
      continue
    }
    if (!CHAMA_TYPES.includes(dbChama.type as ChamaType)) {
      violations.push(`${plan.name} has invalid type ${dbChama.type}`)
    }
    if (
      !Number.isInteger(dbChama.minContributionAmount) ||
      dbChama.minContributionAmount <= 0
    ) {
      violations.push(
        `${plan.name} has invalid minimum ${dbChama.minContributionAmount}`,
      )
    }
    for (const role of CHAMA_ROLES) {
      if (
        !persistedMemberships.some(
          (membership) =>
            membership.chamaId === plan.id &&
            membership.role === role &&
            membership.status === 'ACTIVE',
        )
      ) {
        violations.push(`${plan.name} has no active ${role} member`)
      }
    }
    for (const row of persistedContributions.filter(
      (item) => item.chamaId === plan.id,
    )) {
      if (
        !Number.isInteger(row.amount) ||
        row.amount < dbChama.minContributionAmount
      ) {
        violations.push(
          `${plan.name} contribution ${row.id} amount ${row.amount} is below minimum ${dbChama.minContributionAmount}`,
        )
      }
    }
  }

  const statuses = new Set(persistedContributions.map((row) => row.status))
  for (const status of ['PENDING', 'VERIFIED', 'REJECTED'] as const) {
    if (!statuses.has(status)) {
      violations.push(`Seeded data has no ${status} contribution`)
    }
  }

  for (const entry of seeded) {
    const row = persistedContributions.find((item) => item.id === entry.id)
    if (!row) {
      violations.push(`Seeded contribution ${entry.id} is missing`)
      continue
    }
    if (row.status !== entry.plannedStatus) {
      violations.push(
        `Seeded contribution ${entry.id} has status ${row.status}, expected ${entry.plannedStatus}`,
      )
    }
    if (row.status === 'VERIFIED' || row.status === 'REJECTED') {
      if (!entry.verifierId) {
        violations.push(
          `Seeded contribution ${entry.id} has no verifier recorded`,
        )
      } else if (entry.verifierId === entry.contributorId) {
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
          (verifierMembership.role !== 'ADMIN' &&
            verifierMembership.role !== 'TREASURER')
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
  const sharedOfficerChama = SEED_CHAMAS.some(
    (plan) =>
      demoIds.length === DEMO_USERS.length &&
      demoIds.every((userId) =>
        persistedMemberships.some(
          (membership) =>
            membership.chamaId === plan.id &&
            membership.userId === userId &&
            membership.status === 'ACTIVE' &&
            (membership.role === 'ADMIN' || membership.role === 'TREASURER'),
        ),
      ),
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
