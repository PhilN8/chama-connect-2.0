import { createFileRoute } from '@tanstack/react-router'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import { CHAMA_ROLES, invitation, user } from '#/db/schema'
import { errorResponse, readJsonBody } from '#/lib/http'
import {
  expirePendingInvitationsForChamaEmail,
  INVITATION_TTL_MS,
  isUniqueViolation,
  normalizeEmail,
  toPublicInvitation,
} from '#/lib/invitations'
import { findMembership, requireActiveMembership } from '#/lib/membership'

const inviteSchema = z.object({
  chamaId: z.string().min(1),
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => normalizeEmail(value)),
  role: z.enum(CHAMA_ROLES),
})

export const Route = createFileRoute('/api/profile/invite')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = await readJsonBody(request, inviteSchema)
        if (!parsed.ok) return parsed.response
        const { chamaId, email, role } = parsed.data

        const access = await requireActiveMembership(request, chamaId, [
          'ADMIN',
        ])
        if (!access.ok) return access.response
        const sessionUser = access.context.user

        await expirePendingInvitationsForChamaEmail(chamaId, email)

        const inviteeRows = await db
          .select({ id: user.id })
          .from(user)
          .where(eq(user.email, email))
          .limit(1)
        if (inviteeRows.length > 0) {
          const inviteeMembership = await findMembership(
            db,
            chamaId,
            inviteeRows[0].id,
          )
          if (inviteeMembership?.status === 'ACTIVE') {
            return errorResponse('User is already a member of this chama', 409)
          }
        }

        const pendingRows = await db
          .select({ id: invitation.id })
          .from(invitation)
          .where(
            and(
              eq(invitation.chamaId, chamaId),
              eq(invitation.email, email),
              eq(invitation.status, 'PENDING'),
            ),
          )
          .limit(1)
        if (pendingRows.length > 0) {
          return errorResponse('A pending invitation already exists', 409)
        }

        try {
          const [created] = await db
            .insert(invitation)
            .values({
              chamaId,
              email,
              role,
              status: 'PENDING',
              invitedById: sessionUser.id,
              expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
            })
            .returning()
          return Response.json(
            { invitation: toPublicInvitation(created) },
            { status: 201 },
          )
        } catch (err) {
          if (isUniqueViolation(err)) {
            return errorResponse('A pending invitation already exists', 409)
          }
          throw err
        }
      },
    },
  },
})
