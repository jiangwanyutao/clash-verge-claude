import { Box, Typography } from '@mui/material'
import { Rule } from 'tauri-plugin-mihomo-api'

interface Props {
  value: Rule
  lineNo: number
}

const getTargetColors = (text: string) => {
  if (text === 'REJECT' || text === 'REJECT-DROP') {
    return { bg: 'var(--fc-bad-soft)', color: 'var(--fc-bad)' }
  }
  if (text === 'DIRECT') {
    return { bg: 'var(--fc-block)', color: 'var(--fc-sub)' }
  }
  return { bg: 'var(--fc-ok-soft)', color: 'var(--fc-ok)' }
}

const RuleItem = ({ value, lineNo }: Props) => {
  const typeLabel =
    typeof value.type === 'string' ? value.type : value.type.Unknown
  const badge = getTargetColors(value.proxy)

  return (
    <Box
      data-numeric
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        px: '14px',
        py: '8px',
        borderBottom: '0.5px solid var(--fc-line)',
        transition: 'background-color 120ms ease-out',
        '&:hover': { bgcolor: 'var(--fc-block)' },
      }}
    >
      <Box
        component="span"
        sx={{
          fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
          fontSize: 11,
          color: 'var(--fc-sub)',
          minWidth: 34,
          textAlign: 'right',
          flexShrink: 0,
        }}
      >
        {lineNo}
      </Box>

      <Box
        component="span"
        sx={{
          fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
          fontSize: 10,
          fontWeight: 600,
          px: '7px',
          py: '2px',
          borderRadius: '999px',
          bgcolor: 'var(--fc-block)',
          color: 'var(--fc-sub)',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        {typeLabel}
      </Box>

      <Typography
        title={value.payload || '-'}
        sx={{
          flex: 1,
          minWidth: 0,
          fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
          fontSize: 12,
          color: 'var(--fc-fg)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          userSelect: 'text',
        }}
      >
        {value.payload || '-'}
      </Typography>

      <Box
        component="span"
        sx={{
          fontSize: 11,
          fontWeight: 600,
          px: '8px',
          py: '2px',
          borderRadius: '999px',
          bgcolor: badge.bg,
          color: badge.color,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        {value.proxy}
      </Box>
    </Box>
  )
}

export default RuleItem
