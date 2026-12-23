import { createFileRoute } from '@tanstack/react-router'

import { auth } from '#/lib/auth'

async function handler(request: Request): Promise<Response> {
  const res = await auth.handler(request)
  if (res.ok) return res
  try {
    const body = await res.clone().json()
    const message: string = body?.message ?? body?.error ?? 'Request failed'
    return Response.json(
      { error: message, message, code: body?.code },
      { status: res.status },
    )
  } catch {
    return res
  }
}

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => handler(request),
      POST: ({ request }) => handler(request),
    },
  },
})
