import { useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle, User } from 'lucide-react'
import { toast } from 'sonner'

import { authClient } from '#/lib/auth-client'
import { fieldErrorMessage, getErrorMessage } from '#/lib/errors'
import { sessionQueryKey } from '#/lib/session'
import { safeNextPath, signInSchema } from '#/lib/validation'
import type { SignInValues } from '#/lib/validation'
import { cn } from '#/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormFieldError } from '#/components/forms/form-field-error'

const DEMO_EMAIL = 'wajahiru.kamau@chamaconnect.io'
const DEMO_PASSWORD = 'Password@123'

export function SignInForm({ next }: { next?: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [apiError, setApiError] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)
  const [demoPending, setDemoPending] = useState(false)

  const form = useForm({
    defaultValues: { email: '', password: '' } satisfies SignInValues,
    validationLogic: revalidateLogic({
      mode: 'blur',
      modeAfterSubmission: 'change',
    }),
    validators: { onDynamic: signInSchema },
    onSubmit: async ({ value }) => {
      setApiError('')
      setIsSuccess(false)

      try {
        const values = signInSchema.parse(value)
        const { error } = await authClient.signIn.email({
          email: values.email,
          password: values.password,
        })

        if (error) {
          const message = getErrorMessage(error, 'Sign in failed')
          setApiError(message)
          toast.error(message)
          return
        }

        setIsSuccess(true)
        toast.success('Signed in', {
          description: 'Welcome back. Redirecting to your dashboard.',
        })
        await queryClient.invalidateQueries({ queryKey: sessionQueryKey })
        await router.navigate({ href: safeNextPath(next) })
      } catch (error) {
        if (error instanceof Error && error.name === 'ApiError') {
          setApiError(error.message)
          toast.error(error.message)
          return
        }
        setApiError('Network error. Please try again.')
        toast.error('Network error', {
          description: 'Please check your connection and try again.',
        })
      }
    },
  })

  const handleDemoSignIn = async () => {
    setApiError('')
    setIsSuccess(false)
    setDemoPending(true)

    try {
      const { error } = await authClient.signIn.email({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
      })

      if (error) {
        const message = getErrorMessage(error, 'Demo sign in failed')
        setApiError(message)
        toast.error(message)
        return
      }

      setIsSuccess(true)
      toast.success('Signed in as demo user', {
        description: 'Welcome back. Redirecting to your dashboard.',
      })
      await queryClient.invalidateQueries({ queryKey: sessionQueryKey })
      await router.navigate({ href: safeNextPath(next) })
    } catch {
      setApiError('Network error. Please try again.')
      toast.error('Network error', {
        description: 'Please check your connection and try again.',
      })
    } finally {
      setDemoPending(false)
    }
  }

  return (
    <form.Subscribe
      selector={(state) => ({
        isSubmitting: state.isSubmitting,
        attempted: state.submissionAttempts > 0,
      })}
    >
      {({ isSubmitting, attempted }) => (
        <form
          aria-labelledby="sign-in-title"
          method="POST"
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

          <div className="space-y-4">
            <form.Field name="email">
              {(field) => {
                const error =
                  field.state.meta.isBlurred ||
                  field.state.meta.isTouched ||
                  attempted
                    ? fieldErrorMessage(field.state.meta.errors)
                    : undefined
                return (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={field.name}>
                      Email Address{' '}
                      <span aria-hidden="true" className="text-red-500">
                        *
                      </span>
                    </Label>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="you@example.com"
                      required
                      value={field.state.value}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      onBlur={field.handleBlur}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={
                        error ? `${field.name}-error` : undefined
                      }
                      className={cn(
                        'h-auto rounded-lg border-emerald-200 bg-emerald-50/60 px-4 py-2 dark:border-emerald-800/50 dark:bg-emerald-900/20',
                        error && 'border-red-500',
                      )}
                    />
                    <FormFieldError
                      id={`${field.name}-error`}
                      message={error}
                    />
                  </div>
                )
              }}
            </form.Field>

            <form.Field name="password">
              {(field) => {
                const error =
                  field.state.meta.isBlurred ||
                  field.state.meta.isTouched ||
                  attempted
                    ? fieldErrorMessage(field.state.meta.errors)
                    : undefined
                return (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={field.name}>
                      Password{' '}
                      <span aria-hidden="true" className="text-red-500">
                        *
                      </span>
                    </Label>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      required
                      value={field.state.value}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      onBlur={field.handleBlur}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={
                        error ? `${field.name}-error` : undefined
                      }
                      className={cn(
                        'h-auto rounded-lg border-emerald-200 bg-emerald-50/60 px-4 py-2 dark:border-emerald-800/50 dark:bg-emerald-900/20',
                        error && 'border-red-500',
                      )}
                    />
                    <FormFieldError
                      id={`${field.name}-error`}
                      message={error}
                    />
                  </div>
                )
              }}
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
