import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { getErrorMessage } from '#/lib/errors'
import { sessionQueryKey } from '#/lib/session'

interface AuthSubmissionOptions {
  successMessage: string
  successDescription: string
  errorFallback: string
  onAuthenticated: () => Promise<unknown> | unknown
}

interface SubmitOverrides {
  successMessage?: string
  successDescription?: string
}

/**
 * Shared auth submission state: API error banner, success state, session
 * invalidation, toast feedback, and post-auth navigation.
 */
export function useAuthSubmission({
  successMessage,
  successDescription,
  errorFallback,
  onAuthenticated,
}: AuthSubmissionOptions) {
  const queryClient = useQueryClient()
  const [apiError, setApiError] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)

  const submit = async (
    request: Promise<{ error: unknown }>,
    overrides?: SubmitOverrides,
  ): Promise<boolean> => {
    setApiError('')
    setIsSuccess(false)

    try {
      const { error } = await request

      if (error) {
        const message = getErrorMessage(error, errorFallback)
        setApiError(message)
        toast.error(message)
        return false
      }

      setIsSuccess(true)
      toast.success(overrides?.successMessage ?? successMessage, {
        description: overrides?.successDescription ?? successDescription,
      })
      await queryClient.invalidateQueries({ queryKey: sessionQueryKey })
      await onAuthenticated()
      return true
    } catch {
      setApiError('Network error. Please check your connection and try again.')
      toast.error('Network error', {
        description: 'Please check your connection and try again.',
      })
      return false
    }
  }

  return { apiError, isSuccess, submit }
}
