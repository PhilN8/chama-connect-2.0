import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { db } from '#/db/index'
import { chama, CHAMA_TYPES, chamaMembership } from '#/db/schema'
import { errorResponse, getSessionUser, readJsonBody } from '#/lib/http'

const createChamaSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(500),
  type: z.enum(CHAMA_TYPES),
  minContributionAmount: z.number().int().positive(),
})

export const Route = createFileRoute('/api/chama/create')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const sessionUser = await getSessionUser(request)
        if (!sessionUser) return errorResponse('Unauthorized', 401)

        const parsed = await readJsonBody(request, createChamaSchema)
        if (!parsed.ok) return parsed.response

        try {
          const created = await db.transaction(async (tx) => {
            const [newChama] = await tx
              .insert(chama)
              .values(parsed.data)
              .returning()
            await tx.insert(chamaMembership).values({
              chamaId: newChama.id,
              userId: sessionUser.id,
              role: 'ADMIN',
              status: 'ACTIVE',
            })
            return newChama
          })
          return Response.json({ chama: created }, { status: 201 })
        } catch (err) {
          console.error('Failed to create chama', err)
          return errorResponse('Could not create chama', 500)
        }
      },
    },
  },
})
