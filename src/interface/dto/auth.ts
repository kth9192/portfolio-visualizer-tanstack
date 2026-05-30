// import { User as PrismaUser } from "#/app/generated/prisma";
import type { user } from '#/generated/prisma/client'

type PrismaUser = user

export interface AuthUser {
  user: PrismaUser
  loginResponse: Response
  credentials: { email: string; password: string }
}

export interface GuestLoginRes {
  user: PrismaUser
}
