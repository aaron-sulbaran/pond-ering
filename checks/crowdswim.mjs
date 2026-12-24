// Do the extra koi really leave when they are asked to, and come back? The number asked for is set by hand, so it is short.
import { S, P, NIGHT, col, LAYOUT, MODES } from './kit.mjs'
const [name = 'plain', what = 'go', seed = '358'] = process.argv.slice(2), COLS = { plain: 186, rail: 145 }, o = LAYOUT[name], opt = { size: [o.width, o.height], composer: [0, 0, 0, 0], draw: false }
S.G.strict = true; S.G.capped = true; S.G.mid = NIGHT; S.G.values = { date: +seed, moon: 0.5, title: 288, chat: COLS[name] }
const want = () => col(P.hub, 3, 0)[2], mode = i => MODES[col(P.koi, 2, i)[0]], live = () => Array.from({ length: P.koi.H - 1 }, (_, i) => i).filter(i => mode(i) !== 'gone')
const set = v => { P.hub.data[(2 * P.hub.W + 12) * 4 + 3] = v }, run = (secs, v) => { for (let i = 0; i < secs * 30; i++) { if (v !== undefined) set(v); S.run(1 / 30, opt) } }
S.run(1 / 30, opt); run(1, what === 'go' ? 1 : 0); if (what === 'come') { for (let i = want(); i < P.koi.H - 1; i++) P.koi.data[(i * P.koi.W + 2) * 4] = 11; run(1, 0) } const start = live().length; let done = -1
for (let s = 0; s < 75 && done < 0; s++) { run(1, what === 'go' ? 0 : 1); if (live().length === want()) done = s + 1 }
const inside = live().filter(i => { const [x] = col(P.koi, 0, i), l = col(P.hub, 0, 0)[2], r = col(P.hub, 0, 0)[3]; return x > l && x < r && mode(i) === 'rest' })
console.log(`${name} ${what}: ${done > 0 && start !== want() && !inside.length ? 'right' : 'WRONG'}, from ${start} to ${live().length} of ${want()} in ${done}s; resting under the words ${inside.length}; ${live().map(i => mode(i)).join(' ')}`)
