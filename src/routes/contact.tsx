import { createFileRoute } from '@tanstack/react-router'
import { Mail, MapPin, Phone } from 'lucide-react'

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

const contactDetails = [
  {
    label: 'Email',
    value: 'hello@chamaconnect.io',
    href: 'mailto:hello@chamaconnect.io',
    icon: Mail,
  },
  {
    label: 'Phone',
    value: '+254 700 123 456',
    href: 'tel:+254700123456',
    icon: Phone,
  },
  {
    label: 'Location',
    value: 'Nairobi, Kenya',
    icon: MapPin,
  },
] as const

function ContactPage() {
  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-white to-cyan-50 text-emerald-950 dark:from-emerald-950 dark:via-zinc-950 dark:to-cyan-950 dark:text-emerald-100">
      <SiteHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="w-full px-4 py-10 focus:outline-none sm:px-6 lg:px-8"
      >
        <section className="mx-auto max-w-5xl space-y-8">
          <div className="space-y-3 text-center">
            <p className="text-xs font-semibold tracking-[0.18em] text-emerald-700 uppercase dark:text-emerald-300">
              Contact Us
            </p>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Let us build ChamaConnect with you
            </h1>
            <p className="mx-auto max-w-2xl text-emerald-900/70 dark:text-emerald-200/80">
              Questions, feedback, partnership ideas, or pilot opportunities.
              Reach out and our team will get back to you.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {contactDetails.map((detail) => {
              const Icon = detail.icon
              const content = (
                <>
                  <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                    <Icon className="size-4" />
                    {detail.label}
                  </span>
                  <span className="mt-2 block text-sm font-semibold">
                    {detail.value}
                  </span>
                </>
              )

              return 'href' in detail ? (
                <a
                  key={detail.label}
                  href={detail.href}
                  className="rounded-xl border border-emerald-100 bg-white/90 p-5 transition-colors hover:border-emerald-300 dark:border-emerald-800/40 dark:bg-emerald-950/25 dark:hover:border-emerald-600/60"
                >
                  {content}
                </a>
              ) : (
                <div
                  key={detail.label}
                  className="rounded-xl border border-emerald-100 bg-white/90 p-5 dark:border-emerald-800/40 dark:bg-emerald-950/25"
                >
                  {content}
                </div>
              )
            })}
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-white/95 p-6 text-center shadow-sm dark:border-emerald-800/40 dark:bg-emerald-950/25 md:p-8">
            <p className="text-sm text-emerald-900/75 dark:text-emerald-200/80">
              Contact form submissions are not available in this demo. Reach the
              team directly using the email or phone details above.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
