// The mod's own tests, run on the real engine without the app: node checks/mod.mjs.
import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import { isSouth, turned } from './south'
import { STILL } from './still'
import { isWanted } from './where'
import { readWishes, wishOf } from './wishes'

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

// The kit raises these events, though its types don't list them.
const edit = ($: Kit[0]): Promise<unknown> => ($.prompt as unknown as { edit: (e: typeof EDIT) => Promise<unknown> }).edit(EDIT)
const classic = ($: Kit[0], name: 'SessionStart' | 'UserPromptSubmit', input: object): Promise<unknown> =>
  ($ as unknown as { classic: Record<string, (e: object) => Promise<unknown>> }).classic[name]!({ hook_event_name: name, ...input })

// A session with the pond in it, and a way to read what the shader is told.
const open = async (
  [$, on]: [Kit[0], Kit[1]],
  refusesStyle = false,
  { cwd = '/Users/me/Notes', surface = 'desktop' as 'desktop' | 'terminal' | null } = {},
) => {
  const clock = mock.clock(on, { now: NOW })
  const themes: { style?: unknown; backdrop?: unknown }[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('theme.set', (_, e) => {
    if (refusesStyle && e.style !== undefined) throw new Error('style is not known here')
    themes.push(e)

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('prompt.edit', (_, e) => ({ text: e.text + e.inputText, cursor: e.cursor + 1 }))
  on('classic.UserPromptSubmit', () => ({}) as never)
  on('classic.SessionStart', () => ({}) as never)
  on('session.attach', (_, e) => ({ clientId: e.clientId }))
  const commands: string[] = []
  on('command.register', (_, e) => {
    commands.push(e.name)

    return { value: { command: e.name } }
  })
  on('tool.register', (_, e) => {
    commands.push(`tool ${e.name}`)

    return { value: { tool: `mcp__pond-ering__${e.name}` } }
  })
  on('session.surfaces', () => ({ value: [] }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('session.state', (_, e) => ({ status: e.status }))
  await $.session.start({ cwd, surface: surface === 'desktop' ? null : surface, isInteractive: false })
  if (surface === 'desktop') await $.session.attach({ surface, clientId: 'app' })
  const ui = await $.ui.mount(BACKDROP)
  const told = async (): Promise<Record<string, number>> => {
    const drawn = (await ui.drawn()) as unknown as { type: string; props: { values: Record<string, number> } }
    expect(drawn.type).toBe('Shader')

    return drawn.props.values
  }

  return { clock, commands, themes, ui, told }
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
  // The letters in the box can come later than the chat's width.
  const boxed = await $.ui.mount({ plugin: 'pond-ering', surface: 'desktop', component: 'BesidePrompt', requestId: 'beside', viewport: { columns: 98, rows: 20 }, props: { maxColumns: 42, floatRows: 14, floatColumns: 186, isWorking: false, view: {} } } as never)
  expect((await told()).letters).toBe(98)
  await boxed.unmount()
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

test('title: how wide it can be, from the session itself, and a good guess before it has one', async ($, on) => {
  const { told, ui } = await open([$, on])
  expect((await told()).title).toBe(0)
  await classic($, 'UserPromptSubmit', { prompt: 'hello' })
  expect((await told()).title).toBe(400)
  await classic($, 'UserPromptSubmit', { prompt: 'and now', session_title: 'Signup button fix' })
  expect((await told()).title).toBe(208)
  await classic($, 'UserPromptSubmit', { prompt: 'more', session_title: 'x'.repeat(400) })
  expect((await told()).title).toBe(900)
  await classic($, 'SessionStart', { source: 'resume', session_title: 'Signup button fix' })
  expect((await told()).title).toBe(208)
  await ui.unmount()
})

test('a script never sees the command or the tool, and a terminal keeps its look', async ($, on) => {
  const script = await open([$, on], false, { surface: null })
  await $.turn.complete(TURN)
  await script.clock.advance(300_000)
  expect(script.commands).toEqual([])
  await script.ui.unmount()
})

test('a terminal keeps the look it had', async ($, on) => {
  const { commands, themes, ui } = await open([$, on], false, { surface: 'terminal' })
  expect(themes).toHaveLength(0)
  expect(commands).toEqual([])
  await ui.unmount()
})

test('a cleared session begins anew, and a resumed one has its title', async ($, on) => {
  const { told, ui } = await open([$, on])
  await classic($, 'UserPromptSubmit', { prompt: 'hello', session_title: 'Signup button fix' })
  await $.turn.complete(TURN)
  expect((await told()).waiting).toBe(1)
  await classic($, 'SessionStart', { source: 'compact' })
  expect((await told()).title).toBe(208)
  await classic($, 'SessionStart', { source: 'clear' })
  expect((await told()).waiting).toBe(0)
  expect((await told()).title).toBe(0)
  await ui.unmount()
})

test('the command and the tool come once, when the app connects', async ($, on) => {
  const { commands, ui } = await open([$, on])
  await $.session.attach({ surface: 'desktop', clientId: 'second window' })
  expect(commands).toEqual(['pond', 'tool settings'])
  await ui.unmount()
})

test('folders named in the settings keep the look they had, and so do those that begin with the name', () => {
  const inside = (folder: string, leaveAlone?: string): boolean => isWanted(folder, leaveAlone)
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
  on('session.surfaces', () => ({ value: [] }))
  const order: string[] = []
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

// ---- what people can choose ----

const CARD = {
  plugin: 'pond-ering',
  surface: 'desktop',
  component: 'AbovePrompt',
  requestId: 'abovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 100, scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const
const SETTINGS = 'mcp__pond-ering__settings'

// What stands in for the app: a store, and a project that a worktree belongs to.
const choices = ($: Kit[0], on: Kit[1], kept: Record<string, unknown> = {}, keepsNothing = false) => {
  on('store.get', (_, e) => {
    if (keepsNothing) throw new Error('no storage')

    return { value: kept[e.key] }
  })
  on('store.set', (_, e) => {
    if (keepsNothing) throw new Error('no storage')
    kept[e.key] = e.value

    return { value: undefined }
  })
  on('store.delete', (_, e) => {
    delete kept[e.key]

    return { value: undefined }
  })
  on('session.repo', () => ({ value: { root: '/Users/me/recipes', remote: null, internal: false, name: null } }))
  // The app takes nothing but words, or a refusal, for an answer.
  const ask = async (input: object): Promise<string> => {
    const said = (await $.tool.call({ tool: SETTINGS, ...input } as never)) as { result?: unknown; deny?: unknown }
    const words = said.result ?? said.deny
    if (typeof words !== 'string') throw new Error(`not words: ${JSON.stringify(said)}`)

    return words
  }

  return { kept, ask }
}
const packed = (koi: number, visitors = 0, movement = 0, pads = 0): number => koi + 8 * visitors + 24 * movement + 72 * pads

test('nothing chosen is the pond as it was, and what cannot be chosen counts for nothing', () => {
  expect(wishOf({})).toBe(0)
  expect(wishOf({ koi: 'automatic', visitors: 'sometimes', movement: 'normal', pads: 'normal' })).toBe(0)
  expect(wishOf({ koi: '0' })).toBe(packed(1))
  expect(wishOf({ koi: 6, visitors: 'often', movement: 'lively', pads: 'many' })).toBe(packed(7, 2, 2, 2))
  expect(wishOf({ koi: ' 3 ', visitors: 'None', movement: 'calm', pads: 'few' })).toBe(packed(4, 1, 1, 1))
  expect(wishOf({ koi: '99', visitors: 'always', movement: 3, pads: null })).toBe(0)
  expect(readWishes('koi')).toEqual({})
  expect(readWishes(null)).toEqual({})
})

test('still water has no shader, so the app has nothing to redraw, and the pond comes back', async ($, on) => {
  const { ask } = choices($, on)
  const { told, ui } = await open([$, on])
  await ask({ movement: 'still' })
  expect(((await ui.drawn()) as unknown as { type: string; props: { source: string } }).props.source).toBe(STILL)
  await ask({ movement: 'calm' })
  expect((await told()).wish).toBe(packed(0, 0, 1))
  await ui.unmount()
})

test('south of the equator the year is turned by half', () => {
  expect(['Australia/Sydney', 'Pacific/Auckland', 'America/Sao_Paulo', 'America/Argentina/Ushuaia', 'America/Mendoza', 'Africa/Johannesburg'].every(zone => isSouth(zone, 2026))).toBe(true)
  expect(['America/Chicago', 'Europe/Madrid', 'Asia/Tokyo', 'Africa/Cairo', 'America/Mexico_City', 'UTC'].some(zone => isSouth(zone, 2026))).toBe(false)
  // Each month stands where the one half a year away does, from its first day to its last.
  const at = (month: number, day: number): string => turned(new Date(2026, month - 1, day)).toDateString().slice(4, 10)
  expect([at(6, 1), at(9, 1), at(11, 30), at(12, 1), at(3, 1)]).toEqual(['Dec 01', 'Mar 01', 'May 30', 'Jun 01', 'Sep 01'])
  expect([at(8, 31), at(12, 31), at(1, 31)]).toEqual(['Feb 28', 'Jun 30', 'Jul 31'])
})

test('Claude can change one thing for this project, and the rest stays', async ($, on) => {
  const { kept, ask } = choices($, on)
  const { told, ui } = await open([$, on])
  expect((await told()).wish).toBe(0)
  expect(await ask({ koi: '2' })).toMatch(/Koi: 2 in this project, automatic in every other/)
  expect((await told()).wish).toBe(packed(3))
  await ask({ visitors: 'often' })
  expect((await told()).wish).toBe(packed(3, 2))
  expect(kept).toEqual({ 'project /Users/me/recipes': { koi: '2', visitors: 'often' } })
  expect(await ask({})).toMatch(/Movement: normal/)
  await ask({ reset: true })
  expect(kept).toEqual({})
  expect((await told()).wish).toBe(0)
  await ui.unmount()
})

test('a choice for every project is kept apart from those of this one', async ($, on) => {
  const { kept, ask } = choices($, on)
  const { told, ui } = await open([$, on])
  await ask({ koi: '4', pads: 'few', where: 'every project' })
  expect(kept).toEqual({ 'every project': { koi: '4', pads: 'few' } })
  expect((await told()).wish).toBe(packed(5, 0, 0, 1))
  await ui.unmount()
})

test('a project that chose before has it from the start, in its worktrees too', async ($, on) => {
  choices($, on, { 'project /Users/me/recipes': { koi: '1', movement: 'calm', pads: 'gone' } })
  const { told, ui } = await open([$, on], false, { cwd: '/Users/me/worktrees/recipes-soup' })
  expect((await told()).wish).toBe(packed(2, 0, 1))
  await ui.unmount()
})

test('/pond opens a card that shows what is set and changes it', async ($, on) => {
  const { kept } = choices($, on)
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>nothing of the pond</Text>
  })
  const { told, ui } = await open([$, on])
  const card = await $.ui.mount(CARD)
  const variant = async (key: string): Promise<unknown> => (await card.find({ type: 'Button', key }))?.props['variant']
  expect(await card.find({ type: 'Button', key: 'done' })).toBe(undefined)
  await $.command.run({ command: 'pond', args: '' } as never)
  expect(await variant('koi automatic')).toBe('primary')
  await card.press({ key: 'koi 0' })
  expect(await variant('koi 0')).toBe('primary')
  expect(await variant('koi automatic')).toBe('secondary')
  expect((await told()).wish).toBe(packed(1))
  await card.press({ key: 'every project' })
  expect(await variant('koi automatic')).toBe('primary')
  await card.press({ key: 'movement lively' })
  expect(kept).toEqual({ 'project /Users/me/recipes': { koi: '0' }, 'every project': { movement: 'lively' } })
  expect((await told()).wish).toBe(packed(1, 0, 2))
  await card.press({ key: 'forget' })
  expect(kept).toEqual({ 'every project': { movement: 'lively' } })
  expect((await told()).wish).toBe(packed(0, 0, 2))
  await card.press({ key: 'done' })
  expect(await card.find({ type: 'Button', key: 'done' })).toBe(undefined)
  await card.unmount()
  await ui.unmount()
})

test('a choice for every project says so where this one has its own', async ($, on) => {
  const { ask } = choices($, on, { 'project /Users/me/recipes': { koi: '2' } })
  const { told, ui } = await open([$, on])
  expect(await ask({ koi: '5', where: 'every project' })).toMatch(/Koi: 2 in this project, 5 in every other/)
  expect((await told()).wish).toBe(packed(3))
  await ui.unmount()
})

test('two choices at once are both kept', async ($, on) => {
  const { ask, kept } = choices($, on)
  const { told, ui } = await open([$, on])
  await Promise.all([ask({ koi: '2' }), ask({ visitors: 'often' })])
  expect(kept).toEqual({ 'project /Users/me/recipes': { koi: '2', visitors: 'often' } })
  expect((await told()).wish).toBe(packed(3, 2))
  await ui.unmount()
})

test('what another session chose is not lost, and comes at the next turn', async ($, on) => {
  const { ask, kept } = choices($, on)
  const { clock, told, ui } = await open([$, on])
  kept['every project'] = { visitors: 'often' }
  await ask({ koi: '2', where: 'every project' })
  expect(kept).toEqual({ 'every project': { visitors: 'often', koi: '2' } })
  kept['every project'] = { pads: 'many' }
  await $.turn.start({ text: 'hello', turnId: 't1' })
  await clock.settle()
  expect((await told()).wish).toBe(packed(0, 0, 0, 2))
  await ui.unmount()
})

test('where the app keeps nothing the pond comes all the same, and says so when asked for more', async ($, on) => {
  const { ask } = choices($, on, {}, true)
  const { told, ui } = await open([$, on])
  expect((await told()).wish).toBe(0)
  expect(await ask({ koi: '3' })).toMatch(/did not work/)
  expect((await told()).wish).toBe(0)
  await ui.unmount()
})

// ---- after a graphics crash ----

const sceneOf = (theme: { backdrop?: unknown } | undefined): unknown => (theme?.backdrop as { scene?: unknown } | undefined)?.scene

test('a pond the app has dropped comes back when asked: another scene for a moment, then its own', async ($, on) => {
  const { kept, ask } = choices($, on)
  const { clock, themes, ui } = await open([$, on])
  expect(themes.map(sceneOf)).toEqual(['pond-ering'])
  expect(await ask({ bring_back: true })).toMatch(/on its way/)
  // The app forgets what it dropped once it draws a scene by another name. That is calm water, so nothing blinks.
  const aside = sceneOf(themes[1])
  expect(themes).toHaveLength(2)
  expect(aside === 'pond-ering').toBe(false)
  await ui.unmount()
  const other = await $.ui.mount({ ...BACKDROP, props: { ...BACKDROP.props, scene: aside } } as never)
  expect(((await other.drawn()) as unknown as { type: string }).type).toBe('Svg')
  await other.unmount()
  // Asked twice, it steps aside once.
  await ask({ bring_back: true })
  expect(themes).toHaveLength(2)
  await clock.advance(3_000)
  expect(themes.map(sceneOf)).toEqual(['pond-ering', aside, 'pond-ering'])
  expect(themes[2]).toEqual(themes[0])
  const own = await $.ui.mount(BACKDROP)
  expect(((await own.drawn()) as unknown as { type: string }).type).toBe('Shader')
  expect(kept).toEqual({})
  // And again another day.
  await ask({ bring_back: true })
  expect(themes).toHaveLength(4)
  await own.unmount()
})

test('the card brings the pond back too', async ($, on) => {
  choices($, on)
  const { clock, themes, ui } = await open([$, on])
  const card = await $.ui.mount(CARD)
  await $.command.run({ command: 'pond', args: '' } as never)
  await card.press({ key: 'bring back' })
  await clock.advance(3_000)
  expect(themes).toHaveLength(3)
  expect(sceneOf(themes[2])).toBe('pond-ering')
  await card.unmount()
  await ui.unmount()
})
