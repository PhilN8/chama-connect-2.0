import { createFileRoute } from '@tanstack/react-router'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import { chamaMembership, invitation } from '#/db/schema'
import { errorResponse, getSessionUser, readJsonBody } from '#/lib/http'
import { normalizeEmail } from '#/lib/invitations'

const acceptSchema = z.object({
  invitationId: z.string().min(1),
})

export const Route = createFileRoute('/api/profile/accept-invitation')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        const parsed = await readJsonBody(request, acceptSchema)
        if (!parsed.ok) return parsed.response
        const { invitationId } = parsed.data

        const rows = await db
          .select()
          .from(invitation)
          .where(eq(invitation.id, invitationId))
          .limit(1)
        if (rows.length === 0) {
          return errorResponse('Invitation not found', 404)
        }
        const found = rows[0]

        if (normalizeEmail(sessionUser.email) !== normalizeEmail(found.email)) {
          return errorResponse('Invitation is for a different email', 403)
        }

        if (
          found.status === 'PENDING' &&
          found.expiresAt.getTime() <= Date.now()
        ) {
          await db
            .update(invitation)
            .set({ status: 'EXPIRED' })
            .where(eq(invitation.id, found.id))
          return errorResponse('Invitation has expired', 410)
        }
        if (found.status !== 'PENDING') {
          return errorResponse('Invitation is no longer pending', 409)
        }

        const result = await db.transaction(async (tx) => {
          const existingRows = await tx
            .select()
            .from(chamaMembership)
            .where(
              and(
                eq(chamaMembership.chamaId, found.chamaId),
                eq(chamaMembership.userId, sessionUser.id),
              ),
            )
            .limit(1)

          let membership: typeof chamaMembership.$inferSelect
          if (existingRows.length > 0) {
            const existing = existingRows[0]
            if (existing.status === 'ACTIVE') return null
            const [updated] = await tx
              .update(chamaMembership)
              .set({
                role: found.role,
                status: 'ACTIVE',
                joinedAt: new Date(),
              })
              .where(eq(chamaMembership.id, existing.id))
              .returning()
            membership = updated
          } else {
            const [inserted] = await tx
              .insert(chamaMembership)
              .values({
                chamaId: found.chamaId,
                userId: sessionUser.id,
                role: found.role,
                status: 'ACTIVE',
              })
              .returning()
            membership = inserted
          }

          const [updatedInvitation] = await tx
            .update(invitation)
            .set({ status: 'ACCEPTED' })
            .where(eq(invitation.id, found.id))
            .returning()

          return { membership, invitation: updatedInvitation }
        })

        if (!result) {
          return errorResponse('User is already a member of this chama', 409)
        }

        return Response.json({
          invitation: result.invitation,
          membership: result.membership,
        })
      },
    },
  },
})
