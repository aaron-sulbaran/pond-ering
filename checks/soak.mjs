// Rough handling with every number checked: random strokes, presses, layouts, panel sizes, visitors, day and night, slow frames.
import { S, P, NIGHT, DAY, layout, draw, col, MODES } from './kit.mjs'
let seed = +process.argv[2]; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, names = ['side', 'other', 'half', 'desk', 'rail', 'pane', 'plain']; S.G.capped = +process.argv[2] % 2 === 1
S.G.strict = true; S.G.mid = NIGHT; S.G.values = { date: Math.floor(r() * 366), moon: r() }; let name = 'side', opt = layout(name), was = null, x = 300, y = 100, drawn = 0, lost = 0, top = 0, wet = 0
for (let i = 0; i < 30 * +(process.argv[3] || 150); i++) {
  if (r() < 0.004) { name = names[Math.floor(r() * names.length)]; opt = layout(name) } if (r() < 0.004) S.G.mid = r() < 0.5 ? DAY : NIGHT; if (r() < 0.02) S.G.values.chat = r() < 0.3 ? 0 : Math.floor(r() * 420); if (r() < 0.01) S.G.values.special = Math.floor(r() * 15); if (r() < 0.006) S.G.values.waiting = r() < 0.5 ? 1 : 0; if (r() < 0.006) S.G.values.typing = r() < 0.3 ? 1 : 0; if (r() < 0.003) S.G.values.away = r() < 0.5 ? 1 : 0
  if (r() < 0.05) opt = { ...opt, composer: r() < 0.3 ? [0, 0, 0, 0] : layout(name).composer }
  const a0 = S.shrink(...opt.size), [W, H] = opt.size.map(v => v * a0), T = Math.floor(H / 4 + 0.999), go = r() < 0.5; if (go) { x = Math.min(Math.max(x + (r() - 0.5) * 90, -5), W / 4 + 5); y = Math.min(Math.max(y + (r() - 0.5) * 60, -5), T + 5) }
  const at = S.vec2(x * 4, H - y * 4); S.G.pointers = r() < 0.2 ? [] : [{ at, was: was ?? at, age: 1, down: 0, over: r() < 0.2 ? 1 : 0, gone: 0 }]; if (r() < 0.05) S.G.pointers.push({ at, was: at, age: 0, down: 1, over: 0, gone: 0 }); was = at
  const step = r() < 0.03 ? 0.4 : 1 / 30; if (i % 300 === 299) { S.run(step, { ...opt, draw: true }); drawn++ } else S.run(step, { ...opt, draw: false })
  if (!P.swell.isFlat) wet++; if (i % 5 === 0 && !P.swell.isFlat) for (let j = 0; j < P.swell.data.length; j += 4) top = Math.max(top, Math.abs(P.swell.data[j]))
  for (let k = 0; k < P.koi.H; k++) { const a = col(P.koi, 0, k), m = col(P.koi, 2, k)[0]; if (m !== 11 && !(a[0] > -90 && a[0] < W / 4 + 90 && a[1] > -90 && a[1] < T + 90)) lost++ }
}
console.log(`seed ${process.argv[2]}: ${S.frame} frames, ${drawn} drawn, no bad number; water moving ${(wet / S.frame * 100).toFixed(0)}% of the time, highest wave ${top.toFixed(2)}; koi out of the window ${lost}; ${Array.from({ length: P.koi.H }, (_, i) => i).map(i => MODES[col(P.koi, 2, i)[0]]).join(' ')}`)
