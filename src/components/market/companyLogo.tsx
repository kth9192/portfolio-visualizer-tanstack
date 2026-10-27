import { useState } from 'react'
import { cn } from '#/lib/utils'

interface CompanyLogoProps {
  symbol: string
  name?: string
  logoUrl?: string | null
  className?: string
}

// 수집 때 로고를 못 찾았거나(버크셔처럼 파비콘이 없는 회사) 이미지를 못 불러오면
// 티커 앞 글자로 대신한다. BRK-B처럼 종류 표시가 붙은 티커는 회사 부분만 쓴다
export function CompanyLogo({ symbol, name, logoUrl, className }: CompanyLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = !!logoUrl && failedUrl !== logoUrl

  return (
    <div
      className={cn(
        'relative h-8 w-8 shrink-0 rounded-full overflow-hidden border border-border',
        className,
      )}
    >
      {showImage ? (
        <img
          src={logoUrl}
          alt={name ?? symbol}
          className="w-full h-full object-cover"
          onError={() => setFailedUrl(logoUrl)}
        />
      ) : (
        <div
          role="img"
          aria-label={name ?? symbol}
          className="flex w-full h-full items-center justify-center bg-muted font-mono text-[10px] font-semibold text-muted-foreground"
        >
          {symbol.split(/[-.]/)[0].slice(0, 4)}
        </div>
      )}
    </div>
  )
}
