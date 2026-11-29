import i18n from 'i18next'
import { dump, load } from 'js-yaml'

type Node = Record<string, unknown>

function parseConfiguration(configuration: string): {
  config: Node
  proxies: Node[]
} {
  let parsed: unknown
  try {
    parsed = configuration.trim() ? load(configuration) : {}
  } catch {
    throw new Error(i18n.t(($) => $.proxies.routing.errors.configInvalid))
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(i18n.t(($) => $.proxies.routing.errors.configNotMapping))
  }
  const config = parsed as Node
  if (
    config.proxies !== undefined &&
    (!Array.isArray(config.proxies) ||
      config.proxies.some(
        (node) => !node || typeof node !== 'object' || Array.isArray(node),
      ))
  ) {
    throw new Error(i18n.t(($) => $.proxies.routing.errors.proxiesInvalid))
  }
  return { config, proxies: (config.proxies ?? []) as Node[] }
}

export function findManualExit(
  configuration: string,
  name: string,
): Node | undefined {
  return parseConfiguration(configuration).proxies.find(
    (node) => node.name === name,
  )
}

export function putManualExit(
  configuration: string,
  node: Node,
  editing: boolean,
): string {
  const { config, proxies } = parseConfiguration(configuration)
  const name = node.name
  if (typeof name !== 'string' || !name.trim())
    throw new Error(i18n.t(($) => $.proxies.routing.errors.nodeNameRequired))
  const index = proxies.findIndex((entry) => entry.name === name)
  if (editing && index < 0)
    throw new Error(i18n.t(($) => $.proxies.routing.errors.originalMissing))
  if (!editing && index >= 0)
    throw new Error(i18n.t(($) => $.proxies.routing.errors.nodeNameExists))
  const groups = config['proxy-groups']
  if (
    Array.isArray(groups) &&
    groups.some(
      (group) => group && typeof group === 'object' && group.name === name,
    )
  ) {
    throw new Error(i18n.t(($) => $.proxies.routing.errors.nodeNameIsGroup))
  }
  const next = [...proxies]
  if (editing) next[index] = node
  else next.push(node)
  return dump({ ...config, proxies: next })
}
