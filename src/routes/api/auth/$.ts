import { createFileRoute } from '@tanstack/react-router'

import { auth } from '#/lib/auth'
import { toUniformErrorResponse } from '#/lib/http'

async function handleAuthRequest(request: Request): Promise<Response> {
  return toUniformErrorResponse(await auth.handler(request))
}

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => handleAuthRequest(request),
      POST: ({ request }) => handleAuthRequest(request),
    },
  },
})
