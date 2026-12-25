import { createFileRoute } from '@tanstack/react-router'
import { and, asc, eq } from 'drizzle-orm'

import { db } from '#/db/index'
import { chama, chamaMembership } from '#/db/schema'
import { errorResponse, getSessionUser } from '#/lib/http'

export const Route = createFileRoute('/api/chama/memberships')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        const rows = await db
          .select({
            id: chamaMembership.id,
            chamaId: chamaMembership.chamaId,
            userId: chamaMembership.userId,
            role: chamaMembership.role,
            status: chamaMembership.status,
            joinedAt: chamaMembership.joinedAt,
            chama: {
              id: chama.id,
              name: chama.name,
              description: chama.description,
              type: chama.type,
              minContributionAmount: chama.minContributionAmount,
            },
          })
          .from(chamaMembership)
          .innerJoin(chama, eq(chamaMembership.chamaId, chama.id))
          .where(
            and(
              eq(chamaMembership.userId, sessionUser.id),
              eq(chamaMembership.status, 'ACTIVE'),
            ),
          )
          .orderBy(asc(chamaMembership.joinedAt))

        return Response.json({ memberships: rows })
      },
    },
  },
})
