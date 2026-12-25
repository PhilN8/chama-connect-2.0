import { createFileRoute } from '@tanstack/react-router'
import { and, asc, eq } from 'drizzle-orm'

import { db } from '#/db/index'
import { chama, invitation } from '#/db/schema'
import { errorResponse, getSessionUser } from '#/lib/http'
import {
  expirePendingInvitationsForEmail,
  normalizeEmail,
} from '#/lib/invitations'

export const Route = createFileRoute('/api/profile/invitations')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        const email = normalizeEmail(sessionUser.email)
        await expirePendingInvitationsForEmail(email)

        const rows = await db
          .select({
            id: invitation.id,
            chamaId: invitation.chamaId,
            email: invitation.email,
            role: invitation.role,
            status: invitation.status,
            expiresAt: invitation.expiresAt,
            createdAt: invitation.createdAt,
            chama: {
              id: chama.id,
              name: chama.name,
              type: chama.type,
            },
          })
          .from(invitation)
          .innerJoin(chama, eq(invitation.chamaId, chama.id))
          .where(
            and(eq(invitation.email, email), eq(invitation.status, 'PENDING')),
          )
          .orderBy(asc(invitation.expiresAt))

        return Response.json({ invitations: rows })
      },
    },
  },
})
