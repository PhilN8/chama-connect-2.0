import { useState } from 'react'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Plus, Users, X } from 'lucide-react'

import { FormFieldError } from '#/components/forms/form-field-error'
import { FormTextField } from '#/components/forms/form-text-field'
import { CHAMA_ROLES, CHAMA_ROLE_LABELS } from '#/lib/chama-types'
import type { ChamaRole } from '#/lib/chama-types'
import {
  firstVisibleError,
  focusFirstInvalidField,
  visibleFieldError,
} from '#/lib/form-helpers'
import { cn } from '#/lib/utils'
import { invitationDraftSchema } from '#/lib/validation'
import type { InvitationDraft, InvitationDraftInput } from '#/lib/validation'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

const inviteFieldOrder = ['email', 'role'] as const

const defaultInviteValues: InvitationDraftInput = {
  email: '',
  role: 'MEMBER',
}

const selectClass =
  'h-auto w-full rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-sm text-emerald-950 transition-colors focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus-visible:outline-none dark:border-emerald-800/50 dark:bg-emerald-900/20 dark:text-emerald-100'

interface InvitationsStepProps {
  invitations: InvitationDraft[]
  onChange: (invitations: InvitationDraft[]) => void
  onBack: () => void
  onNext: () => void
}

export function InvitationsStep({
  invitations,
  onChange,
  onBack,
  onNext,
}: InvitationsStepProps) {
  const [duplicateError, setDuplicateError] = useState('')

  const inviteForm = useForm({
    defaultValues: defaultInviteValues,
    validationLogic: revalidateLogic({
      mode: 'blur',
      modeAfterSubmission: 'change',
    }),
    validators: { onDynamic: invitationDraftSchema },
    onSubmitInvalid: ({ formApi }) => {
      focusFirstInvalidField(formApi.getAllErrors().fields)
    },
    onSubmit: ({ value }) => {
      const invitation = invitationDraftSchema.parse(value)
      if (invitations.some((existing) => existing.email === invitation.email)) {
        setDuplicateError('This email is already in the invitation list.')
        return
      }
      onChange([...invitations, invitation])
      setDuplicateError('')
      inviteForm.reset()
    },
  })

  const updateRole = (email: string, role: ChamaRole) => {
    onChange(
      invitations.map((invitation) =>
        invitation.email === email ? { ...invitation, role } : invitation,
      ),
    )
  }

  const removeInvitation = (email: string) => {
    onChange(invitations.filter((invitation) => invitation.email !== email))
  }

  return (
    <motion.div
      key="invitations-step"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="space-y-2 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
          <Users className="size-6 text-emerald-600 dark:text-emerald-400" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">
          Invite Team Members
        </h2>
        <p className="text-sm text-emerald-900/70 dark:text-emerald-200/70">
          Optionally invite members by email and role. You can also add more
          members later from the Members page.
        </p>
      </div>

      <inviteForm.Subscribe
        selector={(state) => {
          const attempted = state.submissionAttempts > 0
          return {
            attempted,
            errorSummary: firstVisibleError(
              state.fieldMeta,
              inviteFieldOrder,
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
              void inviteForm.handleSubmit()
            }}
            className="space-y-3"
          >
            <p aria-live="polite" className="sr-only">
              {errorSummary ?? ''}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <inviteForm.Field name="email">
                {(field) => (
                  <div className="flex-1">
                    <FormTextField
                      id={`invite-${field.name}`}
                      label="Member Email"
                      type="email"
                      inputMode="email"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="member@example.com"
                      value={field.state.value}
                      onChange={(value) => {
                        setDuplicateError('')
                        field.handleChange(value)
                      }}
                      onBlur={field.handleBlur}
                      error={
                        visibleFieldError(field.state.meta, attempted) ||
                        duplicateError ||
                        undefined
                      }
                    />
                  </div>
                )}
              </inviteForm.Field>

              <inviteForm.Field name="role">
                {(field) => {
                  const error = visibleFieldError(field.state.meta, attempted)
                  return (
                    <div className="flex flex-col gap-1.5 sm:w-44">
                      <Label htmlFor="invite-role">
                        Role{' '}
                        <span aria-hidden="true" className="text-red-500">
                          *
                        </span>
                      </Label>
                      <select
                        id="invite-role"
                        name="role"
                        value={field.state.value}
                        onChange={(event) =>
                          field.handleChange(event.target.value as ChamaRole)
                        }
                        onBlur={field.handleBlur}
                        required
                        aria-invalid={Boolean(error)}
                        aria-describedby={
                          error ? 'invite-role-error' : undefined
                        }
                        className={cn(selectClass, error && 'border-red-500')}
                      >
                        {CHAMA_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {CHAMA_ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                      <FormFieldError id="invite-role-error" message={error} />
                    </div>
                  )
                }}
              </inviteForm.Field>

              <Button
                type="submit"
                className="h-auto rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white shadow-md shadow-emerald-700/30 hover:bg-emerald-700 sm:mt-6"
              >
                <Plus className="size-4" />
                Add
              </Button>
            </div>
          </form>
        )}
      </inviteForm.Subscribe>

      {invitations.length === 0 ? (
        <div className="rounded-lg border border-dashed border-emerald-300 p-6 text-center dark:border-emerald-700">
          <p className="text-sm text-emerald-900/70 dark:text-emerald-200/70">
            No invitations added yet. Invitations are optional — continue to
            review your chama, or add members later.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {invitations.map((invitation) => (
            <li
              key={invitation.email}
              className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-white/95 p-3 dark:border-emerald-800 dark:bg-emerald-950/40"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {invitation.email}
                </p>
                <label className="mt-1.5 block">
                  <span className="sr-only">Role for {invitation.email}</span>
                  <select
                    value={invitation.role}
                    onChange={(event) =>
                      updateRole(
                        invitation.email,
                        event.target.value as ChamaRole,
                      )
                    }
                    className={cn(selectClass, 'w-auto px-2 py-1 text-xs')}
                  >
                    {CHAMA_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {CHAMA_ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeInvitation(invitation.email)}
                aria-label={`Remove ${invitation.email}`}
                className="shrink-0 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/20"
              >
                <X className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <inviteForm.Subscribe
        selector={(state) => state.values.email.trim().length > 0}
      >
        {(hasTypedEmail) => (
          <div className="flex flex-col gap-3 border-t border-emerald-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-800/40">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="h-auto rounded-lg px-4 py-2"
            >
              <ChevronLeft className="size-4" />
              Back
            </Button>
            <div className="flex flex-col items-end gap-1">
              {hasTypedEmail && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Add the typed invitation or clear the email field to continue.
                </p>
              )}
              <Button
                type="button"
                disabled={hasTypedEmail}
                onClick={onNext}
                className="h-auto rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 px-6 py-2.5 font-semibold text-white shadow-md shadow-emerald-700/30 hover:opacity-90 disabled:opacity-50"
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </inviteForm.Subscribe>
    </motion.div>
  )
}
