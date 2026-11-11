import { describe, expect, it } from 'vitest'
import { createSeriesItem } from '#/components/home/benchmarkChartModel'
import { buildResultCsv, buildResultCsvFileName } from './resultCsvModel'

const month = (ym: string) =>
  Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 1, 1)

const portfolio = createSeriesItem(
  'portfolio',
  '내 "60/40", 포트',
  'portfolio',
  [
    { x: month('2024-01'), y: 0 },
    { x: month('2024-02'), y: 1.234 },
    { x: month('2024-03'), y: -0.5 },
  ],
)
const vti = createSeriesItem('VTI', 'VTI', 'benchmark', [
  { x: month('2024-02'), y: 0 },
  { x: month('2024-03'), y: 2 },
])

describe('buildResultCsv', () => {
  it('월별 행, 계열별 열, 값이 없는 달은 빈 칸', () => {
    expect(buildResultCsv([portfolio, vti]).split('\r\n')).toEqual([
      '월,"내 ""60/40"", 포트 누적 수익률(%)",VTI (벤치마크) 누적 수익률(%)',
      '2024-01,0.00,',
      '2024-02,1.23,0.00',
      '2024-03,-0.50,2.00',
    ])
  })

  it('이름이 VTI여도 종류로 벤치마크를 가린다', () => {
    const own = createSeriesItem('portfolio', 'VTI', 'portfolio', [
      { x: month('2024-01'), y: 0 },
    ])
    expect(buildResultCsv([own]).split('\r\n')[0]).toBe('월,VTI 누적 수익률(%)')
  })
})

describe('buildResultCsvFileName', () => {
  it('이름과 기간, 파일 이름에 못 쓰는 문자는 _', () => {
    expect(buildResultCsvFileName([portfolio, vti])).toBe(
      '내 _60_40_, 포트_누적수익률_2024-01_2024-03.csv',
    )
  })

  it('계열이 없으면 기본 이름', () => {
    expect(buildResultCsvFileName([])).toBe('결과_누적수익률.csv')
  })
})
