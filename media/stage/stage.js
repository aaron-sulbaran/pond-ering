// The film set. Every picture in the README is a scene here: a copy of the app's window with made-up content, or a drawing, and
// the demo's pond behind it. media/film.mjs opens this page, steps a scene frame by frame and keeps what it sees.
import { Pond } from '../../demo/pond.js'
import { MOMENTS } from '../../demo/life.js'

for (const n of ['company', 'bubbles', 'root', 'strider', 'breeze', 'fireflies', 'boat', 'old', 'whirl', 'frenzy']) delete MOMENTS[n]
const CELL = 4, set = document.getElementById('set'), FULL = new Date(2026, 11, 23, 22), make = (html, cls = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d }
// Icons are from Lucide (ISC license, in LUCIDE-LICENSE).
const ICON = {
  left: '<rect width="18" height="18" x="3" y="3" rx="2.5"/><path d="M8.5 3v18"/>', right: '<rect width="18" height="18" x="3" y="3" rx="2.5"/><path d="M15.5 3v18"/>', back: '<path d="m15 18-6-6 6-6"/>', next: '<path d="m9 18 6-6-6-6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  code: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>', chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>', share: '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>', rows: '<path d="M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>', laptop: '<path d="M18 5a2 2 0 0 1 2 2v9H4V7a2 2 0 0 1 2-2z"/><path d="M4 16 2.6 19.2h18.8L20 16"/>', branch: '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  mic: '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>', up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', note: '<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>', screen: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>', diff: '<path d="M12 3v14M5 10h14M5 21h14"/>', pages: '<rect width="13" height="13" x="8" y="8" rx="2"/><path d="M5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/>',
}
const icon = n => `<svg class="i" viewBox="0 0 24 24">${ICON[n]}</svg>`

// ---- made-up content ----
const SESSIONS = [['plant-journal', [['Morning reminders', 'on', ''], ['Dark mode for the journal', '', ''], ['Import old photos', '', 'new']]], ['recipe-box', [['Scale a recipe up or down', '', ''], ['Shopping list by aisle', '', 'ask']]], ['reading-club', [['Fix the footer on phones', '', ''], ['Page for next month’s book', '', 'new'], ['Vote for the next title', '', '']]], ['small-tools', [['Rename a folder of scans', '', ''], ['Clean up old downloads', '', '']]]]
const TALK = [['p', 'All 15 plants are in. The journal now opens on the one that needs water next.'], ['run', 'Edited 4 files'], ['mine', 'My fern never got a reminder last week. Can you see why?'], ['p', 'It’s still marked as away since August, so the journal skipped it. I turned that off and checked your other 14 plants. The rest are fine.'], ['run', 'Read 3 files, edited 1 file'], ['mine', 'Thanks. Also, the reminders go out at midnight. Can they wait until morning?'], ['p', 'They follow the server’s clock instead of yours. I’ll send them at 8 in the morning, in each person’s own time zone.'], ['run', 'Edited 2 files, ran the tests'], ['p', 'Done. I added a test for somebody who changes time zones on a trip, and all 23 tests pass.'], ['mine', 'Nice. Let people pick their own hour too.'], ['live', 'Reading the settings page']]

// The message bubble, the way the mod draws it (plugin/hooks/look.ts).
const PAD = [['#3a8468', 'M20 20h8v4h-8zM20 24h8v4h-8zM20 28h8v4h-8zM8 32h20v4h-20zM0 36h28v4h-28zM8 40h16v4h-16z'], ['#489070', 'M12 16h12v4h-12zM4 20h4v4h-4zM12 20h4v4h-4zM0 24h4v4h-4zM0 28h4v4h-4zM0 32h4v4h-4z'], ['#2f7662', 'M28 24h4v4h-4zM28 28h4v4h-4zM28 32h4v4h-4zM28 36h4v4h-4zM4 40h4v4h-4zM24 40h4v4h-4zM8 44h16v4h-16z'], ['#3f8b6e', 'M16 20h4v4h-4zM4 24h4v4h-4zM16 24h4v4h-4zM4 28h8v4h-8zM4 32h4v4h-4z']]
function bubble(el) {
  const w = el.offsetWidth, h = el.offsetHeight
  el.insertAdjacentHTML('afterbegin', `<svg width="${w}" height="${h}" style="position:absolute;left:0;top:0;overflow:visible" shape-rendering="crispEdges"><g transform="translate(0 ${h - 48})">${PAD.map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('')}</g><path fill="var(--bub)" d="M32 0H${w - 8}V4H${w - 4}V8H${w}V${h - 8}H${w - 4}V${h - 4}H${w - 8}V${h}H32V${h - 4}H28V${h - 8}H24V8H28V4H32Z"/></svg>`)
}

const bar = w => `<s style="display:block;width:${w}px;max-width:100%;height:11px;margin:5px 0;border-radius:3px;background:var(--faint);opacity:.55"></s>`
const place = (el, css) => Object.assign(el.style, Object.fromEntries(Object.entries(css).map(([k, v]) => [k, typeof v === 'number' ? v + 'px' : v])))
const paint = (cv, pond) => { cv.width = pond.W; cv.height = pond.H; place(cv, { width: pond.W * CELL, height: pond.H * CELL }); cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pond.draw().buffer), pond.W, pond.H), 0, 0) }

// ---- the window ----
export function windowOf(o) {
  const el = make('<canvas></canvas><div class="veil"></div><div class="chat"></div><div class="box"></div><div class="foot"></div><div class="side"></div><div class="bar"></div><div class="list"></div>', 'win'), q = c => el.querySelector(c); o.into.append(el)
  const s = { w: o.w, h: o.h, list: 0, panel: 0, title: 'Morning reminders', talk: TALK, say: '', lines: 1, mode: 'dark', date: FULL, ...o }
  q('.list').innerHTML = `<div class="lights"><i style="background:#ee6a5f"></i><i style="background:#f5bd4f"></i><i style="background:#61c454"></i></div><div class="tools">${icon('left')}${icon('back')}<span class="faint">${icon('next')}</span><div class="pair"><span>${icon('chat')}</span><span class="on">${icon('code')}</span></div></div><div class="rows">${SESSIONS.map(([g, rows]) => `<h6>${g} ${icon('down')}</h6>${rows.map(([t, on, dot]) => `<p class="${on}">${t}${dot !== '' || on ? `<b class="${dot}"></b>` : ''}</p>`).join('')}`).join('')}</div><div class="me0"><i>S</i>Sam${icon('down')}</div>`
  q('.side').innerHTML = `<h5>Environment</h5><p>${icon('laptop')}Local</p><p>${icon('folder')}plant-journal</p><p>${icon('branch')}morning-reminders</p><p>${icon('note')}Instructions</p><p>${icon('screen')}Remote Control<em class="sw"></em></p><hr><h5>Outputs</h5><p>${icon('pages')}Reminder times<em>Artifact</em></p><hr><h5>Changes</h5><p>${icon('diff')}<span class="plus">+48</span> −12</p>`
  q('.bar').innerHTML = `<span class="name">${s.title}</span><span class="dots">···</span><div class="btns">${icon('share')}<span class="rows0">${icon('rows')}</span>${icon('right')}</div>`
  q('.foot').innerHTML = `<span>${icon('folder')}plant-journal</span><span>${icon('laptop')}Local</span><span>${icon('branch')}morning-reminders</span><span class="r">Opus 5.6 <em>High</em></span>`
  const lay = () => {
    const pane = s.w - s.list - s.panel, box = Math.min(769, pane - 64), left = Math.round(s.list + (pane - box) / 2), tall = 59 + 21 * s.lines
    place(q('.list'), { transform: `translateX(${s.list - 250}px)` }); place(q('.side'), { transform: `translateX(${321 - s.panel}px)` }); q('.rows0').className = 'rows0' + (s.panel > 160 ? ' on' : '')
    place(q('.bar'), { left: s.list, right: 0 }); place(q('.box'), { left, width: box, bottom: 40, height: tall }); place(q('.foot'), { left: left + 14, width: box - 28 }); place(q('.chat'), { left: left + 20, width: box - 40, top: 44, bottom: 40 + tall }); place(q('.veil'), { left: left - 66, width: box + 132 })
    return { title: s.list + 18 + q('.name').offsetWidth + 46, open: { left: s.list, right: s.w - s.panel }, column: { left, right: left + box, top: s.h - 40 - tall }, buttons: s.panel ? 0 : 118 }
  }
  const words = () => { q('.box').innerHTML = `<div class="say${s.say ? ' typed' : ''}">${s.say ? s.say + '<u></u>' : 'Type / for commands'}</div><div class="row">${icon('plus')}${icon('mic')}<b>${icon('up')}</b></div>` }
  const talk = () => { q('.chat').innerHTML = (s.bars ? [['mine', bar(210)], ['p', bar(560) + bar(430)], ['run', bar(180)], ['p', bar(610) + bar(520) + bar(300)], ['mine', bar(330)], ['p', bar(540)]] : s.talk).map(([k, t]) => (k === 'mine' ? `<p class="mine"><span>${t}</span></p>` : k === 'p' ? `<p>${t}</p>` : `<p class="run ${k}">${t}${icon('next')}</p>`)).join(''); el.querySelectorAll('.mine').forEach(bubble) }
  words(); let at = lay(); talk()
  const pond = new Pond({ width: s.w, height: s.h, layout: at, mode: s.mode, cell: CELL, count: s.koi, date: s.date, seed: s.seed, moments: false, side: s.list })
  return { el, s, pond, step: secs => { for (let i = 0; i < Math.round(secs * 30); i++) pond.step(1 / 30) }, draw: () => paint(q('canvas'), pond), words, talk, lay: () => (at = lay()), move: () => pond.reframe(at), pondEl: q('canvas'), veil: q('.veil') }
}

const POINTER = '<svg class="cursor" viewBox="0 0 26 26"><path d="M6 3v17l4.6-4.3 3 6.6 3.2-1.4-3-6.4h6.2z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), mix = (a, b, t) => a + (b - a) * t

// ---- scenes: how big, how long, and what happens at a time ----
const night = mode => mode === 'dark', BACK = mode => (night(mode) ? '#0d102c' : '#a3c3d4')
// The window on a plain ground, as in a release picture.
function shown(mode, w, h, edge = 52) {
  set.style.background = BACK(mode); const shell = make('', 'shell'); place(shell, { position: 'absolute', left: edge, top: edge, width: w, height: h, borderRadius: 12, overflow: 'hidden', background: 'var(--ground)', boxShadow: '0 0 0 1px #0003, 0 22px 56px #0005' }); set.append(shell); return shell
}
// The window made small, its art pixels still whole ones.
function mini(x, y, w, h, k) { const el = make(''); place(el, { position: 'absolute', left: x, top: y, width: w, height: h, transform: `scale(${k})`, transformOrigin: '0 0', overflow: 'hidden', background: 'var(--ground)', borderRadius: 8 / k, boxShadow: `0 0 0 ${1.5 / k}px var(--line)` }); set.append(el); return el }
// A pond with nothing else on it, in a box of its own.
function pondIn(into, x, y, w, h, o = {}) {
  const z = o.zoom ?? 1, cv = document.createElement('canvas'); place(cv, { left: x, top: y }); into.append(cv); const pond = new Pond({ width: w / z, height: h / z, layout: o.layout ?? {}, mode: o.mode ?? 'dark', cell: CELL, count: o.koi ?? 2, date: o.date ?? FULL, seed: o.seed ?? 7, moments: false })
  if (o.pads) { const one = pond.pads[0]; pond.pads = o.pads.map(([px, py, r, flower], i) => ({ ...one, x: px, y: py, r, ox: 0, oy: 0, layer: 2 - (i % 2), flower: flower ?? undefined, k: 0.2 + i * 0.37, notch: 3.6 + i * 1.3 })); pond.specks = []; pond.sprites = null } if (o.koi === 0) pond.koi = []
  if (o.moon) { pond.moonAt = { ...pond.moonAt, x: o.moon[0], y: o.moon[1], r: o.moon[2] ?? pond.moonAt.r }; pond.moonX = o.moon[0]; pond.moonY = o.moon[1] }
  return { cv, pond, step: secs => { for (let i = 0; i < Math.round(secs * 30); i++) pond.step(1 / 30) }, draw: () => { paint(cv, pond); place(cv, { width: pond.W * CELL * z, height: pond.H * CELL * z }) } }
}
const label = (into, x, y, w, text, css = '') => { const d = make(text); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;${css}`; into.append(d); return d }
// A line of art pixels round a box, with its corners cut, as the pond draws it round the chat.
const frame = (into, x, y, w, h) => into.insertAdjacentHTML('beforeend', `<svg width="${w}" height="${h}" style="position:absolute;left:${x}px;top:${y}px" shape-rendering="crispEdges"><path fill="var(--line)" fill-rule="evenodd" d="M8 0H${w - 8}V4H${w - 4}V8H${w}V${h - 8}H${w - 4}V${h - 4}H${w - 8}V${h}H8V${h - 4}H4V${h - 8}H0V8H4V4H8ZM8 4V8H4V${h - 8}H8V${h - 4}H${w - 8}V${h - 8}H${w - 4}V8H${w - 8}V4Z"/></svg>`)
const still = f => () => f()
// A corner of the window, close up.
function near(mode, [x, y], talk = [['run', 'Edited 2 files, ran the tests'], ['p', 'All 23 tests pass.']]) { const w = windowOf({ into: set, w: 1400, h: 875, mode, koi: 6, seed: 20441, talk }); place(w.el, { inset: 'auto', left: x, top: y, width: 1400, height: 875 }); w.step(14); return w }

// The title. While the water is calm it is what Claude says it is doing. The pond comes up, and the word opens.
function title(into, size, y) {
  const el = make('<span>Pond</span><b>-</b><span>er<i>i</i>ng</span><u></u>'); el.style.cssText = `position:absolute;left:0;right:0;top:${y}px;text-align:center;font:400 ${size}px/1.05 DotGothic16;white-space:pre`; into.append(el)
  const [dash, i, dots] = [el.querySelector('b'), el.querySelector('i'), el.querySelector('u')]; place(i, { fontStyle: 'normal', margin: '0 -0.125em' }); place(dash, { fontWeight: '400', display: 'inline-block', overflow: 'hidden', verticalAlign: 'top' }); place(dots, { textDecoration: 'none', position: 'absolute' })
  return (open, t) => { place(dash, { width: `${open * 0.5}em`, opacity: `${ease(open * 2 - 1)}` }); dots.textContent = open < 0.02 ? '.'.repeat(1 + (Math.floor(t * 2.4) % 3)) : '' }
}

// name, what to call it, when it comes, day or night or either, how long to wait for it, how close, and what lies in the water
const visitors = [['frog', 'A frog', 'often', '', 3, 2, [[18, 11, 11]]], ['turtle', 'A turtle', 'now and then', '', 12, 2, [[33, 18, 6]]], ['dragonfly', 'A dragonfly', 'by day', 'light', 1, 2, [[19, 11, 9]]], ['moth', 'A moth', 'at night', 'dark', 10, 2, []], ['star', 'A shooting star', 'at night', 'dark', 0, 1, [[8, 38, 9, 0]]], ['rain', 'Rain', 'now and then', '', 9, 1, [[14, 30, 10, 0], [62, 10, 8]]], ['snow', 'Snow', 'in winter', '', 24, 1, [[16, 28, 12], [58, 14, 10], [44, 36, 7]]], ['petals', 'Cherry petals', 'in spring', '', 16, 1, [[14, 32, 9]]], ['leaves', 'Maple leaves', 'in autumn', '', 16, 1, [[62, 10, 8]]], ['gold', 'A golden koi', 'rarely', '', 0, 1, [[12, 34, 8]]], ['duck', 'A rubber duck', 'hardly ever', '', 13, 2, []], [null, 'One more', 'if you can call it', 'dark', 0, 1, []]]

export const SCENES = {
  // The opener: an idling pond, then calm water while the title ponders, then the pond again.
  opener: { w: 1280, h: 420, secs: 13, start(mode) {
    const L = { title: -20, open: { left: 0, right: 1280 }, column: { left: 356, right: 924, top: 300, bottom: 376 } }, p = pondIn(set, 0, 0, 1280, 420, { mode, koi: 5, seed: 20446, layout: L })
    const word = title(set, 104, 128), sub = label(set, 0, 254, 1280, 'A koi pond behind your chat in the Claude Code desktop app', "text-align:center;font:400 21px/30px 'Albert Sans'"); sub.style.color = 'var(--soft)'
    p.step(6); let was = 0, reset = false
    return t => {
      // 0 to 7.5 idle, then under. Calm until 10.6. Up again, and what is up by the end is where the first frame began.
      const up = t < 7.5 ? 1 : t < 7.8 ? 1 - (t - 7.5) / 0.3 : t < 10.6 ? 0 : ease((t - 10.6) / 0.9)
      if (t > 9 && !reset) { reset = true; Object.assign(p, { pond: new Pond({ width: 1280, height: 420, layout: L, mode, cell: CELL, count: 5, date: FULL, seed: 20446, moments: false }) }); for (let i = 0; i < Math.round((6 - (13 - t)) * 30); i++) p.pond.step(1 / 30) }
      for (let i = 0; i < Math.round((t - was) * 30); i++) p.pond.step(1 / 30); was = t; paint(p.cv, p.pond)
      p.cv.style.opacity = up; word(t < 7.6 ? 1 : t < 8 ? 1 - ease((t - 7.6) / 0.4) : t < 10.8 ? 0 : ease((t - 10.8) / 0.5), t)
    }
  } },

  hero: { w: 1504, h: 979, secs: 8, loop: 1, start(mode) { const w = windowOf({ into: shown(mode, 1400, 875), w: 1400, h: 875, list: 250, mode, koi: 5, seed: 20455 }); w.step(16); return () => { w.step(1 / 12); w.draw() } } },

  // The card that /pond opens, with two koi asked for.
  card: { w: 1504, h: 804, secs: 8, loop: 1, start(mode) {
    const w = windowOf({ into: shown(mode, 1400, 700), w: 1400, h: 700, mode, koi: 2, seed: 20447, talk: [['p', 'All 15 plants are in. The journal now opens on the one that needs water next.'], ['run', 'Edited 4 files'], ['mine', 'Nice. Only two koi in here, please.'], ['p', 'Done. There are two now, in this project only.']] })
    const rows = [['Koi', ['Automatic', 0, 1, 2, 3, 4, 5, 6], 2], ['Visitors', ['None', 'Sometimes', 'Often'], 'Sometimes'], ['Movement', ['Still', 'Calm', 'Normal', 'Lively'], 'Normal'], ['Lily pads', ['Few', 'Normal', 'Many'], 'Normal'], ['For', ['This project', 'Every project'], 'This project']]
    const card = make(`<div class="groups">${rows.map(([name, all, on]) => `<div><h6>${name}</h6>${all.map(v => `<b class="${v === on ? 'on' : ''}">${v}</b>`).join('')}</div>`).join('')}</div><b>Done</b><b>Undo what is set for this project</b>`, 'choices'), box = w.el.querySelector('.box'); w.el.append(card)
    place(card, { left: box.offsetLeft, width: box.offsetWidth, bottom: 40 + box.offsetHeight + 10 }); place(w.el.querySelector('.chat'), { bottom: 40 + box.offsetHeight + 14 + card.offsetHeight })
    w.step(20); return () => { w.step(1 / 12); w.draw() } } },

  // Panels open and close. The pond goes under calm water, waits, and comes up where there is room.
  panels: { w: 1504, h: 979, secs: 13, start(mode) {
    const w = windowOf({ into: shown(mode, 1400, 875), w: 1400, h: 875, list: 0, mode, koi: 6, seed: 20441 }), first = () => { w.s.list = 0; w.s.panel = 0; w.pond.setLayout(w.lay()) }
    const fresh = () => { w.pond = new Pond({ width: 1400, height: 875, layout: w.lay(), mode, cell: CELL, count: w.s.list || w.s.panel ? 5 : 6, date: FULL, seed: w.s.list ? 20455 : w.s.panel ? 20443 : 20441, moments: false, side: w.s.list }) }
    const moves = [[1.6, 0, 321], [5.2, 250, 0], [8.8, 0, 0]]; let done = 0; w.step(8)
    return (t, i) => {
      let hide = 1
      moves.forEach(([at, list, panel], n) => {
        const [, l0, p0] = n ? moves[n - 1] : [0, 0, 0], u = ease((t - at) / 0.24)
        if (t >= at && t < at + 0.36) { w.s.list = mix(l0, list, u); w.s.panel = mix(p0, panel, u); w.lay() }
        if (t >= at + 0.36 && done === n) { done++; w.s.list = list; w.s.panel = panel; w.lay(); w.talk(); fresh(); for (let k = 0; k < (n === 2 ? 30 * (8 - (13 - t)) : 90); k++) w.pond.step(1 / 30) }
        if (t >= at && t < at + 1.4) hide = t < at + 0.15 ? 1 - (t - at) / 0.15 : ease((t - at - 0.62) / 0.6)
      })
      if (i) w.pond.step(1 / 30), w.pond.step(1 / 30), w.pond.step(1 / 60); paint(w.pondEl, w.pond); w.pondEl.style.opacity = Math.max(0, hide)
    }
  } },

  feed: { w: 480, h: 420, secs: 7, loop: 1, start(mode) {
    const w = near(mode, [-920, -455]), hand = make(POINTER).firstChild; set.append(hand); const z = [330, 176]; let fed = false
    return t => { const u = ease(t / 1.1); place(hand, { left: mix(150, z[0], u) - 6, top: mix(150, z[1], u) - 3 + (t > 1.25 && t < 1.4 ? 2 : 0) }); if (t > 1.3 && !fed) { fed = true; w.pond.look(z[0] + 920, z[1] + 455, false); w.pond.drop(z[0] + 920, z[1] + 455) } w.step(1.6 / 12); w.draw() }
  } },

  wait: { w: 480, h: 420, secs: 9, loop: 1, start(mode) {
    const w = near(mode, [-44, -455], [['live', 'Running the tests']]); let done = false
    return t => { if (t > 1 && !done) { done = true; w.s.talk = [['run', 'Ran the tests'], ['p', 'Done, all passing.']]; w.talk(); const far = w.pond.koi.filter(k => k.x > 150), kept = far.map(k => k.y); far.forEach(k => { k.y = 9e4 }); w.pond.waiting = true; w.pond.step(1 / 60); far.forEach((k, i) => { k.y = kept[i] }) } w.step(done ? 3 / 12 : 1 / 12); w.draw() }
  } },

  visit: { w: 480, h: 420, secs: 8, loop: 1, start(mode) {
    const w = near(mode, [-920, 0], []); w.pond.zones = w.pond.zones.slice(-1); w.pond.koi = w.pond.koi.filter(k => k.x > 200); w.pond.actors = []; w.pond.director.play('duck', { x: 310, y: 30 }); w.step(22); return () => { w.step(2 / 12); w.draw() }
  } },

  visitors: { w: 1280, h: 736, secs: 6, loop: 1, start(mode) {
    set.style.background = 'var(--ground)'; const cells = visitors.map(([n, name, when, only, wait, zoom, pads], i) => {
      const x = 26 + (i % 4) * 310, y = 26 + Math.floor(i / 4) * 234, look = only || mode, date = { snow: new Date(2026, 0, 12, 12), petals: new Date(2026, 3, 4, 12), leaves: new Date(2026, 9, 20, 12) }[n] ?? FULL
      const p = pondIn(set, x + 2, y + 2, 296, 168, { mode: look, koi: n === 'gold' ? 1 : 0, seed: 40 + i * 3, date, pads, zoom, moon: n === 'moth' ? [18, 10, 6] : n ? [140, 90] : [37, 18, 10] })
      frame(set, x, y, 300, 172); label(set, x + 6, y + 177, 290, `<b style="font-weight:600">${name}</b> <span style="color:var(--faint)">${when}</span>`, "font:400 17px/26px 'Albert Sans'")
      if (n === 'gold') p.pond.koi.forEach(k => { k.variety = 'ogon' }); else if (n) p.pond.director.play(n, { x: p.pond.W / 2, y: p.pond.H / 2 })
      if (n !== 'star') p.step(wait); return { ...p, n }
    })
    return t => cells.forEach(p => { if (p.n === 'star' && Math.abs(t - 2) < 0.04) p.pond.director.play('star', { x: 37, y: 21 }); p.step(1 / 12); p.draw() })
  } },

  closing: { w: 1280, h: 260, secs: 10, loop: 1, start(mode) {
    const p = pondIn(set, 0, 0, 1280, 260, { mode, koi: 5, seed: 20446, layout: { title: -20, open: { left: 0, right: 1280 }, column: { left: 456, right: 824, top: 200, bottom: 216 } } }); p.step(9)
    label(set, 0, 104, 1280, 'Happy ponder<i style="font-style:normal;margin:0 -0.125em">i</i>ng', 'text-align:center;font:400 40px/52px DotGothic16'); return () => { p.step(1 / 12); p.draw() }
  } },

  // Between sections: somebody swims by.
  ...Object.fromEntries([['swim-right', 0, 'kohaku', 0], ['swim-left', 1, 'chagoi', 1]].map(([name, back, variety, n]) => [name, { w: 1280, h: 100, secs: 11, start(mode) {
    const p = pondIn(set, 0, -72, 1280, 240, { mode, koi: 1, seed: 20450 + n, moon: [900, 90], pads: n ? [[24, 38, 7], [292, 22, 9, 0], [303, 40, 6]] : [[18, 24, 9, 0], [30, 41, 6], [298, 36, 8]] }), k = p.pond.koi[0]; k.variety = variety
    const from = back ? 372 : -52; k.x = from; k.y = 30; k.th = k.bearing = back ? Math.PI : 0; k.joints = k.joints.map((_, i) => [from + (back ? 1 : -1) * i * 5, 30]); p.pond.circle = null
    return t => { for (let i = 0; i < 5; i++) { Object.assign(k, { mode: 'trip', goal: [back ? -400 : 800, 30], bearing: back ? Math.PI : 0, push: true, pulse: p.pond.time + 9, v: 39, y: 30, th: back ? Math.PI : 0, w: 0, depth: 0, level: 0, since: p.pond.time }); p.pond.step(1 / 60) } p.draw() }
  } }])),

  // ---- drawings ----
  see: { w: 1280, h: 700, still: 1, start(mode) {
    set.style.background = 'var(--ground)'; const shell = make(''); place(shell, { position: 'absolute', left: 250, top: 96, width: 1000, height: 620, transform: 'scale(0.8)', transformOrigin: '0 0', borderRadius: 12, overflow: 'hidden', background: 'var(--ground)', boxShadow: '0 0 0 1.5px var(--line)' }); set.append(shell)
    const w = windowOf({ into: shell, w: 1000, h: 620, mode, koi: 2, seed: 20447, bars: true, say: '•••• ••• ••••••• •• •••••' }); w.step(12); w.draw(); w.el.querySelector('.chat').insertAdjacentHTML('beforeend', `<p class="run live">Reading the settings page${icon('next')}</p>`)
    const ink = 'var(--send)', svg = d => set.insertAdjacentHTML('beforeend', `<svg width="1280" height="700" style="position:absolute;left:0;top:0"><g fill="none" stroke="${ink}" stroke-width="2.5">${d}</g></svg>`), box = c => { const b = w.el.querySelector(c).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, m: (b.top + b.bottom) / 2 } }
    const n = box('.name'), say = box('.say'), f = box('.foot span'), live = box('.live'), T = "font:500 19px/25px 'Albert Sans'", S = t => `<span style="font-weight:400;font-size:16.5px;color:var(--soft)">${t}</span>`
    svg(`<path d="M${n.l} 84v-10H${n.r}v10M${(n.l + n.r) / 2} 74V58"/><path d="M250 612v14M1050 612v14M250 619H1050"/><path d="M228 ${live.m}H${live.l - 8}"/><path d="M1068 ${say.m}H${box('.box').r - 14}"/><path d="M228 ${f.m}H${f.l - 6}"/>`)
    label(set, 250, 26, 700, `How long the title is ${S('so the water can start beside it')}`, T); label(set, 250, 632, 800, `How wide the chat is ${S('so the water stops where your words begin')}`, T + ';text-align:center')
    label(set, 24, live.m - 38, 196, `When a turn starts and ends<br>${S('so a koi can come over')}`, T + ';text-align:right'); label(set, 1076, say.m - 38, 190, `That you’re typing<br>${S('never what you type')}`, T); label(set, 24, f.m - 26, 196, `Which folder<br>${S('for your settings')}`, T + ';text-align:right')
    return () => {}
  } },

  room: { w: 1280, h: 336, still: 1, start(mode) {
    set.style.background = 'var(--ground)'; const minis = [['Room to spare', 'six koi', 6], ['A busy computer', 'three koi, the rest come back later', 3], ['Less motion, or still loading', 'calm water', 0]].map(([a, b, koi], i) => {
      const x = 13 + i * 422, shell = mini(x, 16, 1025, 640, 0.4), w = windowOf({ into: shell, w: 1025, h: 640, mode, koi: Math.max(koi, 1), seed: 20441, bars: true, say: ' ' }); w.step(10); if (koi) w.draw(); else { w.pondEl.remove(); w.veil.remove() }
      label(set, x, 282, 410, `<b style="font-weight:600">${a}</b><br><span style="color:var(--soft)">${b}</span>`, "text-align:center;font:400 17px/23px 'Albert Sans'") })
    return () => {}
  } },

  folders: { w: 1280, h: 330, still: 1, start(mode) {
    set.style.background = 'var(--ground)'; label(set, 26, 24, 230, 'Folders to leave alone', "font:500 18px/40px 'Albert Sans'"); label(set, 250, 24, 260, 'shop', "font:400 18px/38px 'Albert Sans';padding:0 14px;border:1.5px solid var(--edge);background:var(--box);border-radius:6px")
    ;[['shop', 0], ['shop-worktrees', 0], ['recipes', 1], ['notes', 1]].forEach(([name, has], i) => { const x = 25 + i * 310, shell = mini(x, 88, 1500, 940, 0.2), w = windowOf({ into: shell, w: 1500, h: 940, list: 250, mode, koi: 5, seed: 20441 + i, bars: true, say: ' ' }); if (has) { w.step(8); w.draw() } else { shell.classList.add('plain'); w.pondEl.remove(); w.veil.remove(); w.el.querySelectorAll('.mine svg').forEach(e => e.remove()) }
      label(set, x, 284, 300, `${name}`, "text-align:center;font:500 17px/26px 'Albert Sans'") })
    return () => {}
  } },

  moons: { w: 1280, h: 206, still: 1, start() {
    set.style.background = 'var(--ground)'; ['New moon', 'Crescent', 'First quarter', 'Nearly full', 'Full moon', 'Past full', 'Last quarter', 'Old moon'].forEach((name, i) => { const x = 20 + i * 156, date = new Date(Date.UTC(2000, 0, 6, 18, 14) + (334 + [0.002, 0.13, 0.25, 0.38, 0.5, 0.62, 0.75, 0.87][i]) * 29.530588853 * 864e5), p = pondIn(set, x + 2, 22, 144, 128, { mode: 'dark', koi: 0, pads: [], date, moon: [18, 14, 10], seed: 5 + i }); p.step(0.2); p.draw(); frame(set, x, 20, 148, 132); label(set, x - 6, 160, 160, name, "text-align:center;font:400 16.5px/24px 'Albert Sans'") })
    return () => {}
  } },

  daynight: { w: 1504, h: 979, still: 1, once: 1, start() {
    const both = ['dark', 'light'].map((mode, i) => { const half = make('', mode === 'light' ? 'day' : ''); place(half, { position: 'absolute', left: i ? 752 : 0, top: 0, width: 752, height: 979, overflow: 'hidden', background: BACK(mode), color: 'var(--word)' }); set.append(half); const shell = make(''); place(shell, { position: 'absolute', left: 52 - (i ? 752 : 0), top: 52, width: 1400, height: 875, borderRadius: 12, overflow: 'hidden', background: 'var(--ground)', boxShadow: '0 22px 56px #0005' }); half.append(shell); const w = windowOf({ into: shell, w: 1400, h: 875, list: 250, mode, koi: 5, seed: 20455, bars: false }); place(w.el, { inset: 'auto', left: 0, top: 0, width: 1400, height: 875 }); w.step(16); w.draw(); return w })
    return () => both && undefined
  } },

  layers: { w: 1280, h: 296, still: 1, start(mode) {
    set.style.background = 'var(--ground)'; const L = { title: -20, open: { left: 0, right: 900 }, column: { left: 170, right: 800, top: 400 } }
    ;['The water', 'The pads', 'The koi', 'Calm water for words', 'All of it'].forEach((name, i) => { const x = 20 + i * 250, box = make(''); place(box, { position: 'absolute', left: x + 2, top: 22, width: 236, height: 212, overflow: 'hidden', background: 'var(--ground)' }); set.append(box); const p = pondIn(box, 0, 0, 900, 212, { mode, koi: 3, seed: 20446, layout: L }); p.step(7)
      if (i < 1 || i === 2 || i === 3) { p.pond.pads = []; p.pond.specks = [] } if (i === 0 || i === 1 || i === 3) p.pond.koi = []; if (i < 3) { p.pond.flats = []; p.pond.shelve() } p.pond.sprites = null; p.pond.dirty = true; p.draw()
      if (i === 3) { const c = p.cv.getContext('2d'), d = c.getImageData(0, 0, p.pond.W, p.pond.H), g = d.data; for (let k = 0; k < p.pond.W * p.pond.H; k++) if (p.pond.band[k] < 2) g[k * 4 + 3] = 40; c.putImageData(d, 0, 0) }
      frame(set, x, 20, 240, 216); label(set, x, 246, 240, name, "text-align:center;font:500 17px/26px 'Albert Sans'") })
    return () => {}
  } },

  ...Object.fromEntries([['go-try', 'Try it'], ['go-install', 'Install'], ['go-how', 'How it behaves'], ['go-see', 'What it can see']].map(([name, text]) => [name, { w: 208, h: 60, still: 1, start() {
    const el = make(`<p class="mine" style="position:absolute;left:0;top:8px;width:208px;max-width:none;height:44px;padding:11px 0 11px 24px;text-align:center"><span style="font:600 17px/22px 'Albert Sans';position:relative">${text}</span></p>`, 'chat'); place(el, { inset: '0', padding: 0 }); set.append(el); set.style.background = 'transparent'; bubble(el.firstChild); return () => {}
  } }])),
}

window.stage = {
  names: Object.entries(SCENES).map(([k, v]) => ({ name: k, w: v.w, h: v.h, secs: v.secs, loop: v.loop ?? 0, still: v.still ?? false, once: v.once ?? false })),
  async open(name, mode) { await Promise.all(['400 15px "Albert Sans"', '500 15px "Albert Sans"', '600 15px "Albert Sans"', '40px DotGothic16'].map(f => document.fonts.load(f))); set.innerHTML = ''; set.style.background = ''; document.body.className = mode === 'light' ? 'day' : ''; const c = SCENES[name]; place(set, { width: c.w, height: c.h }); this.at = await c.start(mode); this.at(0, 0) },
  frame(i, t) { this.at(t, i) },
}
