import { revalidateLogic, useForm } from '@tanstack/react-form'
import { motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'

import { FormFieldError } from '#/components/forms/form-field-error'
import { FormTextField } from '#/components/forms/form-text-field'
import { FormTextareaField } from '#/components/forms/form-textarea-field'
import { CHAMA_TYPES, CHAMA_TYPE_LABELS } from '#/lib/chama-types'
import {
  firstVisibleError,
  focusFirstInvalidField,
  visibleFieldError,
} from '#/lib/form-helpers'
import { cn } from '#/lib/utils'
import type { ChamaDetails, ChamaDetailsInput } from '#/lib/validation'
import { chamaDetailsSchema } from '#/lib/validation'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

const fieldOrder = [
  'name',
  'description',
  'type',
  'minContributionAmount',
] as const

export const defaultChamaDetails: ChamaDetailsInput = {
  name: '',
  description: '',
  type: 'TABLE_BANKING',
  minContributionAmount: '',
}

interface DetailsStepProps {
  initialValues: ChamaDetailsInput
  onNext: (details: ChamaDetails) => void
}

export function DetailsStep({ initialValues, onNext }: DetailsStepProps) {
  const form = useForm({
    defaultValues: initialValues,
    validationLogic: revalidateLogic({
      mode: 'blur',
      modeAfterSubmission: 'change',
    }),
    validators: { onDynamic: chamaDetailsSchema },
    onSubmitInvalid: ({ formApi }) => {
      focusFirstInvalidField(formApi.getAllErrors().fields)
    },
    onSubmit: ({ value }) => {
      onNext(chamaDetailsSchema.parse(value))
    },
  })

  return (
    <motion.div
      key="details-step"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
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
            className="space-y-6"
          >
            <div className="space-y-2 text-center">
              <h2 className="text-2xl font-bold tracking-tight">
                Create Your Chama
              </h2>
              <p className="text-sm text-emerald-900/70 dark:text-emerald-200/70">
                Set up the basics for your new group.
              </p>
            </div>

            <p aria-live="polite" className="sr-only">
              {errorSummary ?? ''}
            </p>

            <div className="space-y-4">
              <form.Field name="name">
                {(field) => (
                  <FormTextField
                    id={field.name}
                    label="Chama Name"
                    placeholder="e.g. Umoja Savings Group"
                    autoComplete="off"
                    value={field.state.value}
                    onChange={(value) => field.handleChange(value)}
                    onBlur={field.handleBlur}
                    error={visibleFieldError(field.state.meta, attempted)}
                  />
                )}
              </form.Field>

              <form.Field name="description">
                {(field) => (
                  <FormTextareaField
                    id={field.name}
                    label="Description"
                    placeholder="Tell us about your group and its goals..."
                    rows={3}
                    value={field.state.value}
                    onChange={(value) => field.handleChange(value)}
                    onBlur={field.handleBlur}
                    error={visibleFieldError(field.state.meta, attempted)}
                  />
                )}
              </form.Field>

              <form.Field name="type">
                {(field) => {
                  const error = visibleFieldError(field.state.meta, attempted)
                  const describedBy = [
                    'chama-type-hint',
                    error ? 'type-error' : undefined,
                  ]
                    .filter(Boolean)
                    .join(' ')
                  return (
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="type">
                        Chama Type{' '}
                        <span aria-hidden="true" className="text-red-500">
                          *
                        </span>
                      </Label>
                      <p
                        id="chama-type-hint"
                        className="text-xs text-emerald-900/60 dark:text-emerald-200/60"
                      >
                        Choose the savings model that fits your group.
                      </p>
                      <select
                        id="type"
                        name="type"
                        value={field.state.value}
                        onChange={(event) =>
                          field.handleChange(
                            event.target.value as ChamaDetailsInput['type'],
                          )
                        }
                        onBlur={field.handleBlur}
                        required
                        aria-invalid={Boolean(error)}
                        aria-describedby={describedBy}
                        className={cn(
                          'h-auto w-full rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-2 text-sm text-emerald-950 transition-colors focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus-visible:outline-none dark:border-emerald-800/50 dark:bg-emerald-900/20 dark:text-emerald-100',
                          error && 'border-red-500',
                        )}
                      >
                        {CHAMA_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {CHAMA_TYPE_LABELS[type]}
                          </option>
                        ))}
                      </select>
                      <FormFieldError id="type-error" message={error} />
                    </div>
                  )
                }}
              </form.Field>

              <form.Field name="minContributionAmount">
                {(field) => (
                  <FormTextField
                    id={field.name}
                    label="Minimum Contribution (KES)"
                    type="text"
                    inputMode="numeric"
                    placeholder="1000"
                    hint="Whole number in Kenyan shillings, e.g. 1000."
                    autoComplete="off"
                    value={field.state.value}
                    onChange={(value) => field.handleChange(value)}
                    onBlur={field.handleBlur}
                    error={visibleFieldError(field.state.meta, attempted)}
                  />
                )}
              </form.Field>
            </div>

            <div className="flex justify-end border-t border-emerald-100 pt-4 dark:border-emerald-800/40">
              <Button
                type="submit"
                className="h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-6 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90"
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </form>
        )}
      </form.Subscribe>
    </motion.div>
  )
}
