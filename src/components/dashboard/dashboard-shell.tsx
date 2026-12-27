import { useState } from 'react'
import { Link, useLocation, useRouter } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import {
  ChartNoAxesCombined,
  Home,
  LogOut,
  Menu,
  PiggyBank,
  UserCircle,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'

import { ActiveChamaProvider } from '#/components/dashboard/active-chama-provider'
import { ChamaSwitcher } from '#/components/dashboard/chama-switcher'
import { authClient } from '#/lib/auth-client'
import { getErrorMessage } from '#/lib/errors'
import { displayNameFor, useSession } from '#/lib/session'
import { cn } from '#/lib/utils'
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from '@/components/ui/sheet'

const navigationItems = [
  { to: '/dashboard', label: 'Overview', icon: Home },
  { to: '/dashboard/members', label: 'Members', icon: Users },
  { to: '/dashboard/contributions', label: 'Contributions', icon: PiggyBank },
  {
    to: '/dashboard/onboard-chama',
    label: 'Onboarding',
    icon: ChartNoAxesCombined,
  },
  { to: '/dashboard/profile', label: 'Profile', icon: UserCircle },
] as const

function SidebarNav({ onItemClick }: { onItemClick?: () => void }) {
  const { pathname } = useLocation()

  return (
    <nav aria-label="Dashboard navigation" className="flex flex-col gap-1">
      {navigationItems.map((item) => {
        const isActive =
          item.to === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(item.to)

        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onItemClick}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
              isActive
                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100'
                : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900',
            )}
          >
            <item.icon className="size-4" />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

function SidebarContent({
  onItemClick,
  onLogout,
  isLoggingOut,
}: {
  onItemClick?: () => void
  onLogout: () => void
  isLoggingOut: boolean
}) {
  return (
    <>
      <div className="mb-10 flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
            ChamaConnect
          </p>
          <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        </div>
      </div>

      <SidebarNav onItemClick={onItemClick} />

      <div className="mt-auto flex flex-col gap-4 pt-4">
        <div className="flex-1" />
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center justify-between rounded-lg bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50 dark:bg-red-950/20 dark:text-red-300"
        >
          <span>{isLoggingOut ? 'Signing out...' : 'Sign out'}</span>
          <LogOut className="size-4" />
        </button>
      </div>
    </>
  )
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data: user } = useSession()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const displayName = displayNameFor(user)
  const firstName = displayName.split(' ')[0]

  const handleLogout = async () => {
    setIsLoggingOut(true)

    try {
      const { error } = await authClient.signOut()
      if (error) {
        toast.error(getErrorMessage(error, 'Could not sign out'))
        return
      }

      setSidebarOpen(false)
      await queryClient.cancelQueries()
      toast.success('Signed out successfully')
      await router.navigate({ to: '/sign-in' })
      // Clear cached private data only after dashboard observers unmount so
      // they cannot refetch authenticated queries without a session.
      queryClient.clear()
    } catch {
      toast.error('Could not sign out', {
        description: 'Please try again.',
      })
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <ActiveChamaProvider>
      <div className="min-h-screen bg-white dark:bg-zinc-950">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-zinc-900 focus:shadow-lg dark:focus:bg-zinc-900 dark:focus:text-zinc-100"
        >
          Skip to main content
        </a>
        <div className="flex h-screen w-full overflow-hidden">
          <aside className="hidden md:flex md:w-72 md:flex-col md:border-r md:border-zinc-200 md:bg-white/95 md:p-5 md:dark:border-zinc-800 md:dark:bg-zinc-950/95">
            <SidebarContent
              onLogout={() => void handleLogout()}
              isLoggingOut={isLoggingOut}
            />
          </aside>

          <div className="flex min-h-screen flex-1 flex-col overflow-hidden">
            <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-zinc-200/70 bg-white/80 px-4 backdrop-blur-sm md:px-6 dark:border-zinc-800 dark:bg-zinc-950/70">
              <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
                <SheetTrigger
                  render={
                    <button
                      type="button"
                      aria-label="Open menu"
                      className="rounded-md p-2 text-zinc-700 hover:bg-zinc-100 md:hidden dark:text-zinc-300 dark:hover:bg-zinc-900"
                    >
                      <Menu className="size-5" />
                    </button>
                  }
                />
                <SheetContent side="left" className="w-72 p-5">
                  <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                  <div className="flex h-full flex-col">
                    <SidebarContent
                      onItemClick={() => setSidebarOpen(false)}
                      onLogout={() => void handleLogout()}
                      isLoggingOut={isLoggingOut}
                    />
                  </div>
                </SheetContent>
              </Sheet>

              <div className="flex flex-1 items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    Hey, {firstName}
                  </p>
                  <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                    Welcome back to your dashboard
                  </p>
                </div>
                <ChamaSwitcher className="max-w-[55%] shrink-0 sm:max-w-xs" />
              </div>
            </header>

            <main
              id="main-content"
              tabIndex={-1}
              className="flex-1 overflow-y-auto p-4 focus:outline-none md:p-6"
            >
              {children}
            </main>
          </div>
        </div>
      </div>
    </ActiveChamaProvider>
  )
}
