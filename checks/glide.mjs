// When panels move, nothing may slide into place in view: not the pads, not the moon. Nor may a pad of
// the old layout still be closing when the new one shows.
import { S, P, NIGHT, go, col } from './kit.mjs'
S.G.always = new Set([P.hub, P.guest, P.pads]); S.G.strict = false; S.G.capped = true; S.G.eased = true; S.G.mid = NIGHT
let W = 1710; const H = 1070, dt = 1 / 30, box = (l, r) => { const p = W - l - r, b = Math.min(769, p - 64), m = l + p / 2; return [(m - b / 2) / W, 0.03, (m + b / 2) / W, 0.17] }, chat = (l, r) => Math.floor((W - l - r) / 7.826); let bad = 0
for (const known of [true, false]) for (const [a, b] of [[[250, 0], [250, 321]], [[250, 321], [250, 0]], [[250, 0], [0, 0]], [[0, 0], [250, 321]], [[0, 0, 855], [250, 0, 1710]], [[250, 0, 1710], [0, 0, 855]]]) {
  W = a[2] ?? 1710; S.restart(); S.G.values = { date: 358, moon: 0.5, title: 288, chat: chat(...a) }; const at = q => ({ size: [W, H], composer: known ? box(...q) : [0, 0, 0, 0], draw: false }); for (let i = 0; i < 150; i++) S.run(dt, at(a))
  W = b[2] ?? 1710; let pads = 0, moon = 0, half = 0, isNew = false; for (let i = 0; i < 120; i++) { S.G.values.chat += (chat(...b) - S.G.values.chat) * (1 - Math.exp(-dt / 0.3)); S.run(dt, at(b)); isNew ||= col(P.hub, 7, 0)[3] > 0.5; if (isNew && col(P.hub, 9, 0)[3] > 0.05) { let k = 0; for (let n = 0; n < P.pads.W; n++) { const g = col(P.pads, n, 3)[2]; if (g > 0.01 && g < 0.99) k++ } half = Math.max(half, k) } if (col(P.hub, 9, 0)[3] > 0.05 && i > 6) { const m = col(P.hub, 8, 1), g = col(P.hub, 7, 0); moon = Math.max(moon, Math.hypot(m[0] - g[0], m[1] - g[1])); for (let n = 0; n < P.pads.W; n++) if (col(P.pads, n, 3)[2] > 0.3) { const home = col(P.pads, n, 0), at = col(P.pads, n, 2); pads = Math.max(pads, Math.hypot(at[0] - home[0], at[1] - home[1])) } } }
  const ok = pads < 4 && moon < 1.5 && !half; if (!ok) bad++; console.log(ok ? 'ok ' : 'NO ', `${a} to ${b}${known ? '' : ', no box'}: pads up to ${pads.toFixed(1)} and the moon ${moon.toFixed(1)} art pixels off in view, ${half} pads opening or closing`)
}
process.exitCode = bad ? 1 : 0
