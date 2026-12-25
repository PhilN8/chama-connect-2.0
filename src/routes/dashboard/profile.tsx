import { createFileRoute } from '@tanstack/react-router'

import { DashboardPlaceholder } from '#/components/dashboard/dashboard-placeholder'

export const Route = createFileRoute('/dashboard/profile')({
  head: () => ({
    meta: [{ title: 'Profile | ChamaConnect Dashboard' }],
  }),
  component: ProfilePage,
})

function ProfilePage() {
  return (
    <DashboardPlaceholder
      title="Profile"
      description="Profile settings will be available here soon."
    />
  )
}
