export const CHAMA_TYPES = ['TABLE_BANKING', 'MERRY_GO_ROUND'] as const
export type ChamaType = (typeof CHAMA_TYPES)[number]

export const CHAMA_ROLES = [
  'ADMIN',
  'TREASURER',
  'SECRETARY',
  'MEMBER',
] as const
export type ChamaRole = (typeof CHAMA_ROLES)[number]

export const INVITATION_STATUSES = ['PENDING', 'ACCEPTED', 'EXPIRED'] as const
export type InvitationStatus = (typeof INVITATION_STATUSES)[number]

export const MEMBERSHIP_STATUSES = ['ACTIVE', 'PENDING', 'DEACTIVATED'] as const
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number]

export const CHAMA_TYPE_LABELS: Record<ChamaType, string> = {
  TABLE_BANKING: 'Table Banking',
  MERRY_GO_ROUND: 'Merry-Go-Round',
}

export const CHAMA_ROLE_LABELS: Record<ChamaRole, string> = {
  ADMIN: 'Admin',
  TREASURER: 'Treasurer',
  SECRETARY: 'Secretary',
  MEMBER: 'Member',
}

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  ACTIVE: 'Active',
  PENDING: 'Pending',
  DEACTIVATED: 'Deactivated',
}

export const PAYMENT_METHODS = ['CASH', 'MPESA'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const CONTRIBUTION_STATUSES = [
  'PENDING',
  'VERIFIED',
  'REJECTED',
  'SELF_VERIFIED',
] as const
export type ContributionStatus = (typeof CONTRIBUTION_STATUSES)[number]

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  MPESA: 'M-Pesa',
}

export const CONTRIBUTION_STATUS_LABELS: Record<ContributionStatus, string> = {
  PENDING: 'Pending',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
  SELF_VERIFIED: 'Self verified',
}

export function parsePaymentMethod(value: string): PaymentMethod {
  if ((PAYMENT_METHODS as readonly string[]).includes(value)) {
    return value as PaymentMethod
  }
  throw new Error(`Unexpected payment method: ${value}`)
}

export function parseContributionStatus(value: string): ContributionStatus {
  if ((CONTRIBUTION_STATUSES as readonly string[]).includes(value)) {
    return value as ContributionStatus
  }
  throw new Error(`Unexpected contribution status: ${value}`)
}

export function parseChamaType(value: string): ChamaType {
  if ((CHAMA_TYPES as readonly string[]).includes(value)) {
    return value as ChamaType
  }
  throw new Error(`Unexpected chama type: ${value}`)
}

export function parseChamaRole(value: string): ChamaRole {
  if ((CHAMA_ROLES as readonly string[]).includes(value)) {
    return value as ChamaRole
  }
  throw new Error(`Unexpected chama role: ${value}`)
}

export function parseInvitationStatus(value: string): InvitationStatus {
  if ((INVITATION_STATUSES as readonly string[]).includes(value)) {
    return value as InvitationStatus
  }
  throw new Error(`Unexpected invitation status: ${value}`)
}

export function parseMembershipStatus(value: string): MembershipStatus {
  if ((MEMBERSHIP_STATUSES as readonly string[]).includes(value)) {
    return value as MembershipStatus
  }
  throw new Error(`Unexpected membership status: ${value}`)
}

export interface ChamaRoleCapabilities {
  inviteMembers: boolean
  deactivateMembers: boolean
  recordContributions: boolean
  verifyContributions: boolean
  viewAllContributions: boolean
}

/** Frontend mirror of the backend role matrix; the server remains authoritative. */
export const CHAMA_ROLE_CAPABILITIES: Record<ChamaRole, ChamaRoleCapabilities> =
  {
    ADMIN: {
      inviteMembers: true,
      deactivateMembers: true,
      recordContributions: true,
      verifyContributions: true,
      viewAllContributions: true,
    },
    TREASURER: {
      inviteMembers: false,
      deactivateMembers: false,
      recordContributions: true,
      verifyContributions: true,
      viewAllContributions: true,
    },
    SECRETARY: {
      inviteMembers: false,
      deactivateMembers: false,
      recordContributions: false,
      verifyContributions: false,
      viewAllContributions: true,
    },
    MEMBER: {
      inviteMembers: false,
      deactivateMembers: false,
      recordContributions: true,
      verifyContributions: false,
      viewAllContributions: false,
    },
  }
