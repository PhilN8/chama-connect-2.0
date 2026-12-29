import type { QueryClient } from '@tanstack/react-query'

import {
  activeChamaCookieQueryKey,
  chamaScopeQueryKey,
  membershipsQueryKey,
} from '#/lib/query-keys'

export const ACTIVE_CHAMA_COOKIE = 'activeChamaId'
export const ACTIVE_CHAMA_COOKIE_MAX_AGE = 60 * 60 * 24 * 30

export function parseActiveChamaId(
  cookieHeader: string | null | undefined,
): string | null {
  if (!cookieHeader) return null
  for (const part of cookieHeader.split(';')) {
    const [rawName, ...rest] = part.trim().split('=')
    if (rawName !== ACTIVE_CHAMA_COOKIE) continue
    const rawValue = rest.join('=')
    if (!rawValue) return null
    try {
      const value = decodeURIComponent(rawValue).trim()
      return value.length > 0 ? value : null
    } catch {
      return null
    }
  }
  return null
}

export function setActiveChamaIdCookie(chamaId: string): void {
  if (typeof document === 'undefined') return
  document.cookie = `${ACTIVE_CHAMA_COOKIE}=${encodeURIComponent(chamaId)}; path=/; max-age=${ACTIVE_CHAMA_COOKIE_MAX_AGE}; samesite=lax`
}

/** Resolve the preferred chama against active memberships, defaulting to the first. */
export function resolveActiveMembership<T extends { chamaId: string }>(
  memberships: readonly T[],
  preferredChamaId: string | null,
): T | null {
  if (memberships.length === 0) return null
  if (preferredChamaId) {
    const preferred = memberships.find(
      (membership) => membership.chamaId === preferredChamaId,
    )
    if (preferred) return preferred
  }
  return memberships[0]
}

interface CachedMembership {
  chamaId: string
  status: string
}

interface SetActiveChamaOptions {
  /** Validate the chama against cached active memberships before persisting. */
  validate?: boolean
  /** Refresh chama-scoped queries for the previous and next chama. */
  invalidate?: boolean
}

/**
 * Persist the active chama to both the cookie and its query cache, optionally
 * validating it against cached memberships and refreshing chama-scoped data.
 */
export function setActiveChamaInClient(
  queryClient: QueryClient,
  chamaId: string,
  options: SetActiveChamaOptions = {},
): boolean {
  const { validate = true, invalidate = true } = options

  if (validate) {
    const memberships =
      queryClient.getQueryData<CachedMembership[]>(membershipsQueryKey) ?? []
    const membership = memberships.find(
      (candidate) =>
        candidate.chamaId === chamaId && candidate.status === 'ACTIVE',
    )
    if (!membership) return false
  }

  const previousId = queryClient.getQueryData<string | null>(
    activeChamaCookieQueryKey,
  )
  setActiveChamaIdCookie(chamaId)
  queryClient.setQueryData(activeChamaCookieQueryKey, chamaId)

  if (invalidate) {
    void queryClient.invalidateQueries({
      queryKey: chamaScopeQueryKey(chamaId),
    })
    if (previousId && previousId !== chamaId) {
      void queryClient.invalidateQueries({
        queryKey: chamaScopeQueryKey(previousId),
      })
    }
  }

  return true
}
