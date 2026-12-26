import { Link, createFileRoute } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  BarChart3,
  CheckCircle,
  Loader2,
  PiggyBank,
  TrendingUp,
  UserCircle,
  Users,
} from 'lucide-react'

import { useActiveChama } from '#/components/dashboard/active-chama-provider'
import { PendingInvitationsCard } from '#/components/dashboard/pending-invitations-card'
import type { Chama, Membership } from '#/lib/chama-api'
import { useChamaStatsQuery } from '#/lib/chama-queries'
import { CHAMA_ROLE_LABELS, CHAMA_TYPE_LABELS } from '#/lib/chama-types'
import { getErrorMessage } from '#/lib/errors'
import { formatKesAmount } from '#/lib/format'
import { displayNameFor, useSession } from '#/lib/session'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/dashboard/')({
  head: () => ({
    meta: [
      { title: 'Dashboard | ChamaConnect' },
      { name: 'description', content: 'Manage your chama' },
    ],
  }),
  component: DashboardPage,
})

const quickActionClass =
  'flex w-full items-center justify-between rounded-lg bg-zinc-100 p-3 font-semibold text-zinc-900 transition-colors hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-50 dark:hover:bg-zinc-700'

function DashboardPage() {
  const { data: user } = useSession()
  const displayName = displayNameFor(user)
  const { activeMembership, activeChama, isLoading, isError, error, refetch } =
    useActiveChama()

  return (
    <div className="w-full px-2 py-8 sm:px-4 sm:py-12">
      <motion.section
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 rounded-xl border border-emerald-200 bg-linear-to-r from-emerald-50 to-teal-50 p-6 sm:p-8 dark:border-emerald-900/30 dark:from-emerald-950/20 dark:to-teal-950/20"
      >
        <div className="mb-3 flex items-center gap-3">
          <CheckCircle className="size-8 text-emerald-600 dark:text-emerald-400" />
          <p className="text-sm font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
            Dashboard Overview
          </p>
        </div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Welcome back, {displayName}!
        </h1>
        <p className="mt-2 text-base text-emerald-700 sm:text-lg dark:text-emerald-300">
          {activeChama
            ? `Quick snapshot of ${activeChama.name}'s membership, role, and verified savings.`
            : 'Your ChamaConnect workspace is ready. Onboard a chama or accept an invitation to get started.'}
        </p>
      </motion.section>

      <PendingInvitationsCard />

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
          <Users className="mx-auto size-10 text-emerald-600 dark:text-emerald-400" />
          <h2 className="mt-3 text-2xl font-bold tracking-tight">
            No chama yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-emerald-900/75 dark:text-emerald-200/75">
            Onboard your first chama to start tracking members, contributions,
            and savings, or accept a pending invitation above.
          </p>
          <Button
            render={<Link to="/dashboard/onboard-chama" />}
            className="mt-5 h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-6 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90"
          >
            Onboard a chama
          </Button>
        </section>
      )}

      {!isLoading && !isError && activeChama && activeMembership && (
        <ActiveChamaOverview
          activeChama={activeChama}
          activeMembership={activeMembership}
        />
      )}
    </div>
  )
}

function ActiveChamaOverview({
  activeChama,
  activeMembership,
}: {
  activeChama: Chama
  activeMembership: Membership
}) {
  const statsQuery = useChamaStatsQuery(activeChama.id)
  const stats = statsQuery.data

  const growthRateLabel =
    stats === undefined
      ? '—'
      : stats.growthRate === null
        ? 'Unavailable'
        : `${stats.growthRate > 0 ? '+' : ''}${stats.growthRate}%`

  return (
    <>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
            <Users className="size-4" />
            <span className="text-sm font-medium">Active Members</span>
          </div>
          <p className="text-3xl font-bold">
            {stats ? stats.activeMemberCount : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
            <PiggyBank className="size-4" />
            <span className="text-sm font-medium">
              Total Verified Contributions
            </span>
          </div>
          <p className="text-2xl font-bold break-words sm:text-3xl">
            {stats ? formatKesAmount(stats.totalVerifiedContributions) : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
            <TrendingUp className="size-4" />
            <span className="text-sm font-medium">Growth Rate</span>
          </div>
          <p className="text-2xl font-bold sm:text-3xl">{growthRateLabel}</p>
          {stats?.growthRate === null && (
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Not reported by the backend yet.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
            <UserCircle className="size-4" />
            <span className="text-sm font-medium">Your Role</span>
          </div>
          <p className="text-2xl font-bold text-emerald-700 sm:text-3xl dark:text-emerald-300">
            {CHAMA_ROLE_LABELS[activeMembership.role]}
          </p>
        </div>
      </div>

      {statsQuery.isPending && (
        <p
          role="status"
          className="mb-6 flex items-center gap-2 text-sm font-medium text-emerald-800 dark:text-emerald-200"
        >
          <Loader2 className="size-4 animate-spin" />
          Loading chama stats...
        </p>
      )}

      {statsQuery.isError && (
        <div
          role="alert"
          className="mb-6 flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>
              {getErrorMessage(statsQuery.error, 'Could not load chama stats')}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void statsQuery.refetch()}
            className="h-auto rounded-lg px-4 py-2"
          >
            Retry
          </Button>
        </div>
      )}

      <div className="mb-8 grid gap-6 lg:grid-cols-3">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          aria-labelledby="your-chama-heading"
          className="space-y-5 rounded-xl border border-zinc-200 bg-white p-6 shadow-lg dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-2"
        >
          <h2 id="your-chama-heading" className="text-2xl font-bold">
            Your Chama
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800/50">
              <p className="text-xs font-medium text-zinc-500 uppercase dark:text-zinc-400">
                Group Name
              </p>
              <p className="mt-1 text-lg font-bold">{activeChama.name}</p>
            </div>
            <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800/50">
              <p className="text-xs font-medium text-zinc-500 uppercase dark:text-zinc-400">
                Type
              </p>
              <p className="mt-1 text-lg font-bold">
                {CHAMA_TYPE_LABELS[activeChama.type]}
              </p>
            </div>
            <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800/50">
              <p className="text-xs font-medium text-zinc-500 uppercase dark:text-zinc-400">
                Minimum Contribution
              </p>
              <p className="mt-1 text-lg font-bold">
                {formatKesAmount(activeChama.minContributionAmount)}
              </p>
            </div>
            <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800/50">
              <p className="text-xs font-medium text-zinc-500 uppercase dark:text-zinc-400">
                Role
              </p>
              <p className="mt-1 text-lg font-bold">
                {CHAMA_ROLE_LABELS[activeMembership.role]}
              </p>
            </div>
            <div className="rounded-lg bg-zinc-50 p-4 sm:col-span-2 dark:bg-zinc-800/50">
              <p className="text-xs font-medium text-zinc-500 uppercase dark:text-zinc-400">
                Description
              </p>
              <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-200">
                {activeChama.description}
              </p>
            </div>
          </div>
        </motion.section>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-4"
        >
          <section
            aria-labelledby="quick-actions-heading"
            className="space-y-3 rounded-xl border border-zinc-200 bg-white p-6 shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
          >
            <h2 id="quick-actions-heading" className="text-lg font-bold">
              Quick Actions
            </h2>

            <Link to="/dashboard/members" className={quickActionClass}>
              <span>Manage Members</span>
              <Users className="size-4" />
            </Link>

            <Link to="/dashboard/contributions" className={quickActionClass}>
              <span>View Contributions</span>
              <PiggyBank className="size-4" />
            </Link>

            <Link to="/dashboard/onboard-chama" className={quickActionClass}>
              <span>Onboard Another Chama</span>
              <TrendingUp className="size-4" />
            </Link>
          </section>

          {stats && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <div className="flex items-center gap-2">
                <BarChart3 className="size-4 text-emerald-700 dark:text-emerald-300" />
                <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                  Snapshot
                </p>
              </div>
              <p className="mt-2 text-sm text-emerald-900/80 dark:text-emerald-200/85">
                {activeChama.name} has {stats.activeMemberCount} active member
                {stats.activeMemberCount === 1 ? '' : 's'} and{' '}
                {formatKesAmount(stats.totalVerifiedContributions)} in verified
                contributions.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </>
  )
}
