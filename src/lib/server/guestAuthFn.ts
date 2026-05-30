import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { AuthGuestService } from './authGuestService.server'

export const guestLoginFn = createServerFn().handler(async () => {
  const { user, loginResponse } = await new AuthGuestService().createGuestAccount()
  setResponseHeader('set-cookie', loginResponse.headers.getSetCookie())

  return { user }
})
