import { Box } from '@mui/material'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  BaseEmpty,
  BasePage,
  BaseSearchBox,
  VirtualList,
  type VirtualListHandle,
} from '@/components/base'
import { ScrollTopButton } from '@/components/layout/scroll-top-button'
import { ProviderButton } from '@/components/rule/provider-button'
import { RoutingTraffic } from '@/components/rule/routing-traffic'
import RuleItem from '@/components/rule/rule-item'
import { usePageSearch } from '@/hooks/use-page-search'
import { useVisibility } from '@/hooks/use-visibility'
import { useAppRefreshers, useRulesData } from '@/providers/app-data-context'

type RuleCategory = 'all' | 'ai' | 'geo'

const RulesPage = () => {
  const { t } = useTranslation()
  const { rules = [] } = useRulesData()
  const { refreshRules, refreshRuleProviders } = useAppRefreshers()
  const { searchState, match, onSearch } = usePageSearch('rules')
  const virtuosoRef = useRef<VirtualListHandle>(null)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [category, setCategory] = useState<RuleCategory>('all')
  const pageVisible = useVisibility()

  useEffect(() => {
    if (pageVisible) {
      refreshRules()
      refreshRuleProviders()
    }
  }, [refreshRules, refreshRuleProviders, pageVisible])

  const filteredRules = useMemo(() => {
    const indices: number[] = []
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i]
      if (category === 'ai') {
        const p = rule.proxy ?? ''
        if (!p.endsWith('-Verge') && !/claude|codex|antigravity/i.test(p)) {
          continue
        }
      } else if (category === 'geo') {
        const typeStr =
          typeof rule.type === 'string' ? rule.type : rule.type.Unknown
        if (!/geo/i.test(typeStr)) continue
      }
      if (
        match(rule.payload ?? '') ||
        match(rule.proxy ?? '') ||
        match(typeof rule.type === 'string' ? rule.type : rule.type.Unknown)
      ) {
        indices.push(i)
      }
    }
    return indices
  }, [rules, match, category])

  const handleScroll = useCallback((e: Event) => {
    setShowScrollTop((e.target as HTMLElement).scrollTop > 100)
  }, [])

  const scrollToTop = () => {
    virtuosoRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <Box sx={{ height: '100%' }}>
      <BasePage
        full
        title={t('rules.page.title')}
        contentStyle={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        header={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ProviderButton />
          </Box>
        }
      >
        <RoutingTraffic enabled={pageVisible} />
        <Box
          sx={{
            mb: '10px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <Box sx={{ flex: 1, minWidth: 160 }}>
            <BaseSearchBox
              defaultValue={searchState.text}
              {...searchState}
              onSearch={onSearch}
            />
          </Box>
          <Box
            role="tablist"
            sx={{ display: 'inline-flex', gap: '5px', flexShrink: 0 }}
          >
            {(
              [
                ['all', t('shared.filters.logLevels.all')],
                ['ai', t('proxies.routing.page.title')],
                ['geo', 'GeoSite / GeoIP'],
              ] as const
            ).map(([key, label]) => (
              <Box
                key={key}
                component="button"
                type="button"
                role="tab"
                aria-selected={category === key}
                onClick={() => setCategory(key)}
                sx={{
                  appearance: 'none',
                  border: 0,
                  px: '11px',
                  py: '5px',
                  borderRadius: '999px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  bgcolor:
                    category === key ? 'var(--fc-primary)' : 'var(--fc-card)',
                  color:
                    category === key
                      ? 'var(--fc-primary-fg)'
                      : 'var(--fc-sub)',
                  boxShadow:
                    category === key ? 'none' : 'var(--fc-card-shadow)',
                  transition: 'background-color 140ms ease-out, color 140ms ease-out',
                }}
              >
                {label}
              </Box>
            ))}
          </Box>
        </Box>

        {filteredRules.length > 0 ? (
          <>
            <VirtualList
              ref={virtuosoRef}
              count={filteredRules.length}
              estimateSize={42}
              renderItem={(i) => (
                <RuleItem
                  value={rules[filteredRules[i]]}
                  lineNo={filteredRules[i] + 1}
                />
              )}
              style={{
                flex: 1,
                background: 'var(--fc-card)',
                boxShadow: 'var(--fc-card-shadow)',
                borderRadius: '22px',
              }}
              onScroll={handleScroll}
            />
            <ScrollTopButton onClick={scrollToTop} show={showScrollTop} />
          </>
        ) : (
          <BaseEmpty />
        )}
      </BasePage>
    </Box>
  )
}

export default RulesPage
