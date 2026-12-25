import { createFileRoute } from '@tanstack/react-router'
import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import {
  chama,
  CONTRIBUTION_STATUSES,
  contribution,
  PAYMENT_METHODS,
} from '#/db/schema'
import { errorResponse, readJsonBody } from '#/lib/http'
import { requireActiveMembership } from '#/lib/membership'

import type { SQL } from 'drizzle-orm'

const createContributionSchema = z.object({
  chamaId: z.string().min(1),
  amount: z.number().int().positive(),
  paymentMethod: z.enum(PAYMENT_METHODS),
})

const amountParamSchema = z
  .string()
  .regex(/^\d+$/, 'Invalid amount filter')
  .transform((value) => Number.parseInt(value, 10))

const dateParamSchema = z
  .string()
  .transform((value) => new Date(value))
  .refine((date) => !Number.isNaN(date.getTime()), 'Invalid date filter')

const listContributionsQuerySchema = z.object({
  chamaId: z.string().min(1),
  memberId: z.string().min(1).optional(),
  status: z.enum(CONTRIBUTION_STATUSES).optional(),
  minAmount: amountParamSchema.optional(),
  maxAmount: amountParamSchema.optional(),
  from: dateParamSchema.optional(),
  to: dateParamSchema.optional(),
})

export const Route = createFileRoute('/api/contributions')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = await readJsonBody(request, createContributionSchema)
        if (!parsed.ok) return parsed.response
        const { chamaId, amount, paymentMethod } = parsed.data

        const access = await requireActiveMembership(request, chamaId, [
          'ADMIN',
          'TREASURER',
          'MEMBER',
        ])
        if (!access.ok) return access.response

        const chamaRows = await db
          .select({ minContributionAmount: chama.minContributionAmount })
          .from(chama)
          .where(eq(chama.id, chamaId))
          .limit(1)
        const targetChama = chamaRows[0]
        if (amount < targetChama.minContributionAmount) {
          return errorResponse(
            'Amount is below the chama minimum contribution',
            400,
          )
        }

        const [created] = await db
          .insert(contribution)
          .values({
            chamaId,
            userId: access.context.user.id,
            amount,
            paymentMethod,
            status: 'PENDING',
          })
          .returning()

        return Response.json({ contribution: created }, { status: 201 })
      },

      GET: async ({ request }) => {
        const url = new URL(request.url)
        const parsedQuery = listContributionsQuerySchema.safeParse(
          Object.fromEntries(url.searchParams),
        )
        if (!parsedQuery.success) {
          return errorResponse(
            parsedQuery.error.issues[0]?.message ?? 'Invalid query parameters',
            400,
          )
        }
        const { chamaId, memberId, status, minAmount, maxAmount, from, to } =
          parsedQuery.data

        const access = await requireActiveMembership(request, chamaId)
        if (!access.ok) return access.response
        const { membership, user: sessionUser } = access.context

        const conditions: Array<SQL> = [eq(contribution.chamaId, chamaId)]
        if (membership.role === 'MEMBER') {
          conditions.push(eq(contribution.userId, sessionUser.id))
        }
        if (memberId) {
          conditions.push(eq(contribution.userId, memberId))
        }
        if (status) {
          conditions.push(eq(contribution.status, status))
        }
        if (minAmount !== undefined) {
          conditions.push(gte(contribution.amount, minAmount))
        }
        if (maxAmount !== undefined) {
          conditions.push(lte(contribution.amount, maxAmount))
        }
        if (from) {
          conditions.push(gte(contribution.createdAt, from))
        }
        if (to) {
          conditions.push(lte(contribution.createdAt, to))
        }

        const rows = await db
          .select({
            id: contribution.id,
            chamaId: contribution.chamaId,
            userId: contribution.userId,
            amount: contribution.amount,
            paymentMethod: contribution.paymentMethod,
            status: contribution.status,
            createdAt: contribution.createdAt,
            updatedAt: contribution.updatedAt,
          })
          .from(contribution)
          .where(and(...conditions))
          .orderBy(desc(contribution.createdAt), desc(contribution.id))

        return Response.json({ contributions: rows })
      },
    },
  },
})
