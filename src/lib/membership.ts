import { and, eq } from 'drizzle-orm'

import { db } from '#/db/index'
import { chamaMembership } from '#/db/schema'
import { errorResponse, getSessionUser } from '#/lib/http'

import type { ChamaRole } from '#/db/schema'

export type SessionUser = NonNullable<
  Awaited<ReturnType<typeof getSessionUser>>
>
export type Membership = typeof chamaMembership.$inferSelect
export type DbExecutor =
  typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0]

export type MembershipContext = {
  user: SessionUser
  membership: Membership
}

export async function findMembership(
  executor: DbExecutor,
  chamaId: string,
  userId: string,
): Promise<Membership | null> {
  const rows = await executor
    .select()
    .from(chamaMembership)
    .where(
      and(
        eq(chamaMembership.chamaId, chamaId),
        eq(chamaMembership.userId, userId),
      ),
    )
    .limit(1)
  return rows[0] ?? null
}

export type MembershipFailureReason =
  'unauthenticated' | 'not-member' | 'insufficient-role'

type RequireResult =
  | { ok: true; context: MembershipContext }
  | { ok: false; reason: MembershipFailureReason; response: Response }

/**
 * Load the caller's membership for a chama from the database on every
 * request and require it to be ACTIVE, optionally restricted to the given
 * roles.
 */
export async function checkActiveMembership(
  sessionUser: SessionUser,
  chamaId: string,
  roles?: ReadonlyArray<ChamaRole>,
): Promise<RequireResult> {
  const membership = await findMembership(db, chamaId, sessionUser.id)

  if (!membership || membership.status !== 'ACTIVE') {
    return {
      ok: false,
      reason: 'not-member',
      response: errorResponse('Not an active member of this chama', 403),
    }
  }
  if (roles && !roles.includes(membership.role as ChamaRole)) {
    return {
      ok: false,
      reason: 'insufficient-role',
      response: errorResponse('Insufficient permissions for this chama', 403),
    }
  }

  return { ok: true, context: { user: sessionUser, membership } }
}

export async function requireActiveMembership(
  request: Request,
  chamaId: string,
  roles?: ReadonlyArray<ChamaRole>,
): Promise<RequireResult> {
  const sessionUser = await getSessionUser(request)
  if (!sessionUser) {
    return {
      ok: false,
      reason: 'unauthenticated',
      response: errorResponse('Unauthorized', 401),
    }
  }
  return checkActiveMembership(sessionUser, chamaId, roles)
}
