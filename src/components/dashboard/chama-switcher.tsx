import { ChevronDown, Loader2 } from 'lucide-react'

import { useActiveChama } from '#/components/dashboard/active-chama-provider'
import { CHAMA_ROLE_LABELS } from '#/lib/chama-types'
import { cn } from '#/lib/utils'

export function ChamaSwitcher({ className }: { className?: string }) {
  const { memberships, activeChamaId, isLoading, setActiveChamaId } =
    useActiveChama()

  if (isLoading) {
    return (
      <div
        role="status"
        className={cn(
          'flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-1.5 text-sm text-emerald-700 dark:border-emerald-800 dark:text-emerald-300',
          className,
        )}
      >
        <Loader2 className="size-4 animate-spin" />
        <span className="sr-only">Loading chamas</span>
      </div>
    )
  }

  if (memberships.length === 0) {
    return (
      <div
        className={cn(
          'flex items-center gap-2 rounded-lg border border-dashed border-zinc-300 px-3 py-1.5 text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400',
          className,
        )}
      >
        No chamas yet
      </div>
    )
  }

  return (
    <div className={cn('relative min-w-0', className)}>
      <label htmlFor="active-chama-switcher" className="sr-only">
        Active chama
      </label>
      <select
        id="active-chama-switcher"
        value={activeChamaId ?? ''}
        onChange={(event) => setActiveChamaId(event.target.value)}
        className="w-full max-w-64 cursor-pointer appearance-none truncate rounded-lg border border-emerald-200 bg-emerald-50 py-1.5 pr-8 pl-3 text-sm font-medium text-emerald-800 transition-colors hover:border-emerald-300 focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus-visible:outline-none dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200 dark:hover:border-emerald-700"
      >
        {memberships.map((membership) => (
          <option key={membership.chamaId} value={membership.chamaId}>
            {membership.chama.name} — {CHAMA_ROLE_LABELS[membership.role]}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
    </div>
  )
}
