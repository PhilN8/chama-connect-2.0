import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const GLOBAL_ROLES = ['USER', 'SYSTEM_ADMIN'] as const
export type GlobalRole = (typeof GLOBAL_ROLES)[number]

export const user = pgTable(
  'user',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    phoneNumber: text('phone_number').notNull(),
    globalRole: text('global_role').notNull().default(GLOBAL_ROLES[0]),
    image: text('image'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      'user_global_role_check',
      sql`${table.globalRole} IN ('USER', 'SYSTEM_ADMIN')`,
    ),
  ],
)

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export const CHAMA_TYPES = ['TABLE_BANKING', 'MERRY_GO_ROUND'] as const
export type ChamaType = (typeof CHAMA_TYPES)[number]

export const CHAMA_ROLES = [
  'ADMIN',
  'TREASURER',
  'SECRETARY',
  'MEMBER',
] as const
export type ChamaRole = (typeof CHAMA_ROLES)[number]

export const MEMBERSHIP_STATUSES = ['ACTIVE', 'PENDING', 'DEACTIVATED'] as const
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number]

export const chama = pgTable(
  'chama',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text('name').notNull(),
    description: text('description').notNull(),
    type: text('type').notNull(),
    minContributionAmount: integer('min_contribution_amount').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      'chama_type_check',
      sql`${table.type} IN ('TABLE_BANKING', 'MERRY_GO_ROUND')`,
    ),
    check(
      'chama_min_contribution_check',
      sql`${table.minContributionAmount} > 0`,
    ),
  ],
)

export const chamaMembership = pgTable(
  'chama_membership',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    chamaId: text('chama_id')
      .notNull()
      .references(() => chama.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    status: text('status').notNull().default('ACTIVE'),
    joinedAt: timestamp('joined_at').notNull().defaultNow(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      'chama_membership_role_check',
      sql`${table.role} IN ('ADMIN', 'TREASURER', 'SECRETARY', 'MEMBER')`,
    ),
    check(
      'chama_membership_status_check',
      sql`${table.status} IN ('ACTIVE', 'PENDING', 'DEACTIVATED')`,
    ),
    uniqueIndex('chama_membership_chama_user_unique').on(
      table.chamaId,
      table.userId,
    ),
  ],
)

export const INVITATION_STATUSES = ['PENDING', 'ACCEPTED', 'EXPIRED'] as const
export type InvitationStatus = (typeof INVITATION_STATUSES)[number]

export const invitation = pgTable(
  'invitation',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    chamaId: text('chama_id')
      .notNull()
      .references(() => chama.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    role: text('role').notNull(),
    status: text('status').notNull().default('PENDING'),
    invitedById: text('invited_by_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      'invitation_role_check',
      sql`${table.role} IN ('ADMIN', 'TREASURER', 'SECRETARY', 'MEMBER')`,
    ),
    check(
      'invitation_status_check',
      sql`${table.status} IN ('PENDING', 'ACCEPTED', 'EXPIRED')`,
    ),
    uniqueIndex('invitation_pending_chama_email_unique')
      .on(table.chamaId, table.email)
      .where(sql`${table.status} = 'PENDING'`),
  ],
)

export const PAYMENT_METHODS = ['CASH', 'MPESA'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const CONTRIBUTION_STATUSES = [
  'PENDING',
  'VERIFIED',
  'REJECTED',
  'SELF_VERIFIED',
] as const
export type ContributionStatus = (typeof CONTRIBUTION_STATUSES)[number]

export const contribution = pgTable(
  'contribution',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    chamaId: text('chama_id')
      .notNull()
      .references(() => chama.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(),
    paymentMethod: text('payment_method').notNull(),
    status: text('status').notNull().default('PENDING'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check('contribution_amount_check', sql`${table.amount} > 0`),
    check(
      'contribution_payment_method_check',
      sql`${table.paymentMethod} IN ('CASH', 'MPESA')`,
    ),
    check(
      'contribution_status_check',
      sql`${table.status} IN ('PENDING', 'VERIFIED', 'REJECTED', 'SELF_VERIFIED')`,
    ),
  ],
)

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})
