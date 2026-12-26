import { useMemo, useState } from 'react'
import {
  createPaginatedRowModel,
  createSortedRowModel,
  flexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { ArrowUpDown, Check, Loader2, X } from 'lucide-react'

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
  canDecide: boolean
  currentUserId: string | undefined
  pendingDecision: {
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

const contributionsTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
})

type ContributionsTableFeatures = typeof contributionsTableFeatures

function SortHeader({
  label,
  onToggle,
}: {
  label: string
  onToggle: () => void
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onToggle}
      className="-ml-2 h-auto px-2 py-1 font-semibold"
    >
      {label}
      <ArrowUpDown className="size-3.5" />
    </Button>
  )
}

export function ContributionsTable({
  contributions,
  membersById,
  membersPending,
  canDecide,
  currentUserId,
  pendingDecision,
  onDecide,
}: ContributionsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'createdAt', desc: true },
  ])
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })

  const columns = useMemo<
    ColumnDef<ContributionsTableFeatures, Contribution>[]
  >(() => {
    const baseColumns: ColumnDef<ContributionsTableFeatures, Contribution>[] = [
      {
        id: 'contributor',
        accessorFn: (row) =>
          membersById.get(row.userId)?.name ?? 'Unknown contributor',
        header: ({ column }) => (
          <SortHeader
            label="Contributor"
            onToggle={() =>
              column.toggleSorting(column.getIsSorted() === 'asc')
            }
          />
        ),
        cell: ({ row }) => {
          const member = membersById.get(row.original.userId)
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

    if (!canDecide) return baseColumns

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

          const isDeciding = pendingDecision?.contributionId === contribution.id
          const isBusy = pendingDecision !== null
          const activeAction = isDeciding ? pendingDecision.action : null

          return (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onDecide(contribution, 'VERIFIED')}
                disabled={isBusy}
                aria-label={`Verify contribution from ${
                  membersById.get(contribution.userId)?.name ?? 'contributor'
                }`}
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
                aria-label={`Reject contribution from ${
                  membersById.get(contribution.userId)?.name ?? 'contributor'
                }`}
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
    canDecide,
    currentUserId,
    membersById,
    membersPending,
    onDecide,
    pendingDecision,
  ])

  const table = useTable({
    features: contributionsTableFeatures,
    data: contributions,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  })

  const rows = table.getRowModel().rows

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="min-w-full text-sm">
          <thead className="bg-zinc-50 dark:bg-zinc-950">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    scope="col"
                    className="px-4 py-3 text-left font-semibold text-zinc-700 dark:text-zinc-200"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400"
                >
                  No contributions found for this filter.
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-t border-zinc-200 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-950"
              >
                {row.getAllCells().map((cell) => (
                  <td
                    key={cell.id}
                    className="px-4 py-3 align-middle whitespace-nowrap"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col gap-3 text-sm text-zinc-600 sm:flex-row sm:items-center sm:justify-between dark:text-zinc-400">
        <div>
          Showing {rows.length} of {contributions.length} contributions
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="contributions-page-size"
            className="text-xs font-medium"
          >
            Rows
          </label>
          <select
            id="contributions-page-size"
            value={table.state.pagination.pageSize}
            onChange={(event) => table.setPageSize(Number(event.target.value))}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="h-auto px-3 py-1.5 text-xs"
          >
            Previous
          </Button>
          <span className="text-xs font-medium">
            Page {table.state.pagination.pageIndex + 1} of{' '}
            {Math.max(1, table.getPageCount())}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="h-auto px-3 py-1.5 text-xs"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
