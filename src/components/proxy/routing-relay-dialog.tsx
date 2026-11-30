import {
  Alert,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog } from '@/components/base'
import {
  listSubscriptionExitNodes,
  snapshotSubscriptionExit,
} from '@/services/cmds'
import delayManager from '@/services/delay'
import { showNotice } from '@/services/notice-service'

import {
  applyRelay,
  currentRelay,
  RELAY_PREFIX,
  removeRelay,
} from './routing-relay'

type Routing = Required<NonNullable<IVergeConfig['claude_routing']>>
type SubscriptionNode = { name: string; source: string }
type TestResult = { relay: number; chain: number }

interface Props {
  open: boolean
  onClose: () => void
  service: 'Claude' | 'Codex'
  routing: Routing
  exit: string
  save: (next: Routing) => Promise<boolean | undefined>
  subscriptions: Array<{ uid?: string | null; name?: string | null }>
  currentProfile?: string | null
  testUrl: string
  testTimeout: number
}

const messageOf = (failure: unknown, fallback: string) =>
  failure instanceof Error ? failure.message : String(failure || fallback)

export function RoutingRelayDialog({
  open,
  onClose,
  service,
  routing,
  exit,
  save,
  subscriptions,
  currentProfile,
  testUrl,
  testTimeout,
}: Props) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [profileUid, setProfileUid] = useState('')
  const [nodes, setNodes] = useState<SubscriptionNode[]>([])
  const [index, setIndex] = useState('')
  const [result, setResult] = useState<TestResult | null>(null)

  let relay: string | null = null
  let exitError = exit ? '' : t('proxies.routing.relay.errors.noExit')
  if (exit) {
    try {
      relay = currentRelay(routing.configuration, exit)
    } catch (failure) {
      exitError = messageOf(failure, t('proxies.routing.errors.readCurrent'))
    }
  }

  const run = useLockFn(async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (failure) {
      setError(messageOf(failure, t('proxies.routing.errors.addNode')))
    } finally {
      setBusy(false)
    }
  })

  const saveConfiguration = async (configuration: string) => {
    setResult(null)
    await save({ ...routing, configuration })
  }

  const loadNodes = (uid: string | null) =>
    run(async () => {
      const list = await listSubscriptionExitNodes(uid)
      setNodes(list.nodes)
      setProfileUid(list.profile_uid)
      setIndex('')
      if (!list.nodes.length)
        throw new Error(t('proxies.routing.errors.noFixedNodes'))
    })

  const chooseRelay = () =>
    run(async () => {
      const node = nodes[Number(index)]
      if (!node) return
      const snapshot = await snapshotSubscriptionExit(
        node.name,
        node.source,
        profileUid,
      )
      await saveConfiguration(applyRelay(routing.configuration, exit, snapshot))
    })

  const chooseDirect = () =>
    run(() => saveConfiguration(removeRelay(routing.configuration, exit)))

  // 订阅更新后按节点名在所有订阅里重新找到它，必须唯一
  const resync = (name: string) =>
    run(async () => {
      const matches: Array<{ uid: string; node: SubscriptionNode }> = []
      for (const item of subscriptions) {
        if (!item.uid) continue
        const list = await listSubscriptionExitNodes(item.uid)
        for (const node of list.nodes)
          if (node.name === name) matches.push({ uid: list.profile_uid, node })
      }
      if (!matches.length)
        throw new Error(t('proxies.routing.relay.errors.notFound', { name }))
      if (matches.length > 1)
        throw new Error(t('proxies.routing.relay.errors.ambiguous', { name }))
      const [{ uid, node }] = matches
      const snapshot = await snapshotSubscriptionExit(
        node.name,
        node.source,
        uid,
      )
      await saveConfiguration(applyRelay(routing.configuration, exit, snapshot))
      showNotice.success('proxies.routing.relay.resynced')
    })

  const check = async (name: string) => {
    try {
      const { delay } = await delayManager.unifiedDelayCheck(
        `${service}-Verge:${name}`,
        testUrl,
        testTimeout,
      )
      return delay
    } catch {
      return 0
    }
  }

  const test = (name: string) =>
    run(async () => {
      if (!routing.enabled)
        throw new Error(t('proxies.routing.relay.needEnabled'))
      const [relayDelay, chainDelay] = await Promise.all([
        check(`${RELAY_PREFIX}${name}`),
        check(exit),
      ])
      setResult({ relay: relayDelay, chain: chainDelay })
    })

  const ok = (delay: number) => delay > 0 && delay < testTimeout
  const format = (delay: number) =>
    ok(delay) ? `${delay} ms` : t('proxies.routing.relay.failed')

  return (
    <BaseDialog
      open={open}
      title={t('proxies.routing.relay.title', { service })}
      cancelBtn={t('shared.actions.close')}
      disableOk
      loading={busy}
      contentSx={{ width: { xs: 280, sm: 520 } }}
      onClose={() => {
        if (!busy) onClose()
      }}
      onCancel={onClose}
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Typography variant="body2" color="text.secondary">
          {t('proxies.routing.relay.hint')}
        </Typography>
        {exitError ? (
          <Alert severity="warning">{exitError}</Alert>
        ) : (
          <>
            <Typography variant="subtitle2">
              {t('proxies.routing.relay.current', { exit })}
              {relay
                ? t('proxies.routing.relay.via', { name: relay })
                : t('proxies.routing.relay.direct')}
            </Typography>
            {relay && (
              <Stack
                direction="row"
                spacing={1}
                useFlexGap
                sx={{ flexWrap: 'wrap' }}
              >
                <Button
                  variant="outlined"
                  disabled={busy}
                  onClick={() => void test(relay)}
                >
                  {busy
                    ? t('proxies.routing.relay.testing')
                    : t('proxies.routing.relay.test')}
                </Button>
                <Button
                  variant="outlined"
                  disabled={busy}
                  onClick={() => void resync(relay)}
                >
                  {t('proxies.routing.relay.resync')}
                </Button>
                <Button
                  variant="outlined"
                  color="warning"
                  disabled={busy}
                  onClick={() => void chooseDirect()}
                >
                  {t('proxies.routing.relay.useDirect')}
                </Button>
              </Stack>
            )}
            {result && (
              <Alert severity={ok(result.chain) ? 'success' : 'error'}>
                {t('proxies.routing.relay.relayResult', {
                  result: format(result.relay),
                })}
                <br />
                {t('proxies.routing.relay.chainResult', {
                  result: format(result.chain),
                })}
                {!ok(result.relay) && (
                  <>
                    <br />
                    {t('proxies.routing.relay.relayDown')}
                  </>
                )}
              </Alert>
            )}
            <Typography variant="subtitle2">
              {t('proxies.routing.relay.pick')}
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <TextField
                select
                size="small"
                label={t('proxies.routing.exitsDialog.subscription')}
                value={profileUid}
                disabled={busy}
                onChange={(event) => void loadNodes(event.target.value)}
                sx={{ flex: 1 }}
              >
                {subscriptions.map((item) => (
                  <MenuItem key={item.uid} value={item.uid ?? ''}>
                    {item.name || item.uid}
                    {item.uid === currentProfile
                      ? t('proxies.routing.exitsDialog.current')
                      : ''}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label={t('proxies.routing.exitsDialog.subscriptionNode')}
                value={index}
                disabled={busy || !nodes.length}
                onChange={(event) => setIndex(event.target.value)}
                sx={{ flex: 1 }}
              >
                {nodes.map((node, position) => (
                  <MenuItem
                    key={JSON.stringify([node.source, node.name])}
                    value={String(position)}
                  >
                    {node.name} · {node.source}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            <Button
              variant="contained"
              disabled={busy || index === ''}
              onClick={() => void chooseRelay()}
            >
              {t('proxies.routing.relay.use')}
            </Button>
          </>
        )}
        {error && <Alert severity="error">{error}</Alert>}
      </Stack>
    </BaseDialog>
  )
}
