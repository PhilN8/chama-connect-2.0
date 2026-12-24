import { createFileRoute } from '@tanstack/react-router'
import { and, eq, sql } from 'drizzle-orm'

import { db } from '#/db/index'
import { chamaMembership, contribution } from '#/db/schema'
import { requireActiveMembership } from '#/lib/membership'

export const Route = createFileRoute('/api/chama/$id/stats')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const access = await requireActiveMembership(request, params.id)
        if (!access.ok) return access.response

        const [members] = await db
          .select({ value: sql<number>`count(*)::int` })
          .from(chamaMembership)
          .where(
            and(
              eq(chamaMembership.chamaId, params.id),
              eq(chamaMembership.status, 'ACTIVE'),
            ),
          )

        const [totals] = await db
          .select({
            value: sql<number>`coalesce(sum(${contribution.amount}), 0)::int`,
          })
          .from(contribution)
          .where(
            and(
              eq(contribution.chamaId, params.id),
              eq(contribution.status, 'VERIFIED'),
            ),
          )

        return Response.json({
          stats: {
            activeMemberCount: members.value,
            totalVerifiedContributions: totals.value,
            growthRate: null,
          },
        })
      },
    },
  },
})
