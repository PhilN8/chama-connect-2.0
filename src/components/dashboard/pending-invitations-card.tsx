import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Check, Clock, Loader2, Mail } from 'lucide-react'
import { toast } from 'sonner'

import { ApiError } from '#/lib/api'
import { setActiveChamaInClient } from '#/lib/active-chama'
import type { AcceptInvitationResult, PendingInvitation } from '#/lib/chama-api'
import { CHAMA_ROLE_LABELS } from '#/lib/chama-types'
import {
  useAcceptInvitationMutation,
  usePendingInvitationsQuery,
} from '#/lib/chama-queries'
import { getErrorMessage } from '#/lib/errors'
import { formatDateTime } from '#/lib/format'
import { invitationsQueryKey } from '#/lib/query-keys'
import { Button } from '@/components/ui/button'

const RESOLVED_INVITATION_STATUSES = new Set([404, 409, 410])

interface AcceptanceError {
  invitationId: string
  message: string
}

export function PendingInvitationsCard() {
  const queryClient = useQueryClient()
  const { data: invitations, isPending, isError } = usePendingInvitationsQuery()
  const acceptMutation = useAcceptInvitationMutation()
  const [acceptingId, setAcceptingId] = useState<string | null>(null)
  const [acceptError, setAcceptError] = useState<AcceptanceError | null>(null)

  if (isPending || isError || invitations.length === 0) {
    return null
  }

  const handleAccept = async (invitation: PendingInvitation) => {
    setAcceptingId(invitation.id)
    setAcceptError(null)
    try {
      let result: AcceptInvitationResult
      try {
        result = await acceptMutation.mutateAsync(invitation.id)
      } catch (error) {
        const message = getErrorMessage(error, 'Could not accept invitation')
        setAcceptError({ invitationId: invitation.id, message })
        toast.error(message)
        if (
          error instanceof ApiError &&
          RESOLVED_INVITATION_STATUSES.has(error.status)
        ) {
          await queryClient.invalidateQueries({ queryKey: invitationsQueryKey })
        }
        return
      }

      setActiveChamaInClient(queryClient, result.membership.chamaId, {
        validate: false,
        invalidate: true,
      })

      toast.success(`Joined ${invitation.chama.name}`, {
        description: `You are now a ${CHAMA_ROLE_LABELS[result.membership.role]} of this chama.`,
      })
    } finally {
      setAcceptingId(null)
    }
  }

  return (
    <section
      aria-labelledby="pending-invitations-heading"
      className="mb-8 rounded-xl border border-emerald-200 bg-white p-5 shadow-lg shadow-emerald-900/5 sm:p-6 dark:border-emerald-800/60 dark:bg-zinc-900"
    >
      <div className="mb-4 flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
          <Mail className="size-5 text-emerald-700 dark:text-emerald-300" />
        </div>
        <div>
          <h2
            id="pending-invitations-heading"
            className="text-lg font-bold tracking-tight"
          >
            Pending Invitations
          </h2>
          <p className="text-sm text-emerald-900/70 dark:text-emerald-200/70">
            You have been invited to join these chamas.
          </p>
        </div>
      </div>

      <ul className="space-y-3">
        {invitations.map((invitation) => {
          const isAccepting = acceptingId === invitation.id
          const invitationError =
            acceptError?.invitationId === invitation.id
              ? acceptError.message
              : null
          return (
            <li
              key={invitation.id}
              className="flex flex-col gap-3 rounded-lg border border-emerald-100 bg-emerald-50/40 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/40 dark:bg-emerald-950/20"
            >
              <div className="min-w-0 space-y-1.5">
                <p className="truncate font-semibold">
                  {invitation.chama.name}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-900/75 dark:text-emerald-200/75">
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                    {CHAMA_ROLE_LABELS[invitation.role]}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    Expires{' '}
                    <time dateTime={invitation.expiresAt.toISOString()}>
                      {formatDateTime(invitation.expiresAt)}
                    </time>
                  </span>
                </div>
                {invitationError && (
                  <p
                    role="alert"
                    className="text-sm font-medium text-red-600 dark:text-red-400"
                  >
                    {invitationError}
                  </p>
                )}
              </div>

              <Button
                type="button"
                onClick={() => void handleAccept(invitation)}
                disabled={acceptingId !== null}
                aria-busy={isAccepting}
                className="h-auto shrink-0 rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white shadow-md shadow-emerald-700/25 hover:bg-emerald-700 disabled:opacity-50"
              >
                {isAccepting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                {isAccepting ? 'Accepting...' : 'Accept'}
              </Button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
