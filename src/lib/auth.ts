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
  trustedOrigins: process.env.BETTER_AUTH_URL
    ? [process.env.BETTER_AUTH_URL]
    : ['http://localhost:3000'],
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
