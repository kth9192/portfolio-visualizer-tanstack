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
      // 복잡도 상한. 기존 위반은 eslint-suppressions.json에 묶어 두고 새 위반만 막는다.
      // 기존 함수를 고쳐 위반이 사라지면 `pnpm exec eslint . --prune-suppressions`로 목록을 줄인다.
      complexity: ['error', 15],
      'max-depth': ['error', 4],
      'max-params': ['error', 4],
    },
  },
  {
    // .vercel: 로컬 `NITRO_PRESET=vercel pnpm build` 산출물(번들 JS)
    ignores: ['eslint.config.js', 'prettier.config.js', '.vercel/**'],
  },
]
