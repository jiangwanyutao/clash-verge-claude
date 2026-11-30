import i18n from 'i18next'
import { dump, load } from 'js-yaml'

type Entry = Record<string, unknown>

// 中转节点用固定前缀标记，便于识别、重新同步和清理
export const RELAY_PREFIX = 'Relay·'

const isEntry = (value: unknown): value is Entry =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const entries = (value: unknown): Entry[] => {
  if (value === undefined) return []
  if (
    !Array.isArray(value) ||
    value.some((item) => !isEntry(item) || typeof item.name !== 'string')
  ) {
    throw new Error(i18n.t(($) => $.proxies.routing.errors.entryName))
  }
  return value as Entry[]
}

const parse = (source: string) => {
  let document: unknown
  try {
    document = source.trim() ? load(source) : {}
  } catch {
    // Parser diagnostics can contain node credentials.
    throw new Error(i18n.t(($) => $.proxies.routing.errors.configInvalid))
  }
  if (!isEntry(document)) {
    throw new Error(i18n.t(($) => $.proxies.routing.errors.configNotMapping))
  }
  return {
    document,
    proxies: entries(document.proxies),
    groups: entries(document['proxy-groups']),
  }
}

/** 出口可以是单节点 select 组，顺着唯一成员找到真正的节点 */
const exitNodeName = (proxies: Entry[], groups: Entry[], exit: string) => {
  const seen = new Set<string>()
  let name = exit
  while (!seen.has(name)) {
    seen.add(name)
    if (proxies.some((node) => node.name === name)) return name
    const members = groups.find((group) => group.name === name)?.proxies
    if (
      !Array.isArray(members) ||
      members.length !== 1 ||
      typeof members[0] !== 'string'
    )
      break
    name = members[0]
  }
  throw new Error(i18n.t(($) => $.proxies.routing.relay.errors.exitNotNode))
}

/** 删除不再被任何节点或组引用的中转节点，链式中转逐层清理 */
const prune = (proxies: Entry[], groups: Entry[]): Entry[] => {
  const referenced = new Set<unknown>([
    ...proxies.map((node) => node['dialer-proxy']),
    ...groups.flatMap((group) =>
      Array.isArray(group.proxies) ? group.proxies : [],
    ),
  ])
  const kept = proxies.filter(
    (node) =>
      !String(node.name).startsWith(RELAY_PREFIX) || referenced.has(node.name),
  )
  return kept.length === proxies.length ? kept : prune(kept, groups)
}

const withDialer = (
  configuration: string,
  exit: string,
  dialer: string | null,
  added: Entry[] = [],
) => {
  const { document, proxies, groups } = parse(configuration)
  const target = exitNodeName(proxies, groups, exit)
  const addedNames = new Set(added.map((node) => node.name))
  const next = [
    ...proxies
      .filter((node) => !addedNames.has(node.name))
      .map((node) => {
        if (node.name !== target) return node
        const { 'dialer-proxy': _previous, ...rest } = node
        return dialer ? { ...rest, 'dialer-proxy': dialer } : rest
      }),
    ...added,
  ]
  return dump({ ...document, proxies: prune(next, groups) })
}

/** 出口当前使用的中转节点名（不含前缀）；直连时返回 null */
export function currentRelay(configuration: string, exit: string) {
  const { proxies, groups } = parse(configuration)
  const target = exitNodeName(proxies, groups, exit)
  const dialer = proxies.find((node) => node.name === target)?.['dialer-proxy']
  return typeof dialer === 'string' && dialer.startsWith(RELAY_PREFIX)
    ? dialer.slice(RELAY_PREFIX.length)
    : null
}

/** 把订阅节点快照（含它自身的 dialer 链）加上前缀写入配置，并让出口经它中转 */
export function applyRelay(
  configuration: string,
  exit: string,
  snapshot: string,
) {
  const incoming = parse(snapshot).proxies
  if (!incoming.length) {
    throw new Error(i18n.t(($) => $.proxies.routing.errors.noNodes))
  }
  const renamed = new Set(incoming.map((node) => node.name))
  const relays = incoming.map((node) => {
    const dialer = node['dialer-proxy']
    return {
      ...node,
      name: `${RELAY_PREFIX}${String(node.name)}`,
      ...(typeof dialer === 'string' && renamed.has(dialer)
        ? { 'dialer-proxy': `${RELAY_PREFIX}${dialer}` }
        : {}),
    }
  })
  return withDialer(configuration, exit, relays[0].name, relays)
}

/** 出口改回直连，并清理不再使用的中转节点 */
export function removeRelay(configuration: string, exit: string) {
  return withDialer(configuration, exit, null)
}
