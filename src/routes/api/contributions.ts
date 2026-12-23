import { createFileRoute } from '@tanstack/react-router'
import { and, desc, eq, gte, lte  } from 'drizzle-orm'
import type {SQL} from 'drizzle-orm';
import { z } from 'zod'

import { db } from '#/db/index'
import {
  chama,
  CONTRIBUTION_STATUSES,
  contribution,
  PAYMENT_METHODS,
  user,
} from '#/db/schema'
import { errorResponse, readJsonBody } from '#/lib/http'
import { requireActiveMembership } from '#/lib/membership'

const createContributionSchema = z.object({
  chamaId: z.string().min(1),
  amount: z.number().int().positive(),
  paymentMethod: z.enum(PAYMENT_METHODS),
})

function parseAmountParam(
  value: string | null,
): { ok: true; value: number | null } | { ok: false } {
  if (value === null) return { ok: true, value: null }
  if (!/^\d+$/.test(value)) return { ok: false }
  return { ok: true, value: Number.parseInt(value, 10) }
}

function parseDateParam(
  value: string | null,
): { ok: true; value: Date | null } | { ok: false } {
  if (value === null) return { ok: true, value: null }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return { ok: false }
  return { ok: true, value: date }
}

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
        const chamaId = url.searchParams.get('chamaId')
        if (!chamaId) {
          return errorResponse('chamaId query parameter is required', 400)
        }

        const access = await requireActiveMembership(request, chamaId)
        if (!access.ok) return access.response
        const { membership, user: sessionUser } = access.context

        const statusParam = url.searchParams.get('status')
        if (
          statusParam !== null &&
          !(CONTRIBUTION_STATUSES as ReadonlyArray<string>).includes(
            statusParam,
          )
        ) {
          return errorResponse('Invalid status filter', 400)
        }

        const minAmount = parseAmountParam(url.searchParams.get('minAmount'))
        const maxAmount = parseAmountParam(url.searchParams.get('maxAmount'))
        if (!minAmount.ok || !maxAmount.ok) {
          return errorResponse('Invalid amount filter', 400)
        }
        if (
          minAmount.value !== null &&
          maxAmount.value !== null &&
          minAmount.value > maxAmount.value
        ) {
          return errorResponse('minAmount must not exceed maxAmount', 400)
        }

        const from = parseDateParam(url.searchParams.get('from'))
        const to = parseDateParam(url.searchParams.get('to'))
        if (!from.ok || !to.ok) {
          return errorResponse('Invalid date filter', 400)
        }
        if (from.value && to.value && from.value > to.value) {
          return errorResponse('from must not be after to', 400)
        }

        const conditions: Array<SQL> = [eq(contribution.chamaId, chamaId)]
        if (membership.role === 'MEMBER') {
          conditions.push(eq(contribution.userId, sessionUser.id))
        } else {
          const memberId = url.searchParams.get('memberId')
          if (memberId) conditions.push(eq(contribution.userId, memberId))
        }
        if (statusParam) {
          conditions.push(eq(contribution.status, statusParam))
        }
        if (minAmount.value !== null) {
          conditions.push(gte(contribution.amount, minAmount.value))
        }
        if (maxAmount.value !== null) {
          conditions.push(lte(contribution.amount, maxAmount.value))
        }
        if (from.value) {
          conditions.push(gte(contribution.createdAt, from.value))
        }
        if (to.value) {
          conditions.push(lte(contribution.createdAt, to.value))
        }

        const rows = await db
          .select({
            id: contribution.id,
            chamaId: contribution.chamaId,
            userId: contribution.userId,
            contributorName: user.name,
            contributorEmail: user.email,
            amount: contribution.amount,
            paymentMethod: contribution.paymentMethod,
            status: contribution.status,
            createdAt: contribution.createdAt,
            updatedAt: contribution.updatedAt,
          })
          .from(contribution)
          .innerJoin(user, eq(contribution.userId, user.id))
          .where(and(...conditions))
          .orderBy(desc(contribution.createdAt), desc(contribution.id))

        return Response.json({ contributions: rows })
      },
    },
  },
})
