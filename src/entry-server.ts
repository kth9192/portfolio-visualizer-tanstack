import { auth } from '#/lib/auth'
import { withSecurityHeaders } from '#/lib/securityHeaders'
import {
  createStartHandler,
  defaultStreamHandler,
} from '@tanstack/react-start/server'
import type { Register } from '@tanstack/react-router'
import type { RequestHandler } from '@tanstack/react-start/server'

const startFetch = createStartHandler(defaultStreamHandler)

export type ServerEntry = { fetch: RequestHandler<Register> }

export function createServerEntry(entry: ServerEntry): ServerEntry {
  return {
    async fetch(...args) {
      return await entry.fetch(...args)
    },
  }
}

async function fetch(request: Request): Promise<Response> {
  const url = new URL(request.url)

  if (url.pathname.startsWith('/api/auth/')) {
    return withSecurityHeaders(await auth.handler(request))
  }

  return withSecurityHeaders(await startFetch(request))
}

export default createServerEntry({ fetch })
