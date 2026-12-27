import { useState } from 'react'
import { AlertCircle, Loader2, UserMinus } from 'lucide-react'
import { toast } from 'sonner'

import { useDeactivateMembershipMutation } from '#/lib/chama-queries'
import type { Member } from '#/lib/chama-api'
import { getErrorMessage } from '#/lib/errors'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export function DeactivateMemberDialog({
  chamaId,
  member,
  onClose,
}: {
  chamaId: string
  member: Member
  onClose: () => void
}) {
  const deactivateMutation = useDeactivateMembershipMutation(chamaId)
  const [apiError, setApiError] = useState('')
  const isDeactivating = deactivateMutation.isPending

  const handleConfirm = async () => {
    setApiError('')
    try {
      await deactivateMutation.mutateAsync(member.membershipId)
      toast.success(`${member.name} was deactivated`, {
        description: 'Their status and the chama stats have been updated.',
      })
      onClose()
    } catch (error) {
      const message = getErrorMessage(error, 'Could not deactivate member')
      setApiError(message)
      toast.error(message)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isDeactivating) onClose()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Deactivate member?</DialogTitle>
          <DialogDescription>
            This will mark <strong>{member.name}</strong> ({member.email}) as
            deactivated. They will no longer have active access to this chama.
          </DialogDescription>
        </DialogHeader>

        {apiError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            autoFocus
            onClick={onClose}
            disabled={isDeactivating}
            className="h-auto rounded-lg px-4 py-2"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleConfirm()}
            disabled={isDeactivating}
            aria-busy={isDeactivating}
            className="h-auto rounded-lg px-4 py-2 font-semibold"
          >
            {isDeactivating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <UserMinus className="size-4" />
            )}
            {isDeactivating ? 'Deactivating...' : 'Deactivate Member'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
