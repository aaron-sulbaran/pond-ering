// Does the pond do what it should? Drives the CPU stand-in the way a person and a session would.
import { S, P, NIGHT, DAY, layout, go, draw, sheet, who, dayOfYear, col, MODES } from './kit.mjs'
let fails = 0; const ok = (name, pass, extra = '') => { if (!pass) fails++; console.log(pass ? 'ok  ' : 'FAIL', name, extra) }
const set = o => Object.assign(S.G.values, o), hub = (c, r) => col(P.hub, c, r), koi = (c, i) => col(P.koi, c, i), mode = i => MODES[koi(2, i)[0]]
const start = (name, o = {}) => { S.restart(); S.G.mid = NIGHT; S.G.values = { date: +(process.env.DATE || dayOfYear(2026, 11, 23)), moon: 0.48 }; Object.assign(S.G.values, o); const opt = layout(name); go(0.1, opt); return opt }
const H = 268, at = (x, y) => S.vec2(x * 4, (H - y) * 4)
const hover = (x, y, wx = x, wy = y, over = 0) => { S.G.pointers = [{ at: at(x, y), was: at(wx, wy), age: 1, down: 0, over, gone: 0 }] }
const press = (opt, x, y, over = 0) => { S.G.pointers = [{ at: at(x, y), was: at(x, y), age: 0, down: 1, over, gone: 0 }]; S.run(1 / 30, opt); S.G.pointers = [] }
const wave = () => { let m = 0; const D = P.swell.data; for (let i = 0; i < D.length; i += 4) m = Math.max(m, Math.abs(D[i])); return m } // the highest wave now
const isWater = (x, y) => { const b = [0, 1, 2, 3].map(q => { const v = hub(q, 0); return S.vec4(...v) }); return true }

const PART = +process.argv[2], ALL = [...Array(8 - 1).keys()]
if (PART === 1) { // habits
  const opt = start('side'), seen = {}, moving = []; let was = [], out = 0, n = 0, fast = 0
  go(+(process.env.LONG || 240), opt, t => { const m = ALL.map(mode); m.forEach((q, i) => { if (q !== was[i] && was[i]) seen[q] = (seen[q] || 0) + 1 }); was = m
    moving.push(m.filter(q => !['rest', 'round', 'graze', 'gone'].includes(q)).length)
    for (let i = 0; i < 3; i++) { const z = hub(4 + koi(4, i)[2], 0), a = koi(0, i); n++; if (a[0] < z[0] - 16 || a[0] > z[1] + 16) out++ } })
  ok('habits vary', ['trip', 'rest'].every(k => seen[k]), JSON.stringify(seen))
  const share = k => (moving.filter(m => m === k).length / moving.length * 100).toFixed(0) + '%'
  ok('one or two move at a time', moving.filter(m => m > 2).length / moving.length < 0.02, `none ${share(0)}, one ${share(1)}, two ${share(2)}, three ${share(3)}`)
  console.log('     outside its margin', (out / n * 100).toFixed(1) + '%', who())
}
if (PART === 2) { // the session waits
  const opt = start('side'); go(20, opt); set({ waiting: 1 }); let s = 0; while (s < 60 && !ALL.some(i => mode(i) === 'call' && koi(4, i)[3] === 1)) { go(0.5, opt); s += 0.5 }
  const i = ALL.find(i => mode(i) === 'call'), a = koi(0, i); ok('one koi comes to the box', s < 45, `in ${s} s, at ${a[0].toFixed(0)},${a[1].toFixed(0)} (box edge 336, top 227)`)
  go(6, opt); draw(opt); globalThis.called = draw(opt); set({ waiting: 0 }); go(1, opt); ok('and goes back', mode(i) === 'trip' || mode(i) === 'rest', mode(i))
}
if (PART === 3) { const opt = start('half'); go(20, opt); set({ waiting: 1 }); let s = 0; while (s < 90 && !ALL.some(i => mode(i) === 'call' && koi(4, i)[3] === 1)) { go(0.5, opt); s += 0.5 } ok('it comes in half a screen too', s < 80, `in ${s} s ${who()}`); go(5, opt); globalThis.half = draw(opt) }
if (PART === 4) { // typing
  const opt = start('side'); go(3, opt); set({ typing: 1 }); go(6, opt); ok('typing hushes the pond', hub(2, 1)[1] > 0.95, hub(2, 1)[1].toFixed(2)); const a = ALL.slice(0, 3).map(i => koi(0, i)); go(10, opt); const b = ALL.slice(0, 3).map(i => koi(0, i)); ok('and the koi all but stop', a.every((q, i) => Math.hypot(q[0] - b[i][0], q[1] - b[i][1]) < 4), a.map((q, i) => Math.hypot(q[0] - b[i][0], q[1] - b[i][1]).toFixed(1)).join(' ')); set({ typing: 0 }); go(10, opt); ok('it wakes again', hub(2, 1)[1] < 0.05) }
if (PART === 5) { // a press on open water
  const opt = start('side'); go(10, opt); const flat = wave(); press(opt, 400, 150); go(0.1, opt); ok('a press sends out a wave and leaves a crumb', wave() > 0.3 && hub(4, 2)[1] === 0 && hub(0, 2)[0] === 400, `highest ${flat.toFixed(2)} before, ${wave().toFixed(2)} after`); let s = 0; while (s < 60 && hub(4, 2)[1] === 0) { go(0.5, opt); s += 0.5 } ok('and the nearest koi eats it', s < 40, `after ${s} s`)
  press(opt, 230, 100); ok('a press on the words does nothing', hub(14, 1)[0] === 1); press(opt, 400, 150, 1); ok('nor one over the app', hub(14, 1)[0] === 1)
  const pad = [...Array(57).keys()].find(i => col(P.pads, i, 3)[2] === 1 && col(P.pads, i, 0)[2] > 10 && col(P.pads, i, 0)[0] > 360 && col(P.pads, i, 0)[0] < 424 && col(P.pads, i, 0)[1] > 10), q = col(P.pads, pad, 2)
  press(opt, q[0], q[1]); go(0.1, opt); ok('a press on a pad dips it', col(P.pads, pad, 1)[3] > 1 && Math.abs(col(P.pads, pad, 2)[2] - S.time) < 0.3, `pad ${pad} drift ${col(P.pads, pad, 1).map(v => v.toFixed(1))}`)
  const m = hub(8, 1); press(opt, m[0], m[1]); go(0.4, opt); ok('a press on the moon breaks it up', S.time - hub(8, 1)[2] < 1); globalThis.moon = draw(opt)
}
if (PART === 6) { // a fast sweep
  const opt = start('side'); go(8, opt); const y = koi(0, 0)[1]; let x = 340, n = 0; hover(x, y); go(0.1, opt); while (x < 424) { const w = x; x += 14; hover(x, y, w, y); S.run(1 / 30, opt); n++ } const high = wave()
  ok('a sweep leaves waves', high > 0.05, `highest ${high.toFixed(2)} after ${n} frames`); globalThis.sweep = draw(opt); S.G.pointers = []; go(0.3, opt); ok('and startles koi nearby', ALL.some(i => mode(i) === 'dart'), who()); go(9, opt); ok('which settle again', !ALL.some(i => mode(i) === 'dart'), who()); go(4, opt); ok('and the water lies flat again', wave() < 0.02, wave().toFixed(3)) }
if (PART === 7) { // a pointer that rests
  const opt = start('side'); let near = -1; go(155, opt); for (let s = 0; s < 60 && near < 0; s++) { go(1, opt); near = ALL.findIndex(i => mode(i) === 'rest') }
  const k = koi(0, near), z = hub(4 + koi(4, near)[2], 0), x = Math.min(Math.max(k[0] + (k[0] > (z[0] + z[1]) / 2 ? -30 : 30), z[0] + 6), z[1] - 6), y = Math.min(Math.max(k[1] + 20, 20), 250); hover(x, y); let s = 0; while (s < 30 && !ALL.some(i => mode(i) === 'visit')) { go(0.5, opt); s += 0.5 }
  const i = ALL.findIndex(i => mode(i) === 'visit'); ok('one koi comes to a resting pointer', i >= 0 && s < 5, `after ${s} s`); go(12, opt); if (i >= 0) console.log('     it is', Math.hypot(koi(0, i)[0] - x, koi(0, i)[1] - y).toFixed(1), 'cells away after 12 s'); go(20, opt); ok('and leaves after a while', !ALL.some(i => mode(i) === 'visit')); S.G.pointers = [] }
if (PART === 8) { // stepping away
  const opt = start('side'); go(5, opt); set({ away: 1 }); go(4.5, opt); const mid = hub(2, 1)[2]; go(5.5, opt); ok('away brings the pond up over about nine seconds', mid > 0.4 && mid < 0.6 && hub(2, 1)[2] === 1, `${mid.toFixed(2)} half way`); globalThis.away = draw(opt); hover(200, 100, 190, 100, 1); S.run(1 / 30, opt); hover(200, 100, 200, 100, 1); go(0.9, opt); ok('a moving pointer sinks it in under a second', hub(2, 1)[2] === 0); go(120, opt); ok('and it stays down while someone reads', hub(2, 1)[2] === 0); go(125, opt); ok('until four still minutes have gone by', hub(2, 1)[2] > 0.2, hub(2, 1)[2].toFixed(2)); S.G.pointers = [] }
if (PART === 9) { // panels come and go
  let opt = start('side'); go(12, opt); ok('it learns the list is open', Math.abs(hub(0, 1)[0] - 247) < 6, hub(0, 1)[0].toFixed(0)); opt = layout('other'); go(5, opt); const o = hub(1, 0); ok('another pane: it still knows where the water is', Math.abs(o[1] * 4 - 248) < 6 && Math.abs(o[2] * 4 - 1046) < 6, `${(o[1] * 4).toFixed(0)} to ${(o[2] * 4).toFixed(0)}`); go(60, opt); console.log('     ', who())
  opt = layout('side'); go(90, opt); ok('and everyone comes home', [0, 1, 2].every(i => mode(i) !== 'gone'), who()); globalThis.home = draw(opt) }
if (PART === 10) { // visitors answer too
  const guest = c => col(P.guest, c, 0), call = (n, opt) => { set({ special: n }); while (guest(0)[0] !== n) go(1 / 30, opt); set({ special: 0 }) }
  let opt = start('side'); go(12, opt); call(3, opt); go(4, opt); const f = guest(2), pad = guest(1)[3]; press(opt, f[0], f[1]); const early = guest(2)[3]; go(1, opt); ok('a press on the frog sends it off with a splash', early === 2 && guest(0)[0] === 0 && S.time - guest(5)[2] < 1, `pad ${pad}`)
  opt = start('side'); go(12, opt); call(12, opt); go(60, opt); const d = guest(2); press(opt, d[0], d[1]); go(0.1, opt); ok('a press on the duck pushes and spins it, and drops no crumb', guest(3)[1] > 5 && hub(4, 2)[1] === 1, guest(3).map(v => v.toFixed(1)).join())
  opt = start('side'); go(12, opt); const m = hub(8, 1); let a = 0; for (let n = 0; n < 75 && guest(0)[0] !== 14; n++) { const w = a; a += 0.26; hover(m[0] + Math.cos(a) * 20, m[1] + Math.sin(a) * 20, m[0] + Math.cos(w) * 20, m[1] + Math.sin(w) * 20); S.run(1 / 30, opt) } S.G.pointers = []; ok('circles drawn round the moon call the dragon', guest(0)[0] === 14, `after ${(a / 6.283).toFixed(1)} turns`); go(38, opt); ok('and it goes', guest(0)[0] !== 14)
  opt = start('side'); go(20, opt); set({ typing: 1 }); go(40, opt); ok('nobody comes while the person writes', guest(0)[0] === 0); set({ typing: 0 }); go(20, opt); ok('and somebody does soon after', guest(0)[0] > 0 || guest(0)[3] > 0, guest(0).map(v => v.toFixed(0)).join()) }
console.log(`part ${PART}: ` + (fails ? fails + ' FAILED' : 'all passed'))
