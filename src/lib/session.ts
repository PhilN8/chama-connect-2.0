import { queryOptions, useQuery } from '@tanstack/react-query'

import { getSessionUserFn } from '#/server/session'

export const sessionQueryKey = ['session'] as const

export const sessionQueryOptions = queryOptions({
  queryKey: sessionQueryKey,
  queryFn: () => getSessionUserFn(),
  staleTime: 0,
  retry: false,
})

export function useSession() {
  return useQuery(sessionQueryOptions)
}

export function displayNameFor(
  user?: { name?: string | null; email?: string | null } | null,
): string {
  return user?.name || user?.email || 'there'
}
