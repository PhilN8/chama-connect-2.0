export function getErrorMessage(
  body: unknown,
  fallback: string = 'Request failed',
): string {
  if (typeof body === 'string' && body.trim().length > 0) return body
  if (typeof body !== 'object' || body === null) return fallback

  const record = body as Record<string, unknown>

  if (typeof record.error === 'string' && record.error.trim().length > 0) {
    return record.error
  }
  if (typeof record.message === 'string' && record.message.trim().length > 0) {
    return record.message
  }
  if (typeof record.error === 'object' && record.error !== null) {
    return getErrorMessage(record.error, fallback)
  }
  if (typeof record.statusText === 'string' && record.statusText.length > 0) {
    return record.statusText
  }

  return fallback
}

/** Extract a readable message from a TanStack Form field error value. */
export function fieldErrorMessage(errors: unknown): string | undefined {
  if (!errors) return undefined
  if (Array.isArray(errors)) {
    for (const error of errors) {
      const message = fieldErrorMessage(error)
      if (message) return message
    }
    return undefined
  }
  if (typeof errors === 'string') return errors
  if (typeof errors === 'object') {
    const record = errors as Record<string, unknown>
    if (typeof record.message === 'string' && record.message.length > 0) {
      return record.message
    }
  }
  return undefined
}
