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
