// Random changes of panels and windows, one or several in a row, played by the clock on the wall: does the pond always end up where the
// app is, and how long does it take? node checks/chance.mjs <how many> <one|two|win|many> [frames a second] [first number]
import { S, P, col } from './kit.mjs'
S.G.always = new Set([P.hub]); S.G.strict = false; S.G.eased = true; S.G.capped = true
const LETTER = 7.826
let seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; seed ^= seed >>> 13; seed >>>= 0; return (seed >>> 0) / 4294967296 }
const pick = a => a[Math.floor(rnd() * a.length)]
export const boxIn = p => Math.min(769, p - (p < 700 ? 24 : 64))
export const place = ([W, list, right]) => { const p = W - list - right, b = boxIn(p), m = list + p / 2; return { W, list, right, end: W - right, boxL: m - b / 2, boxR: m + b / 2, chat: Math.floor(p / LETTER), letters: Math.floor(b / LETTER) } }
let H = 1070
const seen = (W, real = W) => { const a = col(P.hub, 0, 0), b = col(P.hub, 1, 0), k = (S.shrink(W, H) / 4) * (W / real); return { boxL: a[2] / k, boxR: a[3] / k, list: b[1] / k, end: b[2] / k, shown: col(P.hub, 9, 0)[3] } }
// plan: { first, moves: [{at, to, slide}], every, phase, chatLag: fn, isAhead }
export function play(plan, log) {
  S.restart()
  const { first, moves, every } = plan
  let from = first, cur = first, drawnW = first[0], lastW = first[0], sized = first[0], wAt = -9
  const at = now => { // actual layout at time now
    let l = first
    for (const m of moves) if (now >= m.at) { const u = m.slide ? Math.min(1, (now - m.at) / m.slide) : 1; l = [m.to[0], l[1] + (m.to[1] - l[1]) * u, l[2] + (m.to[2] - l[2]) * u] }
    return l
  }
  const a0 = place(first), told = { chat: a0.chat, letters: a0.letters }
  S.G.values = { date: 357, title: 288, ...told }
  let stride = 1 / 30, now = -4, box = a0, nextLook = -4 + plan.phase, queue = [], lastChat = a0.chat, lastLetters = a0.letters
  let newest = -1, newestL = -1, wrong = 0, worst = 0, worstAt = 0, words = 0, worstWords = 0, wordsAt = 0, blinks = 0, top = 0, last = 1, still = null
  const endAt = moves.at(-1).at + (moves.at(-1).slide || 0) + (plan.tail ?? 5) + every * 25
  // events of chat: final width told ahead or steps
  for (const [mi, m] of moves.entries()) {
    const f = place(m.to), until = moves[mi + 1]?.at ?? Infinity
    if (m.slide && !m.ahead) { for (let k = 1; k <= 3; k++) { const s = m.slide * k / 3; const p = place(at(m.at + s)); queue.push([m.at + s + m.lag, () => { if (m.at + s >= newest && m.at + s < until) { newest = m.at + s; told.chat = k === 3 ? f.chat : p.chat } }]) } }
    else queue.push([m.at + m.lag, () => { if (m.at >= newest) { newest = m.at; told.chat = f.chat } }])
    queue.push([m.at + (m.slide || 0) + m.lag + m.count, () => { if (m.at >= newestL) { newestL = m.at; told.letters = f.letters } }])
  }
  queue.sort((x, y) => x[0] - y[0])
  while (now < endAt) {
    const real = at(now), T = place(real)
    if (T.W !== lastW) { lastW = T.W; wAt = now }
    if (now - wAt >= (plan.strip ?? 0.5)) drawnW = lastW
    if (!plan.isLate || now - wAt >= (plan.strip ?? 0.5) - 0.05) sized = lastW
    if (now >= nextLook) { if (!plan.stuck) box = T; while (nextLook <= now) nextLook += 0.25 }
    while (queue.length && queue[0][0] <= now) queue.shift()[1]()
    stride += (Math.min(every, 0.05) - stride) * 0.03
    for (const k in told) S.G.values[k] += (told[k] - S.G.values[k]) * (1 - Math.exp(-stride / 0.3))
    S.run(stride, { size: [sized, H], picture: [drawnW, H], composer: plan.noBox ? [0, 0, 0, 0] : [box.boxL / box.W, 0.03, box.boxR / box.W, 0.17], draw: false })
    const h = seen(sized, T.W), after = place(at(now + every))
    if (now > 0) {
      const off = ['boxL', 'boxR', 'list', 'end'].some(k => Math.abs(h[k] - T[k]) > 13)
      // open water over the words, the list or a pane
      const over = h.boxL > T.boxL + 13 || h.boxR < T.boxR - 13 || h.list < T.list - 13 || h.end > T.end + 13
      wrong = off && h.shown > 0.3 ? wrong + every : 0; if (wrong > worst) { worst = wrong; worstAt = now }
      words = over && h.shown > 0.3 ? words + every : 0; if (words > worstWords) { worstWords = words; wordsAt = now }
      if (h.shown > last + 1e-6) top = h.shown; else if (h.shown < last - 1e-6 && top > 0.4) { if (top !== 9) blinks++; top = 0 }
      last = h.shown
      if (!off && h.shown > 0.95) still ??= now; else still = null
      if (log) console.log(now.toFixed(3), 'shown', h.shown.toFixed(2), 'pond', [h.list, h.boxL, h.boxR, h.end].map(x => x.toFixed(0)).join(' '), 'true', [T.list, T.boxL, T.boxR, T.end].map(x => x.toFixed(0)).join(' '), 'told', told.chat, 'box', box.boxL.toFixed(0), box.boxR.toFixed(0), 'b1y', (col(P.hub, 1, 1)[1] - S.time).toFixed(2), off ? 'OFF' : '', over ? 'OVER' : '')
    } else top = 0
    now += every
  }
  return { worst, worstAt, worstWords, wordsAt, blinks: blinks, still, final: seen(place(at(now)).W), truth: place(at(now)) }
}
export { rnd, pick }; export const setSeed = s => { seed = s }
if (process.argv[1].endsWith('chance.mjs')) {
  const N = +process.argv[2] || 300, mode = process.argv[3] || 'one', rate = process.argv[4] ? process.argv[4].split(',').map(Number) : [30, 10, 5]
  const Ws = [1710, 1512, 1440, 1280, 855]
  const rooms = W => W < 1000 ? [[W, 0, 0], [W, 0, 0]] : [[W, 0, 0], [W, 250, 0], [W, 0, 321], [W, 250, 321], [W, 250, W > 1600 ? 671 : 400], [W, 0, 500], [W, 0, 669]]
  const bad = [], stats = { still: [], words: [], blinks: 0, never: 0 }
  for (let n = 0; n < N; n++) {
    setSeed((n + +(process.argv[5] || 0)) * 7919 + 13); for (let q = 0; q < 5; q++) rnd()
    const every = 1 / pick(rate) * (0.95 + rnd() * 0.1)
    let W = pick(Ws), at = pick(rooms(W)), moves = [], t = 0.3
    const first = at, K = mode === 'one' ? 1 : mode === 'two' ? 2 : 4
    for (let k = 0; k < K; k++) {
      let to; const isWin = mode.includes('win') || rnd() < 0.15
      do { to = isWin || at[0] < 1000 ? pick(rooms(pick(Ws))) : pick(rooms(at[0])) } while (to.join() === at.join())
      moves.push({ at: t, to, slide: to[0] === at[0] ? pick([0, 0, 0.15, 0.3]) : 0, lag: pick([0, 0.02, 0.05, 0.1, 0.2, 0.3, 0.45]) , ahead: rnd() < 0.6, count: pick([0, 0.05, 0.3]) }); at = to; t += pick([0.15, 0.3, 0.5, 0.8, 1.2, 2])
    }
    const plan = { first, moves, every, phase: rnd() * 0.25, strip: 0.3 + (n % 7) * 0.1, isLate: n % 2 > 0, noBox: mode.includes('nobox') }
    const r = play(plan), end = r.still === null
    stats.still.push(end ? Infinity : r.still - moves.at(-1).at); stats.words.push(r.worstWords); stats.blinks += r.blinks; if (end) stats.never++
    bad.push({ n, plan, r })
  }
  const q = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))]
  console.log(`${mode}, ${N} of them: still after median ${q(stats.still, 0.5).toFixed(2)} p95 ${q(stats.still, 0.95).toFixed(2)} max ${q(stats.still, 1).toFixed(2)}; never ${stats.never}. Pond over words for median ${q(stats.words, .5).toFixed(2)} p95 ${q(stats.words, 0.95).toFixed(2)} max ${q(stats.words, 1).toFixed(2)}; blinks ${stats.blinks}`)
  bad.sort((a, b) => (b.r.still === null) - (a.r.still === null) || b.r.worstWords - a.r.worstWords)
  for (const b of bad.slice(0, +(process.env.SHOW || 6))) console.log(b.n, 'fps', (1 / b.plan.every).toFixed(0), 'words', b.r.worstWords.toFixed(2), '@', b.r.wordsAt.toFixed(2), 'still', b.r.still?.toFixed(2), 'blinks', b.r.blinks, JSON.stringify(b.plan.first), JSON.stringify(b.plan.moves.map(m => [m.at, m.to.join('/'), 's' + m.slide, 'l' + m.lag, m.ahead ? 'A' : '', 'c' + m.count])), 'ph', b.plan.phase.toFixed(2))
  if (stats.never) process.exitCode = 1
}
