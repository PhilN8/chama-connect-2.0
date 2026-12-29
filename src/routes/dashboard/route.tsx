import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

import { DashboardShell } from '#/components/dashboard/dashboard-shell'

export const Route = createFileRoute('/dashboard')({
  beforeLoad: ({ context, location }) => {
    if (!context.session) {
      throw redirect({
        to: '/sign-in',
        search: { next: location.href },
      })
    }
  },
  component: DashboardLayout,
})

function DashboardLayout() {
  return (
    <DashboardShell>
      <Outlet />
    </DashboardShell>
  )
}
