import { RiClaudeFill, RiGoogleFill, RiOpenaiFill } from 'react-icons/ri'

// Claude 用官方陶土橙；OpenAI 标志为黑白，跟随正文颜色；Antigravity 用 Google 蓝
export const SERVICE_BRAND_COLOR = {
  Claude: '#D97757',
  Codex: 'text.primary',
  Antigravity: '#4285F4',
} as const

export const SERVICE_BRAND_GLYPH = {
  Claude: RiClaudeFill,
  Codex: RiOpenaiFill,
  Antigravity: RiGoogleFill,
} as const
