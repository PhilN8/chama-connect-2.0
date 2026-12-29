import {
  createPaginatedRowModel,
  createSortedRowModel,
  flexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
} from '@tanstack/react-table'
import type { ReactTable, RowData } from '@tanstack/react-table'
import { ArrowUpDown } from 'lucide-react'

import { Button } from '@/components/ui/button'

export const sortableTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
})

export type SortableTableFeatures = typeof sortableTableFeatures

export function SortHeader({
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
      aria-description="Sortable"
      className="-ml-2 h-auto px-2 py-1 font-semibold"
    >
      {label}
      <ArrowUpDown className="size-3.5" />
    </Button>
  )
}

interface DataTableProps<TData extends RowData> {
  table: ReactTable<SortableTableFeatures, TData>
  columnCount: number
  caption: string
  captionId: string
  emptyMessage: string
  itemLabel: string
  totalCount: number
  pageSizeSelectId: string
  pageSizeSelectName: string
}

export function DataTable<TData extends RowData>({
  table,
  columnCount,
  caption,
  captionId,
  emptyMessage,
  itemLabel,
  totalCount,
  pageSizeSelectId,
  pageSizeSelectName,
}: DataTableProps<TData>) {
  const rows = table.getRowModel().rows

  return (
    <div>
      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800"
      >
        <table className="min-w-full text-sm">
          <caption id={captionId} className="sr-only">
            {caption}
          </caption>
          <thead className="bg-zinc-50 dark:bg-zinc-950">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : undefined
                      }
                      className="px-4 py-3 text-left font-semibold text-zinc-700 dark:text-zinc-200"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={columnCount}
                  className="px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400"
                >
                  {emptyMessage}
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
          Showing {rows.length} of {totalCount} {itemLabel}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={pageSizeSelectId} className="text-xs font-medium">
            Rows
          </label>
          <select
            id={pageSizeSelectId}
            name={pageSizeSelectName}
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
