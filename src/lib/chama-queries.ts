import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  acceptInvitation,
  getChamaStats,
  listChamaMemberships,
  listPendingInvitations,
} from '#/lib/chama-api'
import {
  activeChamaCookieQueryKey,
  chamaScopeQueryKey,
  chamaStatsQueryKey,
  invitationsQueryKey,
  membershipsQueryKey,
} from '#/lib/query-keys'
import { getActiveChamaIdFn } from '#/server/active-chama'

export const membershipsQueryOptions = queryOptions({
  queryKey: membershipsQueryKey,
  queryFn: listChamaMemberships,
})

export const activeChamaCookieQueryOptions = queryOptions({
  queryKey: activeChamaCookieQueryKey,
  queryFn: () => getActiveChamaIdFn(),
  staleTime: Infinity,
})

export const pendingInvitationsQueryOptions = queryOptions({
  queryKey: invitationsQueryKey,
  queryFn: listPendingInvitations,
})

export function chamaStatsQueryOptions(chamaId: string) {
  return queryOptions({
    queryKey: chamaStatsQueryKey(chamaId),
    queryFn: () => getChamaStats(chamaId),
  })
}

export function useMembershipsQuery() {
  return useQuery(membershipsQueryOptions)
}

export function useActiveChamaCookieQuery() {
  return useQuery(activeChamaCookieQueryOptions)
}

export function useChamaStatsQuery(chamaId: string | null) {
  return useQuery({
    queryKey: chamaId
      ? chamaStatsQueryKey(chamaId)
      : (['chama-scope', 'none', 'stats'] as const),
    queryFn: () => {
      if (!chamaId) throw new Error('No active chama')
      return getChamaStats(chamaId)
    },
    enabled: Boolean(chamaId),
  })
}

export function usePendingInvitationsQuery() {
  return useQuery(pendingInvitationsQueryOptions)
}

export function useAcceptInvitationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (invitationId: string) => acceptInvitation(invitationId),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: invitationsQueryKey }),
        queryClient.invalidateQueries({ queryKey: membershipsQueryKey }),
        queryClient.invalidateQueries({
          queryKey: chamaScopeQueryKey(result.membership.chamaId),
        }),
      ])
    },
  })
}
