import { apiGet, apiPut } from '#/lib/api'
import type { GlobalRole } from '#/db/schema'
import type { ChangePasswordPayload, ProfileInfo } from '#/lib/validation'

export const GLOBAL_ROLES = ['USER', 'SYSTEM_ADMIN'] as const

export const GLOBAL_ROLE_LABELS: Record<GlobalRole, string> = {
  USER: 'User',
  SYSTEM_ADMIN: 'System Admin',
}

export interface ProfileDto {
  id: string
  name: string
  email: string
  emailVerified: boolean
  phoneNumber: string
  globalRole: string
  image: string | null
  createdAt: string
  updatedAt?: string
}

export interface Profile {
  id: string
  name: string
  email: string
  emailVerified: boolean
  phoneNumber: string
  globalRole: GlobalRole
  image: string | null
  createdAt: Date
  updatedAt?: Date
}

export interface UpdateProfilePayload {
  name: string
  phoneNumber: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export function parseGlobalRole(value: string): GlobalRole {
  if ((GLOBAL_ROLES as readonly string[]).includes(value)) {
    return value as GlobalRole
  }
  throw new Error(`Unexpected global role: ${value}`)
}

export function toProfile(dto: ProfileDto): Profile {
  return {
    id: dto.id,
    name: dto.name,
    email: dto.email,
    emailVerified: dto.emailVerified,
    phoneNumber: dto.phoneNumber,
    globalRole: parseGlobalRole(dto.globalRole),
    image: dto.image,
    createdAt: new Date(dto.createdAt),
    updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : undefined,
  }
}

export function toUpdateProfilePayload(
  input: ProfileInfo,
): UpdateProfilePayload {
  return {
    name: input.name,
    phoneNumber: input.phoneNumber,
  }
}

export function toChangePasswordRequest(
  input: ChangePasswordPayload,
): ChangePasswordRequest {
  return {
    currentPassword: input.currentPassword,
    newPassword: input.newPassword,
  }
}

export async function getProfile(): Promise<Profile> {
  const response = await apiGet<{ user: ProfileDto }>('/api/profile/me')
  return toProfile(response.user)
}

export async function updateProfile(input: ProfileInfo): Promise<Profile> {
  const response = await apiPut<{ user: ProfileDto }>(
    '/api/profile/update',
    toUpdateProfilePayload(input),
  )
  return toProfile(response.user)
}

export async function changePassword(
  input: ChangePasswordPayload,
): Promise<void> {
  await apiPut<{ ok: true }>(
    '/api/profile/change-password',
    toChangePasswordRequest(input),
  )
}
