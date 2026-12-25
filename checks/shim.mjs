// A CPU stand-in for 'claude-code/shader', enough to run the pond and look at it. Vector arithmetic throws, on purpose.
class V { constructor(x, y, z, w, n) { this.x = x; this.y = y; this.z = z; this.w = w; this.n = n } get r() { return this.x } get g() { return this.y } get b() { return this.z } get a() { return this.w } get rgb() { return new V(this.x, this.y, this.z, 0, 3) } valueOf() { throw new Error('vector arithmetic') } }
export const G = { values: {}, pointers: [], mid: [0.086, 0.102, 0.224], passes: [], strict: true }
const bad = v => { if (G.strict && !(v > -Infinity && v < Infinity)) throw new Error('not finite ' + v); return v }
const parts = (n, p) => { const f = p.flatMap(q => (q instanceof V ? [q.x, q.y, q.z, q.w].slice(0, q.n) : [+q])); const o = f.length === 1 ? Array(n).fill(f[0]) : f; if (o.length !== n) throw new Error('lanes ' + o.length + ' for ' + n); o.forEach(bad); return o }
export const vec2 = (x, y) => (typeof x === 'number' && typeof y === 'number' ? new V(bad(x), bad(y), 0, 0, 2) : new V(...parts(2, [x, y]), 0, 0, 2))
export const vec3 = (...p) => new V(...parts(3, p), 0, 3)
export const vec4 = (x, y, z, w) => (typeof x === 'number' && typeof w === 'number' ? new V(bad(x), bad(y), bad(z), bad(w), 4) : new V(...parts(4, [x, y, z, w].filter(q => q !== undefined)), 4))
export const PI = Math.PI, { abs, sign, floor, trunc, sin, cos, exp, tanh } = Math
export const log = x => { if (!(x > 0)) throw new Error('log of ' + x); return Math.log(x) }
export const sqrt = x => { if (x < 0) throw new Error('sqrt of ' + x); return Math.sqrt(x) }
export const pow = (a, b) => { if (a < 0) throw new Error('pow of ' + a); return Math.pow(a, b) }
export const min = (a, b) => Math.min(a, b), max = (a, b) => Math.max(a, b), atan = (y, x) => Math.atan2(y, x), mod = (a, b) => a - b * Math.floor(a / b), step = (e, x) => (x < e ? 0 : 1)
export const mix = (a, b, t) => (a instanceof V ? new V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, a.w + (b.w - a.w) * t, a.n) : a + (b - a) * t)
export const clamp = (x, a, b) => Math.min(Math.max(x, a), b)
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export const int = x => x | 0, signed = i => i | 0, unsigned = i => i >>> 0
export let time = 0, dt = 0, frame = 0, first = true, turn = 0, size = vec2(1710, 1069), res = vec2(3420, 2138), composer = vec4(0, 0, 0, 0)
export const pointers = { [Symbol.iterator]: () => G.pointers[Symbol.iterator]() }
export const range = (a, b) => { const o = []; for (let i = b === undefined ? 0 : a; i < (b ?? a); i++) o.push(i); return o }
export const values = r => { const o = {}; for (const k in r) Object.defineProperty(o, k, { get: () => { const [a, b] = r[k], own = k === 'person' ? (G.values.typing ? 1 : G.values.away ? -1 : 0) : k === 'title' ? (G.values.special ? 1000 + G.values.special : G.values.title ?? 160) : G.values[k], v = clamp(own ?? a, a, b); if (G.eased) return Math.fround(v); return a + Math.round(((v - a) / (b - a)) * 1023) / 1023 * (b - a) } }); return o }
export const table = (rows, kind) => ({ length: rows.length, at(i) { const q = rows[clamp(Math.floor(i), 0, rows.length - 1)]; return Array.isArray(q) ? (kind === 'int' ? q : new V(q[0], q[1], q[2] ?? 0, q[3] ?? 0, q.length)) : q } })
// The picture under the pond, as the app draws it: flat, with a strip 800 real points long along its top and foot (still.ts).
G.css = [1710, 1069]; G.capped = false; G.strip = true
export const scene = { sample: p => { const [w, h] = G.css, on = G.strip && p.x < 800 / w && (p.y > 1 - 8 / h || p.y < 8 / h); return vec4(G.mid[0], G.mid[1], G.mid[2] + (on ? (G.mid[2] > 0.5 ? -10 : 10) / 255 : 0), 1) } }
// The app never counts more points than 1512 by 945 make: in a bigger window its points are bigger than the screen's.
export const shrink = (w, h) => (G.capped ? Math.min(1, Math.sqrt(1428840 / (w * h))) : 1)
export const buffer = (o, f) => ({ o, f, kind: 'buffer', data: null, W: 0, H: 0,
  at(c) { const x = Math.min(Math.max(Math.floor(c.x), 0), this.W - 1), y = Math.min(Math.max(Math.floor(c.y), 0), this.H - 1), k = (y * this.W + x) * 4, d = this.data; return new V(d[k], d[k + 1], d[k + 2], d[k + 3], 4) },
  get size() { return vec2(this.W, this.H) } })
export const shapes = (o, place, paint) => ({ kind: 'shapes', o, place, paint, cover: 0 })
export const picture = f => ({ kind: 'picture', f })
export const shader = o => { G.passes = o.passes; return o }
const q8 = v => Math.round(clamp(v, 0, 1) * 255) / 255
const fit = b => { const W = b.o.size ? b.o.size[0] : Math.ceil(size.x * b.o.scale), H = b.o.size ? b.o.size[1] : Math.ceil(size.y * b.o.scale); if (W !== b.W || H !== b.H) { b.W = W; b.H = H; b.data = new Float32Array(W * H * 4); b.spare = null; b.done = false; b.isFlat = true } }
export function restart() { time = 0; frame = 0; first = true; for (const b of G.passes) { b.W = 0; b.data = null; b.done = false; b.cover = 0 } }
// What the app does when the told numbers have changed too often: everything drawn is gone, and the clock runs on.
export function clear() { frame = 0; first = true; for (const b of G.passes) { b.W = 0; b.data = null; b.done = false; b.cover = 0 } }
export function run(d, opt = {}) {
  dt = frame ? d : 1 / 30; first = frame === 0; if (frame) time = Math.fround(time + d)
  if (opt.composer) composer = vec4(...opt.composer); if (opt.size) { const [w, h] = opt.size, a = shrink(w, h); G.css = opt.picture ?? [w, h]; size = vec2(w * a, h * a) }
  for (const b of G.passes) if (b.kind === 'buffer') fit(b)
  for (const b of G.passes) {
    if (!opt.draw && G.always && !G.always.has(b)) continue // what is only for show runs when a still is asked for
    if (b.kind === 'buffer') {
      if (!b.f || (b.o.once && b.done)) continue
      if (b.native && !G.slow) { b.native(b, dt); b.done = true; continue }
      const { W, H } = b, half = b.o.float === 16 ? Math.f16round : v => v
      for (turn = 0; turn < (b.o.repeat ?? 1); turn++) {
        const n = b.spare && b.spare.length === W * H * 4 ? b.spare : new Float32Array(W * H * 4), p = { cell: null }
        const from = b.clip ? b.clip[0] : 0, to = b.clip ? b.clip[1] : W // a flicker check looks at one margin only
        for (let y = 0; y < H; y++) for (let x = from; x < to; x++) { p.cell = new V(x, y, 0, 0, 2); const c = b.f(p), k = (y * W + x) * 4; if (b.o.float) { n[k] = half(c.x); n[k + 1] = half(c.y); n[k + 2] = half(c.z); n[k + 3] = half(c.w) } else { n[k] = q8(c.x); n[k + 1] = q8(c.y); n[k + 2] = q8(c.z); n[k + 3] = q8(c.w) } }
        b.spare = b.o.once ? null : b.data; b.data = n
      }
      turn = 0; b.done = true
    } else if (b.kind === 'shapes') {
      const t = b.o.into, D = t.data; if (b.o.clear) D.fill(0); let area = 0
      for (let i = 0; i < b.o.instances; i++) {
        const v = [0, 1, 2, 3].map(k => b.place(k, i)); if (v.some(q => q.hide)) continue
        const X = v.map(q => (q.at.x + 1) / 2 * t.W), Y = v.map(q => (q.at.y + 1) / 2 * t.H), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y)
        area += (x1 - x0) * (y1 - y0) * 16
        for (let y = Math.max(0, Math.ceil(y0 - 0.5001)); y < Math.min(t.H, y1 - 0.4999); y++) for (let x = Math.max(0, Math.ceil(x0 - 0.5001)); x < Math.min(t.W, x1 - 0.4999); x++) {
          const c = b.paint({ cell: new V(x, y, 0, 0, 2), a: v[0].a, b: v[0].b }), k = (y * t.W + x) * 4
          if (c.w > 0) { D[k] = q8(c.x + D[k] * (1 - c.w)); D[k + 1] = q8(c.y + D[k + 1] * (1 - c.w)); D[k + 2] = q8(c.z + D[k + 2] * (1 - c.w)); D[k + 3] = q8(c.w + D[k + 3] * (1 - c.w)) }
        }
      }
      b.cover = Math.max(b.cover, area / 1512 / 945)
    }
  }
  frame++
  return time
}
export const tallNow = () => Math.floor(size.y / 4 + 0.999)
