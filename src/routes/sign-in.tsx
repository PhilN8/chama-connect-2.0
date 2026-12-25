import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

import { SignInForm } from '#/components/auth/sign-in-form'

type SignInSearch = { next?: string }

export const Route = createFileRoute('/sign-in')({
  validateSearch: (search: Record<string, unknown>): SignInSearch => ({
    next: typeof search.next === 'string' ? search.next : undefined,
  }),
  beforeLoad: ({ context }) => {
    if (context.session) throw redirect({ to: '/dashboard' })
  },
  head: () => ({
    meta: [
      { title: 'Sign in | ChamaConnect' },
      {
        name: 'description',
        content: 'Sign in to manage your chama with ChamaConnect.',
      },
    ],
  }),
  component: SignInPage,
})

function SignInPage() {
  const { next } = Route.useSearch()

  return (
    <main className="flex min-h-screen items-center justify-center bg-linear-to-br from-emerald-50 via-white to-cyan-50 p-4 text-emerald-950 dark:from-emerald-950 dark:via-zinc-950 dark:to-cyan-950 dark:text-emerald-100">
      <div className="w-full max-w-md space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 hover:underline dark:text-emerald-200"
        >
          <ArrowLeft className="size-4" />
          Back to Home
        </Link>
        <SignInForm next={next} />
      </div>
    </main>
  )
}
