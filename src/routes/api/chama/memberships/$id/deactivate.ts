import { createFileRoute } from '@tanstack/react-router'
import { eq } from 'drizzle-orm'

import { db } from '#/db/index'
import { chamaMembership } from '#/db/schema'
import { errorResponse, getSessionUser } from '#/lib/http'
import { findMembership } from '#/lib/membership'

export const Route = createFileRoute('/api/chama/memberships/$id/deactivate')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        const membershipRows = await db
          .select()
          .from(chamaMembership)
          .where(eq(chamaMembership.id, params.id))
          .limit(1)
        if (membershipRows.length === 0) {
          return errorResponse('Membership not found', 404)
        }
        const targetMembership = membershipRows[0]

        const callerMembership = await findMembership(
          db,
          targetMembership.chamaId,
          sessionUser.id,
        )
        if (
          !callerMembership ||
          callerMembership.status !== 'ACTIVE' ||
          callerMembership.role !== 'ADMIN'
        ) {
          return errorResponse('Insufficient permissions for this chama', 403)
        }

        if (targetMembership.status === 'DEACTIVATED') {
          return errorResponse('Membership is already deactivated', 409)
        }

        const [updated] = await db
          .update(chamaMembership)
          .set({ status: 'DEACTIVATED' })
          .where(eq(chamaMembership.id, targetMembership.id))
          .returning()

        return Response.json({ membership: updated })
      },
    },
  },
})
