import { and, eq } from 'drizzle-orm'

import { db } from '#/db/index'
import { chamaMembership  } from '#/db/schema'
import type {ChamaRole} from '#/db/schema';
import { errorResponse, getSessionUser } from '#/lib/http'

export type SessionUser = NonNullable<
  Awaited<ReturnType<typeof getSessionUser>>
>
export type Membership = typeof chamaMembership.$inferSelect

export type MembershipContext = {
  user: SessionUser
  membership: Membership
}

type RequireResult =
  { ok: true; context: MembershipContext } | { ok: false; response: Response }

/**
 * Load the caller's membership for a chama from the database on every
 * request (never from the session) and require it to be ACTIVE, optionally
 * restricted to the given roles.
 */
export async function requireActiveMembership(
  request: Request,
  chamaId: string,
  roles?: ReadonlyArray<ChamaRole>,
): Promise<RequireResult> {
  const sessionUser = await getSessionUser(request)
  if (!sessionUser) {
    return { ok: false, response: errorResponse('Unauthorized', 401) }
  }

  const memberships = await db
    .select()
    .from(chamaMembership)
    .where(
      and(
        eq(chamaMembership.chamaId, chamaId),
        eq(chamaMembership.userId, sessionUser.id),
      ),
    )
    .limit(1)
  const membership = memberships[0]

  if (memberships.length === 0 || membership.status !== 'ACTIVE') {
    return {
      ok: false,
      response: errorResponse('Not an active member of this chama', 403),
    }
  }
  if (roles && !roles.includes(membership.role as ChamaRole)) {
    return {
      ok: false,
      response: errorResponse('Insufficient permissions for this chama', 403),
    }
  }

  return { ok: true, context: { user: sessionUser, membership } }
}
