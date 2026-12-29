import { createFileRoute } from '@tanstack/react-router'

import { OnboardingWizard } from '#/components/onboarding/onboarding-wizard'

export const Route = createFileRoute('/dashboard/onboard-chama')({
  head: () => ({
    meta: [
      { title: 'Onboard a Chama | ChamaConnect Dashboard' },
      {
        name: 'description',
        content:
          'Create your chama in three steps and optionally invite members by email and role.',
      },
    ],
  }),
  component: DashboardOnboardPage,
})

function DashboardOnboardPage() {
  return (
    <div className="w-full py-4 sm:py-8">
      <OnboardingWizard />
    </div>
  )
}
