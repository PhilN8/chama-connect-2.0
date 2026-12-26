import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { tanstackStartCookies } from 'better-auth/tanstack-start'

import { db } from '#/db/index'
import { account, GLOBAL_ROLES, session, user, verification } from '#/db/schema'
import { kenyanPhoneSchema } from '#/lib/phone'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '#/lib/password-policy'

export { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '#/lib/password-policy'

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: { user, session, account, verification },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
  },
  user: {
    additionalFields: {
      phoneNumber: {
        type: 'string',
        required: true,
        validator: { input: kenyanPhoneSchema },
      },
      globalRole: {
        type: 'string',
        required: false,
        input: false,
        defaultValue: GLOBAL_ROLES[0],
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  plugins: [tanstackStartCookies()],
})
