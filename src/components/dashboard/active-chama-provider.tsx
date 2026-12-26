import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import {
  resolveActiveMembership,
  setActiveChamaIdCookie,
} from '#/lib/active-chama'
import type { Chama, Membership } from '#/lib/chama-api'
import { activeChamaCookieQueryKey, chamaScopeQueryKey } from '#/lib/query-keys'
import {
  activeChamaCookieQueryOptions,
  membershipsQueryOptions,
} from '#/lib/chama-queries'

interface ActiveChamaContextValue {
  memberships: Membership[]
  activeMembership: Membership | null
  activeChama: Chama | null
  activeChamaId: string | null
  isLoading: boolean
  isError: boolean
  error: Error | null
  refetch: () => void
  setActiveChamaId: (chamaId: string) => void
}

const ActiveChamaContext = createContext<ActiveChamaContextValue | null>(null)

export function ActiveChamaProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const queryClient = useQueryClient()
  const membershipsQuery = useQuery(membershipsQueryOptions)
  const cookieQuery = useQuery(activeChamaCookieQueryOptions)
  const [selectedChamaId, setSelectedChamaId] = useState<string | null>(null)

  const memberships = membershipsQuery.data ?? []
  const preferredChamaId = selectedChamaId ?? cookieQuery.data ?? null
  const activeMembership = resolveActiveMembership(
    memberships,
    preferredChamaId,
  )
  const activeChama = activeMembership?.chama ?? null
  const activeChamaId = activeMembership?.chamaId ?? null

  const setActiveChamaId = useCallback(
    (chamaId: string) => {
      const previousId = queryClient.getQueryData<string | null>(
        activeChamaCookieQueryKey,
      )
      setSelectedChamaId(chamaId)
      setActiveChamaIdCookie(chamaId)
      queryClient.setQueryData(activeChamaCookieQueryKey, chamaId)
      void queryClient.invalidateQueries({
        queryKey: chamaScopeQueryKey(chamaId),
      })
      if (previousId && previousId !== chamaId) {
        void queryClient.invalidateQueries({
          queryKey: chamaScopeQueryKey(previousId),
        })
      }
    },
    [queryClient],
  )

  const membershipsReady = membershipsQuery.isSuccess
  const cookieReady = cookieQuery.isSuccess

  useEffect(() => {
    if (!membershipsReady || !cookieReady) return
    if (!activeChamaId) return
    if (cookieQuery.data === activeChamaId) return
    setActiveChamaIdCookie(activeChamaId)
    queryClient.setQueryData(activeChamaCookieQueryKey, activeChamaId)
  }, [
    activeChamaId,
    cookieQuery.data,
    cookieReady,
    membershipsReady,
    queryClient,
  ])

  const refetchMemberships = membershipsQuery.refetch
  const refetch = useCallback(() => {
    void refetchMemberships()
  }, [refetchMemberships])

  const isPending = membershipsQuery.isPending
  const cookieIsPending = cookieQuery.isPending
  const isError = membershipsQuery.isError
  const error = membershipsQuery.error

  const value = useMemo<ActiveChamaContextValue>(
    () => ({
      memberships,
      activeMembership,
      activeChama,
      activeChamaId,
      isLoading: isPending || cookieIsPending,
      isError,
      error,
      refetch,
      setActiveChamaId,
    }),
    [
      activeChama,
      activeChamaId,
      activeMembership,
      cookieIsPending,
      error,
      isError,
      isPending,
      memberships,
      refetch,
      setActiveChamaId,
    ],
  )

  return (
    <ActiveChamaContext.Provider value={value}>
      {children}
    </ActiveChamaContext.Provider>
  )
}

export function useActiveChama(): ActiveChamaContextValue {
  const context = useContext(ActiveChamaContext)
  if (!context) {
    throw new Error('useActiveChama must be used within ActiveChamaProvider')
  }
  return context
}
