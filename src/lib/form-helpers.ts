import { fieldErrorMessage } from '#/lib/errors'

export type FieldMetaLike = {
  isTouched?: boolean
  isBlurred?: boolean
  errors?: ReadonlyArray<unknown>
}

/** Show a field error only after the field is blurred, touched, or submitted. */
export function visibleFieldError(
  meta: FieldMetaLike,
  attempted: boolean,
): string | undefined {
  if (!(meta.isBlurred || meta.isTouched || attempted)) return undefined
  return fieldErrorMessage(meta.errors)
}

/** First visible error in field order, for a single polite live region. */
export function firstVisibleError(
  fieldMeta: Partial<Record<string, FieldMetaLike>>,
  fieldOrder: ReadonlyArray<string>,
  attempted: boolean,
): string | undefined {
  for (const name of fieldOrder) {
    const meta = fieldMeta[name]
    if (!meta) continue
    const message = visibleFieldError(meta, attempted)
    if (message) return message
  }
  return undefined
}

/** After a failed submit, move focus to the first invalid field. */
export function focusFirstInvalidField(
  fields: Partial<Record<string, { errors: ReadonlyArray<unknown> }>>,
  fieldIds?: Partial<Record<string, string>>,
): void {
  const firstName = Object.keys(fields).find(
    (name) => (fields[name]?.errors.length ?? 0) > 0,
  )
  if (!firstName) return
  const elementId = fieldIds?.[firstName] ?? firstName
  requestAnimationFrame(() => {
    document.getElementById(elementId)?.focus()
  })
}
