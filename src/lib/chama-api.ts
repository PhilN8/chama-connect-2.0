import { apiGet, apiPost } from '#/lib/api'
import {
  parseChamaRole,
  parseChamaType,
  parseInvitationStatus,
  parseMembershipStatus,
} from '#/lib/chama-types'
import type {
  ChamaRole,
  ChamaType,
  InvitationStatus,
  MembershipStatus,
} from '#/lib/chama-types'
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

export interface MembershipRecordDto {
  id: string
  chamaId: string
  userId: string
  role: string
  status: string
  joinedAt: string
  createdAt?: string
  updatedAt?: string
}

export interface MembershipRecord {
  id: string
  chamaId: string
  userId: string
  role: ChamaRole
  status: MembershipStatus
  joinedAt: Date
  createdAt?: Date
  updatedAt?: Date
}

export interface MembershipDto extends MembershipRecordDto {
  chama: ChamaDto
}

export interface Membership extends MembershipRecord {
  chama: Chama
}

export interface ChamaStatsDto {
  activeMemberCount: number
  totalVerifiedContributions: number
  growthRate: number | null
}

export interface ChamaStats {
  activeMemberCount: number
  totalVerifiedContributions: number
  growthRate: number | null
}

export interface PendingInvitationDto {
  id: string
  chamaId: string
  email: string
  role: string
  status: string
  expiresAt: string
  createdAt: string
  chama: {
    id: string
    name: string
    type: string
  }
}

export interface PendingInvitation {
  id: string
  chamaId: string
  email: string
  role: ChamaRole
  status: InvitationStatus
  expiresAt: Date
  createdAt: Date
  chama: {
    id: string
    name: string
    type: ChamaType
  }
}

export interface AcceptInvitationResult {
  invitation: Invitation
  membership: MembershipRecord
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

export function toMembershipRecord(dto: MembershipRecordDto): MembershipRecord {
  return {
    id: dto.id,
    chamaId: dto.chamaId,
    userId: dto.userId,
    role: parseChamaRole(dto.role),
    status: parseMembershipStatus(dto.status),
    joinedAt: new Date(dto.joinedAt),
    createdAt: dto.createdAt ? new Date(dto.createdAt) : undefined,
    updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : undefined,
  }
}

export function toMembership(dto: MembershipDto): Membership {
  return {
    ...toMembershipRecord(dto),
    chama: toChama(dto.chama),
  }
}

export function toChamaStats(dto: ChamaStatsDto): ChamaStats {
  return {
    activeMemberCount: dto.activeMemberCount,
    totalVerifiedContributions: dto.totalVerifiedContributions,
    growthRate: dto.growthRate ?? null,
  }
}

export function toPendingInvitation(
  dto: PendingInvitationDto,
): PendingInvitation {
  return {
    id: dto.id,
    chamaId: dto.chamaId,
    email: dto.email,
    role: parseChamaRole(dto.role),
    status: parseInvitationStatus(dto.status),
    expiresAt: new Date(dto.expiresAt),
    createdAt: new Date(dto.createdAt),
    chama: {
      id: dto.chama.id,
      name: dto.chama.name,
      type: parseChamaType(dto.chama.type),
    },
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

export async function listChamaMemberships(): Promise<Membership[]> {
  const response = await apiGet<{ memberships: MembershipDto[] }>(
    '/api/chama/memberships',
  )
  return response.memberships.map(toMembership)
}

export async function getChamaStats(chamaId: string): Promise<ChamaStats> {
  const response = await apiGet<{ stats: ChamaStatsDto }>(
    `/api/chama/${encodeURIComponent(chamaId)}/stats`,
  )
  return toChamaStats(response.stats)
}

export async function listPendingInvitations(): Promise<PendingInvitation[]> {
  const response = await apiGet<{ invitations: PendingInvitationDto[] }>(
    '/api/profile/invitations',
  )
  return response.invitations.map(toPendingInvitation)
}

export async function acceptInvitation(
  invitationId: string,
): Promise<AcceptInvitationResult> {
  const response = await apiPost<{
    invitation: InvitationDto
    membership: MembershipRecordDto
  }>('/api/profile/accept-invitation', { invitationId })
  return {
    invitation: toInvitation(response.invitation),
    membership: toMembershipRecord(response.membership),
  }
}
