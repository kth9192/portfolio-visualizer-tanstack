import { authClient } from '#/lib/auth-client'
import { Link, useNavigate } from '@tanstack/react-router'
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

function Gnb() {
  const [isOpen, setIsOpen] = useState(true)
  const navigate = useNavigate()

  const handleToggleSidebar = () => {
    setIsOpen(!isOpen)
  }

  const handleSignOut = async () => {
    await authClient.signOut()
    navigate({ to: '/login' })
  }

  return (
    <div
      id="sidebar"
      className={twMerge(
        'flex flex-col h-full bg-sidebar text-sidebar-foreground py-4 transition-all',
        isOpen ? 'w-80' : 'w-20',
      )}
    >
      <div className="flex h-fit justify-between items-center mb-10 px-4 py-2">
        {isOpen && (
          <Link to="/" className="text-xl font-bold text-white">
            Portfolio Visualizer
          </Link>
        )}

        <Button
          onClick={handleToggleSidebar}
          variant={'ghost'}
          className={twMerge(
            'my-auto size-8 p-0 has-[>svg]:px-0 cursor-pointer hover:bg-sidebar-accent hover:text-sidebar-foreground',
            !isOpen && 'mx-auto',
          )}
        >
          {isOpen ? (
            <PanelLeftClose className="size-6" />
          ) : (
            <PanelLeftOpen className="size-6" />
          )}
        </Button>
      </div>

      <nav className={'flex flex-col gap-2 font-semibold px-2'}>
        <Link
          to="/"
          className={twMerge(
            'flex w-full h-fit items-center gap-2 p-2 rounded-lg hover:bg-sidebar-accent cursor-pointer',
            !isOpen && 'justify-center',
          )}
        >
          <CustomTooltip content={<p>Home</p>} disable={isOpen}>
            <div className="flex items-center gap-2 cursor-pointer">
              <Home />
              <div className={twMerge(!isOpen && 'sr-only')}>Home</div>
            </div>
          </CustomTooltip>
        </Link>

        <Link
          to="/portfolio"
          className={twMerge(
            'flex w-full h-fit items-center gap-2 px-2 py-2 rounded-lg hover:bg-sidebar-accent cursor-pointer',
            !isOpen && 'justify-center',
          )}
        >
          <CustomTooltip content={<p>포트폴리오</p>} disable={isOpen}>
            <div className="flex items-center gap-2 cursor-pointer">
              <FlaskConical />
              <div className={twMerge(!isOpen && 'sr-only')}>포트폴리오</div>
            </div>
          </CustomTooltip>
        </Link>

        <Link
          to={'/market'}
          className={twMerge(
            'flex w-full h-fit items-center gap-2 px-2 py-2 rounded-lg hover:bg-sidebar-accent cursor-pointer',
            !isOpen && 'justify-center',
          )}
        >
          <CustomTooltip content={<p>시장분석</p>} disable={isOpen}>
            <div className="flex items-center gap-2 cursor-pointer">
              <BadgeDollarSign />
              <div className={twMerge(!isOpen && 'sr-only')}>시장분석</div>
            </div>
          </CustomTooltip>
        </Link>
      </nav>
      <Button
        type="button"
        variant={'ghost'}
        className={twMerge(
          'mt-auto size-8 p-0 has-[>svg]:px-0 cursor-pointer hover:bg-sidebar-accent hover:text-sidebar-foreground',
          isOpen ? 'ml-auto mr-4' : 'mx-auto',
        )}
        onClick={handleSignOut}
      >
        <LogOutIcon />
      </Button>
    </div>
  )
}

export default Gnb
