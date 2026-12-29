import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import {
  resolveActiveMembership,
  setActiveChamaInClient,
} from '#/lib/active-chama'
import type { Chama, Membership } from '#/lib/chama-api'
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
  /** Persist a validated chama as active; returns false when not a membership. */
  setActiveChamaId: (chamaId: string) => boolean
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

  const memberships = membershipsQuery.data ?? []
  const activeMembership = resolveActiveMembership(
    memberships,
    cookieQuery.data ?? null,
  )
  const activeChama = activeMembership?.chama ?? null
  const activeChamaId = activeMembership?.chamaId ?? null

  const setActiveChamaId = useCallback(
    (chamaId: string) =>
      setActiveChamaInClient(queryClient, chamaId, {
        validate: true,
        invalidate: true,
      }),
    [queryClient],
  )

  const membershipsReady = membershipsQuery.isSuccess
  const cookieReady = cookieQuery.isSuccess

  useEffect(() => {
    if (!membershipsReady || !cookieReady) return
    if (!activeChamaId) return
    if (cookieQuery.data === activeChamaId) return
    setActiveChamaInClient(queryClient, activeChamaId, {
      validate: false,
      invalidate: false,
    })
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
