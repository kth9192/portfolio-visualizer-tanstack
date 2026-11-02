export const DEFAULT_TICKERS = ["VOO", "QQQ", "VTI", "BND", "VXUS"];

export const BENCHMARK_TICKERS = ["VTI", "QQQ"];

// Tailwind 색 이름 → hex. 차트처럼 클래스를 쓸 수 없는 곳에서 쓴다.
// 키를 타입으로 묶어 없는 이름은 컴파일 단계에서 막는다(이전에는 조용히 #000000을 돌려줬다)
const TW_COLORS = {
  "blue-600": "#2563eb",
  "green-500": "#10b981",
  "red-500": "#ef4444",
  "purple-500": "#8b5cf6",
  "yellow-500": "#eab308",
  "orange-500": "#f97316",
  "indigo-500": "#6366f1",
  "pink-500": "#ec4899",
  "teal-500": "#14b8a6",
  "gray-500": "#6b7280",
  "sky-600": "#0284c7",
  "orange-600": "#ea580c",
  "purple-700": "#6d28d9",
  "cyan-700": "#0e7490",
  "amber-700": "#b45309",
  "pink-700": "#be185d",
  // 백테스트 비중 파이의 7~10번째 색(docs/design/backtesting.md M-3)
  "lime-700": "#4d7c0f",
  "blue-900": "#1e3a8a",
  "stone-500": "#78716c",
  "fuchsia-500": "#d946ef",
  // 시장 분석 트리맵 7단계와 라벨 글자색(docs/design/market.md H-2)
  "green-700": "#15803d",
  "green-400": "#4ade80",
  "green-200": "#bbf7d0",
  "red-200": "#fecaca",
  "red-400": "#f87171",
  "red-700": "#b91c1c",
  "gray-900": "#111827",
  // 리스크-수익률 버블의 「내 포트폴리오」(sky-600 위 흰 글자는 4.5:1 미달, docs/design/portfolio.md)
  "sky-700": "#0369a1",
  white: "#ffffff",
} as const

export type TwColorKey = keyof typeof TW_COLORS

export const twColor = (color: TwColorKey) => TW_COLORS[color]
