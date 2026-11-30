import { load } from 'js-yaml'
import { describe, expect, it } from 'vitest'

import { applyRelay, currentRelay, removeRelay } from './routing-relay'

const base = `proxies:
  - {name: US, type: vless, server: vps.example, port: 25443}
proxy-groups:
  - {name: Home, type: select, proxies: [US]}
`
const snapshot = (server: string) => `proxies:
  - {name: HK, type: ss, server: ${server}, port: 1, dialer-proxy: Entry}
  - {name: Entry, type: ss, server: entry.example, port: 2}
`
const proxies = (yaml: string) =>
  (load(yaml) as { proxies: Array<Record<string, unknown>> }).proxies

describe('routing relay', () => {
  it('chains the exit through a prefixed relay copy and resyncs in place', () => {
    const relayed = applyRelay(base, 'Home', snapshot('hk.example'))
    expect(currentRelay(relayed, 'Home')).toBe('HK')
    expect(proxies(relayed)).toEqual([
      expect.objectContaining({ name: 'US', 'dialer-proxy': 'Relay·HK' }),
      expect.objectContaining({
        name: 'Relay·HK',
        'dialer-proxy': 'Relay·Entry',
      }),
      expect.objectContaining({ name: 'Relay·Entry' }),
    ])

    const resynced = applyRelay(relayed, 'US', snapshot('hk2.example'))
    expect(proxies(resynced)).toHaveLength(3)
    expect(proxies(resynced)[1].server).toBe('hk2.example')
  })

  it('switching back to direct removes the whole relay chain', () => {
    const direct = removeRelay(applyRelay(base, 'US', snapshot('hk')), 'US')
    expect(currentRelay(direct, 'US')).toBeNull()
    expect(proxies(direct)).toEqual([
      { name: 'US', type: 'vless', server: 'vps.example', port: 25443 },
    ])
  })
})
