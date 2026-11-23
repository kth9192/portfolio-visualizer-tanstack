import {
  MAX_PORTFOLIO_ASSETS,
  portfolioSaveSchema,
} from '#/interface/schema/portfolio'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import { isFullyAllocated } from './portfolioBuilderModel'

// 실행 준비 체크리스트. 줄은 portfolioSaveSchema의 차단 조건을 빠짐없이 덮고,
// 판정은 지금 입력값으로 매번 다시 한다(남아 있는 이전 검증 오류에 기대지 않는다, docs/design/backtesting.md H-2)

export type ReadinessKey =
  | 'name'
  | 'initialAmount'
  | 'monthlyContribution'
  | 'description'
  | 'assetCount'
  | 'assetWeight'
  | 'totalWeight'
  | 'setting'

export interface ReadinessItem {
  key: ReadinessKey
  label: string
  met: boolean
  // 실행 버튼 아래에 한 줄로 보이는 「무엇을 하면 실행할 수 있는지」
  hint: string
}

type ReadinessInput = Pick<
  PortfolioCreateSchemaType,
  'name' | 'initialAmount' | 'monthlyContribution' | 'description' | 'assets' | 'setting'
>

const shape = portfolioSaveSchema.shape

export function getReadinessItems(values: ReadinessInput): ReadinessItem[] {
  const totalWeight = values.assets.reduce(
    (sum, asset) => sum + asset.weight,
    0,
  )
  const nameMet = shape.name.safeParse(values.name).success
  const countMet =
    values.assets.length >= 1 && values.assets.length <= MAX_PORTFOLIO_ASSETS

  const items: (ReadinessItem & { alwaysShown: boolean })[] = [
    {
      key: 'name',
      label: '포트폴리오 이름 입력 (100자 이하)',
      met: nameMet,
      hint: values.name.length
        ? '포트폴리오 이름을 100자 이하로 줄이면 실행할 수 있습니다'
        : '포트폴리오 이름을 입력하면 실행할 수 있습니다',
      alwaysShown: true,
    },
    {
      key: 'initialAmount',
      label: '시작 금액 $10,000 ~ $1,000,000,000',
      met: shape.initialAmount.safeParse(values.initialAmount).success,
      hint: '시작 금액을 $10,000 ~ $1,000,000,000 사이로 입력하면 실행할 수 있습니다',
      alwaysShown: true,
    },
    {
      key: 'monthlyContribution',
      label: '매달 적립액 $0 ~ $10,000,000',
      met: shape.monthlyContribution.safeParse(values.monthlyContribution).success,
      hint: '매달 적립액을 $0 ~ $10,000,000 사이로 입력하면(없으면 0) 실행할 수 있습니다',
      alwaysShown: false,
    },
    {
      key: 'description',
      label: '설명 500자 이하',
      met: shape.description.safeParse(values.description).success,
      hint: '설명을 500자 이하로 줄이면 실행할 수 있습니다',
      alwaysShown: false,
    },
    {
      key: 'assetCount',
      label:
        values.assets.length > MAX_PORTFOLIO_ASSETS
          ? `ETF ${MAX_PORTFOLIO_ASSETS}개 이하`
          : 'ETF 1개 이상 선택',
      met: countMet,
      hint:
        values.assets.length > MAX_PORTFOLIO_ASSETS
          ? `ETF를 ${MAX_PORTFOLIO_ASSETS}개 이하로 줄이면 실행할 수 있습니다`
          : 'ETF를 1개 이상 선택하면 실행할 수 있습니다',
      alwaysShown: true,
    },
    {
      key: 'assetWeight',
      label: '종목별 비중 0% ~ 100%',
      met: values.assets.every(
        (asset) => asset.weight >= 0 && asset.weight <= 1,
      ),
      hint: '종목별 비중을 0% ~ 100%로 맞추면 실행할 수 있습니다',
      alwaysShown: false,
    },
    {
      key: 'totalWeight',
      label: `비중 합계 100% (지금 ${Math.round(totalWeight * 100 * 100) / 100}%)`,
      met: isFullyAllocated(totalWeight),
      hint: '비중 합계를 100%로 맞추면 실행할 수 있습니다',
      alwaysShown: true,
    },
    {
      key: 'setting',
      label: '종료 날짜가 시작 날짜보다 늦음',
      met: shape.setting.safeParse(values.setting).success,
      hint: '종료 날짜를 시작 날짜보다 늦게 고르면 실행할 수 있습니다',
      alwaysShown: true,
    },
  ]

  // 적립액·설명·종목별 비중은 깨졌을 때만 줄로 보인다
  return items
    .filter((item) => item.alwaysShown || !item.met)
    .map(({ key, label, met, hint }) => ({ key, label, met, hint }))
}

export function isReady(items: ReadinessItem[]): boolean {
  return items.every((item) => item.met)
}

// 가장 앞의 미충족 항목 하나만 문장으로 보인다. 모두 충족이면 null
export function getFirstHint(items: ReadinessItem[]): string | null {
  return items.find((item) => !item.met)?.hint ?? null
}
