// Is the pond where the app is, and never seen anywhere else? The app is played the way it behaves: in a big window it counts in
// bigger points, it tells the chat's width a little after the message box has moved, it eases that number, and it may never say
// where the box is, or stop saying it. Panels come and go in many orders. Only the layout runs, so this is quick.
import { S, P, col } from './kit.mjs'
S.G.always = new Set([P.hub]); S.G.strict = false; S.G.eased = true; S.G.capped = true
let GUT = 0 // what the message box leaves free beside it, where that is not what was measured
let LETTER = 7.826 // how wide the app's letters are. One day that may change
const dt = 1 / 30, [part = 0, parts = 1] = process.argv.slice(2).map(Number)
let W = 1710, H = 1070, ran = 0, frames = 0; const wrong = [], cells = () => S.shrink(W, H) / 4
const wide = (list, right) => Math.floor((W - list - right) / LETTER), boxIn = p => Math.min(769, p - (GUT || (p < 700 ? 24 : 64))), across = (list, right) => Math.floor(boxIn(W - list - right) / LETTER)
const boxOf = (list, right) => { const p = W - list - right, b = boxIn(p), m = list + p / 2; return { boxL: m - b / 2, boxR: m + b / 2, list, end: W - right } }
const hub = () => { const a = col(P.hub, 0, 0), b = col(P.hub, 1, 0), k = cells(); return { boxL: a[2] / k, boxR: a[3] / k, list: b[1] / k, end: b[2] / k, shown: col(P.hub, 9, 0)[3] } }
const goal = {}, now = { list: 0, right: 0, isTold: false, box: null }
const off = (g, w) => Object.keys(w).filter(k => Math.abs(g[k] - w[k]) > 13) // about three art pixels
let astray = 0, isBad = false, faded = 0
// One frame. Nothing may be seen in a wrong place for longer than it takes to go under.
const frame = truth => {
  for (const k in goal) S.G.values[k] = (S.G.values[k] ?? 0) + (goal[k] - (S.G.values[k] ?? 0)) * (1 - Math.exp(-dt / 0.3))
  const b = now.box; S.run(dt, { size: [W, H], composer: b ? [b.boxL / W, 0.03, b.boxR / W, 0.17] : [0, 0, 0, 0], draw: false }); frames++
  const h = hub(); if (S.frame > 1 && faded - h.shown > 0.25) wrong.push(`cut from ${faded.toFixed(2)} to ${h.shown.toFixed(2)}`); faded = h.shown; astray = off(h, truth).length && h.shown > 0.3 ? astray + dt : 0; if (astray > 0.36) isBad = true
}
const run = (secs, truth) => { for (let i = 0; i < Math.round(secs * 30); i++) frame(truth) }
const say = (what, truth) => { ran++; const h = hub(), o = off(h, truth); if (isBad) wrong.push(`${what}: seen in the wrong place`); if (o.length) wrong.push(`${what}: ` + o.map(k => `${k} ${h[k].toFixed(0)} not ${truth[k].toFixed(0)}`).join(', ')); else if (h.shown < 0.95) wrong.push(`${what}: still hidden`); isBad = false; astray = 0 }
const start = (what, list, right, { box = true, late = 0, boxLate = 0, quiet = false } = {}) => {
  S.restart(); faded = 0; for (const k in goal) delete goal[k]; S.G.values = { date: 357, title: 288 }; const truth = boxOf(list, right); now.box = box && !boxLate ? truth : null; if (!late) { goal.chat = wide(list, right); goal.letters = across(list, right); S.G.values.chat = goal.chat; S.G.values.letters = goal.letters } else S.G.values.chat = 0
  isBad = false; astray = 0; if (late) { if (quiet) now.box = null; run(late, truth); goal.letters = across(list, right); if (quiet) { isBad = false; astray = 0; if (box) now.box = truth } goal.chat = wide(list, right) } if (boxLate) { run(boxLate, truth); if (box) now.box = truth } run(2.4, truth); say(what, truth)
}
// From one layout to the next: the box first, then its width in a few steps, as a sliding panel is told of.
const then = (what, list, right, { box = true, steps = 1, wait = 0.2 } = {}) => {
  const was = goal.chat, to = wide(list, right), truth = boxOf(list, right), old = now.box; for (let n = 1; n <= steps; n++) { const u = n / steps; now.box = !box ? null : old ? Object.fromEntries(Object.keys(truth).map(k => [k, old[k] + (truth[k] - old[k]) * u])) : truth; run(wait, truth); goal.chat = Math.round(was + (to - was) * u); if (n < steps) run(0.1, truth) }
  goal.letters = across(list, right); run(2.6, truth); say(what, truth)
}
const jobs = []
for (const [w, h] of [[1710, 1070], [1512, 945], [2560, 1400], [1280, 800], [1920, 1080]]) for (const mode of ['box', 'no box', 'comes and goes']) jobs.push(() => {
  W = w; H = h; let turn = 0; const how = () => ({ box: mode === 'box' || (mode === 'comes and goes' && turn++ % 2 === 0) }), on = `${w} by ${h}, ${mode}: `, wideEnough = w > 1500
  start(on + 'opens with the list', 250, 0, how()); then(on + 'the column opens', 250, 321, how()); then(on + 'and shuts', 250, 0, how()); then(on + 'the list shuts', 0, 0, how()); then(on + 'the column opens beside no list', 0, 321, how()); then(on + 'the list opens beside the column', 250, 321, how()); then(on + 'both shut', 0, 0, how()); then(on + 'both open', 250, 321, how()); then(on + 'the list shuts beside the column', 0, 321, how()); then(on + 'the column shuts', 0, 0, how()); then(on + 'the list slides open', 250, 0, { ...how(), steps: 4, wait: 0.05 }); then(on + 'and slides shut', 0, 0, { ...how(), steps: 4, wait: 0.05 }); then(on + 'and opens', 250, 0, how())
  if (wideEnough) { then(on + 'another pane opens', 250, 669, how()); then(on + 'and closes', 250, 0, how()); start(on + 'opens with a pane', 250, 669, how()) }
  for (const [l, r] of [[250, 321], [0, 0], [0, 321]]) { start(`${on}opens with ${l} and ${r}`, l, r, how()); start(`${on}opens with ${l} and ${r}, told half a second late`, l, r, { ...how(), late: 0.5 }) }
  if (mode === 'box') for (const [l, r] of [[250, 0], [250, 321], [0, 321]]) for (const boxLate of [0.3, 1.2]) start(`${on}opens with ${l} and ${r}, the box ${boxLate}s late`, l, r, { boxLate })
  for (const mine of [220, 270, 300, 340]) { start(on + 'opens', 250, 0, how()); then(`${on}the list is dragged to ${mine}`, mine, 0, { ...how(), steps: 5, wait: 0.03 }); then(`${on}at ${mine}, the column opens`, mine, 321, how()); then(`${on}at ${mine}, it shuts`, mine, 0, how()) }
})
// Cases that went wrong once: a list dragged slowly, a clear in the middle of a change, a chat of no width, a pane twice the list's
// width, and an app that says nothing for a long time and then does.
const DRAG = (box, wait) => () => { W = 1710; H = 1070; start('opens', 250, 0, { box }); for (let mine = 258; mine <= 338; mine += 8) { const truth = boxOf(mine, 0); now.box = box ? truth : null; goal.chat = wide(mine, 0); run(wait, truth) } run(3, boxOf(338, 0)); say(`the list is dragged slowly to 338, ${wait}s a step${box ? '' : ', no box'}`, boxOf(338, 0)) }
for (const box of [true, false]) for (const wait of [0.2, 0.5]) jobs.push(DRAG(box, wait))
for (const box of [true, false]) for (const [a, b] of [[[250, 0], [250, 321]], [[250, 321], [250, 0]], [[250, 0], [0, 0]], [[0, 0], [250, 0]]]) jobs.push(() => { W = 1710; H = 1070; start('opens', ...a, { box }); const truth = boxOf(...b); now.box = box ? truth : null; goal.chat = wide(...b); frame(truth); S.clear(); faded = 0; run(3, truth); const what = `a clear while ${a} becomes ${b}${box ? '' : ', no box'}`; say(what, truth); then(what + ', and back', ...a, { box }) })
jobs.push(() => { W = 1710; H = 1070; for (const box of [true, false]) { start('opens', 250, 0, { box }); const truth = boxOf(250, 0); now.box = null; goal.chat = 0; run(4, truth); say('the chat has no width for a while', truth) } })
jobs.push(() => { W = 1710; H = 1070; for (const wait of [0.2, 0.5, 0.8]) { start('opens', 250, 0); then(`a pane of 500 opens, its width ${wait}s after the box`, 250, 500, { wait }); then('and closes', 250, 0, { wait }) } })
jobs.push(() => { W = 1710; H = 1070; for (const late of [3, 4]) { start(`told after ${late}s`, 250, 0, { late, quiet: true }) } })
// The app's letters get wider or narrower one day. Once the box has been seen, the pond knows, with or without it.
for (const letter of [7.2, 8.4, 9.1]) jobs.push(() => { LETTER = letter; W = 1710; H = 1070; const on = `letters ${letter} wide: `; start(on + 'opens', 250, 0); then(on + 'the column opens', 250, 321); then(on + 'the list shuts', 0, 321); then(on + 'both shut', 0, 0); then(on + 'both open, no box', 250, 321, { box: false }); then(on + 'the column shuts, no box', 250, 0, { box: false }); then(on + 'a pane opens', 250, 669); LETTER = 7.826 })
// The app can go on saying where the box was before the panels changed, as it did once after a Mac had slept. The chat's width is
// right all the same, so the pond goes by that. A new start with an old box is no different.
const stuck = (what, list, right) => { const old = now.box; goal.chat = wide(list, right); goal.letters = across(list, right); const truth = boxOf(list, right); now.box = old; run(3, truth); say(what, truth) }
// One panel at a time: of two that change in the same second nobody could tell which is which. And in a wide window a start with an
// old box and a pane of any width looks like a list and a pane somebody dragged.
const ROOMS = [[250, 0], [250, 321], [0, 321], [0, 0], [250, 671]], isStep = (a, b) => a !== b && (a[0] === b[0]) !== (a[1] === b[1])
for (const [w, h] of [[1710, 1070], [1512, 945], [2560, 1400]]) for (const was of ROOMS) for (const is of ROOMS) if (isStep(was, is)) jobs.push(() => {
  W = w; H = h; const on = `${w} by ${h}, the box stuck where ${was} had it: `
  start(on + 'opens', ...was); run(3, now.box); stuck(`${on}it becomes ${is}`, ...is)
  let at = is; for (const next of ROOMS) if (next !== was && isStep(at, next)) { stuck(`${on}then ${next}`, ...next); at = next }
  now.box = boxOf(...is); goal.chat = wide(...is); goal.letters = across(...is); run(3, now.box); say(on + 'and the app says it right again', now.box)
  if (w > 2000 && is[1] > 400) return
  const truth = boxOf(...is); S.restart(); faded = 0; S.G.values = { date: 357, title: 288, chat: wide(...is), letters: across(...is) }; Object.assign(goal, { chat: wide(...is), letters: across(...is) }); now.box = boxOf(...was); isBad = false; astray = 0; run(3, truth); say(`${on}starts anew as ${is}`, truth)
})
// The two that were seen: the box where a wide pane had left it, and the letters told late.
jobs.push(() => { W = 1710; H = 1070; start('a wide pane', 250, 671); run(3, now.box); goal.chat = wide(250, 0); let t = boxOf(250, 0); run(3, t); say('the pane shuts, the box and its letters stay', t); goal.chat = wide(250, 321); goal.letters = across(250, 321); t = boxOf(250, 321); run(3, t); say('the column opens, the box stays', t) })
// The width comes in steps whose length the pond only knows on average, and it can come well after the box. A box that is right has to
// be believed all the same, whatever stands beside the chat.
const ANY = [[250, 0], [0, 0], [0, 321], [250, 321], [0, 400], [250, 400], [0, 669], [300, 0], [300, 500]]
for (const [w, h] of [[1710, 1070], [1512, 945], [2560, 1400]]) for (const to of ANY) jobs.push(() => {
  W = w; H = h; const truth = boxOf(...to), tell = first => { for (const k in goal) S.G.values[k] = (S.G.values[k] ?? 0) + (goal[k] - (S.G.values[k] ?? 0)) * (1 - Math.exp(-first / 0.3)) }
  for (const late of [0.1, 0.6]) for (const first of [0.016, 0.05, 0.1]) { S.restart(); faded = 0; for (const k in goal) delete goal[k]; S.G.values = { date: 357, title: 288, chat: 0, letters: 0 }; now.box = truth; isBad = false; astray = 0; run(late, truth); isBad = false; astray = 0; goal.chat = wide(...to); goal.letters = across(...to); tell(first); run(3, truth); say(`${w} by ${h}, opens with ${to}, the width ${late}s late and uneven by ${first}`, truth) }
  if (w === 1710) for (const from of ANY) if (from !== to) for (const lag of [0.3, 1.5, 2.5]) { start('opens', ...from); run(3, now.box); now.box = truth; run(lag, truth); isBad = false; astray = 0; goal.chat = wide(...to); goal.letters = across(...to); tell(0.05); run(3, truth); isBad = false; say(`${from} becomes ${to}, the width ${lag}s after the box`, truth) }
})
// A window changes its size and the app goes on saying where the box was, as a share of the window. And a chat right where the app may
// change how much room it leaves, with a pane of any width beside it.
jobs.push(() => { for (const [a, b] of [[1710, 855], [1512, 756], [1400, 800], [1000, 640], [855, 1710]]) { W = a; H = 1070; start(`${a} wide`, 0, 0); run(5, now.box); const old = now.box; W = b; const t = boxOf(0, 0), k = b / a; now.box = { ...old, boxL: old.boxL * k, boxR: old.boxR * k }; goal.chat = wide(0, 0); goal.letters = across(0, 0); run(3, t); say(`${a} becomes ${b}, the box stuck`, t); S.restart(); faded = 0; S.G.values = { date: 357, title: 288, ...goal }; isBad = false; astray = 0; run(3, t); say(`${b} starts anew with the box of ${a}`, t) } })
jobs.push(() => { for (const w of [1100, 1090, 1110, 950, 760]) for (const gut of [24, 40, 64]) for (const right of [0, 400]) if (w - right > 420) { W = w; H = 1070; GUT = gut; start(`${w} wide, a pane of ${right}, ${gut} beside the box`, 0, right) } GUT = 0 })
// Half a screen, and half a screen with the app zoomed in. The message box takes nearly all of it, and it may leave more or less
// room one day. The words lie seventeen points inside the box, and the calm water never ends before the box does.
jobs.push(() => { for (const w of [500, 594, 605, 660, 720, 760, 855]) for (const gut of [0, 24, 40, 64]) for (const box of [true, false]) { W = w; H = 1070; GUT = gut; const n = wrong.length; start(`${w} wide with ${gut || 'the measured room'} beside the box${box ? '' : ', no box'}`, 0, 0, { box }); if (gut && !box) wrong.length = n; const q = col(P.hub, 2, 0), a = col(P.hub, 0, 0), k = cells(), b = boxIn(w), l = (a[2] - 9 * q[0]) / k, r = (a[3] + 9 * q[1]) / k; if (l > (w - b) / 2 + 7 || r < (w + b) / 2 - 7) wrong.push(`${w} with ${gut}${box ? '' : ', no box'}: calm water from ${l.toFixed(0)} to ${r.toFixed(0)}, the box from ${((w - b) / 2).toFixed(0)} to ${((w + b) / 2).toFixed(0)}`) } GUT = 0 })
// Without the strip, the box has to do.
jobs.push(() => { for (const [w, h] of [[1710, 1070], [2560, 1400]]) { W = w; H = h; S.G.strip = false; start(`${w}, no strip`, 250, 321); then(`${w}, no strip, the column shuts`, 250, 0); S.G.strip = true } })
// A tile in a split view, and a window that changes size.
jobs.push(() => { W = 855; H = 1070; for (const box of [true, false]) { start('a tile' + (box ? '' : ', no box'), 0, 0, { box }) } W = 1710; start('a window', 250, 0); W = 1400; H = 900; then('it shrinks', 250, 0); W = 1710; H = 1070; then('and grows', 250, 0); start('a window, no box', 250, 0, { box: false }); W = 1400; then('it shrinks, no box', 250, 0, { box: false }) })
// Nobody ever says anything.
jobs.push(() => { W = 1710; H = 1070; for (const k in goal) delete goal[k]; S.G.values = { date: 357 }; S.restart(); now.box = null; const t = { boxL: 439, boxR: 1271, list: 0, end: 1710 }; run(2, t); ran++; if (hub().shown > 0.01) wrong.push('nobody says anything: shown too soon'); run(2, t); say('nobody says anything', t) })
jobs.forEach((job, i) => { if (i % parts === part) job() })
for (const w of wrong.slice(0, +(process.env.MOST || 8))) console.log('NO ', w)
console.log(`${wrong.length ? `${wrong.length} faults in` : 'all right:'} ${ran} layouts, ${frames} frames`)
process.exitCode = wrong.length ? 1 : 0
