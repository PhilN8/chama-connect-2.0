import { useState } from 'react'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { AlertCircle, Loader2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'

import { FormFieldError } from '#/components/forms/form-field-error'
import { FormTextField } from '#/components/forms/form-text-field'
import { useInviteMemberMutation } from '#/lib/chama-queries'
import { CHAMA_ROLES, CHAMA_ROLE_LABELS } from '#/lib/chama-types'
import type { ChamaRole } from '#/lib/chama-types'
import { getErrorMessage } from '#/lib/errors'
import {
  firstVisibleError,
  focusFirstInvalidField,
  visibleFieldError,
} from '#/lib/form-helpers'
import { cn } from '#/lib/utils'
import { invitationDraftSchema } from '#/lib/validation'
import type { InvitationDraftInput, InvitationDraft } from '#/lib/validation'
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

const fieldOrder = ['email', 'role'] as const

const defaultValues: InvitationDraftInput = {
  email: '',
  role: 'MEMBER',
}

const selectClass =
  'h-auto w-full rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-sm text-emerald-950 transition-colors focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus-visible:outline-none dark:border-emerald-800/50 dark:bg-emerald-900/20 dark:text-emerald-100'

function InviteMemberForm({
  chamaId,
  chamaName,
  onDone,
}: {
  chamaId: string
  chamaName: string
  onDone: () => void
}) {
  const inviteMutation = useInviteMemberMutation(chamaId)
  const [apiError, setApiError] = useState('')

  const form = useForm({
    defaultValues,
    validationLogic: revalidateLogic({
      mode: 'blur',
      modeAfterSubmission: 'change',
    }),
    validators: { onDynamic: invitationDraftSchema },
    onSubmitInvalid: ({ formApi }) => {
      focusFirstInvalidField(formApi.getAllErrors().fields)
    },
    onSubmit: async ({ value }) => {
      setApiError('')
      const payload: InvitationDraft = invitationDraftSchema.parse(value)
      try {
        await inviteMutation.mutateAsync(payload)
        toast.success('Invitation sent', {
          description: `${payload.email} was invited as ${CHAMA_ROLE_LABELS[payload.role]} of ${chamaName}.`,
        })
        form.reset()
        onDone()
      } catch (error) {
        const message = getErrorMessage(error, 'Could not send invitation')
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

          <form.Field name="email">
            {(field) => (
              <FormTextField
                id="invite-member-email"
                label="Member Email"
                type="email"
                inputMode="email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="member@example.com"
                value={field.state.value}
                onChange={(value) => field.handleChange(value)}
                onBlur={field.handleBlur}
                error={visibleFieldError(field.state.meta, attempted)}
              />
            )}
          </form.Field>

          <form.Field name="role">
            {(field) => {
              const error = visibleFieldError(field.state.meta, attempted)
              return (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="invite-member-role">
                    Role{' '}
                    <span aria-hidden="true" className="text-red-500">
                      *
                    </span>
                  </Label>
                  <select
                    id="invite-member-role"
                    name="role"
                    value={field.state.value}
                    onChange={(event) =>
                      field.handleChange(event.target.value as ChamaRole)
                    }
                    onBlur={field.handleBlur}
                    required
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                      error ? 'invite-member-role-error' : undefined
                    }
                    className={cn(selectClass, error && 'border-red-500')}
                  >
                    {CHAMA_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {CHAMA_ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                  <FormFieldError
                    id="invite-member-role-error"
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
                  disabled={isSubmitting || inviteMutation.isPending}
                  className="h-auto rounded-lg px-4 py-2"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || inviteMutation.isPending}
                  aria-busy={isSubmitting || inviteMutation.isPending}
                  className="h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-5 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90 disabled:opacity-60"
                >
                  {isSubmitting || inviteMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <UserPlus className="size-4" />
                  )}
                  {isSubmitting || inviteMutation.isPending
                    ? 'Sending...'
                    : 'Send Invitation'}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      )}
    </form.Subscribe>
  )
}

export function InviteMemberDialog({
  chamaId,
  chamaName,
}: {
  chamaId: string
  chamaName: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-5 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90">
            <UserPlus className="size-4" />
            Invite Member
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite a member</DialogTitle>
          <DialogDescription>
            Send an invitation to join {chamaName}. They will appear in the
            members list once they accept.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <InviteMemberForm
            chamaId={chamaId}
            chamaName={chamaName}
            onDone={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
