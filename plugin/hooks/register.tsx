// Pond-ering: a pixel koi pond behind the conversation. This module says what the session is doing, and pond.ts draws it.
import type { EngineInterface, Register, Timer } from 'claude-code'

import { LOOK, SCENE, STYLE, unpainted } from './look'
import { isStillNow, offerMenu, startMenu, wishNow } from './menu'
import { isSouth, turned, zoneHere } from './south'
import { STILL } from './still'
import { isWanted } from './where'

const TYPING_ENDS_MS = 4_000
const AWAY_AFTER_MS = 240_000
const MOST_WIDTHS = 300
const DAY_MS = 86_400_000
const ALT = 'A koi pond from above: koi around the lily pads at its edges, and the moon on the water at night'

// What the pond is told. Everything here is a state that changes now and then, never a stream: the app eases each change,
// and clears the drawing's memory if they come too often.
let isOn = false // whether this session has the pond at all
let isTyping = false
let hasEnded = false // the last turn is over and nobody has answered it
let isAsked = false // a prompt or a question waits
let isAway = false
let isRunning = false
let widths = 0 // how often the chat's width changed since somebody last did something
let chat = 0 // how many letters wide the chat is, with the room beside the message box, or 0 while the app has not said
let letters = 0 // how many letters fit in the message box, or 0 while the app has not said
let moon = 0.5
let date = 1
let quiet: Timer | undefined
let absence: Timer | undefined

const phaseOf = (ms: number): number => {
  const share = ((ms - Date.UTC(2000, 0, 6, 18, 14)) / DAY_MS / 29.530588853) % 1

  return share < 0 ? share + 1 : share
}
const dayOf = (ms: number): number => {
  const now = new Date(ms)

  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / DAY_MS)
}

const redraw = ($: EngineInterface): void => {
  if (isOn) $.ui.invalidate('ui.render')
}

async function readSky($: EngineInterface): Promise<void> {
  const now = await $.clock.now()
  const isTurned = isSouth(zoneHere(), new Date(now).getFullYear())
  moon = isTurned ? (1 - phaseOf(now)) % 1 : phaseOf(now)
  date = dayOf(isTurned ? turned(new Date(now)).getTime() : now)
}

// Somebody, or Claude, did something. Four minutes after the last such sign the pond may rise under the words, unless a
// turn is still at work; one that waits for an answer is not. That is also when the pond takes up a new day, so its pads
// never rearrange while someone looks.
function stir($: EngineInterface): boolean {
  absence?.cancel()
  absence = undefined
  widths = 0
  if (isOn && (!isRunning || isAsked)) {
    absence = $.clock.after(AWAY_AFTER_MS, async () => {
      isAway = true
      await readSky($)
      redraw($)
    })
  }
  const wasAway = isAway
  isAway = false

  return wasAway
}

/** How wide a title this long can be, with the space before it and room for the app's own mark after it. */
const TITLE_LETTER = 8
const TITLE_AROUND = 58
const TITLE_MOST = 900
let title = 0

/** The pond runs above the chat too, so it has to know where the title ends. Only the app's own tool says the title. */
const readTitle = async ($: EngineInterface): Promise<void> => {
  const { content, isError } = await $.mcp.call('ccd_session_mgmt', 'get_session', { session_id: 'self' })
  if (isError) return
  const { title: words } = JSON.parse(content.map(({ text = '' }) => text).join('\n')) as { title?: unknown }
  const length = typeof words === 'string' ? [...words.trim()].length : 0
  // In steps of sixteen, so a letter more or less moves nothing.
  const width = length === 0 ? 0 : Math.min(Math.ceil((length * TITLE_LETTER + TITLE_AROUND) / 16) * 16, TITLE_MOST)
  if (width === title) return
  title = width
  redraw($)
}

export const register: Register = (on, options) => {
  const leaveAlone = typeof options.leave_alone === 'string' ? options.leave_alone : ''

  offerMenu(on, options)

  on('session.start', async ($, e, next) => {
    isOn = isWanted(e.cwd, await $.env.get('CLAUDE_CODE_ENTRYPOINT').catch(() => undefined), leaveAlone)
    if (!isOn) return next(e)
    // Before the other mods, which may take a while: until this is set the session shows the app's own look.
    await readSky($)
    await startMenu($, e.cwd).catch((reason: unknown) => $.ui.log(String(reason)))
    try {
      await $.theme.set({ ...LOOK, style: STYLE })
    } catch (error) {
      // A build that doesn't take `style` refuses the whole theme, so ask again without it.
      $.ui.log(String(error))
      await $.theme.set(LOOK).catch((reason: unknown) => $.ui.log(String(reason)))
    }
    if (unpainted !== undefined) $.ui.log(unpainted)
    const started = await next(e)
    stir($)
    void readTitle($).catch(() => undefined)
    // What the app said before this point was only noted.
    redraw($)

    return started
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    if (e.props.scene !== SCENE) return next(e)
    const { Shader, Svg } = $.ui.resolve(e)
    const still = <Svg source={STILL} alt={ALT} />
    // An older app has no Shader in its table. Then there is calm water, in the pond's colors.
    // Somebody who asked for still water gets the same, and then the app has nothing to redraw.
    if (Shader === undefined || (await isStillNow($))) return still
    const wish = await wishNow($)

    return (
      <Shader
        module="./pond.ts"
        values={{
          person: isTyping ? 1 : isAway ? -1 : 0,
          waiting: hasEnded || isAsked ? 1 : 0,
          chat,
          letters,
          moon,
          date,
          title,
          wish,
        }}
      >
        {still}
      </Shader>
    )
  })

  // The app does not always tell a scene where the message box is, and never where the chat ends, but it does say how wide the
  // chat is, to whoever would draw beside the box. Nothing is drawn there. Two windows of different widths could take turns forever, so it listens to a
  // good many changes in a row, enough for a panel dragged from end to end, and then waits for somebody to do something.
  on('ui.render', { component: 'BesidePrompt' }, ($, e, next) => {
    const inBox = e.viewport?.columns ?? letters
    if (e.surface === 'desktop' && (e.props.floatColumns !== chat || inBox !== letters) && widths < MOST_WIDTHS) {
      widths += 1
      chat = e.props.floatColumns
      letters = inBox
      redraw($)
    }

    return next(e)
  })

  on('prompt.edit', ($, e, next) => {
    if (!isOn) return next(e)
    quiet?.cancel()
    quiet = $.clock.after(TYPING_ENDS_MS, () => {
      isTyping = false
      redraw($)
    })
    const wasAway = stir($)
    if (!isTyping || wasAway) {
      isTyping = true
      redraw($)
    }

    return next(e)
  })

  on('prompt.submit', ($, e, next) => {
    quiet?.cancel()
    isTyping = false
    hasEnded = false
    isAsked = false
    stir($)
    redraw($)

    return next(e)
  })

  on('turn.start', ($, e, next) => {
    // A subagent's turns are its own affair: the person is waited for when the main conversation stops.
    if (e.agentId === undefined) {
      isRunning = true
      hasEnded = false
      isAsked = false
      stir($)
      redraw($)
    }

    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) {
      isRunning = false
      hasEnded = true
      stir($)
      redraw($)
      if (isOn) void readTitle($).catch(() => undefined)
    }

    return next(e)
  })

  on('session.state', ($, e, next) => {
    const asks = e.status === 'waiting'
    if (asks !== isAsked) {
      isAsked = asks
      stir($)
      redraw($)
    }

    return next(e)
  })
}
