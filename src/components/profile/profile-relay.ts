import { load } from 'js-yaml'

// Must match `RELAY_PREFIX` in src-tauri/src/enhance/relay.rs.
export const PROFILE_RELAY_PREFIX = 'Relay·'

/** Name of the node a stored relay snapshot dials first; null when unset or unreadable. */
export function relayName(snapshot: string | null | undefined) {
  if (!snapshot) return null
  try {
    const document = load(snapshot) as { proxies?: Array<{ name?: unknown }> }
    const name = document?.proxies?.[0]?.name
    return typeof name === 'string' ? name : null
  } catch {
    return null
  }
}
