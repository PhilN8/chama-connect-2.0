import { createFileRoute } from '@tanstack/react-router'

import { DashboardPlaceholder } from '#/components/dashboard/dashboard-placeholder'

export const Route = createFileRoute('/dashboard/onboard-chama')({
  head: () => ({
    meta: [{ title: 'Onboard a Chama | ChamaConnect Dashboard' }],
  }),
  component: DashboardOnboardPage,
})

function DashboardOnboardPage() {
  return (
    <DashboardPlaceholder
      title="Onboard a Chama"
      description="The chama onboarding wizard will be available here soon."
    />
  )
}
