import { createElement } from 'react'
import { RiClaudeFill, RiOpenaiFill } from 'react-icons/ri'

export interface BrandGlyphProps {
  size?: number | string
  className?: string
}

const ANTIGRAVITY_PATH =
  'M89.6992 93.695C94.3659 97.195 101.366 94.8617 94.9492 88.445C75.6992 69.7783 79.7825 18.445 55.8659 18.445C31.9492 18.445 36.0325 69.7783 16.7825 88.445C9.78251 95.445 17.3658 97.195 22.0325 93.695C40.1159 81.445 38.9492 59.8617 55.8659 59.8617C72.7825 59.8617 71.6159 81.445 89.6992 93.695Z'

/**
 * Official Antigravity brand mark (blue arc A) from antigravity.google/favicon.svg.
 * Replaces the erroneous Google "G" icon across Sidebar, Home, and Dedicated Routing.
 */
export function AntigravityGlyph({ size = 14, className }: BrandGlyphProps) {
  return createElement(
    'svg',
    {
      viewBox: '11 16 90 82',
      width: size,
      height: size,
      fill: 'currentColor',
      className,
      'aria-hidden': 'true',
    },
    createElement('path', { d: ANTIGRAVITY_PATH }),
  )
}

// Claude terracotta orange; Codex monochrome following primary text; Antigravity official blue
export const SERVICE_BRAND_COLOR = {
  Claude: '#c45733',
  Codex: 'var(--fc-fg)',
  Antigravity: '#3186ff',
} as const

export const SERVICE_BRAND_GLYPH = {
  Claude: RiClaudeFill,
  Codex: RiOpenaiFill,
  Antigravity: AntigravityGlyph,
} as const
