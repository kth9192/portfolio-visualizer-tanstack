// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import DateSelect, { monthForYear } from './dateSelect'
import { yearItems } from './yearSelect'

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

  it('최대 해에서는 뒤 달을 막고, 그 해 밖에서는 그대로 둔다', () => {
    render(
      <DateSelect
        label="종료일"
        value={new Date(2025, 11, 1)}
        onSelect={vi.fn()}
        max={new Date(2026, 9, 1)}
      />,
    )
    expect(
      screen.getByRole('combobox', { name: '종료일 월' }).textContent,
    ).toContain('12월')
  })

  it('연도를 최대 해로 바꾸면 달을 최대 달까지 당긴다', () => {
    const max = new Date(2026, 9, 1)
    expect(monthForYear(2026, 12, max)).toBe(10)
    expect(monthForYear(2026, 3, max)).toBe(3)
    expect(monthForYear(2025, 12, max)).toBe(12)
    expect(monthForYear(2026, 12, undefined)).toBe(12)
  })

  it('연도 목록은 마지막 해에서 시작해 2000년에서 끝난다', () => {
    // 1월에는 마지막 달이 지난해 12월이라 올해가 목록에 없어야 한다
    const items = yearItems(2026)
    expect(items[0]).toEqual({ label: '2026년', value: 2026 })
    expect(items.at(-1)?.value).toBe(2000)
  })
})
