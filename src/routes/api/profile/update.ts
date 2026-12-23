import { createFileRoute } from '@tanstack/react-router'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import { user } from '#/db/schema'
import { errorResponse, getSessionUser } from '#/lib/http'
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

        let body: unknown
        try {
          body = await request.json()
        } catch {
          return errorResponse('Invalid JSON body', 400)
        }

        const parsed = updateProfileSchema.safeParse(body)
        if (!parsed.success) {
          return errorResponse(
            parsed.error.issues[0]?.message ?? 'Invalid input',
            400,
          )
        }
        if (!parsed.data.name && !parsed.data.phoneNumber) {
          return errorResponse('Nothing to update', 400)
        }

        const [updated] = await db
          .update(user)
          .set(parsed.data)
          .where(eq(user.id, sessionUser.id))
          .returning({
            id: user.id,
            name: user.name,
            email: user.email,
            emailVerified: user.emailVerified,
            phoneNumber: user.phoneNumber,
            globalRole: user.globalRole,
            image: user.image,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
          })

        return Response.json({ user: updated })
      },
    },
  },
})
