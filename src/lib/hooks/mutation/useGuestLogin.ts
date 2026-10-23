import type { GuestLoginRes } from '#/interface/dto/auth'
import type { UseMutationOptions } from '@tanstack/react-query'

import { guestLoginFn } from '#/lib/server/functions/guestAuth'
import { useMutation, useQueryClient } from '@tanstack/react-query'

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
      queryClient.clear()

      onCreateSuccess?.(data)
    },
    onError: (error) => {
      console.error(error)

      onCreateError?.(error)
    },
    ...mutationOptions,
  })
}
