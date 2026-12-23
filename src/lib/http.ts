import type { z } from 'zod'

import { auth } from '#/lib/auth'

export function errorResponse(message: string, status: number): Response {
  return Response.json({ error: message }, { status })
}

export async function getSessionUser(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  return session?.user ?? null
}

type ParsedBody<T> = { ok: true; data: T } | { ok: false; response: Response }

export async function readJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<ParsedBody<T>> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return { ok: false, response: errorResponse('Invalid JSON body', 400) }
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return {
      ok: false,
      response: errorResponse(
        parsed.error.issues[0]?.message ?? 'Invalid input',
        400,
      ),
    }
  }
  return { ok: true, data: parsed.data }
}

/** Rewrite a failed Better-Auth handler response into the uniform `{ error }` shape. */
export async function toUniformErrorResponse(res: Response): Promise<Response> {
  if (res.ok) return res
  try {
    const body = await res.clone().json()
    const message =
      typeof body?.message === 'string'
        ? body.message
        : typeof body?.error === 'string'
          ? body.error
          : 'Request failed'
    return errorResponse(message, res.status)
  } catch {
    return errorResponse('Request failed', res.status)
  }
}

type ApiErrorLike = {
  statusCode?: number
  status?: number
  message?: string
  code?: string
  body?: { message?: string; code?: string }
}

function isApiErrorLike(err: unknown): err is ApiErrorLike {
  return typeof err === 'object' && err !== null
}

/** Map a thrown Better-Auth API error onto the uniform `{ error }` shape. */
export function apiErrorResponse(err: unknown): Response {
  if (!isApiErrorLike(err)) return errorResponse('Request failed', 400)
  const code = err.code ?? err.body?.code
  const message = err.body?.message ?? err.message ?? 'Request failed'
  let status = err.statusCode ?? err.status ?? 400
  if (code === 'INVALID_PASSWORD') status = 401
  if (status < 400 || status >= 600) status = 400
  return errorResponse(message, status)
}
