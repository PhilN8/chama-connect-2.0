import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  changePassword,
  getProfile,
  toChangePasswordRequest,
  toProfile,
  toUpdateProfilePayload,
  updateProfile,
} from '../src/lib/profile-api'
import { changePasswordSchema, profileInfoSchema } from '../src/lib/validation'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

const profileDto = {
  id: 'u1',
  name: '  Wanjiru Kamau  ',
  email: 'wanjiru@example.com',
  emailVerified: true,
  phoneNumber: '+254712345678',
  globalRole: 'USER',
  image: null,
  createdAt: '2026-01-02T03:04:05.000Z',
  updatedAt: '2026-01-03T03:04:05.000Z',
}

describe('frontend profile validation', () => {
  it('normalizes profile name and Kenyan phone number', () => {
    expect(
      profileInfoSchema.parse({
        name: '  Wanjiru Kamau  ',
        phoneNumber: '0712 345 678',
      }),
    ).toEqual({
      name: 'Wanjiru Kamau',
      phoneNumber: '+254712345678',
    })
  })

  it('rejects blank or overly long names and invalid phone numbers', () => {
    expect(
      profileInfoSchema.safeParse({
        name: '   ',
        phoneNumber: '0712345678',
      }).success,
    ).toBe(false)
    expect(
      profileInfoSchema.safeParse({
        name: 'a'.repeat(101),
        phoneNumber: '0712345678',
      }).success,
    ).toBe(false)
    expect(
      profileInfoSchema.safeParse({
        name: 'Wanjiru',
        phoneNumber: '12345',
      }).success,
    ).toBe(false)
  })

  it('validates password changes including confirmation and length rules', () => {
    const valid = changePasswordSchema.parse({
      currentPassword: 'Password@123',
      newPassword: 'NewPassword@123',
      confirmPassword: 'NewPassword@123',
    })
    expect(valid).toEqual({
      currentPassword: 'Password@123',
      newPassword: 'NewPassword@123',
      confirmPassword: 'NewPassword@123',
    })

    const mismatch = changePasswordSchema.safeParse({
      currentPassword: 'Password@123',
      newPassword: 'NewPassword@123',
      confirmPassword: 'Different@123',
    })
    expect(mismatch.success).toBe(false)
    if (!mismatch.success) {
      expect(mismatch.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['confirmPassword'],
          message: "Passwords don't match",
        }),
      )
    }

    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'Password@123',
        newPassword: 'short',
        confirmPassword: 'short',
      }).success,
    ).toBe(false)
    expect(
      changePasswordSchema.safeParse({
        currentPassword: '',
        newPassword: 'NewPassword@123',
        confirmPassword: 'NewPassword@123',
      }).success,
    ).toBe(false)
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'Password@123',
        newPassword: 'a'.repeat(129),
        confirmPassword: 'a'.repeat(129),
      }).success,
    ).toBe(false)
  })
})

describe('frontend profile api adapters', () => {
  it('maps a profile response including role and dates', () => {
    const profile = toProfile(profileDto)
    expect(profile).toEqual({
      id: 'u1',
      name: '  Wanjiru Kamau  ',
      email: 'wanjiru@example.com',
      emailVerified: true,
      phoneNumber: '+254712345678',
      globalRole: 'USER',
      image: null,
      createdAt: new Date('2026-01-02T03:04:05.000Z'),
      updatedAt: new Date('2026-01-03T03:04:05.000Z'),
    })

    expect(() =>
      toProfile({ ...profileDto, globalRole: 'SUPER_ADMIN' }),
    ).toThrow('Unexpected global role')
  })

  it('loads the profile from the profile endpoint', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ user: profileDto }))

    const profile = await getProfile()

    expect(profile.email).toBe('wanjiru@example.com')
    expect(profile.globalRole).toBe('USER')
    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/profile/me')
    expect(init?.method).toBe('GET')
  })

  it('maps profile updates to only the backend update fields', async () => {
    expect(
      toUpdateProfilePayload({
        name: 'Wanjiru Kamau',
        phoneNumber: '+254712345678',
      }),
    ).toEqual({
      name: 'Wanjiru Kamau',
      phoneNumber: '+254712345678',
    })

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        user: {
          ...profileDto,
          name: 'Wanjiru Kamau',
          phoneNumber: '+254712345678',
        },
      }),
    )

    const profile = await updateProfile({
      name: 'Wanjiru Kamau',
      phoneNumber: '+254712345678',
    })

    expect(profile.name).toBe('Wanjiru Kamau')
    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/profile/update')
    expect(init?.method).toBe('PUT')
    expect(JSON.parse(String(init?.body))).toEqual({
      name: 'Wanjiru Kamau',
      phoneNumber: '+254712345678',
    })
  })

  it('changes the password without sending the confirmation field', async () => {
    expect(
      toChangePasswordRequest({
        currentPassword: 'Password@123',
        newPassword: 'NewPassword@123',
        confirmPassword: 'NewPassword@123',
      }),
    ).toEqual({
      currentPassword: 'Password@123',
      newPassword: 'NewPassword@123',
    })

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ ok: true }))

    await changePassword({
      currentPassword: 'Password@123',
      newPassword: 'NewPassword@123',
      confirmPassword: 'NewPassword@123',
    })

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/profile/change-password')
    expect(init?.method).toBe('PUT')
    expect(JSON.parse(String(init?.body))).toEqual({
      currentPassword: 'Password@123',
      newPassword: 'NewPassword@123',
    })
  })

  it('surfaces API password errors with their message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'Invalid password' }, 401),
    )

    await expect(
      changePassword({
        currentPassword: 'WrongPassword@123',
        newPassword: 'NewPassword@123',
        confirmPassword: 'NewPassword@123',
      }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Invalid password',
    })
  })
})
