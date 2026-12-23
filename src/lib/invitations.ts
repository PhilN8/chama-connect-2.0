import { and, eq, lt  } from 'drizzle-orm'
import type {SQL} from 'drizzle-orm';

import { db } from '#/db/index'
import { invitation } from '#/db/schema'

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

async function expirePendingWhere(conditions: Array<SQL>): Promise<void> {
  await db
    .update(invitation)
    .set({ status: 'EXPIRED' })
    .where(
      and(
        eq(invitation.status, 'PENDING'),
        lt(invitation.expiresAt, new Date()),
        ...conditions,
      ),
    )
}

export async function expirePendingInvitationsForEmail(
  email: string,
): Promise<void> {
  await expirePendingWhere([eq(invitation.email, normalizeEmail(email))])
}

export async function expirePendingInvitationsForChamaEmail(
  chamaId: string,
  email: string,
): Promise<void> {
  await expirePendingWhere([
    eq(invitation.chamaId, chamaId),
    eq(invitation.email, normalizeEmail(email)),
  ])
}
