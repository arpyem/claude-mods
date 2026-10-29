import { atom, read, update } from 'claude-code'
import type { Register, SessionContextUsage, SessionCost } from 'claude-code'

import type { Usage } from '../types'

const usage = atom({ plugin: 'context-cost', key: 'usage' } as const, null)
// Every token the session's model calls counted since the mod loaded, cache reads included
const tokens = atom({ plugin: 'context-cost', key: 'tokens' } as const, 0)

const toUsage = (context: SessionContextUsage, cost?: SessionCost): Usage => ({
  percent: Math.min(100, Math.max(0, context.percent ?? 0)),
  usd: cost ? cost.usd : null,
})

const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`

const label = (u: Usage, total: number) =>
  [`${Math.round(u.percent)}%`, `${compact(total)} tok`, u.usd === null ? '' : `$${u.usd.toFixed(2)}`]
    .filter(Boolean)
    .join('   ')

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    $.ui.status(undefined)
    const { context, cost } = await $.session.usage()
    await update($, usage, () => toUsage(context, cost))

    return result
  })

  on('session.measure', async ($, e, next) => {
    await update($, usage, () => toUsage(e.context, e.cost))

    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)
    const used = result.usage

    if (used) {
      const sum = used.input_tokens + used.output_tokens + used.cache_read_input_tokens + used.cache_creation_input_tokens
      await update($, tokens, n => n + sum)
    }

    return result
  })

  // The terminal's hint line takes a dim tail; desktop doesn't raise it
  on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
    const u = await read($, usage)

    if (u === null || e.surface !== 'terminal') {
      return next(e)
    }

    return next({ ...e, props: { ...e.props, tail: `  ${label(u, await read($, tokens))}` } })
  })

  // Desktop: the mode labels at the right of the prompt footer
  on('ui.render', { component: 'SessionMode' }, async ($, e, next) => {
    const u = await read($, usage)

    if (u === null || e.surface === 'terminal') {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="row" gap="sm">
        {e.props.modes.length > 0 ? <Text dimColor>{e.props.modes.join(' & ')}</Text> : null}
        <Text dimColor>{label(u, await read($, tokens))}</Text>
      </Box>
    )
  })
}
