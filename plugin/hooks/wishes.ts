// What people can choose about their pond. The words are the ones they see. An empty choice is the pond as it always was.
export const CHOICES = {
  koi: ['automatic', '0', '1', '2', '3', '4', '5', '6'],
  visitors: ['none', 'sometimes', 'often'],
  movement: ['still', 'calm', 'normal', 'lively'],
  pads: ['few', 'normal', 'many'],
} as const

export type Wish = keyof typeof CHOICES
export type Wishes = Partial<Record<Wish, string>>

export const USUAL: Record<Wish, string> = { koi: 'automatic', visitors: 'sometimes', movement: 'normal', pads: 'normal' }
export const WISHES = Object.keys(CHOICES) as Wish[]

/** What of this can be a wish at all. It may come from a file somebody edited, from an older version, or from Claude. */
export const readWishes = (from: unknown): Wishes => {
  const wishes: Wishes = {}
  if (typeof from !== 'object' || from === null) return wishes
  for (const wish of WISHES) {
    const said = (from as Record<string, unknown>)[wish]
    const word = typeof said === 'number' ? String(said) : typeof said === 'string' ? said.trim().toLowerCase() : ''
    if ((CHOICES[wish] as readonly string[]).includes(word)) wishes[wish] = word
  }

  return wishes
}

/** Whether nothing should move at all. Then there is no shader to tell anything. */
export const isStill = (wishes: object): boolean => readWishes(wishes).movement === 'still'

/** All of it as the one number the shader takes. Nothing chosen is 0. The other side of this is in pond.ts, at `wishNow`. */
export const wishOf = (wishes: object): number => {
  const { koi = USUAL.koi, visitors, movement, pads } = readWishes(wishes)
  const place = (word: string | undefined, first: string, second: string): number => (word === first ? 1 : word === second ? 2 : 0)

  return (koi === 'automatic' ? 0 : Number(koi) + 1) + 8 * place(visitors, 'none', 'often') + 24 * place(movement, 'calm', 'lively') + 72 * place(pads, 'few', 'many')
}
