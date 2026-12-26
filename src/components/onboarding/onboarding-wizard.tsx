import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, ArrowRight, Loader2, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'

import { setActiveChamaInClient } from '#/lib/active-chama'
import { createChama, inviteChamaMember } from '#/lib/chama-api'
import type { Chama } from '#/lib/chama-api'
import { membershipsQueryOptions } from '#/lib/chama-queries'
import { CHAMA_ROLE_LABELS } from '#/lib/chama-types'
import { getErrorMessage } from '#/lib/errors'
import { invitationsQueryKey, membershipsQueryKey } from '#/lib/query-keys'
import type {
  ChamaDetails,
  ChamaDetailsInput,
  InvitationDraft,
} from '#/lib/validation'
import { Button } from '@/components/ui/button'
import {
  defaultChamaDetails,
  DetailsStep,
} from '#/components/onboarding/details-step'
import { InvitationsStep } from '#/components/onboarding/invitations-step'
import { ReviewStep } from '#/components/onboarding/review-step'

type WizardPhase = 'idle' | 'creating' | 'inviting'

type FailedInvitation = InvitationDraft & { message: string }

function toDetailsInput(details: ChamaDetails | null): ChamaDetailsInput {
  if (!details) return defaultChamaDetails
  return {
    name: details.name,
    description: details.description,
    type: details.type,
    minContributionAmount: String(details.minContributionAmount),
  }
}

export function OnboardingWizard() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [details, setDetails] = useState<ChamaDetails | null>(null)
  const [invitations, setInvitations] = useState<InvitationDraft[]>([])
  const [phase, setPhase] = useState<WizardPhase>('idle')
  const [submitError, setSubmitError] = useState('')
  const [createdChama, setCreatedChama] = useState<Chama | null>(null)
  const [failedInvitations, setFailedInvitations] = useState<
    FailedInvitation[]
  >([])

  const hasFailedInvitations =
    createdChama !== null && failedInvitations.length > 0

  const sendInvitations = async (
    chama: Chama,
    pending: InvitationDraft[],
    mode: 'initial' | 'retry',
  ) => {
    setPhase('inviting')
    const failures: FailedInvitation[] = []

    for (const invitation of pending) {
      try {
        await inviteChamaMember({
          chamaId: chama.id,
          email: invitation.email,
          role: invitation.role,
        })
      } catch (error) {
        failures.push({
          ...invitation,
          message: getErrorMessage(error, 'Invitation failed'),
        })
      }
    }

    await queryClient.invalidateQueries({ queryKey: invitationsQueryKey })
    setFailedInvitations(failures)
    setPhase('idle')

    if (failures.length === 0) {
      toast.success('Chama created', {
        description: `${chama.name} is ready on your dashboard.`,
      })
      await handleContinueToDashboard()
      return
    }

    toast.warning(
      mode === 'initial'
        ? 'Chama created, but some invitations failed'
        : 'Some invitations still failed',
      {
        description:
          'You can retry now or continue to the dashboard and invite them later.',
      },
    )
  }

  const handleCreate = async (chamaDetails: ChamaDetails) => {
    if (phase !== 'idle') return
    setSubmitError('')
    setPhase('creating')

    let chama: Chama
    try {
      chama = await createChama(chamaDetails)
    } catch (error) {
      const message = getErrorMessage(error, 'Could not create chama')
      setSubmitError(message)
      setPhase('idle')
      toast.error(message)
      return
    }

    setCreatedChama(chama)
    let refreshedMemberships = true
    try {
      await queryClient.fetchQuery({
        ...membershipsQueryOptions,
        staleTime: 0,
      })
    } catch {
      refreshedMemberships = false
    }
    setActiveChamaInClient(queryClient, chama.id, {
      validate: refreshedMemberships,
      invalidate: true,
    })
    if (!refreshedMemberships) {
      void queryClient.invalidateQueries({
        queryKey: membershipsQueryKey,
      })
    }

    await sendInvitations(chama, invitations, 'initial')
  }

  const handleRetry = async () => {
    if (!createdChama || phase !== 'idle') return
    await sendInvitations(
      createdChama,
      failedInvitations.map(({ email, role }) => ({ email, role })),
      'retry',
    )
  }

  const handleContinueToDashboard = async () => {
    await router.navigate({ to: '/dashboard' })
  }

  const submittingLabel =
    phase === 'inviting' ? 'Sending invitations...' : 'Creating chama...'

  return (
    <div className="mx-auto w-full max-w-2xl p-4 sm:p-6">
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Onboard Your Chama
          </h1>
          <div className="text-sm font-medium text-emerald-800/70 dark:text-emerald-200/70">
            Step {step} of 3
          </div>
        </div>
        <div
          role="progressbar"
          aria-label="Onboarding progress"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={step}
          className="h-2 w-full overflow-hidden rounded-full bg-emerald-200/70 dark:bg-emerald-900/40"
        >
          <motion.div
            animate={{ width: `${(step / 3) * 100}%` }}
            transition={{ duration: 0.3 }}
            className="h-full rounded-full bg-linear-to-r from-emerald-600 to-teal-500"
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={hasFailedInvitations ? 'failure-report' : step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl border border-emerald-100 bg-white/95 p-6 shadow-xl backdrop-blur-sm sm:p-8 dark:border-emerald-800/40 dark:bg-emerald-950/25"
        >
          {createdChama && failedInvitations.length > 0 ? (
            <InvitationFailureReport
              chama={createdChama}
              failures={failedInvitations}
              isRetrying={phase === 'inviting'}
              onRetry={() => void handleRetry()}
              onContinue={() => void handleContinueToDashboard()}
            />
          ) : step === 1 ? (
            <DetailsStep
              initialValues={toDetailsInput(details)}
              onNext={(parsedDetails) => {
                setDetails(parsedDetails)
                setStep(2)
              }}
            />
          ) : step === 2 ? (
            <InvitationsStep
              invitations={invitations}
              onChange={setInvitations}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          ) : details ? (
            <ReviewStep
              details={details}
              invitations={invitations}
              error={submitError}
              isSubmitting={phase !== 'idle'}
              submittingLabel={submittingLabel}
              onBack={() => setStep(2)}
              onCreate={() => void handleCreate(details)}
            />
          ) : null}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function InvitationFailureReport({
  chama,
  failures,
  isRetrying,
  onRetry,
  onContinue,
}: {
  chama: Chama
  failures: FailedInvitation[]
  isRetrying: boolean
  onRetry: () => void
  onContinue: () => void
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40">
          <AlertTriangle className="size-6 text-amber-700 dark:text-amber-300" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">
          Chama created — some invitations failed
        </h2>
        <p className="text-sm text-emerald-900/70 dark:text-emerald-200/70">
          <strong>{chama.name}</strong> was created and set as your active
          chama. These invitations could not be sent:
        </p>
      </div>

      <ul className="space-y-2">
        {failures.map((failure) => (
          <li
            key={failure.email}
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm dark:border-red-900/30 dark:bg-red-950/20"
          >
            <p className="font-semibold">
              {failure.email}{' '}
              <span className="font-normal text-emerald-900/70 dark:text-emerald-200/70">
                ({CHAMA_ROLE_LABELS[failure.role]})
              </span>
            </p>
            <p className="mt-1 text-xs text-red-700 dark:text-red-300">
              {failure.message}
            </p>
          </li>
        ))}
      </ul>

      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
        Retry the failed invitations now, or continue to your dashboard and
        invite them later from the Members page. Your chama has not been rolled
        back.
      </p>

      <div className="flex flex-col-reverse gap-3 border-t border-emerald-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-800/40">
        <Button
          type="button"
          variant="outline"
          onClick={onContinue}
          disabled={isRetrying}
          className="h-auto rounded-lg px-4 py-2"
        >
          Continue to dashboard
          <ArrowRight className="size-4" />
        </Button>
        <Button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          aria-busy={isRetrying}
          className="h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-6 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90 disabled:opacity-50"
        >
          {isRetrying ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RotateCcw className="size-4" />
          )}
          {isRetrying ? 'Retrying...' : 'Retry failed invitations'}
        </Button>
      </div>
    </div>
  )
}
