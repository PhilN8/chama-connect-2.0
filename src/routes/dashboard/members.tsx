import { createFileRoute } from '@tanstack/react-router'

import { DashboardPlaceholder } from '#/components/dashboard/dashboard-placeholder'

export const Route = createFileRoute('/dashboard/members')({
  head: () => ({
    meta: [{ title: 'Members | ChamaConnect Dashboard' }],
  }),
  component: MembersPage,
})

function MembersPage() {
  return (
    <DashboardPlaceholder
      title="Members"
      description="Member management will be available here soon."
    />
  )
}
