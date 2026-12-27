import {
  toContributionsSearchParams,
  toMembersSearchParams,
} from '#/lib/chama-api'
import type { ContributionListParams, MemberListParams } from '#/lib/chama-api'

export const membershipsQueryKey = ['chama', 'memberships'] as const
export const invitationsQueryKey = ['profile', 'invitations'] as const
export const profileQueryKey = ['profile', 'me'] as const
export const activeChamaCookieQueryKey = ['active-chama', 'cookie'] as const

/** Shared prefix for every query scoped to a single chama (stats, members, contributions). */
export function chamaScopeQueryKey(chamaId: string) {
  return ['chama-scope', chamaId] as const
}

export function chamaStatsQueryKey(chamaId: string) {
  return [...chamaScopeQueryKey(chamaId), 'stats'] as const
}

export function chamaMembersQueryKey(
  chamaId: string,
  params: MemberListParams = {},
) {
  return [
    ...chamaScopeQueryKey(chamaId),
    'members',
    toMembersSearchParams(params).toString(),
  ] as const
}

export function chamaContributionsQueryKey(
  chamaId: string,
  params: ContributionListParams = {},
) {
  return [
    ...chamaScopeQueryKey(chamaId),
    'contributions',
    toContributionsSearchParams(chamaId, params).toString(),
  ] as const
}
