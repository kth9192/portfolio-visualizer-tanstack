import { authClient } from '#/lib/auth-client'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import {
  BadgeDollarSign,
  FlaskConical,
  Home,
  LogOutIcon,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { useState } from 'react'
import { twMerge } from 'tailwind-merge'
import CustomTooltip from './tooltip/customTooltip'
import { Button } from './ui/button'

const NAV_ITEMS = [
  { to: '/' as const, icon: Home, label: 'Home', exact: true },
  { to: '/portfolio' as const, icon: FlaskConical, label: '포트폴리오', exact: false },
  { to: '/market' as const, icon: BadgeDollarSign, label: '시장분석', exact: false },
]

function Gnb() {
  const [isOpen, setIsOpen] = useState(true)
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  const handleToggleSidebar = () => setIsOpen(!isOpen)

  const handleSignOut = async () => {
    await authClient.signOut()
    navigate({ to: '/login' })
  }

  const isActive = (to: string, exact: boolean) => {
    if (exact) return pathname === to
    return pathname.startsWith(to)
  }

  return (
    <div
      id="sidebar"
      className={twMerge(
        'flex flex-col h-full bg-sidebar text-sidebar-foreground py-4 transition-all duration-200',
        isOpen ? 'w-64' : 'w-16',
      )}
    >
      {/* 헤더 */}
      <div className={twMerge(
        'flex h-fit items-center mb-8 px-4',
        isOpen ? 'justify-between' : 'justify-center',
      )}>
        {isOpen && (
          <Link to="/" className="text-sm font-semibold text-sidebar-foreground tracking-tight truncate">
            Portfolio Visualizer
          </Link>
        )}
        <Button
          onClick={handleToggleSidebar}
          variant="ghost"
          size="icon-sm"
          className="shrink-0 hover:bg-sidebar-accent text-sidebar-foreground/70 hover:text-sidebar-foreground"
        >
          {isOpen ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
        </Button>
      </div>

      {/* 네비게이션 */}
      <nav className="flex flex-col gap-1 px-2">
        {NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => {
          const active = isActive(to, exact)
          return (
            <Link
              key={to}
              to={to}
              className={twMerge(
                'relative flex h-11 items-center gap-3 px-3 rounded-lg text-sm font-medium transition-colors',
                active
                  ? 'bg-sidebar-accent text-sidebar-foreground'
                  : 'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                !isOpen && 'justify-center px-0',
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 bg-primary rounded-full" />
              )}
              <CustomTooltip content={<p>{label}</p>} disable={isOpen}>
                <div className={twMerge('flex items-center gap-3', !isOpen && 'justify-center')}>
                  <Icon className="size-5 shrink-0" />
                  {isOpen && <span>{label}</span>}
                </div>
              </CustomTooltip>
            </Link>
          )
        })}
      </nav>

      {/* 로그아웃 */}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className={twMerge(
          'mt-auto text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent',
          isOpen ? 'ml-auto mr-2' : 'mx-auto',
        )}
        onClick={handleSignOut}
      >
        <LogOutIcon className="size-5" />
      </Button>
    </div>
  )
}

export default Gnb
