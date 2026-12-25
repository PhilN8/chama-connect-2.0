import { createFileRoute } from '@tanstack/react-router'
import { CheckCircle } from 'lucide-react'

import { useSession } from '#/lib/session'

export const Route = createFileRoute('/dashboard/')({
  head: () => ({
    meta: [
      { title: 'Dashboard | ChamaConnect' },
      { name: 'description', content: 'Manage your chama' },
    ],
  }),
  component: DashboardPage,
})

function DashboardPage() {
  const { data: user } = useSession()
  const displayName = user?.name || user?.email || 'there'

  return (
    <div className="w-full px-2 py-8 sm:px-4 sm:py-12">
      <section className="rounded-xl border border-emerald-200 bg-linear-to-r from-emerald-50 to-teal-50 p-6 sm:p-8 dark:border-emerald-900/30 dark:from-emerald-950/20 dark:to-teal-950/20">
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
          Your ChamaConnect workspace is ready. Use the navigation to manage
          your chama.
        </p>
      </section>
    </div>
  )
}
