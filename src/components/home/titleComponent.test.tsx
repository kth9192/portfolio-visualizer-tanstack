// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type * as RouterModule from '@tanstack/react-router'
import TitleComponent from './titleComponent'

const context = vi.hoisted(() => ({
  user: { name: '김태훈', isGuest: false },
}))

// 세션은 라우트 컨텍스트에서 읽는다(서버·클라이언트가 같은 값이라 hydration이 어긋나지 않는다)
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof RouterModule>()),
  useRouteContext: () => ({ session: { user: context.user } }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}))

afterEach(cleanup)

describe('Home 제목', () => {
  it('일반 사용자는 이름으로 인사하고 게스트 안내가 없다', () => {
    context.user = { name: '김태훈', isGuest: false }
    render(<TitleComponent />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      '김태훈님, 안녕하세요',
    )
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('게스트는 배지와 자동 삭제 안내를 보인다', () => {
    context.user = { name: 'guest-abc', isGuest: true }
    render(<TitleComponent />)
    expect(screen.getByText('게스트')).toBeTruthy()
    expect(screen.getByRole('note').textContent).toContain(
      '그다음 새벽 3시에 저장한 포트폴리오와 함께 자동 삭제됩니다',
    )
  })
})
