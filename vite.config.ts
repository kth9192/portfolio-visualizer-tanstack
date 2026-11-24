import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import babel from '@rolldown/plugin-babel'
import { nitro } from 'nitro/vite'

// nitro는 빌드에서만 켠다. dev에서 켜면 TanStack Start dev 미들웨어가 빠져
// /api/auth가 404가 된다(docs/rules.md R2). 빌드에서는 Vercel 환경을 감지해
// .vercel/output을 만든다.
const config = defineConfig(({ command }) => ({
  resolve: { tsconfigPaths: true },
  server: {
    port: 3000,
    strictPort: true,
  },
  plugins: [
    devtools(),
    tailwindcss(),
    tanstackStart({
      server: { entry: './entry-server.ts' },
      serverFns: {
        // 게스트 생성 주소를 /_serverFn/guest-login으로 고정한다. Vercel Firewall 속도 제한 규칙이
        // 이 경로를 본다(docs/research.md 게스트). 나머지는 기본(sha256)으로 둔다
        generateFunctionId: ({ functionName }) =>
          functionName === 'guestLoginFn_createServerFn_handler' ? 'guest-login' : undefined,
      },
    }),
    ...(command === 'build' ? [nitro()] : []),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
}))

export default config
