/** Whom a choice in the pond's card is for. */
export type Where = 'this project' | 'every project'

declare module 'claude-code' {
  interface PluginState {
    'pond-ering': { where: Where; isOpen: boolean; here: Partial<Record<string, string>> }
  }
}
