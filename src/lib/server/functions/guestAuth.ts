import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { createGuestAuthService } from '#/lib/server/services.server'

// 이름을 바꾸면 vite.config.ts의 고정 주소(/_serverFn/guest-login)도 함께 바꾼다 — Vercel Firewall 규칙이 그 경로를 본다
export const guestLoginFn = createServerFn().handler(async () => {
  const { user, loginResponse } =
    await createGuestAuthService().createGuestAccount()
  setResponseHeader('set-cookie', loginResponse.headers.getSetCookie())

  return { user }
})
