// How many koi the pond asks for: a few always, more while its frames come on time, one at a time either way.
// Only the layout runs here, so this takes seconds. Whether they really come and go is crowdswim.mjs.
import { S, P, NIGHT, go, col, LAYOUT } from './kit.mjs'
S.G.always = new Set([P.hub]); S.G.strict = false; S.G.capped = true; S.G.mid = NIGHT
const BEFORE = { plain: 3, rail: 1, pane: 1 }, COLS = { plain: 186, rail: 145, pane: 101, real: 135 }, name = process.argv[2] || 'plain', o = LAYOUT[name], opt = { size: [o.width, o.height], composer: [0, 0, 0, 0] }
S.G.values = { date: 358, moon: 0.5, title: 288, chat: COLS[name] }
let stride = 1 / 30 // the app says an average, not the last frame's time
const log = []; let last = -1, jumps = 0, flips = 0
const n = () => col(P.hub, 3, 0)[2]
const watch = (secs, step) => { flips = 0; for (let t = 0; t < secs;) { const d = typeof step === 'function' ? step(t) : step; t += d; stride += (Math.min(d, 0.05) - stride) * 0.03; S.run(stride, { ...opt, draw: false }); const k = n(); if (k !== last) { if (last >= 0 && S.frame > 3) { flips++; if (Math.abs(k - last) > 1) jumps++ } log.push(`${S.time.toFixed(0)}s:${k}`); last = k } } return n() }
const FINE = 1 / 30, LATE = 0.05, ok = []
const is = (what, yes) => ok.push([what, yes])
const open = watch(20, FINE); is('room for more shows', name === 'pane' ? open >= BEFORE[name] : open > BEFORE[name]); is('never past seven', open <= 7)
is('a stumble sends nobody off', watch(1.5, LATE) === open && watch(20, FINE) === open)
let turn = 0; is('one frame in four late is fine', watch(60, () => (turn++ % 4 === 0 ? LATE : FINE)) === open)
is('a 75 Hz screen is not late', watch(60, 0.04) === open)
is('a busy Mac: as before', watch(90, LATE) === BEFORE[name]); is('and it stays there', watch(60, LATE) === BEFORE[name] && flips === 0)
is('quiet again: they come back', watch(150, FINE) === open); is('one at a time', jumps === 0)
const wrong = ok.filter(x => !x[1]).map(x => x[0])
console.log(`${name}: ${wrong.length ? 'WRONG ' + wrong.join(', ') : `all ${ok.length} right`}; ${log.join(' ')}`)
