export type Usage = { percent: number; usd: number | null }

declare module 'claude-code' {
  interface PluginState {
    'context-cost': { usage: Usage | null; tokens: number }
  }
}
