import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { createGuestAuthService } from '#/lib/server/services.server'

export const guestLoginFn = createServerFn().handler(async () => {
  const { user, loginResponse } =
    await createGuestAuthService().createGuestAccount()
  setResponseHeader('set-cookie', loginResponse.headers.getSetCookie())

  return { user }
})
