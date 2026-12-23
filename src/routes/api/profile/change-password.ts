import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { auth } from '#/lib/auth'
import { errorResponse } from '#/lib/http'

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
})

export const Route = createFileRoute('/api/profile/change-password')({
  server: {
    handlers: {
      PUT: async ({ request }) => {
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return errorResponse('Invalid JSON body', 400)
        }

        const parsed = changePasswordSchema.safeParse(body)
        if (!parsed.success) {
          return errorResponse(
            parsed.error.issues[0]?.message ?? 'Invalid input',
            400,
          )
        }

        try {
          await auth.api.changePassword({
            headers: request.headers,
            body: {
              currentPassword: parsed.data.currentPassword,
              newPassword: parsed.data.newPassword,
              revokeOtherSessions: true,
            },
          })
        } catch (err) {
          const e = err as {
            statusCode?: number
            status?: number
            message?: string
          }
          const status = e.statusCode ?? e.status ?? 400
          return errorResponse(
            e.message ?? 'Could not change password',
            status >= 400 && status < 600 ? status : 400,
          )
        }

        return Response.json({ ok: true })
      },
    },
  },
})
