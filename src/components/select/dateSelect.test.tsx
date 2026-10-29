// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import DateSelect from './dateSelect'

afterEach(cleanup)

describe('DateSelect 접근 가능한 이름', () => {
  it('연·월 트리거를 「{label} 연도」「{label} 월」로 부른다', () => {
    render(
      <DateSelect
        label="시작일"
        value={new Date(2023, 8, 1)}
        onSelect={vi.fn()}
      />,
    )
    // combobox는 내용으로 이름을 얻지 못하므로 aria-label로 준다(docs/design/backtesting.md M-1)
    expect(
      screen.getByRole('combobox', { name: '시작일 연도' }).textContent,
    ).toContain('2023년')
    expect(
      screen.getByRole('combobox', { name: '시작일 월' }).textContent,
    ).toContain('9월')
  })
})
