import { styled, Box } from '@mui/material'
import type { ReactNode } from 'react'

import type { SearchState } from '@/components/base'
import { buildRegex } from '@/utils/search-matcher'

const Item = styled(Box)(({ theme: { palette } }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: 8,
  padding: '7px 14px',
  lineHeight: 1.45,
  borderBottom: '0.5px solid var(--fc-line)',
  fontSize: '11.5px',
  fontFamily: 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace',
  fontVariantNumeric: 'tabular-nums',
  userSelect: 'text',
  '&:hover': {
    backgroundColor: 'var(--fc-block)',
  },
  '& .time': {
    color: 'var(--fc-sub)',
    flexShrink: 0,
  },
  '& .type': {
    display: 'inline-block',
    padding: '1px 7px',
    borderRadius: 999,
    textTransform: 'uppercase',
    fontSize: 10,
    fontWeight: 600,
    flexShrink: 0,
    backgroundColor: 'var(--fc-block)',
    color: 'var(--fc-sub)',
  },
  '& .type[data-type="error"], & .type[data-type="err"]': {
    backgroundColor: 'var(--fc-bad-soft)',
    color: 'var(--fc-bad)',
  },
  '& .type[data-type="warning"], & .type[data-type="warn"]': {
    backgroundColor: 'var(--fc-warn-soft)',
    color: 'var(--fc-warn)',
  },
  '& .type[data-type="info"], & .type[data-type="inf"]': {
    backgroundColor: 'var(--fc-ok-soft)',
    color: 'var(--fc-ok)',
  },
  '& .data': {
    color: 'var(--fc-fg)',
    overflowWrap: 'anywhere',
    flex: 1,
    minWidth: 0,
  },
  '& .highlight': {
    backgroundColor: palette.mode === 'dark' ? '#f5943640' : '#ffeb3b90',
    borderRadius: 3,
    padding: '0 2px',
  },
}))

interface Props {
  value: ILogItem
  searchState?: SearchState
}

// Compiling per row multiplied by high-frequency log appends; searchState is
// React state, so identity reuse is safe until the search inputs change.
let highlightRegexCache: { state: SearchState; regex: RegExp | null } | null =
  null

const getHighlightRegex = (searchState: SearchState): RegExp | null => {
  if (highlightRegexCache?.state === searchState)
    return highlightRegexCache.regex

  const searchText = searchState.text
  let pattern: string

  if (searchState.useRegularExpression) {
    try {
      new RegExp(searchText)
      pattern = searchText
    } catch {
      pattern = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }
  } else {
    const escaped = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    pattern = searchState.matchWholeWord ? `\\b${escaped}\\b` : escaped
  }

  const flags = searchState.matchCase ? 'g' : 'gi'
  const regex = buildRegex(pattern, flags)
  highlightRegexCache = { state: searchState, regex }
  return regex
}

const LogItem = ({ value, searchState }: Props) => {
  const renderHighlightText = (text: string) => {
    if (!searchState?.text.trim()) return text

    const regex = getHighlightRegex(searchState)
    if (!regex) return text

    const elements: ReactNode[] = []
    let lastIndex = 0
    let match: RegExpExecArray | null

    while ((match = regex.exec(text)) !== null) {
      const start = match.index
      const matchText = match[0]

      if (matchText === '') {
        regex.lastIndex += 1
        continue
      }

      if (start > lastIndex) {
        elements.push(text.slice(lastIndex, start))
      }

      elements.push(
        <span key={`highlight-${start}`} className="highlight">
          {matchText}
        </span>,
      )

      lastIndex = start + matchText.length
    }

    if (lastIndex < text.length) {
      elements.push(text.slice(lastIndex))
    }

    return elements.length ? elements : text
  }

  return (
    <Item>
      <span className="time">{renderHighlightText(value.time || '')}</span>
      <span className="type" data-type={value.type.toLowerCase()}>
        {renderHighlightText(value.type)}
      </span>
      <span className="data">{renderHighlightText(value.payload)}</span>
    </Item>
  )
}

export default LogItem
