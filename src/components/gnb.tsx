import { authClient } from '#/lib/auth-client'
import {
  Link,
  useNavigate,
  useRouteContext,
  useRouterState,
} from '@tanstack/react-router'
import {
  BadgeDollarSign,
  FlaskConical,
  Home,
  LogOutIcon,
  MenuIcon,
  PanelLeftClose,
  PanelLeftOpen,
  XIcon,
} from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useState } from 'react'
import { twMerge } from 'tailwind-merge'
import { Button } from './ui/button'
import BrandMark from './brandMark'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog'
import { titleDisplay } from './home/titleModel'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { useQueryClient } from '@tanstack/react-query'
import { showToast } from './toast/customToast'

const NAV_ITEMS = [
  { to: '/' as const, icon: Home, label: '홈', exact: true },
  {
    to: '/portfolio' as const,
    icon: FlaskConical,
    label: '포트폴리오',
    exact: false,
  },
  {
    to: '/market' as const,
    icon: BadgeDollarSign,
    label: '시장 분석',
    exact: false,
  },
]

// 검정 사이드바 위 키보드 포커스 링. 전역 ring/50은 대비 1.61:1이라 흰색(21:1, 활성 배경 위 17.8:1)으로 바꾼다
// 근거: docs/design-review/l-1/02-designer.md 3·4.4절
const FOCUS_RING =
  'outline-none focus-visible:ring-2 focus-visible:ring-sidebar-foreground'

interface SidebarBodyProps {
  isOpen: boolean
  toggleButton: React.ReactNode
  onNavigate?: () => void
}

/** 데스크톱 사이드바와 모바일 드로어가 함께 쓰는 메뉴 본문 */
function SidebarBody({ isOpen, toggleButton, onNavigate }: SidebarBodyProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [isSigningOut, setIsSigningOut] = useState(false)
  // 게스트는 로그아웃하면 같은 계정을 다시 열 수 없어 한 번 확인한다(일반 계정은 바로 로그아웃)
  const { session } = useRouteContext({ from: '/_authenticated' })
  const { isGuest } = titleDisplay(session.user)
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true)
      const { error } = await authClient.signOut()

      if (error) throw error

      queryClient.clear()
      navigate({ to: '/login' })
    } catch (error) {
      console.error(error)

      setIsSigningOut(false)
      showToast.error('로그아웃에 실패했습니다. 다시 시도해 주세요.')
    }
  }

  const logoutButton = (onClick: (() => void) | undefined) => (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label="로그아웃"
      className={twMerge(
        'text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent',
        FOCUS_RING,
        isOpen ? 'ml-auto' : 'mx-auto',
      )}
      disabled={isSigningOut}
      onClick={onClick}
    >
      <LogOutIcon className="size-5" />
    </Button>
  )

  const isActive = (to: string, exact: boolean) => {
    if (exact) return pathname === to
    return pathname.startsWith(to)
  }

  return (
    <>
      {/* 헤더 */}
      <div
        className={twMerge(
          'flex h-fit items-center mb-8 px-4',
          // 접힌 상태(폭 64px)에서는 마크와 펼치기 버튼이 한 줄에 안 들어가 위아래로 쌓는다
          isOpen ? 'justify-between' : 'flex-col justify-center gap-3',
        )}
      >
        <Link
          to="/"
          onClick={onNavigate}
          className={twMerge(
            'flex min-w-0 items-center gap-2 rounded-sm text-sm font-semibold text-sidebar-foreground tracking-tight',
            FOCUS_RING,
          )}
        >
          <BrandMark className="size-6" />
          {isOpen ? (
            <span className="truncate">Portfolio Visualizer</span>
          ) : (
            <span className="sr-only">Portfolio Visualizer</span>
          )}
        </Link>
        {toggleButton}
      </div>

      {/* 네비게이션 */}
      <nav className="flex flex-col gap-1 px-2">
        {NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => {
          const active = isActive(to, exact)
          const link = (
            <Link
              key={to}
              to={to}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={twMerge(
                'relative flex h-11 items-center gap-3 px-3 rounded-lg text-sm font-medium transition-colors',
                FOCUS_RING,
                active
                  ? 'bg-sidebar-accent text-sidebar-foreground'
                  : 'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                !isOpen && 'justify-center px-0',
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 bg-primary rounded-full" />
              )}
              <Icon className="size-5 shrink-0" />
              {isOpen ? (
                <span>{label}</span>
              ) : (
                <span className="sr-only">{label}</span>
              )}
            </Link>
          )
          // 접힌 상태에서는 링크 자체를 툴팁 트리거로 써서 마우스·키보드 포커스 모두에서 이름이 뜨게 한다
          if (isOpen) return link
          return (
            <Tooltip key={to}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{label}</TooltipContent>
            </Tooltip>
          )
        })}
      </nav>

      {/* 하단: 처리방침 링크(펼쳤을 때만) + 로그아웃 */}
      <div
        className={twMerge(
          'mt-auto flex items-center gap-2',
          isOpen ? 'px-4 pr-2' : 'justify-center',
        )}
      >
        {isOpen && (
          <Link
            to="/privacy"
            onClick={onNavigate}
            className={twMerge(
              'rounded-sm text-xs text-sidebar-foreground/60 hover:text-sidebar-foreground',
              FOCUS_RING,
            )}
          >
            개인정보 처리방침
          </Link>
        )}
        {isGuest ? (
          <Dialog>
            <DialogTrigger asChild>{logoutButton(undefined)}</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>게스트 계정에서 로그아웃할까요?</DialogTitle>
                <DialogDescription>
                  로그아웃하면 이 게스트 계정과 저장한 포트폴리오를 다시 열 수
                  없습니다. 계속 쓰려면 로그아웃하지 말고 창을 닫아 주세요.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">취소</Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  disabled={isSigningOut}
                  onClick={handleSignOut}
                >
                  로그아웃
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : (
          logoutButton(handleSignOut)
        )}
      </div>
    </>
  )
}

const ICON_BUTTON_CLASS = twMerge(
  'shrink-0 hover:bg-sidebar-accent text-sidebar-foreground/70 hover:text-sidebar-foreground',
  FOCUS_RING,
)

function Gnb() {
  const [isOpen, setIsOpen] = useState(true)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  const handleToggleSidebar = () => setIsOpen(!isOpen)
  const closeDrawer = () => setIsDrawerOpen(false)

  return (
    <>
      {/* 데스크톱(md 이상): 접고 펼 수 있는 고정 사이드바 */}
      <div
        id="sidebar"
        className={twMerge(
          'hidden md:flex flex-col h-full shrink-0 bg-sidebar text-sidebar-foreground py-4 transition-all duration-200',
          isOpen ? 'w-64' : 'w-16',
        )}
      >
        <SidebarBody
          isOpen={isOpen}
          toggleButton={
            <Button
              onClick={handleToggleSidebar}
              variant="ghost"
              size="icon-sm"
              aria-label={isOpen ? '사이드바 접기' : '사이드바 펼치기'}
              aria-expanded={isOpen}
              aria-controls="sidebar"
              className={ICON_BUTTON_CLASS}
            >
              {isOpen ? (
                <PanelLeftClose className="size-5" />
              ) : (
                <PanelLeftOpen className="size-5" />
              )}
            </Button>
          }
        />
      </div>

      {/* 모바일(md 미만): 상단 바 + 왼쪽 드로어 */}
      <Dialog open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
        <header className="flex md:hidden h-14 shrink-0 items-center gap-2 px-2 bg-sidebar text-sidebar-foreground">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="메뉴 열기"
            className={ICON_BUTTON_CLASS}
            onClick={() => setIsDrawerOpen(true)}
          >
            <MenuIcon className="size-5" />
          </Button>
          <Link
            to="/"
            className={twMerge(
              'flex min-w-0 items-center gap-2 rounded-sm text-sm font-semibold text-sidebar-foreground tracking-tight',
              FOCUS_RING,
            )}
          >
            <BrandMark className="size-6" />
            <span className="truncate">Portfolio Visualizer</span>
          </Link>
        </header>
        <DialogPortal>
          <DialogOverlay className="md:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 flex md:hidden w-64 max-w-[80vw] flex-col bg-sidebar text-sidebar-foreground py-4 outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-left data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left"
          >
            <DialogTitle className="sr-only">메뉴</DialogTitle>
            <SidebarBody
              isOpen
              onNavigate={closeDrawer}
              toggleButton={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="메뉴 닫기"
                  className={ICON_BUTTON_CLASS}
                  onClick={closeDrawer}
                >
                  <XIcon className="size-5" />
                </Button>
              }
            />
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>
    </>
  )
}

export default Gnb
