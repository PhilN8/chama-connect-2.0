import { createFileRoute } from '@tanstack/react-router'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import { user } from '#/db/schema'
import { errorResponse, getSessionUser, readJsonBody } from '#/lib/http'
import { kenyanPhoneSchema } from '#/lib/phone'

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phoneNumber: kenyanPhoneSchema.optional(),
})

export const Route = createFileRoute('/api/profile/update')({
  server: {
    handlers: {
      PUT: async ({ request }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        const parsed = await readJsonBody(request, updateProfileSchema)
        if (!parsed.ok) return parsed.response
        if (!parsed.data.name && !parsed.data.phoneNumber) {
          return errorResponse('Nothing to update', 400)
        }

        const [updated] = await db
          .update(user)
          .set(parsed.data)
          .where(eq(user.id, sessionUser.id))
          .returning()

        return Response.json({ user: updated })
      },
    },
  },
})
