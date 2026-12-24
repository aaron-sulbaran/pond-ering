// A picture of the pond in a real window, as the app plays it. Where the message box and the panels really are is drawn in orange.
// node checks/shot.mjs plain|rail|shut|pane|desk|tile dark|light box|nobox [seconds]
import { S, P, NIGHT, DAY, go, draw, writePng, col } from './kit.mjs'
S.G.strict = false; S.G.capped = true; const [name, mode = 'dark', box = 'box', secs = '7'] = process.argv.slice(2), [W, H, list, right] = { plain: [1710, 1070, 250, 0], rail: [1710, 1070, 250, 321], shut: [1710, 1070, 0, 0], pane: [1710, 1070, 250, 669], desk: [2560, 1400, 250, 321], tile: [855, 1070, 0, 0] }[name]
const p = W - list - right, b = Math.min(769, p - 64), m = list + p / 2, L = m - b / 2, R = m + b / 2
S.G.mid = mode === 'light' ? DAY : NIGHT; S.G.values = { date: 358, moon: 0.5, title: 288, chat: Math.floor(p / 7.826) }
const opt = { size: [W, H], composer: box === 'box' ? [L / W, 0.03, R / W, 0.17] : [0, 0, 0, 0] }; if (+secs) go(+secs, opt); const s = draw(opt), k = S.shrink(W, H) / 4
const put = (x, y) => { if (x < 0 || y < 0 || x >= s.w || y >= s.h) return; const q = (Math.floor(y) * s.w + Math.floor(x)) * 3; s.rgb[q] = 235; s.rgb[q + 1] = 120; s.rgb[q + 2] = 80 }
const [l, r, t, e] = [L * k, R * k, (H - 249) * k, (H - 34) * k]; for (let x = l; x <= r; x++) { put(x, t); put(x, e) } for (let y = t; y <= e; y++) { put(l, y); put(r, y) } for (const x of [list, W - right - 1]) for (let y = 0; y < s.h; y += 6) if (x > 0 && x < W - 2) put(x * k, y)
writePng(`real-${name}-${mode}${box === 'box' ? '' : '-nobox'}${secs === '7' ? '' : '-' + secs}.png`, s.rgb, s.w, s.h, 3); console.log(name, 'koi', col(P.hub, 3, 0)[2], 'shown', col(P.hub, 9, 0)[3].toFixed(2))
