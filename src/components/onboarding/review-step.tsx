import { motion } from 'framer-motion'
import { AlertCircle, Building2, Coins, Loader2, Users } from 'lucide-react'

import { CHAMA_ROLE_LABELS, CHAMA_TYPE_LABELS } from '#/lib/chama-types'
import { formatKesAmount } from '#/lib/format'
import type { ChamaDetails, InvitationDraft } from '#/lib/validation'
import { Button } from '@/components/ui/button'

interface ReviewStepProps {
  details: ChamaDetails
  invitations: InvitationDraft[]
  error: string
  isSubmitting: boolean
  submittingLabel: string
  onBack: () => void
  onCreate: () => void
}

export function ReviewStep({
  details,
  invitations,
  error,
  isSubmitting,
  submittingLabel,
  onBack,
  onCreate,
}: ReviewStepProps) {
  return (
    <motion.div
      key="review-step"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-bold tracking-tight">Review & Confirm</h2>
        <p className="text-sm text-emerald-900/70 dark:text-emerald-200/70">
          Make sure everything looks correct before creating your chama.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-3">
        <div className="rounded-xl border border-emerald-200 bg-white p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
          <div className="flex items-start gap-3">
            <Building2 className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-300" />
            <div className="flex-1">
              <p className="text-xs font-medium tracking-wide text-emerald-800/70 uppercase dark:text-emerald-200/70">
                Chama
              </p>
              <h3 className="mt-1 text-lg font-semibold">{details.name}</h3>
              <p className="mt-1 text-sm text-emerald-900/75 dark:text-emerald-200/80">
                {details.description}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-white p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
            <p className="text-xs font-medium tracking-wide text-emerald-800/70 uppercase dark:text-emerald-200/70">
              Type
            </p>
            <p className="mt-1 font-semibold">
              {CHAMA_TYPE_LABELS[details.type]}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-white p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2">
              <Coins className="size-4 text-emerald-700 dark:text-emerald-300" />
              <p className="text-xs font-medium tracking-wide text-emerald-800/70 uppercase dark:text-emerald-200/70">
                Minimum Contribution
              </p>
            </div>
            <p className="mt-1 font-semibold">
              {formatKesAmount(details.minContributionAmount)}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-white p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-300" />
            <div className="flex-1">
              <p className="text-xs font-medium tracking-wide text-emerald-800/70 uppercase dark:text-emerald-200/70">
                Invitations ({invitations.length})
              </p>
              {invitations.length === 0 ? (
                <p className="mt-2 text-sm text-emerald-900/70 dark:text-emerald-200/70">
                  No invitations will be sent. You can invite members later from
                  the Members page.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {invitations.map((invitation) => (
                    <li
                      key={invitation.email}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="truncate">{invitation.email}</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                        {CHAMA_ROLE_LABELS[invitation.role]}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-emerald-900/60 dark:text-emerald-200/60">
        Clicking create saves your chama first, then sends invitations one at a
        time. Failed invitations won&apos;t roll back your chama.
      </p>

      <div className="flex flex-col-reverse gap-3 border-t border-emerald-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-800/40">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isSubmitting}
          className="h-auto rounded-lg px-4 py-2"
        >
          Back
        </Button>
        <Button
          type="button"
          onClick={onCreate}
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-6 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90 disabled:opacity-50"
        >
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {isSubmitting ? submittingLabel : 'Create Chama'}
        </Button>
      </div>
    </motion.div>
  )
}
