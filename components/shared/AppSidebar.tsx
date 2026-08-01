'use client'

// components/shared/AppSidebar.tsx
// Left sidebar for all authenticated routes.
//
// Layout:
//   Full viewport height, position: fixed, left: 0, top: 0
//   Background: --noea-ink-surface (#1F212B)
//   1px right border: rgba(243,238,228,0.08)
//
// Widths:
//   Desktop (≥1024px): 260px
//   Tablet (768–1023px): 220px
//   Mobile (<768px): 64px icon-only rail, expandable via toggle
//
// Sections (top → bottom):
//   1. Logo area (72px height)
//   2. "+ New Project" button
//   3. "Recent" label + scrollable project list
//   4. Account row (pinned bottom)

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { PlusIcon, LayoutDashboard, Clock, User, Settings, ChevronRight, ChevronLeft, LogOut } from 'lucide-react'
import { signout } from '@/app/actions/auth'
import type { Database } from '@/types/database.types'

type ProjectRow = Database['public']['Tables']['projects']['Row']

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface AppSidebarProps {
  email:    string
  projects: (ProjectRow & { thumbnailUrl?: string | null })[]
}

// ─────────────────────────────────────────────────────────────────────────────
// Nav items
// ─────────────────────────────────────────────────────────────────────────────

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/history',   label: 'History',   Icon: Clock           },
  { href: '/profile',   label: 'Profile',   Icon: User            },
  { href: '/settings',  label: 'Settings',  Icon: Settings        },
]

// ─────────────────────────────────────────────────────────────────────────────
// Status dot color
// ─────────────────────────────────────────────────────────────────────────────

function statusDotColor(status: string): string {
  if (status === 'completed') return '#4F7A6C'   // Verdigris
  return 'rgba(243,238,228,0.40)'                // Bone 40%
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function AppSidebar({ email, projects }: AppSidebarProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)   // mobile rail collapse
  const [isMobile, setIsMobile]   = useState(false)

  // Detect <768px breakpoint
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    setIsMobile(mq.matches)
    if (mq.matches) setCollapsed(true)
    const handler = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches)
      if (e.matches) setCollapsed(true)
      else           setCollapsed(false)
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // On tablet, auto-expand
  useEffect(() => {
    if (!isMobile) setCollapsed(false)
  }, [isMobile])

  const initials = (email.charAt(0) ?? 'U').toUpperCase()
  const isCollapsed = isMobile && collapsed

  // ── Width ─────────────────────────────────────────────────────────────────
  // Set via CSS variables so the offset wrapper can read the same value.
  // 260px desktop (≥1024), 220px tablet (768–1023), 64px mobile/collapsed.
  const sidebarWidth = isCollapsed ? '64px' : undefined  // CSS handles ≥768

  function isActive(href: string) {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  return (
    <aside
      data-collapsed={isCollapsed ? 'true' : 'false'}
      style={{
        position:      'fixed',
        top:           0,
        left:          0,
        height:        '100vh',
        zIndex:        40,
        background:    'var(--noea-ink-surface)',
        borderRight:   '1px solid rgba(243,238,228,0.08)',
        display:       'flex',
        flexDirection: 'column',
        overflowX:     'hidden',
        // Width handled by CSS class + override for collapsed state
        width:         sidebarWidth,
        transition:    'width 220ms ease',
      }}
      className="noea-sidebar"
    >

      {/* ── 1. Logo area (72px) ─────────────────────────────────────────── */}
      <div style={{
        height:         '72px',
        flexShrink:     0,
        display:        'flex',
        alignItems:     'center',
        justifyContent: isCollapsed ? 'center' : 'space-between',
        padding:        isCollapsed ? '0' : '0 16px',
        borderBottom:   '1px solid rgba(243,238,228,0.06)',
      }}>
        {/* Expanded: wordmark static logo, 40px */}
        {!isCollapsed && (
          <Link href="/dashboard" aria-label="NOEA — dashboard" style={{ display: 'flex', alignItems: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="NOEA" style={{ height: '100px', width: 'auto', display: 'block' }} />
          </Link>
        )}

        {/* Collapsed: circle mark only (compact), 28px */}
        {isCollapsed && (
          <Link href="/dashboard" aria-label="NOEA — dashboard">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-circle.png" alt="" style={{ height: '28px', width: '28px', display: 'block', opacity: 0.9, objectFit: 'contain' }} />
          </Link>
        )}

        {/* Collapse toggle — mobile only */}
        {isMobile && (
          <button
            onClick={() => setCollapsed(v => !v)}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              position:       isCollapsed ? 'absolute' : 'static',
              right:          isCollapsed ? '-16px' : undefined,
              top:            isCollapsed ? '72px' : undefined,
              transform:      isCollapsed ? 'translateY(-50%)' : undefined,
              width:          '28px',
              height:         '28px',
              borderRadius:   '50%',
              background:     'var(--noea-ink-surface)',
              border:         '1px solid rgba(243,238,228,0.12)',
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'center',
              cursor:         'pointer',
              color:          'rgba(243,238,228,0.60)',
              zIndex:         10,
              flexShrink:     0,
            }}
          >
            {isCollapsed
              ? <ChevronRight size={14} />
              : <ChevronLeft  size={14} />
            }
          </button>
        )}
      </div>

      {/* ── 2. New Project button ────────────────────────────────────────── */}
      <div style={{ padding: isCollapsed ? '12px 8px' : '12px 16px', flexShrink: 0 }}>
        <Link
          href="/workspace"
          style={{
            display:         'flex',
            alignItems:      'center',
            justifyContent:  isCollapsed ? 'center' : 'flex-start',
            gap:             '8px',
            height:          '40px',
            width:           '100%',
            background:      'var(--noea-verdigris)',
            color:           '#FFFFFF',
            fontFamily:      'var(--font-body)',
            fontSize:        '14px',
            fontWeight:      500,
            borderRadius:    '8px',
            textDecoration:  'none',
            paddingLeft:     isCollapsed ? '0' : '12px',
            paddingRight:    isCollapsed ? '0' : '12px',
            transition:      'background 180ms ease',
            whiteSpace:      'nowrap',
            overflow:        'hidden',
          }}
          className="noea-sidebar-new-btn"
        >
          <PlusIcon size={16} style={{ flexShrink: 0 }} />
          {!isCollapsed && <span>New project</span>}
        </Link>
      </div>

      {/* ── 3. Nav links ─────────────────────────────────────────────────── */}
      <nav style={{ padding: isCollapsed ? '4px 8px' : '4px 8px', flexShrink: 0 }}>
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(href)
          return (
            <Link
              key={href}
              href={href}
              title={isCollapsed ? label : undefined}
              style={{
                display:        'flex',
                alignItems:     'center',
                justifyContent: isCollapsed ? 'center' : 'flex-start',
                gap:            '10px',
                height:         '36px',
                padding:        isCollapsed ? '0' : '0 8px',
                borderRadius:   '6px',
                textDecoration: 'none',
                fontFamily:     'var(--font-body)',
                fontSize:       '14px',
                fontWeight:     active ? 500 : 400,
                color:          active
                  ? 'var(--noea-ink-text)'
                  : 'rgba(243,238,228,0.55)',
                background:     active ? 'rgba(243,238,228,0.07)' : 'transparent',
                transition:     'background 150ms ease, color 150ms ease',
                marginBottom:   '2px',
                whiteSpace:     'nowrap',
                overflow:       'hidden',
              }}
              className="noea-sidebar-navlink"
            >
              <Icon size={16} style={{ flexShrink: 0 }} />
              {!isCollapsed && <span>{label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* ── 4. Recent label + project list ──────────────────────────────── */}
      {!isCollapsed && (
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', marginTop: '8px' }}>
          <p style={{
            fontFamily:    'var(--font-utility)',
            fontSize:      '11px',
            fontWeight:    500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color:         'rgba(243,238,228,0.50)',
            padding:       '0 16px',
            marginBottom:  '4px',
            flexShrink:    0,
          }}>
            Recent
          </p>

          <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px' }}>
            {projects.length === 0 && (
              <p style={{
                fontFamily: 'var(--font-body)',
                fontSize:   '12px',
                color:      'rgba(243,238,228,0.30)',
                padding:    '8px 8px',
              }}>
                No projects yet
              </p>
            )}
            {projects.map(project => (
              <Link
                key={project.id}
                href={`/project/${project.id}`}
                style={{
                  display:        'flex',
                  alignItems:     'center',
                  gap:            '10px',
                  height:         '40px',
                  padding:        '0 8px',
                  borderRadius:   '6px',
                  textDecoration: 'none',
                  transition:     'background 150ms ease',
                }}
                className="noea-sidebar-project-row"
              >
                {/* Thumbnail 32×32 */}
                <div style={{
                  width:          '32px',
                  height:         '32px',
                  borderRadius:   '4px',
                  flexShrink:     0,
                  overflow:       'hidden',
                  background:     'var(--noea-ink)',
                }}>
                  {project.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.thumbnailUrl}
                      alt=""
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: '12px', color: 'rgba(243,238,228,0.20)', fontWeight: 700 }}>✦</span>
                    </div>
                  )}
                </div>

                {/* Project name */}
                <span style={{
                  fontFamily:   'var(--font-body)',
                  fontSize:     '13px',
                  color:        'rgba(243,238,228,0.75)',
                  flex:         1,
                  overflow:     'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace:   'nowrap',
                }}>
                  {project.title}
                </span>

                {/* Status dot */}
                <span style={{
                  width:        '6px',
                  height:       '6px',
                  borderRadius: '50%',
                  flexShrink:   0,
                  background:   statusDotColor(project.status),
                }} />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Collapsed: show project dots as tiny thumbnails */}
      {isCollapsed && projects.length > 0 && (
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', padding: '4px 0' }}>
          {projects.slice(0, 8).map(project => (
            <Link
              key={project.id}
              href={`/project/${project.id}`}
              title={project.title}
              style={{
                width:          '32px',
                height:         '32px',
                borderRadius:   '6px',
                overflow:       'hidden',
                background:     'var(--noea-ink)',
                display:        'block',
                flexShrink:     0,
              }}
            >
              {project.thumbnailUrl
                ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={project.thumbnailUrl} alt={project.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )
                : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: '10px', color: 'rgba(243,238,228,0.20)', fontWeight: 700 }}>✦</span>
                  </div>
                )
              }
            </Link>
          ))}
        </div>
      )}

      {/* ── 5. Account row (pinned bottom) ─────────────────────────────── */}
      <div style={{
        flexShrink:   0,
        borderTop:    '1px solid rgba(243,238,228,0.06)',
        padding:      isCollapsed ? '12px 8px' : '12px 16px',
      }}>
        {isCollapsed ? (
          /* Collapsed: just avatar */
          <Link
            href="/settings"
            title={email}
            style={{
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
            }}
          >
            <div style={{
              width:           '28px',
              height:          '28px',
              borderRadius:    '50%',
              background:      'var(--noea-verdigris)',
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
              fontFamily:      'var(--font-body)',
              fontSize:        '13px',
              fontWeight:      600,
              color:           '#FFFFFF',
              flexShrink:      0,
            }}>
              {initials}
            </div>
          </Link>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Avatar */}
            <Link href="/settings" title="Account settings" style={{ flexShrink: 0 }}>
              <div style={{
                width:           '28px',
                height:          '28px',
                borderRadius:    '50%',
                background:      'var(--noea-verdigris)',
                display:         'flex',
                alignItems:      'center',
                justifyContent:  'center',
                fontFamily:      'var(--font-body)',
                fontSize:        '13px',
                fontWeight:      600,
                color:           '#FFFFFF',
              }}>
                {initials}
              </div>
            </Link>

            {/* Email */}
            <span style={{
              fontFamily:   'var(--font-body)',
              fontSize:     '12px',
              color:        'rgba(243,238,228,0.55)',
              flex:         1,
              overflow:     'hidden',
              textOverflow: 'ellipsis',
              whiteSpace:   'nowrap',
            }}>
              {email}
            </span>

            {/* Sign out */}
            <form action={signout} style={{ flexShrink: 0 }}>
              <button
                type="submit"
                title="Sign out"
                style={{
                  background:  'none',
                  border:      'none',
                  cursor:      'pointer',
                  padding:     '4px',
                  borderRadius:'4px',
                  display:     'flex',
                  alignItems:  'center',
                  color:       'rgba(243,238,228,0.40)',
                }}
                className="noea-signout-btn"
              >
                <LogOut size={14} />
              </button>
            </form>
          </div>
        )}
      </div>

    </aside>
  )
}
