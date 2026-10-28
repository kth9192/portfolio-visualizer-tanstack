// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Button } from './button'

afterEach(cleanup)

describe('Button 기본 type', () => {
  it('type을 주지 않으면 button이라 폼을 제출하지 않는다', () => {
    render(<Button>보조</Button>)
    expect(screen.getByRole('button').getAttribute('type')).toBe('button')
  })

  it('명시한 submit은 그대로 둔다', () => {
    render(<Button type="submit">저장</Button>)
    expect(screen.getByRole('button').getAttribute('type')).toBe('submit')
  })

  it('asChild면 자식 요소에 type을 붙이지 않는다', () => {
    render(
      <Button asChild>
        <a href="/x">링크</a>
      </Button>,
    )
    expect(screen.getByRole('link').hasAttribute('type')).toBe(false)
  })
})
