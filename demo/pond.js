// A pixel koi pond on one grid of art pixels. Runs in a browser and in Node, with no DOM.
// It knows its window's size, where the message box and its own Today panel sit, what the session is doing, and the pointer.
import { drawKoi, sway, SLOTS, TAIL_END, clamp, lerp, smooth } from './koi.js'
import { INK, RABBIT } from './sprites.js'
import { Director } from './life.js'

export const hash = (x, y, k) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export const vnoise = (x, y, k) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return lerp(lerp(hash(i, j, k), hash(i + 1, j, k), a), lerp(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b)
}
const mulberry = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
export const rgbOf = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
export const pack = ([r, g, b]) => (255 << 24 | Math.round(b) << 16 | Math.round(g) << 8 | Math.round(r)) >>> 0
export const mix = (a, b, t) => a.map((c, i) => lerp(c, b[i], t))
const DOTS = new Int16Array(3 * 40000)
const PAST = 9 // how far the calm water reaches past the chat, in 4-point units
const RIM = 1 // how wide the line along its sides is
const LANE = 8 // the narrowest water worth having between the chat and the panel. Any tighter and only the line is left
const CASTS = SLOTS.map(n => n !== 'whisker' && n !== 'whiskerRoot' && n !== 'finTip') // thin parts throw no shadow
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const bayer = (x, y) => (BAYER[(x & 3) + ((y & 3) << 2)] + 0.5) / 16

// The pond's colors, night and day, each picked by hand. `veil` is the flat deep water under the words.
export const PALETTE = {
  dark: { water: ['#181d42', '#1d234c', '#252c5b', '#2f386c', '#46528c'], shade: '#121531', sky: '#aeb9e2', skyDim: '#8490c6', ripple: '#4a5796', veil: '#161a39', rim: '#353c66',
    white: '#e6e9f4', whiteShade: '#aab3d6', whiteLight: '#f6f8fd', fin: '#a3add3', finTip: '#7f8ab9', red: '#d9482f', redShade: '#9c3048', redLight: '#ea6b4a', ink: '#171931', inkShade: '#101226', inkLight: '#2c3160', gold: '#d9a441', goldShade: '#a0703a', goldLight: '#edc468',
    slate: '#7d8fc0', slateShade: '#5d6c9f', slateLight: '#a3b3da', tea: '#b98a5e', teaShade: '#8d6550', teaLight: '#d3aa7c',
    pad: ['#1f4c50', '#2b665c', '#3a8468'], padRim: '#57a37a', padDark: '#1a3d47', petal: '#eef0f8', petalShade: '#aab2d8', petalDeep: '#d58fa6', heart: '#e2b552' },
  light: { water: ['#74a9cb', '#7eb0d0', '#90bfda', '#a4cde3', '#bddcea'], shade: '#5d93b9', sky: '#dcebf2', skyDim: '#b9d6e5', ripple: '#b4d5e6', veil: '#c4d9e4', rim: '#9cc0d4',
    white: '#f8fafa', whiteShade: '#bccee1', whiteLight: '#ffffff', fin: '#e9f1f5', finTip: '#cfe0ea', red: '#dd4b33', redShade: '#ad384b', redLight: '#ee7457', ink: '#24304a', inkShade: '#1a2238', inkLight: '#3d4b69', gold: '#dfa73c', goldShade: '#b07836', goldLight: '#f0c767',
    slate: '#5f7ba6', slateShade: '#486189', slateLight: '#8aa5c8', tea: '#b98455', teaShade: '#906247', teaLight: '#d6a878',
    pad: ['#559a87', '#3f8b6e', '#327757'], padRim: '#6fb07f', padDark: '#28624d', petal: '#fdfefe', petalShade: '#c4d3e3', petalDeep: '#e69db0', heart: '#e5b448' },
}
const COLORS = Object.keys(PALETTE.dark).filter(k => k !== 'water' && k !== 'pad')
const between = t => {
  const a = PALETTE.dark, b = PALETTE.light, out = {}
  for (const k of COLORS) out[k] = mix(rgbOf(a[k]), rgbOf(b[k]), t)
  for (const k of ['water', 'pad']) out[k] = a[k].map((c, i) => mix(rgbOf(c), rgbOf(b[k][i]), t))
  return out
}

// Water lilies, drawn by hand and not quite even: open, a cup, and closed for the night.
const LOTUS = [
  ['.....l.......', '..l..ll..l...', '..ll.lwl.lw..', '.l.lwwwwls...', '.ll.wwpww.sl.', '..lwwpggpwws.', '.lwwwpgggpwws', '..swwwpgpwws.', '.ws.swwwwws..', '..s.sw.sws...', '....s...s....'],
  ['....l....', '..l.ll.l.', '.ll.lw.ws', '.lwlwwlws', '.lwwpwwws', '..swwpws.', '..sswwss.', '...ssss..'],
  ['...l...', '..lwl..', '..lwws.', '.lwpws.', '.lwpwws', '.swpws.', '..sws..'],
]
// Clusters of pads, composed by hand: across, up, radius, layer, flower. The first pad is the big one the rest gather round.
const RAFTS = [
  [[0, 0, 17, 2, 0], [29, -13, 12, 2], [-6, 34, 13, 1], [21, 18, 10, 1], [49, -22, 9, 0], [11, 53, 8, 0], [-9, 66, 7, 2]],
  [[0, 0, 18, 2, 0], [31, 17, 12, 1], [-8, -36, 14, 2], [21, -21, 11, 1], [44, -4, 8, 0], [10, -53, 9, 0], [-9, -74, 8, 1]],
  [[0, 0, 13, 2, 1], [26, -8, 9, 1], [-2, 27, 9, 1], [18, 15, 6, 0]],
  [[0, 0, 11, 2], [21, 11, 8, 1], [14, -15, 6, 0]],
  [[0, 0, 14, 2, 1], [-20, 13, 9, 1], [22, 9, 10, 2], [3, -23, 8, 0], [30, -11, 6, 0]],
]
export const KINDS = ['kohaku', 'hariwake', 'tancho', 'sanke', 'asagi', 'chagoi', 'platinum']

export class Pond {
  /**
   * Sizes are in points. layout.column is the message box { left, right, top }, and with a bottom the calm water ends there. layout.today is the pond's own Today panel
   * { left, bottom of its last task }, which the pond shows through. layout.open is where the other panels end, if known, and layout.buttons how much room the app's buttons take at the top right.
   * depth is how flat the water goes under the words, 0 to 1. date sets the season, the moon and the day's own arrangement. south turns the year and the moon around.
   */
  constructor({ width, height, layout, mode = 'dark', cell = 4, count, pace = 1, date = new Date(), seed, depth = 0.96, moments = true, side, south = false }) {
    const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000)
    Object.assign(this, { cell, pace, depth, date, daySeed: seed ?? day, moon: south ? (1 - moonPhase(date)) % 1 : moonPhase(date), month: (date.getMonth() + (south ? 6 : 0)) % 12 })
    this.W = Math.ceil(width / cell); this.H = Math.ceil(height / cell)
    this.u = 4 / cell // cells for each 4 points: everything is sized in points, then cut into cells
    this.time = 0
    this.side = side ? side / cell : 0
    this.rand = mulberry(this.daySeed * 977 + 13)
    this.rings = []; this.food = []; this.actors = []
    this.waiting = this.typing = this.away = false // the session waits for the person, they are writing, they have stepped away
    this.hush = this.rise = 0
    this.pointer = null
    this.caller = this.traveler = -1
    this.calmUntil = 0
    this.lastActs = []
    this.nextAct = 3
    this.wind = 0.2
    this.px = new Uint32Array(this.W * this.H); this.below = new Uint32Array(this.W * this.H)
    this.high = new Float32Array(this.W * this.H); this.rush = new Float32Array(this.W * this.H) // the surface: how high it stands, and how fast it moves
    this.tone = new Uint8Array(this.W * this.H)
    this.wanted = count
    this.day = this.dayGoal = mode === 'light' ? 1 : 0
    this.setLayout(layout)
    this.paint()
    this.plant()
    this.stock()
    this.director = new Director(this, moments)
  }

  setLayout({ column, open, today, title, pads, buttons = 0 }) {
    const c = this.cell, u = this.u, { W, H } = this
    this.ownPads = pads
    if (!column) { // a pond with no words in it, such as a banner
      const r = Math.round(clamp(H * 0.15, 6 * u, 13 * u))
      Object.assign(this, { col: { l: -60 * u, r: -40 * u, top: H * 3 }, open: { l: 0, r: W }, today: null, narrow: false, q: [1, 1], flats: [], zones: [{ l: 2 * u, r: W - 2 * u, t: 0, b: H, side: 1 }], moonAt: { x: Math.round(W * 0.8), y: Math.round(H * 0.42), r }, canCall: false, circle: null, band: new Uint8Array(W * H) })
      this.moonX ??= this.moonAt.x; this.moonY ??= this.moonAt.y
      this.shelve()
      return
    }
    this.col = { l: column.left / c, r: column.right / c, top: column.top / c }
    // The app never says where its panels are, but the message box sits in the middle of the open water, so either edge gives
    // the other. The pond's own Today panel gives one for free. With neither, the nearer edge of the window is the best guess.
    const mid = (this.col.l + this.col.r) / 2
    this.today = today ? { l: today.left / c, b: today.bottom / c } : null
    // Off to the right of the window's middle, the box says the session list is open and exactly how wide it is. The pond
    // remembers that, so when something opens on the right as well it still knows where the water starts.
    if (!today && !open && mid * 2 - W > 6 * u) this.side = mid * 2 - W
    if (open) this.side = open.left / c
    const listed = !today && !open && mid * 2 < W - 2 && this.side && mid * 2 - this.side > this.col.r + 2 * u ? mid - this.side : null
    const half = today ? this.today.l - mid : open ? (open.right - open.left) / c / 2 : listed ?? Math.min(mid, W - mid)
    this.open = { l: Math.max(0, mid - half), r: Math.min(W, mid + half) }
    const left = this.col.l - this.open.l, right = this.open.r - this.col.r
    this.narrow = Math.max(left, right) < 34 * u && !today
    const was = this.moonAt
    // A thin margin gets a thinner drop, so there is still clear water at its edge.
    this.q = [clamp(left / (58 * u), 0.22, 1), clamp((today ? this.today.l - this.col.r : right) / (58 * u), 0.22, 1)]
    const far = today ? W : this.open.r
    this.zones = [
      { l: this.open.l + 2 * u, r: this.col.l - 15 * u * this.q[0], t: 0, b: H, side: 0 },
      { l: this.col.r + 15 * u * this.q[1], r: far - 2 * u, t: today ? this.today.b + 13 * u : 0, b: H, side: 1 },
    ].filter(z => z.r - z.l > 14 * u && z.b - z.t > 40 * u)
    // The calm water the words lie on, in blocks with straight sides. Each side lines up with one the app already has: the foot
    // of the title, the side of the panel, the end of its last row. The chat has none, so there it reaches a little past
    // the words. Where there are no words there is no calm water, so the pond also runs down between the chat and the panel.
    const start = this.col.r + (PAST * this.q[1] + RIM) * u, isLane = today && this.today.l - start > LANE * u
    this.lane = isLane ? { l: start, r: this.today.l, t: 0 } : null
    const l = this.col.l - PAST * u * this.q[0], r = this.col.r + PAST * u * this.q[1]
    // The pond runs above the chat as well, from the end of the title on. The title is a block of its own, which runs into the
    // chat where the two would nearly touch. With no title known, or one that leaves no room, the top is calm.
    const end = title === 0 ? Infinity : title ? title / c : this.open.l + 40 * u, isPond = end < r - LANE * u
    this.flats = [{ l, r, t: isPond ? 11 * u : -H, b: column.bottom ? column.bottom / c : 2 * H }, { l: -W, r: !isPond ? l + u : Math.abs(end - l) < LANE * u ? l + LANE * u : end, t: -H, b: 11 * u }]
    this.strip = isPond ? { l: Math.max(this.flats[1].r, l), r } : null
    if (buttons) this.flats.push({ l: this.open.r - buttons / c, r: 2 * W, t: -H, b: 11 * u }) // the app's own, at the right end of the title bar
    if (today) this.flats.push(this.shore = { l: isLane ? this.today.l : this.col.r, r: 2 * W, t: -H, b: this.shore && was ? this.shore.b : this.today.b }); else this.shore = null
    const zone = this.zones.find(z => z.side === 1)
    if (zone) {
      const bare = zone.r - zone.l + 13 * u
      this.moonAt = { x: Math.round(zone.r + 2 * u - Math.min(bare / 2, 64 * u)), y: Math.round(today ? lerp(zone.t, zone.b, 0.4) : H * 0.3), r: Math.round(clamp(bare * 0.16, 5 * u, bare > 130 * u ? 14 * u : 10.4 * u)) }
    } else this.moonAt = { x: Math.round(this.open.r - 3 * u), y: Math.round(H * 0.3), r: Math.round(7 * u) }
    this.moonX = was ? this.moonX : this.moonAt.x; this.moonY = was ? this.moonY : this.moonAt.y
    this.canCall = Math.max(left, right) >= 12 * u
    this.circle = null
    this.shelve()
  }

  // Which places are calm, and the line along every side of them. Two sides meet at a corner cut the way the messages' are.
  shelve() {
    const { W, H, u, flats } = this, K = 3 * u
    this.band = new Uint8Array(W * H)
    this.isOpen = new Uint8Array(W * H).fill(1) // where waves can run: they meet the calm water like the side of a pool
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      let d = Infinity, beside = Infinity, under = Infinity
      for (const f of flats) {
        const dx = Math.max(f.l - x - 0.5, x + 0.5 - f.r), dy = Math.max(f.t - y - 0.5, y + 0.5 - f.b)
        d = Math.min(d, Math.hypot(Math.max(dx + K, 0), Math.max(dy + K, 0)) + Math.min(Math.max(dx, dy) + K, 0) - K)
        if (dy <= 0 && dx > 0) beside = Math.min(beside, dx); else if (dx <= 0 && dy > 0) under = Math.min(under, dy)
      }
      if (beside < K && under < K) d = Math.min(d, K - Math.hypot(K - beside, K - under))
      const isLine = d > 0 || (this.today && !this.lane && y < this.shore.b && Math.floor(this.today.l) === x)
      if (d <= RIM * u) { this.band[i] = isLine ? 2 : 3; this.isOpen[i] = 0 }
    }
  }
  isFlat(x, y) { const i = Math.round(y) * this.W + Math.round(x); return this.band[i] > 1 }
  isWater(x, y) { return x >= this.open.l && y >= 0 && y < this.H && x < (this.today && y > this.today.b ? this.W : this.open.r) && !(this.band[Math.floor(y) * this.W + Math.floor(x)] > 2) }

  setMode(mode) { this.dayGoal = mode === 'light' ? 1 : 0 }

  paint() {
    const p = between(this.day), night = 1 - this.day, w = p.water
    this.pal = p
    this.waterRgb = w.map(pack)
    this.shadeRgb = w.map(c => pack(mix(c, p.shade, 0.62)))
    this.rippleRgb = pack(p.ripple)
    // A koi is one drawing at nine depths. Each step down takes a little more of the water's color, so it sinks and never blinks.
    const deep = mix(w[0], p.shade, 0.35)
    const base = { ...p, eye: p.inkShade, whisker: mix(p.whiteShade, w[1], 0.4), whiskerRoot: mix(p.whiteShade, w[1], 0.12), finRay: mix(p.fin, p.finTip, 0.55) }
    this.koiRgb = Array.from({ length: 9 }, (_, i) => Uint32Array.from(SLOTS, k => pack(mix(base[k], deep, (i / 8) * (0.68 + 0.08 * night)))))
    this.padRgb = p.pad.map((b, i) => { const k = [0.5, 0.22, 0][i]; return { base: pack(b), rim: pack(mix(p.padRim, b, 0.25 + k)), dark: pack(mix(p.padDark, b, 0.15 + k)), light: pack(mix(p.padRim, b, 0.66 + k * 0.4)) } })
    this.lotusRgb = { w: pack(p.petal), l: pack(mix(p.petal, [255, 255, 255], 0.5)), s: pack(p.petalShade), p: pack(mix(p.petalDeep, p.petal, 0.4)), g: pack(p.heart) }
    this.inkRgb = Object.fromEntries(Object.keys(INK.night).map(k => [k, pack(mix(rgbOf(INK.night[k]), rgbOf(INK.day[k]), this.day))]))
    this.sunk = [null, new Map(), new Map(), new Map()]
    this.lit = new Map()
    this.sprites = null
    this.dirty = true
  }

  // Pads gather in clusters at the outer edges and corners, so they follow the panels. Every day has its own arrangement.
  plant() {
    const { open, W, H, u, daySeed: s } = this, pads = [], R = this.today ? W : open.r
    const raft = (which, x, y, sx, sy, scale, k) => RAFTS[which].forEach(([dx, up, r, layer, flower], i) => {
      const j = n => (hash(s, k * 31 + i, n) - 0.5) * 5
      const pad = { x: x + (sx * dx + (i ? j(61) : 0)) * scale * u, y: y - (sy * up + (i ? j(62) : 0)) * scale * u, r: Math.max(4.5, r * (0.92 + hash(s, k * 31 + i, 63) * 0.16) * scale) * u, layer, flower, k: hash(k * 7 + i, s, 5), notch: hash(k * 13 + i, s, 6) * 6.283 }
      if (!this.flats.some(f => pad.x > f.l + pad.r * 0.2 && pad.x < f.r - pad.r * 0.2 && pad.y > f.t + pad.r * 0.2 && pad.y < (f === this.shore ? this.today.b : f.b) - pad.r * 0.2)) pads.push(pad)
    })
    const pick = (list, k) => list[Math.floor(hash(s, k, 64) * list.length)]
    const wl = this.col.l - open.l, wr = R - this.col.r, zl = this.zones.find(z => z.side === 0), zr = this.zones.find(z => z.side === 1)
    const top = this.today ? this.today.b + 16 * u : 0
    if (zl) {
      const g = clamp(wl / (76 * u), 0.5, 1)
      raft(0, open.l + 13 * u * g, H - 26 * u * g, 1, 1, g, 1)
      raft(3, open.l + 7 * u, 36 * u, 1, 1, g, 2)
      if (wl > 60 * u) raft(pick([2, 3, 4], 3), open.l + (4 + hash(s, 3, 65) * 6) * u, H * (0.36 + hash(s, 3, 66) * 0.1), 1, 1, 0.8, 3)
      if (wl > 130 * u) { raft(pick([4, 2], 4), open.l + wl * 0.5, H * 0.8, 1, 1, 1, 4); raft(3, open.l + wl * 0.42, H * 0.2, -1, 1, 1.1, 5); raft(2, open.l + wl * 0.68, H * 0.5, 1, 1, 0.9, 6) }
    } else if (wl > 5 * u) { raft(3, open.l + 1 * u, H - 34 * u, -1, 1, 0.8, 7); raft(3, open.l - 1 * u, H * 0.42, -1, 1, 0.7, 8) }
    if (zr) {
      const g = clamp(wr / (76 * u), 0.5, 1)
      if (this.today) raft(2, W - 16 * u, top + 12 * u, -1, -1, 0.9, 9); else raft(1, R - 14 * u * g, 30 * u * g, -1, 1, g, 9)
      raft(this.today ? 0 : 2, R - (this.today ? 20 : 11) * u * g, H - (this.today ? 24 : 15) * u * g, -1, 1, g, 10)
      if (wr > 60 * u && !this.today) raft(pick([3, 4], 11), R - (4 + hash(s, 11, 65) * 8) * u, H * (0.6 + hash(s, 11, 66) * 0.1), -1, 1, 0.8, 11)
      if (wr > 130 * u) { raft(pick([4, 2], 12), R - wr * 0.55, H * 0.72, -1, 1, 1, 12); raft(3, R - wr * 0.62, H * 0.16, 1, 1, 1.1, 13) }
    } else if (wr > 5 * u) { raft(3, R, H - 24 * u, 1, 1, 0.8, 14); raft(3, R + 1 * u, H * 0.62, 1, 1, 0.75, 15) }
    if (this.lane) { const g = clamp((this.lane.r - this.lane.l) / (76 * u), 0.5, 1); raft(3, this.lane.r - 6 * u, 24 * u, -1, 1, g, 16); if (top > 80 * u) raft(pick([3, 4], 17), this.lane.l + 5 * u, top * (0.62 + hash(s, 17, 66) * 0.12), 1, 1, g, 17) }
    // Two small ones hang into the water above the chat.
    if (this.strip && this.strip.r - this.strip.l > 40 * u) for (const [i, at] of [0.3, 0.74].entries()) pads.push({ x: lerp(this.strip.l, this.strip.r, at + (hash(s, i, 66) - 0.5) * 0.1), y: (-1 + hash(s, i, 67) * 4) * u, r: (5 + hash(s, i, 68) * 3) * u, layer: 1 + (i & 1), k: hash(i, s, 69), notch: 1.6 + hash(i, s, 70) })
    this.pads = this.ownPads ? this.ownPads.map(p => ({ ...p })) : pads
    this.specks = []
    for (let i = 0; i < pads.length * 1.4; i++) {
      const p = pads[Math.floor(hash(i, s, 9) * pads.length)], a = hash(i, s + 1, 9) * 6.283, d = p.r + (3 + hash(i, s + 2, 9) * 22) * u
      this.specks.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d * 0.8, big: hash(i, s + 3, 9) < 0.3, k: hash(i, s + 4, 9) })
    }
    for (const p of [...this.pads, ...this.specks]) Object.assign(p, { ox: 0, oy: 0, vx: 0, vy: 0 })
  }

  // Today's cast. A kohaku is always there and the others change with the date.
  plan() {
    const { u, zones } = this, order = KINDS.slice(1).map((k, i) => [hash(this.daySeed, i, 71), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]), cast = ['kohaku', ...order]
    const room = zones.reduce((n, z) => n + Math.min(3, ((z.r - z.l) * (z.b - z.t)) / (74 * 134 * u * u)), 0)
    const n = this.wanted ?? clamp(Math.round(0.4 + room * 0.75), 1, 6)
    return Array.from({ length: n }, (_, i) => {
      const zone = zones.length ? zones[(i + 1) % zones.length] : { l: this.open.l, r: this.open.r, t: 0, b: this.H, side: 2 }
      const len = 45 * u * [1, 0.92, 0.97, 0.82, 1.04, 0.88][i % 6] * (zones.length ? clamp((zone.r - zone.l) / (40 * u), 0.52, 1) : 0.8)
      return { i, zone, len: Math.round(len), variety: cast[i % cast.length], own: 1 + i * 1.9 }
    })
  }

  add(q, x, y, th, turn, depth) {
    const step = (q.len * TAIL_END) / 12, k = { ...q, x, y, th, bearing: th, lie: th, c: turn, w: 0, v: 0.4 * this.u, beat: q.i * 1.4, swing: 0.1, scull: 0, mode: 'rest', since: this.time, pulse: 0, push: false, depth, level: Math.round(depth * 8), lift: 0 }
    k.joints = [[x, y]]
    let a = th + Math.PI
    for (let j = 1; j <= 12; j++) { a += turn; k.joints.push([k.joints[j - 1][0] + Math.cos(a) * step, k.joints[j - 1][1] + Math.sin(a) * step]) }
    this.koi.push(k); this.pose(k)
    return k
  }

  stock() {
    this.koi = []
    for (const q of this.plan()) {
      const spot = { ...q, x: (q.zone.l + q.zone.r) / 2, y: lerp(q.zone.t, q.zone.b, [0.62, 0.36, 0.5, 0.8, 0.25][q.i % 5]), joints: [] }
      this.pick(spot)
      this.add(q, spot.goal[0], spot.goal[1], spot.lie, spot.c, this.zones.length ? 0 : 0.95)
    }
    // It opens on the picture that says what this pond is: two koi going round the moon.
    if (this.startCircle(150)) for (const k of this.circle.who) {
      const C = this.circle, a = 4.5 + C.who.indexOf(k) * Math.PI, turn = -((k.len * TAIL_END) / 12) / C.r, at = this.koi.indexOf(k)
      this.koi.splice(at, 1); const n = this.add(k, C.x + C.r * Math.cos(a), C.y + C.r * Math.sin(a), a + Math.PI / 2, turn, 0); this.koi.pop(); this.koi.splice(at, 0, n)
      C.who[C.who.indexOf(k)] = n; n.mode = 'circle'
    }
    for (let i = 0; i < 24 * 6; i++) this.step(1 / 24)
    this.rings = []
    this.nextAct = this.time + 6
  }

  // The window changed around the pond. Nothing starts over: koi swim to their new places, and any that come or go do it
  // out of sight, under the words.
  reframe(layout) {
    const old = [...this.pads, ...this.specks].map(p => [p.x + p.ox, p.y + p.oy])
    this.setLayout(layout); this.plant(); this.sprites = null
    ;[...this.pads, ...this.specks].forEach((p, i) => { if (old[i]) { p.ox = clamp(old[i][0] - p.x, -90 * this.u, 90 * this.u); p.oy = clamp(old[i][1] - p.y, -90 * this.u, 90 * this.u) } })
    const plan = this.plan(), staying = [], under = () => [lerp(this.col.l, this.col.r, 0.3 + 0.4 * this.rand()), this.H * (0.25 + 0.5 * this.rand())]
    for (const k of this.koi) {
      const q = k.guest ? null : plan.find(p => p.variety === k.variety && Math.abs(p.len - k.len) < p.len * 0.3 && !staying.includes(p))
      if (!q || k.mode === 'leave') { this.leave(k); continue }
      staying.push(q); k.zone = q.zone
      if (k.mode === 'call' || k.mode === 'eat') continue
      this.inZone(k) && k.mode === 'rest' ? this.rest(k) : this.trip(k)
    }
    for (const q of plan) if (!staying.includes(q)) this.trip(this.add(q, ...under(), q.zone.side === 0 ? Math.PI : 0, 0, 1))
    if (this.caller >= 0 && this.koi[this.caller]?.mode !== 'call') this.caller = -1
    this.actors = this.actors.filter(a => a.keeps)
    this.dirty = true
  }

  notice(x) {
    const c = this.cell, { l, r, top } = this.col, mid = (l + r) / 2, half = Math.abs(x / c - mid)
    if (this.today || half < (r - l) / 2 + 4 * this.u || Math.abs(half - (this.open.r - this.open.l) / 2) < 3 * this.u) return false
    this.reframe({ column: { left: l * c, right: r * c, top: top * c }, open: { left: (mid - half) * c, right: (mid + half) * c } })
    return true
  }

  inZone(k) { const z = k.zone; return k.x > z.l - 2 && k.x < z.r + 2 && k.y > z.t - 2 && k.y < z.b + 2 }
  leave(k) { k.mode = 'leave'; k.goal = [lerp(this.col.l, this.col.r, 0.3 + 0.4 * this.rand()), this.H * (0.25 + 0.5 * this.rand())]; k.push = true; k.pulse = this.time + 1 }

  // A place to rest: clear of the moon and of the other koi along the whole body, and not too far away.
  pick(k) {
    const z = k.zone, u = this.u, w = z.r - z.l, h = z.b - z.t, m = Math.min(k.len * 0.5, w * 0.42), v = Math.min(k.len * 0.7, h * 0.4), reach = k.len * 1.35
    let best = -Infinity
    for (let i = 0; i < 12; i++) {
      const x = lerp(z.l + m, z.r - m, this.rand()), y = lerp(z.t + v, z.b - v, this.rand()), lean = (this.rand() < 0.5 ? -1 : 1) * (0.15 + this.rand() * 0.55)
      const up = y < z.t + reach ? true : y > z.b - reach ? false : this.rand() < 0.5
      const lie = Math.min(w, h) > k.len * 1.9 ? this.rand() * 6.283 : w > h * 1.2 ? (this.rand() < 0.5 ? 0 : Math.PI) + lean * 0.6 : (up ? -1 : 1) * (Math.PI / 2) + lean
      let d = 40 * u
      for (const s of [0, 0.4, 0.8, 1.3]) {
        const bx = x - Math.cos(lie) * k.len * s, by = y - Math.sin(lie) * k.len * s
        d = Math.min(d, Math.hypot(bx - this.moonAt.x, by - this.moonAt.y) - (this.circle ? this.circle.r + 10 * u : this.moonAt.r + 6 * u), (bx - z.l + 8 * u) * 2, (z.r + 8 * u - bx) * 2, (by - z.t + 10 * u) * 2)
        for (const o of this.koi || []) if (o !== k && o.joints.length) for (const j of [0, 4, 8, 12]) d = Math.min(d, Math.hypot(bx - o.joints[j][0], by - o.joints[j][1]) - 6 * u)
      }
      const score = d - Math.max(0, Math.hypot(x - k.x, y - k.y) - 95 * u) * 0.3
      if (score > best) { best = score; k.goal = [x, y]; k.lie = lie; k.c = (lean < 0 ? 1 : -1) * (0.045 + this.rand() * 0.06) }
    }
  }

  // Under a pad, with the head and the tail showing on either side of it.
  shelter(k) {
    const z = k.zone, u = this.u
    const free = this.pads.filter(p => p.layer > 0 && p.r > 8.5 * u && p.x > z.l - 4 * u && p.x < z.r + 4 * u && p.y > z.t + 8 * u && p.y < z.b - 8 * u && p !== k.pad && !this.koi.some(o => o !== k && (o.pad === p || Math.hypot(o.joints[5][0] - p.x, o.joints[5][1] - p.y) < 20 * u)))
    if (!free.length) return false
    const p = free[Math.floor(this.rand() * free.length)], wall = p.x < z.l + k.len * 0.6 || p.x > z.r - k.len * 0.6
    // Only a way of lying that keeps the nose and the tail in the water.
    const fits = (x, y) => x > z.l - 3 * u && x < z.r + 3 * u && y > z.t + 5 * u && y < z.b - 5 * u
    for (let i = 0; i < 10; i++) {
      const lie = wall ? (this.rand() < 0.5 ? -1 : 1) * Math.PI / 2 + (this.rand() - 0.5) * 0.7 : this.rand() * 6.283, c = Math.cos(lie), s = Math.sin(lie)
      if (!fits(p.x + c * k.len * 0.62, p.y + s * k.len * 0.62) || !fits(p.x - c * k.len * 0.5, p.y - s * k.len * 0.5)) continue
      Object.assign(k, { lie, c: (this.rand() < 0.5 ? 1 : -1) * (0.03 + this.rand() * 0.06), goal: [p.x + c * k.len * 0.62, p.y + s * k.len * 0.62], pad: p })
      return true
    }
    return false
  }

  rest(k) { k.mode = 'rest'; k.since = this.time; k.bearing = k.lie ?? k.th }

  trip(k, then) { k.mode = 'trip'; k.since = this.time; k.then = then; k.push = true; k.pulse = this.time + 1; if (!then?.goal) this.pick(k); else k.goal = then.goal; if (!then?.pad) k.pad = null }

  startCircle(seconds) {
    const u = this.u
    for (const z of [...this.zones].reverse()) {
      const near = this.koi.filter(k => (k.mode === 'rest' || k.mode === 'trip') && !k.guest).sort((a, b) => Math.hypot(a.x - z.l, a.y - this.moonAt.y) - Math.hypot(b.x - z.l, b.y - this.moonAt.y)).slice(0, 2)
      const w = z.r - z.l, h = z.b - z.t, r = clamp(Math.min(w, h) / 2 - 3 * u, 0, 28 * u)
      if (near.length < 2 || r < 17 * u) continue
      const onMoon = z.side === 1, x = onMoon ? clamp(this.moonAt.x, z.l + r, z.r - r * 0.8) : (z.l + z.r) / 2, y = clamp(onMoon ? this.moonAt.y : this.H * (0.3 + 0.35 * this.rand()), z.t + r + 6 * u, z.b - r - 6 * u)
      this.circle = { x, y, r, who: near, until: this.time + seconds }
      for (const k of near) { k.mode = 'circle'; k.zone = z; k.c = -((k.len * TAIL_END) / 12) / r; k.pad = null }
      return true
    }
    return false
  }

  // ---- what a person can do to it ----

  look(x, y, isOver = false) {
    x /= this.cell; y /= this.cell
    const p = this.pointer, t = this.time, u = this.u
    this.touched = t
    if (isOver) { this.pointer = null; return }
    if (!p) { this.pointer = { x, y, at: t, still: t, sx: x, sy: y, came: t, speed: 0, turns: 0, gone: 0 }; return }
    const dx = x - p.x, dy = y - p.y, gone = Math.hypot(dx, dy), dt = Math.max(t - p.at, 1 / 60)
    p.speed = lerp(p.speed, gone / dt, 0.4)
    if (Math.hypot(x - p.sx, y - p.sy) > 3 * u) { p.sx = x; p.sy = y; p.still = t }
    if (gone > 0.5) {
      const a = Math.atan2(dy, dx)
      if (p.dir !== undefined) p.turns = (p.turns + wrap(a - p.dir)) * Math.exp(-dt * 0.35)
      p.dir = a
      // The hand presses the water down all along its way. The harder it goes, the higher the waves that leave it.
      // Water that is already churned answers less and less, so stirring for a while stays a shimmer and never a storm.
      const n = Math.min(24, Math.ceil(gone / (1.5 * u))), hard = clamp(p.speed / (260 * u), 0.12, 1) / (1 + (this.churn || 0) * 1.3)
      this.churn = Math.min(6, (this.churn || 0) + gone / (55 * u))
      for (let i = 1; i <= n; i++) this.poke(p.x + (dx * i) / n, p.y + (dy * i) / n, (0.34 * hard) / Math.sqrt(n), 1.7)
    }
    Object.assign(p, { x, y, at: t })
    if (p.speed > 330 * u && t > (this.startled ?? -9) + 3) this.startle(x, y)
    if (Math.abs(p.turns) > 11 && t > (this.whirled ?? -99) + 30) { this.whirled = t; p.turns = 0; this.director.play('whirl', { x: p.sx, y: p.sy }) }
  }

  // Koi bolt from a sudden hand and tuck themselves away, then come back to see what it was.
  startle(x, y, reach = 80 * this.u) {
    this.startled = this.time
    for (const k of this.koi) {
      const d = Math.hypot(k.joints[3][0] - x, k.joints[3][1] - y)
      if (d > reach || ['call', 'leave', 'leap', 'dart'].includes(k.mode)) continue
      this.endCircle(); k.mode = 'dart'; k.since = this.time; k.pad = null
      const away = Math.atan2(k.y - y, k.x - x), z = k.zone, cx = (z.l + z.r) / 2, cy = clamp(k.y, z.t + 40 * this.u, z.b - 40 * this.u)
      k.bearing = Math.atan2(Math.sin(away) * 1.2 + (cy - k.y) / (60 * this.u), Math.cos(away) + (cx - k.x) / (40 * this.u))
      k.v = Math.max(k.v, 15 * this.u); k.beat += 1
    }
    for (const p of this.pads) { const d = Math.hypot(p.x - x, p.y - y); if (d < 46 * this.u) { p.vx += ((p.x - x) / (d + 6)) * 7 * this.u; p.vy += ((p.y - y) / (d + 6)) * 7 * this.u } }
    for (const a of this.actors) a.scare?.(x, y)
  }

  endCircle() { if (!this.circle) return; for (const k of this.circle.who) if (k.mode === 'circle') this.rest(Object.assign(k, { lie: k.th })); this.circle = null; this.nextAct = Math.min(this.nextAct, this.time + 8) }

  drop(x, y, isStill = false) {
    x /= this.cell; y /= this.cell
    this.dirty = true; this.touched = this.time
    if (isStill) { this.rings = [{ x, y, at: this.time, still: true }]; return 'ring' }
    const u = this.u, t = this.time
    this.taps = [...(this.taps || []).filter(q => t - q.at < 3.5), { x, y, at: t }]
    if (Math.hypot(x - this.moonX, y - this.moonY) < this.moonAt.r + 1 && this.day < 0.5) { this.moonHit = t; this.moonTaps = (this.moonTaps || 0) + 1; this.rings.push({ x, y, at: t, small: true }); return this.moonTaps % 5 === 0 ? (this.director.play('rabbit'), 'rabbit') : 'moon' }
    const pad = [...this.pads].sort((a, b) => b.layer - a.layer).find(p => Math.hypot(p.x + p.ox - x, (p.y + p.oy - y) * 1.1) < p.r)
    if (pad) { pad.dip = t; pad.vy += 3 * u; this.rings.push({ x: pad.x, y: pad.y, at: t, r0: pad.r, small: true }); if (pad.flower !== undefined) pad.shut = t; for (const a of this.actors) a.tap?.(pad); return 'pad' }
    for (const a of this.actors) if (a.poke?.(x, y)) return a.name
    this.rings.push({ x, y, at: t, soft: 1 / (1 + (this.churn || 0) * 0.7) }) // quick presses churn the water too
    this.churn = Math.min(6, (this.churn || 0) + 1)
    if (this.taps.length >= 6 && this.taps.every(q => Math.hypot(q.x - x, q.y - y) < 16 * u)) { this.taps = []; this.director.play('frenzy', { x, y }); return 'frenzy' }
    this.food.push({ x, y, at: t })
    if (this.food.length > 5) this.food.shift()
    return 'food'
  }

  // ---- time ----

  step(dt) {
    this.time += dt
    const t = this.time, u = this.u
    if (this.day !== this.dayGoal) { this.day = clamp(this.day + Math.sign(this.dayGoal - this.day) * dt / 0.35, 0, 1); if (this.day === this.dayGoal || t - (this.painted || 0) > 0.08) { this.painted = t; this.paint() } }
    this.hush += ((this.typing ? 1 : 0) - this.hush) * (1 - Math.exp(-dt * (this.typing ? 0.9 : 0.35)))
    // When nobody is reading, the pond comes up a little under the words. It sinks again as soon as anyone is back.
    const wasUp = Math.round(this.rise * 8)
    this.rise = clamp(this.rise + (this.away ? dt / 9 : -dt / 0.7), 0, 1)
    if (Math.round(this.rise * 8) !== wasUp) { this.sunk = [null, new Map(), new Map(), new Map()]; this.dirty = true }
    const pace = this.pace * (1 - 0.94 * this.hush)

    if (this.circle && t > this.circle.until) this.endCircle()
    this.act(t, pace)
    this.director?.step(dt)
    this.reactToPointer(t)

    this.waitingSince = this.waiting ? this.waitingSince ?? t : undefined
    if (this.waiting && this.canCall && this.caller < 0) {
      let best = Infinity
      this.koi.forEach((k, i) => { const d = Math.min(Math.hypot(k.x - this.col.l, k.y - this.col.top), Math.hypot(k.x - this.col.r, k.y - this.col.top)); if (d < best && k.mode !== 'leave' && k.mode !== 'leap') { best = d; this.caller = i } })
      if (this.caller >= 0) { const k = this.koi[this.caller]; if (k.mode === 'circle') this.endCircle(); Object.assign(k, { mode: 'call', arrived: false, push: true, pulse: t + 1, pad: null, side: this.col.l - this.open.l < 12 * u ? 1 : this.open.r - this.col.r < 12 * u ? -1 : k.x < (this.col.l + this.col.r) / 2 ? -1 : 1 }) }
    }
    if ((!this.waiting || !this.canCall) && this.caller >= 0) { this.trip(this.koi[this.caller]); this.caller = -1 }

    for (const f of this.food) if (f.by === undefined) {
      const mid = (this.col.l + this.col.r) / 2
      let best = Infinity, who
      for (const k of this.koi) { const d = Math.hypot(f.x - k.x, f.y - k.y) * (k.variety === 'chagoi' ? 0.45 : 1) + ((f.x < mid) === (k.x < mid) ? 0 : 400 * u); if (d < best && ['rest', 'trip', 'circle', 'graze'].includes(k.mode)) { best = d; who = k } }
      if (who) { if (who.mode === 'circle') this.endCircle(); f.by = who; Object.assign(who, { mode: 'eat', crumb: f, push: true, pulse: t + 1, pad: null }) }
    }

    for (const k of this.koi) this.move(k, dt, t, pace)
    if (this.koi.some(k => k.mode === 'leave')) {
      const caller = this.koi[this.caller], traveler = this.koi[this.traveler], n = this.koi.length
      this.koi = this.koi.filter(k => !(k.mode === 'leave' && k.depth > 0.93 && k.joints.every(([x]) => x > this.col.l - 8 * u && x < this.col.r + 8 * u)))
      if (this.koi.length !== n) { this.caller = this.koi.indexOf(caller); this.traveler = this.koi.indexOf(traveler); for (const f of this.food) if (!this.koi.includes(f.by)) f.by = undefined; this.dirty = true }
    }
    for (const r of this.rings) if (!r.still && t >= r.at) this.drip(r)
    this.rings = this.rings.filter(r => r.still || t < r.at)
    this.ripple(dt)
    if (this.shore && this.today && this.shore.b !== this.today.b && t - (this.shored || 0) > 0.045) {
      const gap = this.today.b - this.shore.b
      this.shored = t; this.shore.b = Math.abs(gap) < 1 ? this.today.b : this.shore.b + gap * 0.3; this.shelve(); this.dirty = true
    }
    this.food = this.food.filter(f => t - f.at < (f.by === undefined ? 40 : 90))
    if (this.isRough || this.food.length || t - (this.moonHit ?? -9) < 2) this.dirty = true
    for (const [k, goal] of [['moonX', this.moonAt.x], ['moonY', this.moonAt.y]]) { const s = goal - this[k]; if (Math.abs(s) > 0.5) { this[k] += clamp(s * 3 * dt, -90 * u * dt, 90 * u * dt) + Math.sign(s) * Math.min(Math.abs(s), 4 * dt); this.dirty = true } else this[k] = goal }
    // Pads float: a nudge carries them a little way and they ease back.
    for (const p of [...this.pads, ...this.specks]) if (p.ox || p.oy || p.vx || p.vy) {
      p.vx += -p.ox * 1.6 * dt - p.vx * 1.9 * dt; p.vy += -p.oy * 1.6 * dt - p.vy * 1.9 * dt; p.ox += p.vx * dt; p.oy += p.vy * dt
      if (Math.abs(p.ox) > 40 * u) p.ox *= Math.exp(-dt * 6)
      if (Math.abs(p.ox) + Math.abs(p.oy) + Math.abs(p.vx) + Math.abs(p.vy) < 0.3) p.ox = p.oy = p.vx = p.vy = 0
      this.dirty = true
    }
    if (!(t - this.flowed < 0.5)) { this.flowed = t; this.dirty = true; this.water() }
  }

  // What a koi decides to do next. One of them travels at a time, and nobody does the same thing three times in a row.
  act(t, pace) {
    const busy = this.koi.some(k => !['rest', 'circle', 'graze'].includes(k.mode) && !(k.mode === 'call' && k.arrived))
    // The rest between trips is counted from when the last one ended.
    if (busy) { this.wasBusy = true; return }
    if (this.wasBusy) { this.wasBusy = false; this.nextAct = Math.max(this.nextAct, t + (14 + this.rand() * 30) / Math.max(pace, 0.1)) }
    if (t < this.nextAct || pace < 0.15 || t < this.calmUntil) return
    const free = this.koi.filter(k => k.mode === 'rest' && !(k.guest && t > k.leaveAt)), last = this.koi[this.traveler]
    const k = free.length > 1 ? free.filter(q => q !== last)[Math.floor(this.rand() * (free.length - (free.includes(last) ? 1 : 0)))] : free[0]
    this.nextAct = t + (16 + this.rand() * 30) / Math.max(pace, 0.1)
    if (!k) return
    this.traveler = this.koi.indexOf(k)
    const bag = [['wander', 3], ['shelter', 4], ['graze', 3], ['sip', 2], ['stroll', 1.5], ['follow', this.koi.length > 1 ? 1.5 : 0], ['cross', this.zones.length > 1 ? 0.8 : 0]].map(([n, w]) => [n, w * (this.lastActs.includes(n) ? 0.15 : 1)])
    let r = this.rand() * bag.reduce((s, b) => s + b[1], 0), what = bag[0][0]
    for (const [n, w] of bag) { r -= w; if (r <= 0) { what = n; break } }
    this.lastActs = [what, ...this.lastActs].slice(0, 2)
    this.done = this.done || {}; this.done[what] = (this.done[what] || 0) + 1
    if (what === 'shelter' && this.shelter(k)) return this.trip(k, { goal: k.goal, pad: k.pad })
    if (what === 'graze') {
      const z = k.zone, p = this.pads.filter(p => p.r > 8 * this.u && p.x > z.l && p.x < z.r && p.y > z.t + 10 * this.u && p.y < z.b - 10 * this.u)
      if (p.length) { const q = p[Math.floor(this.rand() * p.length)], a = q.x < (z.l + z.r) / 2 ? (this.rand() - 0.5) * 2 : Math.PI + (this.rand() - 0.5) * 2; k.lie = a + Math.PI; return this.trip(k, { goal: [clamp(q.x + Math.cos(a) * (q.r + 1.5 * this.u), z.l, z.r), clamp(q.y + Math.sin(a) * (q.r + 1.5 * this.u), z.t + 5 * this.u, z.b - 5 * this.u)], pad: q, act: 'graze' }) }
    }
    if (what === 'sip') { k.sips = 2 + Math.floor(this.rand() * 3); k.sipAt = t + 1.5; return }
    // Every so often one goes up between the chat and the panel, and comes back down.
    if (what === 'stroll' && this.lane && k.zone.side === 1) { this.pick(k); return this.trip(k, { goal: k.goal, via: [(this.lane.l + this.lane.r) / 2, this.lane.t + (24 + this.rand() * 30) * this.u] }) }
    if (what === 'stroll') { this.pick(k); const last = k.goal; this.pick(k); return this.trip(k, { goal: k.goal, via: last }) }
    if (what === 'follow') { const o = free.filter(q => q !== k && q.zone.side === k.zone.side)[0]; this.trip(k); if (o) Object.assign(o, { mode: 'follow', since: t, lead: k, pad: null }); return }
    if (what === 'cross') k.zone = this.zones.find(z => z.side !== k.zone.side) || k.zone
    this.trip(k)
  }

  // Koi notice a pointer. Rest it on the water and one comes to see. Move it slowly and one may trail after it.
  reactToPointer(t) {
    const p = this.pointer, u = this.u
    if (!p) return
    if (t - p.at > 0.12) p.speed *= 0.8
    if (t - p.at > 25) { this.pointer = null; return }
    if (t < (this.sated ?? 0) || this.typing) return
    const isStill = t - p.still > 1.6, isSlow = p.speed < 90 * u && t - p.came > 2.5
    if (!isStill && !isSlow) return
    let best = 88 * u, who
    for (const k of this.koi) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < best && (k.mode === 'rest' || k.mode === 'graze')) { best = d; who = k } }
    if (!who || this.koi.some(k => k.mode === 'visit')) return
    Object.assign(who, { mode: 'visit', since: t, push: true, pulse: t + 1, pad: null, nibble: 0 })
  }

  move(k, dt, t, pace) {
    const u = this.u, mid = k.joints[4]
    const under = this.flats.reduce((m, f, i) => Math.max(m, smooth(f.l - 9 * u * (i ? 1 : this.q[0]), f.l + 5 * u * (i ? 1 : this.q[0]), mid[0]) * (1 - smooth(f.r - 5 * u * this.q[1], f.r + 9 * u * this.q[1], mid[0])) * (i ? 1 - smooth(f.b - 5 * u, f.b + 5 * u, mid[1]) : 1)), 0)
    const inside = Math.min(mid[0] - this.col.l, this.col.r - mid[0]), hurry = k.depth > 0.85 && this.depth > 0.9 && this.rise < 0.2 ? 1 + 1.6 * smooth(12 * u, 50 * u, inside) : 1
    const cruise = 4.6 * u * pace, resting = ['rest', 'circle', 'graze'].includes(k.mode)
    let thrust = 0, sink = this.zones.length ? (this.isRaining ? 0.3 : 0) : lerp(0.95, 0.3, this.rise), most = 0.1 * pace, slow = 0.28, drift = 0.35 * u * pace
    const go = (gx, gy, speed) => {
      // Pulse and glide: a beat or two of the tail, then a straight-bodied coast while the speed runs down.
      if (t > k.pulse) { k.push = !k.push; k.pulse = t + (k.push ? 0.9 + this.rand() * 1.1 : 1.6 + this.rand() * 2) / Math.max(pace, 0.3) }
      k.bearing = Math.atan2(gy - k.y, gx - k.x)
      thrust = k.push ? speed * 1.35 * hurry : 0
      most = 0.27 * Math.max(pace, 0.2)
    }
    if (k.mode === 'call') {
      const room = k.side < 0 ? this.col.l - this.open.l : this.open.r - this.col.r, off = room < 34 * u ? 4 * u : 24 * u
      const gx = k.side < 0 ? this.col.l - off : this.col.r + off, gy = this.col.top + 5 * u, d = Math.hypot(gx - k.x, gy - k.y)
      sink = 0
      if (!k.arrived) {
        go(gx, gy, (9 * this.pace * smooth(-6 * u, 30 * u, d) + 1) * u); most = 0.5
        if (d < 5 * u) { k.arrived = true; this.rings.push({ x: k.x, y: k.y, at: t }) }
      } else { k.bearing = Math.atan2(this.col.top + 12 * u - k.y, (this.col.l + this.col.r) / 2 - k.x); most = 0.24; slow = 1.4; drift = 0 }
    } else if (k.mode === 'eat') {
      const f = k.crumb, d = Math.hypot(f.x - k.x, f.y - k.y)
      sink = 0
      go(f.x, f.y, (5.4 * Math.max(pace, 0.1) * smooth(-10 * u, 24 * u, d) + Math.min(pace, 1)) * u); most = 0.3
      if (d < 2.6 * u || !this.food.includes(f)) { if (d < 2.6 * u) this.rings.push({ x: f.x, y: f.y, at: t, small: true }); this.food = this.food.filter(o => o !== f); this.trip(k) }
    } else if (k.mode === 'leave') { go(k.goal[0], k.goal[1], cruise * 1.5); sink = under > 0.5 || !this.zones.length ? 1 : 0 // it fades where the calm water covers it, not before
    } else if (k.mode === 'trip') {
      if (k.then?.via) { go(k.then.via[0], k.then.via[1], cruise); if (Math.hypot(k.then.via[0] - k.x, k.then.via[1] - k.y) < 14 * u) k.then = { goal: k.goal } }
      else {
        const d = Math.hypot(k.goal[0] - k.x, k.goal[1] - k.y), near = k.then?.act ? 4 : k.then?.pad ? 5 : 8
        go(k.goal[0], k.goal[1], cruise * (k.then?.act ? smooth(-8 * u, 16 * u, d) : 1))
        if (d < near * u || t - k.since > 80 / Math.max(pace, 0.25)) { // no trip lasts for ever
          if (k.then?.act === 'graze') Object.assign(k, { mode: 'graze', since: t, stay: 12 + this.rand() * 16, nibble: t + 1 }); else this.rest(k) }
      }
    } else if (k.mode === 'follow') {
      const lead = k.lead, tail = lead.joints[12]
      if (lead.mode !== 'trip' || !this.koi.includes(lead) || t - k.since > 90) this.rest(Object.assign(k, { lie: k.th }))
      else go(tail[0], tail[1], cruise * clamp(Math.hypot(tail[0] - k.x, tail[1] - k.y) / (14 * u), 0.3, 1.25))
    } else if (k.mode === 'visit') {
      const p = this.pointer, d = p ? Math.hypot(p.x - k.x, p.y - k.y) : 0
      if (!p || t - k.since > 18 || p.speed > 300 * u) { this.sated = t + 45; this.trip(k) }
      else { go(p.x, p.y, 5.2 * u * Math.max(pace, 0.2) * smooth(4 * u, 26 * u, d)); most = 0.36; if (d < 7 * u && t > (k.nibble || 0)) { k.nibble = t + 1.6 + this.rand() * 1.6; this.rings.push({ x: k.x + Math.cos(k.th) * 2, y: k.y + Math.sin(k.th) * 2, at: t, small: true, tiny: true }) } }
    } else if (k.mode === 'dart') {
      const age = t - k.since
      sink = age < 6 ? 0.6 : 0; most = 1.5; slow = 0.9; drift = 1.2 * u
      if (age < 0.7) thrust = 17 * u
      if (age > 7) this.trip(k)
    } else if (k.mode === 'leap') {
      const T = (t - k.since) / 1.25
      k.lift = Math.max(0, 4 * T * (1 - T)); drift = 9 * u; slow = 3; most = 0.05; this.dirty = true
      if (T >= 1) { k.lift = 0; const n = k.joints[3]; this.rings.push({ x: n[0], y: n[1], at: t }, { x: n[0] + 2, y: n[1] + 1, at: t + 0.4, small: true }); this.splash = { x: n[0], y: n[1], at: t }; for (const p of this.pads) if (Math.hypot(p.x - n[0], p.y - n[1]) < 34 * u) p.vy += (p.y > n[1] ? 1 : -1) * 4 * u; this.trip(k) }
    } else if (k.mode === 'circle') {
      const R = this.circle
      if (!R) this.rest(k)
      else {
        const a = Math.atan2(k.y - R.y, k.x - R.x), away = Math.hypot(k.x - R.x, k.y - R.y), off = (away - R.r) / R.r, list = R.who.filter(q => q.mode === 'circle'), n = list.indexOf(k), first = list[0], lag = n > 0 ? wrap(Math.atan2(first.y - R.y, first.x - R.x) + (n * 6.283) / list.length - a) : 0
        k.bearing = a + Math.PI / 2 + clamp(off * 2.4, -0.8, 1.35)
        if (off > 0.5) { go(k.x + Math.cos(k.bearing) * 9, k.y + Math.sin(k.bearing) * 9, cruise); resting && (most = 0.3) }
        else { drift = R.r * 0.024 * pace * clamp(1 + lag * 1.2, 0.3, 2.2); most = 0.2 * pace }
      }
    } else if (k.mode === 'graze') {
      k.bearing = k.lie; most = 0.16 * pace; drift = 0
      k.x += Math.cos(k.th) * Math.cos(t * 2.1 + k.i) * 0.5 * u * dt * pace; k.y += Math.sin(k.th) * Math.cos(t * 2.1 + k.i) * 0.5 * u * dt * pace
      if (t > k.nibble) { k.nibble = t + 2.6 + this.rand() * 3; this.rings.push({ x: k.x, y: k.y, at: t, small: true, tiny: true }); if (k.pad) { k.pad.vx += Math.cos(k.th) * 1.6 * u; k.pad.vy += Math.sin(k.th) * 1.6 * u } }
      if (t - k.since > k.stay) this.trip(k)
    } else if (k.sips && t > k.sipAt) { k.sips--; k.sipAt = t + 1.8 + this.rand() * 1.6; this.rings.push({ x: k.x + Math.cos(k.th), y: k.y + Math.sin(k.th), at: t, small: true, tiny: true }) }
    if (k.guest && t > k.leaveAt && k.mode === 'rest') this.leave(k)

    if (this.zones.length && !['call', 'leap'].includes(k.mode)) sink = Math.max(sink, under * (1 - 0.6 * this.rise))
    let ax = Math.cos(k.bearing), ay = Math.sin(k.bearing)
    // Koi never cut through each other: they steer apart, and where they must cross one passes below.
    const n = this.koi.indexOf(k)
    for (const o of this.koi) {
      if (o === k || (k.mode === 'circle' && o.mode === 'circle') || (k.mode === 'follow' && k.lead === o)) continue
      const om = o.joints[4], dx = mid[0] - om[0], dy = mid[1] - om[1], d = Math.hypot(dx, dy) || 1, reach = (k.len + o.len) * 0.6
      if (d >= reach) continue
      const shove = (1 - d / reach) * (resting ? 0.4 : 1.3)
      ax += (dx / d) * shove; ay += (dy / d) * shove
      if (d < reach * 0.8 && !resting && !['call', 'leap'].includes(k.mode) && (['rest', 'call', 'circle', 'graze'].includes(o.mode) || n > this.koi.indexOf(o))) sink = Math.max(sink, 0.6)
    }
    // At rest it still drifts a little, so it turns back before it leaves its own stretch of water.
    if (resting && k.mode === 'rest' && this.zones.length) { const z = k.zone; ax += (smooth(z.l + 5 * u, z.l - 7 * u, k.x) - smooth(z.r - 5 * u, z.r + 7 * u, k.x)) * 1.8; ay += (smooth(z.t + 8 * u, z.t - 4 * u, k.y) - smooth(z.b - 4 * u, z.b + 6 * u, k.y)) * 1.8 }
    const edge = k.len * 0.45
    ax += (smooth(edge, 0, k.x) - smooth(this.W - edge, this.W, k.x)) * 2.2; ay += (smooth(edge, 0, k.y) - smooth(this.H - edge, this.H, k.y)) * 2.2
    const c = Math.cos(k.th), s = Math.sin(k.th), err = Math.atan2(c * ay - s * ax, c * ax + s * ay)
    k.w += (clamp(err * (k.mode === 'dart' ? 3 : 0.8), -most, most) - k.w) * (1 - Math.exp(-dt * (k.mode === 'dart' ? 7 : 1.4)))
    k.th += k.w * dt
    if (thrust) k.v += (thrust * Math.max(0.25, Math.cos(err)) - k.v) * (1 - Math.exp(-dt * (k.mode === 'dart' ? 6 : 0.8)))
    else k.v += (drift - k.v) * (1 - Math.exp(-dt * slow))
    k.x += Math.cos(k.th) * k.v * dt; k.y += Math.sin(k.th) * k.v * dt
    k.beat += dt * 6.283 * (k.mode === 'dart' && t - k.since < 1.2 ? 2.2 : thrust ? 0.75 : 0.16) * Math.max(pace, 0.12)
    k.swing += ((thrust ? 0.85 : 0.12) - k.swing) * (1 - Math.exp(-dt * (thrust ? 2.2 : 1.1)))
    k.scull = Math.sin(t * 1.25 * Math.max(pace, 0.15) + k.i * 2.1) * (thrust ? 0.3 : 1)
    k.depth += (sink - k.depth) * (1 - Math.exp(-dt * (k.mode === 'dart' ? 1.6 : sink < k.depth ? 1.2 : 0.55)))
    // The body follows the head and only bends so far. At rest it eases into a lazy curve of its own.
    const step = (k.len * TAIL_END) / 12, ease = resting ? 1 - Math.exp(-dt * 0.3 * Math.max(pace, 0.1)) : 0
    k.joints[0] = [k.x, k.y]
    let pa = k.th + Math.PI
    for (let j = 1; j <= 12; j++) {
      const p = k.joints[j - 1], q = k.joints[j], lim = j < 3 ? 0.08 : 0.22
      let da = clamp(wrap(Math.atan2(q[1] - p[1], q[0] - p[0]) - pa), -lim, lim)
      da += (clamp(k.c, -lim, lim) - da) * ease; pa += da
      k.joints[j] = [p[0] + Math.cos(pa) * step, p[1] + Math.sin(pa) * step]
    }
    // Passing under a pad rocks it.
    if (k.v > 2.4 * u && k.depth < 0.8) for (const p of this.pads) if (Math.hypot(p.x + p.ox - k.x, p.y + p.oy - k.y) < p.r * 0.8) { p.vx += Math.cos(k.th) * k.v * 0.22 * dt; p.vy += Math.sin(k.th) * k.v * 0.22 * dt }
    const want = k.depth * 8
    if (want > k.level + 0.7 && k.level < 8) { k.level++; this.dirty = true } else if (want < k.level - 0.7 && k.level > 0) { k.level--; this.dirty = true }
    this.pose(k)
  }

  // A koi is drawn the way a sprite is: one pose, held still, and redrawn only once some part of it has moved about two
  // pixels. Without this its edges boil, because every tiny turn cuts the whole outline again.
  pose(k) {
    let h = k.hold, isNew = false
    const beat = Math.round((k.beat * 8) / 6.283), fins = Math.round(k.scull * 1.5) / 1.5
    let bent = h ? 0 : 99
    if (h) for (const j of [3, 6, 9, 12]) bent = Math.max(bent, Math.hypot(k.joints[j][0] - k.x - h.rest[j][0], k.joints[j][1] - k.y - h.rest[j][1]))
    if (bent >= k.len * 0.045 || (beat !== h.beat && k.swing > 0.2) || Math.abs(fins - h.fins) > 0.5) {
      const rest = k.joints.map(([x, y]) => [x - k.x, y - k.y])
      h = k.hold = { ...h, rest, spine: sway(rest, k.len, (beat / 8) * 6.283, k.swing), beat, fins, flare: Math.round(clamp(k.w * 3.2, -1, 1) * 2) / 2 }
      isNew = true
    }
    const moved = h.x === undefined ? 9 : Math.hypot(k.x - h.x, k.y - h.y)
    if (moved >= 1 || isNew) {
      if (moved >= 0.8) { h.x = Math.round(k.x); h.y = Math.round(k.y) }
      h.fish = { joints: h.spine.map(([x, y]) => [x + h.x + 0.5, y + h.y + 0.5]), len: k.len, variety: k.variety, own: k.own, scull: h.fins, flare: h.flare }
      this.dirty = true
    }
  }

  // ---- drawing: every value below is decided once per art pixel, on one grid ----

  draw() {
    const { W, H, px, tone, band } = this
    this.dirty = false
    for (let i = 0; i < W * H; i++) px[i] = this.waterRgb[tone[i]]
    this.reflect()
    for (const a of this.actors) a.under?.(this)
    for (const k of [...this.koi].sort((a, b) => a.lift - b.lift || b.depth - a.depth)) {
      const up = Math.round(k.lift * 9 * this.u), fall = Math.round((7 - k.level * 0.55) * this.u) + up, side = Math.round(fall * 0.7), rgb = this.koiRgb[k.level]
      const n = drawKoi(up ? { ...k.hold.fish, len: k.len * (1 + k.lift * 0.1) } : k.hold.fish, DOTS)
      if (k.level < 7) for (let i = 0; i < n; i += 3) if (CASTS[DOTS[i + 2]]) this.shade(DOTS[i] + side, DOTS[i + 1] + fall - up)
      for (let i = 0; i < n; i += 3) this.set(DOTS[i], DOTS[i + 1] - up, rgb[DOTS[i + 2]])
    }
    for (const f of this.food) { const x = Math.round(f.x), y = Math.round(f.y), c = pack(mix(this.pal.goldShade, this.pal.water[0], f.by === undefined ? Math.round(smooth(35, 39.5, this.time - f.at) * 5) / 5 : 0)); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) this.set(x + dx, y + dy, c) }
    this.surface()
    this.floaters()
    for (const a of this.actors) a.over?.(this)
    // Last, the calm water under the words, and the line along its sides.
    const d = lerp(this.depth, Math.min(this.depth, 0.5), Math.round(this.rise * 8) / 8), to = [null, null, this.pal.rim, this.pal.veil]
    for (let i = 0; i < W * H; i++) {
      const b = band[i]
      if (!b) continue
      let c = this.sunk[b].get(px[i])
      if (c === undefined) { const v = px[i]; c = pack(mix([v & 255, (v >> 8) & 255, (v >> 16) & 255], to[b], d)); this.sunk[b].set(v, c) }
      px[i] = c
    }
    const k = this.koi[this.caller]
    if (k && k.mode === 'call' && !this.zones.length) { const n = drawKoi(k.hold.fish, DOTS), rgb = this.koiRgb[k.level]; for (let i = 0; i < n; i += 3) if (DOTS[i] < this.col.l - 1 || DOTS[i] > this.col.r + 1) this.set(DOTS[i], DOTS[i + 1], rgb[DOTS[i + 2]]) }
    return px
  }

  setDepth(d) { this.depth = d; this.sunk = [null, new Map(), new Map(), new Map()]; this.dirty = true }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.W && y < this.H) this.px[y * this.W + x] = c }
  shade(x, y) { if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const i = y * this.W + x; this.px[i] = this.shadeRgb[this.tone[i]] }
  // Draws a sprite with its middle at x, y.
  stamp(rows, x, y, flip = false, swap) {
    const h = rows.length, w = rows[0].length, x0 = Math.round(x) - (w >> 1), y0 = Math.round(y) - (h >> 1)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = rows[j][flip ? w - 1 - i : i]; if (c !== '.') this.set(x0 + i, y0 + j, this.inkRgb[swap?.[c] ?? c]) }
  }
  cast(rows, x, y, dx, dy, flip = false) {
    const h = rows.length, w = rows[0].length, x0 = Math.round(x) - (w >> 1) + dx, y0 = Math.round(y) - (h >> 1) + dy
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (rows[j][flip ? w - 1 - i : i] !== '.') this.shade(x0 + i, y0 + j)
  }

  // The sky on the water, in short level runs of pixels: long banks of cloud that drift with the wind.
  water() {
    const { W, H, tone, u } = this
    this.blown = (this.blown || 0) + this.wind * 0.5
    for (let y = 0; y < H; y++) {
      const jog = Math.floor(hash(y, 9, 21) * 4), qy = y / u
      for (let x = 0; x < W; x++) {
        const qx = (Math.floor((x + jog) / 3) * 3) / u - this.blown + this.daySeed * 7 % 400
        const n = 0.56 * vnoise(qx * 0.0135, qy * 0.034 + 2, 21) + 0.3 * vnoise(qx * 0.036 + 7, qy * 0.085 + 3, 22) + 0.14 * vnoise(qx * 0.1, qy * 0.21, 23)
        tone[y * W + x] = n > 0.665 ? 3 : n > 0.6 ? 2 : n > 0.535 ? 1 : 0
      }
    }
  }

  // The moon lies on the open water beside the words, at tonight's phase, and trails off in a few level strokes.
  reflect() {
    const { W, H, u } = this
    if (this.day > 0.98) return
    const { r } = this.moonAt, cx = Math.round(this.moonX), cy = Math.round(this.moonY), dawn = this.pal.water[0], hit = this.time - (this.moonHit ?? -9)
    const full = pack(mix(this.pal.sky, dawn, this.day)), dim = pack(mix(this.pal.skyDim, dawn, this.day)), bend = Math.cos(this.moon * 6.283), hare = this.rabbit || (Math.abs(this.moon - 0.5) < 0.035 && r >= 9)
    for (let y = -r; y < r; y++) {
      let slip = y > r * 0.45 ? [0, 1, -1, 1][(y + 40) & 3] : 0
      if (hit < 2) slip += Math.round(Math.sin(y * 0.9 - hit * 9) * 2.4 * u * (1 - hit / 2)) // tapped, it comes apart in the water and gathers again
      if (y > r * 0.45 && (y + 40) % 4 === 2) continue
      for (let x = -r; x < r; x++) {
        if (Math.hypot(x + 0.5, y + 0.5) >= r) continue
        const half = Math.sqrt(r * r - (y + 0.5) ** 2)
        if (!this.rabbit && (this.moon < 0.5 ? x + 0.5 < half * bend : x + 0.5 > -half * bend)) continue
        const mark = hare ? RABBIT[Math.floor(((y + r) / (2 * r)) * 20)]?.[Math.floor(((x + r) / (2 * r)) * 22)] === 'd' : vnoise((x / u) * 0.26 + 9, (y / u) * 0.26 + 4, 35) > 0.6
        this.set(cx + x + slip, cy + y, mark || y > r * 0.6 ? dim : full)
      }
    }
    for (const [y, a, b] of [[1.18, -0.5, 0.42], [1.42, -0.2, 0.5], [1.66, -0.24, 0.1]]) for (let x = Math.round(a * r); x < b * r; x++) this.set(cx + x, cy + Math.round(y * r), dim)
    if (this.day < 0.5) for (let i = 0; i < 12; i++) { const x = Math.floor(hash(i, 1, 41) * W), y = Math.floor(hash(i, 2, 41) * H); if (this.tone[y * W + x] === 0) this.set(x, y, hash(i, 3, 41) < 0.4 ? dim : this.waterRgb[4]) }
  }

  ring(x, y, R, left) {
    for (let j = Math.max(0, Math.floor(y - R - 1)); j <= Math.min(this.H - 1, y + R + 1); j++) for (let i = Math.max(0, Math.floor(x - R - 1)); i <= Math.min(this.W - 1, x + R + 1); i++) if (Math.abs(Math.hypot(i + 0.5 - x, j + 0.5 - y) - R) < 0.55 && bayer(i, j) < left) this.px[j * this.W + i] = this.rippleRgb
  }
  // ---- the surface: one sheet of water that everything touches ----

  // Press the water down (or let something drop on it) at x, y. Waves leave it in every direction by themselves.
  poke(x, y, how, wide = 2) {
    const { W, H, high } = this, r = wide * this.u, n = Math.ceil(r * 2.4)
    for (let j = Math.max(1, Math.floor(y) - n); j <= Math.min(H - 2, Math.floor(y) + n); j++) for (let i = Math.max(1, Math.floor(x) - n); i <= Math.min(W - 2, Math.floor(x) + n); i++) { const d = Math.hypot(i + 0.5 - x, j + 0.5 - y) / r; if (d < 2.4) high[j * W + i] -= how * Math.exp(-d * d) }
    this.isRough = true; this.stirred = this.time
  }

  drip(r) {
    if (r.r0) { for (let i = 0; i < 18; i++) { const a = i * 0.349; this.poke(r.x + Math.cos(a) * (r.r0 + 1), r.y + Math.sin(a) * (r.r0 + 1), 0.16, 1.4) } return } // a pad dips, and the wave leaves its rim
    this.poke(r.x, r.y, (r.tiny ? 0.34 : r.small ? 0.65 : 1.2) * (r.soft ?? 1), r.tiny ? 1.3 : r.small ? 1.9 : 2.5)
  }

  // Waves run outward, cross, pass through each other and die away. Pads ride them a little and take some of their force.
  ripple(dt) {
    this.churn = Math.max(0, (this.churn || 0) - dt * 0.55)
    if (!this.isRough) return
    const { W, H, high, rush, u, isOpen } = this, n = 2, s = dt / n, c = Math.min(14.5 * u, 0.62 / s), pull = c * c * s, keep = Math.exp(-s * 1.05)
    let most = 0
    for (let k = 0; k < n; k++) {
      for (let y = 1; y < H - 1; y++) for (let i = y * W + 1, e = y * W + W - 1; i < e; i++) { if (!isOpen[i]) continue; const a = high[i]; rush[i] = (rush[i] + ((isOpen[i - 1] ? high[i - 1] : a) + (isOpen[i + 1] ? high[i + 1] : a) + (isOpen[i - W] ? high[i - W] : a) + (isOpen[i + W] ? high[i + W] : a) - 4 * a) * pull) * keep }
      for (let i = W; i < W * (H - 1); i++) { const a = high[i] = (high[i] + rush[i] * s) * 0.9965; if (a > most) most = a }
    }
    for (const p of this.pads) { const x = Math.round(p.x + p.ox), y = Math.round(p.y + p.oy); if (x < 3 || y < 3 || x > W - 4 || y > H - 4) continue; const i = y * W + x; p.vx -= (high[i + 2] - high[i - 2]) * 42 * u * dt; p.vy -= (high[i + 2 * W] - high[i - 2 * W]) * 42 * u * dt }
    if (most < 0.004 && this.time - this.stirred > 1.5) { high.fill(0); rush.fill(0); this.isRough = false; this.dirty = true }
  }

  // Light comes from the upper left, so the near side of each wave shines and the far side is dark, and whatever lies under it
  // is bent by a pixel.
  surface() {
    for (const g of this.rings) if (g.still) this.ring(g.x, g.y, 6 * this.u, 1)
    if (!this.isRough) return
    const { W, H, px, below, high, lit, pal, isOpen } = this, A = 0.02, B = 0.06, C = 0.11, day = this.day, mixes = { 1: [pal.ripple, lerp(0.34, 0.2, day)], 2: [pal.ripple, lerp(0.64, 0.42, day)], '-1': [pal.shade, 0.2], '-2': [pal.shade, lerp(0.5, 0.36, day)] }
    below.set(px)
    for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
      if (!isOpen[i]) continue
      const isAtSide = !(isOpen[i - 1] && isOpen[i + 1] && isOpen[i - W] && isOpen[i + W]), a = high[i]
      const gx = (isOpen[i + 1] ? high[i + 1] : a) - (isOpen[i - 1] ? high[i - 1] : a), gy = (isOpen[i + W] ? high[i + W] : a) - (isOpen[i - W] ? high[i - W] : a), s = isAtSide && a > 0.035 ? (a > 0.09 ? 1 : A * 1.5) : gx + gy
      if (s < A && s > -A) continue
      let j = i
      if (gx > C) j--; else if (gx < -C) j++
      if (gy > C) j -= W; else if (gy < -C) j += W
      const c = below[j], level = s > B ? 2 : s > A ? 1 : s < -B ? -2 : -1, key = c * 5 + level + 2
      let v = lit.get(key)
      if (v === undefined) { const [to, t] = mixes[level]; v = pack(mix([c & 255, (c >> 8) & 255, (c >> 16) & 255], to, t)); lit.set(key, v) }
      px[i] = v
    }
    const t = this.time, u = this.u, q = this.splash
    if (q && t - q.at < 0.7) { const a = (t - q.at) / 0.7; for (let i = 0; i < 9; i++) { const b = i * 0.7 + 0.3, d = (4 + a * 11) * u; this.set(Math.round(q.x + Math.cos(b) * d), Math.round(q.y + Math.sin(b) * d - Math.sin(a * 3.14) * 7 * u), this.inkRgb.n) } }
  }

  floaters() {
    const t = this.time, sway = 1 + this.wind
    this.specks.forEach((s, i) => {
      const x = Math.round(s.x + s.ox + 2.5 * sway * Math.sin(t * 0.031 + i)), y = Math.round(s.y + s.oy + 2 * Math.sin(t * 0.027 + i * 1.3)), c = this.padRgb[s.k < 0.5 ? 1 : 2]
      this.set(x, y, c.base); this.set(x + 1, y, c.light)
      if (s.big) { this.set(x, y + 1, c.dark); this.set(x + 1, y + 1, c.base) }
    })
    if (!this.sprites) this.sprites = this.pads.map(q => this.padSprite(q))
    const at = (q, i) => { q.cx = Math.round(q.x + q.ox + 1.6 * sway * Math.sin(t * 0.05 + i * 1.7)); q.cy = Math.round(q.y + q.oy + 1.3 * Math.sin(t * 0.043 + i * 2.9)) + (t - (q.dip ?? -9) < 0.28 ? 1 : 0) }
    this.pads.forEach(at)
    const each = f => [0, 1, 2].forEach(layer => this.pads.forEach((q, i) => q.layer === layer && f(this.sprites[i], q)))
    each(({ dots }, q) => { if (q.layer > 0) for (let i = 0; i < dots.length; i += 3) this.shade(q.cx + dots[i] + 2, q.cy + dots[i + 1] + 3) })
    each(({ dots }, q) => {
      for (let i = 0; i < dots.length; i += 3) this.set(q.cx + dots[i], q.cy + dots[i + 1], dots[i + 2])
      if (q.flower === undefined) return
      // The open lilies are awake by day and the cups by night, and a tap shuts either for a while.
      const isAwake = (q.flower === 0) === (this.day > 0.5) || q.flower === 0, art = LOTUS[t - (q.shut ?? -99) < 9 ? 2 : isAwake ? q.flower : 2], x0 = -Math.round(q.r * 0.22) - (art[0].length >> 1), y0 = -Math.round(q.r * 0.12) - (art.length >> 1)
      for (let j = 0; j < art.length; j++) for (let i = 0; i < art[0].length; i++) if (art[j][i] !== '.') this.set(q.cx + x0 + i, q.cy + y0 + j, this.lotusRgb[art[j][i]])
    })
  }

  // One pad: an uneven round leaf with a slit, light on the near rim, and a few veins that all start at the slit.
  padSprite(p) {
    const c = this.padRgb[p.layer], r = p.r, dots = [], seen = new Map(), hub = [Math.cos(p.notch) * r * 0.06, Math.sin(p.notch) * r * 0.06]
    for (let y = -Math.ceil(r) - 2; y <= r + 2; y++) for (let x = -Math.ceil(r) - 2; x <= r + 2; x++) {
      const ux = x + 0.5, uy = (y + 0.5) * 1.12, d = Math.hypot(ux, uy), a = Math.atan2(uy, ux)
      const edge = r * (0.98 + 0.05 * Math.sin(a * 2 + p.k * 9) + 0.035 * Math.sin(a * 3 + p.k * 21) + 0.02 * Math.sin(a * 7 + p.k * 4))
      if (d > edge) continue
      const da = wrap(a - p.notch)
      if (d > r * 0.1 && Math.abs(da + 0.05 * Math.sin(d * 0.5)) < 0.15 + 0.12 * p.k) continue
      const facing = (ux * -0.55 + uy * -0.835) / (d || 1)
      let col = c.base
      if (d > edge - 1.25) col = facing > 0.1 ? c.rim : c.dark
      else if (facing > 0.25 && d > r * 0.3 && d < r * 0.76) col = c.light
      if (this.snowy && facing > -0.15 && d > r * 0.34 && vnoise(x * 0.3, y * 0.3, Math.round(p.k * 99)) > 0.92 - 0.5 * this.snowy) col = this.inkRgb.n
      seen.set(x + ',' + y, dots.length); dots.push(x, y, col)
    }
    if (r >= 11 * this.u) for (const v of [-1.9, -0.75, 0.55, 1.75]) {
      const va = p.notch + Math.PI + v + (p.k - 0.5) * 0.4, n = Math.ceil(r * (0.72 + 0.1 * Math.sin(v * 5)))
      for (let i = 1; i <= n; i++) { const at = seen.get(Math.round(hub[0] + Math.cos(va) * i) + ',' + Math.round(hub[1] + Math.sin(va) * i)); if (at !== undefined && dots[at + 2] !== this.inkRgb.n) dots[at + 2] = c.dark }
    }
    return { dots: Float64Array.from(dots) }
  }
}

// How far through its cycle the moon is: 0 new, 0.5 full.
export function moonPhase(date) { const p = ((date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853) % 1; return p < 0 ? p + 1 : p }
