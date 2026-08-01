'use client'

// components/landing/ParticleMesh.tsx
// Pulsing AI core node / particle mesh — hero background accent.
//
// Technique: HTML5 Canvas, requestAnimationFrame, GPU-composited via
// `will-change: transform` + `mix-blend-mode: screen` on the wrapper.
//
// Behaviour:
//   - 48 nodes placed at seeded positions (no Math.random at render time —
//     positions are seeded once on mount so they're stable per session).
//   - Nodes drift with subtle sinusoidal velocity (each has its own phase
//     offset so movement is organic, not synchronized).
//   - Edges drawn between nodes within CONNECTION_RADIUS px; line opacity
//     scales 0→1 as distance closes from CONNECTION_RADIUS → CORE_RADIUS.
//   - Node glow: radialGradient, Verdigris at low opacity, larger for
//     "hub" nodes (those with ≥ 3 connections at any moment).
//   - Canvas fills its container. Resizes via ResizeObserver.
//   - Mounts/unmounts cleanly — no leaked rAF handles or observers.
//   - Respects prefers-reduced-motion: if set, renders a static frame only.

import { useEffect, useRef } from 'react'

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const NODE_COUNT        = 24
const CONNECTION_RADIUS = 180    // px — max distance for an edge
const BASE_SPEED        = 0.18   // px per frame at 60fps
const NODE_RADIUS       = 2.0    // dot size
const HUB_RADIUS        = 3.5    // dot size when node is a hub
const GLOW_SPREAD       = 18     // radialGradient outer radius
const HUB_GLOW_SPREAD   = 38

// Verdigris #4F7A6C broken into rgb for canvas
const VR = 79, VG = 122, VB = 108

// Seed-based pseudo-random (mulberry32) — deterministic, same output every mount
function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface Node {
  x:    number
  y:    number
  // sinusoidal drift phase offsets — each axis independent
  phaseX:    number
  phaseY:    number
  // how much of BASE_SPEED this node uses (0.5–1.5)
  speedMult: number
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function ParticleMesh() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Respect reduced-motion preference
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let W = 0
    let H = 0
    let nodes: Node[] = []

    function initNodes(w: number, h: number) {
      // Jittered 6×4 grid — 24 cells, one node per cell.
      // Distributes nodes evenly across the canvas; avoids clustering
      // seen with purely random placement.
      const rand   = mulberry32(0xDEADBEEF)
      const COLS   = 6
      const ROWS   = 4
      const cellW  = w / COLS
      const cellH  = h / ROWS
      nodes = []
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          nodes.push({
            x:         cellW * col + rand() * cellW,
            y:         cellH * row + rand() * cellH,
            phaseX:    rand() * Math.PI * 2,
            phaseY:    rand() * Math.PI * 2,
            speedMult: 0.5 + rand(),
          })
        }
      }
    }

    function resize() {
      const dpr  = window.devicePixelRatio || 1
      const rect = canvas!.getBoundingClientRect()
      W = rect.width
      H = rect.height
      canvas!.width  = Math.round(W * dpr)
      canvas!.height = Math.round(H * dpr)
      ctx!.resetTransform()
      ctx!.scale(dpr, dpr)
      if (nodes.length === 0) initNodes(W, H)
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()

    let frame = 0
    let rafId = 0

    function draw() {
      if (!ctx || W === 0 || H === 0) {
        rafId = requestAnimationFrame(draw)
        return
      }

      ctx.clearRect(0, 0, W, H)

      const t = frame / 60   // time in seconds

      // ── Update positions (sinusoidal drift) ──────────────────────────────
      if (!prefersReduced) {
        const margin = 30
        for (const n of nodes) {
          n.x += Math.sin(t * 0.4 + n.phaseX) * BASE_SPEED * n.speedMult
          n.y += Math.cos(t * 0.3 + n.phaseY) * BASE_SPEED * n.speedMult
          // Soft wrap at edges
          if (n.x < -margin)    n.x = W + margin
          if (n.x > W + margin) n.x = -margin
          if (n.y < -margin)    n.y = H + margin
          if (n.y > H + margin) n.y = -margin
        }
        frame++
      }

      // ── Count connections per node (hub detection) ───────────────────────
      const count = nodes.length
      const connections = new Uint8Array(count)
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          const dx = nodes[i].x - nodes[j].x
          const dy = nodes[i].y - nodes[j].y
          if (dx * dx + dy * dy < CONNECTION_RADIUS * CONNECTION_RADIUS) {
            connections[i]++
            connections[j]++
          }
        }
      }

      // ── Draw edges ───────────────────────────────────────────────────────
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          const dx   = nodes[i].x - nodes[j].x
          const dy   = nodes[i].y - nodes[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist >= CONNECTION_RADIUS) continue

          const falloff = 1 - dist / CONNECTION_RADIUS
          const alpha   = Math.pow(falloff, 1.8) * 0.35

          ctx.beginPath()
          ctx.moveTo(nodes[i].x, nodes[i].y)
          ctx.lineTo(nodes[j].x, nodes[j].y)
          ctx.strokeStyle = `rgba(${VR},${VG},${VB},${alpha.toFixed(3)})`
          ctx.lineWidth   = 0.8
          ctx.stroke()
        }
      }

      // ── Draw nodes + glow ────────────────────────────────────────────────
      for (let i = 0; i < count; i++) {
        const n        = nodes[i]
        const isHub    = connections[i] >= 3
        const dotR     = isHub ? HUB_RADIUS   : NODE_RADIUS
        const glowR    = isHub ? HUB_GLOW_SPREAD : GLOW_SPREAD
        const dotAlpha = isHub ? 0.80 : 0.50

        // Ambient glow
        const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, glowR)
        grad.addColorStop(0,   `rgba(${VR},${VG},${VB},${isHub ? 0.22 : 0.10})`)
        grad.addColorStop(0.4, `rgba(${VR},${VG},${VB},${isHub ? 0.06 : 0.02})`)
        grad.addColorStop(1,   `rgba(${VR},${VG},${VB},0)`)
        ctx.beginPath()
        ctx.arc(n.x, n.y, glowR, 0, Math.PI * 2)
        ctx.fillStyle = grad
        ctx.fill()

        // Core dot
        ctx.beginPath()
        ctx.arc(n.x, n.y, dotR, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${VR},${VG},${VB},${dotAlpha})`
        ctx.fill()
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw)
      }
    }

    if (prefersReduced) {
      draw()
    } else {
      rafId = requestAnimationFrame(draw)
    }

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position:      'absolute',
        inset:         0,
        width:         '100%',
        height:        '100%',
        display:       'block',
        pointerEvents: 'none',
        // screen blend: Verdigris glow reads as luminous light against Ink dark
        mixBlendMode:  'screen',
        willChange:    'transform',
      }}
    />
  )
}
