import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'

import { useSession } from '#/lib/session'
import { cn } from '#/lib/utils'

const linkClass =
  'rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:text-emerald-200 dark:hover:bg-emerald-900/40'

const desktopLinkClass =
  'rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-900 dark:text-emerald-300 dark:hover:text-emerald-100'

const getStartedClass =
  'rounded-lg bg-linear-to-r from-emerald-600 to-teal-500 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-600/30 transition-opacity hover:opacity-90'

export function SiteHeader() {
  const { data: user } = useSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const isAuthenticated = Boolean(user)

  const navigationLinks = [
    { to: '/', label: 'Home' },
    { to: '/contact', label: 'Contact' },
    { to: '/onboard-chama', label: 'Onboard Chama' },
    isAuthenticated
      ? ({ to: '/dashboard', label: 'Dashboard' } as const)
      : ({ to: '/sign-in', label: 'Login' } as const),
  ] as const

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-emerald-900 focus:shadow-lg dark:focus:bg-emerald-950 dark:focus:text-emerald-100"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-emerald-100/70 bg-white/70 backdrop-blur-sm dark:border-emerald-900/40 dark:bg-black/40">
        <div className="w-full px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <Link to="/" className="text-xl font-extrabold tracking-tight">
              ChamaConnect
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-3 md:flex"
            >
              {navigationLinks.map((link) => (
                <Link key={link.to} to={link.to} className={desktopLinkClass}>
                  {link.label}
                </Link>
              ))}

              {!isAuthenticated && (
                <Link to="/sign-up" className={getStartedClass}>
                  Get Started
                </Link>
              )}
            </nav>

            <button
              type="button"
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-site-navigation"
              className="rounded-md p-2 text-emerald-900 hover:bg-emerald-100 md:hidden dark:text-emerald-200 dark:hover:bg-emerald-900/40"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </button>
          </div>

          <div
            id="mobile-site-navigation"
            inert={!menuOpen}
            className={cn(
              'grid transition-all md:hidden',
              menuOpen ? 'grid-rows-[1fr] pt-4' : 'grid-rows-[0fr]',
            )}
          >
            <div className="overflow-hidden">
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-2 pb-1"
              >
                {navigationLinks.map((link) => (
                  <Link
                    key={`mobile-${link.to}`}
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className={linkClass}
                  >
                    {link.label}
                  </Link>
                ))}
                {!isAuthenticated && (
                  <Link
                    to="/sign-up"
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      linkClass,
                      'bg-linear-to-r px-4 hover:text-white dark:hover:text-white',
                    )}
                  >
                    Get Started
                  </Link>
                )}
              </nav>
            </div>
          </div>
        </div>
      </header>
    </>
  )
}
