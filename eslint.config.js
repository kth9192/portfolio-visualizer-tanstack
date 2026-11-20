//  @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'

export default [
  ...tanstackConfig,
  {
    rules: {
      'import/no-cycle': 'off',
      'import/order': 'off',
      'sort-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      'pnpm/json-enforce-catalog': 'off',
    },
  },
  {
    // .vercel: 로컬 `NITRO_PRESET=vercel pnpm build` 산출물(번들 JS)
    ignores: ['eslint.config.js', 'prettier.config.js', '.vercel/**'],
  },
]
