import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { GuestAuthService } from '../guestAuthService.server'

export const guestLoginFn = createServerFn().handler(async () => {
  const { user, loginResponse } = await new GuestAuthService().createGuestAccount()
  setResponseHeader('set-cookie', loginResponse.headers.getSetCookie())

  return { user }
})
