import delayManager from '@/services/delay'

import { currentRelay, RELAY_PREFIX } from './routing-relay'

export type ChainResult = { relay: number | null; exit: number }
export type ChainStatus =
  | 'off'
  | 'untested'
  | 'testing'
  | 'ok'
  | 'relayDown'
  | 'exitDown'

export const delayOk = (delay: number, timeout: number) =>
  delay > 0 && delay < timeout

/** 读不出中转（配置损坏、出口不是固定节点）时按直连显示，保存时后端会再校验 */
export const readRelay = (configuration: string, exit: string) => {
  try {
    return exit ? currentRelay(configuration, exit) : null
  } catch {
    return null
  }
}

export function chainStatus(
  enabled: boolean,
  testing: boolean,
  result: ChainResult | null,
  timeout: number,
): ChainStatus {
  if (!enabled) return 'off'
  if (testing) return 'testing'
  if (!result) return 'untested'
  if (result.relay !== null && !delayOk(result.relay, timeout))
    return 'relayDown'
  return delayOk(result.exit, timeout) ? 'ok' : 'exitDown'
}

const measure = async (name: string, url: string, timeout: number) => {
  try {
    return (await delayManager.unifiedDelayCheck(name, url, timeout)).delay
  } catch {
    return 0
  }
}

/** 同时测中转节点本身和经中转到出口的整条链路 */
export async function testChain(
  service: string,
  exit: string,
  relay: string | null,
  url: string,
  timeout: number,
): Promise<ChainResult> {
  const [relayDelay, exitDelay] = await Promise.all([
    relay
      ? measure(`${service}-Verge:${RELAY_PREFIX}${relay}`, url, timeout)
      : Promise.resolve(null),
    measure(`${service}-Verge:${exit}`, url, timeout),
  ])
  return { relay: relayDelay, exit: exitDelay }
}

/** 测通的按耗时升序在前，未测的保持原顺序居中，失败的在最后 */
export function sortByProbe<T>(
  items: T[],
  delayOf: (item: T) => number | undefined,
) {
  const rank = (item: T) => {
    const delay = delayOf(item)
    if (delay === undefined) return 1
    return delay > 0 ? 0 : 2
  }
  return items
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) =>
        rank(a.item) - rank(b.item) ||
        (rank(a.item) === 0
          ? (delayOf(a.item) as number) - (delayOf(b.item) as number)
          : 0) ||
        a.index - b.index,
    )
    .map(({ item }) => item)
}
