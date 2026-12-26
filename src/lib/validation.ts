import { z } from 'zod'

import { CHAMA_ROLES, CHAMA_TYPES, PAYMENT_METHODS } from '#/lib/chama-types'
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

export const chamaDetailsSchema = z.object({
  name: z.string().trim().min(1, 'Chama name is required'),
  description: z.string().trim().min(1, 'Description is required'),
  type: z.enum(CHAMA_TYPES),
  minContributionAmount: z
    .string()
    .trim()
    .min(1, 'Minimum contribution is required')
    .regex(/^[1-9]\d*$/, 'Minimum contribution must be a positive whole number')
    .transform(Number)
    .refine(
      (value) => Number.isSafeInteger(value) && value > 0,
      'Minimum contribution must be a positive whole number',
    ),
})

export type ChamaDetailsInput = z.input<typeof chamaDetailsSchema>
export type ChamaDetails = z.output<typeof chamaDetailsSchema>

export const invitationDraftSchema = z.object({
  email: emailSchema,
  role: z.enum(CHAMA_ROLES),
})

export type InvitationDraftInput = z.input<typeof invitationDraftSchema>
export type InvitationDraft = z.output<typeof invitationDraftSchema>

export function recordContributionSchema(minimumAmount: number) {
  return z.object({
    amount: z
      .string()
      .trim()
      .min(1, 'Amount is required')
      .regex(/^\d+$/, 'Enter a whole amount in KES')
      .transform(Number)
      .refine(
        (value) => Number.isSafeInteger(value) && value >= minimumAmount,
        `Amount must be at least KES ${minimumAmount.toLocaleString('en-KE')}`,
      ),
    paymentMethod: z.enum(PAYMENT_METHODS),
  })
}

export type ContributionDraftInput = z.input<
  ReturnType<typeof recordContributionSchema>
>
export type ContributionDraft = z.output<
  ReturnType<typeof recordContributionSchema>
>

export const profileInfoSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters'),
  phoneNumber: kenyanPhoneSchema,
})

export type ProfileInfoInput = z.input<typeof profileInfoSchema>
export type ProfileInfo = z.output<typeof profileInfoSchema>

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

export type ChangePasswordValues = z.input<typeof changePasswordSchema>
export type ChangePasswordPayload = z.output<typeof changePasswordSchema>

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
