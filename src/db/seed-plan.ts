import { CHAMA_ROLES } from './schema.ts'

import type { ChamaRole, ChamaType, PaymentMethod } from './schema.ts'

export const DEMO_USERS = [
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

export const SEED_USERS = [...DEMO_USERS, ...ADDITIONAL_MEMBERS] as const
export type SeedUserKey = (typeof SEED_USERS)[number]['key']

const SEED_CHAMA_IDS = {
  umoja: '11111111-1111-4111-8111-111111111111',
  kilimo: '22222222-2222-4222-8222-222222222222',
} as const

export const SEEDED_STATUSES = ['PENDING', 'VERIFIED', 'REJECTED'] as const
export type SeededContributionStatus = (typeof SEEDED_STATUSES)[number]

type SeedMembershipPlan = {
  userKey: SeedUserKey
  role: ChamaRole
}

type SeedContributionPlan = {
  contributorKey: SeedUserKey
  amount: number
  paymentMethod: PaymentMethod
  status: SeededContributionStatus
  verifierKey?: SeedUserKey
}

export type SeedChamaPlan = {
  id: string
  name: string
  description: string
  type: ChamaType
  minContributionAmount: number
  memberships: ReadonlyArray<SeedMembershipPlan>
  contributions: ReadonlyArray<SeedContributionPlan>
}

export const SEED_CHAMAS: ReadonlyArray<SeedChamaPlan> = [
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

export function isOfficerRole(role: string): boolean {
  return role === 'ADMIN' || role === 'TREASURER'
}

export function isDecidedStatus(status: string): boolean {
  return status === 'VERIFIED' || status === 'REJECTED'
}

export function minimumAmountProblem(minimum: number): string | null {
  if (!Number.isInteger(minimum) || minimum <= 0) {
    return `invalid minimum ${minimum}`
  }
  return null
}

export function amountBelowMinimum(minimum: number, amount: number): boolean {
  return !Number.isInteger(amount) || amount < minimum
}

export function missingRequiredRoles(activeRoles: Iterable<string>) {
  const present = new Set(activeRoles)
  return CHAMA_ROLES.filter((role) => !present.has(role))
}

export function missingRequiredStatuses(statuses: Iterable<string>) {
  const present = new Set(statuses)
  return SEEDED_STATUSES.filter((status) => !present.has(status))
}

type OfficerMembership = {
  userKey: string
  role: string
  active: boolean
}

export function hasSharedOfficerChama(
  chamaMemberships: ReadonlyArray<ReadonlyArray<OfficerMembership>>,
  demoKeys: ReadonlyArray<string>,
): boolean {
  return chamaMemberships.some((memberships) =>
    demoKeys.every((key) =>
      memberships.some(
        (membership) =>
          membership.userKey === key &&
          membership.active &&
          isOfficerRole(membership.role),
      ),
    ),
  )
}

type VerifierResolution =
  | { kind: 'none' }
  | { kind: 'verifier'; verifierKey: SeedUserKey }
  | { kind: 'invalid'; problem: string }

export function resolveVerifier(
  plan: SeedChamaPlan,
  item: SeedContributionPlan,
): VerifierResolution {
  const label = `${plan.name} ${item.status} contribution by ${item.contributorKey}`
  if (!isDecidedStatus(item.status)) {
    return item.verifierKey
      ? { kind: 'invalid', problem: `${label} must not name a verifier` }
      : { kind: 'none' }
  }
  if (!item.verifierKey) {
    return { kind: 'invalid', problem: `${label} must name a verifier` }
  }
  if (item.verifierKey === item.contributorKey) {
    return {
      kind: 'invalid',
      problem: `${label} must be verified by someone other than its contributor`,
    }
  }
  const verifierMembership = plan.memberships.find(
    (membership) => membership.userKey === item.verifierKey,
  )
  if (!verifierMembership || !isOfficerRole(verifierMembership.role)) {
    return {
      kind: 'invalid',
      problem: `${label} verifier ${item.verifierKey} must be an active Admin or Treasurer`,
    }
  }
  return { kind: 'verifier', verifierKey: item.verifierKey }
}

export function validateSeedPlan() {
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

  for (const plan of SEED_CHAMAS) {
    const minimumProblem = minimumAmountProblem(plan.minContributionAmount)
    if (minimumProblem) errors.push(`${plan.name} has ${minimumProblem}`)

    for (const membership of plan.memberships) {
      if (!seedUserKeys.has(membership.userKey)) {
        errors.push(
          `${plan.name} references unknown user ${membership.userKey}`,
        )
      }
    }
    for (const role of missingRequiredRoles(
      plan.memberships.map((membership) => membership.role),
    )) {
      errors.push(`${plan.name} has no ${role} member`)
    }
    for (const item of plan.contributions) {
      if (amountBelowMinimum(plan.minContributionAmount, item.amount)) {
        errors.push(
          `${plan.name} contribution by ${item.contributorKey} amount ${item.amount} is below minimum ${plan.minContributionAmount}`,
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
      const resolution = resolveVerifier(plan, item)
      if (resolution.kind === 'invalid') errors.push(resolution.problem)
    }
  }

  for (const status of missingRequiredStatuses(
    SEED_CHAMAS.flatMap((plan) =>
      plan.contributions.map((item) => item.status),
    ),
  )) {
    errors.push(`Seed contributions do not cover ${status}`)
  }

  const sharedOfficerChama = hasSharedOfficerChama(
    SEED_CHAMAS.map((plan) =>
      plan.memberships.map((membership) => ({
        userKey: membership.userKey,
        role: membership.role,
        active: true,
      })),
    ),
    DEMO_USERS.map((demoUser) => demoUser.key),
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
