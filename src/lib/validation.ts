import { z } from 'zod'

import { kenyanPhoneSchema } from '#/lib/phone'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '#/lib/password-policy'

export { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '#/lib/password-policy'

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')

const passwordSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
  )
  .max(
    PASSWORD_MAX_LENGTH,
    `Password must be at most ${PASSWORD_MAX_LENGTH} characters`,
  )

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
})

export type SignInValues = z.input<typeof signInSchema>

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name must be at most 100 characters'),
    email: emailSchema,
    phone: kenyanPhoneSchema,
    password: passwordSchema,
    passwordConfirm: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    message: "Passwords don't match",
    path: ['passwordConfirm'],
  })

export type SignUpValues = z.input<typeof signUpSchema>
export type SignUpPayload = z.output<typeof signUpSchema>

/** Only allow internal application paths as post-sign-in destinations. */
export function safeNextPath(
  value: string | null | undefined,
  fallback: string = '/dashboard',
): string {
  if (typeof value !== 'string') return fallback
  const candidate = value.trim()
  if (!candidate.startsWith('/')) return fallback
  if (candidate.startsWith('//')) return fallback
  if (candidate.includes('\\')) return fallback
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(candidate)) return fallback
  return candidate
}
