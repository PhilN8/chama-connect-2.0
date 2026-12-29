import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { changePassword, getProfile, updateProfile } from '#/lib/profile-api'
import { profileQueryKey } from '#/lib/query-keys'
import { sessionQueryKey } from '#/lib/session'
import type { ChangePasswordPayload, ProfileInfo } from '#/lib/validation'

export const profileQueryOptions = queryOptions({
  queryKey: profileQueryKey,
  queryFn: getProfile,
})

export function useProfileQuery() {
  return useQuery(profileQueryOptions)
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: ProfileInfo) => updateProfile(input),
    onSuccess: async (profile) => {
      queryClient.setQueryData(profileQueryKey, profile)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: profileQueryKey }),
        queryClient.invalidateQueries({ queryKey: sessionQueryKey }),
      ])
    },
  })
}

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: (input: ChangePasswordPayload) => changePassword(input),
  })
}
