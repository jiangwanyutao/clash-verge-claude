import { SvgIcon, type SvgIconProps } from '@mui/material'
import {
  ArrowDown as LucideArrowDown,
  ArrowDownAZ as LucideArrowDownAZ,
  ArrowDownToLine as LucideArrowDownToLine,
  ArrowLeftRight as LucideArrowLeftRight,
  ArrowUpDown as LucideArrowUpDown,
  ArrowUpToLine as LucideArrowUpToLine,
  Blocks as LucideBlocks,
  Boxes as LucideBoxes,
  CaseSensitive as LucideCaseSensitive,
  Check as LucideCheck,
  ChevronDown as LucideChevronDown,
  ChevronRight as LucideChevronRight,
  ChevronUp as LucideChevronUp,
  CircleCheck as LucideCircleCheck,
  CircleExclamationPoint as LucideCircleExclamationPoint,
  CirclePause as LucideCirclePause,
  CirclePlay as LucideCirclePlay,
  CircleQuestionMark as LucideCircleQuestionMark,
  ClipboardPaste as LucideClipboardPaste,
  Clock as LucideClock,
  ClockArrowLeft as LucideClockArrowLeft,
  CloudDownload as LucideCloudDownload,
  CloudUpload as LucideCloudUpload,
  Code as LucideCode,
  Columns3 as LucideColumns3,
  Copy as LucideCopy,
  Database as LucideDatabase,
  Download as LucideDownload,
  Earth as LucideEarth,
  Ellipsis as LucideEllipsis,
  ExternalLink as LucideExternalLink,
  Eye as LucideEye,
  EyeOff as LucideEyeOff,
  FileCode as LucideFileCode,
  FileText as LucideFileText,
  Flame as LucideFlame,
  FlaskConical as LucideFlaskConical,
  FolderOpen as LucideFolderOpen,
  Gauge as LucideGauge,
  Globe as LucideGlobe,
  GripVertical as LucideGripVertical,
  House as LucideHouse,
  Inbox as LucideInbox,
  Info as LucideInfo,
  LayoutGrid as LucideLayoutGrid,
  Link2 as LucideLink2,
  ListChecks as LucideListChecks,
  ListFilter as LucideListFilter,
  LocateFixed as LucideLocateFixed,
  Maximize2 as LucideMaximize2,
  Minimize2 as LucideMinimize2,
  Minus as LucideMinus,
  Network as LucideNetwork,
  Paintbrush as LucidePaintbrush,
  Pencil as LucidePencil,
  Plus as LucidePlus,
  QrCode as LucideQrCode,
  RefreshCw as LucideRefreshCw,
  Regex as LucideRegex,
  Repeat as LucideRepeat,
  RotateCw as LucideRotateCw,
  Route as LucideRoute,
  Rows3 as LucideRows3,
  Rss as LucideRss,
  ScrollText as LucideScrollText,
  Search as LucideSearch,
  SearchX as LucideSearchX,
  Server as LucideServer,
  Settings as LucideSettings,
  ShieldCheck as LucideShieldCheck,
  Shuffle as LucideShuffle,
  Square as LucideSquare,
  SquareCheck as LucideSquareCheck,
  SquareCode as LucideSquareCode,
  SquareMinus as LucideSquareMinus,
  Table2 as LucideTable2,
  Trash as LucideTrash,
  TriangleExclamationPoint as LucideTriangleExclamationPoint,
  Undo2 as LucideUndo2,
  Unlink as LucideUnlink,
  Wifi as LucideWifi,
  WifiOff as LucideWifiOff,
  WholeWord as LucideWholeWord,
  X as LucideX,
} from 'lucide-react'
import type { ElementType } from 'react'
import { FaGithub } from 'react-icons/fa6'

const wrap = (Icon: ElementType) =>
  function MuiLucideIcon({ style, ...rest }: SvgIconProps) {
    return (
      <SvgIcon component={Icon} {...rest} style={{ fill: 'none', ...style }} />
    )
  }

const wrapFilled = (Icon: ElementType) =>
  function MuiFilledIcon(props: SvgIconProps) {
    return <SvgIcon component={Icon} inheritViewBox {...props} />
  }

export const AccessTimeRounded = wrap(LucideClock)
export const Add = wrap(LucidePlus)
export const AdminPanelSettingsOutlined = wrap(LucideShieldCheck)
export const AltRouteOutlined = wrap(LucideRoute)
export const ArrowDownward = wrap(LucideArrowDown)
export const ArrowDropDown = wrap(LucideChevronDown)
export const BlocksOutlined = wrap(LucideBlocks)
export const BoxesOutlined = wrap(LucideBoxes)
export const CaseSensitiveRounded = wrap(LucideCaseSensitive)
export const CheckBoxOutlineBlankRounded = wrap(LucideSquare)
export const CheckBoxRounded = wrap(LucideSquareCheck)
export const CheckCircleOutlineRounded = wrap(LucideCircleCheck)
export const CheckCircleOutlined = wrap(LucideCircleCheck)
export const CheckRounded = wrap(LucideCheck)
export const ChevronRight = wrap(LucideChevronRight)
export const ChevronRightRounded = wrap(LucideChevronRight)
export const ClearRounded = wrap(LucideX)
export const Close = wrap(LucideX)
export const CloseFullscreenRounded = wrap(LucideMinimize2)
export const CloseRounded = wrap(LucideX)
export const CloudDownloadRounded = wrap(LucideCloudDownload)
export const CloudUploadOutlined = wrap(LucideCloudUpload)
export const CodeRounded = wrap(LucideCode)
export const ContentCopy = wrap(LucideCopy)
export const ContentCopyRounded = wrap(LucideCopy)
export const ContentPasteRounded = wrap(LucideClipboardPaste)
export const CropSquare = wrap(LucideSquare)
export const Delete = wrap(LucideTrash)
export const DeleteForeverRounded = wrap(LucideTrash)
export const DeleteOutlined = wrap(LucideTrash)
export const DeleteRounded = wrap(LucideTrash)
export const DnsOutlined = wrap(LucideServer)
export const DownloadRounded = wrap(LucideDownload)
export const DragIndicator = wrap(LucideGripVertical)
export const DragIndicatorRounded = wrap(LucideGripVertical)
export const EditRounded = wrap(LucidePencil)
export const ErrorOutlineRounded = wrap(LucideCircleExclamationPoint)
export const ExpandLess = wrap(LucideChevronUp)
export const ExpandLessRounded = wrap(LucideChevronUp)
export const ExpandMore = wrap(LucideChevronDown)
export const ExpandMoreRounded = wrap(LucideChevronDown)
export const FeaturedPlayListRounded = wrap(LucideListChecks)
export const FilterListOutlined = wrap(LucideListFilter)
export const FileCodeOutlined = wrap(LucideFileCode)
export const FilterNone = wrap(LucideCopy)
export const FolderOpenOutlined = wrap(LucideFolderOpen)
export const FormatPaintRounded = wrap(LucidePaintbrush)
export const GitHub = wrapFilled(FaGithub)
export const HelpOutlineRounded = wrap(LucideCircleQuestionMark)
export const HistoryEduOutlined = wrap(LucideScrollText)
export const HomeOutlined = wrap(LucideHouse)
export const InboxRounded = wrap(LucideInbox)
export const IndeterminateCheckBoxRounded = wrap(LucideSquareMinus)
export const InfoOutlined = wrap(LucideInfo)
export const InfoRounded = wrap(LucideInfo)
export const KeyboardArrowUp = wrap(LucideChevronUp)
export const LanOutlined = wrap(LucideNetwork)
export const LanRounded = wrap(LucideNetwork)
export const LanguageRounded = wrap(LucideGlobe)
export const LaunchOutlined = wrap(LucideExternalLink)
export const Link = wrap(LucideLink2)
export const LinkOff = wrap(LucideUnlink)
export const LocalFireDepartmentRounded = wrap(LucideFlame)
export const Minimize = wrap(LucideMinus)
export const MoreHorizRounded = wrap(LucideEllipsis)
export const MyLocationRounded = wrap(LucideLocateFixed)
export const NetworkCheckRounded = wrap(LucideWifi)
export const OpenInFullRounded = wrap(LucideMaximize2)
export const OpenInNewRounded = wrap(LucideExternalLink)
export const PauseCircleOutlineRounded = wrap(LucideCirclePause)
export const PlayCircleOutlineRounded = wrap(LucideCirclePlay)
export const PublicOutlined = wrap(LucideEarth)
export const QrCodeRounded = wrap(LucideQrCode)
export const RefreshOutlined = wrap(LucideRefreshCw)
export const RefreshRounded = wrap(LucideRefreshCw)
export const RegexRounded = wrap(LucideRegex)
export const RestartAltRounded = wrap(LucideRotateCw)
export const RestoreRounded = wrap(LucideClockArrowLeft)
export const RssFeedOutlined = wrap(LucideRss)
export const ScienceOutlined = wrap(LucideFlaskConical)
export const SearchOffRounded = wrap(LucideSearchX)
export const SearchRounded = wrap(LucideSearch)
export const SettingsOutlined = wrap(LucideSettings)
export const SettingsRounded = wrap(LucideSettings)
export const Shuffle = wrap(LucideShuffle)
export const SortByAlphaRounded = wrap(LucideArrowDownAZ)
export const SortRounded = wrap(LucideArrowUpDown)
export const SpeedRounded = wrap(LucideGauge)
export const SquareCodeOutlined = wrap(LucideSquareCode)
export const StorageOutlined = wrap(LucideDatabase)
export const SwapHorizOutlined = wrap(LucideArrowLeftRight)
export const SwapVertRounded = wrap(LucideArrowUpDown)
export const SwitchAccessShortcutRounded = wrap(LucideRepeat)
export const TableChartRounded = wrap(LucideTable2)
export const TableRowsRounded = wrap(LucideRows3)
export const TextSnippetOutlined = wrap(LucideFileText)
export const UndoRounded = wrap(LucideUndo2)
export const VerticalAlignBottomRounded = wrap(LucideArrowDownToLine)
export const VerticalAlignTopRounded = wrap(LucideArrowUpToLine)
export const ViewColumnRounded = wrap(LucideColumns3)
export const ViewModuleRounded = wrap(LucideLayoutGrid)
export const VisibilityOffOutlined = wrap(LucideEyeOff)
export const VisibilityOffRounded = wrap(LucideEyeOff)
export const VisibilityOutlined = wrap(LucideEye)
export const VisibilityRounded = wrap(LucideEye)
export const WarningRounded = wrap(LucideTriangleExclamationPoint)
export const WholeWordRounded = wrap(LucideWholeWord)
export const WifiTetheringOffRounded = wrap(LucideWifiOff)
export const WifiTetheringRounded = wrap(LucideWifi)
