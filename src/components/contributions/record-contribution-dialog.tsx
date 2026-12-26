import { useState } from 'react'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { AlertCircle, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'

import { FormFieldError } from '#/components/forms/form-field-error'
import { FormTextField } from '#/components/forms/form-text-field'
import { useRecordContributionMutation } from '#/lib/chama-queries'
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '#/lib/chama-types'
import type { PaymentMethod } from '#/lib/chama-types'
import { getErrorMessage } from '#/lib/errors'
import { formatKesAmount } from '#/lib/format'
import {
  firstVisibleError,
  focusFirstInvalidField,
  visibleFieldError,
} from '#/lib/form-helpers'
import { cn } from '#/lib/utils'
import { recordContributionSchema } from '#/lib/validation'
import type { ContributionDraft } from '#/lib/validation'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

const fieldOrder = ['amount', 'paymentMethod'] as const

const defaultValues = {
  amount: '',
  paymentMethod: 'CASH' as PaymentMethod,
}

const selectClass =
  'h-auto w-full rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-sm text-emerald-950 transition-colors focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus-visible:outline-none dark:border-emerald-800/50 dark:bg-emerald-900/20 dark:text-emerald-100'

function RecordContributionForm({
  chamaId,
  chamaName,
  minimumAmount,
  onDone,
}: {
  chamaId: string
  chamaName: string
  minimumAmount: number
  onDone: () => void
}) {
  const recordMutation = useRecordContributionMutation(chamaId)
  const [apiError, setApiError] = useState('')
  const schema = recordContributionSchema(minimumAmount)

  const form = useForm({
    defaultValues,
    validationLogic: revalidateLogic({
      mode: 'blur',
      modeAfterSubmission: 'change',
    }),
    validators: { onDynamic: schema },
    onSubmitInvalid: ({ formApi }) => {
      focusFirstInvalidField(formApi.getAllErrors().fields)
    },
    onSubmit: async ({ value }) => {
      setApiError('')
      const payload: ContributionDraft = schema.parse(value)
      try {
        await recordMutation.mutateAsync(payload)
        toast.success('Contribution recorded', {
          description: `${formatKesAmount(payload.amount)} via ${PAYMENT_METHOD_LABELS[payload.paymentMethod]} was recorded as pending in ${chamaName}.`,
        })
        form.reset()
        onDone()
      } catch (error) {
        const message = getErrorMessage(error, 'Could not record contribution')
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

          <form.Field name="amount">
            {(field) => (
              <FormTextField
                id="contribution-amount"
                label="Amount (KES)"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={String(minimumAmount)}
                hint={`Minimum contribution: ${formatKesAmount(minimumAmount)}`}
                value={field.state.value}
                onChange={(value) => field.handleChange(value)}
                onBlur={field.handleBlur}
                error={visibleFieldError(field.state.meta, attempted)}
              />
            )}
          </form.Field>

          <form.Field name="paymentMethod">
            {(field) => {
              const error = visibleFieldError(field.state.meta, attempted)
              return (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contribution-payment-method">
                    Payment Method{' '}
                    <span aria-hidden="true" className="text-red-500">
                      *
                    </span>
                  </Label>
                  <select
                    id="contribution-payment-method"
                    name="paymentMethod"
                    value={field.state.value}
                    onChange={(event) =>
                      field.handleChange(event.target.value as PaymentMethod)
                    }
                    onBlur={field.handleBlur}
                    required
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                      error ? 'contribution-payment-method-error' : undefined
                    }
                    className={cn(selectClass, error && 'border-red-500')}
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </option>
                    ))}
                  </select>
                  <FormFieldError
                    id="contribution-payment-method-error"
                    message={error}
                  />
                </div>
              )
            }}
          </form.Field>

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <div className="flex flex-col-reverse gap-2 border-t border-emerald-100 pt-4 sm:flex-row sm:justify-end dark:border-emerald-800/40">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onDone}
                  disabled={isSubmitting || recordMutation.isPending}
                  className="h-auto rounded-lg px-4 py-2"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || recordMutation.isPending}
                  aria-busy={isSubmitting || recordMutation.isPending}
                  className="h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-5 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90 disabled:opacity-60"
                >
                  {isSubmitting || recordMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  {isSubmitting || recordMutation.isPending
                    ? 'Recording...'
                    : 'Record Contribution'}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      )}
    </form.Subscribe>
  )
}

export function RecordContributionDialog({
  chamaId,
  chamaName,
  minimumAmount,
}: {
  chamaId: string
  chamaName: string
  minimumAmount: number
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-5 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90">
            <Plus className="size-4" />
            Record Contribution
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record a contribution</DialogTitle>
          <DialogDescription>
            Record a pending contribution for your account in {chamaName}. An
            Admin or Treasurer will verify it.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <RecordContributionForm
            chamaId={chamaId}
            chamaName={chamaName}
            minimumAmount={minimumAmount}
            onDone={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
