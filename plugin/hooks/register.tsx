// Pond-ering: a pixel koi pond behind the conversation. This module says what the session is doing and keeps what people chose,
// and pond.ts draws it. Everything that asks the app for something is in this one file, so that it can be read from top to bottom.
import type { EngineInterface, Register, Timer } from 'claude-code'

import { ASIDE, SCENE, STYLE, lookOf } from './look'
import { isSouth, turned, zoneHere } from './south'
import { STILL } from './still'
import { isWanted } from './where'
import { CHOICES, USUAL, WISHES, isStill, readWishes, wishOf } from './wishes'
import type { Wish, Wishes } from './wishes'

const TYPING_ENDS_MS = 4_000
const AWAY_AFTER_MS = 240_000
const ASIDE_MS = 3_000
const MOST_WIDTHS = 300
const DAY_MS = 86_400_000
const ALT = 'A koi pond from above: koi around the lily pads at its edges, and the moon on the water at night'

// What the pond is told. Everything here is a state that changes now and then, never a stream: the app eases each change,
// and clears the drawing's memory if they come too often.
let isOn = false // whether this session has the pond at all
let isInApp = false // whether the desktop app has shown up. A script's session never sees it
let isTyping = false
let hasEnded = false // the last turn is over and nobody has answered it
let isAsked = false // a prompt or a question waits
let isAway = false
let isRunning = false
let isAside = false // the pond is stepping aside for a moment
let widths = 0 // how often the chat's width changed since somebody last did something
let chat = 0 // how many letters wide the chat is, with the room beside the message box, or 0 while the app has not said
let letters = 0 // how many letters fit in the message box, or 0 while the app has not said
let title = 0 // how far the session's title goes, in points, or 0 while nobody knows
let moon = 0.5
let date = 1
let quiet: Timer | undefined
let absence: Timer | undefined

// ---- the sky ----

function phaseOf(ms: number): number {
  const share = ((ms - Date.UTC(2000, 0, 6, 18, 14)) / DAY_MS / 29.530588853) % 1

  return share < 0 ? share + 1 : share
}

function dayOf(now: Date): number {
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / DAY_MS)
}

async function readSky($: EngineInterface): Promise<void> {
  const ms = await $.clock.now()
  const now = new Date(ms)
  const isTurned = isSouth(zoneHere(), now.getFullYear())
  moon = isTurned ? (1 - phaseOf(ms)) % 1 : phaseOf(ms)
  date = dayOf(isTurned ? turned(now) : now)
}

// ---- the session ----

function redraw($: EngineInterface): void {
  if (isOn) $.ui.invalidate('ui.render')
}

// Somebody, or Claude, did something. Four minutes after the last such sign the pond may rise under the words, unless a
// turn is still at work; one that waits for an answer is not. That is also when the pond takes up a new day, so its pads
// never rearrange while someone looks.
function stir($: EngineInterface): boolean {
  absence?.cancel()
  absence = undefined
  widths = 0
  if (isOn && isInApp && (!isRunning || isAsked)) {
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
// The first message goes out before the session has a title. This is as wide as those the app makes up get.
const TITLE_UNKNOWN = 400

/** The pond runs above the chat too, so it has to know where the title ends. Only its length counts. */
function titleWidth(words: string | undefined): number {
  const length = [...(words ?? '').trim()].length
  if (length === 0) return TITLE_UNKNOWN

  // In steps of sixteen, so a letter more or less moves nothing.
  return Math.min(Math.ceil((length * TITLE_LETTER + TITLE_AROUND) / 16) * 16, TITLE_MOST)
}

// ---- the look ----

async function dress($: EngineInterface, scene = SCENE): Promise<void> {
  try {
    await $.theme.set({ ...lookOf(scene), style: STYLE })
  } catch (error) {
    // A build that doesn't take `style` refuses the whole theme, so ask again without it.
    $.ui.log(String(error))
    await $.theme.set(lookOf(scene)).catch((reason: unknown) => $.ui.log(String(reason)))
  }
}

// When the app's graphics crash, it stops drawing whatever scene was up, in every chat, and remembers that on this computer until
// it is given another scene. So the pond steps aside for a moment and comes back. It never does so by itself: the app is right to
// drop a scene that a computer can't take, and nobody but the person can say that something else was to blame.
async function bringBack($: EngineInterface): Promise<void> {
  if (!isOn || isAside) return
  isAside = true
  await dress($, ASIDE)
  $.clock.after(ASIDE_MS, async () => {
    await dress($)
    isAside = false
    redraw($)
  })
}

// ---- what people choose ----

// The card that /pond opens and Claude's tool write the same choices. A project's own go before those for every project. Both are
// kept in the mod's own storage on this computer.
const HERE = 'this project'
const EVERYWHERE = 'every project'
const PLACES = [HERE, EVERYWHERE] as const
type Place = (typeof PLACES)[number]
const LABELS: Record<Wish, { title: string; about: string }> = {
  koi: { title: 'Koi', about: 'Automatic is as many as fit. A busy computer gets fewer.' },
  visitors: { title: 'Visitors', about: 'A frog, rain, a duck. Often makes the rare ones less rare.' },
  movement: { title: 'Movement', about: 'How often the koi set off, and how fast. Still is calm water with no koi, to save battery.' },
  pads: { title: 'Lily pads', about: 'With few, there is more open water to click.' },
}

let everywhere: Wishes = {}
let here: Wishes = {}
let project = '' // the key of this project's choices
let isCardOpen = false
let place: Place = HERE // whom a press on the card is for
let last: Promise<unknown> = Promise.resolve()

function wordFor(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

// One at a time: two choices at once would each keep what the other had not written yet.
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const turn = last.then(work, work)
  last = turn.catch(() => undefined)

  return turn
}

async function readChoices($: EngineInterface): Promise<void> {
  everywhere = readWishes(await $.store.get(EVERYWHERE))
  here = readWishes(await $.store.get(project))
}

// The answer is what went wrong, if anything did.
async function choose($: EngineInterface, wishes: Wishes, whom: Place): Promise<string | undefined> {
  if (Object.keys(wishes).length === 0) return undefined
  try {
    // Another session may have changed them since.
    await readChoices($)
    if (whom === HERE) {
      const next = { ...here, ...wishes }
      await $.store.set(project, next)
      here = next
    } else {
      const next = { ...everywhere, ...wishes }
      await $.store.set(EVERYWHERE, next)
      everywhere = next
    }

    return undefined
  } catch (error) {
    return String(error)
  }
}

async function forget($: EngineInterface): Promise<string | undefined> {
  try {
    await $.store.delete(project)
    here = {}

    return undefined
  } catch (error) {
    return String(error)
  }
}

// What is set, for Claude to pass on.
function inWords(): string {
  return WISHES.map(wish => {
    const all = everywhere[wish] ?? USUAL[wish]
    const mine = here[wish]

    return `${LABELS[wish].title}: ${mine === undefined ? all : `${mine} in ${HERE}, ${all} in every other`}`
  }).join('\n')
}

/** Puts the command and Claude's tool in the session. Only where the desktop app shows the pond, so a script's session has neither. */
async function arrive($: EngineInterface): Promise<void> {
  if (!isOn || isInApp) return
  isInApp = true
  stir($)
  redraw($)
  try {
    await offer($)
  } catch (error) {
    // The next time the app connects it is tried again.
    isInApp = false
    $.ui.log(String(error))
  }
}

async function offer($: EngineInterface): Promise<void> {
  await $.command.register({ name: 'pond', description: 'Choose how many koi, visitors and lily pads the pond has', immediate: true })
  await $.tool.register({
    name: 'settings',
    description:
      'Reads or changes the pixel-art koi pond behind the chat (the Pond-ering mod): how many koi swim in it, how often visitors ' +
      'such as a frog or a rubber duck come by, how lively it is, and how many lily pads it has. Use it when the person asks for ' +
      'more or fewer fish, more visitors, a calmer pond, one that does not move and the like. Leave out what should stay. With ' +
      'nothing given it only says what is set. It also brings the pond back when it is gone and only the colors are left, which ' +
      "happens after the app's graphics crash. People can also do all of this themselves with /pond.",
    inputSchema: {
      type: 'object',
      properties: {
        ...Object.fromEntries(WISHES.map(wish => [wish, { type: 'string', enum: [...CHOICES[wish]], description: LABELS[wish].about }])),
        where: { type: 'string', enum: [...PLACES], description: `Where it holds. Use "${HERE}" unless the person says otherwise.` },
        bring_back: { type: 'boolean', description: 'Brings back a pond that is gone from every chat. Changes no setting.' },
        reset: { type: 'boolean', description: `Drops what was chosen for ${HERE}, so it goes by the choices for ${EVERYWHERE} again.` },
      },
      additionalProperties: false,
    },
    title: 'Pond settings',
    searchHint: 'koi pond fish visitors lily pads background theme',
  })
}

export const register: Register = (on, options) => {
  // Sets the look, and reads what was chosen for this project.
  on('session.start', async ($, e, next) => {
    isOn = e.surface !== 'terminal' && isWanted(e.cwd, typeof options.leave_alone === 'string' ? options.leave_alone : '')
    if (!isOn) return next(e)
    // Before the other mods, which may take a while: until this is set the session shows the app's own look.
    await readSky($)
    const repo = await $.session.repo().catch(() => null)
    project = `project ${repo?.root ?? e.cwd}`
    await readChoices($).catch((reason: unknown) => $.ui.log(String(reason)))
    await dress($)
    const started = await next(e)
    // Where the mod is loaded anew in the middle of a session the app is here already.
    if ((await $.session.surfaces()).includes('desktop')) await arrive($)
    // What the app said before this point was only noted.
    redraw($)

    return started
  })

  // The desktop app has connected.
  on('session.attach', { surface: 'desktop' }, async ($, e, next) => {
    await arrive($)

    return next(e)
  })

  // Draws the pond, or calm water.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    if ((e.props.scene !== SCENE && e.props.scene !== ASIDE) || e.props.plugin !== 'pond-ering') return next(e)
    const { Shader, Svg } = $.ui.resolve(e)
    const still = <Svg source={STILL} alt={ALT} />
    const wishes = { ...everywhere, ...here }
    // An older app has no Shader in its table. Then there is calm water, in the pond's colors. Somebody who asked for still water
    // gets the same, and then the app has nothing to redraw.
    if (Shader === undefined || isStill(wishes) || e.props.scene === ASIDE) return still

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
          wish: wishOf(wishes),
        }}
      >
        {still}
      </Shader>
    )
  })

  // The app does not always tell a scene where the message box is, and never where the chat ends, but it does say how wide the
  // chat is, to whoever would draw beside the box. Nothing is drawn there. Two windows of different widths could take turns
  // forever, so it listens to a good many changes in a row, enough for a panel dragged from end to end, and then waits for
  // somebody to do something.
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

  // Somebody types, so the koi settle down. What they type is never read.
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

  // A resumed session has its title from the start, and a cleared one begins anew.
  on('classic.SessionStart', ($, e, next) => {
    if (e.source !== 'compact') {
      hasEnded = false
      isAsked = false
      isRunning = false
      title = e.session_title === undefined ? 0 : titleWidth(e.session_title)
      stir($)
      redraw($)
    }

    return next(e)
  })

  // A message was sent. Of all that comes with it only the length of the session's title is looked at.
  on('classic.UserPromptSubmit', ($, e, next) => {
    quiet?.cancel()
    isTyping = false
    hasEnded = false
    isAsked = false
    title = titleWidth(e.session_title)
    stir($)
    redraw($)

    return next(e)
  })

  on('turn.start', ($, e, next) => {
    // A subagent's turns are its own affair: the person is waited for when the main conversation stops.
    if (isOn && e.agentId === undefined) {
      isRunning = true
      hasEnded = false
      isAsked = false
      stir($)
      redraw($)
      // Another session may have changed the pond for every project.
      void inTurn(() => readChoices($)).then(() => redraw($), () => undefined)
    }

    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) {
      isRunning = false
      hasEnded = true
      stir($)
      redraw($)
    }

    return next(e)
  })

  // Claude waits for an answer or a permission.
  on('session.state', ($, e, next) => {
    const asks = e.status === 'waiting'
    if (asks !== isAsked) {
      isAsked = asks
      stir($)
      redraw($)
    }

    return next(e)
  })

  // The command is this mod's own and only there in the app, so this always answers. A hook that sometimes passes a command on
  // counts as a gate for commands.
  on('command.run', { command: 'pond' }, async $ => {
    await readChoices($).catch((reason: unknown) => $.ui.log(String(reason)))
    isCardOpen = true
    redraw($)

    return { text: 'Your pond settings are above the message box.' }
  })

  // Answers the mod's own tool and no other. It changes nothing but the pond and the choices above, so the app does not ask first.
  on('tool.call', { tool: 'mcp__pond-ering__settings' }, async ($, e) => {
    const asked = e as unknown as Record<string, unknown>
    const whom = asked['where'] === EVERYWHERE ? EVERYWHERE : HERE
    const wrong = await inTurn(async () => (asked['reset'] === true ? await forget($) : undefined) ?? (await choose($, readWishes(asked), whom)))
    redraw($)
    if (wrong !== undefined) return { deny: `That did not work: ${wrong}` }
    if (asked['bring_back'] !== true) return { result: inWords() }
    await bringBack($)

    return { result: `The pond is on its way back, here in a few seconds and in every other chat when it is next opened.\n${inWords()}` }
  })

  // The card stands above the message box and not in a panel beside the chat, so the pond stays in view while it changes.
  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    if (e.props.hasSurvey || !isCardOpen) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const now: Record<Wish, string> = { ...USUAL, ...everywhere, ...(place === HERE ? here : {}) }

    return (
      <Box flexDirection="column" gap="md">
        <Box flexDirection="row" flexWrap="wrap" columnGap="xl" rowGap="md">
          {WISHES.map(wish => (
            <Box flexDirection="column" gap="xs">
              <Text dimColor>{LABELS[wish].title}</Text>
              <Box flexDirection="row" flexWrap="wrap" gap={1}>
                {CHOICES[wish].map(value => (
                  <Button
                    key={`${wish} ${value}`}
                    variant={value === now[wish] ? 'primary' : 'secondary'}
                    onPress={async () => {
                      const wrong = await inTurn(() => choose($, { [wish]: value }, place))
                      if (wrong !== undefined) $.ui.toast(wrong)
                      redraw($)
                    }}
                  >
                    {wordFor(value)}
                  </Button>
                ))}
              </Box>
            </Box>
          ))}
          <Box flexDirection="column" gap="xs">
            <Text dimColor>For</Text>
            <Box flexDirection="row" flexWrap="wrap" gap={1}>
              {PLACES.map(whom => (
                <Button
                  key={whom}
                  variant={whom === place ? 'primary' : 'secondary'}
                  onPress={() => {
                    place = whom
                    redraw($)
                  }}
                >
                  {wordFor(whom)}
                </Button>
              ))}
            </Box>
          </Box>
        </Box>
        <Box flexDirection="row" gap={1}>
          <Button
            key="done"
            onPress={() => {
              isCardOpen = false
              redraw($)
            }}
          >
            Done
          </Button>
          <Button key="bring back" onPress={() => bringBack($)}>
            Pond gone? Bring it back
          </Button>
          {Object.keys(here).length > 0 && (
            <Button
              key="forget"
              onPress={async () => {
                const wrong = await inTurn(() => forget($))
                if (wrong !== undefined) $.ui.toast(wrong)
                redraw($)
              }}
            >
              {`Undo what is set for ${HERE}`}
            </Button>
          )}
        </Box>
      </Box>
    )
  })
}
