import { useSortable } from '@dnd-kit/react/sortable'
import {
  alpha,
  Box,
  CircularProgress,
  Divider,
  IconButton,
  keyframes,
  LinearProgress,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import dayjs from 'dayjs'
import {
  memo,
  useCallback,
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog } from '@/components/base'
import { EditorViewer } from '@/components/profile/editor-viewer'
import { GroupsEditorViewer } from '@/components/profile/groups-editor-viewer'
import { RulesEditorViewer } from '@/components/profile/rules-editor-viewer'
import {
  AltRouteOutlined,
  BlocksOutlined,
  BoxesOutlined,
  CheckBoxOutlineBlankRounded,
  CheckBoxRounded,
  CheckRounded,
  CloudDownloadRounded,
  DeleteRounded,
  DnsOutlined,
  DragIndicatorRounded,
  EditRounded,
  FileCodeOutlined,
  FilterListOutlined,
  FolderOpenOutlined,
  HomeOutlined,
  MoreHorizRounded,
  QrCodeRounded,
  RefreshRounded,
  SquareCodeOutlined,
  WarningRounded,
} from '@/components/shared/lucide-icons'
import { useEditorDocument } from '@/hooks/use-editor-document'
import { useProfiles } from '@/hooks/use-profiles'
import { useVerge } from '@/hooks/use-verge'
import {
  getNextUpdateTime,
  patchProfile,
  readProfileFile,
  saveProfileFile,
  updateProfile,
  viewProfile,
} from '@/services/cmds'
import delayManager from '@/services/delay'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import {
  useProfileLoadingCache,
  useSetProfileLoading,
} from '@/store/app-store-context'
import type { TranslationKey } from '@/types/generated/i18n-keys'
import { debugLog } from '@/utils/debug'
import { isValidUrl } from '@/utils/network'
import { openExternalUrl } from '@/utils/open-external-url'
import parseTraffic from '@/utils/parse-traffic'

import { EnhanceHint } from './enhance-hint'
import { ProfileBox } from './profile-box'
import { PROFILE_RELAY_PREFIX, relayName } from './profile-relay'
import { ProfileRelayDialog } from './profile-relay-dialog'
import { ProxiesEditorViewer } from './proxies-editor-viewer'
import { QrViewer } from './qr-viewer'
const round = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`

type ContextMenuItem = {
  label: string
  handler: () => void
  disabled: boolean
}

const menuLabels: Record<string, TranslationKey> = {
  home: 'profiles.components.menu.home',
  select: 'profiles.components.menu.select',
  shareQrCode: 'profiles.components.menu.shareQrCode',
  editInfo: 'profiles.components.menu.editInfo',
  editFile: 'profiles.components.menu.editFile',
  editRules: 'profiles.components.menu.editRules',
  editProxies: 'profiles.components.menu.editProxies',
  editGroups: 'profiles.components.menu.editGroups',
  extendConfig: 'profiles.components.menu.extendConfig',
  extendScript: 'profiles.components.menu.extendScript',
  relay: 'profiles.components.menu.relay',
  openFile: 'profiles.components.menu.openFile',
  update: 'profiles.components.menu.update',
  updateViaProxy: 'profiles.components.menu.updateViaProxy',
  delete: 'shared.actions.delete',
} as const

const menuIcons: Record<string, typeof EditRounded> = {
  [menuLabels.home]: HomeOutlined,
  [menuLabels.select]: CheckRounded,
  [menuLabels.shareQrCode]: QrCodeRounded,
  [menuLabels.editInfo]: EditRounded,
  [menuLabels.editFile]: FileCodeOutlined,
  [menuLabels.editRules]: FilterListOutlined,
  [menuLabels.editProxies]: DnsOutlined,
  [menuLabels.editGroups]: BoxesOutlined,
  [menuLabels.extendConfig]: BlocksOutlined,
  [menuLabels.extendScript]: SquareCodeOutlined,
  [menuLabels.relay]: AltRouteOutlined,
  [menuLabels.openFile]: FolderOpenOutlined,
  [menuLabels.update]: RefreshRounded,
  [menuLabels.updateViaProxy]: CloudDownloadRounded,
  [menuLabels.delete]: DeleteRounded,
}

const EMPTY_CONTEXT_MENU: ContextMenuItem[] = []

export interface ProfileItemProps {
  id: string
  index: number
  selected: boolean
  activating: boolean
  itemData: IProfileItem
  mutateProfiles: () => Promise<void>
  onSelect: (uid: string, force: boolean) => void
  onEdit: (item: IProfileItem) => void
  onSave?: (uid: string, prev?: string, curr?: string) => void
  onDelete: (uid: string) => void
  batchMode?: boolean
  isSelected?: boolean
  onSelectionChange?: (uid: string) => void
  timerUpdateRevision: number
  completedUpdateRevision: number
}

const ProfileItemBase = (props: ProfileItemProps) => {
  const {
    id,
    index,
    selected,
    activating,
    itemData,
    mutateProfiles,
    onSelect,
    onEdit,
    onSave,
    onDelete,
    batchMode,
    isSelected,
    onSelectionChange,
    timerUpdateRevision,
    completedUpdateRevision,
  } = props

  const [element, setElement] = useState<Element | null>(null)
  const handleRef = useRef<HTMLButtonElement | null>(null)
  useSortable({
    id,
    index,
    element,
    handle: handleRef,
  })

  const { t } = useTranslation()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [position, setPosition] = useState({ left: 0, top: 0 })
  const loadingCache = useProfileLoadingCache()
  const setProfileLoading = useSetProfileLoading()

  const [showNextUpdate, setShowNextUpdate] = useState(false)
  const [nextUpdateTime, setNextUpdateTime] = useState('')
  const refreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  )
  const setLoading = useCallback(
    (loading: boolean) => {
      setProfileLoading([itemData.uid!], loading)
    },
    [itemData.uid, setProfileLoading],
  )

  const { uid, name = 'Profile', extra, updated = 0, option } = itemData

  const { profiles } = useProfiles()
  const { verge } = useVerge()
  const relay = relayName(option?.relay)
  const [relayOpen, setRelayOpen] = useState(false)
  // Last relay delay this session; 0 means the relay failed.
  const [relayHealth, setRelayHealth] = useState<number | undefined>()
  const relayTestUrl =
    verge?.default_latency_test?.trim() ||
    'http://cp.cloudflare.com/generate_204'
  const relayTestTimeout = verge?.default_latency_timeout || 10000

  const openRelay = () => {
    setAnchorEl(null)
    setRelayOpen(true)
    // Only the running subscription has its relay in the core; others are judged by manual probes.
    if (!selected || !relay) return
    void delayManager
      .unifiedDelayCheck(
        `${PROFILE_RELAY_PREFIX}${relay}`,
        relayTestUrl,
        relayTestTimeout,
      )
      .then((result) => setRelayHealth(result.delay))
      .catch(() => setRelayHealth(0))
  }

  // A profile patch replaces the whole option, so every other option field is sent back unchanged.
  const saveRelay = async (snapshot: string) => {
    await patchProfile(uid!, {
      option: { ...option, relay: snapshot || undefined },
    })
    setRelayHealth(undefined)
    await mutateProfiles()
    onSave?.(option?.relay ?? '', snapshot)
  }

  const fetchNextUpdateTimeCallback = useCallback(
    async (forceRefresh = false) => {
      if (
        itemData.option?.update_interval &&
        itemData.option.update_interval > 0
      ) {
        try {
          debugLog(`尝试获取配置 ${itemData.uid} 的下次更新时间`)

          if (forceRefresh) {
            debugLog(`强制刷新定时器任务`)
          }

          const nextUpdate = await getNextUpdateTime(itemData.uid!)
          debugLog(`获取到下次更新时间结果:`, nextUpdate)

          if (nextUpdate) {
            const nextUpdateDate = dayjs(nextUpdate * 1000)
            const now = dayjs()

            if (nextUpdateDate.isBefore(now)) {
              setNextUpdateTime(
                t('profiles.components.profileItem.status.lastUpdateFailed'),
              )
            } else {
              const diffMinutes = nextUpdateDate.diff(now, 'minute')

              if (diffMinutes < 60) {
                if (diffMinutes <= 0) {
                  setNextUpdateTime(
                    `${t('profiles.components.profileItem.status.nextUp')} <1m`,
                  )
                } else {
                  setNextUpdateTime(
                    `${t('profiles.components.profileItem.status.nextUp')} ${diffMinutes}m`,
                  )
                }
              } else {
                const hours = Math.floor(diffMinutes / 60)
                const mins = diffMinutes % 60
                setNextUpdateTime(
                  `${t('profiles.components.profileItem.status.nextUp')} ${hours}h ${mins}m`,
                )
              }
            }
          } else {
            debugLog(`返回的下次更新时间为空`)
            setNextUpdateTime(
              t('profiles.components.profileItem.status.noSchedule'),
            )
          }
        } catch (err) {
          console.error(`获取下次更新时间出错:`, err)
          setNextUpdateTime(t('profiles.components.profileItem.status.unknown'))
        }
      } else {
        debugLog(`该配置未设置更新间隔或间隔为0`)
        setNextUpdateTime(
          t('profiles.components.profileItem.status.autoUpdateDisabled'),
        )
      }
    },
    [itemData.option?.update_interval, itemData.uid, t],
  )
  const fetchNextUpdateTime = useLockFn(fetchNextUpdateTimeCallback)

  const toggleUpdateTimeDisplay = (e: React.MouseEvent) => {
    e.stopPropagation()

    if (!showNextUpdate) {
      fetchNextUpdateTime()
    }

    setShowNextUpdate(!showNextUpdate)
  }

  useEffect(() => {
    if (showNextUpdate) {
      fetchNextUpdateTime()
    }
  }, [
    fetchNextUpdateTime,
    showNextUpdate,
    itemData.option?.update_interval,
    updated,
  ])

  const isNextUpdateShown = useEffectEvent(() => showNextUpdate)

  useEffect(() => {
    if (timerUpdateRevision === 0 || !isNextUpdateShown()) return

    if (refreshTimeoutRef.current !== undefined) {
      clearTimeout(refreshTimeoutRef.current)
    }
    refreshTimeoutRef.current = window.setTimeout(() => {
      fetchNextUpdateTime(true)
    }, 1000)

    return () => {
      if (refreshTimeoutRef.current !== undefined) {
        clearTimeout(refreshTimeoutRef.current)
      }
    }
  }, [fetchNextUpdateTime, timerUpdateRevision])

  useEffect(() => {
    if (completedUpdateRevision === 0 || !isNextUpdateShown()) return
    fetchNextUpdateTime()
  }, [completedUpdateRevision, fetchNextUpdateTime])

  const hasUrl = !!itemData.url
  const hasExtra = !!extra // only subscription url has extra info
  const hasHome = !!itemData.home // only subscription url has home page

  const { upload = 0, download = 0, total = 0 } = extra ?? {}
  const from = parseUrl(itemData.url!)
  const description = itemData.desc
  const expire = parseExpire(extra?.expire)
  const progress = Math.min(
    Math.round(((download + upload) * 100) / (total + 0.01)) + 1,
    100,
  )

  const loading = loadingCache.has(itemData.uid!)

  const [, forceRefresh] = useReducer((value: number) => value + 1, 0)
  useEffect(() => {
    if (!hasUrl) return

    let timer: ReturnType<typeof setTimeout> | undefined

    const handler = () => {
      const now = Date.now()
      const lastUpdate = updated! * 1000
      if (now - lastUpdate >= 24 * 36e5) return

      const wait = now - lastUpdate >= 36e5 ? 30e5 : 5e4

      timer = setTimeout(() => {
        forceRefresh()
        handler()
      }, wait)
    }

    handler()

    return () => {
      if (timer) {
        clearTimeout(timer)
        timer = undefined
      }
    }
  }, [forceRefresh, hasUrl, updated])

  const [fileOpen, setFileOpen] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [proxiesOpen, setProxiesOpen] = useState(false)
  const [groupsOpen, setGroupsOpen] = useState(false)
  const [mergeOpen, setMergeOpen] = useState(false)
  const [scriptOpen, setScriptOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)

  const loadProfileDocument = useCallback(() => readProfileFile(uid!), [uid])
  const loadMergeDocument = useCallback(
    () => readProfileFile(option?.merge ?? ''),
    [option?.merge],
  )
  const loadScriptDocument = useCallback(
    () => readProfileFile(option?.script ?? ''),
    [option?.script],
  )

  const profileDocument = useEditorDocument({
    open: fileOpen,
    load: loadProfileDocument,
  })
  const mergeDocument = useEditorDocument({
    open: mergeOpen,
    load: loadMergeDocument,
  })
  const scriptDocument = useEditorDocument({
    open: scriptOpen,
    load: loadScriptDocument,
  })

  const onOpenHome = () => {
    setAnchorEl(null)
    if (!itemData.home) return
    void openExternalUrl(itemData.home).catch(showNotice.error)
  }

  const onEditInfo = () => {
    setAnchorEl(null)
    onEdit(itemData)
  }

  const onShareQrCode = () => {
    setAnchorEl(null)
    setQrOpen(true)
  }

  const onEditFile = () => {
    setAnchorEl(null)
    setFileOpen(true)
  }

  const onEditRules = () => {
    setAnchorEl(null)
    setRulesOpen(true)
  }

  const onEditProxies = () => {
    setAnchorEl(null)
    setProxiesOpen(true)
  }

  const onEditGroups = () => {
    setAnchorEl(null)
    setGroupsOpen(true)
  }

  const onEditMerge = () => {
    setAnchorEl(null)
    setMergeOpen(true)
  }

  const onEditScript = () => {
    setAnchorEl(null)
    setScriptOpen(true)
  }

  const onForceSelect = () => {
    setAnchorEl(null)
    onSelect(id, true)
  }

  const onOpenFile = useLockFn(async () => {
    setAnchorEl(null)
    try {
      await mutate(() => viewProfile(itemData.uid!), {
        id: 'view-profile',
        errorNotice: false,
      })
    } catch (err) {
      showNotice.error(err)
    }
  })

  /// 0 不使用任何代理
  /// 1 使用订阅好的代理
  /// 2 至少使用一个代理，根据订阅，如果没订阅，默认使用系统代理
  const onUpdate = useLockFn(async (type: 0 | 1 | 2): Promise<void> => {
    setAnchorEl(null)
    setLoading(true)

    const option: Partial<IProfileOption> = {}
    if (type === 0) {
      option.with_proxy = false
      option.self_proxy = false
    } else if (type === 2) {
      if (itemData.option?.self_proxy) {
        option.with_proxy = false
        option.self_proxy = true
      } else {
        option.with_proxy = true
        option.self_proxy = false
      }
    }

    try {
      const payload = Object.keys(option).length > 0 ? option : undefined
      await mutate(() => updateProfile(itemData.uid!, payload), {
        id: `update-profile:${itemData.uid}`,
        errorNotice: false,
      })

      void mutateProfiles()
    } catch {
    } finally {
      setLoading(false)
    }
  })

  // The context menu is closed on almost every render; building its items
  // only while open keeps the idle path allocation-free.
  const menuItems: ContextMenuItem[] =
    anchorEl === null
      ? EMPTY_CONTEXT_MENU
      : hasUrl
        ? [
            ...(hasHome
              ? [
                  {
                    label: menuLabels.home,
                    handler: onOpenHome,
                    disabled: false,
                  } satisfies ContextMenuItem,
                ]
              : []),
            {
              label: menuLabels.select,
              handler: onForceSelect,
              disabled: false,
            },
            {
              label: menuLabels.shareQrCode,
              handler: onShareQrCode,
              disabled: false,
            },
            {
              label: menuLabels.editInfo,
              handler: onEditInfo,
              disabled: false,
            },
            {
              label: menuLabels.editFile,
              handler: onEditFile,
              disabled: false,
            },
            {
              label: menuLabels.editRules,
              handler: onEditRules,
              disabled: !option?.rules,
            },
            {
              label: menuLabels.editProxies,
              handler: onEditProxies,
              disabled: !option?.proxies,
            },
            {
              label: menuLabels.editGroups,
              handler: onEditGroups,
              disabled: !option?.groups,
            },
            {
              label: menuLabels.extendConfig,
              handler: onEditMerge,
              disabled: !option?.merge,
            },
            {
              label: menuLabels.extendScript,
              handler: onEditScript,
              disabled: !option?.script,
            },
            {
              label: menuLabels.relay,
              handler: openRelay,
              disabled: false,
            },
            {
              label: menuLabels.openFile,
              handler: onOpenFile,
              disabled: false,
            },
            {
              label: menuLabels.update,
              handler: () => onUpdate(0),
              disabled: false,
            },
            {
              label: menuLabels.updateViaProxy,
              handler: () => onUpdate(2),
              disabled: false,
            },
            {
              label: menuLabels.delete,
              handler: () => {
                setAnchorEl(null)
                if (batchMode) {
                  if (onSelectionChange) {
                    onSelectionChange(id)
                  }
                } else {
                  setConfirmOpen(true)
                }
              },
              disabled: false,
            },
          ]
        : [
            {
              label: menuLabels.select,
              handler: onForceSelect,
              disabled: false,
            },
            {
              label: menuLabels.editInfo,
              handler: onEditInfo,
              disabled: false,
            },
            {
              label: menuLabels.editFile,
              handler: onEditFile,
              disabled: false,
            },
            {
              label: menuLabels.editRules,
              handler: onEditRules,
              disabled: !option?.rules,
            },
            {
              label: menuLabels.editProxies,
              handler: onEditProxies,
              disabled: !option?.proxies,
            },
            {
              label: menuLabels.editGroups,
              handler: onEditGroups,
              disabled: !option?.groups,
            },
            {
              label: menuLabels.extendConfig,
              handler: onEditMerge,
              disabled: !option?.merge,
            },
            {
              label: menuLabels.extendScript,
              handler: onEditScript,
              disabled: !option?.script,
            },
            {
              label: menuLabels.relay,
              handler: openRelay,
              disabled: false,
            },
            {
              label: menuLabels.openFile,
              handler: onOpenFile,
              disabled: false,
            },
            {
              label: menuLabels.delete,
              handler: () => {
                setAnchorEl(null)
                if (batchMode) {
                  if (onSelectionChange) {
                    onSelectionChange(id)
                  }
                } else {
                  setConfirmOpen(true)
                }
              },
              disabled: false,
            },
          ]

  const boxStyle = {
    display: 'flex',
    gap: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  }

  const handleSaveProfileDocument = useLockFn(async () => {
    const currentValue = profileDocument.value
    const result = await mutate(() => saveProfileFile(uid!, currentValue), {
      id: `save-profile-file:${uid}`,
      errorNotice: false,
    })
    if (!(result.ok && result.value === true)) {
      await profileDocument.reload()
      return
    }
    onSave?.(id, profileDocument.savedValue, currentValue)
    profileDocument.markSaved(currentValue)
  })

  const handleSaveMergeDocument = useLockFn(async () => {
    const mergeUid = option?.merge ?? ''
    const currentValue = mergeDocument.value
    const result = await mutate(() => saveProfileFile(mergeUid, currentValue), {
      id: `save-profile-file:${mergeUid}`,
      errorNotice: false,
    })
    if (!(result.ok && result.value === true)) {
      await mergeDocument.reload()
      return
    }
    onSave?.(id, mergeDocument.savedValue, currentValue)
    mergeDocument.markSaved(currentValue)
  })

  const handleSaveScriptDocument = useLockFn(async () => {
    const scriptUid = option?.script ?? ''
    const currentValue = scriptDocument.value
    const result = await mutate(
      () => saveProfileFile(scriptUid, currentValue),
      {
        id: `save-profile-file:${scriptUid}`,
        errorNotice: false,
      },
    )
    if (!(result.ok && result.value === true)) {
      await scriptDocument.reload()
      return
    }
    onSave?.(id, scriptDocument.savedValue, currentValue)
    scriptDocument.markSaved(currentValue)
  })

  return (
    <Box
      ref={setElement}
      sx={{ position: 'relative', borderRadius: 'var(--glass-radius-card)' }}
    >
      <ProfileBox
        aria-selected={selected}
        onClick={(e) => {
          if (activating) {
            e.preventDefault()
            e.stopPropagation()
            return
          }
          onSelect(id, false)
        }}
        onContextMenu={(event) => {
          const { clientX, clientY } = event
          setPosition({ top: clientY, left: clientX })
          setAnchorEl(event.currentTarget as HTMLElement)
          event.preventDefault()
        }}
      >
        {activating && (
          <Box
            sx={{
              position: 'absolute',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              inset: 0,
              borderRadius: 'inherit',
              zIndex: 10,
              backdropFilter: 'blur(2px)',
              backgroundColor: 'rgba(0, 0, 0, 0.1)',
            }}
          >
            <CircularProgress
              color="inherit"
              size={20}
              sx={{
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
          </Box>
        )}
        <Box sx={{ position: 'relative' }}>
          <Box sx={{ display: 'flex', justifyContent: 'start' }}>
            {batchMode && (
              <IconButton
                size="small"
                sx={{ padding: '2px', marginRight: '4px', marginLeft: '-8px' }}
                onClick={(e) => {
                  e.stopPropagation()
                  if (onSelectionChange) {
                    onSelectionChange(id)
                  }
                }}
              >
                {isSelected ? (
                  <CheckBoxRounded color="primary" />
                ) : (
                  <CheckBoxOutlineBlankRounded />
                )}
              </IconButton>
            )}
            <Box
              ref={handleRef}
              sx={{
                display: 'flex',
                margin: 'auto 0',
                ...(batchMode && { marginLeft: '-4px' }),
              }}
            >
              <DragIndicatorRounded
                sx={(theme) => ({
                  cursor: 'move',
                  marginLeft: '-4px',
                  marginRight: '6px',
                  fontSize: 16,
                  color: alpha(theme.palette.text.secondary, 0.7),
                })}
              />
            </Box>

            <Typography
              sx={{
                width: batchMode ? 'calc(100% - 84px)' : 'calc(100% - 64px)',
                fontSize: '17px',
                fontWeight: '600',
                lineHeight: '26px',
              }}
              variant="h6"
              component="h2"
              noWrap
              title={name!}
            >
              {name}
            </Typography>
          </Box>

          <Box
            sx={{
              position: 'absolute',
              top: -4,
              right: -4,
              display: 'flex',
              gap: '2px',
              '& .MuiIconButton-root': {
                p: '6px',
                borderRadius: '6px',
                color: 'text.secondary',
              },
              '& .MuiIconButton-root:hover': { color: 'text.primary' },
              '& svg': { fontSize: 16 },
            }}
          >
            {hasUrl && (
              <IconButton
                title={t('shared.actions.refresh')}
                sx={{
                  animation: loading ? `1s linear infinite ${round}` : 'none',
                }}
                size="small"
                color="inherit"
                disabled={loading}
                onClick={(e) => {
                  e.stopPropagation()
                  if (activating || loading) {
                    return
                  }
                  onUpdate(1)
                }}
              >
                <RefreshRounded color="inherit" />
              </IconButton>
            )}
            <IconButton
              title={t('profiles.components.menu.more')}
              size="small"
              color="inherit"
              onClick={(e) => {
                e.stopPropagation()
                const { left, bottom } = e.currentTarget.getBoundingClientRect()
                setPosition({ top: bottom, left })
                setAnchorEl(e.currentTarget)
              }}
            >
              <MoreHorizRounded color="inherit" />
            </IconButton>
          </Box>
        </Box>
        <Box sx={boxStyle}>
          {
            <>
              {description ? (
                <Typography noWrap title={description} sx={{ fontSize: 12 }}>
                  {description}
                </Typography>
              ) : (
                hasUrl && (
                  <Typography
                    noWrap
                    title={`${t('shared.labels.from')} ${from}`}
                    sx={{ fontSize: 12 }}
                  >
                    {from}
                  </Typography>
                )
              )}
              {hasUrl && (
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    ml: 'auto',
                  }}
                >
                  <Typography
                    noWrap
                    component="span"
                    title={
                      showNextUpdate
                        ? t('profiles.components.profileItem.tooltips.showLast')
                        : `${t('shared.labels.updateTime')}: ${parseExpire(updated!)}\n${t('profiles.components.profileItem.tooltips.showNext')}`
                    }
                    sx={{
                      fontSize: 12,
                      textAlign: 'right',
                      cursor: 'pointer',
                      display: 'inline-block',
                      borderBottom: '1px dashed transparent',
                      transition: 'all 0.2s',
                      '&:hover': {
                        borderBottomColor: 'primary.main',
                        color: 'primary.main',
                      },
                    }}
                    onClick={toggleUpdateTimeDisplay}
                  >
                    {showNextUpdate
                      ? nextUpdateTime
                      : updated! > 0
                        ? dayjs(updated! * 1000).fromNow()
                        : ''}
                  </Typography>
                </Box>
              )}
            </>
          }
        </Box>
        {relay && (
          <Tooltip
            title={
              relayHealth === 0
                ? `${relay} · ${t('profiles.components.relay.chipFailedHint')}`
                : relayHealth
                  ? `${relay} · ${relayHealth} ms`
                  : relay
            }
          >
            <Box
              component="button"
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                openRelay()
              }}
              sx={(theme) => {
                const tone =
                  relayHealth === 0
                    ? theme.palette.warning.main
                    : theme.palette.primary.main
                return {
                  display: 'inline-flex',
                  alignSelf: 'flex-start',
                  alignItems: 'center',
                  gap: 0.5,
                  maxWidth: '100%',
                  height: 24,
                  px: 1,
                  border: `1px solid ${relayHealth === 0 ? alpha(tone, 0.3) : 'transparent'}`,
                  borderRadius: 999,
                  bgcolor: alpha(tone, 0.1),
                  color: tone,
                  font: 'inherit',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  '&:hover': { bgcolor: alpha(tone, 0.16) },
                  '& svg': { fontSize: 12, flexShrink: 0 },
                }
              }}
            >
              {relayHealth === 0 ? <WarningRounded /> : <AltRouteOutlined />}
              <Box
                component="span"
                sx={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {relayHealth === 0
                  ? t('profiles.components.relay.chipFailed', { name: relay })
                  : t('profiles.components.relay.chip', { name: relay })}
              </Box>
            </Box>
          </Tooltip>
        )}
        {hasExtra ? (
          <Box sx={boxStyle}>
            <Box
              component="span"
              sx={{ color: 'text.primary' }}
              title={t('shared.labels.usedTotal')}
            >
              {parseTraffic(upload + download)} / {parseTraffic(total)}
            </Box>
            <span title={t('shared.labels.expireTime')}>{expire}</span>
          </Box>
        ) : (
          <Box sx={{ ...boxStyle, justifyContent: 'flex-end' }}>
            <span title={t('shared.labels.updateTime')}>
              {parseExpire(updated!)}
            </span>
          </Box>
        )}
        <LinearProgress
          variant="determinate"
          value={progress}
          style={{ opacity: total > 0 ? 1 : 0 }}
          sx={(theme) => ({
            height: 6,
            borderRadius: 999,
            bgcolor: 'var(--glass-muted)',
            '& .MuiLinearProgress-bar': {
              borderRadius: 999,
              bgcolor:
                progress >= 100
                  ? theme.palette.error.main
                  : progress > 70
                    ? theme.palette.warning.main
                    : theme.palette.primary.main,
            },
          })}
        />
      </ProfileBox>

      <Menu
        open={!!anchorEl}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorPosition={position}
        anchorReference="anchorPosition"
        transitionDuration={225}
        slotProps={{ list: { sx: { p: 0.5, width: 192 } } }}
        onContextMenu={(e) => {
          setAnchorEl(null)
          e.preventDefault()
        }}
      >
        {menuItems.flatMap((item) => {
          const Icon = menuIcons[item.label]
          const isDelete = item.label === menuLabels.delete
          const entry = (
            <MenuItem
              key={item.label}
              onClick={item.handler}
              disabled={item.disabled}
              sx={(theme) => ({
                height: 32,
                minHeight: 32,
                gap: 1,
                px: 1.25,
                borderRadius: '8px',
                fontSize: 13,
                color: isDelete ? theme.palette.error.main : undefined,
                '& svg': {
                  fontSize: 14,
                  color: isDelete ? 'inherit' : theme.palette.text.secondary,
                },
                '&:hover': isDelete
                  ? { bgcolor: alpha(theme.palette.error.main, 0.1) }
                  : undefined,
              })}
            >
              <Icon />
              {t(item.label)}
            </MenuItem>
          )
          const divider = (key: string) => (
            <Divider key={key} sx={{ my: 0.5 }} />
          )
          return item.label === menuLabels.relay
            ? [divider('before-relay'), entry, divider('after-relay')]
            : [entry]
        })}
      </Menu>
      {fileOpen && (
        <EditorViewer
          open={true}
          value={profileDocument.value}
          language="yaml"
          path={`profile:${uid}.yaml`}
          loading={profileDocument.loading}
          dirty={profileDocument.dirty}
          onChange={profileDocument.setValue}
          onSave={handleSaveProfileDocument}
          onClose={() => setFileOpen(false)}
        />
      )}
      {rulesOpen && (
        <RulesEditorViewer
          groupsUid={option?.groups ?? ''}
          mergeUid={option?.merge ?? ''}
          profileUid={uid!}
          property={option?.rules ?? ''}
          open={true}
          onSave={(prev, curr) => onSave?.(id, prev, curr)}
          onClose={() => setRulesOpen(false)}
        />
      )}
      {proxiesOpen && (
        <ProxiesEditorViewer
          profileUid={uid!}
          property={option?.proxies ?? ''}
          open={true}
          onSave={(prev, curr) => onSave?.(id, prev, curr)}
          onClose={() => setProxiesOpen(false)}
        />
      )}
      {groupsOpen && (
        <GroupsEditorViewer
          mergeUid={option?.merge ?? ''}
          proxiesUid={option?.proxies ?? ''}
          profileUid={uid!}
          property={option?.groups ?? ''}
          open={true}
          onSave={(prev, curr) => onSave?.(id, prev, curr)}
          onClose={() => {
            setGroupsOpen(false)
          }}
        />
      )}
      {mergeOpen && (
        <EditorViewer
          open={true}
          title={t('profiles.components.menu.extendConfig')}
          description={<EnhanceHint stage="profileMerge" />}
          value={mergeDocument.value}
          language="yaml"
          path={`merge:${option?.merge ?? ''}.yaml`}
          loading={mergeDocument.loading}
          dirty={mergeDocument.dirty}
          onChange={mergeDocument.setValue}
          onSave={handleSaveMergeDocument}
          onClose={() => setMergeOpen(false)}
        />
      )}
      {scriptOpen && (
        <EditorViewer
          open={true}
          title={t('profiles.components.menu.extendScript')}
          description={<EnhanceHint stage="profileScript" />}
          value={scriptDocument.value}
          language="javascript"
          path={`script:${option?.script ?? ''}.js`}
          loading={scriptDocument.loading}
          dirty={scriptDocument.dirty}
          onChange={scriptDocument.setValue}
          onSave={handleSaveScriptDocument}
          onClose={() => setScriptOpen(false)}
        />
      )}

      {relayOpen && (
        <ProfileRelayDialog
          profile={itemData}
          subscriptions={(profiles?.items ?? []).filter(
            (item) =>
              item.uid && (item.type === 'remote' || item.type === 'local'),
          )}
          relay={relay}
          health={relayHealth}
          onHealth={setRelayHealth}
          onSave={saveRelay}
          onClose={() => setRelayOpen(false)}
          testUrl={relayTestUrl}
          testTimeout={relayTestTimeout}
        />
      )}

      <BaseDialog
        title={t('profiles.modals.confirmDelete.title')}
        open={confirmOpen}
        okBtn={t('shared.actions.confirm')}
        cancelBtn={t('shared.actions.cancel')}
        contentSx={{ width: { xs: 320, sm: 420 }, userSelect: 'text' }}
        onCancel={() => setConfirmOpen(false)}
        onClose={() => setConfirmOpen(false)}
        onOk={() => {
          onDelete(id)
          setConfirmOpen(false)
        }}
      >
        <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
          {t('profiles.modals.confirmDelete.message')}
        </Typography>
      </BaseDialog>
      {qrOpen && itemData.url && (
        <QrViewer
          open={true}
          value={`${itemData.url}${itemData.url.includes('?') ? '&' : '?'}name=${encodeURIComponent(name!)}`}
          onClose={() => setQrOpen(false)}
        />
      )}
    </Box>
  )
}

export const ProfileItem = memo(ProfileItemBase)

function parseUrl(url?: string) {
  if (!url) return ''
  return isValidUrl(url) ? new URL(url).host : 'local file'
}

function parseExpire(expire?: number) {
  if (!expire) return '-'
  return dayjs(expire * 1000).format('YYYY-MM-DD')
}
