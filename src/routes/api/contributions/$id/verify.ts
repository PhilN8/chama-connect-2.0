import { createFileRoute } from '@tanstack/react-router'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import { contribution } from '#/db/schema'
import { errorResponse, getSessionUser, readJsonBody } from '#/lib/http'
import { findMembership } from '#/lib/membership'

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

        const callerMembership = await findMembership(
          db,
          targetContribution.chamaId,
          sessionUser.id,
        )
        if (
          !callerMembership ||
          callerMembership.status !== 'ACTIVE' ||
          (callerMembership.role !== 'ADMIN' &&
            callerMembership.role !== 'TREASURER')
        ) {
          return errorResponse(
            'Only an Admin or Treasurer of this chama can verify contributions',
            403,
          )
        }

        if (targetContribution.userId === sessionUser.id) {
          return errorResponse('You cannot verify your own contribution', 403)
        }

        if (targetContribution.status !== 'PENDING') {
          return errorResponse('Contribution has already been decided', 409)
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
