import { useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'

import { cn } from '#/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormFieldError } from '#/components/forms/form-field-error'

type InputProps = ComponentProps<typeof Input>

interface FormTextFieldProps extends Omit<
  InputProps,
  'id' | 'name' | 'type' | 'value' | 'onChange' | 'onBlur' | 'className'
> {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  error?: string
  hint?: ReactNode
  type?: 'text' | 'email' | 'tel' | 'password'
  required?: boolean
  className?: string
}

export function FormTextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  type = 'text',
  required = true,
  className,
  ...inputProps
}: FormTextFieldProps) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const resolvedType = isPassword && showPassword ? 'text' : type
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

      <div className="relative">
        <Input
          id={id}
          name={id}
          type={resolvedType}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            'h-auto rounded-lg border-emerald-200 bg-emerald-50/60 py-2 dark:border-emerald-800/50 dark:bg-emerald-900/20',
            isPassword ? 'pr-11 pl-4' : 'px-4',
            error && 'border-red-500',
            className,
          )}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-emerald-800 transition-colors hover:bg-emerald-100 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      <FormFieldError id={`${id}-error`} message={error} />
    </div>
  )
}
