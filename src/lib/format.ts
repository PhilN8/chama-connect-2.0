const dateTimeFormatter = new Intl.DateTimeFormat('en-KE', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const dateFormatter = new Intl.DateTimeFormat('en-KE', {
  dateStyle: 'medium',
})

const numberFormatter = new Intl.NumberFormat('en-KE', {
  maximumFractionDigits: 0,
})

export function formatDateTime(value: Date | string): string {
  return dateTimeFormatter.format(new Date(value))
}

export function formatDate(value: Date | string): string {
  return dateFormatter.format(new Date(value))
}

export function formatKesAmount(amount: number): string {
  return `KES ${numberFormatter.format(amount)}`
}
