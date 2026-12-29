import {
  Box,
  ButtonBase,
  Chip,
  ClickAwayListener,
  IconButton,
  MenuItem,
  MenuList,
  Paper,
  Popper,
  type PopperProps,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import {
  memo,
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import type { ProxySortType } from '@/components/proxy/use-filter-sort'
import {
  ArrowDropDown,
  ChevronRight,
  NetworkCheckRounded,
  SortByAlphaRounded,
  SortRounded,
  SpeedRounded,
} from '@/components/shared/lucide-icons'
import { useGroupDelays } from '@/hooks/use-group-delays'
import { useProfiles } from '@/hooks/use-profiles'
import { useProxySelection } from '@/hooks/use-proxy-selection'
import { useSystemProxyState } from '@/hooks/use-system-proxy-state'
import { useAppUptime, useSystemState } from '@/hooks/use-system-state'
import { useVerge } from '@/hooks/use-verge'
import {
  useAppRefreshers,
  useClashConfigData,
  useCoreDataStatus,
  useProxiesData,
  useRulesData,
} from '@/providers/app-data-context'
import delayManager from '@/services/delay'
import { showNotice } from '@/services/notice-service'
import { requestService } from '@/services/service-request'
import {
  findCurrentGroupMember,
  getRecord,
  isInteractableMember,
  memberDetails,
  resolveMember,
  type InteractableProxyMemberOccurrence,
  type ProxyGroupView,
  type ProxyViewV1,
  type ResolvedProxyMember,
} from '@/types/proxy-view'
import { debugLog } from '@/utils/debug'
import { compareByDelay, DEFAULT_DELAY_TIMEOUT } from '@/utils/delay'
import { extractRegionCode } from '@/utils/region-code'

const STORAGE_KEY_GROUP = 'clash-verge-selected-proxy-group'
const STORAGE_KEY_SORT_TYPE = 'clash-verge-proxy-sort-type'

const AUTO_CHECK_DEFAULT_INTERVAL_MINUTES = 5
const AUTO_CHECK_INITIAL_DELAY_MS = 100
const PROXY_MENU_MAX_HEIGHT = 340
const PROXY_MENU_VIEWPORT_MARGIN = 10
const PROXY_MENU_MIN_WIDTH = 260
const PROXY_MENU_SIDE_MARGIN = 12

const FLOWER_PATH =
  'M50,4 C56,4 58,10 64,11.5 C70,13 75,8.5 80,12.5 C85,16.5 83,23 86.5,28 C90,33 96,33 96,39.5 C96,46 91.5,50 91.5,50 C91.5,50 96,54 96,60.5 C96,67 90,67 86.5,72 C83,77 85,83.5 80,87.5 C75,91.5 70,87 64,88.5 C58,90 56,96 50,96 C44,96 42,90 36,88.5 C30,87 25,91.5 20,87.5 C15,83.5 17,77 13.5,72 C10,67 4,67 4,60.5 C4,54 8.5,50 8.5,50 C8.5,50 4,46 4,39.5 C4,33 10,33 13.5,28 C17,23 15,16.5 20,12.5 C25,8.5 30,13 36,11.5 C42,10 44,4 50,4 Z'

const formatUptime = (uptimeMs: number) => {
  const hours = Math.floor(uptimeMs / 3600000)
  const minutes = Math.floor((uptimeMs % 3600000) / 60000)
  const seconds = Math.floor((uptimeMs % 60000) / 1000)
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const proxyMenuModifiers: PopperProps['modifiers'] = [
  {
    name: 'menuSize',
    enabled: true,
    phase: 'beforeRead',
    fn: ({ state }) => {
      const popper = state.elements.popper
      const anchor = state.elements.reference.getBoundingClientRect()
      const { clientHeight: viewportHeight, clientWidth: viewportWidth } =
        popper.ownerDocument.documentElement
      const availableHeight =
        Math.max(anchor.top, viewportHeight - anchor.bottom) -
        PROXY_MENU_VIEWPORT_MARGIN
      const width = Math.min(
        Math.max(anchor.width, PROXY_MENU_MIN_WIDTH),
        viewportWidth - PROXY_MENU_SIDE_MARGIN * 2,
      )
      popper.style.width = `${width}px`
      popper.style.setProperty(
        '--proxy-menu-max-height',
        `${Math.max(120, Math.min(PROXY_MENU_MAX_HEIGHT, availableHeight))}px`,
      )
      state.rects.popper.width = popper.offsetWidth
      state.rects.popper.height = popper.offsetHeight
    },
  },
  {
    name: 'preventOverflow',
    options: { padding: PROXY_MENU_SIDE_MARGIN },
  },
  {
    name: 'showMenu',
    enabled: true,
    phase: 'beforeWrite',
    requires: ['computeStyles'],
    fn: ({ state }) => {
      state.styles.popper.visibility = 'visible'
    },
  },
]

interface ProxyOption {
  memberIndex: number
  member: ResolvedProxyMember
  value: string
  name: string
  disabled: boolean
}

interface RuleEntry {
  group: ProxyGroupView
  ruleCount: number
  isDefault: boolean
}

interface ChainLevel {
  group: Pick<ProxyGroupView, 'name' | 'members' | 'fixed'>
  current?: InteractableProxyMemberOccurrence
}

const SELECTABLE_GROUP_TYPES = ['Selector', 'URLTest', 'Fallback']

const ENTRY_SELECT = 'entry'
const levelSelect = (groupName: string) => `level:${groupName}`

const resolveChain = (view: ProxyViewV1, entry: ProxyGroupView) => {
  const levels: ChainLevel[] = []
  let group: ProxyGroupView | undefined = entry
  while (group) {
    const current = findCurrentGroupMember(view, group)
    levels.push({ group, current })
    group =
      current?.member.kind === 'group' &&
      SELECTABLE_GROUP_TYPES.includes(current.member.group.type)
        ? current.member.group
        : undefined
  }
  return levels
}

function getDelayPillColors(delayValue: number): {
  bg: string
  color: string
} {
  if (delayValue <= 0 || delayValue >= 10000) {
    return { bg: 'var(--fc-block)', color: 'var(--fc-sub)' }
  }
  if (delayValue < 200) {
    return { bg: 'var(--fc-ok-soft)', color: 'var(--fc-ok)' }
  }
  if (delayValue < 500) {
    return { bg: 'var(--fc-warn-soft)', color: 'var(--fc-warn)' }
  }
  return { bg: 'var(--fc-bad-soft)', color: 'var(--fc-bad)' }
}

const optionValue = (memberIndex: number, member: ResolvedProxyMember) =>
  `${memberIndex}:${
    member.kind === 'node' ? member.node.recordId : member.ref.name
  }`

const sortProxyOptions = (
  options: ProxyOption[],
  sortType: 0 | 1,
  delayOf: (member: ResolvedProxyMember) => number,
  latencyTimeout?: number,
) => {
  if (sortType === 0) return options

  const effectiveTimeout =
    typeof latencyTimeout === 'number' && latencyTimeout > 0
      ? latencyTimeout
      : DEFAULT_DELAY_TIMEOUT

  return options
    .map((option) => ({ option, delay: delayOf(option.member) }))
    .sort((a, b) => {
      const byDelay = compareByDelay(a.delay, b.delay, effectiveTimeout)
      return byDelay || a.option.name.localeCompare(b.option.name)
    })
    .map(({ option }) => option)
}

interface PersistentSelectProps {
  label: string
  displayValue: React.ReactNode
  open: boolean
  disabled: boolean
  inline?: boolean
  keepOpenRef: React.RefObject<HTMLElement | null>
  onOpenChange: (open: boolean) => void
  renderOptions: () => React.ReactNode
}

const PersistentSelect = ({
  label,
  displayValue,
  open,
  disabled,
  inline = false,
  keepOpenRef,
  onOpenChange,
  renderOptions,
}: PersistentSelectProps) => {
  const id = useId()
  const labelId = `${id}-label`
  const valueId = `${id}-value`
  const listboxId = `${id}-listbox`
  const anchorRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const popperOptions = useMemo<PopperProps['popperOptions']>(
    () => ({
      onFirstUpdate: () => {
        const list = listRef.current
        const paper = list?.parentElement
        const item =
          list?.querySelector<HTMLElement>(
            '[aria-selected="true"]:not([aria-disabled="true"])',
          ) ??
          list?.querySelector<HTMLElement>(
            '[role="option"]:not([aria-disabled="true"])',
          )
        if (!item || !paper) return

        item.focus({ preventScroll: true })
        paper.scrollTop +=
          item.getBoundingClientRect().top -
          paper.getBoundingClientRect().top -
          (paper.clientHeight - item.offsetHeight) / 2
      },
    }),
    [],
  )

  useEffect(() => {
    if (!open) return

    const closeFromKeyboard = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        onOpenChange(false)
      } else if (event.key === 'Escape') {
        onOpenChange(false)
        anchorRef.current?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('keydown', closeFromKeyboard)
    return () => document.removeEventListener('keydown', closeFromKeyboard)
  }, [onOpenChange, open])

  return (
    <ClickAwayListener
      onClickAway={(event) => {
        if (!open) return
        const target = event.target
        if (target instanceof Node && keepOpenRef.current?.contains(target)) {
          return
        }
        onOpenChange(false)
      }}
    >
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <ButtonBase
          ref={anchorRef}
          type="button"
          role="combobox"
          aria-labelledby={`${labelId} ${valueId}`}
          aria-haspopup="listbox"
          aria-controls={open ? listboxId : undefined}
          aria-expanded={open}
          disabled={disabled}
          onClick={() => onOpenChange(!open)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              onOpenChange(true)
            }
          }}
          sx={{
            width: '100%',
            minWidth: 0,
            height: inline ? 34 : 'auto',
            borderRadius: inline ? '11px' : '13px',
            border: '1px solid',
            borderColor: open ? 'var(--fc-primary)' : 'var(--fc-line)',
            bgcolor: open ? 'var(--fc-primary-soft)' : 'var(--fc-card)',
            px: '11px',
            py: inline ? 0 : '7px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
            textAlign: 'left',
            opacity: disabled ? 0.55 : 1,
            transition:
              'border-color 140ms ease-out, background-color 140ms ease-out',
            '&:hover': !disabled
              ? {
                  bgcolor: 'var(--fc-block)',
                  borderColor: 'var(--fc-primary)',
                }
              : undefined,
          }}
        >
          <Box
            sx={{
              minWidth: 0,
              flex: 1,
              display: 'flex',
              flexDirection: inline ? 'row' : 'column',
              alignItems: inline ? 'center' : 'stretch',
              gap: inline ? '7px' : '1.5px',
            }}
          >
            <Box
              component="span"
              id={labelId}
              sx={{
                fontSize: inline ? 11 : 10.5,
                fontWeight: 600,
                color: 'var(--fc-sub)',
                lineHeight: 1.15,
                flexShrink: 0,
                whiteSpace: 'nowrap',
              }}
            >
              {label}
            </Box>
            <Box
              id={valueId}
              sx={{
                fontSize: 12.5,
                fontWeight: 700,
                color: 'var(--fc-fg)',
                minWidth: 0,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {displayValue}
            </Box>
          </Box>
          <ArrowDropDown
            sx={{
              fontSize: 16,
              flexShrink: 0,
              color: open ? 'var(--fc-primary)' : 'var(--fc-sub)',
              transform: open ? 'rotate(180deg)' : undefined,
              transition: 'transform 160ms ease-out',
            }}
          />
        </ButtonBase>

        <Popper
          open={open}
          anchorEl={anchorRef.current}
          placement="bottom-start"
          modifiers={proxyMenuModifiers}
          popperOptions={popperOptions}
          sx={{
            visibility: 'hidden',
            zIndex: (theme) => theme.zIndex.modal,
          }}
        >
          <Paper
            elevation={0}
            sx={{
              mt: '5px',
              maxHeight: `var(--proxy-menu-max-height, ${PROXY_MENU_MAX_HEIGHT}px)`,
              overflowY: 'auto',
              borderRadius: '16px',
              bgcolor: 'var(--fc-card)',
              boxShadow: 'var(--fc-popper-shadow)',
              border: '0.5px solid var(--fc-line)',
              p: '6px',
            }}
          >
            <MenuList
              ref={listRef}
              id={listboxId}
              role="listbox"
              aria-labelledby={labelId}
              variant="selectedMenu"
              sx={{ p: 0 }}
              onClick={(event) => {
                if (!(event.target as Element).closest('[role="option"]'))
                  return
                onOpenChange(false)
                anchorRef.current?.focus({ preventScroll: true })
              }}
            >
              {open && renderOptions()}
            </MenuList>
          </Paper>
        </Popper>
      </Box>
    </ClickAwayListener>
  )
}

interface PersistentProxySelectProps
  extends Omit<PersistentSelectProps, 'displayValue' | 'renderOptions'> {
  view: ProxyViewV1
  level: ChainLevel
  sortType: ProxySortType
  latencyTimeout?: number
  onChange: (groupName: string, proxyName: string, fixed?: string) => void
}

const ProxyMenuOption = memo(function ProxyMenuOption({
  option,
  selected,
  isFixed,
  fixedProxyInUsed,
  delay,
  onChange,
}: {
  option: ProxyOption
  selected: boolean
  isFixed: boolean
  fixedProxyInUsed: boolean
  delay: number
  onChange: (proxyName: string) => void
}) {
  const pillStyle = getDelayPillColors(delay)
  const region = extractRegionCode(option.name)

  return (
    <MenuItem
      role="option"
      aria-selected={selected}
      selected={selected}
      disabled={option.disabled}
      onClick={() => {
        if (!option.disabled) onChange(option.name)
      }}
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        gap: 1,
        borderRadius: '11px',
        px: '9px',
        py: '7px',
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            minWidth: 0,
          }}
        >
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 17,
              px: '5px',
              borderRadius: '5px',
              bgcolor: 'var(--fc-block)',
              color: 'var(--fc-sub)',
              fontSize: 9.5,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {region}
          </Box>
          <Typography
            title={option.name}
            noWrap
            sx={{ fontSize: 12, fontWeight: 600, color: 'var(--fc-fg)' }}
          >
            {isFixed && (
              <span style={{ opacity: fixedProxyInUsed ? 1 : 0.45 }}>📌 </span>
            )}
            {option.name}
          </Typography>
        </Box>
        <Typography
          variant="caption"
          noWrap
          sx={{
            display: 'block',
            fontSize: 10.5,
            color: 'var(--fc-sub)',
          }}
        >
          {memberDetails(option.member)?.type}
        </Typography>
      </Box>
      {!option.disabled && (
        <Box
          component="span"
          data-numeric
          sx={{
            px: '7px',
            py: '2px',
            borderRadius: '999px',
            fontSize: 10.5,
            fontWeight: 600,
            bgcolor: pillStyle.bg,
            color: pillStyle.color,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {delayManager.formatDelay(delay)}
        </Box>
      )}
    </MenuItem>
  )
})

const PersistentProxySelect = ({
  view,
  level: { group, current },
  sortType,
  latencyTimeout,
  onChange,
  ...props
}: PersistentProxySelectProps) => {
  const groupName = group.name
  const fixed = group.fixed
  const selectedName = current?.member.ref.name ?? ''
  const value = current ? optionValue(current.memberIndex, current.member) : ''
  const fixedProxyInUsed = selectedName === fixed

  const delays = useGroupDelays(groupName, current?.member, props.open)

  const options = useMemo(() => {
    if (typeof delays === 'number') return []
    const unsorted = group.members.map((memberRef, memberIndex) => {
      const member = resolveMember(view, memberRef)
      return {
        memberIndex,
        member,
        value: optionValue(memberIndex, member),
        name: member.ref.name,
        disabled: !isInteractableMember(member),
      }
    })
    return sortType === 2
      ? unsorted.sort((a, b) => a.name.localeCompare(b.name))
      : sortProxyOptions(unsorted, sortType, delays.of, latencyTimeout)
  }, [delays, group.members, latencyTimeout, sortType, view])

  const handleChange = useCallback(
    (proxyName: string) => onChange(groupName, proxyName, fixed),
    [fixed, groupName, onChange],
  )

  return (
    <PersistentSelect
      {...props}
      displayValue={selectedName || '—'}
      renderOptions={() =>
        options.map((option) => {
          const selected = option.value === value
          const isFixed = option.name === fixed
          const delay = option.disabled
            ? -1
            : delayManager.getDelayFix(option.member, groupName)

          return (
            <ProxyMenuOption
              key={option.value}
              option={option}
              selected={selected}
              isFixed={isFixed}
              fixedProxyInUsed={fixedProxyInUsed}
              delay={delay}
              onChange={handleChange}
            />
          )
        })
      }
    />
  )
}

export const CurrentProxyCard = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const { proxyView } = useProxiesData()
  const { rules } = useRulesData()
  const { clashConfig } = useClashConfigData()
  const { refreshProxy } = useAppRefreshers()
  const { isCoreDataPending } = useCoreDataStatus()
  const { verge, mutateVerge, patchVerge } = useVerge()
  const { current: currentProfile } = useProfiles()
  const { indicator: systemProxyOn, toggleSystemProxy } = useSystemProxyState()
  const { runState, isTunModeAvailable, isLoading } = useSystemState()
  const uptime = useAppUptime()

  const tunEnabled = Boolean(verge?.enable_tun_mode && isTunModeAvailable)
  const isRunning = systemProxyOn || tunEnabled

  const autoDelayEnabled = verge?.enable_auto_delay_detection ?? false
  const defaultLatencyTimeout = verge?.default_latency_timeout
  const autoDelayIntervalMs = useMemo(() => {
    const rawInterval = verge?.auto_delay_detection_interval_minutes
    const intervalMinutes =
      typeof rawInterval === 'number' && rawInterval > 0
        ? rawInterval
        : AUTO_CHECK_DEFAULT_INTERVAL_MINUTES
    return Math.max(1, Math.round(intervalMinutes)) * 60 * 1000
  }, [verge?.auto_delay_detection_interval_minutes])
  const currentProfileId = currentProfile?.uid || null

  const getProfileStorageKey = useCallback(
    (baseKey: string) =>
      currentProfileId ? `${baseKey}:${currentProfileId}` : baseKey,
    [currentProfileId],
  )

  const readProfileScopedItem = useCallback(
    (baseKey: string) => {
      if (typeof window === 'undefined') return null
      const profileKey = getProfileStorageKey(baseKey)
      const profileValue = localStorage.getItem(profileKey)
      if (profileValue != null) {
        return profileValue
      }

      return profileKey !== baseKey ? localStorage.getItem(baseKey) : null
    },
    [getProfileStorageKey],
  )

  useEffect(() => {
    const profileKey = getProfileStorageKey(STORAGE_KEY_GROUP)
    if (profileKey === STORAGE_KEY_GROUP) return
    if (localStorage.getItem(profileKey) != null) return
    const legacyValue = localStorage.getItem(STORAGE_KEY_GROUP)
    if (legacyValue == null) return
    localStorage.removeItem(STORAGE_KEY_GROUP)
    localStorage.setItem(profileKey, legacyValue)
  }, [getProfileStorageKey])

  const writeProfileScopedItem = useCallback(
    (baseKey: string, value: string) => {
      if (typeof window === 'undefined') return
      const profileKey = getProfileStorageKey(baseKey)
      localStorage.setItem(profileKey, value)
      if (profileKey !== baseKey) {
        localStorage.removeItem(baseKey)
      }
    },
    [getProfileStorageKey],
  )

  const onSelectionError = useCallback(
    (error: unknown) => {
      console.error('代理切换失败', error)
      refreshProxy()
    },
    [refreshProxy],
  )
  const { select } = useProxySelection({ onError: onSelectionError })

  const mode = clashConfig?.mode?.toLowerCase() || 'rule'
  const isGlobalMode = mode === 'global'
  const isDirectMode = mode === 'direct'

  const [sortType, setSortType] = useState<ProxySortType>(() => {
    const savedSortType = localStorage.getItem(STORAGE_KEY_SORT_TYPE)
    return savedSortType ? (Number(savedSortType) as ProxySortType) : 0
  })

  const [pickedGroupName, setPickedGroupName] = useState('')
  const [openSelect, setOpenSelect] = useState<string | null>(null)
  const [openSelectMode, setOpenSelectMode] = useState(mode)
  if (openSelectMode !== mode) {
    setOpenSelectMode(mode)
    setOpenSelect(null)
  }

  const delayButtonRef = useRef<HTMLButtonElement>(null)
  const autoCheckInProgressRef = useRef(false)

  const entries = useMemo<RuleEntry[]>(() => {
    if (!proxyView) return []
    const isSelectable = (group: ProxyGroupView) =>
      !group.hidden && SELECTABLE_GROUP_TYPES.includes(group.type)
    const ruleCounts = new Map<string, number>()
    for (const { proxy } of rules) {
      ruleCounts.set(proxy, (ruleCounts.get(proxy) ?? 0) + 1)
    }
    const matchTarget = rules.find(({ type }) => type === 'Match')?.proxy
    const ruleEntries = [
      ...proxyView.groups,
      ...(proxyView.global ? [proxyView.global] : []),
    ]
      .filter(isSelectable)
      .flatMap((group) => {
        const ruleCount = ruleCounts.get(group.name)
        return ruleCount
          ? [{ group, ruleCount, isDefault: group.name === matchTarget }]
          : []
      })
    return ruleEntries.length > 0
      ? ruleEntries
      : proxyView.groups.filter(isSelectable).map((group) => ({
          group,
          ruleCount: 0,
          isDefault: false,
        }))
  }, [proxyView, rules])

  const selectedGroupName = useMemo(() => {
    if (isDirectMode) return 'DIRECT'
    if (!proxyView) return ''
    if (isGlobalMode) return proxyView.global?.name ?? 'GLOBAL'

    const hasEntry = (name: string | null) =>
      !!name && entries.some(({ group }) => group.name === name)
    if (hasEntry(pickedGroupName)) return pickedGroupName
    const savedGroup = readProfileScopedItem(STORAGE_KEY_GROUP)
    if (hasEntry(savedGroup)) return savedGroup!

    const defaultEntry =
      entries.find(({ isDefault }) => isDefault) ??
      entries.reduce<RuleEntry | undefined>(
        (most, entry) =>
          most && most.ruleCount >= entry.ruleCount ? most : entry,
        undefined,
      )
    return defaultEntry?.group.name ?? ''
  }, [
    entries,
    isDirectMode,
    isGlobalMode,
    pickedGroupName,
    proxyView,
    readProfileScopedItem,
  ])

  const selectedEntry =
    isGlobalMode || isDirectMode
      ? undefined
      : entries.find(({ group }) => group.name === selectedGroupName)
  const selectedGroup = isGlobalMode ? proxyView?.global : selectedEntry?.group

  const levels = useMemo<ChainLevel[]>(() => {
    if (!proxyView) return []
    if (isDirectMode) {
      const node =
        proxyView.direct == null
          ? undefined
          : getRecord(proxyView, proxyView.direct)
      return node
        ? [
            {
              group: { name: 'DIRECT', members: [] },
              current: {
                memberIndex: 0,
                member: {
                  kind: 'node',
                  ref: {
                    kind: 'node',
                    name: node.name,
                    recordId: node.recordId,
                  },
                  node,
                },
              },
            },
          ]
        : []
    }
    return selectedGroup ? resolveChain(proxyView, selectedGroup) : []
  }, [isDirectMode, proxyView, selectedGroup])

  const leafLevel = levels.at(-1)
  const leafGroupName = leafLevel?.group.name ?? ''

  const handleGroupChange = useCallback(
    (newGroupName: string) => {
      if (isGlobalMode || isDirectMode) return
      setPickedGroupName(newGroupName)
      writeProfileScopedItem(STORAGE_KEY_GROUP, newGroupName)
    },
    [isDirectMode, isGlobalMode, writeProfileScopedItem],
  )

  const currentMember = leafLevel?.current?.member
  const currentProxy = currentMember ? memberDetails(currentMember) : undefined
  const selectedProxyName = currentMember?.ref.name ?? ''

  const currentDelay = useGroupDelays(
    leafGroupName,
    currentMember,
    false,
  ) as number

  const checkCurrentProxyDelay = useEffectEvent(async () => {
    if (autoCheckInProgressRef.current || isDirectMode) return
    if (!leafGroupName || !currentMember) return

    autoCheckInProgressRef.current = true
    const timeout = verge?.default_latency_timeout || 10000

    try {
      debugLog(
        `[CurrentProxyCard] 自动检测当前节点延迟，组: ${leafGroupName}, 节点: ${selectedProxyName}`,
      )
      await delayManager.checkDelay(currentMember, leafGroupName, timeout)
    } catch (error) {
      console.error('[CurrentProxyCard] 自动检测延迟失败:', error)
    } finally {
      autoCheckInProgressRef.current = false
      refreshProxy()
    }
  })

  useEffect(() => {
    if (
      isDirectMode ||
      !autoDelayEnabled ||
      !leafGroupName ||
      !selectedProxyName
    )
      return

    let disposed = false
    let intervalTimer: ReturnType<typeof setTimeout> | null = null
    let initialTimer: ReturnType<typeof setTimeout> | null = null

    const runAndSchedule = async () => {
      if (disposed) return
      await checkCurrentProxyDelay()
      if (disposed) return
      intervalTimer = setTimeout(runAndSchedule, autoDelayIntervalMs)
    }

    initialTimer = setTimeout(async () => {
      await checkCurrentProxyDelay()
      if (disposed) return
      intervalTimer = setTimeout(runAndSchedule, autoDelayIntervalMs)
    }, AUTO_CHECK_INITIAL_DELAY_MS)

    return () => {
      disposed = true
      if (initialTimer) clearTimeout(initialTimer)
      if (intervalTimer) clearTimeout(intervalTimer)
    }
  }, [
    autoDelayIntervalMs,
    isDirectMode,
    leafGroupName,
    selectedProxyName,
    autoDelayEnabled,
  ])

  const handleSortTypeChange = useCallback(() => {
    const newSortType = ((sortType + 1) % 3) as ProxySortType
    setSortType(newSortType)
    localStorage.setItem(STORAGE_KEY_SORT_TYPE, newSortType.toString())
  }, [sortType])

  const delayLevel =
    levels.find(({ group }) => openSelect === levelSelect(group.name)) ??
    leafLevel

  const handleCheckDelay = useLockFn(async () => {
    if (!proxyView || !delayLevel || isDirectMode) return
    const groupName = delayLevel.group.name
    const timeout = verge?.default_latency_timeout || 10000

    const interactable = delayLevel.group.members
      .map((member) => resolveMember(proxyView, member))
      .filter(isInteractableMember)
      .filter(({ ref }) => ref.name !== 'DIRECT' && ref.name !== 'REJECT')

    if (interactable.length > 0) {
      try {
        await delayManager.checkListDelay(interactable, groupName, timeout)
      } catch (error) {
        console.error(
          `[CurrentProxyCard] 延迟测试出错，组: ${groupName}`,
          error,
        )
      }
    }
    refreshProxy()
  })

  // Unified Takeover Controls (System Proxy + TUN + 12-petal Bloom button)
  const handleToggleSysProxy = useLockFn(async (next: boolean) => {
    if (next && !isLoading && runState.mode === 'NotRunning') {
      showNotice.error('settings.feedback.errors.sysproxy.coreNotReady')
      return
    }
    try {
      await toggleSystemProxy(next)
    } catch (err) {
      showNotice.error(err)
    }
  })

  const handleToggleTun = useLockFn(async (next: boolean) => {
    if (next && !isTunModeAvailable) {
      requestService({
        reason: 'tunNeedsService',
        restore: { enable_tun_mode: next },
      })
      return
    }
    try {
      mutateVerge((prev) => ({ ...prev, enable_tun_mode: next }))
      await patchVerge({ enable_tun_mode: next })
    } catch (err) {
      void mutateVerge()
      showNotice.error(err)
    }
  })

  const handleFlowerToggle = useLockFn(async () => {
    if (isRunning) {
      if (systemProxyOn) await handleToggleSysProxy(false)
      if (tunEnabled) await handleToggleTun(false)
    } else {
      await handleToggleSysProxy(true)
    }
  })

  const takeoverLabel = useMemo(() => {
    if (!isRunning) return `○ ${t('shared.statuses.disabled')}`
    const parts: string[] = []
    if (systemProxyOn)
      parts.push(t('settings.sections.system.toggles.systemProxy'))
    if (tunEnabled) parts.push('TUN')
    return `● ${parts.join(' + ')}`
  }, [isRunning, systemProxyOn, tunEnabled, t])

  const sortLabel =
    sortType === 1
      ? t('proxies.page.tooltips.sortDelay')
      : sortType === 2
        ? t('proxies.page.tooltips.sortName')
        : t('proxies.page.tooltips.sortDefault')

  const SortIcon =
    sortType === 1
      ? SpeedRounded
      : sortType === 2
        ? SortByAlphaRounded
        : SortRounded

  const delayColors = getDelayPillColors(currentDelay)
  const regionCode = extractRegionCode(currentProxy?.name || selectedGroupName)

  return (
    <Box
      data-running={String(isRunning)}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        bgcolor: 'var(--fc-card)',
        borderRadius: '24px',
        boxShadow: 'var(--fc-card-shadow)',
        p: '15px 17px 14px',
        minWidth: 0,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '11px',
        '@container pane (max-width: 520px)': {
          borderRadius: '20px',
          p: '13px 14px 12px',
        },
      }}
    >
      {/* Quiet Organic Corner Scallop Ornament */}
      <Box
        component="svg"
        viewBox="0 0 100 100"
        aria-hidden="true"
        sx={{
          position: 'absolute',
          right: '-36px',
          top: '-46px',
          width: 240,
          height: 240,
          color: 'var(--fc-cookie)',
          pointerEvents: 'none',
          opacity: isRunning ? 1 : 0.35,
          transform: isRunning ? 'none' : 'scale(0.86) rotate(-14deg)',
          transition:
            'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), opacity 260ms ease-out',
        }}
      >
        <path fill="currentColor" d={FLOWER_PATH} />
      </Box>

      {/* Top Row: Status + Active Node Info + 12-Petal Bloom Button */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            minWidth: 0,
            flex: 1,
          }}
        >
          {/* Takeover Pill + Uptime + Proxies Link */}
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                px: '9px',
                py: '2px',
                borderRadius: '999px',
                bgcolor: isRunning ? 'var(--fc-ok-soft)' : 'var(--fc-block)',
                color: isRunning ? 'var(--fc-ok)' : 'var(--fc-sub)',
                fontSize: 11,
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              {takeoverLabel}
            </Box>
            <Box
              component="span"
              data-numeric
              sx={{
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                fontSize: 10.5,
                fontWeight: 600,
                px: '8px',
                py: '2px',
                borderRadius: '999px',
                bgcolor: 'var(--fc-block)',
                color: 'var(--fc-sub)',
                whiteSpace: 'nowrap',
              }}
            >
              {formatUptime(uptime)}
            </Box>
            <Tooltip title={t('layout.components.navigation.tabs.proxies')}>
              <IconButton
                size="small"
                onClick={() => navigate('/proxies')}
                aria-label={t('layout.components.navigation.tabs.proxies')}
                sx={{
                  width: 22,
                  height: 22,
                  borderRadius: '8px',
                  color: 'var(--fc-sub)',
                }}
              >
                <ChevronRight sx={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Active Node Identity + Protocol Tags */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: '13px',
                bgcolor: 'var(--fc-block)',
                color: 'var(--fc-fg)',
                display: 'grid',
                placeItems: 'center',
                fontSize: 12,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {regionCode}
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                title={currentProxy?.name ?? selectedGroupName}
                noWrap
                sx={{
                  fontSize: 'clamp(14.5px, 1.55vw, 17px)',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: 'var(--fc-fg)',
                  lineHeight: 1.25,
                }}
              >
                {isCoreDataPending
                  ? '...'
                  : currentProxy?.name ||
                    selectedGroupName ||
                    t('home.components.currentProxy.labels.noActiveNode')}
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '5px',
                  mt: '2px',
                  fontSize: 10.5,
                  color: 'var(--fc-sub)',
                }}
              >
                {currentProxy?.type && <span>{currentProxy.type}</span>}
                {currentProxy?.udp && (
                  <Box
                    component="span"
                    sx={{
                      px: '5px',
                      py: '0.5px',
                      borderRadius: '5px',
                      bgcolor: 'var(--fc-block)',
                      fontSize: 9.5,
                      fontWeight: 600,
                    }}
                  >
                    UDP
                  </Box>
                )}
                {currentProxy?.tfo && (
                  <Box
                    component="span"
                    sx={{
                      px: '5px',
                      py: '0.5px',
                      borderRadius: '5px',
                      bgcolor: 'var(--fc-block)',
                      fontSize: 9.5,
                      fontWeight: 600,
                    }}
                  >
                    TFO
                  </Box>
                )}
                {currentProxy && !isDirectMode && (
                  <Box
                    component="span"
                    data-numeric
                    sx={{
                      px: '7px',
                      py: '1px',
                      borderRadius: '999px',
                      bgcolor: delayColors.bg,
                      color: delayColors.color,
                      fontSize: 10.5,
                      fontWeight: 600,
                    }}
                  >
                    {delayManager.formatDelay(currentDelay)}
                  </Box>
                )}
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Signature 12-Petal Scalloped Bloom Start/Pause Button */}
        <Tooltip
          title={
            isRunning
              ? t('shared.actions.pause')
              : t('settings.sections.system.toggles.systemProxy')
          }
        >
          <Box
            component="button"
            type="button"
            aria-pressed={isRunning}
            onClick={() => void handleFlowerToggle()}
            sx={{
              position: 'relative',
              zIndex: 2,
              appearance: 'none',
              border: 0,
              bgcolor: 'transparent',
              width: 68,
              height: 68,
              p: 0,
              cursor: 'pointer',
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              '@container pane (max-width: 520px)': {
                width: 58,
                height: 58,
              },
              '&:hover .flower-svg': {
                transform: 'scale(1.05) rotate(12deg)',
              },
            }}
          >
            <Box
              component="svg"
              className="flower-svg"
              viewBox="0 0 100 100"
              aria-hidden="true"
              sx={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                color: 'var(--fc-primary)',
                filter: isDark
                  ? 'drop-shadow(0 6px 16px rgba(245, 148, 54, 0.32))'
                  : 'drop-shadow(0 6px 14px rgba(21, 108, 246, 0.28))',
                transform: isRunning ? 'none' : 'scale(0.86) rotate(-20deg)',
                opacity: isRunning ? 1 : 0.85,
                transition:
                  'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease-out',
              }}
            >
              <path fill="currentColor" d={FLOWER_PATH} />
            </Box>
            <Box
              component="span"
              sx={{
                position: 'relative',
                zIndex: 1,
                color: 'var(--fc-primary-fg)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {isRunning ? (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <rect x="6.5" y="5.5" width="4" height="13" rx="1.6" />
                  <rect x="13.5" y="5.5" width="4" height="13" rx="1.6" />
                </svg>
              ) : (
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M8.5 5.5v13l10.5-6.5z" />
                </svg>
              )}
            </Box>
          </Box>
        </Tooltip>
      </Box>

      {/* Mid Section: Compact Two-Row Rule Entry + Wide Group/Node Switchers */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          minWidth: 0,
        }}
      >
        {/* Row 1: Horizontal Rule Entry Capsule + Horizontal Ping & Sort Actions */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            minWidth: 0,
            flexWrap: 'wrap',
          }}
        >
          <PersistentSelect
            inline
            label={t(
              selectedEntry?.ruleCount
                ? 'home.components.currentProxy.labels.ruleTarget'
                : 'home.components.currentProxy.labels.group',
            )}
            displayValue={selectedGroupName || '—'}
            open={openSelect === ENTRY_SELECT}
            disabled={isGlobalMode || isDirectMode || !entries.length}
            keepOpenRef={delayButtonRef}
            onOpenChange={(open) => setOpenSelect(open ? ENTRY_SELECT : null)}
            renderOptions={() =>
              entries.map((entry) => {
                const { group, ruleCount } = entry
                const activeName = resolveChain(proxyView!, group).at(-1)
                  ?.current?.member.ref.name
                return (
                  <MenuItem
                    key={group.name}
                    role="option"
                    aria-selected={group.name === selectedGroupName}
                    selected={group.name === selectedGroupName}
                    onClick={() => handleGroupChange(group.name)}
                    sx={{ gap: 1, borderRadius: '11px', px: '9px', py: '7px' }}
                  >
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography
                        noWrap
                        sx={{ fontSize: 12, fontWeight: 600 }}
                        title={group.name}
                      >
                        {group.name}
                      </Typography>
                      {activeName && (
                        <Typography
                          noWrap
                          variant="caption"
                          sx={{
                            display: 'block',
                            fontSize: 10.5,
                            color: 'var(--fc-sub)',
                          }}
                        >
                          → {activeName}
                        </Typography>
                      )}
                    </Box>
                    {ruleCount > 0 && (
                      <Chip
                        size="small"
                        label={ruleCount}
                        sx={{
                          height: 20,
                          fontSize: 10,
                          bgcolor: 'var(--fc-block)',
                          color: 'var(--fc-sub)',
                        }}
                      />
                    )}
                  </MenuItem>
                )
              })
            }
          />

          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              flexShrink: 0,
            }}
          >
            <Box
              ref={delayButtonRef}
              component="button"
              type="button"
              disabled={isDirectMode || !delayLevel?.group.members.length}
              onClick={handleCheckDelay}
              title={t('home.components.currentProxy.actions.refreshDelay')}
              sx={{
                appearance: 'none',
                border: 0,
                bgcolor: 'var(--fc-block)',
                color: 'var(--fc-sub)',
                height: 34,
                px: '10px',
                borderRadius: '11px',
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition:
                  'background-color 140ms ease-out, color 140ms ease-out',
                '&:hover:not(:disabled)': {
                  bgcolor: 'var(--fc-block-hover)',
                  color: 'var(--fc-fg)',
                },
                '&:disabled': { opacity: 0.45, cursor: 'not-allowed' },
              }}
            >
              <NetworkCheckRounded sx={{ fontSize: 14, flexShrink: 0 }} />
              {t('tests.components.item.actions.test')}
            </Box>
            <Box
              component="button"
              type="button"
              onClick={handleSortTypeChange}
              title={sortLabel}
              sx={{
                appearance: 'none',
                border: 0,
                bgcolor: 'var(--fc-block)',
                color: 'var(--fc-sub)',
                height: 34,
                px: '10px',
                borderRadius: '11px',
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition:
                  'background-color 140ms ease-out, color 140ms ease-out',
                '&:hover': {
                  bgcolor: 'var(--fc-block-hover)',
                  color: 'var(--fc-fg)',
                },
              }}
            >
              <SortIcon sx={{ fontSize: 14, flexShrink: 0 }} />
              {sortLabel}
            </Box>
          </Box>
        </Box>

        {/* Row 2: Wide Strategy Group + Exit Node Grid */}
        {levels.length > 0 && proxyView ? (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns:
                levels.length === 2
                  ? 'minmax(0, 0.9fr) minmax(0, 1.35fr)'
                  : levels.length > 2
                    ? 'repeat(auto-fit, minmax(120px, 1fr))'
                    : 'minmax(0, 1fr)',
              gap: '8px',
              minWidth: 0,
              '@container pane (max-width: 520px)': {
                gridTemplateColumns: '1fr',
              },
            }}
          >
            {levels.map((level, idx) => (
              <PersistentProxySelect
                key={level.group.name}
                label={
                  idx === levels.length - 1
                    ? t('home.components.currentProxy.labels.proxy')
                    : level.group.name
                }
                view={proxyView}
                level={level}
                sortType={sortType}
                latencyTimeout={defaultLatencyTimeout ?? undefined}
                open={openSelect === levelSelect(level.group.name)}
                disabled={isDirectMode}
                keepOpenRef={delayButtonRef}
                onOpenChange={(open) =>
                  setOpenSelect(open ? levelSelect(level.group.name) : null)
                }
                onChange={select}
              />
            ))}
          </Box>
        ) : (
          <PersistentSelect
            label={t('home.components.currentProxy.labels.proxy')}
            displayValue="—"
            open={false}
            disabled
            keepOpenRef={delayButtonRef}
            onOpenChange={() => {}}
            renderOptions={() => null}
          />
        )}
      </Box>

      {/* Bottom Takeover Bar: Unified System Proxy + TUN + Locked Rule Mode */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          pt: '9px',
          borderTop: '0.5px solid var(--fc-line)',
          flexWrap: 'wrap',
        }}
      >
        <Box
          role="group"
          aria-label={t('home.page.cards.networkSettings')}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            p: '3px',
            borderRadius: '999px',
            bgcolor: 'var(--fc-block)',
          }}
        >
          <Box
            component="button"
            type="button"
            aria-pressed={systemProxyOn}
            onClick={() => void handleToggleSysProxy(!systemProxyOn)}
            sx={{
              appearance: 'none',
              border: 0,
              height: 26,
              px: '11px',
              borderRadius: '999px',
              fontSize: 11.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer',
              bgcolor: systemProxyOn
                ? isDark
                  ? 'var(--fc-primary)'
                  : 'var(--fc-card)'
                : 'transparent',
              color: systemProxyOn
                ? isDark
                  ? 'var(--fc-primary-fg)'
                  : 'var(--fc-fg)'
                : 'var(--fc-sub)',
              boxShadow:
                systemProxyOn && !isDark
                  ? '0 1px 3px rgba(15, 23, 42, 0.10)'
                  : 'none',
              transition:
                'background-color 150ms ease-out, color 150ms ease-out',
              '&:hover': !systemProxyOn ? { color: 'var(--fc-fg)' } : undefined,
            }}
          >
            <Box
              component="span"
              sx={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                bgcolor: systemProxyOn
                  ? isDark
                    ? 'var(--fc-primary-fg)'
                    : 'var(--fc-primary)'
                  : 'var(--fc-inset)',
              }}
            />
            {t('settings.sections.system.toggles.systemProxy')}
          </Box>

          <Box
            component="button"
            type="button"
            aria-pressed={tunEnabled}
            onClick={() => void handleToggleTun(!tunEnabled)}
            sx={{
              appearance: 'none',
              border: 0,
              height: 26,
              px: '11px',
              borderRadius: '999px',
              fontSize: 11.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer',
              bgcolor: tunEnabled
                ? isDark
                  ? 'var(--fc-primary)'
                  : 'var(--fc-card)'
                : 'transparent',
              color: tunEnabled
                ? isDark
                  ? 'var(--fc-primary-fg)'
                  : 'var(--fc-fg)'
                : 'var(--fc-sub)',
              boxShadow:
                tunEnabled && !isDark
                  ? '0 1px 3px rgba(15, 23, 42, 0.10)'
                  : 'none',
              transition:
                'background-color 150ms ease-out, color 150ms ease-out',
              '&:hover': !tunEnabled ? { color: 'var(--fc-fg)' } : undefined,
            }}
          >
            <Box
              component="span"
              sx={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                bgcolor: tunEnabled
                  ? isDark
                    ? 'var(--fc-primary-fg)'
                    : 'var(--fc-primary)'
                  : 'var(--fc-inset)',
              }}
            />
            {t('settings.sections.system.toggles.tunMode')}
          </Box>
        </Box>

        <Tooltip title={t('home.components.clashMode.ruleOnly')} arrow>
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              height: 26,
              px: '10px',
              borderRadius: '999px',
              bgcolor: 'var(--fc-block)',
              color: 'var(--fc-sub)',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'help',
              whiteSpace: 'nowrap',
            }}
          >
            <svg
              width="11.5"
              height="11.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            {t('home.components.clashMode.labels.rule')}
          </Box>
        </Tooltip>
      </Box>
    </Box>
  )
}
