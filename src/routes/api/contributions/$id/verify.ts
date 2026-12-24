import { createFileRoute } from '@tanstack/react-router'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import { contribution } from '#/db/schema'
import { errorResponse, getSessionUser, readJsonBody } from '#/lib/http'
import { checkActiveMembership } from '#/lib/membership'

const verifySchema = z.object({
  action: z.enum(['VERIFIED', 'REJECTED']),
})

export const Route = createFileRoute('/api/contributions/$id/verify')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        const parsed = await readJsonBody(request, verifySchema)
        if (!parsed.ok) return parsed.response

        const contributionRows = await db
          .select()
          .from(contribution)
          .where(eq(contribution.id, params.id))
          .limit(1)
        if (contributionRows.length === 0) {
          return errorResponse('Contribution not found', 404)
        }
        const targetContribution = contributionRows[0]

        const access = await checkActiveMembership(
          sessionUser,
          targetContribution.chamaId,
          ['ADMIN', 'TREASURER'],
        )
        if (!access.ok) {
          // Non-members cannot distinguish a real contribution from a missing one.
          if (access.reason === 'not-member') {
            return errorResponse('Contribution not found', 404)
          }
          return access.response
        }

        if (targetContribution.userId === sessionUser.id) {
          return errorResponse('You cannot verify your own contribution', 403)
        }

        const updatedRows = await db
          .update(contribution)
          .set({ status: parsed.data.action })
          .where(
            and(
              eq(contribution.id, targetContribution.id),
              eq(contribution.status, 'PENDING'),
            ),
          )
          .returning()
        if (updatedRows.length === 0) {
          return errorResponse('Contribution has already been decided', 409)
        }

        return Response.json({ contribution: updatedRows[0] })
      },
    },
  },
})
