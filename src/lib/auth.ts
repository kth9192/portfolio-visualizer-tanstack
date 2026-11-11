import { prisma } from '#/lib/prisma'
import type { BetterAuthOptions } from 'better-auth'
import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { tanstackStartCookies } from 'better-auth/tanstack-start'

// const prisma = new PrismaClient();

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  socialProviders: {
    google: {
      prompt: 'select_account',
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      enabled: process.env.NODE_ENV !== 'production',
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  onAPIError: {
    throw: true,
    errorURL: '/api/auth/error',
  },
  // 정식 가입 화면이 없으니 HTTP 가입을 막는다. disabledPaths는 /api/auth 요청에만 걸려
  // 게스트 생성의 auth.api.signUpEmail은 그대로 된다. emailAndPassword.disableSignUp은
  // 엔드포인트 안에서 막아 게스트 생성까지 막힌다(better-auth 1.6 api/index.mjs·sign-up.mjs)
  disabledPaths: ['/sign-up/email'],
  trustedOrigins: process.env.BETTER_AUTH_URL
    ? [process.env.BETTER_AUTH_URL]
    : ['http://localhost:3000'],
  // 세션에 IP를 저장하지 않는다(쓰는 곳이 없다). disableIpTracking은 쓰지 않는다 —
  // 그러면 rate limiter가 IP를 몰라 로그인·가입 시도 제한을 통째로 건너뛴다(better-auth 1.6 rate-limiter)
  databaseHooks: {
    session: {
      create: {
        before: async () => ({ data: { ipAddress: '' } }),
      },
    },
  },
  plugins: [tanstackStartCookies()],
  user: {
    additionalFields: {
      isGuest: {
        type: 'boolean',
        input: false,
      },
      guestExpiresAt: {
        type: 'date',
        input: false,
      },
    },
  },
} satisfies BetterAuthOptions)
