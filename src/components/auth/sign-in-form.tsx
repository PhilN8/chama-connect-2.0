import { useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { AlertCircle, CheckCircle, User } from 'lucide-react'

import { useAuthSubmission } from '#/components/auth/use-auth-submission'
import { FormTextField } from '#/components/forms/form-text-field'
import { authClient } from '#/lib/auth-client'
import {
  firstVisibleError,
  focusFirstInvalidField,
  visibleFieldError,
} from '#/lib/form-helpers'
import { safeNextPath, signInSchema } from '#/lib/validation'
import type { SignInValues } from '#/lib/validation'
import { Button } from '@/components/ui/button'

const DEMO_EMAIL = 'wajahiru.kamau@chamaconnect.io'
const DEMO_PASSWORD = 'Password@123'

const fieldOrder = ['email', 'password'] as const

export function SignInForm({ next }: { next?: string }) {
  const router = useRouter()
  const [demoPending, setDemoPending] = useState(false)

  const { apiError, isSuccess, submit } = useAuthSubmission({
    successMessage: 'Signed in',
    successDescription: 'Welcome back. Redirecting to your dashboard.',
    errorFallback: 'Sign in failed',
    onAuthenticated: () => router.navigate({ href: safeNextPath(next) }),
  })

  const form = useForm({
    defaultValues: { email: '', password: '' } satisfies SignInValues,
    validationLogic: revalidateLogic({
      mode: 'blur',
      modeAfterSubmission: 'change',
    }),
    validators: { onDynamic: signInSchema },
    onSubmitInvalid: ({ formApi }) => {
      focusFirstInvalidField(formApi.getAllErrors().fields)
    },
    onSubmit: async ({ value }) => {
      const values = signInSchema.parse(value)
      await submit(
        authClient.signIn.email({
          email: values.email,
          password: values.password,
        }),
      )
    },
  })

  const handleDemoSignIn = async () => {
    setDemoPending(true)
    try {
      await submit(
        authClient.signIn.email({
          email: DEMO_EMAIL,
          password: DEMO_PASSWORD,
        }),
        { successMessage: 'Signed in as demo user' },
      )
    } finally {
      setDemoPending(false)
    }
  }

  return (
    <form.Subscribe
      selector={(state) => {
        const attempted = state.submissionAttempts > 0
        return {
          isSubmitting: state.isSubmitting,
          attempted,
          errorSummary: firstVisibleError(
            state.fieldMeta,
            fieldOrder,
            attempted,
          ),
        }
      }}
    >
      {({ isSubmitting, attempted, errorSummary }) => (
        <form
          aria-labelledby="sign-in-title"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
          className="flex w-full flex-col gap-4 rounded-2xl border border-emerald-100 bg-white/95 p-8 shadow-xl backdrop-blur-sm dark:border-emerald-800/40 dark:bg-emerald-950/25"
        >
          <div className="space-y-2">
            <h2
              id="sign-in-title"
              className="text-2xl font-bold tracking-tight"
            >
              Welcome Back
            </h2>
            <p className="text-sm text-emerald-900/70 dark:text-emerald-200/70">
              Sign in to continue managing your chama.
            </p>
          </div>

          <div className="rounded-lg border border-sky-200 bg-sky-50/80 p-3 dark:border-sky-900/40 dark:bg-sky-950/25">
            <p className="text-xs font-semibold text-sky-900 dark:text-sky-100">
              Demo Account
            </p>
            <p className="mt-1 text-xs text-sky-800/90 dark:text-sky-200/90">
              Email: {DEMO_EMAIL}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleDemoSignIn()}
              disabled={demoPending || isSubmitting}
              aria-busy={demoPending}
              className="mt-2 border-sky-300 bg-white/80 text-xs font-semibold text-sky-900 hover:bg-white dark:border-sky-700 dark:bg-sky-900/40 dark:text-sky-100 dark:hover:bg-sky-900/60"
            >
              <User className="size-3" />
              {demoPending ? 'Signing in...' : 'Sign in as Demo User'}
            </Button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-200 dark:border-zinc-700" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 dark:bg-zinc-900">
                Or continue with
              </span>
            </div>
          </div>

          {apiError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          {isSuccess && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-300"
            >
              <CheckCircle className="mt-0.5 size-4 shrink-0" />
              <span>Sign in successful. Redirecting...</span>
            </div>
          )}

          <p aria-live="polite" className="sr-only">
            {errorSummary ?? ''}
          </p>

          <div className="space-y-4">
            <form.Field name="email">
              {(field) => (
                <FormTextField
                  id={field.name}
                  label="Email Address"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@example.com"
                  value={field.state.value}
                  onChange={(value) => field.handleChange(value)}
                  onBlur={field.handleBlur}
                  error={visibleFieldError(field.state.meta, attempted)}
                />
              )}
            </form.Field>

            <form.Field name="password">
              {(field) => (
                <FormTextField
                  id={field.name}
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={field.state.value}
                  onChange={(value) => field.handleChange(value)}
                  onBlur={field.handleBlur}
                  error={visibleFieldError(field.state.meta, attempted)}
                />
              )}
            </form.Field>
          </div>

          <Button
            type="submit"
            disabled={isSubmitting || demoPending}
            aria-busy={isSubmitting}
            className="mt-1 h-auto w-full rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isSubmitting ? 'Signing In...' : 'Login'}
          </Button>

          <p className="text-center text-xs text-emerald-900/70 dark:text-emerald-200/70">
            New here?{' '}
            <Link
              to="/sign-up"
              className="font-semibold underline-offset-2 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </form>
      )}
    </form.Subscribe>
  )
}
