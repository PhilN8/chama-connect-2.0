import { useState } from 'react'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { AlertCircle, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'

import { FormTextField } from '#/components/forms/form-text-field'
import { getErrorMessage } from '#/lib/errors'
import {
  firstVisibleError,
  focusFirstInvalidField,
  visibleFieldError,
} from '#/lib/form-helpers'
import type { Profile } from '#/lib/profile-api'
import { useUpdateProfileMutation } from '#/lib/profile-queries'
import { profileInfoSchema } from '#/lib/validation'
import type { ProfileInfoInput } from '#/lib/validation'
import { Button } from '@/components/ui/button'

const fieldOrder = ['name', 'phoneNumber'] as const

export function ProfileInfoForm({ profile }: { profile: Profile }) {
  const updateProfileMutation = useUpdateProfileMutation()
  const [apiError, setApiError] = useState('')

  const form = useForm({
    defaultValues: {
      name: profile.name,
      phoneNumber: profile.phoneNumber,
    } satisfies ProfileInfoInput,
    validationLogic: revalidateLogic({
      mode: 'blur',
      modeAfterSubmission: 'change',
    }),
    validators: { onDynamic: profileInfoSchema },
    onSubmitInvalid: ({ formApi }) => {
      focusFirstInvalidField(formApi.getAllErrors().fields)
    },
    onSubmit: async ({ value }) => {
      setApiError('')
      const payload = profileInfoSchema.parse(value)
      try {
        const updated = await updateProfileMutation.mutateAsync(payload)
        form.reset({
          name: updated.name,
          phoneNumber: updated.phoneNumber,
        })
        toast.success('Profile updated', {
          description: 'Your account details have been saved.',
        })
      } catch (error) {
        const message = getErrorMessage(error, 'Could not update profile')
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

          <form.Field name="name">
            {(field) => (
              <FormTextField
                id="profile-name"
                label="Display Name"
                autoComplete="name"
                placeholder="Your full name"
                hint="This name appears in your dashboard and chama activity."
                value={field.state.value}
                onChange={(value) => field.handleChange(value)}
                onBlur={field.handleBlur}
                error={visibleFieldError(field.state.meta, attempted)}
              />
            )}
          </form.Field>

          <form.Field name="phoneNumber">
            {(field) => (
              <FormTextField
                id="profile-phone"
                label="Phone Number"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712345678"
                hint="Kenyan mobile number, e.g. 0712345678 or +254712345678."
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
                disabled={isSubmitting || updateProfileMutation.isPending}
                aria-busy={isSubmitting || updateProfileMutation.isPending}
                className="h-auto w-full rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-5 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90 disabled:opacity-60 sm:w-auto"
              >
                {isSubmitting || updateProfileMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                {isSubmitting || updateProfileMutation.isPending
                  ? 'Saving...'
                  : 'Save Changes'}
              </Button>
            )}
          </form.Subscribe>
        </form>
      )}
    </form.Subscribe>
  )
}
