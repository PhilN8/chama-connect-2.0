import { createFileRoute } from '@tanstack/react-router'
import { and, asc, eq, ilike, or  } from 'drizzle-orm'
import type {SQL} from 'drizzle-orm';

import { db } from '#/db/index'
import { CHAMA_ROLES, chamaMembership, user  } from '#/db/schema'
import type {ChamaRole} from '#/db/schema';
import { errorResponse } from '#/lib/http'
import { requireActiveMembership } from '#/lib/membership'

function escapeLikePattern(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_')
}

export const Route = createFileRoute('/api/chama/$id/members')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const access = await requireActiveMembership(request, params.id)
        if (!access.ok) return access.response

        const url = new URL(request.url)
        const roleParam = url.searchParams.get('role')
        if (
          roleParam !== null &&
          !(CHAMA_ROLES as ReadonlyArray<string>).includes(roleParam)
        ) {
          return errorResponse('Invalid role filter', 400)
        }

        const conditions: Array<SQL> = [eq(chamaMembership.chamaId, params.id)]
        if (roleParam) {
          conditions.push(eq(chamaMembership.role, roleParam as ChamaRole))
        }
        const search = url.searchParams.get('search')?.trim()
        if (search) {
          const pattern = `%${escapeLikePattern(search)}%`
          conditions.push(
            or(ilike(user.name, pattern), ilike(user.email, pattern)) as SQL,
          )
        }

        const rows = await db
          .select({
            membershipId: chamaMembership.id,
            userId: chamaMembership.userId,
            name: user.name,
            email: user.email,
            phoneNumber: user.phoneNumber,
            role: chamaMembership.role,
            status: chamaMembership.status,
            joinedAt: chamaMembership.joinedAt,
          })
          .from(chamaMembership)
          .innerJoin(user, eq(chamaMembership.userId, user.id))
          .where(and(...conditions))
          .orderBy(asc(user.name))

        return Response.json({ members: rows })
      },
    },
  },
})
