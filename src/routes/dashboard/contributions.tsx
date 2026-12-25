import { createFileRoute } from '@tanstack/react-router'

import { DashboardPlaceholder } from '#/components/dashboard/dashboard-placeholder'

export const Route = createFileRoute('/dashboard/contributions')({
  head: () => ({
    meta: [{ title: 'Contributions | ChamaConnect Dashboard' }],
  }),
  component: ContributionsPage,
})

function ContributionsPage() {
  return (
    <DashboardPlaceholder
      title="Contributions"
      description="Contribution tracking will be available here soon."
    />
  )
}
