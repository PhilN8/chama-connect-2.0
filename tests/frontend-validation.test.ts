import { describe, expect, it } from 'vitest'

import { safeNextPath, signInSchema, signUpSchema } from '../src/lib/validation'

const validSignUp = {
  fullName: '  Wanjiru Kamau  ',
  email: '  Wanjiru@Example.com ',
  phone: '0712345678',
  password: 'Password@123',
  passwordConfirm: 'Password@123',
}

describe('frontend auth validation', () => {
  it('accepts a valid sign-up and normalizes email, name, and Kenyan phone', () => {
    const result = signUpSchema.parse(validSignUp)

    expect(result).toEqual({
      fullName: 'Wanjiru Kamau',
      email: 'wanjiru@example.com',
      phone: '+254712345678',
      password: 'Password@123',
      passwordConfirm: 'Password@123',
    })
  })

  it('accepts +254, 07, and 01 phone formats', () => {
    expect(
      signUpSchema.parse({ ...validSignUp, phone: '+254 712-345-678' }).phone,
    ).toBe('+254712345678')
    expect(
      signUpSchema.parse({ ...validSignUp, phone: '0112345678' }).phone,
    ).toBe('+254112345678')
  })

  it('rejects invalid Kenyan phone numbers', () => {
    for (const phone of ['12345', '0812345678', '071234567', '']) {
      const result = signUpSchema.safeParse({ ...validSignUp, phone })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(
          'Enter a valid Kenyan phone number',
        )
      }
    }
  })

  it('rejects a password confirmation mismatch on the confirm field', () => {
    const result = signUpSchema.safeParse({
      ...validSignUp,
      passwordConfirm: 'Different@123',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['passwordConfirm'],
          message: "Passwords don't match",
        }),
      )
    }
  })

  it('rejects short or overly long passwords', () => {
    expect(
      signUpSchema.safeParse({
        ...validSignUp,
        password: 'short',
        passwordConfirm: 'short',
      }).success,
    ).toBe(false)
    expect(
      signUpSchema.safeParse({
        ...validSignUp,
        password: 'a'.repeat(129),
        passwordConfirm: 'a'.repeat(129),
      }).success,
    ).toBe(false)
  })

  it('rejects short names and invalid emails', () => {
    expect(
      signUpSchema.safeParse({ ...validSignUp, fullName: 'A' }).success,
    ).toBe(false)
    expect(
      signUpSchema.safeParse({ ...validSignUp, email: 'not-an-email' }).success,
    ).toBe(false)
  })

  it('validates sign-in email and password presence', () => {
    const ok = signInSchema.parse({
      email: ' Wajahiru.Kamau@ChamaConnect.io ',
      password: 'Password@123',
    })
    expect(ok).toEqual({
      email: 'wajahiru.kamau@chamaconnect.io',
      password: 'Password@123',
    })
    expect(
      signInSchema.safeParse({ email: 'bad', password: 'x' }).success,
    ).toBe(false)
    expect(
      signInSchema.safeParse({ email: 'a@b.com', password: '' }).success,
    ).toBe(false)
  })

  it('only allows internal next paths', () => {
    expect(safeNextPath('/dashboard')).toBe('/dashboard')
    expect(safeNextPath('/dashboard/members?role=ADMIN')).toBe(
      '/dashboard/members?role=ADMIN',
    )

    for (const unsafe of [
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      'javascript:alert(1)',
      'dashboard',
      '/dashboard\nInjected',
      '',
      undefined,
      null,
    ]) {
      expect(safeNextPath(unsafe)).toBe('/dashboard')
    }

    expect(safeNextPath('https://evil.example', '/sign-in')).toBe('/sign-in')
  })
})
