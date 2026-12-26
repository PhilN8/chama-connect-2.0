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
import { ArrowUpDown, UserMinus } from 'lucide-react'

import { CHAMA_ROLE_LABELS, MEMBERSHIP_STATUS_LABELS } from '#/lib/chama-types'
import type { Member } from '#/lib/chama-api'
import { formatDate } from '#/lib/format'
import { cn } from '#/lib/utils'
import { Button } from '@/components/ui/button'

interface MembersTableProps {
  members: Member[]
  isAdmin: boolean
  currentUserId: string | undefined
  onDeactivate: (member: Member) => void
}

const statusClass: Record<Member['status'], string> = {
  ACTIVE:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  PENDING:
    'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  DEACTIVATED: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
}

const membersTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
})

type MembersTableFeatures = typeof membersTableFeatures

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

export function MembersTable({
  members,
  isAdmin,
  currentUserId,
  onDeactivate,
}: MembersTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })

  const columns = useMemo<ColumnDef<MembersTableFeatures, Member>[]>(() => {
    const baseColumns: ColumnDef<MembersTableFeatures, Member>[] = [
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <SortHeader
            label="Name"
            onToggle={() =>
              column.toggleSorting(column.getIsSorted() === 'asc')
            }
          />
        ),
        cell: ({ row }) => (
          <span className="font-semibold">{row.original.name}</span>
        ),
      },
      {
        accessorKey: 'email',
        header: 'Email',
        cell: ({ row }) => (
          <span className="break-all text-zinc-600 dark:text-zinc-300">
            {row.original.email}
          </span>
        ),
      },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: ({ row }) => CHAMA_ROLE_LABELS[row.original.role],
      },
      {
        accessorKey: 'joinedAt',
        header: ({ column }) => (
          <SortHeader
            label="Joined"
            onToggle={() =>
              column.toggleSorting(column.getIsSorted() === 'asc')
            }
          />
        ),
        cell: ({ row }) => (
          <time dateTime={row.original.joinedAt.toISOString()}>
            {formatDate(row.original.joinedAt)}
          </time>
        ),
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
            {MEMBERSHIP_STATUS_LABELS[row.original.status]}
          </span>
        ),
      },
    ]

    if (!isAdmin) return baseColumns

    return [
      ...baseColumns,
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const member = row.original
          if (member.status !== 'ACTIVE' || member.userId === currentUserId) {
            return (
              <span aria-hidden="true" className="text-zinc-400">
                &mdash;
              </span>
            )
          }
          return (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onDeactivate(member)}
              className="h-auto border-red-200 px-3 py-1.5 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-900/40 dark:text-red-300 dark:hover:bg-red-950/20"
            >
              <UserMinus className="size-3.5" />
              Deactivate
            </Button>
          )
        },
      },
    ]
  }, [currentUserId, isAdmin, onDeactivate])

  const table = useTable({
    features: membersTableFeatures,
    data: members,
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
                  No members found.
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
          Showing {rows.length} of {members.length} members
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="members-page-size" className="text-xs font-medium">
            Rows
          </label>
          <select
            id="members-page-size"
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
