import { createFileRoute } from '@tanstack/react-router'

import { SiteFooter } from '#/components/site/site-footer'
import { SiteHeader } from '#/components/site/site-header'

export const Route = createFileRoute('/contact')({
  head: () => ({
    meta: [
      { title: 'Contact | ChamaConnect' },
      {
        name: 'description',
        content: 'Get in touch with the ChamaConnect team.',
      },
    ],
  }),
  component: ContactPage,
})

function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-linear-to-br from-emerald-50 via-white to-cyan-50 text-emerald-950 dark:from-emerald-950 dark:via-zinc-950 dark:to-cyan-950 dark:text-emerald-100">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight">Contact Us</h1>
        <p className="mt-2 text-emerald-900/70 dark:text-emerald-200/80">
          Contact details will be available here soon.
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
