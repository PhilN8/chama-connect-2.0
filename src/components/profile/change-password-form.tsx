import { useState } from 'react'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { AlertCircle, KeyRound, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { FormTextField } from '#/components/forms/form-text-field'
import { getErrorMessage } from '#/lib/errors'
import {
  firstVisibleError,
  focusFirstInvalidField,
  visibleFieldError,
} from '#/lib/form-helpers'
import { PASSWORD_MIN_LENGTH } from '#/lib/password-policy'
import { useChangePasswordMutation } from '#/lib/profile-queries'
import { changePasswordSchema } from '#/lib/validation'
import type { ChangePasswordValues } from '#/lib/validation'
import { Button } from '@/components/ui/button'

const fieldOrder = [
  'currentPassword',
  'newPassword',
  'confirmPassword',
] as const

const defaultValues: ChangePasswordValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

export function ChangePasswordForm() {
  const changePasswordMutation = useChangePasswordMutation()
  const [apiError, setApiError] = useState('')

  const form = useForm({
    defaultValues,
    validationLogic: revalidateLogic({
      mode: 'blur',
      modeAfterSubmission: 'change',
    }),
    validators: { onDynamic: changePasswordSchema },
    onSubmitInvalid: ({ formApi }) => {
      focusFirstInvalidField(formApi.getAllErrors().fields)
    },
    onSubmit: async ({ value }) => {
      setApiError('')
      const payload = changePasswordSchema.parse(value)
      try {
        await changePasswordMutation.mutateAsync(payload)
        form.reset()
        toast.success('Password changed', {
          description:
            'Your password has been updated and other sessions were signed out.',
        })
      } catch (error) {
        const message = getErrorMessage(error, 'Could not change password')
        setApiError(message)
        toast.error(message)
      }
    },
  })

  return (
    <form.Subscribe
      selector={(state) => {
        const attempted = state.submissionAttempts > 0
        return {
          attempted,
          errorSummary: firstVisibleError(
            state.fieldMeta,
            fieldOrder,
            attempted,
          ),
        }
      }}
    >
      {({ attempted, errorSummary }) => (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
          className="space-y-4"
        >
          <p aria-live="polite" className="sr-only">
            {errorSummary ?? ''}
          </p>

          {apiError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          <form.Field name="currentPassword">
            {(field) => (
              <FormTextField
                id="current-password"
                label="Current Password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your current password"
                value={field.state.value}
                onChange={(value) => field.handleChange(value)}
                onBlur={field.handleBlur}
                error={visibleFieldError(field.state.meta, attempted)}
              />
            )}
          </form.Field>

          <form.Field name="newPassword">
            {(field) => (
              <FormTextField
                id="new-password"
                label="New Password"
                type="password"
                autoComplete="new-password"
                placeholder="Enter a new password"
                hint={`Use at least ${PASSWORD_MIN_LENGTH} characters.`}
                value={field.state.value}
                onChange={(value) => field.handleChange(value)}
                onBlur={field.handleBlur}
                error={visibleFieldError(field.state.meta, attempted)}
              />
            )}
          </form.Field>

          <form.Field name="confirmPassword">
            {(field) => (
              <FormTextField
                id="confirm-password"
                label="Confirm New Password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                value={field.state.value}
                onChange={(value) => field.handleChange(value)}
                onBlur={field.handleBlur}
                error={visibleFieldError(field.state.meta, attempted)}
              />
            )}
          </form.Field>

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting || changePasswordMutation.isPending}
                aria-busy={isSubmitting || changePasswordMutation.isPending}
                className="h-auto w-full rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-5 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90 disabled:opacity-60 sm:w-auto"
              >
                {isSubmitting || changePasswordMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <KeyRound className="size-4" />
                )}
                {isSubmitting || changePasswordMutation.isPending
                  ? 'Changing password...'
                  : 'Change Password'}
              </Button>
            )}
          </form.Subscribe>
        </form>
      )}
    </form.Subscribe>
  )
}
