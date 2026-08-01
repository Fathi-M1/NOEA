// components/landing/ApertureMark.tsx
// Placeholder aperture mark — 5 sharp geometric blades in pentagon rotation
// around a small pointed central opening.
//
// PLACEHOLDER: when the final brand asset is ready, replace the SVG contents
// inside this component. All sizing, placement, and animation at every call
// site remains unchanged — swap here only.
//
// Spec: 5 blades, 72° rotation, small central pentagon opening.
// Flat, single Verdigris color. No gradients, no shadows, no textures.
//
// Props:
//   color   — blade fill (default Verdigris #4F7A6C)
//   filled  — Signature state: solid Verdigris fill, dark centre hole removed

import React from 'react'

interface ApertureMarkProps {
  className?: string
  style?:     React.CSSProperties
  color?:     string   // defaults to Verdigris
  filled?:    boolean  // Signature state — fills center, no dark overdraw
}

export function ApertureMark({
  className,
  style,
  color  = '#4F7A6C',
  filled = false,
}: ApertureMarkProps) {
  // ── Geometry ────────────────────────────────────────────────────────────────
  // 100×100 viewBox. Each blade is a sharp kite polygon:
  //   outer tip (50, 4)   — far point extending toward the edge
  //   right arm (64, 43)  — right shoulder
  //   inner tip (50, 54)  — converging inner point
  //   left arm  (36, 43)  — left shoulder
  //
  // Five of these, each rotated 72° around centre (50,50), produce the aperture.
  // The central pentagon is overdrawn in dark ink to read as an opening,
  // UNLESS `filled` is true (Signature state) — then the overdraw is omitted
  // so the blades converge into a solid Verdigris centre.

  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
    >
      {/* Five blades */}
      {[0, 72, 144, 216, 288].map((angle) => (
        <polygon
          key={angle}
          points="50,4 64,43 50,54 36,43"
          fill={color}
          transform={`rotate(${angle} 50 50)`}
        />
      ))}

      {/* Central pentagon overdraw — creates the pointed opening.
          Omitted when `filled` is true (Signature state). */}
      {!filled && (
        <polygon
          points="50,44 55,47.5 53,53 47,53 45,47.5"
          fill="#14151C"
        />
      )}
    </svg>
  )
}
