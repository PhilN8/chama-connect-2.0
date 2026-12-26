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

export function useChamaStatsQuery(chamaId: string | null) {
  return useQuery({
    ...chamaStatsQueryOptions(chamaId ?? ''),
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
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: invitationsQueryKey })
      void queryClient.invalidateQueries({ queryKey: membershipsQueryKey })
      void queryClient.invalidateQueries({
        queryKey: chamaScopeQueryKey(result.membership.chamaId),
      })
    },
  })
}
