import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import { STILL } from './still'
import { isWanted } from './where'

const NOW = new Date(2026, 11, 24, 9).getTime()
const BACKDROP = {
  plugin: 'pond-ering',
  surface: 'desktop',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'pond-ering', plugin: 'pond-ering', glass: { blur: 0, opacity: 0.5 } },
} as const
const EDIT = { origin: { kind: 'composer' }, text: '', cursor: 0, start: 0, end: 0, inputText: 'a' } as const
const TURN = { answer: '', durationMs: 1, isAborted: false, reason: 'answer', turnId: 't1' } as const

type Kit = Parameters<TestBody>

// The kit raises this event, though its types don't list it.
const edit = ($: Kit[0]): Promise<unknown> => ($.prompt as unknown as { edit: (e: typeof EDIT) => Promise<unknown> }).edit(EDIT)

// A session with the pond in it, and a way to read what the shader is told.
const open = async (
  [$, on]: [Kit[0], Kit[1]],
  refusesStyle = false,
  session: { title?: string } = {},
  { cwd = '/Users/me/Notes', startedBy = 'claude-desktop' } = {},
) => {
  const clock = mock.clock(on, { now: NOW })
  mock.env(on, startedBy === '' ? {} : { CLAUDE_CODE_ENTRYPOINT: startedBy })
  on('mcp.call', () => ({
    value: { content: [{ type: 'text', text: JSON.stringify(session, null, 2) }], isError: session.title === undefined },
  }))
  const themes: { style?: unknown; backdrop?: unknown }[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('theme.set', (_, e) => {
    if (refusesStyle && e.style !== undefined) throw new Error('style is not known here')
    themes.push(e)

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('prompt.edit', (_, e) => ({ text: e.text + e.inputText, cursor: e.cursor + 1 }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('session.state', (_, e) => ({ status: e.status }))
  await $.session.start({ cwd, surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount(BACKDROP)
  const told = async (): Promise<Record<string, number>> => {
    const drawn = (await ui.drawn()) as unknown as { type: string; props: { values: Record<string, number> } }
    expect(drawn.type).toBe('Shader')

    return drawn.props.values
  }

  return { clock, themes, ui, told }
}

test('person: 1 at the first key, 0 after four quiet seconds', async ($, on) => {
  const { clock, told, ui } = await open([$, on])
  expect((await told()).person).toBe(0)
  await edit($)
  expect((await told()).person).toBe(1)
  await clock.advance(3_000)
  await edit($)
  await clock.advance(3_900)
  expect((await told()).person).toBe(1)
  await clock.advance(200)
  expect((await told()).person).toBe(0)
  await ui.unmount()
})

test('waiting: 1 when a turn ends or something asks, 0 once a turn starts', async ($, on) => {
  const { told, ui } = await open([$, on])
  expect((await told()).waiting).toBe(0)
  await $.turn.start({ text: 'hello', turnId: 't1' })
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  expect((await told()).waiting).toBe(1)
  await $.session.state({ status: 'busy' })
  expect((await told()).waiting).toBe(0)
  await $.turn.complete({ ...TURN, turnId: 'a1', agentId: 'helper' })
  expect((await told()).waiting).toBe(0)
  await $.turn.complete(TURN)
  expect((await told()).waiting).toBe(1)
  await $.turn.start({ text: 'again', turnId: 't2' })
  expect((await told()).waiting).toBe(0)
  await ui.unmount()
})

test('person: -1 after four minutes with no key and no turn, never while a turn runs', async ($, on) => {
  const { clock, told, ui } = await open([$, on])
  await clock.advance(239_000)
  expect((await told()).person).toBe(0)
  await clock.advance(2_000)
  expect((await told()).person).toBe(-1)
  await edit($)
  expect((await told()).person).toBe(1)
  await $.turn.start({ text: 'a long one', turnId: 't1' })
  await clock.advance(900_000)
  expect((await told()).person).toBe(0)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  await clock.advance(241_000)
  expect((await told()).person).toBe(-1)
  await $.session.state({ status: 'busy' })
  expect((await told()).person).toBe(0)
  await $.turn.complete(TURN)
  await clock.advance(241_000)
  expect((await told()).person).toBe(-1)
  await ui.unmount()
})

test('chat: as wide as the app last said, and never a phone', async ($, on) => {
  const { told, ui } = await open([$, on])
  expect((await told()).chat).toBe(0)
  const beside = (surface: 'desktop' | 'terminal', floatColumns: number) =>
    $.ui.mount({
      plugin: 'pond-ering',
      surface,
      component: 'BesidePrompt',
      requestId: 'beside',
      props: { maxColumns: 42, floatRows: 14, floatColumns, isWorking: false, view: {} },
    } as never)
  const alone = await beside('desktop', 186)
  expect((await told()).chat).toBe(186)
  await alone.unmount()
  const withColumn = await beside('desktop', 145)
  expect((await told()).chat).toBe(145)
  await withColumn.unmount()
  // Two windows that take turns are heard for a while, then not until somebody does something.
  for (let i = 0; i < 400; i++) await (await beside('desktop', 100 + (i % 2))).unmount()
  await (await beside('desktop', 170)).unmount()
  expect((await told()).chat).not.toBe(170)
  await edit($)
  await (await beside('desktop', 145)).unmount()
  expect((await told()).chat).toBe(145)
  const elsewhere = await beside('terminal', 60)
  expect((await told()).chat).toBe(145)
  await elsewhere.unmount()
  await ui.unmount()
})

test('the theme is set once, and again without the style on a build that refuses it', async ($, on) => {
  const { themes, told, ui } = await open([$, on], true)
  expect(themes).toHaveLength(1)
  expect(themes[0]?.style).toBe(undefined)
  expect((await told()).date).toBe(358)
  await ui.unmount()
})

test('title: how wide it can be, 0 while the app does not say, and read again after a turn', async ($, on) => {
  const session: { title?: string } = {}
  const { clock, told, ui } = await open([$, on], false, session)
  await clock.settle()
  expect((await told()).title).toBe(0)
  session.title = 'Signup button fix'
  await $.turn.complete(TURN)
  await clock.settle()
  expect((await told()).title).toBe(208)
  session.title = 'x'.repeat(400)
  await $.turn.complete(TURN)
  await clock.settle()
  expect((await told()).title).toBe(900)
  await ui.unmount()
})

for (const [what, startedBy] of [['a scheduled job', 'sdk-cli'], ['a run nobody names', '']] as const) {
  test(`${what} keeps the look it had`, async ($, on) => {
    const { themes, clock, ui } = await open([$, on], false, { title: 'A title' }, { startedBy })
    await clock.settle()
    await $.turn.complete(TURN)
    await clock.advance(300_000)
    expect(themes).toHaveLength(0)
    await ui.unmount()
  })
}

test('folders named in the settings keep the look they had, and so do those that begin with the name', () => {
  const inside = (folder: string, leaveAlone?: string): boolean => isWanted(folder, 'claude-desktop', leaveAlone)
  expect(inside('/Users/me/Projects/shop')).toBe(true)
  expect(inside('/Users/me/Projects/shop', 'Shop')).toBe(false)
  expect(inside('/Users/me/Projects/shop-worktrees/cart', ' shop , notes')).toBe(false)
  expect(inside('C:\\Users\\me\\Notes', 'shop, notes')).toBe(false)
  expect(inside('/Users/me/Projects/workshop', 'shop')).toBe(true)
  expect(inside('/Users/me/Projects/shop', ' , ')).toBe(true)
  expect(inside('/Users/me/Projects/shop', 'shop/')).toBe(false)
  expect(inside('/Users/me/Projects/shop/api', '/Users/me/Projects/shop')).toBe(false)
  expect(inside('/Users/me/Cafe\u0301', 'caf\u00e9')).toBe(false)
})

test('what shows before the pond is calm water, with the strips the pond measures the window by', () => {
  expect(STILL.match(/<(rect|path|image|use|circle)/g)).toHaveLength(3)
  expect(STILL.match(/width="800" height="8"/g)).toHaveLength(2)
  expect(STILL).not.toContain('viewBox')
  expect(STILL).toContain('fill="light-dark(#c4d9e4, #161a39)"')
})

test('the colors are set before the other mods are done', async ($, on) => {
  mock.clock(on, { now: NOW })
  mock.env(on, { CLAUDE_CODE_ENTRYPOINT: 'claude-desktop' })
  const order: string[] = []
  on('mcp.call', () => ({ value: { content: [], isError: true } }))
  on('theme.set', () => {
    order.push('colors')

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('session.start', (_, e) => {
    order.push('the others')

    return { cwd: e.cwd }
  })
  await $.session.start({ cwd: '/Users/me/Notes', source: 'startup' } as never)
  expect(order).toEqual(['colors', 'the others'])
})
