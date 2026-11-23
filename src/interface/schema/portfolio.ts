import z from "zod";
import { RebalanceFrequency } from "../enum/rebalanceFrequency";
import { isAfter } from "date-fns";

// 한 포트폴리오에 담을 수 있는 ETF 수. 파이 색도 이 개수만큼 준비한다(docs/design/backtesting.md 결정 8)
export const MAX_PORTFOLIO_ASSETS = 10;

export const portfolioAssetsSchema = z
  .array(
    z.object({
      symbol: z.string(),
      weight: z.number(),
      shares: z.number(),
    }),
  )
  .max(MAX_PORTFOLIO_ASSETS, {
    message: `ETF는 최대 ${MAX_PORTFOLIO_ASSETS}개까지 담을 수 있습니다`,
  })
  .refine(
    (assets) => assets.every((asset) => asset.weight >= 0 && asset.weight <= 1),
    { message: "개별 ETF 비중은 0% 이상 100% 이하여야 합니다" },
  )
  .refine(
    (assets) => {
      const totalWeight = assets.reduce((sum, asset) => sum + asset.weight, 0);
      return Math.abs(totalWeight - 1) < 0.0001;
    },
    { message: "전체 비중의 합이 100%가 되어야 합니다" },
  );

export const portfolioSaveSchema = z.object({
  name: z
    .string()
    .min(1, "포트폴리오 이름을 입력해주세요")
    .max(100, "포트폴리오 이름은 100자 이하여야 합니다."),
  // 빈 칸은 valueAsNumber가 NaN이라 타입 오류로 온다(docs/design/backtesting.md H-2)
  initialAmount: z
    .number({ error: "시작 금액을 입력해 주세요" })
    .min(10000, "시작 금액은 $10,000 이상이어야 합니다")
    .max(1000000000, "시작 금액은 $1,000,000,000 이하여야 합니다"),
  monthlyContribution: z
    .number({ error: "매달 적립액을 입력해 주세요(없으면 0)" })
    .min(0, "매달 적립액은 0 이상이어야 합니다")
    .max(10000000, "매달 적립액은 $10,000,000 이하여야 합니다"),
  description: z.string().max(500, "설명은 500자 이하여야 합니다.").optional(),
  portfolio_id: z.string().optional(),
  assets: portfolioAssetsSchema,
  setting: z
    .object({
      startDate: z.date(),
      endDate: z.date(),
      rebalanceFrequency: z.nativeEnum(RebalanceFrequency),
    })
    .refine(
      (data) => {
        return isAfter(data.endDate, data.startDate);
      },
      {
        // 연·월 선택이라 항상 1일이다. 같은 달이면 오류다
        message: "종료 날짜가 시작 날짜보다 늦어야 합니다",
        path: [],
      },
    ),
  metrics: z
    .object({
      totalReturn: z.number(),
      cagr: z.number(),
      mdd: z.number(),
      volatility: z.number(),
      sharpRatio: z.number(),
      finalAmount: z.number(),
    })
    .optional(),
});

export type PortfolioCreateSchemaType = z.infer<typeof portfolioSaveSchema>;

export const portfolioModifySchema = z.object({
  name: z
    .string()
    .min(1, "포트폴리오 이름을 입력해주세요")
    .max(100, "포트폴리오 이름은 100자 이하여야 합니다."),
  description: z.string().max(500, "설명은 500자 이하여야 합니다.").optional(),
});

export type PortfolioModifySchemaType = z.infer<typeof portfolioModifySchema>;
