import {
  Alert,
  alpha,
  Box,
  Button,
  Collapse,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useLockFn, useMount } from 'ahooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog } from '@/components/base'
import { sortByProbe } from '@/components/proxy/routing-chain'
import { CheckRounded } from '@/components/shared/lucide-icons'
import {
  cancelRelayProbe,
  listSubscriptionExitNodes,
  probeSubscriptionRelayCandidates,
  snapshotSubscriptionExit,
} from '@/services/cmds'
import delayManager from '@/services/delay'
import { showNotice } from '@/services/notice-service'

type SubscriptionNode = { name: string; source: string }
type Subscription = { uid?: string | null; name?: string | null }

interface Props {
  profile: Subscription
  subscriptions: Subscription[]
  relay: string | null
  /** Last measured delay of the current relay; 0 means it failed, undefined means untested. */
  health: number | undefined
  onHealth: (delay: number) => void
  onSave: (snapshot: string) => Promise<void>
  onClose: () => void
  testUrl: string
  testTimeout: number
}

// Backend failures arrive as CommandFailure objects with a `detail` message.
const messageOf = (failure: unknown, fallback: string) => {
  if (failure instanceof Error) return failure.message
  if (typeof failure === 'object' && failure && 'detail' in failure)
    return String(failure.detail)
  return String(failure || fallback)
}

const keyOf = (node: SubscriptionNode) =>
  JSON.stringify([node.source, node.name])

export function ProfileRelayDialog({
  profile,
  subscriptions,
  relay,
  health,
  onHealth,
  onSave,
  onClose,
  testUrl,
  testTimeout,
}: Props) {
  const { t } = useTranslation()
  // Its own nodes normally fail the same way, so the subscription itself is listed last.
  const sources = [
    ...subscriptions.filter((item) => item.uid !== profile.uid),
    ...subscriptions.filter((item) => item.uid === profile.uid),
  ]
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [profileUid, setProfileUid] = useState('')
  const [nodes, setNodes] = useState<SubscriptionNode[]>([])
  const [selected, setSelected] = useState('')
  const [probing, setProbing] = useState(false)
  const [delays, setDelays] = useState<Record<string, number>>({})
  const [rulesOpen, setRulesOpen] = useState(false)

  const run = useLockFn(async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (failure) {
      setError(messageOf(failure, t('profiles.components.relay.errors.save')))
    } finally {
      setBusy(false)
    }
  })

  const stopProbe = () => {
    if (probing) void cancelRelayProbe()
  }

  const loadNodes = (uid: string) =>
    run(async () => {
      stopProbe()
      setProfileUid(uid)
      setNodes([])
      setSelected('')
      setDelays({})
      const list = await listSubscriptionExitNodes(uid)
      setNodes(list.nodes)
    })

  useMount(() => {
    const firstSource = sources[0]?.uid
    if (firstSource) void loadNodes(firstSource)
  })

  const probe = async () => {
    setProbing(true)
    setError('')
    setDelays({})
    try {
      await probeSubscriptionRelayCandidates(
        profile.uid!,
        profileUid,
        testUrl,
        testTimeout,
        (result) => {
          setDelays((previous) => ({
            ...previous,
            [keyOf(result)]: result.delay,
          }))
          if (result.name === relay) onHealth(result.delay)
        },
      )
    } catch (failure) {
      setError(messageOf(failure, t('profiles.components.relay.errors.probe')))
    } finally {
      setProbing(false)
    }
  }

  const choose = () =>
    run(async () => {
      const node = nodes.find((item) => keyOf(item) === selected)
      if (!node) return
      await onSave(
        await snapshotSubscriptionExit(node.name, node.source, profileUid),
      )
      onClose()
    })

  // A relay is found again by name across all subscriptions; the match must be unique.
  const resync = (name: string) =>
    run(async () => {
      const matches: Array<{ uid: string; node: SubscriptionNode }> = []
      for (const item of sources) {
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
      await onSave(await snapshotSubscriptionExit(node.name, node.source, uid))
      showNotice.success('proxies.routing.relay.resynced')
    })

  const close = () => {
    stopProbe()
    onClose()
  }

  const done = Object.keys(delays).length
  const sorted = sortByProbe(nodes, (node) => delays[keyOf(node)])
  const fastest = sorted.find((node) => (delays[keyOf(node)] ?? 0) > 0)
  const failed = health === 0
  const healthText =
    health === undefined
      ? ''
      : failed
        ? t('proxies.routing.relay.unavailable')
        : `${health} ms`
  const isSelf = profileUid !== '' && profileUid === profile.uid

  const rules = [
    t('profiles.components.relay.rules.all'),
    t('profiles.components.relay.rules.ownDialer'),
    t('profiles.components.relay.rules.builtin'),
    t('profiles.components.relay.rules.providers'),
    t('profiles.components.relay.rules.scope'),
  ]

  return (
    <BaseDialog
      open
      title={
        <>
          {t('profiles.components.relay.title')}
          <Typography
            component="span"
            noWrap
            title={profile.name ?? undefined}
            sx={{
              display: 'block',
              mt: 0.25,
              fontSize: 12,
              fontWeight: 400,
              color: 'text.secondary',
            }}
          >
            {profile.name}
          </Typography>
        </>
      }
      cancelBtn={t('shared.actions.close')}
      disableOk
      loading={busy}
      contentSx={{ width: { xs: 280, sm: 540 } }}
      onClose={() => {
        if (!busy) close()
      }}
      onCancel={close}
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Typography variant="body2" color="text.secondary">
          {t('profiles.components.relay.hint')}
        </Typography>

        <Box
          sx={{
            p: 1.5,
            borderRadius: 'var(--glass-radius-control)',
            bgcolor: failed
              ? (theme) => alpha(theme.palette.warning.main, 0.1)
              : 'var(--glass-muted)',
          }}
        >
          <Typography variant="subtitle2">
            {relay
              ? failed
                ? t('profiles.components.relay.currentFailed')
                : t('profiles.components.relay.currentVia', { name: relay })
              : t('profiles.components.relay.currentDirect')}
          </Typography>
          {relay && (
            <>
              <Stack
                direction="row"
                spacing={0.75}
                sx={{
                  mt: 1,
                  alignItems: 'center',
                  typography: 'caption',
                  color: 'text.secondary',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <span>{t('profiles.components.relay.chain.local')}</span>
                <span>›</span>
                <Box
                  component="span"
                  sx={{
                    color: failed ? 'warning.main' : 'primary.main',
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={relay}
                >
                  {relay}
                </Box>
                <span>›</span>
                <span>{t('profiles.components.relay.chain.node')}</span>
                {healthText && (
                  <Box
                    component="span"
                    sx={{
                      ml: 'auto !important',
                      fontWeight: 600,
                      color: failed
                        ? 'warning.main'
                        : delayManager.formatDelayColor(health!),
                    }}
                  >
                    {healthText}
                  </Box>
                )}
              </Stack>
              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                <Button
                  variant="outlined"
                  size="small"
                  disabled={busy || probing}
                  onClick={() => void resync(relay)}
                >
                  {t('proxies.routing.relay.resync')}
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  color="warning"
                  disabled={busy || probing}
                  onClick={() =>
                    void run(async () => {
                      await onSave('')
                      onClose()
                    })
                  }
                >
                  {t('proxies.routing.relay.useDirect')}
                </Button>
              </Stack>
            </>
          )}
        </Box>

        <Box
          sx={{
            border: '1px solid var(--glass-hairline)',
            borderRadius: 'var(--glass-radius-control)',
          }}
        >
          <Button
            fullWidth
            size="small"
            onClick={() => setRulesOpen((open) => !open)}
            sx={{ justifyContent: 'flex-start', px: 1.5, py: 1 }}
          >
            {t('profiles.components.relay.rules.title')}
          </Button>
          <Collapse in={rulesOpen}>
            <Box
              component="ul"
              sx={{
                m: 0,
                px: 3.5,
                pb: 1.5,
                pt: 0.5,
                typography: 'caption',
                color: 'text.secondary',
                '& li + li': { mt: 0.5 },
              }}
            >
              {rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </Box>
          </Collapse>
        </Box>

        <Typography variant="subtitle2">
          {relay
            ? t('profiles.components.relay.change')
            : t('proxies.routing.relay.pick')}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <TextField
            select
            size="small"
            label={t('profiles.components.relay.source')}
            value={profileUid}
            disabled={busy || probing}
            onChange={(event) => void loadNodes(event.target.value)}
            sx={{ flex: 1, minWidth: 0 }}
          >
            {sources.map((item) => (
              <MenuItem key={item.uid} value={item.uid ?? ''}>
                {item.name || item.uid}
                {item.uid === profile.uid
                  ? t('profiles.components.relay.self')
                  : ''}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="outlined"
            disabled={busy || !nodes.length}
            onClick={() => (probing ? void cancelRelayProbe() : void probe())}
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

        {isSelf && (
          <Alert severity="warning">
            {t('profiles.components.relay.selfWarning')}
          </Alert>
        )}

        {profileUid && !busy && !nodes.length ? (
          <Alert severity="info">{t('profiles.components.relay.empty')}</Alert>
        ) : (
          nodes.length > 0 && (
            <>
              <Typography variant="caption" color="text.secondary">
                {t('profiles.components.relay.probeHint')}
              </Typography>
              <List
                dense
                disablePadding
                sx={{
                  maxHeight: 260,
                  overflowY: 'auto',
                  borderRadius: 'var(--glass-radius-control)',
                  bgcolor: 'var(--glass-muted)',
                }}
              >
                {sorted.map((node) => {
                  const key = keyOf(node)
                  const delay = delays[key]
                  const best = fastest !== undefined && keyOf(fastest) === key
                  return (
                    <ListItemButton
                      key={key}
                      selected={key === selected}
                      disabled={busy}
                      onClick={() => setSelected(key)}
                    >
                      <ListItemText
                        primary={node.name}
                        secondary={
                          best
                            ? `${node.source} · ${t('profiles.components.relay.fastest')}`
                            : node.source
                        }
                        slotProps={{
                          primary: {
                            noWrap: true,
                            sx:
                              delay === 0
                                ? {
                                    textDecoration: 'line-through',
                                    color: 'text.secondary',
                                  }
                                : undefined,
                          },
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
          )
        )}
        {error && <Alert severity="error">{error}</Alert>}
        <Button
          variant="contained"
          startIcon={<CheckRounded />}
          disabled={busy || probing || !selected}
          onClick={() => void choose()}
          sx={{
            alignSelf: 'flex-end',
            height: 32,
            px: 2,
            fontSize: 12,
            borderRadius: '8px',
            '& svg': { fontSize: 14 },
          }}
        >
          {t('proxies.routing.relay.use')}
        </Button>
      </Stack>
    </BaseDialog>
  )
}
