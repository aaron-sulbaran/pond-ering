// What people can choose, and the three ways to do it: the mod's options in the app, the card that /pond opens, and asking
// Claude. The options hold for every project. A project can have choices of its own, which go before those, and are kept by
// the folder's path in the mod's own storage on this computer.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import type { Where } from '../types'
import { CHOICES, USUAL, WISHES, isStill, readWishes, wishOf } from './wishes'
import type { Wish, Wishes } from './wishes'

const PLUGIN = 'pond-ering'
const TOOL = 'settings'
const LABELS: Record<Wish, { title: string; about: string }> = {
  koi: { title: 'Koi', about: 'Automatic is as many as fit. A busy computer gets fewer.' },
  visitors: { title: 'Visitors', about: 'A frog, rain, a duck. Often makes the rare ones less rare.' },
  movement: { title: 'Movement', about: 'How often the koi set off, and how fast. Still is calm water with no koi, to save battery.' },
  pads: { title: 'Lily pads', about: 'With few, there is more open water to click.' },
}
const HERE: Where = 'this project'
const EVERYWHERE: Where = 'every project'
const PLACES: readonly Where[] = [HERE, EVERYWHERE]

// Kept by the app for the session, because a choice for every project makes it load the mod anew.
const scope = atom({ plugin: 'pond-ering', key: 'where' } as const, 'this project')
const card = atom({ plugin: 'pond-ering', key: 'isOpen' } as const, false)
const own = atom({ plugin: 'pond-ering', key: 'here' } as const, {})

let everywhere: Wishes = {}
let project = ''
let last: Promise<unknown> = Promise.resolve()

const wordFor = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

// One at a time: two choices at once would each keep what the other had not written yet.
const inTurn = <T,>(work: () => Promise<T>): Promise<T> => {
  const turn = last.then(work, work)
  last = turn.catch(() => undefined)

  return turn
}

// The app follows `$` past an import only into functions declared like the ones below.

/** What the pond is told of all this, as one number. */
export async function wishNow($: EngineInterface): Promise<number> {
  return wishOf({ ...everywhere, ...readWishes(await read($, own)) })
}

/** Whether somebody chose still water. */
export async function isStillNow($: EngineInterface): Promise<boolean> {
  return isStill({ ...everywhere, ...readWishes(await read($, own)) })
}

async function readHere($: EngineInterface): Promise<Wishes> {
  const here = readWishes(await $.store.get(project))
  await update($, own, () => here)

  return here
}

// The answer is what went wrong, if anything did.
async function chooseHere($: EngineInterface, wishes: Wishes): Promise<string | undefined> {
  try {
    const here = { ...(await readHere($)), ...wishes }
    await $.store.set(project, here)
    await update($, own, () => here)

    return undefined
  } catch (error) {
    return String(error)
  }
}

async function chooseEverywhere($: EngineInterface, wishes: Wishes): Promise<string | undefined> {
  try {
    // Another session may have changed them since this one started.
    const rows = await $.config.list()
    for (const wish of WISHES) {
      const value = wishes[wish]
      const key = `${PLUGIN}.${wish}`
      if (value === undefined || rows.find(row => row.key === key)?.value === value) continue
      const { deny } = await $.config.set({ key, value })
      if (deny !== undefined) return deny
      everywhere = { ...everywhere, [wish]: value }
    }

    return undefined
  } catch (error) {
    return String(error)
  }
}

async function choose($: EngineInterface, wishes: Wishes, where: Where): Promise<string | undefined> {
  if (Object.keys(wishes).length === 0) return undefined

  return where === HERE ? chooseHere($, wishes) : chooseEverywhere($, wishes)
}

async function forget($: EngineInterface): Promise<string | undefined> {
  try {
    await $.store.delete(project)
    await update($, own, () => ({}))

    return undefined
  } catch (error) {
    return String(error)
  }
}

// What is set, for Claude to pass on.
const inWords = (here: Wishes): string =>
  WISHES.map(wish => {
    const all = everywhere[wish] ?? USUAL[wish]
    const mine = here[wish]

    return `${LABELS[wish].title}: ${mine === undefined ? all : `${mine} in ${HERE}, ${all} in every other`}`
  }).join('\n')

/** Reads what was chosen, and puts the command and Claude's tool in the session. Only where the pond is on. */
export async function startMenu($: EngineInterface, cwd: string): Promise<void> {
  const repo = await $.session.repo().catch(() => null)
  project = `project ${repo?.root ?? cwd}`
  await readHere($).catch((reason: unknown) => $.ui.log(String(reason)))
  await $.command.register({ name: 'pond', description: 'Choose how many koi, visitors and lily pads the pond has', immediate: true })
  await $.tool.register({
    name: TOOL,
    description:
      'Reads or changes the pixel-art koi pond behind the chat (the Pond-ering mod): how many koi swim in it, how often visitors ' +
      'such as a frog or a rubber duck come by, how lively it is, and how many lily pads it has. Use it when the person asks for ' +
      'more or fewer fish, more visitors, a calmer pond, one that does not move and the like. Leave out what should stay. With nothing given it only ' +
      'says what is set. People can also change these themselves with /pond.',
    inputSchema: {
      type: 'object',
      properties: {
        ...Object.fromEntries(WISHES.map(wish => [wish, { type: 'string', enum: [...CHOICES[wish]], description: LABELS[wish].about }])),
        where: { type: 'string', enum: [HERE, EVERYWHERE], description: `Where it holds. Use "${HERE}" unless the person says otherwise.` },
        reset: { type: 'boolean', description: `Drops what was chosen for ${HERE}, so it goes by the choices for ${EVERYWHERE} again.` },
      },
      additionalProperties: false,
    },
    title: 'Pond settings',
    searchHint: 'koi pond fish visitors lily pads background theme',
  })
}

// The pond and the card both.
function redraw($: EngineInterface): void {
  $.ui.invalidate('ui.render')
}

export const offerMenu = (on: On, options: object): void => {
  everywhere = readWishes(options)

  on('command.run', { command: 'pond' }, async $ => {
    await readHere($).catch((reason: unknown) => $.ui.log(String(reason)))
    await update($, card, () => true)

    return { text: 'Your pond settings are above the message box.' }
  })

  // Answered before the app would ask for permission: it changes nothing but this mod's own choices.
  on('tool.call', { tool: `mcp__${PLUGIN}__${TOOL}` }, async ($, e) => {
    const asked = e as unknown as Record<string, unknown>
    const where = asked['where'] === EVERYWHERE ? EVERYWHERE : HERE
    const wrong = await inTurn(async () => (asked['reset'] === true ? await forget($) : undefined) ?? (await choose($, readWishes(asked), where)))
    redraw($)

    return wrong === undefined ? { result: inWords(readWishes(await read($, own))) } : { deny: `That did not work: ${wrong}` }
  })

  // The card stands above the message box and not in a panel beside the chat, so the pond stays in view while it changes.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !(await read($, card))) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const where = await read($, scope)
    const here = readWishes(await read($, own))
    const now: Record<Wish, string> = { ...USUAL, ...everywhere, ...(where === HERE ? here : {}) }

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
                      const wrong = await inTurn(() => choose($, { [wish]: value }, where))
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
              {PLACES.map(place => (
                <Button key={place} variant={place === where ? 'primary' : 'secondary'} onPress={() => update($, scope, () => place)}>
                  {wordFor(place)}
                </Button>
              ))}
            </Box>
          </Box>
        </Box>
        <Box flexDirection="row" gap={1}>
          <Button key="done" onPress={() => update($, card, () => false)}>
            Done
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
