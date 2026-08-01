'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button, buttonVariants } from '@/components/ui/button'
import { signout } from '@/app/actions/auth'
import { cn } from '@/lib/utils'
import { PlusIcon } from 'lucide-react'

interface NavBarProps {
  email: string
}

const navLinks = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/history',   label: 'History'   },
  { href: '/profile',   label: 'Profile'   },
]

export function NavBar({ email }: NavBarProps) {
  const pathname = usePathname()

  function isActive(href: string) {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-5">

        {/* Logo */}
        <Link
          href="/dashboard"
          className="shrink-0 hover:opacity-75 transition-opacity"
          aria-label="NOEA — go to dashboard"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="NOEA"
            style={{ height: '10px', width: 'auto', display: 'block' }}
          />
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-0.5">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'relative rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                isActive(link.href)
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              )}
            >
              {link.label}
              {/* Active underline dot */}
              {isActive(link.href) && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-4 rounded-full bg-foreground" />
              )}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-2">
          {/* New Project — primary action */}
          <Link
            href="/workspace"
            className={cn(
              buttonVariants({ size: 'sm' }),
              'gap-1.5 hidden sm:inline-flex'
            )}
          >
            <PlusIcon className="h-3.5 w-3.5" />
            New Project
          </Link>

          {/* Account */}
          <span className="text-xs text-muted-foreground hidden md:block max-w-[160px] truncate">
            {email}
          </span>
          <form action={signout}>
            <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
              Sign out
            </Button>
          </form>
        </div>
      </div>
    </header>
  )
}
