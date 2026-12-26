import { apiPost } from '#/lib/api'
import {
  parseChamaRole,
  parseChamaType,
  parseInvitationStatus,
} from '#/lib/chama-types'
import type { ChamaRole, ChamaType, InvitationStatus } from '#/lib/chama-types'
import type { ChamaDetails } from '#/lib/validation'

export interface CreateChamaRequest {
  name: string
  description: string
  type: ChamaType
  minContributionAmount: number
}

export interface ChamaDto {
  id: string
  name: string
  description: string
  type: string
  minContributionAmount: number
  createdAt?: string
  updatedAt?: string
}

export interface Chama {
  id: string
  name: string
  description: string
  type: ChamaType
  minContributionAmount: number
  createdAt?: Date
  updatedAt?: Date
}

export interface InvitationDto {
  id: string
  chamaId: string
  email: string
  role: string
  status: string
  expiresAt: string
  createdAt: string
}

export interface Invitation {
  id: string
  chamaId: string
  email: string
  role: ChamaRole
  status: InvitationStatus
  expiresAt: Date
  createdAt: Date
}

export interface InviteMemberInput {
  chamaId: string
  email: string
  role: ChamaRole
}

export interface InviteMemberRequest {
  chamaId: string
  email: string
  role: ChamaRole
}

export function toCreateChamaRequest(
  details: ChamaDetails,
): CreateChamaRequest {
  return {
    name: details.name,
    description: details.description,
    type: details.type,
    minContributionAmount: details.minContributionAmount,
  }
}

export function toChama(dto: ChamaDto): Chama {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description,
    type: parseChamaType(dto.type),
    minContributionAmount: dto.minContributionAmount,
    createdAt: dto.createdAt ? new Date(dto.createdAt) : undefined,
    updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : undefined,
  }
}

export function toInvitation(dto: InvitationDto): Invitation {
  return {
    id: dto.id,
    chamaId: dto.chamaId,
    email: dto.email,
    role: parseChamaRole(dto.role),
    status: parseInvitationStatus(dto.status),
    expiresAt: new Date(dto.expiresAt),
    createdAt: new Date(dto.createdAt),
  }
}

export function toInviteMemberRequest(
  input: InviteMemberInput,
): InviteMemberRequest {
  return {
    chamaId: input.chamaId,
    email: input.email,
    role: input.role,
  }
}

export async function createChama(details: ChamaDetails): Promise<Chama> {
  const response = await apiPost<{ chama: ChamaDto }>(
    '/api/chama/create',
    toCreateChamaRequest(details),
  )
  return toChama(response.chama)
}

export async function inviteChamaMember(
  input: InviteMemberInput,
): Promise<Invitation> {
  const response = await apiPost<{ invitation: InvitationDto }>(
    '/api/profile/invite',
    toInviteMemberRequest(input),
  )
  return toInvitation(response.invitation)
}
