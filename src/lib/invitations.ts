import { and, eq, lte } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'

import { db } from '#/db/index'
import { invitation } from '#/db/schema'

export const INVITATION_TTL_MS = 48 * 60 * 60 * 1000

export type Invitation = typeof invitation.$inferSelect

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function toPublicInvitation(row: Invitation) {
  const { invitedById: _invitedById, ...publicRow } = row
  return publicRow
}

export function isUniqueViolation(err: unknown): boolean {
  let current: unknown = err
  while (typeof current === 'object' && current !== null) {
    if ('code' in current && current.code === '23505') return true
    current = 'cause' in current ? current.cause : null
  }
  return false
}

async function expireStalePendingInvitations(
  conditions: Array<SQL>,
): Promise<void> {
  await db
    .update(invitation)
    .set({ status: 'EXPIRED' })
    .where(
      and(
        eq(invitation.status, 'PENDING'),
        lte(invitation.expiresAt, new Date()),
        ...conditions,
      ),
    )
}

export async function expirePendingInvitationsForEmail(
  email: string,
): Promise<void> {
  await expireStalePendingInvitations([
    eq(invitation.email, normalizeEmail(email)),
  ])
}

export async function expirePendingInvitationsForChamaEmail(
  chamaId: string,
  email: string,
): Promise<void> {
  await expireStalePendingInvitations([
    eq(invitation.chamaId, chamaId),
    eq(invitation.email, normalizeEmail(email)),
  ])
}
