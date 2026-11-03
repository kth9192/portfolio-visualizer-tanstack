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
  // 벤치마크 점선(QQQ). VTI는 chart-10
  "gray-800": "#1f2937",
  // 시장 분석 트리맵 7단계와 라벨 글자색(docs/design/market.md H-2)
  "green-700": "#15803d",
  "green-400": "#4ade80",
  "green-200": "#bbf7d0",
  "red-200": "#fecaca",
  "red-400": "#f87171",
  "red-700": "#b91c1c",
  "gray-900": "#111827",
  white: "#ffffff",
  // 차트 팔레트(브랜드 톤, 2026-11-03 사용자 결정). 1번은 앱 기본 파랑(--primary)이고 「내 포트폴리오」 색이다.
  // 1~6은 Home 프리셋 선에도 쓰므로 등락 의미색(초록·빨강)을 넣지 않고, 7~8에 둔다
  "chart-1": "#494fdf",
  "chart-2": "#ec7e00",
  "chart-3": "#ad5ff8", // #a855f7보다 살짝 밝게: 버블 위 어두운 글자 대비 4.5:1 확보
  "chart-4": "#0ea5e9",
  "chart-5": "#f5b400",
  "chart-6": "#f472b6",
  "chart-7": "#00a87e",
  "chart-8": "#e61e49",
  "chart-9": "#65a30d",
  "chart-10": "#64748b",
} as const

export type TwColorKey = keyof typeof TW_COLORS

export const twColor = (color: TwColorKey) => TW_COLORS[color]
