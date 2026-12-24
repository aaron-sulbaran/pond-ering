// Loads the shader into the CPU stand-in, sets a layout, runs it, and hands back pixels.
import { readFileSync, writeFileSync } from 'node:fs'
import * as S from './shim.mjs'
import { writePng } from './png.mjs'
const text = readFileSync(new URL(process.env.POND || '../plugin/hooks/pond.ts', import.meta.url), 'utf8')
  .replace(/from 'claude-code\/shader'/, "from './shim.mjs'").replace(/import type .*\n/, '')
  .replace('int(int(h ^ (h >>> 13)) * 1274126177)', 'Math.imul(h ^ (h >>> 13), 1274126177)')
const always = process.env.KEEP ? text : text.replace('if (koi.at(vec2(25, i)).z < 0.5) return fish.at(p.cell)', '')
if (!process.env.KEEP && always === text) throw new Error('the kept pose line changed')
if (!text.includes('Math.imul(h')) throw new Error('the hash line changed')
const file = new URL(`./pond-cpu-${process.pid}.ts`, import.meta.url)
writeFileSync(file, always + '\nexport { calm, hub, guest, koi, drops, stir, swell, pads, parts, fish, stage, lily, art, leaves, scenery }\n')
export const P = await import(file.href)
S.G.always = new Set([P.calm, P.hub, P.guest, P.koi, P.drops, P.stir, P.swell, P.pads])
// The two passes that touch every art pixel every frame, written as plain loops: the same sums as the shader's own, to the
// last half float, and nothing at all while the water is flat.
const f16 = Math.f16round
// The calm water only changes when the layout does, and each place knows its neighbors one frame later.
P.calm.native = b => {
  const h = (c, k) => P.hub.data[c * 4 + k], now = [0, 1, 2].flatMap(c => [0, 1, 2, 3].map(k => h(c, k))).concat(h(7, 3), h(3, 0), b.W, b.H).join(), again = b.now === now && b.data === b.kept
  if (again && b.n > 1) return
  b.n = again ? b.n + 1 : 1; b.now = now
  const { W, H } = b, N = new Float32Array(W * H * 4)
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) { const c = b.f({ cell: S.vec2(x, y) }); N[k] = c.x; N[k + 1] = c.y; N[k + 2] = c.z; N[k + 3] = c.w }
  b.data = b.kept = N
}
P.stir.native = b => {
  const D = b.data, { W, H } = b, any = P.drops.data[P.drops.W * 4 + 1] > 0.5
  if (b.box) { const [x0, y0, x1, y1] = b.box; for (let y = y0; y <= y1; y++) D.fill(0, (y * W + x0) * 4, (y * W + x1 + 1) * 4); b.box = null }
  b.any = any; if (!any) return
  const g = (n, r, k) => P.drops.data[(r * P.drops.W + n) * 4 + k], h = (c, k) => P.hub.data[(2 * P.hub.W + c) * 4 + k], T = S.tallNow(), list = []
  for (let n = 0; n < P.drops.W; n++) if (g(n, 0, 2) !== 0) list.push([g(n, 0, 0), g(n, 0, 1), g(n, 0, 2), g(n, 0, 3), g(n, 1, 0)])
  const s = [0, 1, 2, 3].map(k => h(8, k)), m = h(9, 0), run = Math.max(Math.hypot(s[2] - s[0], s[3] - s[1]), 0.01), ux = (s[2] - s[0]) / run, uy = (s[3] - s[1]) / run
  let l = 1e9, t = 1e9, r = -1e9, d = -1e9; const grow = (x, y, k) => { l = Math.min(l, x - k); r = Math.max(r, x + k); t = Math.min(t, y - k); d = Math.max(d, y + k) }
  for (const q of list) grow(q[0], q[1], q[4] + q[3] * 4); if (m > 0) { grow(s[0], s[1], 9); grow(s[2], s[3], 9) }
  const w = [0, 1, 2].map(k => h(12, k)), bow = [1, 2, 3].map(k => h(10, k)), no = h(11, 0) // the low wave
  if (w[2] > 0) { const far = w[1] + bow[2] + 14, a = no < 0.5 ? w[0] - far : w[0] + w[1] - 14, z = no < 0.5 ? w[0] - w[1] + 14 : w[0] + far, u = bow[0] - bow[1] / 2 - 1, v = bow[0] + bow[1] / 2 + 1; if (no > 1.5) { grow(u, a, 0); grow(v, z, 0) } else { grow(a, u, 0); grow(z, v, 0) } }
  l = Math.max(0, Math.floor(l)); r = Math.min(W - 1, Math.ceil(r)); t = Math.max(0, Math.floor(t)); d = Math.min(T - 1, Math.ceil(d))
  if (l > r || t > d) return
  for (let y = t; y <= d; y++) { const row = T - 1 - y; if (row >= H) continue; for (let x = l; x <= r; x++) { let v = 0; for (const q of list) { const a = (Math.hypot(x + 0.5 - q[0], y + 0.5 - q[1]) - q[4]) / q[3]; v += q[2] * Math.exp(-a * a) } if (m > 0) { const on = (x + 0.5 - s[0]) * ux + (y + 0.5 - s[1]) * uy, off = ((x + 0.5 - s[0]) * uy - (y + 0.5 - s[1]) * ux) / 1.7; v += (m / run) * 1.506 * Math.exp(-off * off) * (Math.tanh((run - on) * 0.7) + Math.tanh(on * 0.7)) } if (w[2] > 0) { const X = x + 0.5, Y = y + 0.5, e = Math.abs((no > 1.5 ? X : Y) - bow[0]) / Math.max(bow[1], 1), away = ((no < 0.5 ? w[0] - X : no < 1.5 ? X - w[0] : Y - w[0]) - w[1] - bow[2] * e * e * 4) / 3.4; if (e < 0.5) v -= w[2] * Math.pow(Math.max(Math.cos(e * Math.PI), 0), 1.4) * Math.exp(-away * away) } D[(row * W + x) * 4] = f16(v) } }
  b.box = [l, T - 1 - d, r, T - 1 - t]
}
P.swell.native = (b, dt) => {
  if (b.isFlat && !P.stir.any) return
  const { W, H } = b, tick = Math.min(dt, 0.1) / 2, pace = Math.min(14.5, 0.62 / Math.max(tick, 0.0001)), k = pace * pace * tick, keep = Math.exp(-tick * 1.05), stir = P.stir.data
  let busy = false; const C = P.calm.data
  for (let turn = 0; turn < 2; turn++) {
    const D = b.data, N = b.spare && b.spare.length === D.length ? b.spare : new Float32Array(D.length), up = W * 4
    for (let y = 1; y < H - 1; y++) for (let x = 1, i = (y * W + 1) * 4; x < W - 1; x++, i += 4) {
      if (C[i] % 4 > 1.5) { N[i] = 0; N[i + 1] = 0; continue }
      const a = D[i], v = (D[i + 1] + ((C[i] > 3.5 ? a : D[i - 4]) + (C[i + 1] > 0.5 ? a : D[i + 4]) + (C[i + 2] > 0.5 ? a : D[i - up]) + (C[i + 3] > 0.5 ? a : D[i + up]) - 4 * a) * k) * keep, h = (a + v * tick) * 0.9965 - (turn > 0 ? stir[i] : 0)
      if (Math.abs(h) < 0.0004 && Math.abs(v) < 0.002) { N[i] = 0; N[i + 1] = 0 } else { N[i] = f16(h); N[i + 1] = f16(v); busy = true }
    }
    b.spare = D; b.data = N
  }
  b.isFlat = !busy
}
process.on('exit', () => { try { import.meta && (globalThis.process.getBuiltinModule('fs').unlinkSync(file)) } catch {} })
export { S, writePng }
export const NIGHT = [0.086, 0.102, 0.224], DAY = [0.769, 0.851, 0.894]
// Windows of different kinds, in points: the message box in each, and how far the title goes.
export const LAYOUT = {
  side: { width: 1710, height: 1069, box: [612, 1345, 910] },
  other: { width: 1710, height: 1069, box: [281, 1014, 910] },
  rail: { width: 1710, height: 1070, box: [436, 1204, 821], title: 288 },
  pane: { width: 1710, height: 1070, box: [280, 1009, 889], title: 288 },
  plain: { width: 1710, height: 1070, box: [595, 1364, 821], title: 288 },
  half: { width: 855, height: 1069, box: [61, 794, 910] },
  desk: { width: 2560, height: 1400, box: [1037, 1770, 1240] },
}
export const dayOfYear = (y, m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 0)) / 86400000)
export function layout(name) {
  const o = LAYOUT[name], { width: w, height: h, box: [l, r, t] } = o
  if (o.title) S.G.values.title = o.title
  return { size: [w, h], composer: [l / w, 30 / h, r / w, 1 - t / h] }
}
export const go = (secs, opt, each) => { const n = Math.round(secs * 30); for (let i = 0; i < n; i++) { S.run(1 / 30, { ...opt, draw: false }); each?.(S.time) } }
export const draw = opt => { S.run(1 / 30, { ...opt, draw: true }); const b = P.art, o = new Uint8Array(b.W * b.H * 3); for (let y = 0; y < b.H; y++) for (let x = 0; x < b.W; x++) for (let j = 0; j < 3; j++) o[(y * b.W + x) * 3 + j] = Math.round(b.data[((b.H - 1 - y) * b.W + x) * 4 + j] * 255); return { rgb: o, w: b.W, h: b.H } }
export const col = (b, c, r) => Array.from(b.data.slice((r * b.W + c) * 4, (r * b.W + c) * 4 + 4))
export const MODES = ['rest', 'trip', 'round', 'graze', 'follow', 'visit', 'eat', 'dart', 'call', 'leave', 'leap', 'gone']
export const who = () => Array.from({ length: P.koi.H }, (_, i) => i).map(i => { const a = col(P.koi, 0, i), b = col(P.koi, 1, i), m = col(P.koi, 2, i), L = col(P.koi, 5, i); return `${MODES[m[0]]}@${a[0].toFixed(0)},${a[1].toFixed(0)} L${L[1]} len${L[0]}` }).join(' | ')
export function sheet(out, shots, cols, k = 2) {
  const w = Math.max(...shots.map(s => s.w)), h = Math.max(...shots.map(s => s.h)), rows = Math.ceil(shots.length / cols), W = cols * (w + 3), H = rows * (h + 3), rgb = new Uint8Array(W * H * 3).fill(120)
  shots.forEach((s, i) => { const ox = (i % cols) * (w + 3), oy = Math.floor(i / cols) * (h + 3); for (let y = 0; y < s.h; y++) rgb.set(s.rgb.subarray(y * s.w * 3, (y + 1) * s.w * 3), ((oy + y) * W + ox) * 3) })
  writePng(out, rgb, W, H, k); console.log(out, W, H)
}
export const crop = (s, x, y, w, h) => { const rgb = new Uint8Array(w * h * 3); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let q = 0; q < 3; q++) rgb[(j * w + i) * 3 + q] = s.rgb[((y + j) * s.w + x + i) * 3 + q]; return { rgb, w, h } }
