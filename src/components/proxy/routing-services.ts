export const ROUTING_SERVICES = ['Claude', 'Codex', 'Antigravity'] as const

export type RoutingService = (typeof ROUTING_SERVICES)[number]

export const ROUTING_KEY = {
  Claude: 'claude_routing',
  Codex: 'codex_routing',
  Antigravity: 'antigravity_routing',
} as const satisfies Record<RoutingService, keyof IVergeConfig>
