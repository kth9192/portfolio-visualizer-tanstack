import { describe, expect, it } from 'vitest'
import { portfolioSaveSchema } from '#/interface/schema/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import {
  getFirstHint,
  getReadinessItems,
  isReady,
} from './backtestingReadinessModel'

const valid = {
  name: '3펀드',
  initialAmount: 10000,
  monthlyContribution: 0,
  description: '',
  assets: [
    { symbol: 'VTI', weight: 0.6, shares: 0 },
    { symbol: 'BND', weight: 0.4, shares: 0 },
  ],
  setting: {
    startDate: new Date(2023, 8, 1),
    endDate: new Date(2026, 8, 1),
    rebalanceFrequency: RebalanceFrequency.MONTHLY,
  },
}

const cases = {
  valid,
  emptyName: { ...valid, name: '' },
  longName: { ...valid, name: 'a'.repeat(101) },
  emptyAmount: { ...valid, initialAmount: Number.NaN },
  smallAmount: { ...valid, initialAmount: 9999 },
  largeAmount: { ...valid, initialAmount: 1_000_000_001 },
  longDescription: { ...valid, description: 'a'.repeat(501) },
  noAssets: { ...valid, assets: [] },
  tooManyAssets: {
    ...valid,
    assets: Array.from({ length: 11 }, (_, i) => ({
      symbol: `E${i}`,
      weight: i === 0 ? 1 : 0,
      shares: 0,
    })),
  },
  overWeight: {
    ...valid,
    assets: [
      { symbol: 'VTI', weight: 1.2, shares: 0 },
      { symbol: 'BND', weight: -0.2, shares: 0 },
    ],
  },
  partialWeight: {
    ...valid,
    assets: [{ symbol: 'VTI', weight: 0.8, shares: 0 }],
  },
  sameMonth: {
    ...valid,
    setting: { ...valid.setting, endDate: valid.setting.startDate },
  },
}

describe('실행 준비 체크리스트', () => {
  it('적립액이 음수면 실행 불가', () => {
    const items = getReadinessItems({ ...valid, monthlyContribution: -1 })
    expect(isReady(items)).toBe(false)
    expect(items.find((item) => item.key === 'monthlyContribution')?.met).toBe(false)
  })

  it.each(Object.entries(cases))(
    '%s: 모든 줄 충족 여부가 저장 스키마 통과와 같다',
    (_, values) => {
      const items = getReadinessItems(values)
      expect(isReady(items)).toBe(portfolioSaveSchema.safeParse(values).success)
    },
  )

  it('기본 줄 5개를 늘 보이고, 설명·종목별 비중은 깨졌을 때만 보인다', () => {
    expect(getReadinessItems(valid).map((item) => item.key)).toEqual([
      'name',
      'initialAmount',
      'assetCount',
      'totalWeight',
      'setting',
    ])
    expect(
      getReadinessItems(cases.longDescription).map((item) => item.key),
    ).toContain('description')
    expect(
      getReadinessItems(cases.overWeight).map((item) => item.key),
    ).toContain('assetWeight')
  })

  it('지금 비중 합계를 줄에 보이고, 가장 앞의 미충족 항목 하나만 안내한다', () => {
    const items = getReadinessItems({ ...cases.partialWeight, name: '' })
    expect(items.find((item) => item.key === 'totalWeight')?.label).toBe(
      '비중 합계 100% (지금 80%)',
    )
    expect(getFirstHint(items)).toBe(
      '포트폴리오 이름을 입력하면 실행할 수 있습니다',
    )
    expect(getFirstHint(getReadinessItems(cases.partialWeight))).toBe(
      '비중 합계를 100%로 맞추면 실행할 수 있습니다',
    )
    expect(getFirstHint(getReadinessItems(valid))).toBeNull()
  })

  it('시작 금액이 비어 있으면 한국어 메시지를 낸다', () => {
    const result = portfolioSaveSchema.safeParse(cases.emptyAmount)
    expect(result.error?.issues[0]?.message).toBe('시작 금액을 입력해 주세요')
  })
})
