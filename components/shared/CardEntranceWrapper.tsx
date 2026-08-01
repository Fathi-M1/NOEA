'use client'

// components/shared/CardEntranceWrapper.tsx
// Client component that wires up IntersectionObserver entrance animations
// for any child elements with data-entrance="true" attributes.
// Used by Dashboard and History grids (server-rendered, client-animated).

import { useEffect, useRef } from 'react'

interface CardEntranceWrapperProps {
  children:  React.ReactNode
  className?: string
  style?:    React.CSSProperties
}

export function CardEntranceWrapper({ children, className, style }: CardEntranceWrapperProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = ref.current
    if (!container) return

    const items = Array.from(
      container.querySelectorAll<HTMLElement>('[data-entrance="true"]')
    )
    if (items.length === 0) return

    // Set initial hidden state
    items.forEach(el => {
      el.style.opacity   = '0'
      el.style.transform = 'translateY(8px)'
    })

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const el    = entry.target as HTMLElement
            const delay = Number(el.dataset.entranceDelay ?? 0)
            el.style.transition = `opacity 500ms ease-out ${delay}ms, transform 500ms ease-out ${delay}ms`
            el.style.opacity    = '1'
            el.style.transform  = 'translateY(0)'
            observer.unobserve(el)
          }
        })
      },
      { rootMargin: '0px 0px -5% 0px', threshold: 0.08 }
    )

    items.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  )
}
