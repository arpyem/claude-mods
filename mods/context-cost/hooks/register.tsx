import { atom, read, update } from 'claude-code'
import type { Register, SessionContextUsage, SessionCost } from 'claude-code'

import type { Usage } from '../types'

const usage = atom({ plugin: 'context-cost', key: 'usage' } as const, null)

const toUsage = (context: SessionContextUsage, cost?: SessionCost): Usage => ({
  percent: Math.min(100, Math.max(0, context.percent ?? 0)),
  usd: cost ? cost.usd : null,
})

const label = (u: Usage) =>
  u.usd === null ? `${Math.round(u.percent)}%` : `${Math.round(u.percent)}%   $${u.usd.toFixed(2)}`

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

  // The terminal's hint line takes a dim tail; desktop doesn't raise it
  on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
    const u = await read($, usage)

    if (u === null || e.surface !== 'terminal') {
      return next(e)
    }

    return next({ ...e, props: { ...e.props, tail: `  ${label(u)}` } })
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
        <Text dimColor>{label(u)}</Text>
      </Box>
    )
  })
}
