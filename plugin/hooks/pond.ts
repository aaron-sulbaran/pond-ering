// Pond-ering, the whole of it, in the app's shader language.
//
// Units: art pixels ("cells", 4 points square). x runs right and y runs DOWN from the top of the window.
// The shader's own y runs up, so each drawing pass turns its rows over once, in rowOf.
//
// The passes, the drawings and the colors are listed in checks/POND.md of the project. This file is near the most the app takes.
import {
  PI, abs, atan, buffer, clamp, composer, cos, dt, exp, first, floor, frame, int, max, min, mix, mod, picture, pointers,
  pow, res, scene, shader, shapes, sin, size, smoothstep, sqrt, step, table, tanh, time, turn, signed, unsigned, values, vec2,
  vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const CELL = 4
const KOI = 8
const LIVE = 7
const PADS = 56
const BONES = 34
const TAIL_END = 1.36
const TILE = 72
const SHADE = 254 // stands for water in shade, whatever its tone
const SNOWY = 55
const EDGE = 85
const SHADOW = 90
const TAU = 6.283
const NEVER = 1000000

// person: 1 while they write, -1 when nobody has been here for minutes, else 0. waiting: the session waits for them. chat: how
// many letters wide the chat is with the empty room on both sides of it, and letters how many the message box is, or 0 when
// nobody knows. moon: 0 new, 0.5 full. date:
// the day of the year, which gives the season, the cast and where everything lies. title: how far the session's title goes, in
// points, or 0 when nobody knows. For checking, 1001 to 1014 calls that visitor and 1015 the low wave. wish: what the person
// chose, packed by wishes.ts and read by wishNow, or 0 for the pond as it is by itself.
const told = values({ person: [-1, 1], waiting: [0, 1], chat: [0, 1023], letters: [0, 1023], moon: [0, 1], date: [0, 366], title: [0, 1023], wish: [0, 1023] })

// <data>
const RABBIT = 98
const FROGS = 118
const FLIES = 144
const MOTHS = 166
const TURTLES = 170
const DUCKS = 202
const MAPLE = 219
const PETAL = 222
const DATA = table([
  0x348db091, 0x2a6518c8, 0x3c98dd63, 0x48c199b8, 0x328e5a17, 0x1e5c71f4, 0x56711afd, 0x3c4a5b2f, 0x2a7a08a0, 0x246560d7, 0x32acc97c, 0x2a6561c7,
  0x32ae622b, 0x2851c26c, 0x5079070c, 0x5a4a0b98, 0x3285909e, 0x32896096, 0x225de8cd, 0x3ea23972, 0x328da5c2, 0x42b4f258, 0x3c65ce9e, 0x785dbb70,
  0x1a54e94f, 0x16349977, 0x1c668a0d, 0x14360230, 0x2a5ccadf, 0x1eb6e878, 0x1eb43878, 0x19430d90, 0x199015cc, 9728, 0x3183, 0x3a08,
  0x3f8f, 0x431a, 0x43a4, 0x402e, 0x36b9, 0x2748, 6487, 4580, 0x28a820, 0x2621bd, 0x16b91a, 0x153135,
  0x49d51, 0x442ab, 0x23c917, 0x292820, 0x1630bf, 0x271618, 0x159db5, 0x4264c, 0x48daa, 0x140317, 0x26a820, 0x14a43a,
  0x14b59e, 0x32fb2, 0x25a820, 0x142db5, 0x320ae, 0x272820, 0x14ae8c, 0x252cb6, 0x41ca3, 0x322be, 0x10000, 0x12010000,
  0x12000080, 0x50450, 0x3449282, 0xc242400, 0x94004c1, 0x100c996c, 0x996d849, 0x25849603, 0xb0c80c9, 0x18003249, 0xcb058, 0x3003000,
  0, 8192, 0x10082410, 0xa0c8282, 0x941944a, 0x960324c, 0x96c00cc, 0x1b6c001b, 0, 0x10000400, 0x19280011, 0x100cc280,
  0xc2c3261, 0xcb003, 0, 0, 6528, 3264, 1728, 1984, 2016, 0x107e0, 0x387c0, 0x1cfe0,
  0x1fff0, 0xbff0, 0x3bff0, 0x7dff8, 0x7cff8, 0x7cff0, 0x38ee0, 0, 0, 0, 0x1200240, 0x21209840,
  0xb6c9201, 0x1b648009, 0x19250009, 0x928a249, 0x824a24b, 0x2248249, 0x828224a, 0x8242481, 0x9000001, 1, 0x8048208, 0x9840041,
  0x9000309, 0x96d9, 0x5b648, 0x1249200, 0x9250000, 0x9440001, 0x1200251, 0x8048092, 0x1000000, 9, 73, 512,
  0xc0000, 0x2da0b000, 0x24925205, 0xc925a0c, 0x325a00, 0x2800c925, 557, 0x10000008, 0x200000, 0x10000, 512, 0xc0000,
  0xb000, 0x2db68200, 0xc924948, 0x32db68, 0x24a0c96d, 0x2db40324, 0x10000008, 0x200000, 0x10000, 512, 0x8049001, 0x18019019,
  0x9009000, 0x18019219, 0x1200000, 0x248000, 0x8059000, 0x9209001, 0x29285b41, 0x24a80925, 0x2c940164, 0x2c925024, 0x2c92ca04, 0x4b2c940,
  0x964928, 0x10125928, 0x2922c925, 0x244925, 2925, 128, 0x1200000, 0x248000, 0x59000, 0x9009000, 0x29245b40, 0x25250925,
  0x2c940124, 0x2c925024, 0x2c92ca04, 0x4b2c940, 0x964928, 0x912592a, 0x2a22c925, 0x4925, 2925, 128, 0x249000, 0x9200000,
  73, 0x49309, 0x924b6c0, 0xb600001, 0x8002249, 0x449200, 0x9240240, 0x8249249, 0x9252489, 0x9251209, 0x921124a, 0x225124a,
  0xa491280, 0x12400011, 9362, 0x8208200, 0x11211249, 0x400440, 0x11009,
], 'int')
// Every color by night and by day.
const COLORS = table([
  [0x181d42, 0x74a9cb], [0x1d234c, 0x7eb0d0], [0x252c5b, 0x90bfda], [0x2f386c, 0xa4cde3], [0x46528c, 0xbddcea], [0x121531, 0x5d93b9],
  [0xaeb9e2, 0xdcebf2], [0x8490c6, 0xb9d6e5], [0x4a5796, 0xb4d5e6], [0x161a39, 0xc4d9e4], [0xe6e9f4, 0xf8fafa], [0xaab3d6, 0xbccee1],
  [0xf6f8fd, 0xffffff], [0xd9482f, 0xdd4b33], [0x9c3048, 0xad384b], [0xea6b4a, 0xee7457], [0x171931, 0x24304a], [0x101226, 0x1a2238],
  [0x2c3160, 0x3d4b69], [0xd9a441, 0xdfa73c], [0xa0703a, 0xb07836], [0xedc468, 0xf0c767], [0x7d8fc0, 0x5f7ba6], [0x5d6c9f, 0x486189],
  [0xa3b3da, 0x8aa5c8], [0xb98a5e, 0xb98455], [0x8d6550, 0x906247], [0xd3aa7c, 0xd6a878], [0xa3add3, 0xe9f1f5], [0x7f8ab9, 0xcfe0ea],
  [0x57a37a, 0x6fb07f], [0x1a3d47, 0x28624d], [0xeef0f8, 0xfdfefe], [0xaab2d8, 0xc4d3e3], [0xd58fa6, 0xe69db0], [0xe2b552, 0xe5b448],
  [0x1f4c50, 0x559a87], [0x2b665c, 0x3f8b6e], [0x3a8468, 0x327757], [0xf2f5fc, 0xffffff], [0x8bb457, 0xa3c653], [0x4f7d43, 0x5f8f3e],
  [0xc3da82, 0xd6e88a], [0x12142b, 0x1a2238], [0xd9482f, 0xd1432d], [0x9c3048, 0x9c3345], [0xea6b4a, 0xee7457], [0x5f6ea8, 0xb9d8ea],
  [0xa9b7e4, 0xeaf5fb], [0xa9b7e4, 0xeaf5fb], [0x5f6ea8, 0xb9d8ea], [0xaab2d8, 0xbccee1], [0x8fa56a, 0x9db472], [0x66804f, 0x728c55],
  [0x12142b, 0x1a2238], [0x5f7a4e, 0x6b8a52], [0x3a5744, 0x43664a], [0xe9bd4a, 0xf2c94f], [0xb98534, 0xc69238], [0xdc7038, 0xe27a3c],
  [0x12142b, 0x1a2238], [0xd9482f, 0xdd4b33], [0x97303f, 0xa23746], [0xe2a24a, 0xe6a548], [0xdc7038, 0xe27a3c], [0xe7a9bb, 0xf0b9c6],
  [0xc07d9a, 0xd58fa6], [0x9fb0e0, 0x3a6a8a], [0x5a69a6, 0x5c90b2], [0x353c66, 0x9cc0d4],
], 'int')
// </data>

const hash = (x: number, y: number, k: number): number => {
  const h = int(int(x) * 374761393 + int(y) * 668265263 + int(k) * 1442695041)
  const g = int(int(h ^ (h >>> 13)) * 1274126177)
  return unsigned(int(g ^ (g >>> 16))) / 4294967296
}
const vnoise = (x: number, y: number, k: number): number => {
  const i = floor(x)
  const j = floor(y)
  const a = smoothstep(0, 1, x - i)
  const b = smoothstep(0, 1, y - j)
  return mix(mix(hash(i, j, k), hash(i + 1, j, k), a), mix(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b)
}
const round = (x: number): number => floor(x + 0.5)
const far = (x: number, y: number): number => sqrt(x * x + y * y)
const turnTo = (a: number): number => atan(sin(a), cos(a))
const same = (a: number, b: number): boolean => abs(a - b) < 0.5
const dayNumber = (): number => round(told.date)
const rand = (who: number, salt: number): number => hash(frame, who + dayNumber() * 8, salt)
const flip = (roll: number): number => (roll < 0.5 ? -1 : 1)
// A four by four grid of thresholds, for the few things that thin out as they fade.
const bayer = (x: number, y: number): number => {
  const i = int(x)
  const j = int(y)
  const d = int(i ^ j)
  return (signed(int(int(int(d & 1) * 8) + int(int(j & 1) * 4) + int(d & 2) + int((j >> 1) & 1))) + 0.5) / 16
}
const bits = (v: int, from: number, mask: number): number => signed(int((v >> int(from)) & int(mask)))
const wide = (): number => floor(size.x / CELL + 0.999)
const tall = (): number => floor(size.y / CELL + 0.999)
// A row counted from the top, out of one counted from the bottom.
const rowOf = (cellY: number): number => tall() - 1 - cellY

// Half the body's width along the body, as a share of its length. 0 is the nose, 1 the root of the tail.
const halfWidth = (s: number): number => {
  let w = 0.076
  for (let i = 0; i < 10; i++) {
    const a = DATA.at(33 + i)
    const b = DATA.at(34 + i)
    const from = bits(a, 0, 127) / 100
    if (s > from) {
      const u = clamp((s - from) / max(bits(b, 0, 127) / 100 - from, 0.01), 0, 1)
      w = mix(bits(a, 7, 255), bits(b, 7, 255), u * u * (3 - 2 * u) * 0.5 + u * 0.5) / 1000
    }
  }
  return w
}
// One pixel of a sprite: the first int it starts at, how wide it is, and the place. 0 is empty.
const inkAt = (base: number, w: number, x: number, y: number): number => {
  const n = y * w + x
  const at = floor(n / 10)
  return bits(DATA.at(base + at), (n - at * 10) * 3, 7)
}

// ---- where the water goes flat ----

// The calm water reaches this far past the chat, and a line this wide runs along both of its sides. CUT is how much of a corner
// is cut away, LANE the narrowest water worth having. All in art pixels.
const PAST = 9
const RIM = 1
const CUT = 3
const LANE = 8
// Measured in the app, in the screen's own points. BAR is the foot of the title bar. BUTTONS is the room the app's buttons take
// at the right end of it, with nothing beside the chat and with a pane there. RAIL is how wide the app's own right column is:
// with that open, the buttons sit above it. BEFORE is what stands before the title when the session list is shut. LETTER is a
// letter as the app counted them when this was made (the hub checks it), BOX how wide the message box gets, and GUTTER the least it leaves free on both sides together.
// LIST is how wide the session list is until somebody drags it, and THINNEST the least a pane on the right can be. STRIP is how
// long the strip in the picture under the pond is (see still.ts).
const BAR = 40
const BUTTONS = 104
const FEWER_BUTTONS = 72
const RAIL = 321
const BEFORE = 240
const LETTER = 7.826
const BOX = 769
const GUTTER = 64
const SLIM = 24 // the same in a chat narrower than 700
const LIST = 250
const THINNEST = 188
const STRIP = 800
// How many art pixels one point of the screen takes. A quarter, but less in a big window (see the hub).
const unitNow = (): number => hub.at(vec2(8, 0)).w
const barNow = (): number => round(BAR * unitNow())
// Where the title's block ends and the water above the chat begins, or 0 where the top stays calm: nobody knows the title, or
// it leaves no room. Where the block would nearly touch the chat's side it runs into the chat.
const titleEnd = (chatL: number, chatR: number, openL: number, unit: number): number => {
  const end = openL + ((openL < 1 ? BEFORE : 0) + told.title) * unit
  if (told.title < 0.5 || told.title > 1000 || end > chatR - LANE) return 0
  return abs(end - chatL) < LANE ? chatL + LANE : end
}
// What the person chose. Koi: 0 as many as fit, else one more than they want. The others are 0 for the usual, and then
// visitors 1 none, 2 often. Movement 1 calm, 2 lively. Pads 1 few, 2 many.
const wishNow = (): number => hub.at(vec2(3, 0)).x
const visitsNow = (): number => mod(floor(wishNow() / 8), 3)
const moveNow = (): number => mod(floor(wishNow() / 24), 3)
const padsNow = (): number => floor(wishNow() / 72)
// What lies at a place, 0 open water, 2 the line, 3 calm water, out of three columns of the layout. The calm water the words lie
// on is made of blocks with straight sides: the chat, one column from top to bottom and a little wider than the words, and the
// title and the app's buttons above it. Where there are no words there is no calm water.
const bandOf = (x: number, y: number, a: vec4, b: vec4, q: vec4, unit: number): number => {
  // Behind the session list, and behind whatever is open on the right, there are words as well.
  if (x + 0.5 < b.y || x + 0.5 > b.z) return 3
  const beside = a.x - b.z
  const buttons = (beside < 1 ? BUTTONS : abs(beside - RAIL * unit) < 3 ? 0 : FEWER_BUTTONS) * unit
  const bar = round(BAR * unit)
  const chatL = a.z - PAST * q.x
  const chatR = a.w + PAST * q.y
  const end = titleEnd(chatL, chatR, b.y, unit)
  let d = NEVER
  let near = NEVER
  let under = NEVER
  for (let n = 0; n < 3; n++) {
    const fl = n < 1 ? chatL : n < 2 ? -NEVER : b.z - buttons
    const fr = n < 1 ? chatR : n < 2 ? (end > 0 ? end : chatL + 1) : NEVER
    const ft = n < 1 && end > 0 ? bar : -NEVER
    const fb = n < 1 ? NEVER : bar
    if (n < 2 || buttons > 0) {
      const dx = max(fl - x - 0.5, x + 0.5 - fr)
      const dy = max(ft - y - 0.5, y + 0.5 - fb)
      d = min(d, far(max(dx + CUT, 0), max(dy + CUT, 0)) + min(max(dx, dy) + CUT, 0) - CUT)
      if (dy <= 0 && dx > 0) near = min(near, dx)
      if (dx <= 0 && dy > 0) under = min(under, dy)
    }
  }
  if (near < CUT && under < CUT) d = min(d, CUT - far(CUT - near, CUT - under))
  return d > RIM ? 0 : d > 0 ? 2 : 3
}

// Light and dark come through the still Svg under the shader: its middle is one flat color.
const dayNow = (): number => {
  const c = scene.sample(vec2(0.5, 0.5))
  return step(0.4, c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722)
}

// ---- what a koi can be doing ----
const REST = 0
const TRIP = 1
const ROUND = 2
const GRAZE = 3
const FOLLOW = 4
const VISIT = 5
const EAT = 6
const DART = 7
const CALL = 8
const LEAVE = 9
const LEAP = 10
const GONE = 11
const isCalm = (m: number): boolean => m < 3.5

// ---- the hub ----
// What each of its columns holds is listed in checks/POND.md.
const hub: Buffer = buffer({ size: [16, 3], float: 32, filter: 'nearest' }, (p): vec4 => {
  const c = p.cell.x
  const row = p.cell.y
  const t = time
  const tick = min(dt, 0.1)
  const s = dayNumber()
  const W = wide()
  const H = tall()

  // ---- how the app is laid out ----
  // In a window bigger than about 1512 by 945 one of the app's points is more than one of the screen's, by an amount it does not
  // say. The strip in the picture under the pond does: it is always as long.
  const stripAt = (x: number): number => scene.sample(vec2(x, 1 - 3 / size.y)).b
  const inStrip = stripAt(0.002)
  const pastStrip = stripAt(0.998)
  let shortest = 0
  let longest = 1
  for (let n = 0; n < 12; n++) {
    const m = (shortest + longest) / 2
    if (abs(stripAt(m) - pastStrip) > abs(inStrip - pastStrip) / 2) shortest = m
    else longest = m
  }
  const b0 = hub.at(vec2(0, 1))
  const b1 = hub.at(vec2(1, 1))
  const k0 = hub.at(vec2(15, 1))
  // Something the layout keeps from one frame to the next.
  const kept = (n: number): number => hub.at(vec2(n, 0)).w
  // 0 not running, or cleared by the app, 1 told nothing yet, else 2 more than when it was laid out, or last moved soon after.
  const had = first ? 0 : b1.y
  const isGiven = composer.z - composer.x > 0.001
  // A told number closes in on its new value by the same share each time, so one step already says where it is going.
  const goalOf = (now: number, was: number): number => (had < 0.5 ? now : clamp(round(was + (now - was) / (1 - exp(-max(dt, 0.001) / 0.3))), 0, 1023))
  const chat = goalOf(told.chat, k0.x)
  const letters = goalOf(told.letters, k0.y)
  const wish = goalOf(told.wish, hub.at(vec2(3, 0)).y)
  const isSized = chat > 20
  // Without the strip the message box has to do. In a smaller window a point is a point.
  const isBig = size.x * size.y > 1420000
  const learned = had < 0.5 ? LETTER : hub.at(vec2(8, 1)).w
  const paneThen = (chat + 0.5) * learned
  const screen = isBig && abs(inStrip - pastStrip) > 0.008 ? STRIP / max(shortest, 0.05) : isBig && isGiven && isSized ? min(BOX, paneThen - GUTTER) / (composer.z - composer.x) : size.x
  const usual0 = had < 0.5 ? LIST : k0.w
  const middle = ((composer.x + composer.z) / 2) * screen
  const boxWide = (composer.z - composer.x) * screen
  const isStop = (x: number, at: number): boolean => abs(x) < 10 || abs(x - at) < 10
  const boxIn = (wide: number): number => min(BOX, wide - (wide < 700 ? SLIM : GUTTER))
  // How well the box fits a chat this wide: 0 not at all, else 1, and 1 more for each side that is as wide as usual.
  const fits = (wide: number): number => {
    const from = middle - wide / 2
    const to = screen - from - wide
    const stops = (isStop(from, usual0) ? 1 : 0) + (isStop(to, RAIL) ? 1 : 0)
    // It has to be as wide as measured, or as wide as the letters in it say.
    const counted = letters > 10 ? ((letters + 0.5) * wide) / (chat + 0.5) : stops > 1.5 ? boxWide : boxIn(wide)
    return from < -10 || to < -10 || min(abs(boxWide - boxIn(wide)), abs(boxWide - counted)) > 14 ? 0 : 1 + stops
  }
  const isBoxMoved = isGiven && had > 0.5 && abs(composer.x - kept(10)) + abs(composer.z - kept(11)) > 0.0008
  const isMoved = had > 0.5 && (abs(chat - kept(13)) > 0.5 || abs(screen - kept(12)) > 3 || isBoxMoved)
  const changed = had < 0.5 || isMoved ? t : hub.at(vec2(11, 1)).y
  // A box that lies still says how wide letters are.
  const byLetters = isGiven && letters > 40 ? boxWide / (letters + 0.5) : 0
  const letter = had > 1.5 && t - changed < 1 ? learned : abs(byLetters / LETTER - 1) < 0.02 ? LETTER : byLetters > 4 && byLetters < 16 && fits((chat + 0.5) * byLetters) > 2.5 ? byLetters : learned
  const unit = clamp(size.x / max(screen, 1), 0.2, 1) / CELL
  const pane = min((chat + 0.5) * letter, screen)
  // The letters in the box say how wide it is too. The wider answer wins.
  const byCount = letters > 10 ? min((letters + 0.5) * letter, pane - 8) : 0
  const boxNow = byCount > boxIn(pane) + 14 ? byCount : boxIn(pane)
  // The app can go on saying where the box was before the panels changed. So once the chat has another width and the box has
  // not moved in a while, or at the start, it has to fit, or the width alone counts until the box moves again.
  const beside = screen - pane
  const moved0 = hub.at(vec2(2, 0)).z
  // A late width is no reason to doubt a box that has just moved.
  const isSame = abs(composer.x - b0.z) + abs(composer.z - b0.w) < 0.0008 && abs(chat - kept(14)) > 1.5 && changed - moved0 > 4
  const isPlain = isStop(beside, usual0) || isStop(beside, RAIL) || abs(beside - usual0 - RAIL) < 10
  const isStuck = isGiven && isSized && !isBoxMoved && (moved0 < -0.5 || (had > 1.5 ? isSame && fits(pane) < 1.5 : had > 0.5 && fits(pane) < (isPlain ? 1.5 : 0.5)))
  const isKnown = isGiven && !isStuck

  // The pond goes under calm water while things move and comes up in its new place. The box and the chat's width come one after the
  // other. Once both are new and agree, that is it. If not, or while somebody drags an edge, it waits a little. It never goes by the
  // first frame, when a told number may still be on its way. On a busy computer a wait takes far longer than it says.
  const isNewBox = isKnown && abs(composer.x - b0.z) + abs(composer.z - b0.w) > 0.003
  const isNewChat = isSized && abs(chat - kept(14)) > 0.5
  const isResized = abs(screen - kept(15)) > 6
  const isOff = had < 1.5 || isNewChat || isNewBox || isResized
  let list = had < 0.5 ? LIST : b0.x
  let usual = usual0
  let settled = had < 0.5 ? 0 : k0.z
  let end = had < 0.5 ? screen : b0.y
  let boxL = had < 0.5 ? 0.257 : b0.z
  let boxR = had < 0.5 ? 0.743 : b0.w
  const byBox = middle - pane / 2
  const pastBox = screen - byBox - pane
  const isBoth = isNewBox && isNewChat
  const wait = had < 1.5 && !isSized ? 1 : isKnown && isSized && isStop(byBox, usual) && (isBoth || isResized || isStop(pastBox, RAIL)) && t + 2 - had > 0.6 ? 0.09 : isBoth || !isGiven || !isSized || (isStop(byBox, usual) && (isResized || isStop(pastBox, RAIL))) ? 0.3 : 1
  const isLaid = isOff && (isKnown || isSized) && had > 0.5 && kept(9) < (had < 1.5 ? 0.01 : dt > 0.045 ? 0.4 : 0.15) && t - changed > wait
  if (isLaid) {
    const isFirstLook = had < 1.5
    // Beside the chat stand the session list and whatever is open on the right, and only what they take together is known.
    const rest = max(screen - pane, 0)
    if (isKnown && isSized) list = byBox
    else if (isKnown) {
      // The box sits in the middle of the open water. Off to the right of the window's middle, it says how wide the list is; in the
      // middle, that it is shut; to the left, that something is open on the right, and nothing about the list.
      const off = middle * 2 - screen
      list = off > 24 ? off : off > -8 ? 0 : list
    } else {
      // Which one of the two has changed?
      const held = settled - list
      const listNow = rest - held
      const isDragged = rest > 180 && rest < 420
      if (rest < 12) list = 0
      else if (isFirstLook || abs(rest - settled) > 6) {
        if (abs(rest - usual) < 12) list = usual
        else if (!isFirstLook && abs(held) < 12 && list > 4 && isDragged) list = rest
        else if (!isFirstLook && abs(listNow) < 12) list = 0
        else if (abs(rest - usual - RAIL) < 12 || (!isFirstLook && abs(listNow - usual) < 12)) list = usual
        else if (isFirstLook) {
          if (isDragged && abs(rest - RAIL) > 12) usual = rest
          list = abs(rest - RAIL) < 12 || rest < usual ? 0 : isDragged || rest > usual + THINNEST ? usual : 0
        }
      }
    }
    // What is a hair off is the same as before.
    list = list < 10 ? 0 : abs(list - usual) < 6 ? usual : list
    if (list > 0 && (!isKnown || !isSized || fits(pane) > 1.5)) usual = list
    settled = rest
    end = isSized ? list + pane : middle * 2 - list
    if (end > screen - 10) end = screen
    boxL = isKnown ? composer.x : (list + pane / 2 - boxNow / 2) / screen
    boxR = isKnown ? composer.z : (list + pane / 2 + boxNow / 2) / screen
  }
  const isAlone = had < 1.5 && !isLaid // nobody has said a thing
  const anew = had < 0.5 || (isLaid && had < 1.5)
  const boxT = isKnown ? composer.w : had < 0.5 ? 0.13 : b1.x
  const shown = anew ? 0 : clamp(kept(9) + ((isAlone ? t > 2.5 && !isKnown && !isSized : !isOff || isLaid) ? tick / (dt > 0.045 ? 0.1 : 0.17) : -tick / 0.15), 0, 1)
  const l = (boxL * size.x) / CELL
  const r = (boxR * size.x) / CELL
  const top = H - (boxT * size.y) / CELL
  const mid = (l + r) / 2
  const openL = isAlone ? 0 : list * unit
  const openR = isAlone ? W : end > screen - 1 ? W : end * unit
  const left = l - openL
  const right = openR - r
  const isNarrow = max(left, right) < 34
  // Where hardly anything is left, the calm water ends with the box.
  const thin = (side: number): number => (side < 6 ? 0.02 : clamp(side / 58, 0.22, 1))
  const q0 = thin(left)
  const q1 = thin(right)
  const zlR = l - 15 * q0
  const zrL = r + 15 * q1
  const hasL = zlR - openL - 2 > 14
  const hasR = openR - 2 - zrL > 14
  const zones = (hasL ? 1 : 0) + (hasR ? 1 : 0)
  const zl = hasL ? vec4(openL + 2, zlR, 0, H) : vec4(1, 0, 0, 0)
  const zr = hasR ? vec4(zrL, openR - 2, 0, H) : vec4(1, 0, 0, 0)
  const bare = openR + 11 - zrL
  const moonX = round(hasR ? openR - min(bare / 2, 64) : openR - 3)
  const moonY = round(H * 0.3)
  // A strip too thin for it would show a gray block instead.
  const moonR = round(hasR ? clamp(bare * 0.16, 5, bare > 130 ? 14 : 10.4) : right < 9 ? 0 : 7)
  const roomL = hasL ? min(3, ((zl.y - zl.x) * H) / 9916) : 0
  const roomR = hasR ? min(3, ((zr.y - zr.x) * H) / 9916) : 0
  // A few koi are always here. More keep them company while the computer has room to spare, which shows in its frames: they come
  // thirty a second, and the time between them, an average by the time the app says it, grows once half of them are late. Then
  // the others slip away under the words, one after another, and once it has been quiet for a while they come back the same
  // way. A stumble sends nobody off, and nor does the pond's own opening. A screen that can only do 25 a second is not late.
  const late0 = hub.at(vec2(11, 2)).w
  const late = anew ? 0 : late0 + ((dt > 0.042 ? 1 : 0) - late0) * (1 - exp(-tick / 6))
  const company = anew ? 1 : clamp(hub.at(vec2(12, 2)).w + (late > 0.4 ? -tick / 45 : late < 0.15 ? tick / 90 : 0), 0, 1)
  const room = roomL + roomR
  // Somebody who asks for a number gets it, as far as they fit and the computer keeps up.
  const wanted = mod(wish, 8) - 1
  const always = clamp(round(0.4 + room * 0.75), 1, 5)
  const most = clamp(round(min(1 + room * 3, 2.2 + room * 1.35)), 1, LIVE)
  const count = wanted < -0.5 ? round(mix(always, most, company)) : round(mix(min(always, wanted), min(room > 0.1 ? clamp(round(2 + room * 3), 1, LIVE) : 1, wanted), company))
  const canCall = max(left, right) >= 12
  if (row < 0.5) {
    if (c < 0.5) return vec4(W, H, l, r)
    if (c < 1.5) return vec4(top, openL, openR, isNarrow ? 1 : 0)
    if (c < 2.5) return vec4(q0, q1, isStuck && (isLaid || moved0 < -0.5) ? -1 : isBoxMoved ? t : had < 0.5 ? 0 : moved0, zones)
    if (c < 3.5) return vec4(wish, told.wish, count, canCall ? 1 : 0)
    if (c < 4.5) return zl
    if (c < 5.5) return zr
    if (c < 6.5) return vec4(openL, openR, 0, H)
    if (c < 7.5) return vec4(moonX, moonY, moonR, isLaid ? 1 : 0)
    // The cast: a kohaku always, then the others in an order that changes with the day. The guest is the golden one.
    const i = c - 8
    let kind = i > LIVE - 0.5 ? 7 : 0
    if (i > 0.5 && kind < 0.5) {
      for (let a = 0; a < 6; a++) {
        const mine = hash(s, a, 71)
        let before = 0
        for (let b = 0; b < 6; b++) if (hash(s, b, 71) < mine) before += 1
        if (same(before, i - 1)) kind = a + 1
      }
    }
    const side = zones < 0.5 ? 2 : zones > 1.5 ? mod(i + 1, 2) : hasR ? 1 : 0
    const broad = side < 0.5 ? zl.y - zl.x : zr.y - zr.x
    const isStart = had < 0.5
    const note = i < 0.5 ? unit : i < 1.5 ? shown : i < 2.5 ? (isGiven ? composer.x : isStart ? boxL : kept(10)) : i < 3.5 ? (isGiven ? composer.z : isStart ? boxR : kept(11)) :
      i < 4.5 ? screen : i < 5.5 ? chat : i < 6.5 ? (isLaid || isStart ? chat : kept(14)) : isLaid || isStart ? screen : kept(15)
    const long = i < 0.5 ? 1 : i < 1.5 ? 0.92 : i < 2.5 ? 0.97 : i < 3.5 ? 0.82 : i < 4.5 ? 1.04 : i < 5.5 ? 0.88 : i < 6.5 ? 0.95 : 1.04
    return vec4(round(45 * long * (zones > 0.5 ? clamp(broad / 40, 0.52, 1) : 0.8)), kind, side, note)
  }

  const water = (x: number, y: number): boolean =>
    x >= openL && y >= 0 && y < H && x < openR &&
    bandOf(floor(x), floor(y), vec4(W, H, l, r), vec4(top, openL, openR, 0), vec4(q0, q1, 0, 0), unit) < 2.5

  // ---- the panels ----
  // Each time their edges have moved two pixels, the koi hear of it, so they swim out of the way of a growing list.
  const old0 = hub.at(vec2(0, 0))
  const old1 = hub.at(vec2(1, 0))
  const f9 = hub.at(vec2(9, 2))
  const drifted = anew ? 0 : f9.z + abs(openL - old1.y) + abs(openR - old1.z) + abs(l - old0.z)
  const hasShifted = drifted > 2

  // ---- the hand ----
  let hx = 0
  let hy = 0
  let here = 0
  let stirs = 0
  let presses = 0
  let tx = 0
  let ty = 0
  for (const f of pointers) {
    const x = f.at.x / CELL
    const y = H - f.at.y / CELL
    if (abs(f.at.x - f.was.x) + abs(f.at.y - f.was.y) > 0.5 || (f.down > 0.5 && f.age <= 0)) stirs = 1
    // Over a part of the app a press is the app's own.
    const isMine = f.over < 0.5
    if (f.gone <= 0) {
      hx = x
      hy = y
      here = isMine ? 1 : 0
    }
    if (f.down > 0.5 && f.age <= 0 && isMine) {
      presses = 1
      tx = x
      ty = y
    }
  }

  const n0 = hub.at(vec2(2, 1))
  const isTyping = told.person > 0.5
  const isWaiting = told.waiting > 0.5
  const day = anew ? dayNow() : clamp(n0.x + clamp(dayNow() - n0.x, -tick / 0.35, tick / 0.35), 0, 1)
  const hush = anew ? 0 : n0.y + ((isTyping ? 1 : 0) - n0.y) * (1 - exp(-tick * (isTyping ? 0.9 : 0.35)))
  // When nobody is reading, the pond comes up a little under the words. A hand on the pointer sinks it again at once, and
  // it waits four still minutes before it rises once more, since the app is only told of keys and turns.
  const stirred = stirs > 0.5 ? t : anew ? -NEVER : n0.w
  const rises = told.person < -0.5 && t - stirred > 240
  const rise = anew ? 0 : clamp(n0.z + (rises ? tick / 9 : -tick / 0.7), 0, 1)
  const pace = 1 - 0.94 * hush

  // ---- who does what ----
  const a0 = hub.at(vec2(3, 1))
  const o0 = hub.at(vec2(4, 1))
  const a1 = hub.at(vec2(5, 1))
  const ring = hub.at(vec2(6, 1))
  const w0 = hub.at(vec2(7, 1))
  let busy = 0
  let rests = 0
  let restsElse = 0
  let rounds = 0
  let looks = 0
  let startled = 0
  for (let j = 0; j < KOI; j++) {
    const m = koi.at(vec2(2, j)).x
    // A koi that has reached the message box and waits there holds nobody up.
    if (!isCalm(m) || same(m, TRIP)) if (!same(m, GONE) && !(same(m, CALL) && koi.at(vec2(4, j)).w > 0.5)) busy = 1
    if (same(m, REST)) {
      rests += 1
      if (!same(j, a0.x)) restsElse += 1
    }
    if (same(m, ROUND)) rounds += 1
    if (same(m, VISIT)) looks = 1
    if (same(m, DART)) startled = 1
  }

  // Moving things pull the eye most when they travel, so one koi travels at a time and nobody does the same thing twice
  // running. The rest between trips is counted from when the last one ended.
  let nextAct = anew ? t + 6 : a0.y
  let order = 0
  let who = o0.y
  let mate = -1
  let act1 = anew ? -1 : a0.z
  let act2 = anew ? -1 : a0.w
  // While a heron passes over, or the dragon is out, nobody sets off anywhere.
  const v0 = guest.at(vec2(0, 0))
  const calmUntil = anew ? 0 : (same(v0.x, HERON) || same(v0.x, DRAGON)) && t - v0.y < 1 ? t + 26 : a1.y
  // Calm, they rest twice as long and more in between. Lively, a third as long, and from the moment it is asked for.
  const move = mod(floor(wish / 24), 3)
  const idle = same(move, 1) ? 2.4 : same(move, 2) ? 0.35 : 1
  if (same(move, 2)) nextAct = min(nextAct, t + 16)
  if (busy < 0.5 && o0.w > 0.5) nextAct = max(nextAct, t + ((14 + rand(9, 1) * 30) * idle) / max(pace, 0.1))
  const acts = !anew && busy < 0.5 && t >= nextAct && pace > 0.15 && t > calmUntil && rests > 0.5
  if (acts) {
    nextAct = t + ((16 + rand(9, 2) * 30) * idle) / max(pace, 0.1)
    const free = restsElse > 0.5 ? restsElse : rests
    let nth = floor(rand(9, 3) * free * 0.999)
    for (let j = 0; j < KOI; j++) {
      if (same(koi.at(vec2(2, j)).x, REST) && (restsElse < 0.5 || !same(j, a0.x))) {
        if (same(nth, 0)) who = j
        nth -= 1
      }
    }
    // wander, shelter, graze, sip, stroll, follow, cross
    const weigh = (n: number): number =>
      (n < 0.5 ? 3 : n < 1.5 ? 4 : n < 2.5 ? 3 : n < 3.5 ? 2 : n < 4.5 ? 1.5 : n < 5.5 ? (count > 1.5 ? 1.5 : 0) : zones > 1.5 ? 0.8 : 0) *
      (same(n, act1) || same(n, act2) ? 0.15 : 1)
    let sum = 0
    for (let n = 0; n < 7; n++) sum += weigh(n)
    let roll = rand(9, 4) * sum
    for (let n = 0; n < 7; n++) {
      roll -= weigh(n)
      if (roll <= 0 && order < 0.5) order = n + 1
    }
    order = max(order, 1)
    act2 = act1
    act1 = order - 1
    if (same(order, 6)) {
      const lead = koi.at(vec2(4, who)).z
      for (let j = 0; j < KOI; j++) if (mate < 0 && !same(j, who) && same(koi.at(vec2(2, j)).x, REST) && same(koi.at(vec2(4, j)).z, lead)) mate = j
    }
  }

  // One koi comes to the message box when the session waits for the person.
  // Never one more than the person asked for.
  const isSpare = (j: number): boolean => wanted > -0.5 && j > wanted - 0.5 && j < LIVE - 0.5
  let caller = anew || isSpare(a1.x) ? -1 : a1.x
  if (isWaiting && canCall && !anew) {
    if (caller < -0.5) {
      let best = NEVER
      for (let j = 0; j < KOI; j++) {
        const k = koi.at(vec2(0, j))
        const m = koi.at(vec2(2, j)).x
        const d = min(far(k.x - l, k.y - top), far(k.x - r, k.y - top))
        if (d < best && m < LEAVE - 0.5 && !isSpare(j)) {
          best = d
          caller = j
        }
      }
    }
  } else caller = -1

  // Two koi go round the moon together, first of all when the pond opens and then every ten minutes or so.
  const near = (zone: vec4): number => clamp(min(zone.y - zone.x, zone.w - zone.z) / 2 - 3, 0, 28)
  const onMoon = hasR && near(zr) >= 17
  const z = onMoon ? zr : zl
  const R = near(z)
  const canCircle = R >= 17
  let until = anew ? 0 : ring.x
  let cx = ring.y
  let cy = ring.z
  let cr = ring.w
  let whoA = -1
  let whoB = -1
  let nextCircle = anew ? t + 600 : w0.z
  if (until > 0 && hasShifted) {
    until = 0
    nextCircle = t + 60
  }
  if (until > 0 && (t > until || (rounds < 1.5 && t > w0.w + 1) || startled > 0.5)) {
    until = 0
    nextCircle = t + (420 + rand(9, 5) * 420) * idle
  }
  if (canCircle && until <= 0 && count > 1.5 && (anew || (t > nextCircle && busy < 0.5 && rests > 1.5 && hush < 0.2 && order < 0.5))) {
    until = t + (anew ? 150 : 100 + rand(9, 6) * 90)
    cr = R
    cx = onMoon ? clamp(moonX, z.x + R, z.y - R * 0.8) : (z.x + z.y) / 2
    cy = clamp(onMoon ? moonY : H * (0.3 + 0.35 * rand(9, 7)), z.z + R + 6, z.w - R - 6)
    if (anew) {
      whoA = 0
      whoB = count > 2.5 ? 2 : 1
    } else {
      let d1 = NEVER
      let d2 = NEVER
      for (let j = 0; j < KOI; j++) {
        const k = koi.at(vec2(0, j))
        const d = far(k.x - cx, k.y - cy)
        if (same(koi.at(vec2(2, j)).x, REST)) {
          if (d < d1) {
            d2 = d1
            whoB = whoA
            d1 = d
            whoA = j
          } else if (d < d2) {
            d2 = d
            whoB = j
          }
        }
      }
    }
  }
  const circleFrom = whoA > -0.5 ? t : w0.w

  // ---- the hand, seen by the pond ----
  const p0 = hub.at(vec2(9, 1))
  const p1 = hub.at(vec2(10, 1))
  const p2 = hub.at(vec2(11, 1))
  const gone = far(hx - p0.x, hy - p0.y)
  const onWater = here > 0.5 && water(hx, hy)
  const lastMoved = anew ? -99 : gone > 0.12 && here > 0.5 ? t : p2.z
  const wasHere = !anew && p1.w > -0.5
  const isHere = onWater && t - lastMoved < 25
  const isNewHand = isHere && !wasHere
  const goes = isHere && wasHere && gone > 0.5
  const heading = goes ? atan(hy - p0.y, hx - p0.x) : p0.w
  const speed = !isHere || isNewHand ? 0 : mix(p0.z, gone / max(tick, 0.016), 1 - pow(0.6, tick * 60))
  const hasMoved = isNewHand || far(hx - p1.x, hy - p1.y) > 3
  const stopX = hasMoved ? hx : p1.x
  const stopY = hasMoved ? hy : p1.y
  const stopAt = hasMoved ? t : p1.z
  const came = isHere ? (isNewHand ? t : p1.w) : -1
  const turned = isHere ? (goes ? p2.x + turnTo(heading - p0.w) : p2.x) * exp(-tick * 0.35) : 0
  // Nearly two turns of the hand, one way, round the moon.
  const spins = !anew && abs(turned) > 11 && t > p2.w + 30 && day < 0.5 && far(hx - moonX, hy - moonY) < moonR + 24
  const turning = abs(turned) > 11 ? 0 : turned
  // The hand presses the water down all along its way. The harder it goes, the higher the waves that leave it. Water that is
  // already churned answers less and less, so stirring for a while stays a shimmer and never a storm. It is counted in
  // sixtieths of a second, so a stroke is as many of those as fit in the frame.
  const churned = anew ? 0 : f9.y
  const parts60 = clamp(floor(gone / 0.5), 1, max(1, round(tick * 60)))
  const press = goes ? (parts60 * 0.34 * clamp(speed / 260, 0.12, 1) * sqrt(min(24, floor(gone / parts60 / 1.5) + 1))) / (1 + churned * 1.3) : 0
  const churn = clamp(churned + (goes ? gone / 55 : 0) + (presses > 0.5 ? 0.45 : 0), 0, 6) - 0.55 * tick
  const f0 = hub.at(vec2(13, 1))
  const scares = isHere && speed > 330 && (anew || t > f0.z + 3)
  const m0 = hub.at(vec2(14, 1))
  const sated = anew ? 0 : a1.w
  let looker = anew ? -1 : a1.z
  let satedUntil = sated
  if (looker > -0.5 && looks < 0.5) {
    looker = -1
    satedUntil = t + 45
  }
  // Rest the pointer on the water, or move it slowly, and one koi comes to see.
  let sent = -1
  if (isHere && !isTyping && looks < 0.5 && looker < -0.5 && t > sated && (t - stopAt > 1.6 || (speed < 90 && t - came > 2.5))) {
    let best = 88
    for (let j = 0; j < KOI; j++) {
      const k = koi.at(vec2(0, j))
      const m = koi.at(vec2(2, j)).x
      const d = far(k.x - hx, k.y - hy)
      if (d < best && (same(m, REST) || same(m, GRAZE))) {
        best = d
        sent = j
      }
    }
    if (sent > -0.5) looker = sent
  }

  // ---- a press ----
  const moon = hub.at(vec2(8, 1))
  let on = 0
  let pad = -1
  if (presses > 0.5 && water(tx, ty)) {
    on = 1
    const v2 = guest.at(vec2(2, 0))
    if ((same(v0.x, DUCK) || same(v0.x, TURTLE)) && far(v2.x - tx, v2.y - ty) < 11) on = 4
    else if (day < 0.5 && far(tx - moon.x, ty - moon.y) < moonR + 1) on = 2
    else {
      let layer = -1
      for (let n = 0; n < PADS; n++) {
        const q = pads.at(vec2(n, 0))
        const at = pads.at(vec2(n, 2))
        const look = pads.at(vec2(n, 3))
        if (look.z > 0.5 && q.w > layer && far(at.x - tx, (at.y - ty) * 1.1) < q.z) {
          layer = q.w
          pad = n
          on = 3
        }
      }
    }
  }

  if (row < 1.5) {
    if (c < 0.5) return vec4(list, end, boxL, boxR)
    if (c < 1.5) return vec4(boxT, isLaid || (had > 1.5 && isMoved && t + 2 - had < 0.6) ? t + 2 : max(had, 1), anew ? 1 : 0, anew ? t * 0.2 : b1.w + tick * 0.2)
    if (c < 2.5) return vec4(day, hush, rise, stirred)
    if (c < 3.5) return vec4(acts ? who : anew ? -1 : a0.x, nextAct, act1, act2)
    if (c < 4.5) return vec4(order, who, mate, busy)
    if (c < 5.5) return vec4(caller, calmUntil, looker, satedUntil)
    if (c < 6.5) return vec4(until, cx, cy, cr)
    if (c < 7.5) return vec4(whoA, whoB, nextCircle, circleFrom)
    if (c < 8.5) {
      const goX = moonX - moon.x
      const goY = moonY - moon.y
      const ease = (d: number): number => (abs(d) > 0.5 ? clamp(d * 3 * tick, -90 * tick, 90 * tick) + clamp(d, -4 * tick, 4 * tick) : d)
      return vec4(anew || isLaid ? moonX : moon.x + ease(goX), anew || isLaid ? moonY : moon.y + ease(goY), anew ? -9 : same(on, 2) || (same(v0.x, DRAGON) && t - v0.y > 1 && moon.z < v0.y + 1) ? t : moon.z, letter)
    }
    if (c < 9.5) return vec4(hx, hy, speed, heading)
    if (c < 10.5) return vec4(stopX, stopY, stopAt, came)
    if (c < 11.5) return vec4(turning, changed, lastMoved, anew ? -99 : spins ? t : p2.w)
    if (c < 12.5) return vec4(tx, ty, on, pad)
    if (c < 13.5) return scares ? vec4(hx, hy, t, 1) : vec4(f0.x, f0.y, anew ? -9 : f0.z, 0)
    if (c < 14.5) return vec4(anew ? 0 : mod(m0.x + (on > 0.5 ? 1 : 0), 4), hasShifted ? 1 : 0, sent, spins ? 1 : 0)
    return vec4(told.chat, told.letters, settled, usual)
  }

  // ---- presses, crumbs and the hand ----
  if (c < 7.5) {
    const n = mod(c, 4)
    const mine = hub.at(vec2(n, 2))
    const isNew = on > 0.5 && same(m0.x, n) && !anew
    if (c < 3.5) {
      if (anew) return vec4(0, 0, -99, 0)
      if (!isNew) return mine
      if (same(on, 3)) return vec4(pads.at(vec2(pad, 2)).x, pads.at(vec2(pad, 2)).y, t, 4 + pads.at(vec2(pad, 0)).z)
      return vec4(tx, ty, t, on > 1.5 ? 1 : 0)
    }
    // A press on open water leaves a crumb, and the nearest koi that is free comes for it.
    const crumb = hub.at(vec2(c, 2))
    if (anew) return vec4(-1, 0, 0, 0)
    if (isNew) return vec4(-1, same(on, 1) ? 0 : 1, 0, 0)
    let by = crumb.x
    let eaten = crumb.y
    if (eaten < 0.5 && t - mine.z > (by < -0.5 ? 40 : 90)) eaten = 1
    if (eaten < 0.5 && by < -0.5) {
      let best = NEVER
      for (let j = 0; j < KOI; j++) {
        const k = koi.at(vec2(0, j))
        const m = koi.at(vec2(2, j)).x
        let taken = 0
        for (let q = 4; q < 8; q++) if (same(hub.at(vec2(q, 2)).x, j) && hub.at(vec2(q, 2)).y < 0.5) taken = 1
        const d = far(k.x - mine.x, k.y - mine.y) * (same(koi.at(vec2(5, j)).w, 5) ? 0.45 : 1) + ((mine.x < mid) == (k.x < mid) ? 0 : 400)
        if (d < best && isCalm(m) && taken < 0.5) {
          best = d
          by = j
        }
      }
    } else if (eaten < 0.5) {
      const k = koi.at(vec2(0, by))
      const m = koi.at(vec2(2, by)).x
      if (far(k.x - mine.x, k.y - mine.y) < 2.6) eaten = 1
      // It was frightened off, or called away: the crumb is anybody's again.
      else if (!isCalm(m) && !same(m, EAT)) by = -1
    }
    return vec4(by, eaten, 0, 0)
  }
  if (c < 8.5) return vec4(p0.x, p0.y, hx, hy)
  if (c < 9.5) return vec4(press, max(churn, 0), hasShifted ? 0 : drifted, churned)

  // ---- the low wave ----
  // Every few minutes one long, low wave sets off toward an edge, touches it and slides back. It is pushed along until it is
  // nearly there, and the water does the rest. It keeps its own time and takes nobody's turn. Edges: 0 left of the words,
  // 1 right of them.
  const w1 = hub.at(vec2(10, 2))
  const w2 = hub.at(vec2(11, 2))
  const canL = left > 6
  const canR = openR - r > 6
  const isAsked = same(told.title, 1015) && t > w1.x + 8
  const isDue = !anew && (isAsked || t > w2.z)
  const starts = isDue && (isAsked || (!isTyping && pace > 0.2)) && (canL || canR)
  const edgeNo = starts ? (canL && canR ? (rand(9, 10) < 0.5 ? 0 : 1) : canL ? 0 : 1) : w2.x
  const long = starts ? min(H - (edgeNo < 0.5 ? 12 : 0), 90 + rand(9, 11) * 70) : w1.z
  const reach = starts ? min(edgeNo < 0.5 ? left : right, 74) : w2.y
  if (c < 10.5) return vec4(starts ? t : anew ? -99 : w1.x, starts ? mix((edgeNo < 0.5 ? 12 : 0) + long * 0.4, H - long * 0.4, rand(9, 12)) : w1.y, long, starts ? 7 + rand(9, 13) * 9 : w1.w)
  if (c < 11.5) return vec4(edgeNo, reach, anew ? t + 50 + rand(9, 14) * 60 : isDue ? t + 110 + rand(9, 14) * 150 : w2.z, late)
  const age = starts ? 0 : t - w1.x
  const toGo = reach * 0.86 - age * 14.5
  const face = edgeNo < 0.5 ? l - PAST * q0 - 2 : r + PAST * q1 + 2
  return vec4(face, toGo, !anew && toGo > 2 ? 0.844 * tick * smoothstep(0, 0.8, age) : 0, company)
})
// How deep the water lies at every art pixel, and which of its four neighbors belong to the calm water: r holds the depth and
// 4 more if the left one does, g the right one, b the one below, a the one above. Waves meet that side and go back.
const calm: Buffer = buffer({ scale: 1 / CELL, float: 16, filter: 'nearest' }, (p): vec4 => {
  const x = p.cell.x
  const y = p.cell.y
  const isShut = (ax: number, ay: number): number => (mod(calm.at(vec2(ax, ay)).x, 4) > 1.5 ? 1 : 0)
  const deep = bandOf(x, rowOf(y), hub.at(vec2(0, 0)), hub.at(vec2(1, 0)), hub.at(vec2(2, 0)), unitNow())
  return vec4(deep + 4 * isShut(x - 1, y), isShut(x + 1, y), isShut(x, y - 1), isShut(x, y + 1))
})
const zoneAt = (side: number): vec4 => hub.at(vec2(4 + side, 0))

// ---- visitors ----
// One at a time, every two to three minutes, in an order the day decides. Each kind has its own chances, some come only by
// day, by night or in their season, and none comes twice running. Nobody comes while the person is writing or being waited
// for. The dragon never comes by itself.
const FRY = 1
const FLYER = 2 // a dragonfly by day, a moth by night
const FROG = 3
const PETALS = 4
const LEAVES = 5
const SNOW = 6
const RAIN = 7
const STAR = 8
const JUMP = 9
const GOLD = 10
const TURTLE = 11
const DUCK = 12
const HERON = 13
const DRAGON = 14
const HOP = 0.62
// 0 kind, since when, when the next may come, the last kind   1 two rolls, which margin, its pad   2 x, y, heading, step
// 3 waiting until (or the hop's start), where to, count   4 how it last touched the water   5 a splash: x, y, when; when it last snowed
// 6 how many have come, a pad to perch on, a pad to sit on, new this frame   7 where a hop began, its next pad, next move
// 8 the koi that jumps, a pad it rocks this frame, the last kind but one
const guest: Buffer = buffer({ size: [9, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const c = p.cell.x
  const t = time
  const tick = min(dt, 0.1)
  const s = dayNumber()
  const g0 = hub.at(vec2(0, 0))
  const g1 = hub.at(vec2(1, 0))
  const g2 = hub.at(vec2(2, 0))
  const moonAt = hub.at(vec2(7, 0))
  const state = hub.at(vec2(2, 1))
  const fright = hub.at(vec2(13, 1))
  const tap = hub.at(vec2(12, 1))
  const H = g0.y
  const l = g0.z
  const r = g0.w
  const outer = g1.z
  const zones = g2.w
  const pace = 1 - 0.94 * state.y
  if (first || hub.at(vec2(1, 1)).z > 0.5) {
    if (c < 0.5) return vec4(0, 0, t + 45, 0)
    if (c < 3.5) return vec4(0, 0, 0, 0)
    if (c < 4.5) return vec4(0, 0, -99, 3)
    if (c < 5.5) return vec4(0, 0, -99, -NEVER)
    if (c < 6.5) return vec4(floor(t / 150), -1, -1, 0)
    return vec4(-1, -1, -1, 0)
  }
  const v0 = guest.at(vec2(0, 0))
  const v1 = guest.at(vec2(1, 0))
  const v2 = guest.at(vec2(2, 0))
  const v3 = guest.at(vec2(3, 0))
  const v5 = guest.at(vec2(5, 0))
  const v6 = guest.at(vec2(6, 0))
  const v7 = guest.at(vec2(7, 0))
  let kind = v0.x
  let from = v0.y
  let next = v0.z
  let last = v0.w
  let ra = v1.x
  let rb = v1.y
  let side = v1.z
  let pad = v1.w
  let x = v2.x
  let y = v2.y
  let th = v2.z
  let step = v2.w
  let wait = v3.x
  let toX = v3.y
  let toY = v3.z
  let left = v3.w
  let ring = guest.at(vec2(4, 0))
  let splash = v5
  let count = v6.x
  let hopX = v7.x
  let hopY = v7.y
  let nextPad = v7.z
  let nextAt = v7.w
  let before = guest.at(vec2(8, 0)).z
  let jumper = -1
  let rocked = -1
  let isNew = 0
  let ends = 0

  // Each frame it looks at one pad, and remembers the last that would do to perch on, and to sit on.
  const pn = min(floor(rand(30, 1) * PADS), PADS - 1)
  const q = pads.at(vec2(pn, 0))
  const look = pads.at(vec2(pn, 3))
  const isSeat = look.z > 0.5 && q.w > 0.5 && q.x > g1.y + 7 && q.x < outer - 7 && q.y > 9 && q.y < H - 9
  const isThere = (n: number): boolean => n > -0.5 && pads.at(vec2(n, 3)).z > 0.5
  const perch = isSeat && q.z >= 8 ? pn : isThere(v6.y) ? v6.y : -1
  const sill = isSeat && q.z >= 10.5 && look.w < -0.5 ? pn : isThere(v6.z) ? v6.z : -1

  // ---- who comes ----
  const isNight = state.x < 0.5
  const isCold = s < 91 || s > 304
  const visits = visitsNow()
  const isEmpty = same(mod(wishNow(), 8), 1) // no koi, so none that leaps and no golden one
  const isOften = same(visits, 2)
  if (isOften && kind < 0.5) next = min(next, t + 20)
  const chance = (k: number): number => {
    let w = 0
    if (same(k, FRY)) w = 3.8
    if (same(k, FLYER) && perch > -0.5) w = isNight ? 2.8 : isCold ? 1.4 : 2.9
    if (same(k, FROG) && sill > -0.5) w = isCold ? 1.2 : 2.6
    if (same(k, STAR) && isNight) w = 2.1
    if (same(k, JUMP)) w = 0.5
    if (same(k, GOLD)) w = 0.4
    if (same(k, TURTLE)) w = isCold ? 0.6 : 1.3
    if (same(k, DUCK)) w = 0.15
    if (same(k, HERON)) w = 0.25
    if (zones < 0.5 || (isEmpty && (same(k, JUMP) || same(k, GOLD)))) w = 0
    if (same(k, PETALS) && s > 59 && s < 152) w = 2
    if (same(k, LEAVES) && s > 243 && s < 335) w = 2
    if (same(k, SNOW) && (s > 334 || s < 60)) w = 1.4
    if (same(k, RAIN)) w = 0.9
    // More of them means more animals, the rare ones too, and not more weather.
    if (isOften && w > 0) w = k > PETALS - 0.5 && k < RAIN + 0.5 ? w * 0.4 : max(w, 1.2)
    return same(k, last) ? 0 : same(k, before) ? w * 0.15 : w
  }
  const forced = told.title < 1000.5 || told.title > 1014.5 ? 0 : round(told.title) - 1000
  // Once a koi goes to the message box nothing else comes for a minute and a half. Then the pond carries on around it,
  // because a session waits for its person most of the day.
  const held = guest.at(vec2(8, 0)).w
  const hold = told.waiting < 0.5 ? 0 : held > 0.5 ? held : t + 90
  const isFree = kind < 0.5 && !same(visits, 1) && state.y < 0.2 && told.person < 0.5 && (hold < 0.5 || t > hold)
  if (kind < 0.5 && t >= next && !isFree) next = t + 6
  if ((isFree && t >= next) || (kind < 0.5 && forced > 0.5 && t > next - 60)) {
    let sum = 0
    for (let k = 1; k < 14; k++) sum += chance(k)
    let roll = hash(count, s, 82) * sum
    let pick = 0
    for (let k = 1; k < 14; k++) {
      roll -= chance(k)
      if (roll <= 0 && pick < 0.5) pick = k
    }
    kind = forced > 0.5 ? forced : pick
    isNew = 1
  }
  if (hub.at(vec2(14, 1)).w > 0.5) {
    kind = DRAGON
    isNew = 1
  }
  if (isNew > 0.5) {
    from = t
    count += 1
    ra = hash(count, s, 83)
    rb = hash(count, s, 84)
    side = zones > 1.5 ? (hash(count, s, 85) < 0.5 ? 0 : 1) : zoneAt(1).y > zoneAt(1).x ? 1 : 0
    pad = same(kind, FROG) ? sill : perch
    if ((same(kind, FLYER) || same(kind, FROG)) && pad > -0.5) side = pads.at(vec2(pad, 0)).x > (l + r) / 2 ? 1 : 0
    step = 0
    wait = 0
    left = 0
  }
  const z = zoneAt(side)
  const age = t - from
  const edge = side < 0.5 ? g1.y - 8 : z.y + 10
  // A place of its own for each visitor and each leg of its way.
  const spotX = (k: number): number => hash(count * 8 + k, s, 86)
  const spotY = (k: number): number => hash(count * 8 + k, s, 87)
  const isScared = (reach: number): boolean => fright.w > 0.5 && far(fright.x - x, fright.y - y) < reach

  if (same(kind, FRY)) {
    if (isNew > 0.5) {
      x = edge
      y = mix(z.z, z.w, 0.2 + 0.6 * ra)
      th = side < 0.5 ? 0 : PI
      step = 1
      wait = 0
    }
    const goX = step < 3.5 ? mix(z.x, z.y, 0.2 + 0.6 * spotX(step)) : side < 0.5 ? l + 30 : r - 30
    const goY = step < 3.5 ? mix(z.z + 14, z.w - 14, spotY(step)) : mix(z.z, z.w, 0.2 + 0.6 * rb)
    if (isScared(60)) left = 1
    left = max(0, left - tick * 0.5)
    // Here `wait` is how fast the school is turning.
    wait += (clamp(turnTo(atan(goY - y, goX - x) - th) * 1.4, -0.9, 0.9) - wait) * tick * 3
    th += wait * tick
    const v = (6.4 + 1.8 * sin(t * 0.9) + left * 16) * max(0.2, pace)
    x += cos(th) * v * tick
    y += sin(th) * v * tick
    if (far(goX - x, goY - y) < 9) step += 1
    if (step > 4.5 || age > 150) ends = 1
  }
  if (same(kind, FLYER)) {
    // It crosses in short straight runs, hovers, settles on a pad for a while, and goes. Steps: its stops, 10 sitting, 20 off.
    const hops = isNight ? 7 : 4
    if (isNew > 0.5) {
      x = edge
      y = mix(z.z, z.w, 0.2 + 0.4 * ra)
    }
    const at = pads.at(vec2(max(pad, 0), 2))
    const size = pads.at(vec2(max(pad, 0), 0)).z
    const isGone = !isThere(pad)
    if ((isScared(40) || (same(tap.z, 3) && same(tap.w, pad)) || (same(step, 10) && (t > wait || isGone)) || (isGone && step > hops - 0.5)) && step < 19.5) {
      step = 20
      wait = 0
      toX = edge + (side < 0.5 ? -9 : 9)
      toY = y - 20
    }
    if (same(step, 10)) {
      x = at.x - size * 0.1
      y = at.y - size * 0.16
    } else if (t >= wait) {
      const goX = step > 19.5 ? toX : step > hops - 0.5 ? at.x - size * 0.1 : isNight ? moonAt.x + (spotX(step) - 0.5) * 44 : mix(z.x, z.y, 0.12 + 0.76 * spotX(step))
      const goY = step > 19.5 ? toY : step > hops - 0.5 ? at.y - size * 0.16 : isNight ? moonAt.y + (spotY(step) - 0.5) * 44 : mix(z.z + 16, z.w - 16, spotY(step))
      const d = far(goX - x, goY - y)
      th = atan(goY - y, goX - x)
      const v = (isNight ? 7 : 15) * min(1, 0.25 + d / 9) * tick
      if (d < 1.5) {
        if (step > 19.5) ends = 1
        else if (step > hops - 0.5) {
          step = 10
          wait = t + (isNight ? 14 : 26 + rb * 30)
          rocked = pad
        } else {
          step += 1
          wait = t + 0.5 + rand(30, 2) * 1.5
        }
      } else {
        x += cos(th) * v
        y += sin(th) * v
      }
    }
  }
  if (same(kind, FROG)) {
    // It sits, blinks, hops from pad to pad and leaves with a splash. Steps: 0 sitting, 1 on its way to a pad, 2 to the water.
    if (isNew > 0.5) {
      left = 1 + floor(ra * 3)
      ring = vec4(pads.at(vec2(max(pad, 0), 0)).x + pads.at(vec2(max(pad, 0), 0)).z, pads.at(vec2(max(pad, 0), 0)).y, t, 1)
      nextAt = t + 30 + rb * 50
      th = floor(rand(30, 3) * 4) * (PI / 2)
    }
    if (!isThere(pad)) ends = 1
    const q0 = pads.at(vec2(max(pad, 0), 0))
    const q2 = pads.at(vec2(max(pad, 0), 2))
    const slit = pads.at(vec2(max(pad, 0), 3)).y
    if (step < 0.5) {
      x = q2.x + cos(slit + 3.1) * q0.z * 0.24
      y = q2.y + sin(slit + 3.1) * q0.z * 0.24
      const isPoked = isScared(34) || (same(tap.z, 3) && same(tap.w, pad))
      if (isPoked || t > nextAt) {
        const o0 = pads.at(vec2(max(sill, 0), 0))
        const o2 = pads.at(vec2(max(sill, 0), 2))
        const oSlit = pads.at(vec2(max(sill, 0), 3)).y
        const canHop = !isPoked && left > 0.5 && sill > -0.5 && !same(sill, pad) && far(o2.x - x, o2.y - y) < 74
        hopX = x
        hopY = y
        wait = t
        rocked = pad
        if (canHop) {
          step = 1
          left -= 1
          nextPad = sill
          toX = o2.x + cos(oSlit + 3.1) * o0.z * 0.24
          toY = o2.y + sin(oSlit + 3.1) * o0.z * 0.24
        } else {
          // Off the open side of the pad, where the water is.
          const a = atan(mix(z.z, z.w, 0.5) - y, (z.x + z.y) / 2 - x) + (rand(30, 4) - 0.5) * 0.9
          step = 2
          toX = clamp(x + cos(a) * (q0.z + 13), z.x, z.y)
          toY = clamp(y + sin(a) * (q0.z + 13), z.z + 4, z.w - 4)
        }
        th = atan(toY - y, toX - x)
      }
    } else {
      const a = clamp((t - wait) / HOP, 0, 1)
      x = mix(hopX, toX, a)
      y = mix(hopY, toY, a)
      if (a >= 1) {
        if (step > 1.5) {
          ring = vec4(toX, toY, t, 0)
          splash = vec4(toX, toY, t, splash.w)
          ends = 1
        } else {
          pad = nextPad
          rocked = pad
          step = 0
          nextAt = t + 30 + rand(30, 5) * 60
        }
      }
    }
  }
  if (kind > PETALS - 0.5 && kind < RAIN + 0.5 && age > 102) ends = 1
  // The pads whiten over a minute, the way they thaw again later: it counts back from an old snowfall to a new one.
  if (same(kind, SNOW) && age > 8) splash = vec4(splash.x, splash.y, splash.z, age > 68 ? t : max(splash.w, t - 900 + (age - 8) * 8))
  if (same(kind, STAR) && age > 1.3) ends = 1
  if (same(kind, JUMP) || same(kind, DRAGON)) {
    if (isNew > 0.5) {
      // One that is not under a pad. For the dragon, the one nearest the moon.
      let best = NEVER
      for (let j = 0; j < LIVE; j++) {
        const m = koi.at(vec2(2, j)).x
        const k = koi.at(vec2(0, j))
        let d = same(kind, DRAGON) ? far(k.x - moonAt.x, k.y - moonAt.y) : hash(count, j, 88) * 100
        for (let n = 0; n < PADS; n++) if (isThere(n) && far(pads.at(vec2(n, 0)).x - k.x, pads.at(vec2(n, 0)).y - k.y) < pads.at(vec2(n, 0)).z + 8) d += 500
        if ((same(m, REST) || same(m, ROUND)) && koi.at(vec2(4, j)).y < -0.5 && d < best) {
          best = d
          jumper = j
        }
      }
      pad = jumper
    }
    if (age >= 1.25 && age - tick < 1.25 && pad > -0.5) {
      const head = koi.at(vec2(14, pad))
      splash = vec4(head.x, head.y, t, splash.w)
    }
    if (age > (same(kind, DRAGON) ? 36 : 2)) ends = 1
  }
  if (same(kind, GOLD) && age > 200) ends = 1
  if (same(kind, TURTLE)) {
    // Here `left` is how far it has come. Pressed or startled, it tucks in and waits.
    if ((same(tap.z, 4) && far(tap.x - x, tap.y - y) < 11) || isScared(30)) {
      wait = t + 5
      ring = vec4(x, y, t, 13)
    }
    if (t > wait) left += 2.6 * tick * (0.6 + 0.4 * sin(t * 3.4)) * max(pace, 0.3)
    y = ra < 0.5 ? z.w + 14 - left : z.z - 14 + left
    x = mix(z.x + 14, z.y - 14, rb) + sin(y * 0.02) * 9
    if (left > z.w - z.z + 28) ends = 1
  }
  if (same(kind, DUCK)) {
    // `left` again, and `toX` how hard it was pushed.
    if (isNew > 0.5) toX = 0
    if (same(tap.z, 4) && far(tap.x - x, tap.y - y) < 11) {
      wait = t + 1.4
      toX = 7
    } else if (isScared(26)) toX = 5
    left += (1.5 + toX) * tick
    toX *= exp(-tick * 0.8)
    y = z.z - 12 + left
    x = mix(z.x + 12, z.y - 12, 0.35 + 0.3 * rb) + sin(y * 0.021) * 10
    if (t - ring.z > 0.25) ring = vec4(x, y + 5, t, -1)
    if (left > z.w - z.z + 24) ends = 1
  }
  if (same(kind, HERON) && age > 8) ends = 1
  if (kind > 0.5 && zones < 0.5 && (kind < PETALS - 0.5 || kind > RAIN + 0.5)) ends = 1
  if (ends > 0.5) {
    next = isOften ? t + 8 + rand(30, 6) * 12 : max(from + 120 + rand(30, 6) * 60, t + 25)
    before = last
    last = kind
    kind = 0
  }

  if (c < 0.5) return vec4(kind, from, next, last)
  if (c < 1.5) return vec4(ra, rb, side, pad)
  if (c < 2.5) return vec4(x, y, th, step)
  if (c < 3.5) return vec4(wait, toX, toY, left)
  if (c < 4.5) return ring
  if (c < 5.5) return splash
  if (c < 6.5) return vec4(count, perch, sill, isNew)
  if (c < 7.5) return vec4(hopX, hopY, nextPad, nextAt)
  return vec4(jumper, rocked, before, hold)
})

// ---- the koi ----
// 0 x, y, heading, speed   1 turn rate, beat, tail swing, depth   2 mode, since, goal x, y   3 bearing, next push change,
// pushing, how it means to lie   4 its curve, its pad, its margin, what the trip is for   5 length, level, fin phase, kind
// 6 held x, y, beat, fins   7 held flare, held swing, lift, next nibble   8 the best place to go lately: x, y, lie, score
// 9 a pad to shelter under and how, a pad to graze at and how   10 how it last touched the water: x, y, when, kind
// 11 to 23 the joints: x, y, and the held pose from the head   24 the place being weighed   25 how long it stays, sips, a new pose this frame
const koi: Buffer = buffer({ size: [26, KOI], float: 32, filter: 'nearest' }, (p): vec4 => {
  const c = p.cell.x
  const i = p.cell.y
  const t = time
  const tick = min(dt, 0.1)
  const g0 = hub.at(vec2(0, 0))
  const g1 = hub.at(vec2(1, 0))
  const g2 = hub.at(vec2(2, 0))
  const g3 = hub.at(vec2(3, 0))
  const moonAt = hub.at(vec2(7, 0))
  const plan = hub.at(vec2(8 + i, 0))
  const state = hub.at(vec2(2, 1))
  const ring = hub.at(vec2(6, 1))
  const pair = hub.at(vec2(7, 1))
  const W = g0.x
  const H = g0.y
  const l = g0.z
  const r = g0.w
  const mid = (l + r) / 2
  const zones = g2.w
  const rise = state.z
  const pace = 1 - 0.94 * state.y
  const anew = first || hub.at(vec2(1, 1)).z > 0.5
  const caller = guest.at(vec2(0, 0))
  const asks = guest.at(vec2(6, 0)).w > 0.5
  const isWanted = i > LIVE - 0.5 ? same(caller.x, GOLD) : i < g3.z

  const s2 = koi.at(vec2(2, i))
  const wasGone = same(s2.x, GONE)
  // Set down whole: when the pond opens, or when a koi comes back from under the words.
  if (anew || (wasGone && isWanted)) {
    const z = zoneAt(plan.z)
    const isRound = ring.x > t && (same(i, pair.x) || same(i, pair.y))
    const len = plan.x
    const bone = (len * TAIL_END) / 12
    let x = (z.x + z.y) / 2 + (rand(i, 4) - 0.5) * (z.y - z.x) * 0.3
    let y = mix(z.z, z.w, i < 0.5 ? 0.54 : i < 1.5 ? 0.6 : i < 2.5 ? 0.86 : i < 3.5 ? 0.24 : i < 4.5 ? (ring.x > t ? 0.8 : 0.2) : i < 5.5 ? 0.84 : 0.5)
    let th = flip(rand(i, 5)) * (PI / 2) + (rand(i, 6) - 0.5) * 1.1
    let bend = flip(rand(i, 7)) * (0.045 + rand(i, 8) * 0.06)
    let depth = 0.9 // they rise into view
    let mode = isWanted ? REST : GONE
    if (isRound && anew) {
      const a = 4.5 + (same(i, pair.x) ? 0 : PI)
      x = ring.y + cos(a) * ring.w
      y = ring.z + sin(a) * ring.w
      th = a + PI / 2
      bend = -bone / max(ring.w, 1)
      mode = ROUND
    }
    if (!anew || !isWanted) {
      x = mix(l, r, 0.3 + 0.4 * rand(i, 9))
      y = H * (0.25 + 0.5 * rand(i, 10))
      th = plan.z < 0.5 ? PI : 0
      depth = 1
      if (isWanted) mode = TRIP
    }
    if (c < 0.5) return vec4(x, y, th, 0.4)
    if (c < 1.5) return vec4(0, i * 1.4, 0.1, depth)
    if (c < 2.5) return vec4(mode, t, (z.x + z.y) / 2, mix(z.z, z.w, 0.5))
    if (c < 3.5) return vec4(th, 0, 1, th)
    if (c < 4.5) return vec4(bend, -1, plan.z, 0)
    if (c < 5.5) return vec4(len, round(depth * 8), i * 2.1, plan.y)
    if (c < 6.5) return vec4(round(x), round(y), round((i * 1.4 * 8) / TAU), 0)
    if (c < 7.5) return vec4(0, 0.1, 0, 0)
    if (c < 8.5) return vec4(x, y, th, -NEVER)
    if (c < 9.5) return vec4(-1, 0, -1, 0)
    if (c < 10.5) return vec4(0, 0, -99, 0)
    if (c < 23.5) {
      let a = th + PI
      let jx = 0
      let jy = 0
      for (let j = 0; j < 12; j++) {
        if (j < c - 11.5) {
          a += bend
          jx += cos(a) * bone
          jy += sin(a) * bone
        }
      }
      return vec4(x + jx, y + jy, jx, jy)
    }
    if (c < 24.5) return vec4(x, y, th, -NEVER)
    return vec4(0, 0, 1, 0)
  }

  const s0 = koi.at(vec2(0, i))
  const s1 = koi.at(vec2(1, i))
  const s3 = koi.at(vec2(3, i))
  const s4 = koi.at(vec2(4, i))
  const s5 = koi.at(vec2(5, i))
  const s6 = koi.at(vec2(6, i))
  const s7 = koi.at(vec2(7, i))
  const s8 = koi.at(vec2(8, i))
  const s9 = koi.at(vec2(9, i))
  const s10 = koi.at(vec2(10, i))
  const s25 = koi.at(vec2(25, i))
  const len = s5.x
  const kin = i > LIVE - 0.5 ? 1 : 0
  // A window made smaller can leave a koi outside it: the whole fish is set down again just inside the edge.
  const backX = s0.x > W + 30 ? W - 12 - s0.x : 0
  const backY = s0.y > H + 30 ? H - 12 - s0.y : 0
  const x0 = s0.x + backX
  const y0 = s0.y + backY
  let mode = s2.x
  let from = s2.y
  let goalX = s2.z
  let goalY = s2.w
  let bearing = s3.x
  let pulse = s3.y
  let push = s3.z
  let lie = s3.w
  let bend = s4.x
  let pad = s4.y
  let side = s4.z
  let aim = s4.w // what a trip is for: 1 a pad to lie under, 2 to graze, 3 to go on again. For a call, 1 once it is there
  let nibble = s7.w
  let stay = s25.x
  let sips = s25.y
  let v0 = s0.w
  let beatOn = 0
  let ringAt = s10

  // Its own stretch of water, as the panels leave it now.
  if (zones < 0.5) side = 2
  else if (side > 1.5 || zoneAt(side).y - zoneAt(side).x < 1) side = plan.z
  const z = zoneAt(side)
  const zw = z.y - z.x
  const zh = z.w - z.z

  // Each frame it weighs one more place to lie: clear of the moon and of the other koi along the whole body, and not too
  // far. The best of twelve is what the next trip goes to.
  const gx = mix(z.x + min(len * 0.5, zw * 0.42), z.y - min(len * 0.5, zw * 0.42), rand(i, 11))
  const gy = mix(z.z + min(len * 0.7, zh * 0.4), z.w - min(len * 0.7, zh * 0.4), rand(i, 12))
  const lean = flip(rand(i, 13)) * (0.15 + rand(i, 14) * 0.55)
  const isUp = gy < z.z + len * 1.35 || (gy < z.w - len * 1.35 && rand(i, 15) < 0.5)
  const gl = min(zw, zh) > len * 1.9 ? rand(i, 16) * TAU : zw > zh * 1.2 ? (rand(i, 16) < 0.5 ? 0 : PI) + lean * 0.6 : (isUp ? -1 : 1) * (PI / 2) + lean
  let clear = 40
  for (let n = 0; n < 4; n++) {
    const along = len * (n < 1 ? 0 : n < 2 ? 0.4 : n < 3 ? 0.8 : 1.3)
    const bx = gx - cos(gl) * along
    const by = gy - sin(gl) * along
    clear = min(clear, far(bx - moonAt.x, by - moonAt.y) - (ring.x > 0 ? ring.w + 10 : moonAt.z + 6))
    clear = min(clear, min(min(bx - z.x + 8, z.y + 8 - bx), by - z.z + 10) * 2)
    for (let j = 0; j < KOI; j++) {
      if (!same(j, i) && !same(koi.at(vec2(2, j)).x, GONE)) {
        for (let q = 0; q < 4; q++) {
          const o = koi.at(vec2(11 + q * 4, j))
          clear = min(clear, far(bx - o.x, by - o.y) - 6)
        }
      }
    }
  }
  const score = clear - max(0, far(gx - x0, gy - y0) - 95) * 0.3
  const s24 = koi.at(vec2(24, i))
  const isRound12 = mod(frame, 12) < 0.5
  const tries = score > s24.w ? vec4(gx, gy, gl, score) : s24
  const best = isRound12 ? tries : s8

  // And one pad: to lie under with head and tail showing on either side, or to graze at.
  const pn = min(floor(rand(i, 17) * PADS), PADS - 1)
  const pq = pads.at(vec2(pn, 0))
  const look = pads.at(vec2(pn, 3))
  const isIn = look.z > 0.5 && pq.x > z.x - 4 && pq.x < z.y + 4 && pq.y > z.z + 8 && pq.y < z.w - 8
  const wall = pq.x < z.x + len * 0.6 || pq.x > z.y - len * 0.6
  const under = wall ? flip(rand(i, 18)) * (PI / 2) + (rand(i, 19) - 0.5) * 0.7 : rand(i, 19) * TAU
  const fits = (x: number, y: number): boolean => x > z.x - 3 && x < z.y + 3 && y > z.z + 5 && y < z.w - 5
  let shade = s9
  if (isIn && pq.w > 0.5 && pq.z > 8.5 && fits(pq.x + cos(under) * len * 0.62, pq.y + sin(under) * len * 0.62) && fits(pq.x - cos(under) * len * 0.5, pq.y - sin(under) * len * 0.5)) {
    let taken = 0
    for (let j = 0; j < KOI; j++) if (!same(j, i) && same(koi.at(vec2(4, j)).y, pn)) taken = 1
    if (taken < 0.5) shade = vec4(pn, under, s9.z, s9.w)
  }
  if (isIn && pq.z > 8 && pq.x > z.x && pq.x < z.y) shade = vec4(shade.x, shade.y, pn, (pq.x < (z.x + z.y) / 2 ? 0 : PI) + (rand(i, 18) - 0.5) * 2)

  // ---- what it is asked to do ----
  const order = hub.at(vec2(4, 1))
  const calls = hub.at(vec2(5, 1))
  const fright = hub.at(vec2(13, 1))
  const mine = same(order.y, i) ? order.x : 0
  let sets = 0 // 1 for a trip to the best place it knows
  const hides = (n: number): boolean => pads.at(vec2(n, 3)).z > 0.5
  if (mode < LEAVE - 0.5) {
    const joint = koi.at(vec2(14, i))
    let crumb = -1
    for (let n = 4; n < 8; n++) if (same(hub.at(vec2(n, 2)).x, i) && hub.at(vec2(n, 2)).y < 0.5) crumb = n - 4
    if (asks && same(guest.at(vec2(8, 0)).x, i)) {
      mode = LEAP
      from = t
      pad = -1
      ringAt = vec4(x0, y0, t, 1)
    } else if (asks && same(caller.x, HERON) && isCalm(mode) && shade.x > -0.5 && hides(shade.x)) {
      // Everyone hides when the heron's shadow passes.
      const q = pads.at(vec2(shade.x, 0))
      sets = 2
      aim = 1
      pad = shade.x
      lie = shade.y
      goalX = q.x + cos(lie) * len * 0.62
      goalY = q.y + sin(lie) * len * 0.62
      v0 = 7
    } else if (fright.w > 0.5 && mode < CALL - 0.5 && !same(mode, DART) && far(joint.x - fright.x, joint.y - fright.y) < 80) {
      // It bolts from a sudden hand and tucks itself away, then comes back to see what it was.
      mode = DART
      from = t
      pad = -1
      const away = atan(y0 - fright.y, x0 - fright.x)
      const cy = clamp(y0, z.z + 40, max(z.w - 40, z.z + 40))
      bearing = atan(sin(away) * 1.2 + (cy - y0) / 60, cos(away) + ((z.x + z.y) / 2 - x0) / 40)
      v0 = max(v0, 15)
      beatOn = 1
    } else if (same(calls.x, i)) {
      if (!same(mode, CALL)) {
        mode = CALL
        aim = 0
        push = 1
        pulse = t + 1
        pad = -1
        goalX = l - g1.y < 12 ? 1 : g1.z - r < 12 ? -1 : x0 < mid ? -1 : 1
      }
    } else if (same(mode, CALL)) sets = 1
    else if (crumb > -0.5 && (isCalm(mode) || same(mode, EAT))) {
      if (!same(mode, EAT)) {
        push = 1
        pulse = t + 1
        pad = -1
      }
      mode = EAT
      goalX = hub.at(vec2(crumb, 2)).x
      goalY = hub.at(vec2(crumb, 2)).y
    } else if (same(mode, EAT)) sets = 1
    else if (same(i, pair.x) || same(i, pair.y)) {
      mode = ROUND
      pad = -1
      side = ring.y > mid ? 1 : 0
      bend = -((len * TAIL_END) / 12) / max(ring.w, 1)
    } else if (same(hub.at(vec2(14, 1)).z, i)) {
      mode = VISIT
      from = t
      push = 1
      pulse = t + 1
      pad = -1
      nibble = 0
    } else if (same(order.z, i)) {
      mode = FOLLOW
      from = t
      goalX = order.y
      pad = -1
    } else if (mine > 0.5 && same(mode, REST)) {
      sets = 1
      if (same(mine, 2) && shade.x > -0.5 && hides(shade.x)) {
        const q = pads.at(vec2(shade.x, 0))
        sets = 2
        aim = 1
        pad = shade.x
        lie = shade.y
        goalX = q.x + cos(lie) * len * 0.62
        goalY = q.y + sin(lie) * len * 0.62
        shade = vec4(-1, 0, shade.z, shade.w)
      } else if (same(mine, 3) && shade.z > -0.5 && hides(shade.z)) {
        const q = pads.at(vec2(shade.z, 0))
        sets = 2
        aim = 2
        pad = shade.z
        lie = shade.w + PI
        goalX = clamp(q.x + cos(shade.w) * (q.z + 1.5), z.x, z.y)
        goalY = clamp(q.y + sin(shade.w) * (q.z + 1.5), z.z + 5, z.w - 5)
        shade = vec4(shade.x, shade.y, -1, 0)
      } else if (same(mine, 4)) {
        sets = 0
        sips = 2 + floor(rand(i, 20) * 3)
        nibble = t + 1.5
      } else if (same(mine, 7) && zones > 1.5) {
        side = 1 - side
        sets = 3
      }
    }
    if (same(mode, ROUND) && ring.x <= 0) {
      mode = REST
      lie = s0.z
      bearing = s0.z
    }
    // The panels moved and left it outside its water, or it was on its way to somewhere that is no longer there. While they
    // move it goes at once. At other times it may drift a little way over the edge.
    const hasShifted = hub.at(vec2(14, 1)).y > 0.5
    const slack = hasShifted ? 2 : 14
    const leavesFor = same(mode, TRIP) && hasShifted
    const isAway = (x: number, y: number, by: number): boolean => x < z.x - by || x > z.y + by || y < z.z - by || y > z.w + by
    if (sets < 0.5 && zones > 0.5 && (same(mode, REST) || same(mode, GRAZE) || leavesFor) && isAway(leavesFor ? goalX : x0, leavesFor ? goalY : y0, slack)) sets = 1
    if (!same(mode, CALL) && !same(mode, LEAP) && (!isWanted || (kin < 0.5 && abs(len - plan.x) > plan.x * 0.3))) {
      sets = 0
      mode = LEAVE
      push = 1
      pulse = t + 1
      goalX = mix(l, r, 0.3 + 0.4 * rand(i, 21))
      goalY = H * (0.25 + 0.5 * rand(i, 22))
    }
  }

  // ---- how that moves it ----
  const heart = koi.at(vec2(15, i))
  const hx = heart.x + backX
  const hy = heart.y + backY
  let deep = 0
  for (let n = 0; n < 2; n++) {
    const fl = n < 1 ? l - PAST * g2.x : -NEVER
    const fr = n < 1 ? r + PAST * g2.y : l - PAST * g2.x + 1
    const thin = n < 1 ? g2.x : 1
    const g = smoothstep(fl - 9 * thin, fl + 5 * thin, hx) * (1 - smoothstep(fr - 5 * g2.y, fr + 9 * g2.y, hx)) * (n < 1 ? 1 : 1 - smoothstep(barNow() - 5, barNow() + 5, hy))
    deep = max(deep, g)
  }
  const hurry = s1.w > 0.85 && rise < 0.2 ? 1 + 1.6 * smoothstep(12, 50, min(hx - l, r - hx)) : 1
  const cruise = 4.6 * pace * (same(moveNow(), 1) ? 0.72 : same(moveNow(), 2) ? 1.35 : 1)
  let thrust = 0
  let sink = zones < 0.5 ? mix(0.95, 0.3, rise) : same(caller.x, RAIN) ? 0.3 : 0
  let most = 0.1 * pace
  let slow = 0.28
  let drift = 0.35 * pace
  let speed = -1 // how fast it means to swim, where it is going anywhere
  let toX = goalX
  let toY = goalY
  let ends = 0
  let isRough = 0
  let lift = 0
  if (same(mode, LEAP)) {
    const T = (t - from) / 1.25
    lift = max(0, 4 * T * (1 - T))
    drift = 9
    slow = 3
    most = 0.05
    sink = 0
    if (T >= 1) {
      const n = koi.at(vec2(14, i))
      ringAt = vec4(n.x, n.y, t, 0)
      sets = 1
    }
  }
  if (same(mode, CALL)) {
    const room = goalX < 0 ? l - g1.y : g1.z - r
    const off = room < 34 ? 4 : 24
    toX = goalX < 0 ? l - off : r + off
    toY = g1.x + 5
    const d = far(toX - x0, toY - y0)
    sink = 0
    if (aim < 0.5) {
      speed = 9 * smoothstep(-6, 30, d) + 1
      most = 0.5
      if (d < 5) {
        aim = 1
        ringAt = vec4(x0, y0, t, 0)
      }
    } else {
      bearing = atan(g1.x + 12 - y0, mid - x0)
      most = 0.24
      slow = 1.4
      drift = 0
    }
  } else if (same(mode, EAT)) {
    const d = far(goalX - x0, goalY - y0)
    sink = 0
    speed = 5.4 * max(pace, 0.1) * smoothstep(-10, 24, d) + pace
    most = 0.3
    if (d < 2.6) {
      ringAt = vec4(goalX, goalY, t, 1)
      sets = 1
    }
  } else if (same(mode, LEAVE)) {
    // It fades where the words' calm water covers it, not out in the open.
    speed = cruise * 1.5
    sink = deep > 0.5 || zones < 0.5 ? 1 : 0
  } else if (same(mode, TRIP)) {
    const d = far(goalX - x0, goalY - y0)
    speed = cruise * (same(aim, 2) ? smoothstep(-8, 16, d) : 1)
    if (d < (same(aim, 2) ? 4 : same(aim, 1) ? 5 : same(aim, 3) ? 14 : 8) || t - from > 80 / max(pace, 0.25)) ends = 1
  } else if (same(mode, FOLLOW)) {
    const m = koi.at(vec2(2, goalX)).x
    const tail = koi.at(vec2(23, goalX))
    toX = tail.x
    toY = tail.y
    speed = cruise * clamp(far(toX - x0, toY - y0) / 14, 0.3, 1.25)
    if ((!same(m, TRIP) && t - from > 0.2) || t - from > 90) ends = 1
  } else if (same(mode, VISIT)) {
    const hand = hub.at(vec2(9, 1))
    toX = hand.x
    toY = hand.y
    const d = far(toX - x0, toY - y0)
    speed = 5.2 * max(pace, 0.2) * smoothstep(4, 26, d)
    most = 0.36
    if (d < 7 && t > nibble) {
      nibble = t + 1.6 + rand(i, 23) * 1.6
      ringAt = vec4(x0 + cos(s0.z) * 2, y0 + sin(s0.z) * 2, t, 2)
    }
    if (hub.at(vec2(10, 1)).w < -0.5 || t - from > 18 || hand.z > 300) sets = 1
  } else if (same(mode, DART)) {
    const age = t - from
    sink = age < 6 ? 0.6 : 0
    most = 1.5
    slow = 0.9
    drift = 1.2
    isRough = 1
    if (age < 0.7) thrust = 17
    if (age > 7) sets = 1
  } else if (same(mode, ROUND)) {
    const a = atan(y0 - ring.z, x0 - ring.y)
    const off = (far(x0 - ring.y, y0 - ring.z) - ring.w) / max(ring.w, 1)
    let nth = 0
    let all = 0
    let lead = a
    for (let j = 0; j < KOI; j++) {
      if (same(koi.at(vec2(2, j)).x, ROUND)) {
        if (all < 0.5) lead = atan(koi.at(vec2(0, j)).y - ring.z, koi.at(vec2(0, j)).x - ring.y)
        if (j < i) nth += 1
        all += 1
      }
    }
    const lag = nth > 0.5 ? turnTo(lead + (nth * TAU) / max(all, 1) - a) : 0
    bearing = a + PI / 2 + clamp(off * 2.4, -0.8, 1.35)
    if (off > 0.5) {
      speed = cruise
      toX = x0 + cos(bearing) * 9
      toY = y0 + sin(bearing) * 9
      most = 0.3
    } else {
      drift = ring.w * 0.024 * pace * clamp(1 + lag * 1.2, 0.3, 2.2)
      most = 0.2 * pace
    }
  } else if (same(mode, GRAZE)) {
    bearing = lie
    most = 0.16 * pace
    drift = 0
    if (t > nibble) {
      nibble = t + 2.6 + rand(i, 24) * 3
      ringAt = vec4(x0, y0, t, 2)
    }
    if (t - from > stay) sets = 1
  } else if (same(mode, REST) && sips > 0.5 && t > nibble) {
    sips -= 1
    nibble = t + 1.8 + rand(i, 25) * 1.6
    ringAt = vec4(x0 + cos(s0.z), y0 + sin(s0.z), t, 2)
  }
  if (ends > 0.5) {
    if (same(mode, TRIP) && same(aim, 2)) {
      mode = GRAZE
      from = t
      stay = 12 + rand(i, 26) * 16
      nibble = t + 1
    } else if (same(mode, TRIP) && same(aim, 3)) sets = 1
    else {
      if (same(mode, FOLLOW)) lie = s0.z
      mode = REST
      bearing = lie
    }
    if (!same(aim, 3)) aim = 0
  }
  if (sets > 0.5) {
    mode = TRIP
    from = t
    push = 1
    pulse = t + 1
    speed = -1
    if (!same(sets, 2)) {
      // The place it weighed may belong to water that is gone, so it is held to the water there is.
      goalX = clamp(best.x, z.x + 2, z.y - 2)
      goalY = clamp(best.y, z.z + 6, z.w - 4)
      if (same(sets, 3)) goalX = (zoneAt(side).x + zoneAt(side).y) / 2
      lie = best.z
      pad = -1
      aim = same(mine, 5) ? 3 : 0
    }
    bend = flip(rand(i, 27)) * (0.045 + rand(i, 28) * 0.06)
    toX = goalX
    toY = goalY
    speed = cruise
  }
  if (speed >= 0) {
    // Pulse and glide: a beat or two of the tail, then a straight-bodied coast while the speed runs down.
    if (t > pulse) {
      push = 1 - push
      pulse = t + (push > 0.5 ? 0.9 + rand(i, 30) * 1.1 : (1.6 + rand(i, 30) * 2) * (same(moveNow(), 2) ? 0.4 : 1)) / max(pace, 0.3)
    }
    bearing = atan(toY - y0, toX - x0)
    thrust = push > 0.5 ? speed * 1.35 * hurry : 0
    if (!same(mode, CALL) && !same(mode, EAT) && !same(mode, VISIT) && !same(mode, ROUND)) most = 0.27 * max(pace, 0.2)
  }
  const isStill = same(mode, REST) || same(mode, ROUND) || same(mode, GRAZE)
  if (zones > 0.5 && !same(mode, CALL) && !same(mode, LEAP)) sink = max(sink, deep * (1 - 0.6 * rise))
  let ax = cos(bearing)
  let ay = sin(bearing)
  // Koi never cut through each other: they steer apart, and where they must cross one passes below.
  for (let j = 0; j < KOI; j++) {
    const m = koi.at(vec2(2, j)).x
    if (!same(j, i) && !same(m, GONE) && !(same(mode, ROUND) && same(m, ROUND)) && !(same(mode, FOLLOW) && same(goalX, j))) {
      const o = koi.at(vec2(15, j))
      const dx = hx - o.x
      const dy = hy - o.y
      const d = max(far(dx, dy), 0.01)
      const reach = (len + koi.at(vec2(5, j)).x) * 0.6
      if (d < reach) {
        const shove = (1 - d / reach) * (isStill ? 0.4 : 1.3)
        ax += (dx / d) * shove
        ay += (dy / d) * shove
        if (d < reach * 0.8 && !isStill && !same(mode, CALL) && (same(m, REST) || same(m, CALL) || same(m, ROUND) || same(m, GRAZE) || i > j)) sink = max(sink, 0.6)
      }
    }
  }
  // At rest it still drifts a little, so it turns back before it leaves its own stretch of water.
  if (same(mode, REST) && zones > 0.5) {
    ax += (smoothstep(z.x + 5, z.x - 7, x0) - smoothstep(z.y - 5, z.y + 7, x0)) * 1.8
    ay += (smoothstep(z.z + 8, z.z - 4, y0) - smoothstep(z.w - 4, z.w + 6, y0)) * 1.8
  }
  const rim = len * 0.45
  ax += (smoothstep(rim, 0, x0) - smoothstep(W - rim, W, x0)) * 2.2
  ay += (smoothstep(rim, 0, y0) - smoothstep(H - rim, H, y0)) * 2.2
  const ux = cos(s0.z)
  const uy = sin(s0.z)
  const err = atan(ux * ay - uy * ax, ux * ax + uy * ay)
  const w = s1.x + (clamp(err * (isRough > 0.5 ? 3 : 0.8), -most, most) - s1.x) * (1 - exp(-tick * (isRough > 0.5 ? 7 : 1.4)))
  const th = s0.z + w * tick
  const v = thrust > 0
    ? v0 + (thrust * max(0.25, cos(err)) - v0) * (1 - exp(-tick * (isRough > 0.5 ? 6 : 0.8)))
    : v0 + (drift - v0) * (1 - exp(-tick * slow))
  const nudge = same(mode, GRAZE) ? cos(t * 2.1 + i) * 0.5 * pace : 0
  const x = x0 + cos(th) * (v + nudge) * tick
  const y = y0 + sin(th) * (v + nudge) * tick

  // Out of sight under the words, a koi with no place left is simply gone.
  if (same(mode, LEAVE) && s1.w > 0.93) {
    let inside = 1
    for (let j = 0; j < 4; j++) {
      const q = koi.at(vec2(11 + j * 4, i))
      if (q.x < l - 8 || q.x > r + 8) inside = 0
    }
    if (inside > 0.5) mode = GONE
  }

  if (c < 0.5) return vec4(x, y, th, v)
  if (c < 1.5) {
    const beat = mod(s1.y + beatOn + tick * TAU * (isRough > 0.5 && t - from < 1.2 ? 2.2 : thrust > 0 ? 0.75 : 0.16) * max(pace, 0.12), TAU * 64)
    const swing = s1.z + ((thrust > 0 ? 0.85 : 0.12) - s1.z) * (1 - exp(-tick * (thrust > 0 ? 2.2 : 1.1)))
    return vec4(w, beat, swing, s1.w + (sink - s1.w) * (1 - exp(-tick * (isRough > 0.5 ? 1.6 : sink < s1.w ? 1.2 : 0.55))))
  }
  if (c < 2.5) return vec4(mode, from, goalX, goalY)
  if (c < 3.5) return vec4(bearing, pulse, push, lie)
  if (c < 4.5) return vec4(bend, pad, side, aim)
  if (c < 5.5) {
    // Nine depths, one step at a time, with a little give so a koi at a border does not flicker between two.
    const want = s1.w * 8
    const level = want > s5.y + 0.7 && s5.y < 7.5 ? s5.y + 1 : want < s5.y - 0.7 && s5.y > 0.5 ? s5.y - 1 : s5.y
    return vec4(len, level, mod(s5.z + tick * 1.25 * max(pace, 0.15), TAU), s5.w)
  }

  // A koi is drawn the way a sprite is: one pose, held still, and redrawn only once some part of it has moved about two
  // art pixels. Without this its edges boil. This reads the pose of a frame ago.
  const beatNow = round((s1.y * 8) / TAU)
  const finsNow = round(sin(s5.z) * (s3.z > 0.5 && !isStill ? 0.3 : 1) * 1.5) / 1.5
  let bent = 0
  for (let n = 1; n < 5; n++) {
    const j = koi.at(vec2(11 + n * 3, i))
    bent = max(bent, far(j.x + backX - x0 - j.z, j.y + backY - y0 - j.w))
  }
  const isNew = bent >= len * 0.045 || (beatNow != s6.z && s1.z > 0.2) || abs(finsNow - s6.w) > 0.5
  if (c < 6.5) {
    // It moves by whole pixels too, both ways at once, so a slanting swim does not turn into a staircase.
    const moved = far(x0 - s6.x, y0 - s6.y)
    const steps = moved >= 1 || (isNew && moved >= 0.8)
    return vec4(steps ? round(x0) : s6.x, steps ? round(y0) : s6.y, isNew ? beatNow : s6.z, isNew ? finsNow : s6.w)
  }
  if (c < 7.5) return vec4(isNew ? round(clamp(s1.x * 3.2, -1, 1) * 2) / 2 : s7.x, isNew ? s1.z : s7.y, lift, nibble)
  if (c < 8.5) return best
  if (c < 9.5) return shade
  if (c < 10.5) return ringAt
  if (c < 23.5) {
    // The body follows the head and only bends so far. At rest it eases into a lazy curve of its own.
    const bone = (len * TAIL_END) / 12
    const ease = isStill ? 1 - exp(-tick * 0.3 * max(pace, 0.1)) : 0
    let px = x
    let py = y
    let pa = th + PI
    for (let j = 1; j < 13; j++) {
      if (j < c - 10.5) {
        const q = koi.at(vec2(11 + j, i))
        const lim = j < 3 ? 0.08 : 0.22
        const da = clamp(turnTo(atan(q.y + backY - py, q.x + backX - px) - pa), -lim, lim)
        pa += da + (clamp(bend, -lim, lim) - da) * ease
        px += cos(pa) * bone
        py += sin(pa) * bone
      }
    }
    const old = koi.at(vec2(c, i))
    return vec4(px, py, isNew ? old.x + backX - x0 : old.z, isNew ? old.y + backY - y0 : old.w)
  }
  if (c < 24.5) return isRound12 ? vec4(0, 0, 0, -NEVER) : tries
  return vec4(stay, sips, isNew ? 1 : 0, 0)
})

// ---- the surface ----
// One sheet of water that everything touches: presses, a crumb taken, sips and nibbles, a pad that dips, a frog or a koi
// that lands, the duck's wake, and above all the hand. Waves run outward from each, cross, and die away.

// What touched it this frame. Row 0: x, y, how hard, how wide. Row 1: how far out from there, for the rim of a pad; whether
// anything did at all. A touch is 0 a press or something landing, 1 a crumb, 2 a sip, 3 nothing, -1 the duck's wake, or a
// pad's radius and 4. 0 to 7 the koi, 8 to 11 the presses, 12 the visitor, 13 the drip that follows a splash.
const drops = buffer({ size: [14, 2], float: 32, filter: 'nearest' }, p => {
  const c = p.cell.x
  const touch = (n: number): vec4 => {
    const splash = guest.at(vec2(5, 0))
    const g = n < 7.5 ? koi.at(vec2(10, n)) : n < 11.5 ? hub.at(vec2(n - 8, 2)) : n < 12.5 ? guest.at(vec2(4, 0)) : vec4(splash.x + 2, splash.y + 1, splash.z, 1)
    const isNow = n < 12.5 ? g.z == time : time - g.z >= 0.4 && time - dt - g.z < 0.4
    return vec4(g.x, g.y, isNow ? 1 : 0, g.w)
  }
  if (p.cell.y > 0.5) {
    let any = hub.at(vec2(9, 2)).x > 0 || hub.at(vec2(12, 2)).z > 0 ? 1 : 0
    for (let n = 0; n < 14; n++) if (touch(n).z > 0.5) any = 1
    const w = touch(c).w
    return vec4(w > 3.5 ? w - 3 : 0, any, 0, 0)
  }
  const g = touch(c)
  // The rim is eighteen small touches in a ring, run together. A press answers to the churn as the hand does, so the first is
  // whole and the tenth in two seconds is a dimple: every crest is a flash, and the app stops a picture that flashes.
  const calm = c > 7.5 && c < 11.5 ? 1 / (1 + hub.at(vec2(9, 2)).w * 0.7) : 1
  const how = g.w > 3.5 ? 1.14 / (g.w - 3) : g.w < -0.5 ? 0.1 : g.w < 0.5 ? 1.2 : g.w < 1.5 ? 0.65 : g.w < 2.5 ? 0.34 : 0
  const wide = g.w > 3.5 ? 1.4 : g.w < -0.5 ? 2.4 : g.w < 0.5 ? 2.5 : g.w < 1.5 ? 1.9 : 1.3
  return vec4(g.x, g.y, how * g.z * calm, wide)
})
const stir = buffer({ scale: 1 / CELL, float: 16, filter: 'nearest' }, (p): vec4 => {
  if (drops.at(vec2(0, 1)).y < 0.5) return vec4(0, 0, 0, 0)
  const x = p.cell.x + 0.5
  const y = rowOf(p.cell.y) + 0.5
  let down = 0
  for (let n = 0; n < 14; n++) {
    const g = drops.at(vec2(n, 0))
    const away = (far(x - g.x, y - g.y) - drops.at(vec2(n, 1)).x) / g.w
    down += g.z * exp(-away * away)
  }
  // The stroke is many small touches in a row, summed along its length.
  const s = hub.at(vec2(8, 2))
  const run = max(far(s.z - s.x, s.w - s.y), 0.01)
  const ux = (s.z - s.x) / run
  const uy = (s.w - s.y) / run
  const on = (x - s.x) * ux + (y - s.y) * uy
  const off = ((x - s.x) * uy - (y - s.y) * ux) / 1.7
  down += (hub.at(vec2(9, 2)).x / run) * 1.506 * exp(-off * off) * (tanh((run - on) * 0.7) + tanh(on * 0.7))
  // The low wave lifts the water a little, all along a bow whose ends trail and thin out.
  const w = hub.at(vec2(12, 2))
  if (w.z > 0) {
    const bow = hub.at(vec2(10, 2))
    const no = hub.at(vec2(11, 2)).x
    const e = abs(y - bow.y) / max(bow.z, 1)
    const away = ((no < 0.5 ? w.x - x : x - w.x) - w.y - bow.w * e * e * 4) / 3.4
    if (e < 0.5) down -= w.z * pow(max(cos(e * PI), 0), 1.4) * exp(-away * away)
  }
  return vec4(down, 0, 0, 0)
})
const swell: Buffer = buffer({ scale: 1 / CELL, float: 16, filter: 'nearest', repeat: 2 }, (p): vec4 => {
  const x = p.cell.x
  const y = p.cell.y
  if (x < 0.5 || y < 0.5 || x > swell.size.x - 1.5 || y > swell.size.y - 1.5) return vec4(0, 0, 0, 0)
  // Under the words the water never moves. A wave that reaches the edge finds nothing beyond it, so it goes back.
  const side = calm.at(p.cell)
  if (mod(side.x, 4) > 1.5) return vec4(0, 0, 0, 0)
  const here = swell.at(p.cell)
  const tick = min(dt, 0.1) / 2
  const pace = min(14.5, 0.62 / max(tick, 0.0001))
  const pull =
    (side.x > 3.5 ? here.x : swell.at(vec2(x - 1, y)).x) + (side.y > 0.5 ? here.x : swell.at(vec2(x + 1, y)).x) +
    (side.z > 0.5 ? here.x : swell.at(vec2(x, y - 1)).x) + (side.w > 0.5 ? here.x : swell.at(vec2(x, y + 1)).x) - 4 * here.x
  const rush = (here.y + pull * pace * pace * tick) * exp(-tick * 1.05)
  const high = (here.x + rush * tick) * 0.9965 - (turn > 0.5 ? stir.at(p.cell).x : 0)
  // Once it is all but flat it is flat.
  return abs(high) < 0.0004 && abs(rush) < 0.002 ? vec4(0, 0, 0, 0) : vec4(high, rush, 0, 0)
})
// How high it stands at a place counted from the top.
const heightAt = (x: number, y: number): number => swell.at(vec2(x, tall() - 1 - y)).x

// ---- the pads ----
// Row 0: home x, y, radius, layer   1 drift x, y and its speed   2 place on the grid, last dipped, last shut
// 3 its own number, where its slit points, how much of it is there, its flower (-1 none, 0 the open kind, 1 the cup)
const pads: Buffer = buffer({ size: [PADS, 4], float: 32, filter: 'nearest' }, (p): vec4 => {
  const i = p.cell.x
  const row = p.cell.y
  const t = time
  const tick = min(dt, 0.1)
  const s = dayNumber()
  const g0 = hub.at(vec2(0, 0))
  const g1 = hub.at(vec2(1, 0))
  const g2 = hub.at(vec2(2, 0))
  const anew = first || hub.at(vec2(1, 1)).z > 0.5
  const H = g0.y
  const l = g0.z
  const r = g0.w
  const openL = g1.y
  const R = g1.z
  const wl = l - openL
  const wr = R - r
  const hasL = zoneAt(0).y > zoneAt(0).x
  const hasR = zoneAt(1).y > zoneAt(1).x
  const gl = clamp(wl / 76, 0.5, 1)
  const gr = clamp(wr / 76, 0.5, 1)

  // Pads gather in clusters at the outer edges and corners, so they follow the panels. Every day has its own arrangement.
  // which cluster, where its first pad lies, which way it opens, how big, its number, and whether there is room for it
  let which = 3
  let x = 0
  let y = 0
  let sx = 1
  let k = 1
  let key = 0
  let on = false
  let n = i
  // With few, the open water keeps its corners and half of what grows there. With many, the clusters of a wide shore come to a
  // narrower one too.
  const lots = padsNow()
  const broad = same(lots, 2) ? 38 : 130
  const fitted = (room: number): number => clamp(room / 100, 0.62, 1) // how big those are there
  if (i < 6.5) {
    which = hasL ? 0 : 3
    x = hasL ? openL + 13 * gl : openL + 1
    y = hasL ? H - 26 * gl : H - 34
    sx = hasL ? 1 : -1
    k = hasL ? gl : 0.8
    key = hasL ? 1 : 7
    on = hasL || wl > 5
  } else if (i < 9.5) {
    n = i - 7
    x = hasL ? openL + 7 : openL - 1
    y = hasL ? 36 : H * 0.42
    sx = hasL ? 1 : -1
    k = hasL ? gl : 0.7
    key = hasL ? 2 : 8
    on = hasL || wl > 5
  } else if (i < 14.5) {
    n = i - 10
    which = 2 + min(floor(hash(s, 3, 64) * 3), 2)
    x = openL + 4 + hash(s, 3, 65) * 6
    y = H * (0.36 + hash(s, 3, 66) * 0.1)
    k = 0.8
    key = 3
    on = hasL && wl > 60
  } else if (i < 19.5) {
    n = i - 15
    which = hash(s, 4, 64) < 0.5 ? 4 : 2
    x = openL + wl * 0.5
    y = H * 0.8
    k = fitted(wl)
    key = 4
    on = hasL && wl > broad
  } else if (i < 22.5) {
    n = i - 20
    x = openL + wl * 0.42
    y = H * 0.2
    sx = -1
    k = 1.1 * fitted(wl)
    key = 5
    on = hasL && wl > broad
  } else if (i < 26.5) {
    n = i - 23
    which = 2
    x = openL + wl * 0.68
    y = H * 0.5
    k = 0.9 * fitted(wl)
    key = 6
    on = hasL && wl > broad
  } else if (i < 33.5) {
    n = i - 27
    which = hasR ? 1 : 3
    x = hasR ? R - 14 * gr : R
    y = hasR ? 30 * gr : H - 24
    sx = hasR ? -1 : 1
    k = hasR ? gr : 0.8
    key = hasR ? 9 : 14
    on = hasR || wr > 5
  } else if (i < 40.5) {
    n = i - 34
    which = hasR ? 2 : 3
    x = hasR ? R - 11 * gr : R + 1
    y = hasR ? H - 15 * gr : H * 0.62
    sx = hasR ? -1 : 1
    k = hasR ? gr : 0.75
    key = hasR ? 10 : 15
    on = hasR || wr > 5
  } else if (i < 45.5) {
    n = i - 41
    which = 3 + min(floor(hash(s, 11, 64) * 2), 1)
    x = R - 4 - hash(s, 11, 65) * 8
    y = H * (0.6 + hash(s, 11, 66) * 0.1)
    sx = -1
    k = 0.8
    key = 11
    on = hasR && wr > 60
  } else if (i < 50.5) {
    n = i - 46
    which = hash(s, 12, 64) < 0.5 ? 4 : 2
    x = R - wr * 0.55
    y = H * 0.72
    sx = -1
    k = fitted(wr)
    key = 12
    on = hasR && wr > broad
  } else if (i < 53.5) {
    n = i - 51
    x = R - wr * 0.62
    y = H * 0.16
    k = 1.1 * fitted(wr)
    key = 13
    on = hasR && wr > broad
  } else n = i - 54
  // Two small ones hang into the water above the chat.
  const isHung = i > 53.5
  const chatL = l - PAST * g2.x
  const chatR = r + PAST * g2.y
  const end = titleEnd(chatL, chatR, openL, unitNow())
  const bar = barNow()
  const count = which < 1.5 ? 7 : which < 2.5 ? 4 : which < 3.5 ? 3 : 5
  const from = which < 0.5 ? 44 : which < 1.5 ? 51 : which < 2.5 ? 58 : which < 3.5 ? 62 : 65
  const raw = DATA.at(from + n)
  const more = n > 0.5 ? 1 : 0
  const from0 = max(end, chatL)
  const hx = isHung ? mix(from0, chatR, (n < 0.5 ? 0.3 : 0.74) + (hash(s, n, 66) - 0.5) * 0.1) : x + (sx * (bits(raw, 0, 127) - 32) + (hash(s, key * 31 + n, 61) - 0.5) * 5 * more) * k
  const hy = isHung ? -1 + hash(s, n, 67) * 4 : y - ((bits(raw, 7, 255) - 80) + (hash(s, key * 31 + n, 62) - 0.5) * 5 * more) * k
  const rad = isHung ? 5 + hash(s, n, 68) * 3 : max(4.5, bits(raw, 15, 31) * (0.92 + hash(s, key * 31 + n, 63) * 0.16) * k)
  const layer = isHung ? (same(n, 1) ? 2 : 1) : bits(raw, 20, 3)
  const own = isHung ? hash(n, s, 69) : hash(key * 7 + n, s, 5)
  const slit = isHung ? 1.6 + hash(n, s, 70) : hash(key * 13 + n, s, 6) * TAU
  // Never one that would lie wholly under the words or the title.
  const m = rad * 0.2
  const isUnder = (hx > chatL + m && hx < chatR - m && (end <= 0 || hy > bar + m)) || (hy < bar - m && hx < (end > 0 ? end - m : l))
  const isThere = isHung ? end > 0 && chatR - from0 > 40 : on && n < count - 0.5 && !isUnder && !(same(lots, 1) && (n > count * 0.45 || key < 0.5 || (key > 2.5 && key < 6.5) || (key > 10.5 && key < 13.5)))
  if (row < 0.5) return vec4(hx, hy, rad, layer)
  // It opens and closes in a third of a second.
  const isSet = anew || hub.at(vec2(7, 0)).w > 0.5
  const grown = clamp((isSet ? (isThere ? 1 : 0) : pads.at(vec2(i, 3)).z) + (isThere ? 3 : -3) * tick, 0, 1)
  if (row > 2.5) return vec4(own, slit, grown, more < 0.5 && !isHung ? (which < 1.5 ? 0 : same(which, 3) ? -1 : 1) : -1)
  if (anew) return row < 1.5 ? vec4(0, 0, 0, 0) : vec4(round(hx), round(hy), -9, -99)

  const was = pads.at(vec2(i, 0))
  const m1 = isSet ? vec4(0, 0, 0, 0) : pads.at(vec2(i, 1))
  const m2 = pads.at(vec2(i, 2))
  const tap = hub.at(vec2(12, 1))
  const isTapped = same(tap.z, 3) && same(tap.w, i)
  const isRocked = same(guest.at(vec2(8, 0)).y, i)
  if (row < 1.5) {
    // Pads float: a nudge carries them a little way and they ease back. A new layout sets them down anew.
    if (isSet) return vec4(0, 0, 0, 0)
    let ox = clamp(m1.x + was.x - hx, -90, 90)
    let oy = clamp(m1.y + was.y - hy, -90, 90)
    let vx = m1.z
    let vy = m1.w
    const atX = was.x + m1.x
    const atY = was.y + m1.y
    const fright = hub.at(vec2(13, 1))
    if (fright.w > 0.5) {
      const d = far(atX - fright.x, atY - fright.y)
      if (d < 46) {
        vx += ((atX - fright.x) / (d + 6)) * 7
        vy += ((atY - fright.y) / (d + 6)) * 7
      }
    }
    // Passing under a pad rocks it, and so does a koi that nibbles at its edge.
    for (let j = 0; j < KOI; j++) {
      const a = koi.at(vec2(0, j))
      const m = koi.at(vec2(2, j)).x
      if (a.w > 2.4 && koi.at(vec2(1, j)).w < 0.8 && m < GONE - 0.5 && far(atX - a.x, atY - a.y) < was.z * 0.8) {
        vx += cos(a.z) * a.w * 0.22 * tick
        vy += sin(a.z) * a.w * 0.22 * tick
      }
      if (same(m, GRAZE) && same(koi.at(vec2(4, j)).y, i) && koi.at(vec2(10, j)).z == t) {
        vx += cos(a.z) * 1.6
        vy += sin(a.z) * 1.6
      }
    }
    if (isTapped || isRocked) vy += 3
    // It rides the waves a little.
    const cx = m2.x
    const cy = m2.y
    if (cx > 2.5 && cy > 2.5 && cx < g0.x - 3.5 && cy < H - 3.5) {
      vx -= (heightAt(cx + 2, cy) - heightAt(cx - 2, cy)) * 42 * tick
      vy -= (heightAt(cx, cy + 2) - heightAt(cx, cy - 2)) * 42 * tick
    }
    vx += (-ox * 1.6 - vx * 1.9) * tick
    vy += (-oy * 1.6 - vy * 1.9) * tick
    ox += vx * tick
    oy += vy * tick
    if (abs(ox) > 40) ox *= exp(-tick * 6)
    if (abs(ox) + abs(oy) + abs(vx) + abs(vy) < 0.3) return vec4(0, 0, 0, 0)
    return vec4(ox, oy, vx, vy)
  }
  const dip = isTapped || isRocked ? t : m2.z
  return vec4(round(hx + m1.x + 1.9 * sin(t * 0.05 + i * 1.7)), round(hy + m1.y + 1.3 * sin(t * 0.043 + i * 2.9)) + (t - dip < 0.28 ? 1 : 0), dip, isTapped ? t : m2.w)
})

// ---- a koi's shape ----

// One joint of the held pose with the swimming wave on it: nothing at the head, most at the tail.
const swayed = (j: number, i: number): vec2 => {
  const n = clamp(j, 0, 12)
  const m = koi.at(vec2(11 + n, i))
  const a = koi.at(vec2(11 + max(n - 1, 0), i))
  const b = koi.at(vec2(11 + min(n + 1, 12), i))
  const l = max(far(b.z - a.z, b.w - a.w), 0.001)
  const s = n / 12
  const off = koi.at(vec2(5, i)).x * koi.at(vec2(7, i)).y * (0.012 + 0.082 * s * s) * sin((koi.at(vec2(6, i)).z / 8) * TAU - s * TAIL_END * 4.2)
  return vec2(m.z - ((b.w - a.w) / l) * off, m.w + ((b.z - a.z) / l) * off)
}
const curve = (a: number, b: number, c: number, d: number, t: number): number =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
const spine = buffer({ size: [35, KOI], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.y
  const point = (k: number): vec2 => {
    const u = (clamp(k, 0, BONES) / BONES) * 12
    const n = min(floor(u), 11)
    const p0 = swayed(n - 1, i)
    const p1 = swayed(n, i)
    const p2 = swayed(n + 1, i)
    const p3 = swayed(n + 2, i)
    return vec2(curve(p0.x, p1.x, p2.x, p3.x, u - n), curve(p0.y, p1.y, p2.y, p3.y, u - n))
  }
  const here = point(p.cell.x)
  const a = point(p.cell.x - 1)
  const b = point(p.cell.x + 1)
  const l = max(far(a.x - b.x, a.y - b.y), 0.001)
  return vec4(here.x + 0.5, here.y + 0.5, (a.x - b.x) / l, (a.y - b.y) / l)
})
// The spine at any share of the body: x, y and the way to the nose.
const along = (s: number, i: number): vec4 => {
  const u = clamp((s / TAIL_END) * BONES, 0, BONES)
  const k = min(floor(u), BONES - 1)
  const a = spine.at(vec2(k, i))
  const b = spine.at(vec2(k + 1, i))
  const tx = mix(a.z, b.z, u - k)
  const ty = mix(a.w, b.w, u - k)
  const l = max(far(tx, ty), 0.001)
  return vec4(mix(a.x, b.x, u - k), mix(a.y, b.y, u - k), tx / l, ty / l)
}

// Everything here is measured from the koi's held place. 0 to 3 the fins: hinge and direction. 4 the eyes. 5 to 7 the
// whiskers, a pixel each side. 8 the box it fills. 9 where its tile's corner is, and which koi is drawn at this turn.
const parts = buffer({ size: [10, KOI], float: 32, filter: 'nearest' }, p => {
  const c = p.cell.x
  const i = p.cell.y
  const len = koi.at(vec2(5, i)).x
  if (c < 3.5) {
    const isFront = c < 1.5
    const side = mod(c, 2) < 0.5 ? 1 : -1
    const s = isFront ? 0.225 : 0.56
    const o = along(s, i)
    const ang = side * ((isFront ? 1.98 : 2.3) + (isFront ? 1 : 0.5) * (koi.at(vec2(6, i)).w * 0.22 - side * koi.at(vec2(7, i)).x * 0.3))
    const w = halfWidth(s) * len * 0.72 * side
    return vec4(o.x - o.w * w, o.y + o.z * w, o.z * cos(ang) - o.w * sin(ang), o.w * cos(ang) + o.z * sin(ang))
  }
  if (c < 4.5) {
    const o = along(0.115, i)
    const w = halfWidth(0.115) * len - 0.9
    return vec4(floor(o.x - o.w * w), floor(o.y + o.z * w), floor(o.x + o.w * w), floor(o.y - o.z * w))
  }
  if (c < 7.5) {
    const o = along(0.02, i)
    const m = halfWidth(0.02) * len + 0.2
    let ax = o.x - o.w * m
    let ay = o.y + o.z * m
    let bx = o.x + o.w * m
    let by = o.y - o.z * m
    for (let n = 0; n < 2; n++) {
      if (n < c - 5.5) {
        const out = 0.75 - n * 0.16
        const vx = o.z * 0.6 - o.w * out
        const vy = o.w * 0.6 + o.z * out
        const u = max(max(abs(vx), abs(vy)), 0.001)
        const wx = o.z * 0.6 + o.w * out
        const wy = o.w * 0.6 - o.z * out
        const v = max(max(abs(wx), abs(wy)), 0.001)
        ax += vx / u
        ay += vy / u
        bx += wx / v
        by += wy / v
      }
    }
    if (len < 30 || c - 5 > round(len * 0.06) - 0.5) return vec4(-99, -99, -99, -99)
    return vec4(floor(ax), floor(ay), floor(bx), floor(by))
  }
  if (c < 8.5) {
    let l = NEVER
    let t = NEVER
    let r = -NEVER
    let b = -NEVER
    for (let k = 0; k < 35; k++) {
      const q = spine.at(vec2(k, i))
      l = min(l, q.x)
      r = max(r, q.x)
      t = min(t, q.y)
      b = max(b, q.y)
    }
    for (let k = 0; k < 4; k++) {
      // The fins' own tips, so the box is no bigger than the fish.
      const front = k < 2
      const side = mod(k, 2) < 0.5 ? 1 : -1
      const o = along(front ? 0.225 : 0.56, i)
      const reach = len * (front ? 0.38 : 0.25)
      l = min(l, o.x - o.w * reach * side)
      r = max(r, o.x - o.w * reach * side)
      t = min(t, o.y + o.z * reach * side)
      b = max(b, o.y + o.z * reach * side)
    }
    return vec4(floor(l - 5), floor(t - 5), floor(r + 5) + 1, floor(b + 5) + 1)
  }
  let turnOf = 0
  for (let j = 0; j < KOI; j++) {
    // How many koi are drawn before koi j: the deepest first, one in the air last.
    const depth = koi.at(vec2(1, j)).w - koi.at(vec2(7, j)).z * 9
    let before = 0
    for (let n = 0; n < KOI; n++) {
      const other = koi.at(vec2(1, n)).w - koi.at(vec2(7, n)).z * 9
      if (other > depth || (other == depth && n < j)) before += 1
    }
    if (same(before, i)) turnOf = j
  }
  const a = spine.at(vec2(0, i))
  const b = spine.at(vec2(17, i))
  const d = spine.at(vec2(34, i))
  const cx = (min(min(a.x, b.x), d.x) + max(max(a.x, b.x), d.x)) / 2
  const cy = (min(min(a.y, b.y), d.y) + max(max(a.y, b.y), d.y)) / 2
  return vec4(floor(cx) - TILE / 2, floor(cy) - TILE / 2, turnOf, 0)
})

// The color a spot on the back has. Each mark is an uneven oval whose edge wanders, so marks run together and no two match.
// Kinds: kohaku, hariwake, tancho, sanke, asagi, chagoi, platinum, and the golden guest.
const marked = (i: number, kind: number, s: number, f: number): number => {
  const start = kind < 0.5 ? 0 : kind < 1.5 ? 8 : kind < 2.5 ? 16 : kind < 3.5 ? 17 : 29
  const count = kind < 1.5 ? 8 : kind < 2.5 ? 1 : kind < 3.5 ? 12 : kind < 4.5 ? 4 : 0
  const base = kind > 6.5 ? 9 : same(kind, 4) ? 12 : same(kind, 5) ? 15 : 0
  const own = 51 + i * 7
  const wander = (vnoise(s * 17, f * 2.1 + 5, own) - 0.5) * 1.15 + (vnoise(s * 34, f * 4 + 9, own + 3) - 0.5) * 0.4
  const give = 1 + wander * (same(kind, 2) ? 0.25 : 1)
  let hit = base
  for (let n = 0; n < 12; n++) {
    const m = DATA.at(start + n)
    const a = (s - bits(m, 0, 1023) / 1000) / (bits(m, 18, 127) / 500 + 0.0001)
    const b = (f - bits(m, 10, 255) / 100 + 1) / (bits(m, 25, 63) / 50 + 0.0001)
    if (n < count && a * a + b * b < give) hit = same(kind, 1) ? 9 : same(kind, 3) && n > 6.5 ? 6 : 3
  }
  if (hit == base && (same(kind, 4) || same(kind, 5)) && s > 0.2 && s < 0.95 && mod(floor(s * 24) + floor((f + 1) * 2.4), 2) < 0.5) hit += 1
  return hit
}

// Color slots: 0 white, 3 red, 6 ink, 9 gold, 12 slate, 15 tea, each with its shade and its light, then 18 fin, 19 fin
// edge, 20 eye, 21 whisker, 22 whisker root.
const fish: Buffer = buffer({ size: [576, 72], filter: 'nearest' }, (p): vec4 => {
  const i = floor(p.cell.x / TILE)
  // A held pose is drawn once and kept until the next, so a resting pond costs next to nothing.
  if (koi.at(vec2(25, i)).z < 0.5) return fish.at(p.cell)
  const tile = parts.at(vec2(9, i))
  const cx = p.cell.x - i * TILE + tile.x
  const cy = p.cell.y + tile.y
  const len = koi.at(vec2(5, i)).x
  const kind = koi.at(vec2(5, i)).w
  const px = cx + 0.5
  const py = cy + 0.5
  if (same(koi.at(vec2(2, i)).x, GONE)) return vec4(0, 0, 0, 1)
  let near = 0
  let nd = NEVER
  for (let n = 0; n < 18; n++) {
    const q = spine.at(vec2(n * 2, i))
    const d2 = (q.x - px) * (q.x - px) + (q.y - py) * (q.y - py)
    if (d2 < nd) {
      nd = d2
      near = n * 2
    }
  }
  if (nd > len * len * 0.25) return vec4(0, 0, 0, 1)
  let best = NEVER
  let bs = 0
  let side = 1
  let tx = 1
  let ty = 0
  for (let n = 0; n < 4; n++) {
    const k = clamp(near - 2 + n, 0, BONES - 1)
    const a = spine.at(vec2(k, i))
    const b = spine.at(vec2(k + 1, i))
    const ex = b.x - a.x
    const ey = b.y - a.y
    const u = clamp(((px - a.x) * ex + (py - a.y) * ey) / max(ex * ex + ey * ey, 0.0001), 0, 1)
    const qx = a.x + ex * u - px
    const qy = a.y + ey * u - py
    const d2 = qx * qx + qy * qy
    if (d2 < best) {
      best = d2
      bs = ((k + u) * TAIL_END) / BONES
      side = ex * (py - a.y) - ey * (px - a.x) > 0 ? -1 : 1
      tx = a.z
      ty = a.w
    }
  }
  const d = sqrt(best)
  let slot = -1
  if (bs <= 1) {
    const hw = halfWidth(bs) * len
    if (d < hw) {
      const f = (side * d) / hw
      slot = marked(i, kind, bs, f)
      // One light, from the upper left: a tapered sliver of it along the near side of the back, and shade on the far flank.
      // Both thin out as the body turns to lie along the light, so the shade never jumps from one side to the other.
      const s = ty * 0.55 - tx * 0.835
      const g = s < 0 ? -f : f
      const clear = smoothstep(0.05, 0.5, abs(s))
      if (hw > 1.6 && g < -0.94 + 0.34 * clear) slot += 1
      else if (hw > 3.2 && bs > 0.24 && bs < 0.8 && abs(g - 0.42) < 0.17 * clear * sin((PI * (bs - 0.24)) / 0.56)) slot += 2
    }
  } else {
    const u = (bs - 1) / (TAIL_END - 1)
    const f = d / (len * (0.034 + 0.172 * pow(u, 0.85)))
    const skew = sin((1 + i * 1.9) * 2.3) > 0 ? 1 : -1
    const end = min(0.98, (0.6 + 0.34 * pow(f, 1.25)) * (1 + 0.14 * skew * side * f))
    if (f < 1 && u < end) slot = u < 0.12 ? (kind > 6.5 ? 10 : same(kind, 4) ? 13 : same(kind, 5) ? 16 : 1) : u > end * 0.62 ? 19 : 18
  }
  for (let n = 0; n < 4; n++) {
    const fin = parts.at(vec2(n, i))
    const dx = px - fin.x
    const dy = py - fin.y
    const r = far(dx, dy) / (len * (n < 2 ? 0.31 : 0.17))
    const phi = atan(dy * fin.z - dx * fin.w, dx * fin.z + dy * fin.w) * (mod(n, 2) < 0.5 ? 1 : -1)
    const back = clamp(-phi / 0.3, 0, 1)
    const reach = 1 - 0.1 * back * back - 0.46 * pow(clamp((phi + 0.02) / 0.64, 0, 1), 1.7)
    if (slot < 0 && r >= 0.02 && phi >= -0.3 && phi <= 0.62 && r <= reach) slot = r > reach * 0.68 ? 19 : 18
  }
  // Thin parts throw no shadow.
  const casts = slot >= 0 && !same(slot, 19) ? 1 : 0
  // Eyes sit just inside the edge of the head. Whiskers leave the corners of the mouth and stay joined to it.
  for (let n = 0; n < 4; n++) {
    const e = parts.at(vec2(4 + n, i))
    if ((e.x == cx && e.y == cy) || (e.z == cx && e.w == cy)) slot = n < 1 ? 20 : n < 2 ? 22 : 21
  }
  return vec4((slot + 1) / 255, casts, 0, 1)
})

// ---- every color, for this moment ----
// 0 to 3 water, 4 its palest, 5 to 8 water in shade, 9 ripple, 10 moon, 11 its marks, 12 the ground under the words,
// 13 what a koi sinks into, 14 to 36 the koi, 37 to 48 pads (three layers of base, rim, dark, light), 49 to 53 the lilies,
// 54 a crumb, from 55 the visitors, 85 the line along the calm water, 90 the shade itself.
const rgb = (h: int): vec3 => vec3(bits(h, 16, 255) / 255, bits(h, 8, 255) / 255, bits(h, 0, 255) / 255)
const ink = buffer({ size: [96, 1], filter: 'nearest' }, p => {
  const c = p.cell.x
  const day = hub.at(vec2(2, 1)).x
  const tone = (n: number): vec3 => {
    const two = COLORS.at(n)
    return mix(rgb(two[0]), rgb(two[1]), day)
  }
  // which color, then what it is mixed with and how far
  let a = c
  let b = 0
  let k = 0
  if (c > 4.5) a = c - 5
  if (c > 4.5 && c < 8.5) {
    b = 5
    k = 0.62
  }
  if (c > 8.5) a = c < 9.5 ? 8 : c < 10.5 ? 6 : c < 11.5 ? 7 : c < 12.5 ? 9 : 0
  if (c > 9.5 && c < 11.5) k = day
  if (c > 12.5) {
    b = 5
    k = 0.35
  }
  if (c > 13.5) {
    a = c - 4
    k = 0
  }
  if (c > 33.5) {
    a = c < 34.5 ? 17 : 11
    b = 1
    k = c < 34.5 ? 0 : c < 35.5 ? 0.4 : 0.12
  }
  if (c > 36.5) {
    const layer = floor((c - 37) / 4)
    const n = c - 37 - layer * 4
    const pale = layer < 0.5 ? 0.5 : layer < 1.5 ? 0.22 : 0
    a = n < 0.5 ? 36 + layer : same(n, 2) ? 31 : 30
    b = 36 + layer
    k = n < 0.5 ? 0 : n < 1.5 ? 0.25 + pale : n < 2.5 ? 0.15 + pale : 0.66 + pale * 0.4
  }
  if (c > 48.5) {
    a = c < 50.5 ? 32 : c < 51.5 ? 33 : c < 52.5 ? 34 : c < 53.5 ? 35 : c < 54.5 ? 20 : c - 16
    b = 32
    k = same(c, 52) ? 0.4 : 0
  }
  if (c > SHADOW - 0.5) a = 5
  const col = mix(tone(a), tone(b), k)
  return vec4(same(c, 50) ? mix(col, vec3(1, 1, 1), 0.5) : col, 1)
})

// ---- the pads, painted ----
const lily = buffer({ scale: 1 / CELL, filter: 'nearest' })
const leaves = shapes(
  { count: 4, instances: 168, draw: 'strip', cover: 0.5, into: lily, blend: 'over', clear: true },
  (v, n) => {
    // The lowest layer first.
    const layer = floor(n / PADS)
    const i = n - layer * PADS
    const q = pads.at(vec2(i, 0))
    const at = pads.at(vec2(i, 2))
    const there = pads.at(vec2(i, 3)).z
    const m = floor(q.z * there * 1.09) + 2
    const x = mod(v, 2) < 0.5 ? at.x - m : at.x + m
    const y = v < 1.5 ? at.y - m : at.y + m
    return { at: vec2((x / lily.size.x) * 2 - 1, ((tall() - y) / lily.size.y) * 2 - 1), a: vec4(i, 0, 0, 0), hide: there < 0.1 || !same(q.w, layer) }
  },
  spot => {
    const i = floor(spot.a.x + 0.5)
    const q = pads.at(vec2(i, 0))
    const at = pads.at(vec2(i, 2))
    const look = pads.at(vec2(i, 3))
    const x = spot.cell.x - at.x
    const y = rowOf(spot.cell.y) - at.y
    const r = q.z * look.z
    // An uneven round leaf with a slit, light on the near rim, and a few veins that all start at the slit.
    const ux = x + 0.5
    const uy = (y + 0.5) * 1.12
    const d = max(far(ux, uy), 0.001)
    const a = atan(uy, ux)
    const edge = r * (0.98 + 0.05 * sin(a * 2 + look.x * 9) + 0.035 * sin(a * 3 + look.x * 21) + 0.02 * sin(a * 7 + look.x * 4))
    let n = -1
    if (d <= edge && !(d > r * 0.1 && abs(turnTo(a - look.y) + 0.05 * sin(d * 0.5)) < 0.15 + 0.12 * look.x)) {
      const facing = (ux * -0.55 + uy * -0.835) / d
      n = d > edge - 1.25 ? (facing > 0.1 ? 1 : 2) : facing > 0.25 && d > r * 0.3 && d < r * 0.76 ? 3 : 0
      if (r >= 11) {
        const vx = x - cos(look.y) * r * 0.06
        const vy = y - sin(look.y) * r * 0.06
        for (let k = 0; k < 4; k++) {
          const v = k < 1 ? -1.9 : k < 2 ? -0.75 : k < 3 ? 0.55 : 1.75
          const va = look.y + PI + v + (look.x - 0.5) * 0.4
          const c = cos(va)
          const s = sin(va)
          const run = vx * c + vy * s
          if (run > 0.5 && run < r * (0.72 + 0.1 * sin(v * 5)) && abs(vx * s - vy * c) <= 0.5 * max(abs(c), abs(s))) n = 2
        }
      }
      n += 37 + q.w * 4
      // They keep the snow for a quarter of an hour, and it goes from the edges in.
      const thaw = time - guest.at(vec2(5, 0)).w
      if (thaw < 900 && facing > -0.15 && d > r * 0.34 && vnoise(x * 0.3, y * 0.3, round(look.x * 99)) > 0.42 + 0.5 * smoothstep(420, 900, thaw)) n = SNOWY
    }
    const casts = n > 0 && q.w > 0.5 ? 1 : 0
    // The open lilies are always awake and the cups by night, and a tap shuts either for a while.
    if (look.w > -0.5) {
      const day = hub.at(vec2(2, 1)).x
      const kind = time - at.w < 9 || (look.w > 0.5 && day > 0.5) ? 2 : look.w
      const w = kind < 0.5 ? 13 : kind < 1.5 ? 9 : 7
      const h = kind < 0.5 ? 11 : kind < 1.5 ? 8 : 7
      const fx = x + round(r * 0.22) + floor(w / 2)
      const fy = y + round(r * 0.12) + floor(h / 2)
      if (fx >= 0 && fx < w && fy >= 0 && fy < h) {
        const petal = inkAt(kind < 0.5 ? 70 : kind < 1.5 ? 85 : 93, w, fx, fy)
        if (petal > 0.5) n = 48 + petal
      }
    }
    if (n < 0) return vec4(0, 0, 0, 0)
    return vec4((n + 1) / 255, casts, 0, 1)
  },
)

// ---- everything on and in the water, back to front ----
// r: the color number and one more, 255 for shade and 254 or 253 for the glints of stars, which show on the darkest water
// only. g: how deep a koi is, in eighths. b: 1 for what is above the pads, a quarter for what floats on the surface, a half
// for a koi the words' ground spares. The rest lies under the surface, so the waves bend it.
const stage = buffer({ scale: 1 / CELL, filter: 'nearest' })
const FLAT = 0
const MOON = 1
const RING = 2
const DASH = 3
const FISH = 4
const WEED = 5
const SPRITE = 6
const BIRD = 7
const DISC = 8
// Which draws are what, in the order they are painted.
const STARS = 1
const UNDER = 13
const SHOAL = 16
const SWIM = 50
const CRUMBS = 66
const WEEDS = 70
const OVER = 150
const BITS = 153
const SPLASH = 201
const LONG = 210
const HEAD = 304
const LAST = 356
const scenery = shapes(
  { count: 4, instances: LAST, draw: 'strip', cover: 1.2, into: stage, blend: 'over', clear: true },
  (v, n) => {
    const t = time
    const day = hub.at(vec2(2, 1)).x
    let x0 = 0
    let y0 = 0
    let x1 = 0
    let y1 = 0
    let kind = FLAT
    let a = 0
    let b = 0
    let c = 0
    let d = 0
    let e = 0
    let f = 0
    const fill = (x: number, y: number, w: number, h: number): void => {
      x0 = x
      y0 = y
      x1 = x + w
      y1 = y + h
    }
    const circle = (x: number, y: number, R: number, left: number): void => {
      if (left > 0.02) {
        kind = RING
        a = x
        b = y
        c = R
        d = left
        fill(floor(x - R - 1), floor(y - R - 1), floor(2 * R) + 4, floor(2 * R) + 4)
      }
    }
    if (n < STARS) {
      // The moon lies on the open water beside the words, at tonight's phase, and trails off in a few level strokes.
      const m = hub.at(vec2(8, 1))
      const r = hub.at(vec2(7, 0)).z
      kind = MOON
      a = round(m.x)
      b = round(m.y)
      c = r
      d = t - m.z
      if (day < 0.98) fill(a - r - 4, b - r, 2 * r + 8, r + round(r * 1.66) + 1)
    }
    // A drawing, turned a quarter at a time, with its middle at a place. Its color is where its own colors start, or -1 for
    // the shadow it throws.
    const stamp = (base: number, w: number, h: number, x: number, y: number, turn: number, isHalf: boolean, color: number, how: number): void => {
      const isSide = mod(turn, 2) > 0.5
      kind = SPRITE
      a = base
      b = round(x) - floor((isSide ? h : w) / 2)
      c = round(y) - floor((isSide ? w : h) / 2)
      d = w + h * 32 + mod(turn, 4) * 1024 + (isHalf ? 4096 : 0)
      e = color
      f = how
      fill(b, c, isSide ? h : w, isSide ? w : h)
    }
    const who = guest.at(vec2(0, 0))
    const its = guest.at(vec2(2, 0))
    const roll = guest.at(vec2(1, 0))
    const held = guest.at(vec2(3, 0))
    const age = t - who.y
    const quarter = mod(round(its.z / (PI / 2)) + 1, 4) // the drawings face up
    if (n >= STARS && n < UNDER) {
      if (day < 0.5) fill(floor(hash(n - STARS, 1, 41) * wide()), floor(hash(n - STARS, 2, 41) * tall()), 1, 1)
      a = hash(n - STARS, 3, 41) < 0.4 ? 253 : 252
    }
    if (n >= UNDER && n < SHOAL) {
      const j = n - UNDER
      const z = zoneAt(roll.z)
      if (same(who.x, HERON) && j < 0.5) {
        // Only its shadow, crossing once.
        const s = roll.z < 0.5 ? 1 : -1
        const go = (age - 1.5) / 5.5
        kind = BIRD
        a = mix(s > 0 ? z.x - 50 : z.y + 50, s > 0 ? hub.at(vec2(0, 0)).z + 60 : hub.at(vec2(0, 0)).w - 60, go)
        b = mix(z.z, z.w, mix(0.2, 0.55, go))
        c = atan(0.5, s)
        fill(floor(a - 48), floor(b - 48), 96, 96)
      }
      if (same(who.x, STAR) && j < 0.5) {
        const s = roll.x < 0.5 ? 1 : -1
        const head = min((age / 0.75) * 24, 24)
        kind = DASH
        a = round(mix(z.x + 10, z.y - 10, roll.y)) - s * head + 0.5
        b = round(mix(z.z + 22, z.w - 40, roll.x)) + head * 0.55 + 0.5
        c = atan(-0.55, s)
        d = 1 - max(0, age / 0.75 - 1) * 2
        e = min(14, head * 1.14)
        f = 3
        fill(floor(min(a, a + s * 14)) - 1, floor(b - 10), 17, 13)
      }
      if (same(who.x, TURTLE) && j < 1.5) {
        // Tucked in, only the shell shows.
        const isIn = t < held.x
        stamp(isIn || mod(floor(t * 0.9), 2) < 0.5 ? TURTLES : TURTLES + 16, 17, 17, its.x + (j < 0.5 ? 4 : 0), its.y + (j < 0.5 ? 6 : 0), roll.x < 0.5 ? 0 : 2, true, j < 0.5 ? -1 : 68, isIn ? 4 : 0)
      }
      if (same(who.x, DUCK) && j < 0.5) stamp(DUCKS, 14, 12, its.x + 3, its.y + 5, 0, false, -1, 0)
    }
    if (n >= SHOAL && n < SWIM && same(who.x, FRY)) {
      // Seventeen fry, each a few pixels long, that spread when they are frightened. Their shadows first.
      const j = mod(n - SHOAL, 17)
      const isCast = n < SHOAL + 16.5
      const k = hash(j, 3, 83)
      const spread = 1 + held.w * 1.6
      const fa = (hash(j, 1, 83) - 0.5) * 15 * spread + sin(t * 1.3 + k * 20) * 1.6
      const fb = (hash(j, 2, 83) - 0.5) * 9 * spread + cos(t * 1.1 + k * 30) * 1.4
      kind = DASH
      a = round(its.x + cos(its.z) * fa - sin(its.z) * fb) + (isCast ? 2.5 : 0.5)
      b = round(its.y + sin(its.z) * fa + cos(its.z) * fb) + (isCast ? 3.5 : 0.5)
      c = its.z + sin(t * 2 + k * 9) * 0.25 + PI
      d = 1
      e = isCast ? 2 : k > 0.5 ? 4 : 3
      f = isCast ? 2 : 1
      fill(floor(a - 4), floor(b - 4), 9, 9)
    }
    if (n >= SWIM && n < CRUMBS) {
      // The koi, deepest first, each with its shadow under it.
      const j = floor((n - SWIM) / 2)
      const isCast = mod(n - SWIM, 2) < 0.5
      const i = parts.at(vec2(9, j)).z
      const box = parts.at(vec2(8, i))
      const tile = parts.at(vec2(9, i))
      const held = koi.at(vec2(6, i))
      const level = koi.at(vec2(5, i)).y
      const m = koi.at(vec2(2, i)).x
      const up = round(koi.at(vec2(7, i)).z * 9)
      const fall = round(7 - level * 0.55)
      const dx = held.x + (isCast ? round((fall + up) * 0.7) : 0)
      const dy = held.y + (isCast ? fall : -up)
      kind = FISH
      if (!same(m, GONE) && (!isCast || level < 6.5)) {
        x0 = dx + max(box.x, tile.x)
        x1 = dx + min(box.z, tile.x + TILE)
        y0 = dy + max(box.y, tile.y)
        y1 = dy + min(box.w, tile.y + TILE)
      }
      a = i
      b = dx + tile.x
      c = dy + tile.y
      d = level
      // A koi that comes to the box where there are no margins is spared the words' ground, so it can be seen.
      // One in the air passes over the pads.
      e = isCast ? 1 : same(m, CALL) && hub.at(vec2(2, 0)).w < 0.5 ? 2 : koi.at(vec2(7, i)).z > 0.1 ? 3 : 0
    }
    if (n >= CRUMBS && n < WEEDS) {
      const g = hub.at(vec2(n - CRUMBS, 2))
      const crumb = hub.at(vec2(n - CRUMBS + 4, 2))
      if (crumb.y < 0.5 && t > g.z) fill(round(g.x), round(g.y), 2, 2)
      a = 54
      d = crumb.x < -0.5 ? round(smoothstep(35, 39.5, t - g.z) * 5) : 0
    }
    if (n >= WEEDS && n < OVER) {
      // Duckweed: a speck or a small clump by a pad, adrift with it.
      const j = n - WEEDS
      const s = dayNumber()
      const i = floor(hash(j, s, 9) * PADS * 0.9999)
      const q = pads.at(vec2(i, 0))
      const o = pads.at(vec2(i, 1))
      const turn = hash(j, s + 1, 9) * TAU
      const reach = q.z + 3 + hash(j, s + 2, 9) * 22
      b = round(q.x + o.x + cos(turn) * reach + 3 * sin(t * 0.031 + j))
      c = round(q.y + o.y + sin(turn) * reach * 0.8 + 2 * sin(t * 0.027 + j * 1.3))
      if (pads.at(vec2(i, 3)).z > 0.5) fill(b, c, 2, hash(j, s + 3, 9) < 0.3 ? 2 : 1)
      kind = WEED
      a = hash(j, s + 4, 9) < 0.5 ? 41 : 45
    }
    if (n >= OVER && n < BITS) {
      const j = n - OVER
      if (same(who.x, FLYER)) {
        const isSat = same(its.w, 10)
        const bob = isSat ? 0 : round(sin(t * 2.2))
        if (day < 0.5) {
          if (j < 1.5 && !(j < 0.5 && isSat)) stamp(isSat || mod(floor(t * 2.8), 2) < 0.5 ? MOTHS + 2 : MOTHS, 7, 5, its.x + (j < 0.5 ? 5 : 0), its.y + (j < 0.5 ? 9 : bob), 0, true, j < 0.5 ? -1 : 65, 2)
        } else if (j < 1.5 && !(j < 0.5 && isSat)) stamp(isSat || mod(floor(t * 2.6), 2) > 0.5 ? FLIES : FLIES + 11, 15, 13, its.x + (j < 0.5 ? 5 : 0), its.y + (j < 0.5 ? 9 : bob), isSat ? 0 : quarter, true, j < 0.5 ? -1 : 60, 2)
      }
      if (same(who.x, FROG) && j < 1.5) {
        const isUp = its.w > 0.5
        const go = clamp((t - held.x) / HOP, 0, 1)
        if (isUp) stamp(FROGS + 11, 12, 12, its.x + (j < 0.5 ? 3 : 0), its.y + (j < 0.5 ? 5 : -round(32 * go * (1 - go))), quarter, false, j < 0.5 ? -1 : 56, 2)
        else if (j > 0.5 && age > 0.5) stamp(FROGS, 11, 10, its.x, its.y, quarter, false, 56, mod(t, 3.9) < 0.16 ? 3 : 2)
      }
      if (same(who.x, DUCK) && same(j, 1)) stamp(DUCKS, 14, 12, its.x, its.y + round(sin(t * 1.3)), 0, false, 73, (t < held.x ? mod(floor((held.x - t) * 6), 2) > 0.5 : sin(its.y * 0.03) > 0.4) ? 10 : 2)
    }
    if (n >= BITS && n < SPLASH) {
      const j = n - BITS
      const s = dayNumber()
      if (same(who.x, PETALS) || same(who.x, LEAVES)) {
        // Blown in, then carried. The first two dozen are the shadows they throw.
        const isLeaf = same(who.x, LEAVES)
        const i = mod(j, 24)
        const isCast = j < 23.5
        const k = hash(i, s + who.y, 90)
        const old = age - i * (isLeaf ? 3 : 1.4) - k * 2
        const z = zoneAt(hub.at(vec2(2, 0)).w < 0.5 ? 2 : hub.at(vec2(2, 0)).w < 1.5 ? (zoneAt(0).y > zoneAt(0).x ? 0 : 1) : mod(i, 2))
        const fall = smoothstep(0, 1, old / 5.5)
        const isFalling = old < 5.5
        const x = mix(z.x + 4, z.y - 4, hash(i, s + who.y, 91)) - 46 * (1 - fall) + max(0, old - 5.5) * (isLeaf ? 0.44 : 0.55) + sin(old * 1.3 + k * 9) * (isFalling ? 4 : 0.8)
        const y = mix(z.z + 4, z.w - 4, hash(i, s + who.y, 92)) - 26 * (1 - fall) + cos(old * 0.9 + k * 7) * (isFalling ? 2 : 0.6)
        const turn = mod(floor((isFalling ? old * 1.6 : 0) + k * 4), 4)
        const dx = isCast ? round(6 * (1 - fall)) + 1 : 0
        const dy = isCast ? round(9 * (1 - fall)) + 1 : 0
        if (i < (isLeaf ? 7 : 13) && old > 0 && old < 82) stamp(isLeaf ? MAPLE : PETAL, isLeaf ? 7 : 3, isLeaf ? 7 : 2, x + dx, y + dy, turn, isLeaf, isCast ? -1 : isLeaf ? (hash(i, s, 93) < 0.4 ? 79 : 77) : 81, 2)
      }
      if (same(who.x, SNOW)) {
        const k = hash(j, 1, 94)
        const span = 5 + k * 3
        const turn = floor((age + k * 6) / span)
        const old = age + k * 6 - turn * span
        if (old < 4.5 && age > 1 && age - old > -4 && age < 98) fill(round(hash(j, turn, 95) * wide() + old * (1.2 + k) * 2 + sin(old * 1.7 + k * 9) * 1.5), round(hash(j, turn, 96) * tall() + old * 3.2), mod(j, 4) < 0.5 ? 2 : 1, mod(j, 4) < 0.5 ? 2 : 1)
        a = SNOWY
        e = 1
      }
      if (same(who.x, RAIN)) {
        // A drop is a dot, then one small ring where it met the water. The pads hide the rings that fall on them.
        const i = mod(j, 24)
        const span = 1.3 + hash(i, 1, 97) * 0.6
        const turn = floor(age / span)
        const old = age - turn * span
        const g0 = hub.at(vec2(0, 0))
        const g1 = hub.at(vec2(1, 0))
        const room = g0.z - g1.y + g1.z - g0.w
        const much = smoothstep(0, 14, age) * (1 - smoothstep(84, 100, age)) * min(1, room / 120)
        const along = floor(hash(i, turn, 98) * room)
        const x = floor(along < g0.z - g1.y ? g1.y + along : g0.w + along - g0.z + g1.y)
        const y = floor(hash(i, turn, 99) * tall())
        if (hash(i, turn, 97) < much) {
          if (j < 23.5 && old > 0.12 && old < 0.7) circle(x, y, 0.8 + old * 4, 0.9 - old)
          if (j > 23.5 && old < 0.14) {
            fill(x, y, 1, 1)
            a = 64
            e = 1
          }
        }
      }
    }
    if (n >= SPLASH && n < LONG) {
      const g = guest.at(vec2(5, 0))
      const go = (t - g.z) / 0.7
      const turn = (n - SPLASH) * 0.7 + 0.3
      if (go < 1) fill(round(g.x + cos(turn) * (4 + go * 11)), round(g.y + sin(turn) * (4 + go * 11) - sin(go * 3.14) * 7), 1, 1)
      a = SNOWY
      e = 0.25
    }
    if (n >= LONG && same(who.x, DRAGON) && age > 1.1) {
      // The carp that climbed the falls. It leaves the water at the moon, goes round it as a dragon, long and wingless, opening
      // out as it goes, and peels off where the circle already points up, away over the top of the window.
      const M = hub.at(vec2(7, 0))
      const head = (age - 1.1) * 15
      const track = (gone: number): vec2 => {
        const arc = min(gone / 25, 7.425)
        const R = 9 + 17 * smoothstep(0, 4, arc)
        const past = max(0, gone - 185.6)
        return vec2(M.x + cos(arc + 2) * R * 1.05 + (1 - cos(past / 17)) * 9, M.y + sin(arc + 2) * R - past)
      }
      const isBody = n < HEAD
      const i = isBody ? 46 - mod(n - LONG, 47) : 0
      const isCast = n < LONG + 46.5
      const here = track(max(0, head - i * 2.3))
      const front = track(max(0, head - (i - 1) * 2.3))
      const back = track(max(0, head - (i + 1) * 2.3 - 0.01))
      const long = max(far(front.x - back.x, front.y - back.y), 0.01)
      const ux = (front.x - back.x) / long
      const uy = (front.y - back.y) / long
      const R = same(i, 0) ? 4.1 : 3.5 * (1 - pow(i / 46, 2.2)) + 0.7
      if (isBody && head > i * 2.3) {
        kind = DISC
        a = here.x + (isCast ? 5 : 0)
        b = here.y + (isCast ? 8 : 0)
        c = R
        d = ux
        e = uy
        f = isCast ? -1 : i
        fill(floor(a - R), floor(b - R), 2 * floor(R) + 3, 2 * floor(R) + 3)
      }
      if (!isBody && head > 3) {
        // Its face, a pixel at a time: two eyes, two horns, a mane that waves and two long whiskers.
        const j = floor((n - HEAD) / 2)
        const s = mod(n, 2) < 0.5 ? 1 : -1
        const k = j < 2 ? j : j < 9 ? j - 2 : j < 16 ? j - 9 : j - 16
        const ahead = j < 1 ? 1.4 : j < 2 ? 5.4 : j < 9 ? -1.5 - k * 0.9 : j < 16 ? -3 - k : 5 + sin(k * 0.5) * 2 - k * 0.7
        const out = j < 1 ? 2.3 : j < 2 ? 1.2 : j < 9 ? 2.2 + k * 0.55 : j < 16 ? 4 + sin(k * 0.9 + t * 3) : 2.4 + k * 0.8 + sin(t * 2.4 + k * 0.6) * 0.8
        fill(round(here.x + ux * ahead - uy * out * s), round(here.y + uy * ahead + ux * out * s), 1, 1)
        a = j < 1 ? 34 : j < 2 ? 24 : j < 9 ? 49 : j < 16 ? 17 + mod(k, 2) : 25
        e = 1
      }
    }
    const x = mod(v, 2) < 0.5 ? x0 : x1
    const y = v < 1.5 ? y0 : y1
    return {
      at: vec2((x / stage.size.x) * 2 - 1, ((tall() - y) / stage.size.y) * 2 - 1),
      a: vec4(kind, a, b, c),
      b: vec4(d, e, f, 0),
      hide: x1 <= x0 || y1 <= y0,
    }
  },
  spot => {
    const kind = floor(spot.a.x + 0.5)
    const a = spot.a.y
    const b = spot.a.z
    const c = spot.a.w
    const d = spot.b.x
    const e = spot.b.y
    const f = spot.b.z
    const x = spot.cell.x
    const y = rowOf(spot.cell.y)
    const px = x - floor(b + 0.5)
    const py = y - floor(c + 0.5)
    let n = -1
    let g = 0
    let above = 0
    if (kind < 0.5) {
      n = floor(a + 0.5)
      g = floor(d + 0.5)
      above = e
    } else if (kind < 1.5) {
      const my = y - floor(b + 0.5)
      const x2 = x - floor(a + 0.5)
      const r = floor(c + 0.5)
      const isLow = my > r * 0.45
      const part = mod(my, 4)
      let slip = isLow ? (same(part, 1) || same(part, 3) ? 1 : same(part, 2) ? -1 : 0) : 0
      // Tapped, it comes apart in the water and gathers again.
      if (d < 2) slip += round(sin(my * 0.9 - d * 9) * 2.4 * (1 - d / 2))
      const mx = x2 - slip
      if (my < r) {
        const half = sqrt(max(r * r - (my + 0.5) * (my + 0.5), 0)) * cos(told.moon * TAU)
        const lit = told.moon < 0.5 ? mx + 0.5 >= half : mx + 0.5 <= -half
        // The rabbit that people across East Asia see in the full moon's dark patches, on the nights around it.
        const isFull = abs(told.moon - 0.5) < 0.035 && r > 8.5
        const mark = isFull
          ? bits(DATA.at(RABBIT + floor(((my + r) / (2 * r)) * 20)), clamp(floor(((mx + r) / (2 * r)) * 22), 0, 21), 1) > 0.5
          : vnoise(mx * 0.26 + 9, my * 0.26 + 4, 35) > 0.6
        if (far(mx + 0.5, my + 0.5) < r && lit && !(isLow && same(part, 2))) n = my > r * 0.6 || mark ? 11 : 10
      } else if ((my == round(r * 1.18) && x2 >= round(-0.5 * r) && x2 < 0.42 * r) || (my == round(r * 1.42) && x2 >= round(-0.2 * r) && x2 < 0.5 * r) || (my == round(r * 1.66) && x2 >= round(-0.24 * r) && x2 < 0.1 * r)) n = 11
    } else if (kind < 2.5) {
      if (abs(far(x + 0.5 - a, y + 0.5 - b) - c) < 0.55 && bayer(x, y) < d) n = 9
      above = 0.25
    } else if (kind < 3.5) {
      const vx = x + 0.5 - a
      const vy = y + 0.5 - b
      const ca = cos(c)
      const sa = sin(c)
      const run = vx * ca + vy * sa
      if (run > -0.5 && run < e - 0.5 && abs(vx * sa - vy * ca) <= 0.5 * max(abs(ca), abs(sa))) {
        // A fry or its shadow, or a shooting star, which is brightest at its head.
        const keep = d - run / 14
        if (f < 1.5) n = run < 1.5 ? 83 : 84
        else if (f < 2.5) n = SHADE
        else if (keep > 0) n = run < 1.5 ? SNOWY : keep > 0.5 ? 10 : 4
      }
    } else if (kind < 4.5) {
      const cell = fish.at(vec2(floor(a + 0.5) * TILE + px, py))
      if (e > 0.5 && e < 1.5) {
        if (cell.g > 0.5) n = SHADE
      } else if (cell.r > 0.002) {
        n = 13 + round(cell.r * 255)
        g = floor(d + 0.5)
        above = e > 2.5 ? 1 : e > 1.5 ? 0.5 : 0
      }
    } else if (kind < 5.5) {
      n = floor(a + 0.5) + (px > 0.5 ? (py > 0.5 ? 0 : 3) : py > 0.5 ? 2 : 0)
      above = 0.25
    } else if (kind < 6.5) {
      const how = floor(d + 0.5)
      const isHalf = how > 4095.5
      const w = mod(how, 32)
      const h = mod(floor(how / 32), 32)
      const turn = mod(floor(how / 1024), 4)
      const what = floor(f + 0.5) // 1 blinks, 2 floats above the pads, 4 is drawn in, 8 is flipped
      const sx = turn < 0.5 ? px : turn < 1.5 ? py : turn < 2.5 ? w - 1 - px : w - 1 - py
      const sy = turn < 0.5 ? py : turn < 1.5 ? h - 1 - px : turn < 2.5 ? h - 1 - py : px
      const cx = isHalf ? min(sx, w - 1 - sx) : what > 7.5 ? w - 1 - sx : sx
      const code = inkAt(floor(a + 0.5), isHalf ? (w + 1) / 2 : w, cx, sy)
      const seen = mod(what, 2) > 0.5 && code > 3.5 ? 2 : same(what, 4) && code < 3.5 ? 0 : code
      if (seen > 0.5) {
        n = e < -0.5 ? SHADE : floor(e + 0.5) + seen - 1
        above = mod(floor(what / 2), 2)
      }
    } else if (kind < 7.5) {
      // A heron from below: how far forward, and out along the wing.
      const go = (x - a) * cos(c) + (y - b) * sin(c)
      const w = abs((y - b) * cos(c) - (x - a) * sin(c))
      const wing = w < 46 && go > -4 - w * 0.12 - max(0, w - 30) * 0.35 - 9 * (1 - w / 46) && go < 6 - w * 0.02 - max(0, w - 16) * 0.3
      const body = w < 3.2 * (1 - abs(go + 2) / 26) || (go > 12 && go < 27 && w < 1.1) || (go < -14 && go > -30 && w < 1.4)
      if (wing || body) n = SHADE
    } else {
      const dx = x + 0.5 - a
      const dy = y + 0.5 - b
      if (far(dx, dy) < c) {
        const lean = (dy * d - dx * e) / max(c, 0.1)
        n = f < -0.5 ? SHADE : abs(lean) < 0.22 && f > 0.5 ? 17 : lean * (0.8 * e - 0.6 * d) > 0.4 ? 25 : mod(f + (abs(lean) > 0.6 ? 2 : 0), 4) < 0.5 && f > 0.5 ? 24 : 23
        above = 1
      }
    }
    if (n < 0) return vec4(0, 0, 0, 0)
    return vec4((n + 1) / 255, g / 255, above, 1)
  },
)

// ---- the finished art: every value is decided once an art pixel, on one grid, with no blending but the words' ground ----
const art = buffer({ scale: 1 / CELL, filter: 'linear' }, p => {
  const x = p.cell.x
  const y = rowOf(p.cell.y)
  const g0 = hub.at(vec2(0, 0))
  const state = hub.at(vec2(2, 1))
  // Light comes from the upper left, so the near side of each wave shines and the far side is dark, in two steps each, and
  // whatever lies under a steep one is bent by a pixel.
  // An edge stays straight whatever reaches it: the wave runs along it as one thin line of light, and is gone.
  const side = calm.at(p.cell)
  const band = mod(side.x, 4)
  const lift = swell.at(p.cell).x
  const gx = (side.y > 0.5 ? lift : swell.at(vec2(p.cell.x + 1, p.cell.y)).x) - (side.x > 3.5 ? lift : swell.at(vec2(p.cell.x - 1, p.cell.y)).x)
  const gy = (side.z > 0.5 ? lift : swell.at(vec2(p.cell.x, p.cell.y - 1)).x) - (side.w > 0.5 ? lift : swell.at(vec2(p.cell.x, p.cell.y + 1)).x)
  const isAtEdge = side.x > 3.5 || side.y + side.z + side.w > 0.5
  const slope = band > 1.5 ? 0 : isAtEdge && lift > 0.035 ? (lift > 0.09 ? 1 : 0.03) : gx + gy
  const isRough = abs(slope) > 0.02
  const mx = !isRough ? 0 : gx > 0.11 ? -1 : gx < -0.11 ? 1 : 0
  const my = !isRough ? 0 : gy > 0.11 ? -1 : gy < -0.11 ? 1 : 0
  // The sky on the water, in short level runs of pixels: long banks of cloud that drift with the wind, moved on twice a second.
  const wy = y + my
  const qx = floor((x + mx + floor(hash(wy, 9, 21) * 4)) / 3) * 3 - floor(hub.at(vec2(1, 1)).w * 10) / 10 + mod(dayNumber() * 7, 400)
  const cloud = 0.56 * vnoise(qx * 0.0135, wy * 0.034 + 2, 21) + 0.3 * vnoise(qx * 0.036 + 7, wy * 0.085 + 3, 22) + 0.14 * vnoise(qx * 0.1, wy * 0.21, 23)
  const tone = cloud > 0.665 ? 3 : cloud > 0.6 ? 2 : cloud > 0.535 ? 1 : 0
  const own = stage.at(p.cell)
  const isOver = own.b > 0.9
  const isAfloat = isOver || (own.b > 0.2 && own.b < 0.3)
  const s = isAfloat ? own : stage.at(vec2(p.cell.x + mx, p.cell.y - my))
  // What floats next door is not what lies under here.
  const n = !isAfloat && (s.b > 0.9 || (s.b > 0.2 && s.b < 0.3)) ? -1 : round(s.r * 255) - 1
  const leaf = lily.at(p.cell)
  let col = tone
  let level = 0
  let light = isAfloat ? 0 : slope
  if (n >= 0) {
    if (n < 251.5) {
      col = n
      level = round(s.g * 255)
    } else if (n > 253.5) col = 5 + tone
    else if (tone < 0.5) col = n > 252.5 ? 11 : 4
  }
  if (!isOver) {
    if (x > 1.5 && y > 2.5 && lily.at(vec2(p.cell.x - 2, p.cell.y + 3)).g > 0.5) {
      col = 5 + tone
      level = 0
      light = 0
    }
    if (leaf.r > 0.002) {
      col = round(leaf.r * 255) - 1
      level = 0
      light = 0
    }
  }
  // On a pad, a visitor's shadow is the pad's own dark green.
  if (isOver && n > 253.5 && leaf.r > 0.002) col = leaf.r * 255 > 49.5 ? 51 : 39 + floor((leaf.r * 255 - 37.9) / 4) * 4
  // A koi is one drawing at nine depths. Each step down takes a little more of the water's color, so it sinks and never blinks.
  const plain = mix(ink.at(vec2(col, 0)).rgb, ink.at(vec2(13, 0)).rgb, (level / 8) * (0.76 - 0.08 * state.x))
  const shine = light > 0.06 ? mix(0.64, 0.42, state.x) : light > 0.02 ? mix(0.34, 0.2, state.x) : light < -0.06 ? mix(0.5, 0.36, state.x) : light < -0.02 ? 0.2 : 0
  const rgbNow = mix(plain, ink.at(vec2(light > 0 ? 9 : SHADOW, 0)).rgb, shine)
  // Last, the calm water under the words, and the line along its sides.
  const depth = mix(0.96, 0.5, round(state.z * 8) / 8)
  const isSpared = s.b > 0.3 && s.b < 0.7 && leaf.r < 0.002 && (x < g0.z - 1 || x > g0.w + 1)
  // While the app moves its panels, and until the pond knows where they are, the calm water lies over all of it.
  const hidden = 1 - smoothstep(0, 1, hub.at(vec2(9, 0)).w)
  const ground = ink.at(vec2(12, 0)).rgb
  const over = band < 0.5 ? ground : band < 2.5 ? mix(ink.at(vec2(EDGE, 0)).rgb, ground, hidden) : ground
  return vec4(mix(rgbNow, over, band > 0.5 && !isSpared ? max(depth, hidden) : hidden), 1)
})

// The art with hard edges: a screen pixel that straddles two art pixels takes its share of each, any other just one.
const view = picture(p => {
  const wideness = size.x / res.x / CELL
  const ax = p.point.x / CELL
  const ay = p.point.y / CELL
  const ex = floor(ax + 0.5)
  const ey = floor(ay + 0.5)
  const sx = ex - 0.5 + clamp((ax - ex) / wideness + 0.5, 0, 1)
  const sy = ey - 0.5 + clamp((ay - ey) / wideness + 0.5, 0, 1)
  return vec4(art.sample(vec2(sx / art.size.x, sy / art.size.y)).rgb, 1)
})

export default shader({ fps: 30, passes: [hub, calm, guest, koi, drops, stir, swell, pads, spine, parts, fish, ink, lily, leaves, stage, scenery, art, view] })
