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

export const CHAMA_TYPE_DESCRIPTIONS: Record<ChamaType, string> = {
  TABLE_BANKING:
    'Great for recurring meetings, pooled contributions, and shared accountability.',
  MERRY_GO_ROUND:
    'Best for rotating savings distributions with a transparent digital record.',
}

export const CHAMA_ROLE_LABELS: Record<ChamaRole, string> = {
  ADMIN: 'Admin',
  TREASURER: 'Treasurer',
  SECRETARY: 'Secretary',
  MEMBER: 'Member',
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
