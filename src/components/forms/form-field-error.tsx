import { AlertCircle } from 'lucide-react'

export function FormFieldError({
  id,
  message,
}: {
  id: string
  message?: string
}) {
  if (!message) return null
  return (
    <p
      id={id}
      className="flex items-start gap-1 text-xs font-medium text-red-600 dark:text-red-400"
    >
      <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  )
}
