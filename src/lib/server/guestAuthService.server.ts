import { createRandomStringGenerator } from '@better-auth/utils/random'
import type { AuthUser } from '#/interface/dto/auth'
import type { PrismaClient } from '#/generated/prisma/client'
import { auth } from '#/lib/auth'
import { prisma } from '#/lib/prisma'
import { addHours } from 'date-fns'

export class GuestAuthService {
  private prisma: PrismaClient
  constructor() {
    this.prisma = prisma
  }

  async createGuestAccount(): Promise<AuthUser> {
    // 인증용 무작위 문자열
    const generateRandomString = createRandomStringGenerator(
      'A-Z',
      '0-9',
      'a-z',
    )

    const guestId = `guest_${generateRandomString(10)}`
    const guestEmail = `${guestId}@guest.tmp`
    const guestPassword = generateRandomString(32)

    try {
      const user = await auth.api.signUpEmail({
        body: {
          name: `guest-${guestId}`,
          email: guestEmail,
          password: guestPassword,
        },
      })

      const updateUser = await this.prisma.user.update({
        where: {
          id: user.user.id,
        },
        data: {
          isGuest: true,
          guestExpiresAt: addHours(new Date(), 24),
        },
      })

      const loginResponse = await auth.api.signInEmail({
        body: {
          email: guestEmail,
          password: guestPassword,
        },
        asResponse: true,
      })

      return {
        user: updateUser,
        loginResponse,
        credentials: {
          email: guestEmail,
          password: guestPassword,
        },
      }
    } catch (error) {
      console.error('createGuestAccount error', error)
      throw new Error('게스트 계정 생성에 실패했습니다')
    }
  }
}
