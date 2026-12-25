import { useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import { AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

import { authClient } from '#/lib/auth-client'
import { fieldErrorMessage, getErrorMessage } from '#/lib/errors'
import { sessionQueryKey } from '#/lib/session'
import { signUpSchema } from '#/lib/validation'
import type { SignUpValues } from '#/lib/validation'
import { cn } from '#/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormFieldError } from '#/components/forms/form-field-error'

export function SignUpForm() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [apiError, setApiError] = useState('')

  const form = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      passwordConfirm: '',
    } satisfies SignUpValues,
    validationLogic: revalidateLogic({
      mode: 'blur',
      modeAfterSubmission: 'change',
    }),
    validators: { onDynamic: signUpSchema },
    onSubmit: async ({ value }) => {
      setApiError('')

      try {
        const values = signUpSchema.parse(value)
        const { error } = await authClient.signUp.email({
          name: values.fullName,
          email: values.email,
          phoneNumber: values.phone,
          password: values.password,
        })

        if (error) {
          const message = getErrorMessage(error, 'Registration failed')
          setApiError(message)
          toast.error(message)
          return
        }

        toast.success('Account created', {
          description: 'Welcome to ChamaConnect. Redirecting to dashboard.',
        })
        await queryClient.invalidateQueries({ queryKey: sessionQueryKey })
        await router.navigate({ to: '/dashboard' })
      } catch (error) {
        if (error instanceof Error && error.name === 'ApiError') {
          setApiError(error.message)
          toast.error(error.message)
          return
        }
        setApiError(
          'Network error. Please check your connection and try again.',
        )
        toast.error('Network error', {
          description: 'Please check your connection and try again.',
        })
      }
    },
  })

  return (
    <form.Subscribe
      selector={(state) => ({
        isSubmitting: state.isSubmitting,
        attempted: state.submissionAttempts > 0,
      })}
    >
      {({ isSubmitting, attempted }) => {
        const showError = (meta: {
          isBlurred: boolean
          isTouched: boolean
        }): boolean => meta.isBlurred || meta.isTouched || attempted

        return (
          <form
            aria-labelledby="sign-up-title"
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
                id="sign-up-title"
                className="text-2xl font-bold tracking-tight"
              >
                Create Account
              </h2>
              <p className="text-sm text-emerald-900/70 dark:text-emerald-200/70">
                Join the future of African savings groups.
              </p>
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

            <div className="space-y-4">
              <form.Field name="fullName">
                {(field) => {
                  const error = showError(field.state.meta)
                    ? fieldErrorMessage(field.state.meta.errors)
                    : undefined
                  return (
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={field.name}>
                        Full Name{' '}
                        <span aria-hidden="true" className="text-red-500">
                          *
                        </span>
                      </Label>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="text"
                        autoComplete="name"
                        placeholder="John Doe"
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

              <form.Field name="email">
                {(field) => {
                  const error = showError(field.state.meta)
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
                        placeholder="john@example.com"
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

              <form.Field name="phone">
                {(field) => {
                  const error = showError(field.state.meta)
                    ? fieldErrorMessage(field.state.meta.errors)
                    : undefined
                  return (
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={field.name}>
                        Phone Number{' '}
                        <span aria-hidden="true" className="text-red-500">
                          *
                        </span>
                      </Label>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="0712345678"
                        required
                        value={field.state.value}
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                        onBlur={field.handleBlur}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={
                          error
                            ? `phone-hint ${field.name}-error`
                            : 'phone-hint'
                        }
                        className={cn(
                          'h-auto rounded-lg border-emerald-200 bg-emerald-50/60 px-4 py-2 dark:border-emerald-800/50 dark:bg-emerald-900/20',
                          error && 'border-red-500',
                        )}
                      />
                      <p
                        id="phone-hint"
                        className="text-xs text-emerald-900/60 dark:text-emerald-200/60"
                      >
                        Kenyan number, e.g. 0712345678 or +254712345678.
                      </p>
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
                  const error = showError(field.state.meta)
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
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                        required
                        minLength={8}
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

              <form.Field name="passwordConfirm">
                {(field) => {
                  const error = showError(field.state.meta)
                    ? fieldErrorMessage(field.state.meta.errors)
                    : undefined
                  return (
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={field.name}>
                        Confirm Password{' '}
                        <span aria-hidden="true" className="text-red-500">
                          *
                        </span>
                      </Label>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="password"
                        autoComplete="new-password"
                        placeholder="Repeat your password"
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
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="mt-2 h-auto w-full rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting ? 'Creating Account...' : 'Register'}
            </Button>

            <p className="text-center text-xs text-emerald-900/70 dark:text-emerald-200/70">
              Already have an account?{' '}
              <Link
                to="/sign-in"
                className="font-semibold underline-offset-2 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </form>
        )
      }}
    </form.Subscribe>
  )
}
