import { Link, useRouter } from '@tanstack/react-router'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { AlertCircle } from 'lucide-react'

import { useAuthSubmission } from '#/components/auth/use-auth-submission'
import { FormTextField } from '#/components/forms/form-text-field'
import { authClient } from '#/lib/auth-client'
import {
  firstVisibleError,
  focusFirstInvalidField,
  visibleFieldError,
} from '#/lib/form-helpers'
import { PASSWORD_MIN_LENGTH } from '#/lib/password-policy'
import { signUpSchema } from '#/lib/validation'
import type { SignUpValues } from '#/lib/validation'
import { Button } from '@/components/ui/button'

const fieldOrder = [
  'fullName',
  'email',
  'phone',
  'password',
  'passwordConfirm',
] as const

export function SignUpForm() {
  const router = useRouter()

  const { apiError, submit } = useAuthSubmission({
    successMessage: 'Account created',
    successDescription: 'Welcome to ChamaConnect. Redirecting to dashboard.',
    errorFallback: 'Registration failed',
    onAuthenticated: () => router.navigate({ to: '/dashboard' }),
  })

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
    onSubmitInvalid: ({ formApi }) => {
      focusFirstInvalidField(formApi.getAllErrors().fields)
    },
    onSubmit: async ({ value }) => {
      const values = signUpSchema.parse(value)
      await submit(
        authClient.signUp.email({
          name: values.fullName,
          email: values.email,
          phoneNumber: values.phone,
          password: values.password,
        }),
      )
    },
  })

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
          aria-labelledby="sign-up-title"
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

          <p aria-live="polite" className="sr-only">
            {errorSummary ?? ''}
          </p>

          <div className="space-y-4">
            <form.Field name="fullName">
              {(field) => (
                <FormTextField
                  id={field.name}
                  label="Full Name"
                  autoComplete="name"
                  placeholder="John Doe"
                  value={field.state.value}
                  onChange={(value) => field.handleChange(value)}
                  onBlur={field.handleBlur}
                  error={visibleFieldError(field.state.meta, attempted)}
                />
              )}
            </form.Field>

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
                  placeholder="john@example.com"
                  value={field.state.value}
                  onChange={(value) => field.handleChange(value)}
                  onBlur={field.handleBlur}
                  error={visibleFieldError(field.state.meta, attempted)}
                />
              )}
            </form.Field>

            <form.Field name="phone">
              {(field) => (
                <FormTextField
                  id={field.name}
                  label="Phone Number"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="0712345678"
                  hint="Kenyan number, e.g. 0712345678 or +254712345678."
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
                  autoComplete="new-password"
                  placeholder="Create a password"
                  minLength={PASSWORD_MIN_LENGTH}
                  hint={`Use at least ${PASSWORD_MIN_LENGTH} characters.`}
                  value={field.state.value}
                  onChange={(value) => field.handleChange(value)}
                  onBlur={field.handleBlur}
                  error={visibleFieldError(field.state.meta, attempted)}
                />
              )}
            </form.Field>

            <form.Field name="passwordConfirm">
              {(field) => (
                <FormTextField
                  id={field.name}
                  label="Confirm Password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat your password"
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
      )}
    </form.Subscribe>
  )
}
