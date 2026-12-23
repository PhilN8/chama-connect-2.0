import { z } from 'zod'

export function normalizeKenyanPhone(value: string): string | null {
  const cleaned = value.replace(/[\s-]/g, '')
  const match = cleaned.match(/^(?:\+254|0)([17]\d{8})$/)
  return match ? `+254${match[1]}` : null
}

export const kenyanPhoneSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const normalized = normalizeKenyanPhone(value)
    if (!normalized) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a valid Kenyan phone number',
      })
      return z.NEVER
    }
    return normalized
  })
