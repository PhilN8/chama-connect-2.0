import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { auth, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '#/lib/auth'
import {
  apiErrorResponse,
  errorResponse,
  getSessionUser,
  readJsonBody,
} from '#/lib/http'

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH),
})

export const Route = createFileRoute('/api/profile/change-password')({
  server: {
    handlers: {
      PUT: async ({ request }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        const parsed = await readJsonBody(request, changePasswordSchema)
        if (!parsed.ok) return parsed.response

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
          return apiErrorResponse(err)
        }

        return Response.json({ ok: true })
      },
    },
  },
})
