import { createFileRoute, Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

// 로그인 없이 볼 수 있어야 해서 _authenticated 밖에 둔다.
// 내용의 근거(수집 항목·Gemini 약관·서버 지역)는 docs/research.md 「개인정보 처리방침」
export const Route = createFileRoute('/privacy')({
  head: () => ({
    meta: [{ title: '개인정보 처리방침 | Portfolio Visualizer' }],
  }),
  component: PrivacyPage,
})

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="flex flex-col gap-2 text-sm text-foreground leading-relaxed break-keep">
        {children}
      </div>
    </section>
  )
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex flex-col gap-1.5 list-disc pl-5 marker:text-muted-foreground">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
}

function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-background">
      <article className="mx-auto flex max-w-2xl flex-col gap-10 px-6 py-12">
        <header className="flex flex-col gap-3">
          <Link
            to="/"
            className="w-fit rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            ← Portfolio Visualizer
          </Link>
          <h1 className="text-3xl font-medium tracking-tight text-foreground">
            개인정보 처리방침
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed break-keep">
            Portfolio Visualizer는 가입 없이 쓰는 게스트 계정만 제공하며,
            이름·이메일·전화번호 같은 신원 정보를 받지 않습니다. 이 방침은
            서비스를 쓰는 동안 어떤 정보가 생기고 어디에 보관되며 언제
            지워지는지 설명합니다.
          </p>
        </header>

        <Section title="1. 처리하는 정보">
          <List
            items={[
              <>
                <strong className="font-semibold">게스트 계정</strong>: 무작위로
                만든 계정 ID와 비밀번호. 비밀번호는 해시로만 저장하며
                이용자에게도 보여 주지 않습니다.
              </>,
              <>
                <strong className="font-semibold">로그인 세션</strong>: 세션
                토큰, 브라우저 정보(User-Agent), 만료 시각.
              </>,
              <>
                <strong className="font-semibold">이용 내용</strong>: 직접 만든
                포트폴리오(이름·설명·종목·비중·기간)와 그 계산 결과, AI 분석
                결과.
              </>,
            ]}
          />
          <p>
            IP 주소는 저장하지 않습니다. 다만 로그인 시도 횟수를 제한하기 위해
            요청을 처리하는 동안 서버 메모리에서 잠시 사용합니다. 방문 분석·광고
            추적 도구는 쓰지 않습니다.
          </p>
        </Section>

        <Section title="2. 이용 목적">
          <List
            items={[
              '로그인 상태 유지',
              '포트폴리오 저장과 백테스트 계산',
              'AI 포트폴리오 분석 제공',
              '서비스 남용 방지(하루 전체 AI 분석 횟수 집계)',
            ]}
          />
        </Section>

        <Section title="3. 보관 기간과 파기">
          <p>
            게스트 계정은 생성한 뒤 하루가 지나면 그다음 새벽 3시(한국 시간)에
            세션·포트폴리오·AI 분석 결과와 함께 자동으로 삭제됩니다. 삭제된
            정보는 되살릴 수 없습니다.
          </p>
          <p>
            하루 AI 분석 횟수는 날짜별 합계 숫자만 남기며, 어떤 계정의
            분석인지는 기록하지 않습니다.
          </p>
        </Section>

        <Section title="4. 외부에 맡기거나 보내는 정보">
          <List
            items={[
              <>
                <strong className="font-semibold">Supabase</strong>
                (데이터베이스) — 위 1번의 정보를 보관합니다. 서버 지역: 대한민국
                서울.
              </>,
              <>
                <strong className="font-semibold">Vercel</strong>(웹 서버) —
                요청을 처리합니다. 서버 지역: 대한민국 서울.
              </>,
              <>
                <strong className="font-semibold">Google Gemini API</strong>(AI
                분석, 국외) — 「AI 분석」 버튼을 눌렀을 때만 포트폴리오의
                종목·비중·계산 지표를 보냅니다. 포트폴리오 이름·설명처럼 직접
                입력한 글과 계정 정보는 보내지 않습니다.
              </>,
            ]}
          />
          <div
            role="note"
            className="rounded-lg bg-muted px-4 py-3 text-sm text-foreground leading-relaxed"
          >
            이 서비스는 Gemini API 무료 등급을 씁니다. Google 약관에 따라 무료
            등급으로 보낸 내용과 응답은 Google의 제품 개선에 쓰일 수 있고,
            사람이 검토할 수 있습니다.
          </div>
        </Section>

        <Section title="5. 쿠키">
          <p>
            로그인 상태를 유지하는 필수 쿠키(세션 토큰과 5분짜리 세션 캐시)만
            씁니다. 광고·분석용 쿠키는 쓰지 않습니다. 브라우저에서 쿠키를 지우면
            로그아웃되며, 그 게스트 계정은 다시 열 수 없습니다.
          </p>
        </Section>

        <Section title="6. 이용자의 권리">
          <p>
            저장한 포트폴리오는 「내 포트폴리오」에서 언제든 직접 삭제할 수
            있습니다. 계정과 나머지 정보는 3번의 일정에 따라 자동으로
            삭제됩니다.
          </p>
        </Section>

        <Section title="7. 안전 조치">
          <List
            items={[
              '비밀번호는 해시로만 저장합니다.',
              '데이터베이스는 서비스 서버를 거치지 않는 외부 접근을 막아 둡니다.',
              '브라우저와 서버 사이의 통신은 HTTPS로 암호화합니다.',
            ]}
          />
        </Section>

        <Section title="8. 방침의 변경">
          <p>내용이 바뀌면 이 페이지에 바로 반영하고 아래 시행일을 고칩니다.</p>
          <p className="text-muted-foreground">시행일: 2026년 11월 23일</p>
        </Section>
      </article>
    </main>
  )
}
