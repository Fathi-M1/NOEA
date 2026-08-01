'use client'

// components/landing/EntranceObserver.tsx
// Wraps its children in an IntersectionObserver-triggered entrance animation.
// Once a child enters the viewport, it fades in + translates from Y+8px to Y0.
// The animation fires ONCE — it does not re-trigger on scroll-back.
//
// Usage:
//   <EntranceObserver>
//     <SectionLabel .../>
//     <h2>Heading</h2>
//     <p>Body copy</p>
//   </EntranceObserver>
//
// Each direct child is staggered by 60ms per sibling index.

import { useEffect, useRef, Children, cloneElement, isValidElement } from 'react'
import type { ReactNode, CSSProperties } from 'react'

interface EntranceObserverProps {
  children:   ReactNode
  /** Delay added to each child's stagger base. Default 0. */
  baseDelay?: number
}

export function EntranceObserver({ children, baseDelay = 0 }: EntranceObserverProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const items = Array.from(
      container.querySelectorAll<HTMLElement>('[data-entrance]')
    )

    if (items.length === 0) return

    // Set initial hidden state on all items immediately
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

            // Disconnect after firing — animation only triggers once
            observer.unobserve(el)
          }
        })
      },
      {
        rootMargin: '0px 0px -5% 0px',
        threshold:  0.1,
      }
    )

    items.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  // Clone each direct child to inject data-entrance + data-entrance-delay
  const staggered = Children.map(children, (child, i) => {
    if (!isValidElement(child)) return child

    const delay = baseDelay + i * 60

    // Merge into existing props
    const existingStyle = (child.props as { style?: CSSProperties }).style ?? {}

    return cloneElement(child as React.ReactElement<{
      style?: CSSProperties
      'data-entrance'?: string
      'data-entrance-delay'?: number
    }>, {
      'data-entrance':       'true',
      'data-entrance-delay': delay,
      style: {
        ...existingStyle,
        // will-change for GPU compositing
        willChange: 'opacity, transform',
      },
    })
  })

  return (
    <div ref={containerRef} style={{ display: 'contents' }}>
      {staggered}
    </div>
  )
}
