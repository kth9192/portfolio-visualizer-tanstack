import PageContainer from '#/components/container/pageContainer'
import BenchmarkCharts from '#/components/home/benchmarkCharts'
import PortfolioList from '#/components/home/portfolioList'
import PortfolioPresets from '#/components/home/portfolioPresets'
import TitleComponent from '#/components/home/titleComponent'
import TrendList from '#/components/home/trendList'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/')({
  component: Home,
})

function Home() {
  return (
    <PageContainer>
      <TitleComponent />

      <PortfolioList />
      <PortfolioPresets />
      <TrendList />

      <div className="flex flex-col w-full bg-card rounded-lg border border-border p-4">
        <h2 className="text-xl font-bold text-foreground mb-4">🎯 벤치마크</h2>
        <BenchmarkCharts />
      </div>
    </PageContainer>
  )
}
