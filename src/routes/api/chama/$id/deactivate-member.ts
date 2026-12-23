import { createFileRoute } from '@tanstack/react-router'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import { chamaMembership } from '#/db/schema'
import { errorResponse, readJsonBody } from '#/lib/http'
import { requireActiveMembership } from '#/lib/membership'

const deactivateSchema = z.object({
  membershipId: z.string().min(1),
})

export const Route = createFileRoute('/api/chama/$id/deactivate-member')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const access = await requireActiveMembership(request, params.id, [
          'ADMIN',
        ])
        if (!access.ok) return access.response

        const parsed = await readJsonBody(request, deactivateSchema)
        if (!parsed.ok) return parsed.response

        const targets = await db
          .select()
          .from(chamaMembership)
          .where(
            and(
              eq(chamaMembership.id, parsed.data.membershipId),
              eq(chamaMembership.chamaId, params.id),
            ),
          )
          .limit(1)
        const target = targets[0]
        if (targets.length === 0)
          return errorResponse('Membership not found', 404)
        if (target.status === 'DEACTIVATED') {
          return errorResponse('Membership is already deactivated', 409)
        }

        const [updated] = await db
          .update(chamaMembership)
          .set({ status: 'DEACTIVATED' })
          .where(eq(chamaMembership.id, target.id))
          .returning()

        return Response.json({ membership: updated })
      },
    },
  },
})
