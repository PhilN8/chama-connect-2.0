import { createFileRoute } from '@tanstack/react-router'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import { chamaMembership, invitation } from '#/db/schema'
import { errorResponse, getSessionUser, readJsonBody } from '#/lib/http'
import {
  isUniqueViolation,
  normalizeEmail,
  toPublicInvitation,
} from '#/lib/invitations'
import { findMembership } from '#/lib/membership'

const acceptSchema = z.object({
  invitationId: z.string().min(1),
})

const CONFLICT_SENTINEL = '__invitation_conflict__'

type AcceptOutcome =
  | {
      kind: 'ok'
      membership: typeof chamaMembership.$inferSelect
      invitation: typeof invitation.$inferSelect
    }
  | { kind: 'notfound' | 'forbidden' | 'expired' | 'conflict' }

export const Route = createFileRoute('/api/profile/accept-invitation')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        const parsed = await readJsonBody(request, acceptSchema)
        if (!parsed.ok) return parsed.response
        const { invitationId } = parsed.data

        let outcome: AcceptOutcome
        try {
          outcome = await db.transaction(async (tx) => {
            const invitationRows = await tx
              .select()
              .from(invitation)
              .where(eq(invitation.id, invitationId))
              .limit(1)
              .for('update')
            if (invitationRows.length === 0) return { kind: 'notfound' }
            const invitationRow = invitationRows[0]

            if (
              normalizeEmail(sessionUser.email) !==
              normalizeEmail(invitationRow.email)
            ) {
              return { kind: 'forbidden' }
            }

            if (
              invitationRow.status === 'PENDING' &&
              invitationRow.expiresAt.getTime() <= Date.now()
            ) {
              await tx
                .update(invitation)
                .set({ status: 'EXPIRED' })
                .where(eq(invitation.id, invitationRow.id))
              return { kind: 'expired' }
            }
            if (invitationRow.status !== 'PENDING') {
              return { kind: 'conflict' }
            }

            const existingMembership = await findMembership(
              tx,
              invitationRow.chamaId,
              sessionUser.id,
            )
            if (
              existingMembership &&
              existingMembership.status !== 'DEACTIVATED'
            ) {
              return { kind: 'conflict' }
            }

            let membership: typeof chamaMembership.$inferSelect
            if (existingMembership) {
              const [updatedMembership] = await tx
                .update(chamaMembership)
                .set({
                  role: invitationRow.role,
                  status: 'ACTIVE',
                  joinedAt: new Date(),
                })
                .where(eq(chamaMembership.id, existingMembership.id))
                .returning()
              membership = updatedMembership
            } else {
              const [insertedMembership] = await tx
                .insert(chamaMembership)
                .values({
                  chamaId: invitationRow.chamaId,
                  userId: sessionUser.id,
                  role: invitationRow.role,
                  status: 'ACTIVE',
                })
                .returning()
              membership = insertedMembership
            }

            const updatedInvitationRows = await tx
              .update(invitation)
              .set({ status: 'ACCEPTED' })
              .where(
                and(
                  eq(invitation.id, invitationRow.id),
                  eq(invitation.status, 'PENDING'),
                ),
              )
              .returning()
            if (updatedInvitationRows.length === 0) {
              throw new Error(CONFLICT_SENTINEL)
            }

            return {
              kind: 'ok',
              membership,
              invitation: updatedInvitationRows[0],
            }
          })
        } catch (err) {
          if (
            isUniqueViolation(err) ||
            (err instanceof Error && err.message === CONFLICT_SENTINEL)
          ) {
            return errorResponse('Invitation is no longer acceptable', 409)
          }
          throw err
        }

        switch (outcome.kind) {
          case 'notfound':
            return errorResponse('Invitation not found', 404)
          case 'forbidden':
            return errorResponse('Invitation is for a different email', 403)
          case 'expired':
            return errorResponse('Invitation has expired', 410)
          case 'conflict':
            return errorResponse('Invitation is no longer acceptable', 409)
          case 'ok':
            return Response.json({
              invitation: toPublicInvitation(outcome.invitation),
              membership: outcome.membership,
            })
        }
      },
    },
  },
})
