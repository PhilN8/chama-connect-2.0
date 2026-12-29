import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { AlertCircle, Loader2, Search, Users } from 'lucide-react'

import { useActiveChama } from '#/components/dashboard/active-chama-provider'
import { selectFieldClass } from '#/components/forms/select-field-class'
import { DeactivateMemberDialog } from '#/components/members/deactivate-member-dialog'
import { InviteMemberDialog } from '#/components/members/invite-member-dialog'
import { MembersTable } from '#/components/members/members-table'
import { toMembersSearchParams } from '#/lib/chama-api'
import type { Member } from '#/lib/chama-api'
import { useChamaMembersQuery } from '#/lib/chama-queries'
import {
  CHAMA_ROLE_CAPABILITIES,
  CHAMA_ROLES,
  CHAMA_ROLE_LABELS,
} from '#/lib/chama-types'
import type { ChamaRole } from '#/lib/chama-types'
import { getErrorMessage } from '#/lib/errors'
import { useSession } from '#/lib/session'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const Route = createFileRoute('/dashboard/members')({
  head: () => ({
    meta: [
      { title: 'Members | ChamaConnect Dashboard' },
      {
        name: 'description',
        content: 'Manage the members of your active chama.',
      },
    ],
  }),
  component: MembersPage,
})

const ROLE_FILTER_LABELS: Record<ChamaRole, string> = {
  ADMIN: 'Admins',
  TREASURER: 'Treasurers',
  SECRETARY: 'Secretaries',
  MEMBER: 'Members',
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timeout)
  }, [value, delayMs])

  return debounced
}

function MembersPage() {
  const { activeChama, activeMembership, isLoading, isError, error, refetch } =
    useActiveChama()
  const { data: user } = useSession()
  const [searchInput, setSearchInput] = useState('')
  const [roleFilter, setRoleFilter] = useState<ChamaRole | ''>('')
  const [memberToDeactivate, setMemberToDeactivate] = useState<Member | null>(
    null,
  )
  const search = useDebouncedValue(searchInput.trim(), 300)

  const params = useMemo(
    () => ({ search: search || undefined, role: roleFilter || undefined }),
    [search, roleFilter],
  )
  const membersQuery = useChamaMembersQuery(activeChama?.id ?? null, params)
  const role = activeMembership?.role
  const canManageMembers = role
    ? CHAMA_ROLE_CAPABILITIES[role].inviteMembers
    : false
  const tableFilterKey = toMembersSearchParams({
    search: search || undefined,
    role: roleFilter || undefined,
  }).toString()

  const handleDeactivate = useCallback((member: Member) => {
    setMemberToDeactivate(member)
  }, [])

  return (
    <div className="w-full px-2 py-8 sm:px-4 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Members
          </h1>
          <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400">
            {activeChama
              ? `Manage members of ${activeChama.name}.`
              : 'See and manage the members of your active chama.'}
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
          <Users className="mx-auto size-10 text-emerald-600 dark:text-emerald-400" />
          <h2 className="mt-3 text-2xl font-bold tracking-tight">
            No chama yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-emerald-900/75 dark:text-emerald-200/75">
            Onboard your first chama to start managing members.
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
              <fieldset className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
                <legend className="sr-only">Filter members</legend>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="members-search">Search</Label>
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-emerald-700/60 dark:text-emerald-300/60"
                    />
                    <Input
                      id="members-search"
                      name="memberSearch"
                      type="search"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={searchInput}
                      onChange={(event) => setSearchInput(event.target.value)}
                      placeholder="Search by name or email"
                      className="h-auto rounded-lg border-emerald-200 bg-emerald-50/60 py-2 pr-4 pl-9 dark:border-emerald-800/50 dark:bg-emerald-900/20"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="members-role-filter">Role</Label>
                  <select
                    id="members-role-filter"
                    name="memberRole"
                    value={roleFilter}
                    onChange={(event) =>
                      setRoleFilter(event.target.value as ChamaRole | '')
                    }
                    className={selectFieldClass}
                  >
                    <option value="">All Roles</option>
                    {CHAMA_ROLES.map((option) => (
                      <option key={option} value={option}>
                        {ROLE_FILTER_LABELS[option]}
                      </option>
                    ))}
                  </select>
                </div>
              </fieldset>
            </search>

            {canManageMembers && (
              <InviteMemberDialog
                chamaId={activeChama.id}
                chamaName={activeChama.name}
              />
            )}
          </div>

          <div className="mb-3 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              {roleFilter
                ? `${CHAMA_ROLE_LABELS[roleFilter]} members`
                : 'All members'}
            </span>
            {membersQuery.isFetching && (
              <span role="status" className="inline-flex items-center gap-1.5">
                <Loader2 className="size-3.5 animate-spin" />
                Updating...
              </span>
            )}
          </div>

          {membersQuery.isPending && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/40 p-8 text-sm font-medium text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200"
            >
              <Loader2 className="size-4 animate-spin" />
              Loading members...
            </div>
          )}

          {membersQuery.isError && (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>
                  {getErrorMessage(
                    membersQuery.error,
                    'Could not load members',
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

          {membersQuery.data && !membersQuery.isError && (
            <MembersTable
              key={`${activeChama.id}:${tableFilterKey}`}
              members={membersQuery.data}
              role={role}
              currentUserId={user?.id}
              onDeactivate={handleDeactivate}
            />
          )}
        </section>
      )}

      {activeChama && memberToDeactivate && (
        <DeactivateMemberDialog
          chamaId={activeChama.id}
          member={memberToDeactivate}
          onClose={() => setMemberToDeactivate(null)}
        />
      )}
    </div>
  )
}
