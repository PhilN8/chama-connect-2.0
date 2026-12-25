import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'

import { auth } from '#/lib/auth'

import type { GlobalRole } from '#/db/schema'

export type SessionUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  image: string | null
  phoneNumber: string
  globalRole: GlobalRole
  createdAt: string
}

export const getSessionUserFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<SessionUser | null> => {
    const session = await auth.api.getSession({
      headers: getRequestHeaders(),
    })
    if (!session?.user) return null

    const user = session.user
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image ?? null,
      phoneNumber: user.phoneNumber,
      globalRole: (user.globalRole ?? 'USER') as GlobalRole,
      createdAt: new Date(user.createdAt).toISOString(),
    }
  },
)
