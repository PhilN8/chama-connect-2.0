import { useMemo, useState } from 'react'
import { useTable } from '@tanstack/react-table'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { UserMinus } from 'lucide-react'

import {
  CHAMA_ROLE_CAPABILITIES,
  CHAMA_ROLE_LABELS,
  MEMBERSHIP_STATUS_LABELS,
} from '#/lib/chama-types'
import type { ChamaRole } from '#/lib/chama-types'
import type { Member } from '#/lib/chama-api'
import { formatDate } from '#/lib/format'
import { cn } from '#/lib/utils'
import {
  DataTable,
  SortHeader,
  sortableTableFeatures,
} from '#/components/tables/data-table'
import type { SortableTableFeatures } from '#/components/tables/data-table'
import { Button } from '@/components/ui/button'

interface MembersTableProps {
  members: Member[]
  role: ChamaRole | undefined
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

export function MembersTable({
  members,
  role,
  currentUserId,
  onDeactivate,
}: MembersTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })
  const canManageMembers = role
    ? CHAMA_ROLE_CAPABILITIES[role].deactivateMembers
    : false

  const columns = useMemo<ColumnDef<SortableTableFeatures, Member>[]>(() => {
    const baseColumns: ColumnDef<SortableTableFeatures, Member>[] = [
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

    if (!canManageMembers) return baseColumns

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
  }, [canManageMembers, currentUserId, onDeactivate])

  const table = useTable({
    features: sortableTableFeatures,
    data: members,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  })

  return (
    <DataTable
      table={table}
      columnCount={columns.length}
      caption="Chama members"
      captionId="members-table-caption"
      emptyMessage="No members found."
      itemLabel="members"
      totalCount={members.length}
      pageSizeSelectId="members-page-size"
      pageSizeSelectName="membersPageSize"
    />
  )
}
