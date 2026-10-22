import { createAuthClient } from 'better-auth/react'
import { inferAdditionalFields } from 'better-auth/client/plugins'
import type { auth } from './auth'

// 서버 user.additionalFields(isGuest·guestExpiresAt)를 클라이언트 세션 타입에도 반영한다
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()],
})
