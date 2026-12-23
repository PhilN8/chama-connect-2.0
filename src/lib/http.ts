import { auth } from '#/lib/auth'

export function errorResponse(message: string, status: number): Response {
  return Response.json({ error: message }, { status })
}

export async function getSessionUser(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  return session?.user ?? null
}
