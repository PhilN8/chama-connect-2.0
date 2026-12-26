import { createFileRoute, redirect } from '@tanstack/react-router'

import { OnboardingWizard } from '#/components/onboarding/onboarding-wizard'
import { SiteFooter } from '#/components/site/site-footer'
import { SiteHeader } from '#/components/site/site-header'

export const Route = createFileRoute('/onboard-chama')({
  beforeLoad: ({ context, location }) => {
    if (!context.session) {
      throw redirect({
        to: '/sign-in',
        search: { next: location.href },
      })
    }
  },
  head: () => ({
    meta: [
      { title: 'Onboard a Chama | ChamaConnect' },
      {
        name: 'description',
        content:
          'Create your chama in three steps and optionally invite members by email and role.',
      },
    ],
  }),
  component: OnboardChamaPage,
})

function OnboardChamaPage() {
  return (
    <div className="flex min-h-screen flex-col bg-linear-to-br from-emerald-50 via-white to-cyan-50 text-emerald-950 dark:from-emerald-950 dark:via-zinc-950 dark:to-cyan-950 dark:text-emerald-100">
      <SiteHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 py-8 focus:outline-none sm:py-12"
      >
        <OnboardingWizard />
      </main>
      <SiteFooter />
    </div>
  )
}
