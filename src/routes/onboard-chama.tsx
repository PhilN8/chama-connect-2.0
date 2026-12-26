import { createFileRoute, redirect } from '@tanstack/react-router'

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
    meta: [{ title: 'Onboard a Chama | ChamaConnect' }],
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
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 focus:outline-none sm:px-6 lg:px-8"
      >
        <h1 className="text-3xl font-bold tracking-tight">Onboard a Chama</h1>
        <p className="mt-2 text-emerald-900/70 dark:text-emerald-200/80">
          The chama onboarding wizard will be available here soon.
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
