import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  acceptInvitation,
  deactivateChamaMembership,
  getChamaStats,
  inviteChamaMember,
  listChamaMembers,
  listChamaMemberships,
  listContributions,
  listPendingInvitations,
  recordContribution,
  verifyContribution,
} from '#/lib/chama-api'
import type {
  ContributionDecision,
  ContributionListParams,
  InviteMemberInput,
  MemberListParams,
  RecordContributionInput,
} from '#/lib/chama-api'
import {
  activeChamaCookieQueryKey,
  chamaContributionsQueryKey,
  chamaMembersQueryKey,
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

export function chamaMembersQueryOptions(
  chamaId: string,
  params: MemberListParams = {},
) {
  return queryOptions({
    queryKey: chamaMembersQueryKey(chamaId, params),
    queryFn: () => listChamaMembers(chamaId, params),
  })
}

export function useChamaMembersQuery(
  chamaId: string | null,
  params: MemberListParams = {},
) {
  return useQuery({
    ...chamaMembersQueryOptions(chamaId ?? '', params),
    enabled: Boolean(chamaId),
    // Keep previous results while changing filters, never across active chamas.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === chamaId ? previousData : undefined,
  })
}

export function useInviteMemberMutation(chamaId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: Pick<InviteMemberInput, 'email' | 'role'>) => {
      if (!chamaId) throw new Error('No active chama')
      return inviteChamaMember({ ...input, chamaId })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: invitationsQueryKey })
    },
  })
}

export function useDeactivateMembershipMutation(chamaId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (membershipId: string) =>
      deactivateChamaMembership(membershipId),
    onSuccess: () => {
      if (chamaId) {
        void queryClient.invalidateQueries({
          queryKey: chamaScopeQueryKey(chamaId),
        })
      }
      void queryClient.invalidateQueries({ queryKey: membershipsQueryKey })
    },
  })
}

export function chamaContributionsQueryOptions(
  chamaId: string,
  params: ContributionListParams = {},
) {
  return queryOptions({
    queryKey: chamaContributionsQueryKey(chamaId, params),
    queryFn: () => listContributions(chamaId, params),
  })
}

export function useChamaContributionsQuery(
  chamaId: string | null,
  params: ContributionListParams = {},
) {
  return useQuery({
    ...chamaContributionsQueryOptions(chamaId ?? '', params),
    enabled: Boolean(chamaId),
    // Keep previous results while changing filters, never across active chamas.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === chamaId ? previousData : undefined,
  })
}

export function useRecordContributionMutation(chamaId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (
      input: Pick<RecordContributionInput, 'amount' | 'paymentMethod'>,
    ) => {
      if (!chamaId) throw new Error('No active chama')
      return recordContribution({ ...input, chamaId })
    },
    onSuccess: () => {
      if (chamaId) {
        void queryClient.invalidateQueries({
          queryKey: chamaScopeQueryKey(chamaId),
        })
      }
    },
  })
}

export function useVerifyContributionMutation(chamaId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      contributionId,
      action,
    }: {
      contributionId: string
      action: ContributionDecision
    }) => verifyContribution(contributionId, action),
    onSuccess: () => {
      if (chamaId) {
        void queryClient.invalidateQueries({
          queryKey: chamaScopeQueryKey(chamaId),
        })
      }
    },
  })
}
