import { useCallback, useMemo, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { AlertCircle, Loader2, ReceiptText } from 'lucide-react'
import { toast } from 'sonner'

import { useActiveChama } from '#/components/dashboard/active-chama-provider'
import { ContributionsTable } from '#/components/contributions/contributions-table'
import { RecordContributionDialog } from '#/components/contributions/record-contribution-dialog'
import { selectFieldClass } from '#/components/forms/select-field-class'
import { toContributionsSearchParams } from '#/lib/chama-api'
import type {
  Contribution,
  ContributionDecision,
  ContributionListParams,
  Member,
} from '#/lib/chama-api'
import {
  useChamaContributionsQuery,
  useChamaMembersQuery,
  useVerifyContributionMutation,
} from '#/lib/chama-queries'
import {
  CHAMA_ROLE_CAPABILITIES,
  CONTRIBUTION_STATUSES,
  CONTRIBUTION_STATUS_LABELS,
} from '#/lib/chama-types'
import type { ContributionStatus } from '#/lib/chama-types'
import { getErrorMessage } from '#/lib/errors'
import { formatKesAmount } from '#/lib/format'
import { useSession } from '#/lib/session'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const Route = createFileRoute('/dashboard/contributions')({
  head: () => ({
    meta: [
      { title: 'Contributions | ChamaConnect Dashboard' },
      {
        name: 'description',
        content: 'Track and manage contributions for your active chama.',
      },
    ],
  }),
  component: ContributionsPage,
})

const filterInputClass =
  'h-auto rounded-lg border-emerald-200 bg-emerald-50/60 py-2 dark:border-emerald-800/50 dark:bg-emerald-900/20'

function parseAmountFilter(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed || !/^\d+$/.test(trimmed)) return undefined
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) ? parsed : undefined
}

function startOfDay(value: string): Date | undefined {
  if (!value) return undefined
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function endOfDay(value: string): Date | undefined {
  if (!value) return undefined
  const date = new Date(`${value}T23:59:59.999`)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function isInvalidAmountFilter(value: string): boolean {
  const trimmed = value.trim()
  return trimmed.length > 0 && parseAmountFilter(trimmed) === undefined
}

function ContributionsPage() {
  const { activeChama, activeMembership, isLoading, isError, error, refetch } =
    useActiveChama()
  const { data: user } = useSession()
  const activeChamaId = activeChama?.id ?? null
  const [memberId, setMemberId] = useState('')
  const [statusFilter, setStatusFilter] = useState<ContributionStatus | ''>('')
  const [minAmountInput, setMinAmountInput] = useState('')
  const [maxAmountInput, setMaxAmountInput] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [amountTouched, setAmountTouched] = useState({ min: false, max: false })
  const [inFlightDecision, setInFlightDecision] = useState<{
    contributionId: string
    action: ContributionDecision
  } | null>(null)

  const membersQuery = useChamaMembersQuery(activeChamaId)
  const membersById = useMemo(() => {
    const map = new Map<string, Member>()
    for (const member of membersQuery.data ?? []) {
      map.set(member.userId, member)
    }
    return map
  }, [membersQuery.data])

  const role = activeMembership?.role
  const capabilities = role ? CHAMA_ROLE_CAPABILITIES[role] : null
  const canVerifyOrReject = capabilities?.verifyContributions ?? false
  const canRecord = capabilities?.recordContributions ?? false
  const canViewAllContributions = capabilities?.viewAllContributions ?? false
  // The backend restricts MEMBER to their own contributions; keep the filter in sync.
  const effectiveMemberId = canViewAllContributions
    ? memberId
    : (user?.id ?? '')
  const memberFilterOptions = useMemo(() => {
    const members = membersQuery.data ?? []
    return canViewAllContributions
      ? members
      : members.filter((member) => member.userId === user?.id)
  }, [canViewAllContributions, membersQuery.data, user?.id])

  const params = useMemo<ContributionListParams>(
    () => ({
      memberId: effectiveMemberId || undefined,
      status: statusFilter || undefined,
      minAmount: parseAmountFilter(minAmountInput),
      maxAmount: parseAmountFilter(maxAmountInput),
      from: startOfDay(fromDate),
      to: endOfDay(toDate),
    }),
    [
      effectiveMemberId,
      fromDate,
      maxAmountInput,
      minAmountInput,
      statusFilter,
      toDate,
    ],
  )

  const contributionsQuery = useChamaContributionsQuery(activeChamaId, params)
  const verifyMutation = useVerifyContributionMutation(activeChamaId)

  const handleDecision = useCallback(
    async (contribution: Contribution, action: ContributionDecision) => {
      setInFlightDecision({ contributionId: contribution.id, action })
      try {
        await verifyMutation.mutateAsync({
          contributionId: contribution.id,
          action,
        })
        const contributor =
          membersById.get(contribution.userId)?.name ?? 'a contributor'
        toast.success(
          action === 'VERIFIED'
            ? 'Contribution verified'
            : 'Contribution rejected',
          {
            description: `${formatKesAmount(contribution.amount)} from ${contributor} was ${
              action === 'VERIFIED' ? 'verified' : 'rejected'
            }.`,
          },
        )
      } catch (decisionError) {
        toast.error(
          getErrorMessage(
            decisionError,
            action === 'VERIFIED'
              ? 'Could not verify contribution'
              : 'Could not reject contribution',
          ),
        )
      } finally {
        setInFlightDecision(null)
      }
    },
    [membersById, verifyMutation],
  )

  const showMinAmountError =
    amountTouched.min && isInvalidAmountFilter(minAmountInput)
  const showMaxAmountError =
    amountTouched.max && isInvalidAmountFilter(maxAmountInput)
  const showAmountFilterError = showMinAmountError || showMaxAmountError
  const hasFilters = Boolean(
    effectiveMemberId ||
    statusFilter ||
    minAmountInput.trim() ||
    maxAmountInput.trim() ||
    fromDate ||
    toDate,
  )
  const tableFilterKey = toContributionsSearchParams(
    activeChamaId ?? '',
    params,
  ).toString()

  return (
    <div className="w-full px-2 py-8 sm:px-4 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Contributions
          </h1>
          <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400">
            {activeChama
              ? `Track and manage contributions for ${activeChama.name}.`
              : 'Track and manage the contributions of your active chama.'}
          </p>
        </div>
      </div>

      {isLoading && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white p-8 text-sm font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-zinc-900 dark:text-emerald-200"
        >
          <Loader2 className="size-4 animate-spin" />
          Loading your chamas...
        </div>
      )}

      {!isLoading && isError && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{getErrorMessage(error, 'Could not load your chamas')}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={refetch}
            className="h-auto rounded-lg px-4 py-2"
          >
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && !activeChama && (
        <section className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-8 text-center dark:border-emerald-800 dark:bg-emerald-950/20">
          <ReceiptText className="mx-auto size-10 text-emerald-600 dark:text-emerald-400" />
          <h2 className="mt-3 text-2xl font-bold tracking-tight">
            No chama yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-emerald-900/75 dark:text-emerald-200/75">
            Onboard your first chama to start recording and verifying
            contributions.
          </p>
          <Button
            render={<Link to="/dashboard/onboard-chama" />}
            className="mt-5 h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-6 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90"
          >
            Onboard a chama
          </Button>
        </section>
      )}

      {!isLoading && !isError && activeChama && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <search className="flex-1">
              <fieldset className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <legend className="sr-only">Filter contributions</legend>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contributions-member-filter">Member</Label>
                  <select
                    id="contributions-member-filter"
                    name="memberId"
                    value={effectiveMemberId}
                    onChange={(event) => setMemberId(event.target.value)}
                    className={selectFieldClass}
                  >
                    <option value="">
                      {canViewAllContributions
                        ? 'All Members'
                        : 'My Contributions'}
                    </option>
                    {memberFilterOptions.map((member) => (
                      <option key={member.userId} value={member.userId}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contributions-status-filter">Status</Label>
                  <select
                    id="contributions-status-filter"
                    name="status"
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(
                        event.target.value as ContributionStatus | '',
                      )
                    }
                    className={selectFieldClass}
                  >
                    <option value="">All Statuses</option>
                    {CONTRIBUTION_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {CONTRIBUTION_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contributions-min-amount">
                    Min Amount (KES)
                  </Label>
                  <Input
                    id="contributions-min-amount"
                    name="minAmount"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={minAmountInput}
                    onChange={(event) => {
                      setMinAmountInput(event.target.value)
                      setAmountTouched((touched) => ({
                        ...touched,
                        min: false,
                      }))
                    }}
                    onBlur={() =>
                      setAmountTouched((touched) => ({ ...touched, min: true }))
                    }
                    placeholder="0"
                    aria-invalid={showMinAmountError}
                    aria-describedby={
                      showMinAmountError
                        ? 'contributions-amount-filter-error'
                        : undefined
                    }
                    className={filterInputClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contributions-max-amount">
                    Max Amount (KES)
                  </Label>
                  <Input
                    id="contributions-max-amount"
                    name="maxAmount"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={maxAmountInput}
                    onChange={(event) => {
                      setMaxAmountInput(event.target.value)
                      setAmountTouched((touched) => ({
                        ...touched,
                        max: false,
                      }))
                    }}
                    onBlur={() =>
                      setAmountTouched((touched) => ({ ...touched, max: true }))
                    }
                    placeholder="Any"
                    aria-invalid={showMaxAmountError}
                    aria-describedby={
                      showMaxAmountError
                        ? 'contributions-amount-filter-error'
                        : undefined
                    }
                    className={filterInputClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contributions-from-date">From Date</Label>
                  <Input
                    id="contributions-from-date"
                    name="fromDate"
                    type="date"
                    value={fromDate}
                    onChange={(event) => setFromDate(event.target.value)}
                    max={toDate || undefined}
                    className={filterInputClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contributions-to-date">To Date</Label>
                  <Input
                    id="contributions-to-date"
                    name="toDate"
                    type="date"
                    value={toDate}
                    onChange={(event) => setToDate(event.target.value)}
                    min={fromDate || undefined}
                    className={filterInputClass}
                  />
                </div>
              </fieldset>
            </search>

            {canRecord && (
              <RecordContributionDialog
                chamaId={activeChama.id}
                chamaName={activeChama.name}
                minimumAmount={activeChama.minContributionAmount}
              />
            )}
          </div>

          {!canViewAllContributions && (
            <p className="mb-4 text-xs text-emerald-900/70 dark:text-emerald-200/70">
              As a Member, you only see your own contributions.
            </p>
          )}

          {showAmountFilterError && (
            <p
              id="contributions-amount-filter-error"
              className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200"
            >
              Amount filters must be whole numbers in KES.
            </p>
          )}

          {membersQuery.isError && (
            <div
              role="alert"
              className="mb-4 flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>
                  {getErrorMessage(
                    membersQuery.error,
                    'Could not load member names',
                  )}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void membersQuery.refetch()}
                className="h-auto rounded-lg px-4 py-2"
              >
                Retry
              </Button>
            </div>
          )}

          <div className="mb-3 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              {hasFilters ? 'Filtered contributions' : 'All contributions'}
            </span>
            {contributionsQuery.isFetching && (
              <span role="status" className="inline-flex items-center gap-1.5">
                <Loader2 className="size-3.5 animate-spin" />
                Updating...
              </span>
            )}
          </div>

          {contributionsQuery.isPending && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/40 p-8 text-sm font-medium text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200"
            >
              <Loader2 className="size-4 animate-spin" />
              Loading contributions...
            </div>
          )}

          {contributionsQuery.isError && (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>
                  {getErrorMessage(
                    contributionsQuery.error,
                    'Could not load contributions',
                  )}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void contributionsQuery.refetch()}
                className="h-auto rounded-lg px-4 py-2"
              >
                Retry
              </Button>
            </div>
          )}

          {contributionsQuery.data && !contributionsQuery.isError && (
            <ContributionsTable
              key={tableFilterKey}
              contributions={contributionsQuery.data}
              membersById={membersById}
              membersPending={membersQuery.isPending}
              canVerifyOrReject={canVerifyOrReject}
              currentUserId={user?.id}
              inFlightDecision={inFlightDecision}
              onDecide={handleDecision}
            />
          )}
        </section>
      )}
    </div>
  )
}
