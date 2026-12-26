// How long until the pond lies still again, in seconds on the wall, after the panels or the window change? The app is played by the
// clock: it looks for the message box four times a second, tells the chat's width a little later and its letters after that, and draws
// as often as the computer allows. The pond's own clock is slower: the app tells it an average of the time between frames that follows
// slowly and never counts more than a twentieth of a second.
import { S, P, col } from './kit.mjs'
S.G.always = new Set([P.hub]); S.G.strict = false; S.G.eased = true; S.G.capped = true
const LETTER = 7.826, H = 1070, most = +(process.env.LIMIT || 0)
const boxIn = p => Math.min(769, p - (p < 700 ? 24 : 64))
const place = ([W, list, right]) => { const p = W - list - right, b = boxIn(p), m = list + p / 2; return { W, list, end: W - right, boxL: m - b / 2, boxR: m + b / 2, chat: Math.floor(p / LETTER), letters: Math.floor(b / LETTER) } }
const seen = (W, real = W) => { const a = col(P.hub, 0, 0), b = col(P.hub, 1, 0), k = (S.shrink(W, H) / 4) * (W / real); return { boxL: a[2] / k, boxR: a[3] / k, list: b[1] / k, end: b[2] / k, shown: col(P.hub, 9, 0)[3] } }
// From one layout to the next. every: the seconds between frames. steps: over how many looks the panel slides.
function change(from, to, { every, steps = 1, isAhead = false, isLate = false, wide = 0.1, count = 0.35, phase = 0 }) {
  S.restart(); const a = place(from), b = place(to), told = { chat: a.chat, letters: a.letters }; S.G.values = { date: 357, title: 288, ...told }
  let stride = 1 / 30, at = 0, W = a.W, drawn = a.W, sized = a.W, box = a, still = null, wrong = 0, last = 1, top = 0, blinks = 0
  const frame = () => {
    stride += (Math.min(every, 0.05) - stride) * 0.03
    for (const k in told) S.G.values[k] += (told[k] - S.G.values[k]) * (1 - Math.exp(-stride / 0.3))
    S.run(stride, { size: [isLate ? sized : W, H], picture: [drawn, H], composer: [box.boxL / box.W, 0.03, box.boxR / box.W, 0.17], draw: false }); at += every
  }
  while (at < Math.max(5, every * 60)) frame()
  const events = [], mix = u => ({ W: b.W, boxL: a.boxL * (b.W / a.W) * (1 - u) + b.boxL * u, boxR: a.boxR * (b.W / a.W) * (1 - u) + b.boxR * u, chat: Math.round(a.chat + (b.chat - a.chat) * u), letters: b.letters })
  for (let n = 1; n <= steps; n++) { const u = n / steps, m = n === steps ? b : mix(u), look = phase + (n - 1) * 0.25; events.push([look, () => { W = b.W; box = m }], [look + wide, () => { told.chat = isAhead ? b.chat : m.chat }]); if (n === steps) events.push([look + count, () => { told.letters = b.letters }]) }
  // The picture under the pond is drawn anew after the size has held still. The app says the new size just before that (isLate).
  if (a.W !== b.W) events.push([phase + 0.45, () => { sized = b.W }], [phase + 0.5, () => { drawn = b.W }])
  events.sort((x, y) => x[0] - y[0]); const t0 = at; let lastTold = 0
  while (at - t0 < 60) {
    while (events.length && events[0][0] <= at - t0) { events.shift()[1](); lastTold = at - t0 }
    frame(); const h = seen(isLate ? sized : W, W), off = ['boxL', 'boxR', 'list', 'end'].some(k => Math.abs(h[k] - b[k]) > 13), now = at - t0
    // Coming up a good way and going under again is a blink.
    if (h.shown > last) top = h.shown; else if (h.shown < last && top > 0.4) { if (now > every * 1.5 && top < 1) blinks++; top = 0 } last = h.shown
    if (off && h.shown > 0.3) wrong += every
    if (!off && h.shown > 0.95) still ??= now; else still = null
    if (!events.length && still !== null && now - still > Math.max(3, every * 30)) break
  }
  return { still: still ?? Infinity, lastTold, wrong, blinks }
}
const CASES = {
  'the session list opens': [[1710, 0, 0], [1710, 250, 0]], 'the session list shuts': [[1710, 250, 0], [1710, 0, 0]],
  'a side pane opens': [[1710, 250, 0], [1710, 250, 671]], 'a side pane shuts': [[1710, 250, 671], [1710, 250, 0]],
  'the right column opens': [[1710, 250, 0], [1710, 250, 321]], 'the list shuts beside it': [[1710, 250, 321], [1710, 0, 321]],
  'a pane somebody dragged': [[1710, 0, 0], [1710, 0, 500]], 'the window goes to half': [[1710, 250, 0], [855, 0, 0]], 'the window goes back': [[855, 0, 0], [1710, 250, 0]], 'a half window narrows': [[855, 0, 0], [598, 0, 0]],
  'a window grows beside a wide pane': [[855, 0, 0], [1280, 250, 400]], 'it shrinks beside a wide pane': [[1280, 0, 0], [1100, 0, 400]], 'a big window shrinks beside one': [[1710, 250, 0], [1400, 250, 500]], 'and grows': [[1280, 250, 400], [1710, 250, 500]],
}
const RATES = process.argv[2] ? process.argv[2].split(',').map(n => 1 / n) : [1 / 30, 1 / 15, 1 / 10, 1 / 5]
let worst = 0; const rows = []
for (const [what, [from, to]] of Object.entries(CASES)) for (const how of ['', ', the box on its way', ', sliding', ', its size said late']) {
  const steps = how === '' ? 1 : how === ', sliding' ? 3 : how === ', its size said late' ? 1 : 2, isAhead = steps === 2, isLate = how === ', its size said late'
  if (isLate && from[0] === to[0]) continue
  const all = RATES.map(every => [0.02, 0.13, 0.21].map(phase => change(from, to, { every, steps, isAhead, isLate, phase })).sort((x, y) => y.still - x.still)[0])
  worst = Math.max(worst, ...all.map(r => r.still - r.lastTold)); rows.push([`${what}${how}`, ...all.map(r => `${r.still.toFixed(2)} (${r.wrong.toFixed(1)}${r.blinks ? ` b${r.blinks}` : ''})`)])
}
console.log(['seconds until still (in a wrong place, b: blinks)'.padEnd(52), ...RATES.map(r => `${Math.round(1 / r)}/s`.padEnd(16))].join(''))
for (const r of rows) console.log([r[0].padEnd(52), ...r.slice(1).map(x => x.padEnd(16))].join(''))
console.log(`at most ${worst.toFixed(2)} s after the last thing the app said`)
if (!(worst <= (most || 60))) process.exitCode = 1
