import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog } from '@/components/base'
import {
  cancelRelayProbe,
  listSubscriptionExitNodes,
  probeRelayCandidates,
  snapshotSubscriptionExit,
} from '@/services/cmds'
import delayManager from '@/services/delay'
import { showNotice } from '@/services/notice-service'

import { sortByProbe } from './routing-chain'
import { applyRelay, currentRelay, removeRelay } from './routing-relay'
import type { RoutingService } from './routing-services'

type Routing = Required<NonNullable<IVergeConfig['claude_routing']>>
type SubscriptionNode = { name: string; source: string }

interface Props {
  open: boolean
  onClose: () => void
  service: RoutingService
  routing: Routing
  exit: string
  save: (next: Routing) => Promise<boolean | undefined>
  subscriptions: Array<{ uid?: string | null; name?: string | null }>
  currentProfile?: string | null
  testUrl: string
  testTimeout: number
}

// 后端命令失败时返回 CommandFailure 对象，说明在 detail 字段里
const messageOf = (failure: unknown, fallback: string) => {
  if (failure instanceof Error) return failure.message
  if (typeof failure === 'object' && failure && 'detail' in failure)
    return String(failure.detail)
  return String(failure || fallback)
}

const keyOf = (node: SubscriptionNode) =>
  JSON.stringify([node.source, node.name])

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
  const [selected, setSelected] = useState('')
  const [probing, setProbing] = useState(false)
  const [delays, setDelays] = useState<Record<string, number>>({})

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
    // A running check must not keep reporting after the user has decided.
    stopProbe()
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

  const saveConfiguration = (configuration: string) =>
    save({ ...routing, configuration })

  const stopProbe = () => {
    if (probing) void cancelRelayProbe()
  }

  const loadNodes = (uid: string | null) =>
    run(async () => {
      const list = await listSubscriptionExitNodes(uid)
      setNodes(list.nodes)
      setProfileUid(list.profile_uid)
      setSelected('')
      setDelays({})
      if (!list.nodes.length)
        throw new Error(t('proxies.routing.errors.noFixedNodes'))
    })

  const probe = async () => {
    setProbing(true)
    setDelays({})
    setError('')
    try {
      await probeRelayCandidates(
        service,
        profileUid,
        testUrl,
        testTimeout,
        (result) =>
          setDelays((previous) => ({
            ...previous,
            [keyOf(result)]: result.delay,
          })),
      )
    } catch (failure) {
      setError(messageOf(failure, t('proxies.routing.errors.readSubscription')))
    } finally {
      setProbing(false)
    }
  }

  const chooseRelay = () =>
    run(async () => {
      const node = nodes.find((item) => keyOf(item) === selected)
      if (!node) return
      const snapshot = await snapshotSubscriptionExit(
        node.name,
        node.source,
        profileUid,
      )
      await saveConfiguration(applyRelay(routing.configuration, exit, snapshot))
    })

  const chooseDirect = () =>
    run(async () => {
      await saveConfiguration(removeRelay(routing.configuration, exit))
    })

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

  const close = () => {
    stopProbe()
    onClose()
  }

  const done = Object.keys(delays).length
  const sorted = sortByProbe(nodes, (node) => delays[keyOf(node)])

  return (
    <BaseDialog
      open={open}
      title={t('proxies.routing.relay.title', { service })}
      cancelBtn={t('shared.actions.close')}
      disableOk
      loading={busy}
      contentSx={{ width: { xs: 280, sm: 520 } }}
      onClose={() => {
        if (!busy) close()
      }}
      onCancel={close}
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
            {relay && (
              <FormControlLabel
                control={
                  <Switch
                    checked={routing.relay_subscription}
                    disabled={busy}
                    onChange={(_, relay_subscription) =>
                      void run(async () => {
                        await save({ ...routing, relay_subscription })
                      })
                    }
                  />
                }
                label={
                  <Box>
                    <Typography variant="body2">
                      {t('proxies.routing.relay.subscription')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t('proxies.routing.relay.subscriptionHint')}
                    </Typography>
                  </Box>
                }
              />
            )}
            <Typography variant="subtitle2">
              {t('proxies.routing.relay.pick')}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <TextField
                select
                size="small"
                label={t('proxies.routing.exitsDialog.subscription')}
                value={profileUid}
                disabled={busy}
                onChange={(event) => void loadNodes(event.target.value)}
                sx={{ flex: 1, minWidth: 0 }}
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
              <Button
                variant="outlined"
                disabled={busy || !nodes.length}
                onClick={() =>
                  probing ? void cancelRelayProbe() : void probe()
                }
                sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
              >
                {probing
                  ? `${t('proxies.routing.relay.probing', {
                      done,
                      total: nodes.length,
                    })} · ${t('proxies.routing.relay.stop')}`
                  : t('proxies.routing.relay.probe')}
              </Button>
            </Stack>
            {nodes.length > 0 && (
              <>
                <Typography variant="caption" color="text.secondary">
                  {t('proxies.routing.relay.probeHint', { exit })}
                </Typography>
                <List
                  dense
                  disablePadding
                  sx={{
                    maxHeight: 280,
                    overflowY: 'auto',
                    borderRadius: 'var(--glass-radius-control)',
                    bgcolor: 'var(--glass-muted)',
                  }}
                >
                  {sorted.map((node) => {
                    const key = keyOf(node)
                    const delay = delays[key]
                    return (
                      <ListItemButton
                        key={key}
                        selected={key === selected}
                        disabled={busy}
                        onClick={() => setSelected(key)}
                      >
                        <ListItemText
                          primary={node.name}
                          secondary={node.source}
                          slotProps={{
                            primary: { noWrap: true },
                            secondary: { noWrap: true },
                          }}
                        />
                        {delay !== undefined && (
                          <Box
                            component="span"
                            sx={{
                              ml: 1,
                              flexShrink: 0,
                              typography: 'caption',
                              fontWeight: 600,
                              fontVariantNumeric: 'tabular-nums',
                              color:
                                delay > 0
                                  ? delayManager.formatDelayColor(delay)
                                  : 'error.main',
                            }}
                          >
                            {delay > 0
                              ? `${delay}ms`
                              : t('proxies.routing.relay.unavailable')}
                          </Box>
                        )}
                      </ListItemButton>
                    )
                  })}
                </List>
              </>
            )}
            <Button
              variant="contained"
              disabled={busy || !selected}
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
