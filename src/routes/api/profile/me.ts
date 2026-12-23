import { createFileRoute } from '@tanstack/react-router'

import { errorResponse, getSessionUser } from '#/lib/http'

export const Route = createFileRoute('/api/profile/me')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        return Response.json({
          user: {
            id: sessionUser.id,
            name: sessionUser.name,
            email: sessionUser.email,
            emailVerified: sessionUser.emailVerified,
            phoneNumber: sessionUser.phoneNumber,
            globalRole: sessionUser.globalRole,
            image: sessionUser.image,
            createdAt: sessionUser.createdAt,
            updatedAt: sessionUser.updatedAt,
          },
        })
      },
    },
  },
})
