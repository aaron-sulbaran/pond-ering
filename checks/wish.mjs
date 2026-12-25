// Does the pond do what the person chose? node checks/wish.mjs koi|swim|caller|visitors|movement|pads [layout] [which]
import { S, P, NIGHT, col, LAYOUT, MODES } from './kit.mjs'
import { wishOf } from '../plugin/hooks/wishes.ts'
const [part = 'koi', name = 'rail', extra = ''] = process.argv.slice(2), COLS = { plain: 186, rail: 145, pane: 101 }, o = LAYOUT[name], opt = { size: [o.width, o.height], composer: [0, 0, 0, 0], draw: false }
S.G.strict = false; S.G.capped = true; S.G.mid = NIGHT
const say = [], is = (what, yes, more = '') => say.push([what, yes, more])
const start = (w, date = 358) => { S.restart(); S.G.values = { date, moon: 0.5, title: 288, chat: COLS[name], wish: wishOf(w) } }
const run = (secs, each) => { for (let i = 0; i < secs * 30; i++) { S.run(1 / 30, opt); each?.() } }
const asked = () => col(P.hub, 3, 0)[2], mode = i => MODES[col(P.koi, 2, i)[0]], ALL = [0, 1, 2, 3, 4, 5, 6], live = () => ALL.filter(i => mode(i) !== 'gone').length
if (part === 'koi') { // only the layout runs
  S.G.always = new Set([P.hub])
  start({}); run(6); const auto = asked()
  for (const k of [0, 1, 2, 3, 4, 5, 6]) { start({ koi: k }); run(6); is(`${k} koi`, asked() === (name === 'pane' ? Math.min(k, 1) : k), `asked ${asked()}`) }
  is('left to itself it is as before', auto === { plain: 7, rail: 4, pane: 1 }[name] || name !== 'pane' && auto > 2, `${auto}`)
  start({ koi: 6 }); run(2); for (let i = 0; i < 100 * 30; i++) S.run(0.05, opt); is('a busy computer still sends some away', asked() <= { plain: 3, rail: 2, pane: 1 }[name], `${asked()}`)
}
if (part === 'swim') { // asked in the middle of things, they leave and come back
  const times = []; start({ koi: 5 }); run(4); is('five to begin with', live() === 5, `${live()}`)
  for (const k of [2, 0, 3]) { S.G.values.wish = wishOf({ koi: k }); let s = 0; while (live() !== k && s < 80) { run(1); s++ } times.push(`${k} in ${s}s`); is(`then ${k}`, live() === k, `${live()}`) }
  is('nobody left behind', ALL.filter(i => mode(i) !== 'gone').every(i => Number.isFinite(col(P.koi, 0, i)[0])), times.join(', '))
}
if (part === 'caller') { // one waits at the message box when fewer are asked for
  for (const k of [0, 2]) { start({ koi: 5 }); run(4); S.G.values.waiting = 1; let s = 0; while (!ALL.some(i => mode(i) === 'call' && col(P.koi, 4, i)[3] > 0.5) && s < 60) { run(1); s++ } const came = s; S.G.values.wish = wishOf({ koi: k }); s = 0; while (live() > k && s < 60) { run(1); s++ } is(`${k} while one waits`, came < 60 && live() === k, `it came in ${came}s; ${live()} left after ${s}s`); if (k) { run(30); is('and one of those comes instead', ALL.some(i => mode(i) === 'call' && i < k), ALL.slice(0, 5).map(mode).join(' ')) } }
}
if (part === 'visitors') { // one setting at a time, so they can run side by side: none, sometimes or often
  S.G.always = new Set([P.hub, P.calm, P.guest, P.koi, P.pads]); const kinds = {}, MINUTES = 6; let was = 0, animals = 0, alone = 0
  start({ visitors: extra || 'often' }, 120); run(MINUTES * 60, () => { const k = col(P.guest, 0, 0)[0]; if (k > 0.5 && was < 0.5) { kinds[k] = (kinds[k] || 0) + 1; if (k < 4 || k > 7) animals++ } if (k < 0.5) alone++; was = k })
  const empty = alone / (MINUTES * 1800), more = `${JSON.stringify(kinds)}, ${animals} animals, nobody ${(empty * 100).toFixed(0)}% of the time`
  is(extra || 'often', extra === 'none' ? animals === 0 && empty === 1 : extra === 'sometimes' ? animals <= 4 && empty > 0.3 : animals >= 5 && empty < 0.3, more)
}
if (part === 'movement') { // the same: calm, normal or lively
  S.G.always = new Set([P.hub, P.calm, P.guest, P.koi, P.pads]); const was = [], far = []; let trips = 0, sum = 0, n = 0, most = 0
  start({ movement: extra || 'lively', visitors: 'none' }); run(160); run(240, () => { let going = 0; ALL.forEach(i => { const q = mode(i); if (q === 'trip') { going++; sum += col(P.koi, 0, i)[3]; n++; if (was[i] !== 'trip') trips++ } was[i] = q }); most = Math.max(most, going) })
  const pace = sum / Math.max(n, 1), more = `${trips} trips in four minutes, ${pace.toFixed(1)} a second, ${most} at most at once`
  is(extra || 'lively', most < 4 && (extra === 'calm' ? trips <= 4 && pace < 3.2 : extra === 'normal' ? trips > 2 && trips < 9 && pace > 3 : trips >= 9 && pace > 4.6), more)
}
if (part === 'pads') {
  S.G.always = new Set([P.hub, P.calm, P.pads]); const count = {}
  for (const p of ['few', 'normal', 'many']) { start({ pads: p }); run(5); let n = 0; for (let i = 0; i < P.pads.W; i++) if (col(P.pads, i, 3)[2] > 0.5) n++; count[p] = n }
  is('few, normal, many', count.few < count.normal * 0.7 && count.few > 3 && count.many > count.normal, JSON.stringify(count))
}
const wrong = say.filter(x => !x[1]); console.log(`${part} ${name}: ${wrong.length ? 'WRONG ' + wrong.map(x => x[0]).join(', ') : 'right'}; ${say.filter(x => x[2]).map(x => `${x[0]} (${x[2]})`).join('; ')}`); process.exitCode = wrong.length ? 1 : 0
