import {
  Alert,
  Box,
  Button,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import { type ReactNode, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog } from '@/components/base'
import { routingTraffic } from '@/components/rule/routing-traffic'
import { SpeedRounded } from '@/components/shared/lucide-icons'
import { ServiceBrandIcon } from '@/components/shared/service-brand-icon'
import { useProfiles } from '@/hooks/use-profiles'
import { useVerge } from '@/hooks/use-verge'
import {
  getBuiltinRoutingRules,
  listSubscriptionExitNodes,
  snapshotSubscriptionExit,
} from '@/services/cmds'
import { showNotice } from '@/services/notice-service'
import parseTraffic from '@/utils/parse-traffic'

import { addSnapshotNodes, importClaudeRouting } from './claude-routing-import'
import { ManualExitForm } from './manual-exit-form'
import { findManualExit, putManualExit } from './manual-exit-merge'
import { canEditManualNode } from './manual-exit-validation'
import {
  type ChainResult,
  chainStatus,
  readRelay,
  testChain,
} from './routing-chain'
import { RoutingChainStatus } from './routing-chain-status'
import { RoutingRelayDialog } from './routing-relay-dialog'
import { ROUTING_KEY, type RoutingService } from './routing-services'
import {
  currentRoutingDelay,
  routingProtected,
  routingTestKey,
  routingTestTarget,
} from './routing-test-state'

type Routing = Required<NonNullable<IVergeConfig['claude_routing']>>

const formatBytes = (bytes: number) => parseTraffic(bytes).join(' ')

const EMPTY_CONNECTIONS: IConnectionsItem[] = []

export function ClaudeRoutingPanel({
  mode,
  service = 'Claude',
  variant = 'compact',
  connections = EMPTY_CONNECTIONS,
}: {
  mode: string
  service?: RoutingService
  variant?: 'compact' | 'full'
  connections?: IConnectionsItem[]
}) {
  const { t } = useTranslation()
  const { verge, patchVerge } = useVerge()
  const current = verge?.[ROUTING_KEY[service]]
  const routing: Routing = {
    enabled: current?.enabled ?? false,
    selected_exit: current?.selected_exit ?? '',
    configuration: current?.configuration ?? '',
    exit_names: current?.exit_names ?? [],
    rules: current?.rules ?? null,
    relay_subscription: current?.relay_subscription ?? false,
  }
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [configuration, setConfiguration] = useState('')
  const [exits, setExits] = useState('')
  const [error, setError] = useState('')
  const [manualOpen, setManualOpen] = useState(false)
  const [manualNode, setManualNode] = useState<
    Record<string, unknown> | undefined
  >()
  const [subscriptionNodes, setSubscriptionNodes] = useState<
    Array<{ name: string; source: string }>
  >([])
  const [subscriptionIndex, setSubscriptionIndex] = useState('')
  const [subscriptionProfileUid, setSubscriptionProfileUid] = useState('')
  const { profiles } = useProfiles()
  const subscriptions = (profiles?.items ?? []).filter(
    (item) => item.uid && (item.type === 'remote' || item.type === 'local'),
  )
  const [excludedProviders, setExcludedProviders] = useState(0)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [rulesText, setRulesText] = useState('')
  const [defaultRules, setDefaultRules] = useState<string[]>([])
  const [useDefaultRules, setUseDefaultRules] = useState(false)
  const [delayResult, setDelayResult] = useState<{
    key: string
    value: ChainResult
  } | null>(null)
  const [testing, setTesting] = useState(false)
  const [relayOpen, setRelayOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const snapshotRef = useRef<HTMLInputElement>(null)
  const exitSelectId = useId()

  const save = useLockFn(async (next: Routing) => {
    setBusy(true)
    try {
      await patchVerge({ [ROUTING_KEY[service]]: next })
      return true
    } catch (failure) {
      showNotice.error(failure)
      return false
    } finally {
      setBusy(false)
    }
  })

  const configure = () => {
    setConfiguration(routing.configuration)
    setExits(routing.exit_names.join('\n'))
    setError('')
    setManualOpen(false)
    setSubscriptionNodes([])
    setSubscriptionIndex('')
    setSubscriptionProfileUid('')
    setOpen(true)
  }

  const openRules = async () => {
    setBusy(true)
    try {
      const defaults = await getBuiltinRoutingRules(service)
      setDefaultRules(defaults)
      setRulesText((routing.rules ?? defaults).join('\n'))
      setUseDefaultRules(routing.rules === null)
      setError('')
      setRulesOpen(true)
    } catch (failure) {
      showNotice.error(failure)
    } finally {
      setBusy(false)
    }
  }

  const saveRules = async () => {
    const rules = rulesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    if (!useDefaultRules && !rules.length) {
      setError(t('proxies.routing.errors.rulesEmpty'))
      return
    }
    if (await save({ ...routing, rules: useDefaultRules ? null : rules }))
      setRulesOpen(false)
  }

  const loadSubscriptionNodes = async (profileUid: string | null) => {
    setBusy(true)
    try {
      const result = await listSubscriptionExitNodes(profileUid)
      setSubscriptionNodes(
        Array.from(
          new Map(
            result.nodes.map((node) => [
              JSON.stringify([node.source, node.name]),
              node,
            ]),
          ).values(),
        ),
      )
      setSubscriptionProfileUid(result.profile_uid)
      setExcludedProviders(result.excluded_override_providers)
      setSubscriptionIndex('')
      setError(
        result.nodes.length ? '' : t('proxies.routing.errors.noFixedNodes'),
      )
    } catch {
      setError(t('proxies.routing.errors.readSubscription'))
    } finally {
      setBusy(false)
    }
  }

  const addSubscriptionNode = async () => {
    const node = subscriptionNodes[Number(subscriptionIndex)]
    if (subscriptionIndex === '' || !node) return
    setBusy(true)
    try {
      const yaml = await snapshotSubscriptionExit(
        node.name,
        node.source,
        subscriptionProfileUid,
      )
      const result = addSnapshotNodes(configuration, yaml)
      setConfiguration(result.configuration)
      setExits((previous) =>
        [
          ...previous
            .split('\n')
            .map((name) => name.trim())
            .filter(Boolean),
          node.name,
        ].join('\n'),
      )
      setError('')
    } catch {
      setError(t('proxies.routing.errors.addNode'))
    } finally {
      setBusy(false)
    }
  }

  const importText = (source: string) => {
    try {
      const imported = importClaudeRouting(source, service)
      setConfiguration(imported.configuration)
      setExits(imported.exit_names.join('\n'))
      setError('')
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : t('proxies.routing.errors.importFailed'),
      )
    }
  }

  const saveConfiguration = async () => {
    const exitNames = exits
      .split('\n')
      .map((name) => name.trim())
      .filter(Boolean)
    if (!exitNames.length) {
      setError(t('proxies.routing.errors.exitNamesEmpty'))
      return
    }
    const selected = exitNames.includes(routing.selected_exit)
      ? routing.selected_exit
      : exitNames[0]
    if (
      await save({
        ...routing,
        configuration,
        exit_names: exitNames,
        selected_exit: selected,
      })
    ) {
      setOpen(false)
    }
  }

  const isFull = variant === 'full'
  const traffic = routingTraffic(connections, `${service}-Verge`)
  const selectedExit = routing.exit_names.includes(routing.selected_exit)
    ? routing.selected_exit
    : ''
  const testKey = routingTestKey(
    service,
    selectedExit,
    routing.enabled,
    routing.configuration,
  )
  const chainResult = currentRoutingDelay(testKey, delayResult)
  const relay = readRelay(routing.configuration, selectedExit)
  const protectedRoute = routingProtected(routing.enabled, mode)

  const testUrl =
    verge?.default_latency_test?.trim() ||
    'http://cp.cloudflare.com/generate_204'
  const testTimeout = verge?.default_latency_timeout || 10000
  const runTest = useLockFn(async () => {
    if (!routingTestTarget(service, selectedExit, routing.enabled)) return
    setTesting(true)
    try {
      const value = await testChain(
        service,
        selectedExit,
        relay,
        testUrl,
        testTimeout,
      )
      setDelayResult({ key: testKey, value })
    } finally {
      setTesting(false)
    }
  })

  const exitSelect = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        width: '100%',
        minWidth: 0,
      }}
    >
      <Typography
        component="label"
        htmlFor={exitSelectId}
        sx={{
          fontSize: 11.5,
          fontWeight: 600,
          color: 'var(--fc-sub)',
          lineHeight: 1.2,
          px: '2px',
        }}
      >
        {t('proxies.routing.panel.exitNode')}
      </Typography>
      <TextField
        select
        fullWidth
        size="small"
        value={selectedExit}
        disabled={busy || testing || !routing.exit_names.length}
        slotProps={{
          select: {
            id: exitSelectId,
            displayEmpty: true,
          },
        }}
        sx={{
          width: '100%',
          minWidth: 0,
          '& .MuiOutlinedInput-root': {
            borderRadius: '12px',
          },
          '& .MuiSelect-select': {
            display: 'block',
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            py: '8.5px',
            pl: '12px',
            pr: '36px !important',
          },
          '& .MuiSelect-icon': {
            right: 10,
            flexShrink: 0,
            pointerEvents: 'none',
          },
        }}
        onChange={(event) => {
          setDelayResult(null)
          void save({ ...routing, selected_exit: event.target.value })
        }}
      >
        {routing.exit_names.map((name) => (
          <MenuItem key={name} value={name}>
            {name}
          </MenuItem>
        ))}
      </TextField>
    </Box>
  )

  // 后端在 Claude 关闭或未配置时拒绝全部 Claude 请求；Codex 关闭时跟随订阅规则
  const blockedWhenOff = service === 'Claude'
  const offBehavior = blockedWhenOff
    ? t('proxies.routing.panel.status.claudeBlocked')
    : t('proxies.routing.panel.status.followSubscription', { service })
  const statusText = !routing.exit_names.length
    ? t('proxies.routing.panel.status.noExits', { behavior: offBehavior })
    : routing.enabled
      ? t('proxies.routing.panel.status.on')
      : t('proxies.routing.panel.status.off', { behavior: offBehavior })

  const statBox = (label: string, value: ReactNode, accent?: string) => (
    <Box
      sx={{
        minWidth: 0,
        p: '9px 10px',
        borderRadius: '12px',
        bgcolor: 'var(--fc-block)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '4px',
      }}
    >
      <Typography
        variant="caption"
        sx={{ color: 'var(--fc-sub)', fontSize: 11, lineHeight: 1.2 }}
      >
        {label}
      </Typography>
      <Box
        sx={{
          fontSize: 13,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: accent ?? 'var(--fc-fg)',
          lineHeight: 1.3,
          minWidth: 0,
        }}
      >
        {value}
      </Box>
    </Box>
  )

  const secondaryActionSx = {
    height: 34,
    minWidth: 0,
    px: '8px',
    borderRadius: '11px',
    fontSize: 12,
    fontWeight: 600,
    whiteSpace: 'nowrap',
    bgcolor: 'var(--fc-block)',
    color: 'var(--fc-fg)',
    border: '0.5px solid var(--fc-line)',
    '&:hover': {
      bgcolor: 'var(--fc-block-hover)',
      borderColor: 'var(--fc-line)',
    },
  }

  return (
    <Box
      sx={{
        position: 'relative',
        p: isFull ? '15px 16px' : '12px 14px',
        bgcolor: 'var(--fc-card)',
        borderRadius: isFull ? '24px' : '18px',
        boxShadow: 'var(--fc-card-shadow)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      {isFull && routing.enabled && (
        <Box
          component="svg"
          viewBox="0 0 100 100"
          aria-hidden="true"
          sx={{
            position: 'absolute',
            right: '-40px',
            top: '-45px',
            width: 165,
            height: 165,
            color: 'var(--fc-cookie)',
            opacity: 0.42,
            pointerEvents: 'none',
          }}
        >
          <path
            fill="currentColor"
            d="M50,6 C58,6 63,12 71,15 C79,18 88,16 92,24 C96,32 91,41 93,50 C95,59 97,69 91,76 C85,83 75,83 66,87 C57,91 50,96 41,94 C32,92 26,84 18,79 C10,74 5,65 6,55 C7,45 14,38 16,28 C18,18 24,10 33,8 C42,6 42,6 50,6 Z"
          />
        </Box>
      )}
      {isFull ? (
        <Stack
          direction="row"
          sx={{
            position: 'relative',
            zIndex: 1,
            alignItems: 'center',
            gap: 1.25,
          }}
        >
          <ServiceBrandIcon service={service} size={34} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Typography
                sx={{ fontSize: 14.5, fontWeight: 700, color: 'var(--fc-fg)' }}
              >
                {service}
              </Typography>
              <Box
                component="span"
                sx={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  px: '8px',
                  py: '2px',
                  borderRadius: '999px',
                  bgcolor: routing.enabled
                    ? 'var(--fc-ok-soft)'
                    : blockedWhenOff
                      ? 'var(--fc-warn-soft)'
                      : 'var(--fc-block)',
                  color: routing.enabled
                    ? 'var(--fc-ok)'
                    : blockedWhenOff
                      ? 'var(--fc-warn)'
                      : 'var(--fc-sub)',
                }}
              >
                {routing.enabled
                  ? t('proxies.routing.panel.stats.protected')
                  : blockedWhenOff
                    ? t('layout.components.traffic.routingBlocked')
                    : t('proxies.routing.panel.disabled')}
              </Box>
            </Box>
            <Typography
              variant="caption"
              sx={{ color: 'var(--fc-sub)', fontSize: 11 }}
            >
              {t('proxies.routing.panel.groupSummary', {
                group: `${service}-Verge`,
                count: routing.exit_names.length,
              })}
            </Typography>
          </Box>
          <Switch
            checked={routing.enabled}
            disabled={busy || testing || !verge || !routing.exit_names.length}
            onChange={(_, enabled) => {
              void save({ ...routing, enabled })
            }}
          />
        </Stack>
      ) : (
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 1 }}>
          <ServiceBrandIcon service={service} size={28} />
          <Typography
            variant="body2"
            sx={{ fontWeight: 700, flex: 1, minWidth: 0 }}
          >
            {t('proxies.routing.panel.label', { service })}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box
              sx={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                bgcolor: routing.enabled
                  ? 'success.main'
                  : blockedWhenOff
                    ? 'warning.main'
                    : 'grey.500',
              }}
            />
            <Typography
              variant="caption"
              sx={{
                color: routing.enabled
                  ? 'success.main'
                  : blockedWhenOff
                    ? 'warning.main'
                    : 'text.secondary',
              }}
            >
              {routing.enabled
                ? t('proxies.routing.panel.enabled')
                : blockedWhenOff
                  ? t('layout.components.traffic.routingBlocked')
                  : t('proxies.routing.panel.disabled')}
            </Typography>
          </Box>
        </Stack>
      )}

      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <RoutingChainStatus
          service={service}
          status={chainStatus(
            routing.enabled && !!selectedExit,
            testing,
            chainResult,
            testTimeout,
          )}
          exit={selectedExit}
          relay={relay}
          result={chainResult}
          timeout={testTimeout}
        />
      </Box>

      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          minWidth: 0,
        }}
      >
        {exitSelect}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '8px',
            '@container pane (max-width: 440px)': {
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            },
          }}
        >
          <Button
            size="small"
            variant="contained"
            disabled={busy || testing || !selectedExit || !routing.enabled}
            onClick={runTest}
            startIcon={<SpeedRounded sx={{ fontSize: 14 }} />}
            sx={{
              height: 34,
              minWidth: 0,
              px: '8px',
              borderRadius: '11px',
              fontSize: 12,
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            {testing
              ? t('proxies.routing.panel.testing')
              : t('proxies.routing.panel.test')}
          </Button>
          <Button
            size="small"
            variant="outlined"
            disabled={busy || testing || !selectedExit}
            onClick={() => setRelayOpen(true)}
            sx={secondaryActionSx}
          >
            {t('proxies.routing.relay.button')}
          </Button>
          <Button
            size="small"
            variant="outlined"
            disabled={busy || testing || !verge}
            onClick={configure}
            sx={secondaryActionSx}
          >
            {t('proxies.routing.panel.configureExits')}
          </Button>
          <Button
            size="small"
            variant="outlined"
            disabled={busy || testing || !verge}
            onClick={() => void openRules()}
            sx={secondaryActionSx}
          >
            {t('proxies.routing.panel.editRules')}
          </Button>
        </Box>
      </Box>

      {isFull && (
        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '8px',
            '@container pane (max-width: 440px)': {
              gridTemplateColumns: '1fr',
            },
          }}
        >
          {statBox(
            t('proxies.routing.panel.stats.activeConnections'),
            `${traffic.count}`,
          )}
          {statBox(
            t('proxies.routing.panel.stats.realtime'),
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1px',
                fontSize: 12,
                fontWeight: 600,
                lineHeight: 1.35,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
                ↑ {formatBytes(traffic.upload)}
              </Box>
              <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
                ↓ {formatBytes(traffic.download)}
              </Box>
            </Box>,
          )}
          {statBox(
            t('proxies.routing.panel.stats.protection'),
            protectedRoute
              ? t('proxies.routing.panel.stats.protected')
              : t('proxies.routing.panel.stats.inactive'),
            protectedRoute ? 'var(--fc-ok)' : 'var(--fc-sub)',
          )}
        </Box>
      )}

      <Typography
        variant="caption"
        sx={{ color: 'var(--fc-sub)', lineHeight: 1.45, mt: 0 }}
        component="p"
      >
        {statusText}
      </Typography>

      {routing.enabled && mode !== 'rule' && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          {mode
            ? t('proxies.routing.panel.modeWarning.notRule', { service })
            : t('proxies.routing.panel.modeWarning.unknown', { service })}
        </Alert>
      )}
      <BaseDialog
        open={open}
        title={t('proxies.routing.exitsDialog.title', { service })}
        okBtn={t('proxies.routing.exitsDialog.save')}
        cancelBtn={t('shared.actions.cancel')}
        loading={busy}
        disableCancel={busy}
        disableOk={manualOpen}
        contentSx={{ width: { xs: 280, sm: 520 } }}
        onClose={() => {
          if (!busy) setOpen(false)
        }}
        onCancel={() => setOpen(false)}
        onOk={() => {
          void saveConfiguration()
        }}
      >
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="subtitle2">
            {t('proxies.routing.exitsDialog.addExit')}
          </Typography>
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: 'wrap' }}
          >
            <Button
              variant="outlined"
              disabled={busy}
              onClick={() => {
                setManualNode(undefined)
                setManualOpen(true)
                setError('')
              }}
            >
              {t('proxies.routing.exitsDialog.manual')}
            </Button>
            <Button
              variant="outlined"
              disabled={busy || !routing.selected_exit}
              onClick={() => {
                try {
                  const node = findManualExit(
                    configuration,
                    routing.selected_exit,
                  )
                  if (!node || !canEditManualNode(node))
                    throw new Error(t('proxies.routing.errors.notFormEditable'))
                  setManualNode(node)
                  setManualOpen(true)
                  setError('')
                } catch (failure) {
                  setError(
                    failure instanceof Error
                      ? failure.message
                      : t('proxies.routing.errors.readCurrent'),
                  )
                }
              }}
            >
              {t('proxies.routing.exitsDialog.editCurrent')}
            </Button>
            <Button
              variant="outlined"
              disabled={busy}
              onClick={() => void loadSubscriptionNodes(null)}
            >
              {t('proxies.routing.exitsDialog.pickSubscription')}
            </Button>
          </Stack>
          {manualOpen && (
            <ManualExitForm
              key={manualNode ? String(manualNode.name) : 'new'}
              initialValue={manualNode}
              onCancel={() => setManualOpen(false)}
              onSave={(node) => {
                try {
                  setConfiguration(
                    putManualExit(configuration, node, !!manualNode),
                  )
                  if (!manualNode)
                    setExits((previous) =>
                      [
                        ...previous
                          .split('\n')
                          .map((name) => name.trim())
                          .filter(Boolean),
                        String(node.name),
                      ].join('\n'),
                    )
                  setManualOpen(false)
                  setError('')
                } catch (failure) {
                  setError(
                    failure instanceof Error
                      ? failure.message
                      : t('proxies.routing.errors.saveNode'),
                  )
                }
              }}
            />
          )}
          {subscriptionProfileUid && (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <TextField
                select
                label={t('proxies.routing.exitsDialog.subscription')}
                value={subscriptionProfileUid}
                disabled={busy}
                onChange={(event) =>
                  void loadSubscriptionNodes(event.target.value)
                }
                sx={{ flex: 1 }}
              >
                {subscriptions.map((item) => (
                  <MenuItem key={item.uid} value={item.uid ?? ''}>
                    {item.name || item.uid}
                    {item.uid === profiles?.current
                      ? t('proxies.routing.exitsDialog.current')
                      : ''}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label={t('proxies.routing.exitsDialog.subscriptionNode')}
                disabled={!subscriptionNodes.length}
                value={subscriptionIndex}
                onChange={(event) => setSubscriptionIndex(event.target.value)}
                sx={{ flex: 1 }}
              >
                {subscriptionNodes.map((node, index) => (
                  <MenuItem
                    key={JSON.stringify([node.source, node.name])}
                    value={String(index)}
                  >
                    {node.name} · {node.source}
                  </MenuItem>
                ))}
              </TextField>
              <Button
                variant="outlined"
                disabled={busy || subscriptionIndex === ''}
                onClick={() => void addSubscriptionNode()}
              >
                {t('proxies.routing.exitsDialog.add')}
              </Button>
            </Stack>
          )}
          {excludedProviders > 0 && (
            <Alert severity="info">
              {t('proxies.routing.exitsDialog.overrideProviders')}
            </Alert>
          )}
          <Typography variant="caption" color="text.secondary">
            {t('proxies.routing.exitsDialog.snapshotHint')}
          </Typography>
          <Typography variant="body2">
            {t('proxies.routing.exitsDialog.importHint', { service })}
          </Typography>
          <input
            ref={fileRef}
            type="file"
            accept=".yaml,.yml,.json"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              if (file.size > 1024 * 1024) {
                setError(t('proxies.routing.errors.fileTooLarge'))
                return
              }
              try {
                importText(await file.text())
              } catch {
                setError(t('proxies.routing.errors.readFile'))
              }
            }}
          />
          <Button
            variant="outlined"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            {t('proxies.routing.exitsDialog.importFile')}
          </Button>
          <Typography variant="body2">
            {t('proxies.routing.exitsDialog.snapshotFileHint')}
          </Typography>
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
            {t('proxies.routing.exitsDialog.cacheDir', {
              path: '%APPDATA%\\io.github.clash-verge-rev.clash-verge-rev\\proxy_providers',
            })}
          </Typography>
          <input
            ref={snapshotRef}
            type="file"
            accept=".yaml,.yml,.json"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              if (file.size > 1024 * 1024) {
                setError(t('proxies.routing.errors.fileTooLarge'))
                return
              }
              try {
                const result = addSnapshotNodes(
                  configuration,
                  await file.text(),
                )
                setConfiguration(result.configuration)
                setExits((previous) =>
                  [
                    ...previous
                      .split('\n')
                      .map((name) => name.trim())
                      .filter(Boolean),
                    ...result.names,
                  ].join('\n'),
                )
                setError('')
              } catch (failure) {
                setError(
                  failure instanceof Error
                    ? failure.message
                    : t('proxies.routing.errors.readFile'),
                )
              }
            }}
          />
          <Button
            variant="outlined"
            disabled={busy}
            onClick={() => snapshotRef.current?.click()}
          >
            {t('proxies.routing.exitsDialog.addSnapshot')}
          </Button>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label={t('proxies.routing.exitsDialog.yamlLabel')}
            multiline
            minRows={8}
            maxRows={16}
            value={configuration}
            disabled={busy}
            onChange={(event) => setConfiguration(event.target.value)}
            slotProps={{
              input: { sx: { fontFamily: 'monospace', fontSize: 13 } },
            }}
          />
          <Button
            disabled={busy || !configuration.trim()}
            onClick={() => importText(configuration)}
          >
            {t('proxies.routing.exitsDialog.extract')}
          </Button>
          <TextField
            label={t('proxies.routing.exitsDialog.exitNames')}
            helperText={t('proxies.routing.exitsDialog.exitNamesHelp')}
            multiline
            minRows={2}
            value={exits}
            disabled={busy}
            onChange={(event) => setExits(event.target.value)}
          />
        </Stack>
      </BaseDialog>
      {relayOpen && (
        <RoutingRelayDialog
          open
          onClose={() => setRelayOpen(false)}
          service={service}
          routing={routing}
          exit={selectedExit}
          save={save}
          subscriptions={subscriptions}
          currentProfile={profiles?.current}
          testUrl={testUrl}
          testTimeout={testTimeout}
        />
      )}
      <BaseDialog
        open={rulesOpen}
        title={t('proxies.routing.rulesDialog.title', { service })}
        okBtn={t('proxies.routing.rulesDialog.save')}
        cancelBtn={t('shared.actions.cancel')}
        loading={busy}
        onClose={() => setRulesOpen(false)}
        onCancel={() => setRulesOpen(false)}
        onOk={() => void saveRules()}
        contentSx={{ width: { xs: 280, sm: 520 } }}
      >
        <Stack spacing={1.5} sx={{ pt: 1 }}>
          <Typography variant="body2">
            {t('proxies.routing.rulesDialog.hint')}
          </Typography>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label={t('proxies.routing.rulesDialog.label')}
            multiline
            minRows={10}
            maxRows={18}
            value={rulesText}
            disabled={busy}
            onChange={(event) => {
              setRulesText(event.target.value)
              setUseDefaultRules(false)
            }}
            slotProps={{
              input: { sx: { fontFamily: 'monospace', fontSize: 13 } },
            }}
          />
          <Button
            disabled={busy}
            onClick={() => {
              setRulesText(defaultRules.join('\n'))
              setUseDefaultRules(true)
              setError('')
            }}
          >
            {t('proxies.routing.rulesDialog.restore')}
          </Button>
        </Stack>
      </BaseDialog>
    </Box>
  )
}
