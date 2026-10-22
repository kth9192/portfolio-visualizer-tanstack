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
} as const

export type TwColorKey = keyof typeof TW_COLORS

export const twColor = (color: TwColorKey) => TW_COLORS[color]
