// Does any part of the pond flicker? The app stops a scene that does. On the CPU stand-in: how often each
// art pixel's brightness turns around in one second, and the largest patch over three a second in any 340 by 256 points.
import { S, P, NIGHT, DAY, layout, go, draw, dayOfYear, col, MODES } from './kit.mjs'
const [mode = 'dark', scene = 'quiet', secs = '9', warm = '6', name = 'side'] = process.argv.slice(2), fps = 10
S.G.strict = false; S.G.mid = mode === 'dark' ? NIGHT : DAY; S.G.values = { date: +(process.env.DATE || dayOfYear(2026, 11, 23)), moon: 0.48, special: +(process.env.SPECIAL || 0) }
if (process.env.CLIP) P.art.clip = process.env.CLIP.split(',').map(Number)
const opt = layout(name), kind = S.G.values.special; S.G.values.special = 0; go(+warm, opt)
if (kind) { S.G.values.special = kind; while (col(P.guest, 0, 0)[0] !== kind) go(1 / 30, opt); S.G.values.special = 0; go(+(process.env.AFTER || 1), opt) }
let shot = draw(opt)
const W = shot.w, Hh = shot.h, N = W * Hh, lin = Float32Array.from({ length: 256 }, (_, v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
const ext = new Float32Array(N), dir = new Int8Array(N), turns = Array.from({ length: fps }, () => new Uint8Array(N)), sum = new Uint8Array(N), need = +(process.env.NEED || 0.05)
let worst = 0, patch = 0, when = 0, spot = ''
const pt = (x, y, wx, wy, down = 0, age = 1) => [{ at: S.vec2(x * 4, (Hh - y) * 4), was: S.vec2(wx * 4, (Hh - wy) * 4), age, down, over: 0, gone: 0 }]
for (let f = 0; f < +secs * fps; f++) {
  for (let s = 0; s < 3; s++) {
    const n = f * 3 + s
    // A hand that stirs and stirs, and six quick presses on one spot.
    if (scene === 'stir') { const at = q => [388 + Math.sin(q * 2.2) * 32.5, 125 + Math.cos(q * 1.7) * 65], [x, y] = at(n / 9), [wx, wy] = at((n - 1) / 9); S.G.pointers = pt(x, y, wx, wy) }
    if (scene === 'frenzy') S.G.pointers = n % 7 === 0 && n < 42 ? pt(388, 187, 388, 187, 1, 0) : []
    if (scene === 'sweep') { const u = (n % 24) / 24, x = 340 + 84 * Math.abs(1 - 2 * u), w = 340 + 84 * Math.abs(1 - 2 * ((n - 1) % 24) / 24); S.G.pointers = pt(x, 90, w, 90) }
    if (scene === 'press') S.G.pointers = n % +(process.env.EVERY || 9) === 0 ? pt(395, 150, 395, 150, 1, 0) : []
    if (scene === 'moon') S.G.pointers = n % 20 === 0 ? pt(384, 80, 384, 80, 1, 0) : []
    if (scene === 'call') S.G.values.waiting = 1
    if (scene === 'low') S.G.values.special = 15
    if (scene === 'flip' && n === 90) S.G.mid = mode === 'dark' ? DAY : NIGHT
    if (s < 2) S.run(1 / 30, { ...opt, draw: false })
  }
  shot = draw(opt)
  const slot = turns[f % fps], px = shot.rgb
  for (let i = 0; i < N; i++) {
    const l = 0.2126 * lin[px[i * 3]] + 0.7152 * lin[px[i * 3 + 1]] + 0.0722 * lin[px[i * 3 + 2]]; sum[i] -= slot[i]; slot[i] = 0
    if (f === 0) { ext[i] = l; continue }
    const d = l - ext[i]
    if (dir[i] >= 0 && d > 0) { ext[i] = l; if (d > need && dir[i] === 0) dir[i] = 1 } else if (dir[i] <= 0 && d < 0) { ext[i] = l; if (-d > need && dir[i] === 0) dir[i] = -1 }
    if (dir[i] === 1 && ext[i] - l > need) { dir[i] = -1; ext[i] = l; slot[i] = 1 } else if (dir[i] === -1 && l - ext[i] > need) { dir[i] = 1; ext[i] = l; slot[i] = 1 }
    sum[i] += slot[i]; if (sum[i] > worst) worst = sum[i]
  }
  if (f % 2 === 0) for (let y = 0; y + 64 <= Hh; y += 32) for (let x = 0; x + 85 <= W; x += 42) { let n = 0; for (let j = y; j < y + 64; j++) for (let i = x; i < x + 85; i++) if (sum[j * W + i] > 3) n++; if (n > patch) { patch = n; when = f / fps; spot = `${x},${y}` } }
}
console.log(`${mode} ${scene} ${name}${kind ? ' visitor ' + kind : ''}: most turnarounds in a second on one pixel ${worst}; largest patch over 3 a second ${patch} art pixels of the 625 that count as too much; at ${when}s near ${spot}; ${Array.from({ length: P.koi.H }, (_, i) => i).map(i => MODES[col(P.koi, 2, i)[0]]).join(' ')}`)
