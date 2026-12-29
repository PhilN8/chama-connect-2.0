import { useMemo, useState } from 'react'
import { useTable } from '@tanstack/react-table'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { Check, Loader2, X } from 'lucide-react'

import {
  DataTable,
  SortHeader,
  sortableTableFeatures,
} from '#/components/tables/data-table'
import type { SortableTableFeatures } from '#/components/tables/data-table'
import type {
  Contribution,
  ContributionDecision,
  Member,
} from '#/lib/chama-api'
import {
  CONTRIBUTION_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '#/lib/chama-types'
import { formatDate, formatKesAmount } from '#/lib/format'
import { cn } from '#/lib/utils'
import { Button } from '@/components/ui/button'

interface ContributionsTableProps {
  contributions: Contribution[]
  membersById: ReadonlyMap<string, Member>
  membersPending: boolean
  canVerifyOrReject: boolean
  currentUserId: string | undefined
  inFlightDecision: {
    contributionId: string
    action: ContributionDecision
  } | null
  onDecide: (contribution: Contribution, action: ContributionDecision) => void
}

const statusClass: Record<Contribution['status'], string> = {
  VERIFIED:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  SELF_VERIFIED:
    'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200',
  PENDING:
    'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  REJECTED: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
}

export function ContributionsTable({
  contributions,
  membersById,
  membersPending,
  canVerifyOrReject,
  currentUserId,
  inFlightDecision,
  onDecide,
}: ContributionsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'createdAt', desc: true },
  ])
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })

  const columns = useMemo<
    ColumnDef<SortableTableFeatures, Contribution>[]
  >(() => {
    const contributorFor = (userId: string) => membersById.get(userId)
    const baseColumns: ColumnDef<SortableTableFeatures, Contribution>[] = [
      {
        id: 'contributor',
        accessorFn: (row) =>
          contributorFor(row.userId)?.name ?? 'Unknown contributor',
        header: ({ column }) => (
          <SortHeader
            label="Contributor"
            onToggle={() =>
              column.toggleSorting(column.getIsSorted() === 'asc')
            }
          />
        ),
        cell: ({ row }) => {
          const member = contributorFor(row.original.userId)
          if (!member) {
            return (
              <span className="text-zinc-500 dark:text-zinc-400">
                {membersPending
                  ? 'Loading contributor...'
                  : 'Unknown contributor'}
              </span>
            )
          }
          return (
            <div>
              <p className="font-semibold">{member.name}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {member.email}
              </p>
            </div>
          )
        },
      },
      {
        accessorKey: 'amount',
        header: ({ column }) => (
          <SortHeader
            label="Amount"
            onToggle={() =>
              column.toggleSorting(column.getIsSorted() === 'asc')
            }
          />
        ),
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">
            {formatKesAmount(row.original.amount)}
          </span>
        ),
      },
      {
        accessorKey: 'paymentMethod',
        header: 'Method',
        cell: ({ row }) => PAYMENT_METHOD_LABELS[row.original.paymentMethod],
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <span
            className={cn(
              'inline-block rounded-full px-2.5 py-1 text-xs font-semibold',
              statusClass[row.original.status],
            )}
          >
            {CONTRIBUTION_STATUS_LABELS[row.original.status]}
          </span>
        ),
      },
      {
        id: 'createdAt',
        accessorFn: (row) => row.createdAt.getTime(),
        header: ({ column }) => (
          <SortHeader
            label="Date"
            onToggle={() =>
              column.toggleSorting(column.getIsSorted() === 'asc')
            }
          />
        ),
        cell: ({ row }) => (
          <time dateTime={row.original.createdAt.toISOString()}>
            {formatDate(row.original.createdAt)}
          </time>
        ),
      },
    ]

    if (!canVerifyOrReject) return baseColumns

    return [
      ...baseColumns,
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const contribution = row.original
          const isPending =
            contribution.status === 'PENDING' &&
            contribution.userId !== currentUserId
          if (!isPending) {
            return (
              <span aria-hidden="true" className="text-zinc-400">
                &mdash;
              </span>
            )
          }

          const isDeciding =
            inFlightDecision?.contributionId === contribution.id
          const isBusy = inFlightDecision !== null
          const activeAction = isDeciding ? inFlightDecision.action : null
          const contributor =
            contributorFor(contribution.userId)?.name ?? 'contributor'

          return (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onDecide(contribution, 'VERIFIED')}
                disabled={isBusy}
                aria-label={`Verify contribution from ${contributor}`}
                className="h-auto border-emerald-200 px-3 py-1.5 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-900/40 dark:text-emerald-300 dark:hover:bg-emerald-950/20"
              >
                {activeAction === 'VERIFIED' ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                Verify
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onDecide(contribution, 'REJECTED')}
                disabled={isBusy}
                aria-label={`Reject contribution from ${contributor}`}
                className="h-auto border-red-200 px-3 py-1.5 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-900/40 dark:text-red-300 dark:hover:bg-red-950/20"
              >
                {activeAction === 'REJECTED' ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <X className="size-3.5" />
                )}
                Reject
              </Button>
            </div>
          )
        },
      },
    ]
  }, [
    canVerifyOrReject,
    currentUserId,
    inFlightDecision,
    membersById,
    membersPending,
    onDecide,
  ])

  const table = useTable({
    features: sortableTableFeatures,
    data: contributions,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  })

  return (
    <DataTable
      table={table}
      columnCount={columns.length}
      caption="Chama contributions"
      captionId="contributions-table-caption"
      emptyMessage="No contributions found for this filter."
      itemLabel="contributions"
      totalCount={contributions.length}
      pageSizeSelectId="contributions-page-size"
      pageSizeSelectName="contributionsPageSize"
    />
  )
}
