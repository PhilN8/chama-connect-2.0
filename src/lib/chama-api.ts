import { apiGet, apiPost } from '#/lib/api'
import {
  parseChamaRole,
  parseChamaType,
  parseContributionStatus,
  parseInvitationStatus,
  parseMembershipStatus,
  parsePaymentMethod,
} from '#/lib/chama-types'
import type {
  ChamaRole,
  ChamaType,
  ContributionStatus,
  InvitationStatus,
  MembershipStatus,
  PaymentMethod,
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

export type InviteMemberRequest = InviteMemberInput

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

export interface ChamaStats {
  activeMemberCount: number
  totalVerifiedContributions: number
  growthRate: number | null
}

export type ChamaStatsDto = ChamaStats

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

export interface MemberDto {
  membershipId: string
  userId: string
  name: string
  email: string
  role: string
  status: string
  joinedAt: string
}

export interface Member {
  membershipId: string
  userId: string
  name: string
  email: string
  role: ChamaRole
  status: MembershipStatus
  joinedAt: Date
}

export interface MemberListParams {
  search?: string
  role?: ChamaRole
}

export interface ContributionDto {
  id: string
  chamaId: string
  userId: string
  amount: number
  paymentMethod: string
  status: string
  createdAt: string
  updatedAt?: string
}

export interface Contribution {
  id: string
  chamaId: string
  userId: string
  amount: number
  paymentMethod: PaymentMethod
  status: ContributionStatus
  createdAt: Date
  updatedAt?: Date
}

export interface ContributionListParams {
  memberId?: string
  status?: ContributionStatus
  minAmount?: number
  maxAmount?: number
  from?: Date
  to?: Date
}

export interface RecordContributionInput {
  chamaId: string
  amount: number
  paymentMethod: PaymentMethod
}

export type ContributionDecision = 'VERIFIED' | 'REJECTED'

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

export function toMember(dto: MemberDto): Member {
  return {
    membershipId: dto.membershipId,
    userId: dto.userId,
    name: dto.name,
    email: dto.email,
    role: parseChamaRole(dto.role),
    status: parseMembershipStatus(dto.status),
    joinedAt: new Date(dto.joinedAt),
  }
}

export function toMembersSearchParams(
  params: MemberListParams,
): URLSearchParams {
  const searchParams = new URLSearchParams()
  const search = params.search?.trim()
  if (search) searchParams.set('search', search)
  if (params.role) searchParams.set('role', params.role)
  return searchParams
}

export async function listChamaMembers(
  chamaId: string,
  params: MemberListParams = {},
): Promise<Member[]> {
  const query = toMembersSearchParams(params).toString()
  const suffix = query ? `?${query}` : ''
  const response = await apiGet<{ members: MemberDto[] }>(
    `/api/chama/${encodeURIComponent(chamaId)}/members${suffix}`,
  )
  return response.members.map(toMember)
}

export async function deactivateChamaMembership(
  membershipId: string,
): Promise<MembershipRecord> {
  const response = await apiPost<{ membership: MembershipRecordDto }>(
    `/api/chama/memberships/${encodeURIComponent(membershipId)}/deactivate`,
    {},
  )
  return toMembershipRecord(response.membership)
}

export function toContribution(dto: ContributionDto): Contribution {
  return {
    id: dto.id,
    chamaId: dto.chamaId,
    userId: dto.userId,
    amount: dto.amount,
    paymentMethod: parsePaymentMethod(dto.paymentMethod),
    status: parseContributionStatus(dto.status),
    createdAt: new Date(dto.createdAt),
    updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : undefined,
  }
}

export function toContributionsSearchParams(
  chamaId: string,
  params: ContributionListParams,
): URLSearchParams {
  const searchParams = new URLSearchParams({ chamaId })
  if (params.memberId) searchParams.set('memberId', params.memberId)
  if (params.status) searchParams.set('status', params.status)
  if (params.minAmount !== undefined) {
    searchParams.set('minAmount', String(params.minAmount))
  }
  if (params.maxAmount !== undefined) {
    searchParams.set('maxAmount', String(params.maxAmount))
  }
  if (params.from) searchParams.set('from', params.from.toISOString())
  if (params.to) searchParams.set('to', params.to.toISOString())
  return searchParams
}

export async function listContributions(
  chamaId: string,
  params: ContributionListParams = {},
): Promise<Contribution[]> {
  const query = toContributionsSearchParams(chamaId, params).toString()
  const response = await apiGet<{ contributions: ContributionDto[] }>(
    `/api/contributions?${query}`,
  )
  return response.contributions.map(toContribution)
}

export async function recordContribution(
  input: RecordContributionInput,
): Promise<Contribution> {
  const response = await apiPost<{ contribution: ContributionDto }>(
    '/api/contributions',
    input,
  )
  return toContribution(response.contribution)
}

export async function verifyContribution(
  contributionId: string,
  action: ContributionDecision,
): Promise<Contribution> {
  const response = await apiPost<{ contribution: ContributionDto }>(
    `/api/contributions/${encodeURIComponent(contributionId)}/verify`,
    { action },
  )
  return toContribution(response.contribution)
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
