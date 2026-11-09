import { Button } from '#/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#/components/ui/popover'
import { Info } from 'lucide-react'
import type { ReactNode } from 'react'

// 카드 제목 + ⓘ. 계산 기준·자료 출처 같은 부가 설명은 본문에 늘어놓지 않고 ⓘ를 눌러서 본다.
// hover 툴팁이 아니라 Popover다 — 휴대폰 터치에서도 열려야 한다(docs/research.md 스타일 시스템)
function SectionTitle({ title, info }: { title: string; info?: ReactNode }) {
  return (
    <div className="flex items-center gap-1">
      <h2 className="text-lg font-medium tracking-tight">{title}</h2>
      {info && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${title} 설명`}
              className="text-muted-foreground"
            >
              <Info aria-hidden="true" className="size-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            // 기본값 0이면 375px 화면에서 팝오버가 오른쪽 끝에 붙는다
            collisionPadding={16}
            className="flex flex-col gap-2 rounded-lg text-sm text-foreground shadow-none"
          >
            {info}
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}

export default SectionTitle
