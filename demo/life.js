// Everything that happens to the pond besides the koi's own habits. One thing takes the stage at a time, each kind comes
// round at its own pace, and the season, the hour and the moon decide what can come at all. Nothing counts what was missed.
import { SPRITES as S, turned } from './sprites.js'
import { smooth, clamp, lerp, TAIL_END } from './koi.js'
import { pack, mix, rgbOf, vnoise, hash, bayer } from './pond.js'

const TAU = 6.283
const quarter = a => ((Math.round((a + Math.PI / 2) / (Math.PI / 2)) % 4) + 4) % 4 // the drawings face up

// name: how many minutes between visits, when it can come, and what to say about it.
export const MOMENTS = {
  circle: { every: 15, say: 'Two koi go round the moon together.' },
  company: { every: 17, say: 'The koi fall into a line and swim one lap together.' },
  swell: { every: 3, isQuiet: true, isResident: true, say: 'A long, low wave rolls in, touches the edge and slides back.' },
  bubbles: { every: 11, say: 'A few bubbles rise from under a pad.' },
  root: { every: 21, say: 'A koi noses along the bottom and stirs up a little silt.' },
  fry: { every: 26, say: 'A school of fry slips through.' },
  strider: { every: 29, warm: true, isResident: true, say: 'Water striders skate at the edge.' },
  frog: { every: 38, warm: true, isResident: true, say: 'A frog has moved in. Click it and it leaves with a splash.' },
  dragonfly: { every: 34, warm: true, day: true, say: 'A dragonfly picks a perch.' },
  moth: { every: 36, night: true, say: 'A moth takes the reflection for the real moon.' },
  star: { every: 48, night: true, say: 'A shooting star crosses the water.' },
  breeze: { every: 44, say: 'A breeze pushes the pads around.' },
  turtle: { every: 75, warm: true, say: 'A turtle paddles through.' },
  rain: { every: 110, say: 'It rains for a minute or two.' },
  petals: { every: 50, months: [2, 3, 4], say: 'Cherry petals drift across.' },
  leaves: { every: 50, months: [8, 9, 10], say: 'Maple leaves drift across.' },
  snow: { every: 90, months: [11, 0, 1], say: 'It snows, and the pads keep some of it.' },
  fireflies: { every: 60, months: [5, 6], night: true, say: 'Fireflies come out.' },
  leap: { every: 230, say: 'A koi jumps clear of the water.' },
  gold: { every: 420, say: 'A golden koi visits. It comes about once a day.' },
  heron: { every: 900, say: 'A heron’s shadow passes, and every koi hides under a pad.' },
  duck: { every: 2100, say: 'A rubber duck floats by. Explain your bug to it, or click it.' },
  boat: { every: 2600, say: 'Someone upstream folded a paper boat.' },
  old: { every: 3000, late: true, say: 'Something very large passes, deep down.' },
  // These never come by chance. They always answer the same thing.
  whirl: { hidden: 'Draw circles on the water', say: 'Stir the water and the koi swim round with you.' },
  frenzy: { hidden: 'Click the same spot six times, quickly', say: 'Every koi in the pond wants some.' },
  rabbit: { hidden: 'Tap the moon five times, or wait for a full one', say: 'The marks on the moon turn into a rabbit.' },
  dragon: { hidden: 'Draw circles round the moon', say: 'A carp that climbs the falls becomes a dragon. This one took the moon instead.' },
}

export class Director {
  constructor(p, isOn = true) {
    this.p = p; this.isOn = isOn; this.next = p.time + 40; this.log = []; this.stage = 0
    // Every day starts each kind at a different point in its round, so no two days run in the same order.
    this.last = Object.fromEntries(Object.entries(MOMENTS).map(([n, m], i) => [n, p.time - (m.every || 0) * 60 * hash(p.daySeed, i, 81)]))
  }
  can(name) {
    const m = MOMENTS[name], p = this.p, hour = p.hour ?? p.date.getHours()
    if (m.hidden || (m.day && p.day < 0.5) || (m.night && p.day > 0.5) || (m.months && !m.months.includes(p.month)) || (m.late && !(p.away && hour >= 1 && hour < 5))) return false
    if (!p.zones.length && !['swell', 'bubbles', 'fry', 'star', 'breeze', 'petals', 'leaves', 'snow', 'rain'].includes(name)) return false
    return true
  }
  step(dt) {
    const p = this.p
    p.actors = p.actors.filter(a => a.step(dt) !== false && p.time - a.from < 600)
    if (p.actors.length) p.dirty = true
    // Every few minutes a low wave reaches one of the edges. It keeps its own time and takes nobody's turn.
    if (this.isOn && p.time > (this.nextSwell ??= p.time + 50 + p.rand() * 60)) { this.nextSwell = p.time + 110 + p.rand() * 150; if (!p.typing && p.pace > 0.2) this.play('swell', undefined, true) }
    if (!this.isOn || p.time < this.next) return
    // While someone is writing, and for a minute and a half after a koi goes to wait for them, the pond keeps to itself.
    if (p.typing || (p.waiting && p.time - p.waitingSince < 90) || p.hush > 0.2 || p.actors.some(a => !a.isResident) || p.koi.some(k => ['dart', 'leap', 'visit', 'eat'].includes(k.mode))) { this.next = p.time + 6; return }
    let best = 1, name
    for (const [n, m] of Object.entries(MOMENTS)) {
      if (!m.every || m.isQuiet || !this.can(n)) continue
      const season = m.warm && (p.month < 3 || p.month > 9) ? 2.2 : 1
      const due = ((p.time - this.last[n]) / 60 / (m.every * season)) * (0.75 + 0.5 * hash(Math.floor(p.time), n.length, 82))
      if (due > best) { best = due; name = n }
    }
    this.next = p.time + (name ? 75 + p.rand() * 100 : 20)
    if (name) this.play(name)
  }
  play(name, at, isByItself = false) {
    const p = this.p
    this.last[name] = p.time
    const a = MAKE[name](p, at)
    if (!a) return false
    if (a !== true) p.actors.push(Object.assign(a, { name, from: p.time, isResident: MOMENTS[name].isResident }))
    p.dirty = true
    if (isByItself) return true
    this.log.push({ at: p.time, name })
    p.onMoment?.(name)
    return true
  }
}

// ---- places ----
const zoneOf = p => p.zones[Math.floor(p.rand() * p.zones.length)] || { l: p.col.l + 82 * p.u, r: p.col.r - 26 * p.u, t: 1, b: 9 * p.u, side: 1 }
const spot = (p, inset = 10) => { const z = zoneOf(p), m = Math.min(inset * p.u, (z.r - z.l) * 0.3), v = Math.min(inset * p.u, (z.b - z.t) * 0.3); return [lerp(z.l + m, z.r - m, p.rand()), lerp(z.t + v, z.b - v, p.rand()), z] }
const outer = (p, z) => (z.side === 0 ? p.open.l - 8 * p.u : z.r + 10 * p.u)
const seats = (p, min) => p.pads.filter(q => q.layer > 0 && q.r >= min * p.u && q.x > p.open.l + 7 * p.u && q.x < (p.today ? p.W : p.open.r) - 7 * p.u && q.y > 9 * p.u && q.y < p.H - 9 * p.u)
const any = (p, list) => list[Math.floor(p.rand() * list.length)]

const MAKE = {
  circle: p => p.startCircle(100 + p.rand() * 90),
  company(p) {
    const z = any(p, p.zones), line = p.koi.filter(k => k.mode === 'rest' && !k.guest).sort((a, b) => Math.abs(a.x - z.l) - Math.abs(b.x - z.l)).slice(0, 4)
    if (line.length < 2) return false
    const [a, b] = [spot(p, 26), spot(p, 26)], home = line.map(k => k.zone)
    for (const k of line) k.zone = z
    p.trip(line[0], { goal: [lerp(z.l, z.r, 0.5), z.t + (z.b - z.t) * (0.25 + 0.5 * p.rand())], via: [clamp(a[0], z.l + 20, z.r - 20), b[1]] })
    line.slice(1).forEach((k, i) => Object.assign(k, { mode: 'follow', since: p.time, lead: line[i], pad: null, push: true, pulse: p.time + 1 }))
    line.forEach((k, i) => { k.zone = home[i] })
    return true
  },
  // One low wave, as long as a good part of the edge it is heading for. It is pushed along until it gets there, and then the
  // water does the rest.
  swell(p) {
    const u = p.u, sides = []
    const wide = [p.col.l - p.open.l, (p.today ? p.W : p.open.r) - p.col.r]
    if (wide[0] > 6 * u) sides.push({ run: Math.min(wide[0], 74 * u), at: a => [p.flats[0].l - 2 * u - a, null], span: [12 * u, p.H] })
    if (wide[1] > 6 * u) sides.push({ run: Math.min(wide[1], 74 * u), at: a => [p.flats[0].r + 2 * u + a, null], span: [p.today ? p.today.b + 20 * u : 0, p.H] })
    if (p.today) sides.push({ run: Math.min(p.H - p.today.b, 74 * u) * 0.8, at: a => [null, p.today.b + 2 * u + a], span: [p.col.r + 20 * u, p.W] })
    const s = any(p, sides)
    if (!s) return false
    const t0 = p.time, len = Math.min(s.span[1] - s.span[0], (90 + p.rand() * 70) * u), mid = lerp(s.span[0] + len * 0.4, s.span[1] - len * 0.4, p.rand()), bow = (7 + p.rand() * 9) * u, v = 14.5 * u, long = s.run / v
    return {
      step(dt) {
        const a = p.time - t0, left = s.run * 0.86 - a * v
        if (left < 2 * u) return a < long + 3
        const force = 0.42 * dt * smooth(0, 0.8, a)
        for (let k = -len / 2; k < len / 2; k += 3 * u) { const e = Math.pow(Math.cos((k / len) * Math.PI), 1.4), off = left + bow * (k / len) * (k / len) * 4, [x, y] = s.at(off); p.poke(x ?? mid + k, y ?? mid + k, -force * e, 3.4) }
      },
    }
  },
  bubbles(p) {
    const pad = p.rand() < 0.6 && any(p, seats(p, 7)), a = pad ? p.rand() * TAU : 0, [sx, sy] = pad ? [pad.x + Math.cos(a) * (pad.r + 2), pad.y + Math.sin(a) * (pad.r + 2)] : spot(p)
    let left = 5 + Math.floor(p.rand() * 5), at = p.time
    return { step() { if (p.time > at) { at = p.time + 0.35 + p.rand() * 0.9; left--; p.rings.push({ x: sx + (p.rand() - 0.5) * 6 * p.u, y: sy + (p.rand() - 0.5) * 5 * p.u, at: p.time, small: true, tiny: true }) } return left > 0 } }
  },
  root(p) {
    const k = any(p, p.koi.filter(k => k.mode === 'rest'))
    if (!k) return false
    p.trip(k, { goal: spot(p, 24), act: 'graze' })
    let since = null
    const began = p.time
    return {
      step() { if (since === null && k.mode === 'graze' && p.time - began > 2) since = p.time; return since === null ? ['trip', 'graze'].includes(k.mode) : p.time - since < 9 },
      under() {
        if (since === null) return
        const a = p.time - since, R = (2 + a * 1.1) * p.u, keep = 0.55 * (1 - smooth(3, 9, a)), x = k.x + Math.cos(k.th) * 3, y = k.y + Math.sin(k.th) * 3
        for (let j = -R; j <= R; j++) for (let i = -R * 1.3; i <= R * 1.3; i++) { const X = Math.round(x + i), Y = Math.round(y + j); if (Math.hypot(i / 1.3, j) < R * (0.7 + 0.5 * vnoise(X * 0.3, Y * 0.3, 88)) && bayer(X, Y) < keep) p.shade(X, Y) }
      },
    }
  },
  fry(p) {
    const z = zoneOf(p), u = p.u, isStrip = !p.zones.length, n = isStrip ? 11 : 17
    const via = isStrip ? [[z.l - 30 * u, 5 * u], [lerp(z.l, z.r, 0.35), 6 * u], [lerp(z.l, z.r, 0.7), 4 * u], [p.open.r + 14 * u, 6 * u]]
      : [[outer(p, z), lerp(z.t, z.b, 0.2 + 0.6 * p.rand())], ...[0, 1, 2].map(() => [lerp(z.l, z.r, 0.2 + 0.6 * p.rand()), lerp(z.t + 14 * u, z.b - 14 * u, p.rand())]), [z.side === 0 ? p.col.l + 30 * u : p.col.r - 30 * u, lerp(z.t, z.b, 0.2 + 0.6 * p.rand())]]
    let i = 1, [x, y] = via[0], th = Math.atan2(via[1][1] - y, via[1][0] - x), fright = 0, w = 0
    const fish = Array.from({ length: n }, (_, j) => ({ a: (hash(j, 1, 83) - 0.5) * 15 * u, b: (hash(j, 2, 83) - 0.5) * (isStrip ? 5 : 9) * u, k: hash(j, 3, 83) }))
    return {
      step(dt) {
        const [gx, gy] = via[i], err = Math.atan2(Math.sin(Math.atan2(gy - y, gx - x) - th), Math.cos(Math.atan2(gy - y, gx - x) - th))
        w += (clamp(err * 1.4, -0.9, 0.9) - w) * dt * 3; th += w * dt; fright = Math.max(0, fright - dt * 0.5)
        const v = (6.4 + 1.8 * Math.sin(p.time * 0.9) + fright * 16) * u * Math.max(0.2, p.pace)
        x += Math.cos(th) * v * dt; y += Math.sin(th) * v * dt
        if (Math.hypot(gx - x, gy - y) < 9 * u) i++
        return i < via.length
      },
      scare(px, py) { if (Math.hypot(px - x, py - y) < 60 * u) fright = 1 },
      under() {
        for (const f of fish) {
          const spread = 1 + fright * 1.6, a = f.a * spread + Math.sin(p.time * 1.3 + f.k * 20) * 1.6 * u, b = f.b * spread + Math.cos(p.time * 1.1 + f.k * 30) * 1.4 * u, t = th + Math.sin(p.time * 2 + f.k * 9) * 0.25
          const fx = Math.round(x + Math.cos(th) * a - Math.sin(th) * b), fy = Math.round(y + Math.sin(th) * a + Math.cos(th) * b), len = f.k > 0.5 ? 4 : 3
          for (let j = 0; j < len; j++) { const X = Math.round(fx - Math.cos(t) * j), Y = Math.round(fy - Math.sin(t) * j); if (j < 2) p.shade(X + 2, Y + 3); p.set(X, Y, p.inkRgb[j < 2 ? 'a' : 'A']) }
        }
      },
    }
  },
  strider(p) {
    const u = p.u, home = spot(p, 14), z = home[2], t0 = p.time, bugs = [0, 1, 2].map(i => ({ x: home[0] + (p.rand() - 0.5) * 30 * u, y: home[1] + (p.rand() - 0.5) * 30 * u, at: p.time + i * 0.7, vx: 0, vy: 0 }))
    return {
      step(dt) {
        const isLeaving = p.time - t0 > 55
        for (const b of bugs) {
          if (p.time > b.at) { b.at = p.time + 0.8 + p.rand() * 2.6; const s = (28 + p.rand() * 26) * u, a = isLeaving ? (z.side === 0 ? Math.PI : 0) : b.x < z.l + 8 ? 0.6 : b.x > z.r - 8 ? 2.5 : (Math.floor(p.rand() * 4) + 0.5) * (Math.PI / 2); b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s * (b.y < z.t + 12 ? -Math.sign(Math.sin(a)) || 1 : 1) }
          b.x += b.vx * dt; b.y = clamp(b.y + b.vy * dt, z.t + 5, z.b - 5); b.vx *= Math.exp(-dt * 7); b.vy *= Math.exp(-dt * 7)
        }
        return !(isLeaving && bugs.every(b => b.x < p.open.l - 6 || b.x > (p.today ? p.W : p.open.r) + 6)) && p.time - t0 < 90
      },
      scare(x, y) { for (const b of bugs) if (Math.hypot(b.x - x, b.y - y) < 40 * u) { const a = Math.atan2(b.y - y, b.x - x); b.vx = Math.cos(a) * 60 * u; b.vy = Math.sin(a) * 60 * u; b.at = p.time + 2 } },
      under() { for (const b of bugs) for (const [i, j] of [[-4, -3], [4, -3], [-4, 4], [4, 4]]) { p.shade(Math.round(b.x) + i + 1, Math.round(b.y) + j + 3); p.shade(Math.round(b.x) + i + 2, Math.round(b.y) + j + 3) } },
      over() { for (const b of bugs) p.stamp(S.strider, b.x, b.y) },
    }
  },
  frog(p) {
    const u = p.u, all = seats(p, 10.5)
    let pad = any(p, all.filter(q => q.flower === undefined)) || any(p, all)
    if (!pad) return false
    let mode = 'sit', at = p.time + 0.5, turn = Math.floor(p.rand() * 4), from, to, next = p.time + 35 + p.rand() * 60, hops = 1 + Math.floor(p.rand() * 3), blink = p.time + 3
    const seat = q => [(q.cx ?? q.x) + Math.cos(q.notch + 3.1) * q.r * 0.24, (q.cy ?? q.y) + Math.sin(q.notch + 3.1) * q.r * 0.24]
    const jump = dest => { mode = 'hop'; at = p.time; from = seat(pad); to = dest; turn = quarter(Math.atan2(dest[1] - from[1], dest[0] - from[0])); pad.vx -= Math.cos(Math.atan2(dest[1] - from[1], dest[0] - from[0])) * 5 * u; pad.dip = p.time }
    const quit = () => { const s = seat(pad), a = p.rand() * TAU; for (let i = 0; i < 12; i++) { const b = a + i * 0.52, x = s[0] + Math.cos(b) * (pad.r + 13 * u), y = s[1] + Math.sin(b) * (pad.r + 13 * u); if (p.isWater(clamp(x, 0, p.W - 1), clamp(y, 0, p.H - 1)) && !p.pads.some(q => Math.hypot(q.x - x, q.y - y) < q.r)) { hops = 0; pad.next = null; return jump([x, y]) } } mode = 'gone' }
    p.rings.push({ x: pad.x + pad.r, y: pad.y, at: p.time, small: true })
    return {
      step() {
        if (mode === 'gone') return false
        if (mode === 'sit' && p.time > next) {
          const near = all.filter(q => q !== pad && Math.hypot(q.x - pad.x, q.y - pad.y) < 74 * u)
          if (hops > 0 && near.length) { hops--; pad.next = any(p, near); jump(seat(pad.next)) } else quit()
        }
        if (mode === 'hop' && p.time - at > 0.62) {
          if (hops === 0 && !pad.next) { p.rings.push({ x: to[0], y: to[1], at: p.time }); p.splash = { x: to[0], y: to[1], at: p.time }; for (const k of p.koi) if (Math.hypot(k.x - to[0], k.y - to[1]) < 26 * u && k.mode === 'rest') p.trip(k); return false }
          const was = pad; pad = pad.next; was.next = null; pad.dip = p.time; pad.vy += 3 * u; mode = 'sit'; next = p.time + 30 + p.rand() * 60
        }
        if (p.time > blink + 0.16) blink = p.time + 2.5 + p.rand() * 5
        return true
      },
      scare(x, y) { const s = seat(pad); if (mode === 'sit' && Math.hypot(s[0] - x, s[1] - y) < 34 * u) quit() },
      tap(q) { if (q === pad && mode === 'sit') quit() },
      poke(x, y) { const s = seat(pad); if (mode === 'sit' && Math.hypot(s[0] - x, s[1] - y) < 8 * u) { quit(); return true } },
      over() {
        if (p.time < at && mode === 'sit' && hops) return
        if (mode === 'sit') { const s = seat(pad); p.stamp(turned(p.time > blink ? S.frogBlink : S.frog, turn), s[0], s[1]) }
        else { const a = clamp((p.time - at) / 0.62, 0, 1), x = lerp(from[0], to[0], a), y = lerp(from[1], to[1], a), up = Math.round(4 * a * (1 - a) * 8 * u); p.cast(turned(S.frogLeap, turn), x, y, 3, 5); p.stamp(turned(S.frogLeap, turn), x, y - up) }
      },
    }
  },
  dragonfly: p => flyer(p, { rows: () => (Math.floor(p.time * 2.6) % 2 ? S.dragonfly : S.dragonflyDown), rest: S.dragonfly, speed: 15, perch: 26 + p.rand() * 30, hops: 4, swap: p.month > 3 && p.month < 8 ? { b: 'w', B: 'A', h: 'W' } : null }),
  moth: p => flyer(p, { rows: () => (Math.floor(p.time * 2.8) % 2 ? S.moth : S.mothB), rest: S.mothB, speed: 7, perch: 14, hops: 7, moon: true, still: true }),
  star(p) {
    const u = p.u, [x, y] = spot(p, 22), t0 = p.time, s = p.rand() < 0.5 ? 1 : -1
    return { step: () => p.time - t0 < 1.3, under() { const a = (p.time - t0) / 0.75, head = a * 24 * u; for (let i = 0; i < 14 * u; i++) { const d = head - i; if (d < 0 || d > 24 * u) continue; const keep = 1 - i / (14 * u) - Math.max(0, a - 1) * 2; if (keep <= 0) continue; p.set(Math.round(x - s * d), Math.round(y + d * 0.55), i < 2 ? p.inkRgb.n : keep > 0.5 ? pack(p.pal.sky) : p.waterRgb[4]) } } }
  },
  breeze(p) {
    const t0 = p.time, dir = p.rand() < 0.5 ? -1 : 1
    return { step(dt) { const a = p.time - t0, g = smooth(0, 5, a) * (1 - smooth(20, 32, a)); p.wind = 0.2 + dir * g * 1.6; for (const q of [...p.pads, ...p.specks]) { q.vx += dir * g * (3.2 + 2 * Math.sin(p.time * 0.8 + q.k * 9)) * p.u * dt } if (a > 32) { p.wind = 0.2; return false } } }
  },
  turtle(p) {
    const z = zoneOf(p), u = p.u, isUp = p.rand() < 0.5, rows = isUp ? [S.turtle, S.turtleB] : [turned(S.turtle, 2), turned(S.turtleB, 2)]
    let x = lerp(z.l + 14 * u, z.r - 14 * u, p.rand()), y = isUp ? z.b + 14 * u : z.t - 14 * u, shy = 0
    const x0 = x
    return {
      step(dt) { if (p.time > shy) y += (isUp ? -1 : 1) * 2.6 * u * dt * (0.6 + 0.4 * Math.sin(p.time * 3.4)) * Math.max(p.pace, 0.3); x = x0 + Math.sin(y * 0.02 / u) * 9 * u; return isUp ? y > z.t - 14 * u : y < z.b + 14 * u },
      poke(px, py) { if (Math.hypot(px - x, py - y) < 10 * u) { shy = p.time + 5; p.rings.push({ x, y, at: p.time, small: true, r0: 9 }); return true } },
      scare(px, py) { if (Math.hypot(px - x, py - y) < 30 * u) shy = p.time + 4 },
      under() { const r = p.time < shy ? rows[0].map(s => s.replace(/[sSk]/g, '.')) : rows[Math.floor(p.time * 0.9) % 2]; p.cast(r, x, y, 4, 6); p.stamp(r, x, y) },
    }
  },
  rain(p) {
    const t0 = p.time, long = 80 + p.rand() * 40, drops = []
    p.isRaining = true
    return {
      step(dt) {
        const a = p.time - t0, much = smooth(0, 14, a) * (1 - smooth(long - 16, long, a)) * ((p.W * p.H) / 115000)
        for (let n = 15 * much * dt; n > 0; n--) if (p.rand() < n) { const x = Math.floor(p.rand() * p.W), y = Math.floor(p.rand() * p.H); if (p.isWater(x, y)) drops.push({ x, y, at: p.time, on: p.pads.find(q => Math.hypot(q.x + q.ox - x, q.y + q.oy - y) < q.r * 0.9) }) }
        while (drops.length && p.time - drops[0].at > 0.7) drops.shift()
        if (a > long) { p.isRaining = false; return false }
      },
      over() { for (const d of drops) { const a = p.time - d.at; if (d.on) { if (a < 0.3) p.set(d.x, d.y, p.inkRgb.W) } else if (!p.pads.some(q => Math.hypot(q.cx - d.x, q.cy - d.y) < q.r)) { if (a < 0.12) p.set(d.x, d.y, p.inkRgb.W); else p.ring(d.x, d.y, (0.8 + a * 4) * p.u, 0.9 - a) } } },
    }
  },
  petals: p => drift(p, 13, [S.petalA, S.petalB, S.petalC, S.petalD], 1),
  leaves: p => drift(p, 7, [S.leaf, turned(S.leaf, 1), turned(S.leaf, 2), turned(S.leaf, 3)], 0.8, true),
  snow(p) {
    const t0 = p.time, flakes = Array.from({ length: Math.round(46 * (p.W * p.H) / 115000) }, (_, i) => ({ at: p.time + p.rand() * 6, big: i % 4 === 0 }))
    return {
      step() {
        const a = p.time - t0
        for (const f of flakes) if (p.time > f.at && a < 95) { f.x = p.rand() * p.W; f.y = p.rand() * p.H; f.born = p.time; f.at = p.time + 3.5 + p.rand() * 4; f.s = p.rand() }
        const lies = Math.round(Math.min(1, Math.max(0, (a - 8) / 60)) * 30) / 30; if (lies > (p.snowy || 0)) { p.snowy = lies; p.sprites = null }
        return a < 104
      },
      over() { for (const f of flakes) { if (f.born === undefined) continue; const a = p.time - f.born; if (a > 4.5) continue; const x = Math.round(f.x + a * (1.2 + f.s) * 2 * p.u + Math.sin(a * 1.7 + f.s * 9) * 1.5), y = Math.round(f.y + a * 3.2 * p.u); p.set(x, y, p.inkRgb.n); if (f.big && a < 3) { p.set(x + 1, y, p.inkRgb.n); p.set(x, y + 1, p.inkRgb.n) } } },
    }
  },
  fireflies(p) {
    const t0 = p.time, u = p.u, lights = Array.from({ length: 6 }, (_, i) => ({ at: spot(p, 18), k: i * 1.7 }))
    return {
      step: () => p.time - t0 < 130,
      over() { for (const f of lights) { const t = p.time * 0.22 + f.k, x = Math.round(f.at[0] + Math.sin(t) * 15 * u + Math.sin(t * 2.3) * 5 * u), y = Math.round(f.at[1] + Math.cos(t * 1.3) * 17 * u), g = smooth(0.1, 0.9, Math.sin(p.time * 1.15 + f.k * 3)) * smooth(0, 6, p.time - t0) * (1 - smooth(120, 130, p.time - t0)); if (g < 0.1) continue
        const core = pack(mix(p.pal.water[1], [238, 240, 150], 0.35 + 0.65 * g)), halo = pack(mix(p.pal.water[1], [150, 176, 96], 0.6 * g)); if (g > 0.5) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(x + i, y + j, halo); p.set(x, y, core); p.set(x, y + 9, halo) } },
    }
  },
  leap(p) {
    const clear = p.koi.filter(k => ['rest', 'circle'].includes(k.mode) && !p.pads.some(q => Math.hypot(q.x - k.x, q.y - k.y) < q.r + 8 * p.u)), k = any(p, clear)
    if (!k) return false
    p.endCircle(); Object.assign(k, { mode: 'leap', since: p.time, pad: null, depth: 0, level: 0 }); p.rings.push({ x: k.x, y: k.y, at: p.time, small: true })
    return true
  },
  gold: p => guest(p, 'ogon', 47, 200),
  heron(p) {
    const u = p.u, z = any(p, p.zones), s = z.side === 0 ? 1 : -1, t0 = p.time
    for (const k of p.koi) if (['rest', 'circle', 'graze'].includes(k.mode)) { p.endCircle(); if (p.shelter(k)) { p.trip(k, { goal: k.goal, pad: k.pad }); k.v = 7 * u } }
    p.calmUntil = p.time + 26
    return {
      step: () => p.time - t0 < 8,
      under() {
        const a = (p.time - t0 - 1.5) / 5.5, cx = lerp(z.side === 0 ? z.l - 50 * u : z.r + 50 * u, z.side === 0 ? p.col.l + 60 * u : p.col.r - 60 * u, a), cy = lerp(z.t + (z.b - z.t) * 0.2, z.t + (z.b - z.t) * 0.55, a), th = Math.atan2(0.5, s), c = Math.cos(th), n = Math.sin(th)
        for (let y = Math.floor(cy - 52 * u); y < cy + 52 * u; y++) for (let x = Math.floor(cx - 52 * u); x < cx + 52 * u; x++) {
          const f = ((x - cx) * c + (y - cy) * n) / u, g = (-(x - cx) * n + (y - cy) * c) / u, w = Math.abs(g) // forward, and out along the wing
          const wing = w < 46 && f > -4 - w * 0.12 - (w > 30 ? (w - 30) * 0.35 : 0) - 9 * (1 - w / 46) && f < 6 - w * 0.02 - Math.max(0, w - 16) * 0.3
          const body = Math.abs(g) < 3.2 * (1 - Math.abs(f + 2) / 26) || (f > 12 && f < 27 && Math.abs(g) < 1.1) || (f < -14 && f > -30 && Math.abs(g) < 1.4)
          if (wing || body) p.shade(x, y)
        }
      },
    }
  },
  duck: p => floater(p, S.duck, { flips: true }),
  boat: p => floater(p, S.boat, {}),
  old(p) {
    const z = p.zones[0], k = p.add({ i: 9, zone: p.zones[p.zones.length - 1], len: Math.round(112 * p.u), variety: 'asagi', own: 7, guest: true, leaveAt: p.time + 20 }, z.l - 100 * p.u, p.H * 0.5, 0, 0.01, 0.85)
    p.trip(k, { goal: [p.W + 200 * p.u, p.H * 0.55] })
    return { step: () => { k.depth = 0.85; if (k.x > p.W + 90 * p.u || p.time > k.leaveAt + 120) { p.koi = p.koi.filter(o => o !== k); return false } } }
  },
  whirl(p, at) {
    const u = p.u, isMoon = p.day < 0.5 && Math.hypot(at.x - p.moonX, at.y - p.moonY) < p.moonAt.r + 24 * u
    if (isMoon) return p.director.play('dragon')
    const z = p.zones.find(z => at.x > z.l - 9 && at.x < z.r + 9 && at.y > z.t && at.y < z.b), t0 = p.time
    if (!z) return false
    p.endCircle()
    const r = clamp(Math.min(z.r - z.l, z.b - z.t) / 2 - 3 * u, 12 * u, 26 * u), who = p.koi.filter(k => !['call', 'leave', 'leap'].includes(k.mode) && !k.guest)
    p.circle = { x: clamp(at.x, z.l + r, z.r - r), y: clamp(at.y, z.t + r, z.b - r), r, who, until: p.time + 34, isAll: true }
    for (const k of who) Object.assign(k, { mode: 'circle', zone: z, pad: null, c: -((k.len * TAIL_END) / 12) / r })
    return { step(dt) { const a = p.time - t0, g = 1 - smooth(3, 9, a); for (const q of [...p.pads, ...p.specks]) { const dx = q.x + q.ox - p.circle?.x, dy = q.y + q.oy - p.circle?.y, d = Math.hypot(dx, dy); if (d < 60 * u) { q.vx += (-dy / (d + 4)) * 16 * u * g * dt; q.vy += (dx / (d + 4)) * 16 * u * g * dt } } return a < 9 && p.circle?.isAll } }
  },
  frenzy(p, at) { const spots = p.koi.map((_, i) => { const a = i * 2.4; return { x: at.x + Math.cos(a) * (2 + i * 2) * p.u, y: at.y + Math.sin(a) * (2 + i * 2) * p.u, at: p.time } }); p.endCircle(); for (const k of p.koi) if (['graze', 'visit', 'dart', 'follow'].includes(k.mode)) p.rest(k); p.food.push(...spots); return true },
  rabbit(p) { const t0 = p.time; p.rabbit = true; p.moonHit = p.time; return { step() { if (p.time - t0 > 24) { p.rabbit = false; p.moonHit = p.time; return false } }, under() { const a = p.time - t0; if (a > 3 && a < 8 && Math.floor(a * 1.4) % 2) p.moonHit = p.time - 1.75 } } },
  dragon,
}

function guest(p, variety, len, stay) {
  const z = p.zones[p.zones.length - 1], k = p.add({ i: 5, zone: z, len: Math.round(len * p.u * clamp((z.r - z.l) / (40 * p.u), 0.6, 1)), variety, own: 3.3, guest: true, leaveAt: p.time + stay }, z.side === 0 ? p.col.l + 60 * p.u : p.col.r - 60 * p.u, p.H * (0.35 + 0.3 * p.rand()), z.side === 0 ? Math.PI : 0, 0.03, 1)
  p.trip(k)
  return true
}

// Something that crosses in short straight runs, hovers, and settles for a while.
function flyer(p, o) {
  const u = p.u, z = zoneOf(p), stops = Array.from({ length: o.hops }, () => (o.moon ? [p.moonAt.x + (p.rand() - 0.5) * 44 * u, p.moonAt.y + (p.rand() - 0.5) * 44 * u] : [lerp(z.l, z.r, 0.12 + 0.76 * p.rand()), lerp(z.t + 16 * u, z.b - 16 * u, p.rand())]))
  const pad = any(p, seats(p, 8).filter(q => q.x > z.l - 12 * u && q.x < z.r + 12 * u))
  let x = outer(p, z), y = lerp(z.t, z.b, 0.2 + 0.4 * p.rand()), th = 0, i = 0, wait = 0, sat = 0, exit
  return {
    step(dt) {
      if (sat) { x = pad.cx - pad.r * 0.1; y = pad.cy - pad.r * 0.16; if (p.time < sat) return true; sat = 0; i = 99 }
      if (p.time < wait) return true
      const isLast = i >= stops.length, goal = i === 99 || (isLast && !pad) ? (exit ??= [outer(p, z) + (z.side === 0 ? -9 : 9) * u, y - 20 * u]) : isLast ? [pad.cx - pad.r * 0.1, pad.cy - pad.r * 0.16] : stops[i], d = Math.hypot(goal[0] - x, goal[1] - y)
      th = Math.atan2(goal[1] - y, goal[0] - x)
      const v = o.speed * u * Math.min(1, 0.25 + d / (9 * u)) * dt
      if (d < 1.5 * u) { if (i === 99 || (isLast && !pad)) return false; if (isLast) { sat = p.time + o.perch; pad.dip = p.time } else { i++; wait = p.time + 0.5 + p.rand() * 1.5 } } else { x += Math.cos(th) * v; y += Math.sin(th) * v }
      return true
    },
    scare(px, py) { if (Math.hypot(px - x, py - y) < 40 * u) { sat = 0; wait = 0; i = 99 } },
    over() { const r = turned(sat ? o.rest : o.rows(), o.still ? 0 : quarter(sat ? -1.57 : th)); if (!sat) p.cast(r, x, y, 5, 9); p.stamp(r, x, y + (sat ? 0 : Math.round(Math.sin(p.time * 2.2))), false, o.swap) },
  }
}

// Petals and leaves: blown in, then carried.
function drift(p, n, art, speed, isBig) {
  const u = p.u, t0 = p.time, dir = p.wind >= 0 ? 1 : -1, bits = Array.from({ length: n }, (_, i) => { const [x, y] = spot(p, 4); return { x: x - dir * 46 * u, y: y - 26 * u, tx: x, ty: y, at: p.time + i * (isBig ? 3 : 1.4) + p.rand() * 2, k: p.rand(), gold: isBig && p.rand() < 0.4 } })
  return {
    step: () => p.time - t0 < 100,
    scare(x, y) { for (const b of bits) if (Math.hypot(b.tx - x, b.ty - y) < 26 * u) { b.tx += Math.sign(b.tx - x || 1) * 8 * u; b.ty += Math.sign(b.ty - y || 1) * 5 * u } },
    over() {
      for (const b of bits) {
        const a = p.time - b.at
        if (a < 0 || a > 82) continue
        const fall = smooth(0, 1, a / 5.5), X = lerp(b.x, b.tx, fall) + Math.max(0, a - 5.5) * 0.55 * u * dir * speed + Math.sin(a * 1.3 + b.k * 9) * (a < 5.5 ? 4 : 0.8) * u, Y = lerp(b.y, b.ty, fall) + Math.cos(a * 0.9 + b.k * 7) * (a < 5.5 ? 2 : 0.6) * u
        const r = art[Math.floor(a < 5.5 ? a * 1.6 + b.k * 4 : b.k * 4) % art.length], swap = b.gold ? { r: 'e', R: 'o' } : null
        if (a < 5.5) p.cast(r, X, Y, Math.round(6 * (1 - fall)) + 1, Math.round(9 * (1 - fall)) + 1); else p.cast(r, X, Y, 1, 1)
        p.stamp(r, X, Y, false, swap)
      }
    },
  }
}

function floater(p, rows, o) {
  const z = zoneOf(p), u = p.u, x0 = lerp(z.l + 12 * u, z.r - 12 * u, 0.35 + 0.3 * p.rand())
  let y = z.t - 12 * u, x = x0, spin = 0, push = 0, last = 0
  return {
    step(dt) { y += (1.5 + Math.max(0, push)) * u * dt; push *= Math.exp(-dt * 0.8); x = x0 + Math.sin(y * 0.021 / u) * 10 * u; if (p.time - last > 0.25) { last = p.time; p.poke(x, y + 5 * u, 0.1, 2.4) } return y < z.b + 12 * u },
    poke(px, py) { if (Math.hypot(px - x, py - y) < 11 * u) { spin = p.time + 1.4; push = 7; p.rings.push({ x, y: y + 4, at: p.time }); return true } },
    scare(px, py) { if (Math.hypot(px - x, py - y) < 26 * u) push = 5 },
    under() { p.cast(rows, x, y, 3, 5) },
    over() { const isTurned = p.time < spin ? Math.floor((spin - p.time) * 6) % 2 === 1 : o.flips && Math.sin(y * 0.03 / u) > 0.4; p.stamp(rows, x, y + Math.round(Math.sin(p.time * 1.3)), isTurned) },
  }
}

// The carp that climbed. It leaves the water at the moon, goes round it once as a dragon, long and wingless, and is gone.
function dragon(p) {
  const u = p.u, k = any(p, p.koi.filter(k => !['call', 'leave'].includes(k.mode) && k.zone.side === 1)) || p.koi[0], t0 = p.time, N = 46, gap = 2.3 * u, M = p.moonAt
  p.endCircle(); p.calmUntil = p.time + 30
  if (k) Object.assign(k, { x: M.x - 16 * u, y: M.y + 20 * u, th: -0.9, bearing: -0.9, mode: 'leap', since: p.time, depth: 0, level: 0, pad: null })
  const path = d => { // once and a half round the moon, opening out, then away over the top of the window
    const turn = 1.55 * TAU, a = d / (25 * u)
    if (a < turn) { const r = (9 + 17 * smooth(0, 4, a)) * u; return [M.x + Math.cos(a + 2) * r * 1.05, M.y + Math.sin(a + 2) * r] }
    const [x, y] = [M.x + Math.cos(turn + 2) * 27.3 * u, M.y + Math.sin(turn + 2) * 26 * u], e = (a - turn) * 25 * u
    return [x + Math.sin(e / (17 * u)) * 9 * u - e * 0.16, y - e]
  }
  return {
    step() { if (p.time - t0 > 1 && !p.moonHitDone) { p.moonHitDone = true; p.moonHit = p.time } if (p.time - t0 > 23) { p.moonHitDone = false; return false } },
    over() {
      const t = p.time - t0 - 1.1
      if (t < 0) return
      const head = t * 15 * u, scale = pack(mix(p.pal.gold, p.pal.goldShade, 0.42)), c = { base: pack(p.pal.gold), light: pack(p.pal.goldLight), dark: pack(p.pal.goldShade), mane: pack(p.pal.red), maneDark: pack(p.pal.redShade), eye: p.inkRgb.k, horn: p.inkRgb.p }
      const at = i => path(Math.max(0, head - i * gap)), isOut = i => head - i * gap > 0
      const disc = (x, y, r, f) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { const d = Math.hypot(i + 0.5 - x, j + 0.5 - y); if (d < r) f(i, j, d) } }
      for (let i = N; i >= 0; i--) if (isOut(i)) { const [x, y] = at(i), r = (i < 3 ? 3.4 : 3.5 * (1 - Math.pow(i / N, 2.2)) + 0.7) * u; disc(x + 5 * u, y + 8 * u, r, (X, Y) => p.shade(X, Y)) }
      for (let i = N; i >= 0; i--) {
        if (!isOut(i)) continue
        const [x, y] = at(i), [ax, ay] = at(i - 1), [bx, by] = at(i + 1), l = Math.hypot(ax - bx, ay - by) || 1, tx = (ax - bx) / l, ty = (ay - by) / l, r = (3.5 * (1 - Math.pow(i / N, 2.2)) + 0.7) * u
        if (i === 9 || i === 25) for (const s of [1, -1]) for (let j = 0; j < 5 * u; j++) p.set(Math.round(x - ty * s * (r + j * 0.8) - tx * j * 0.5), Math.round(y + tx * s * (r + j * 0.8) - ty * j * 0.5), j > 3 * u ? c.horn : c.dark)
        disc(x, y, r, (X, Y) => { const g = ((X + 0.5 - x) * -ty + (Y + 0.5 - y) * tx) / r; p.set(X, Y, Math.abs(g) < 0.22 ? c.mane : g * -0.6 * tx + g * 0.8 * ty > 0.4 ? c.light : (i + (Math.abs(g) > 0.6 ? 2 : 0)) % 4 === 0 ? scale : c.base) })
        if (i > N - 5) for (const s of [1, -1]) p.set(Math.round(x - ty * s * 2), Math.round(y + tx * s * 2), c.mane)
      }
      if (!isOut(1)) return
      const [x, y] = at(0), [bx, by] = at(2), l = Math.hypot(x - bx, y - by) || 1, tx = (x - bx) / l, ty = (y - by) / l, put = (f, g, col) => p.set(Math.round(x + tx * f * u - ty * g * u), Math.round(y + ty * f * u + tx * g * u), col)
      disc(x, y, 4.1 * u, (X, Y) => p.set(X, Y, c.base)); disc(x + tx * 3.4 * u, y + ty * 3.4 * u, 2.6 * u, (X, Y) => p.set(X, Y, c.light))
      for (const s of [1, -1]) {
        put(1.4, s * 2.3, c.eye); put(5.4, s * 1.2, c.dark)
        for (let j = 0; j < 7; j++) { put(-1.5 - j * 0.9, s * (2.2 + j * 0.55), c.horn); put(-3 - j, s * (4 + Math.sin(j * 0.9 + p.time * 3)), j % 2 ? c.mane : c.maneDark) }
        for (let j = 0; j < 10; j++) put(5 + Math.sin(j * 0.5) * 2 - j * 0.7, s * (2.4 + j * 0.8 + Math.sin(p.time * 2.4 + j * 0.6) * 0.8), c.light)
      }
    },
  }
}
