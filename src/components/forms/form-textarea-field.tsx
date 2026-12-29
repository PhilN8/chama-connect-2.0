import type { ComponentProps } from 'react'

import { cn } from '#/lib/utils'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { FormFieldError } from '#/components/forms/form-field-error'

interface FormTextareaFieldProps extends Omit<
  ComponentProps<typeof Textarea>,
  'id' | 'name' | 'value' | 'onChange' | 'onBlur' | 'className'
> {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  error?: string
  hint?: string
  required?: boolean
  className?: string
}

export function FormTextareaField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  required = true,
  className,
  ...textareaProps
}: FormTextareaFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}{' '}
        {required && (
          <span aria-hidden="true" className="text-red-500">
            *
          </span>
        )}
      </Label>

      {hint && (
        <p
          id={hintId}
          className="text-xs text-emerald-900/60 dark:text-emerald-200/60"
        >
          {hint}
        </p>
      )}

      <Textarea
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={cn(
          'min-h-20 rounded-lg border-emerald-200 bg-emerald-50/60 px-4 py-2 dark:border-emerald-800/50 dark:bg-emerald-900/20',
          error && 'border-red-500',
          className,
        )}
        {...textareaProps}
      />

      <FormFieldError id={`${id}-error`} message={error} />
    </div>
  )
}
