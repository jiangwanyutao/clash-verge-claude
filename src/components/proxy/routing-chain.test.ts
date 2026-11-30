import { describe, expect, it } from 'vitest'

import { chainStatus, sortByProbe } from './routing-chain'

describe('routing chain', () => {
  it('blames the relay segment before the exit', () => {
    expect(chainStatus(false, false, null, 5000)).toBe('off')
    expect(chainStatus(true, true, null, 5000)).toBe('testing')
    expect(chainStatus(true, false, null, 5000)).toBe('untested')
    expect(chainStatus(true, false, { relay: 0, exit: 0 }, 5000)).toBe(
      'relayDown',
    )
    expect(chainStatus(true, false, { relay: 180, exit: 0 }, 5000)).toBe(
      'exitDown',
    )
    expect(chainStatus(true, false, { relay: null, exit: 750 }, 5000)).toBe(
      'ok',
    )
  })

  it('sorts working candidates by delay, then untested, then failed', () => {
    const delays: Record<string, number | undefined> = {
      a: 0,
      b: undefined,
      c: 900,
      d: 200,
      e: undefined,
    }
    expect(
      sortByProbe(['a', 'b', 'c', 'd', 'e'], (name) => delays[name]),
    ).toEqual(['d', 'c', 'b', 'e', 'a'])
  })
})
