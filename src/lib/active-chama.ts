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

export function readActiveChamaIdCookie(): string | null {
  if (typeof document === 'undefined') return null
  return parseActiveChamaId(document.cookie)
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
