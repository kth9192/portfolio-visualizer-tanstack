import type { GuestLoginRes } from '#/interface/dto/auth'
import type { UseMutationOptions } from '@tanstack/react-query'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../query/keys'
import { guestLoginFn } from '#/lib/server/functions/guestAuth'

interface UseGuestLoginProps {
  onCreateSuccess?: (data: GuestLoginRes) => void
  onCreateError?: (error: Error) => void
  mutationOptions?: UseMutationOptions<GuestLoginRes, Error, void, unknown>
}

export const useGuestLogin = ({
  onCreateSuccess,
  onCreateError,
  mutationOptions,
}: UseGuestLoginProps) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => guestLoginFn(),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.login.all,
      })

      onCreateSuccess?.(data)
    },
    onError: (error) => {
      console.error('error')

      onCreateError?.(error)
    },
    retry: 1,
    ...mutationOptions,
  })
}
