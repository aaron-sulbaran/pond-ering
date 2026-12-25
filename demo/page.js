// The page around the pond. The pond itself is pond.js, koi.js, life.js and sprites.js.
import { Pond, PALETTE } from './pond.js'
import { MOMENTS } from './life.js'

// The seasons and the moon as they are where the reader is, as in the mod (plugin/hooks/south.ts).
const SOUTH = new RegExp(
  '^(Australia|Antarctica|America/Argentina)/|^America/(Asuncion|Buenos_Aires|Campo_Grande|Catamarca|Cordoba|Coyhaique|Cuiaba|Jujuy|La_Paz|Lima|Mendoza|Montevideo|Punta_Arenas|Santiago|Sao_Paulo)$|' +
    '^Africa/(Blantyre|Gaborone|Harare|Johannesburg|Lusaka|Maputo|Maseru|Mbabane|Windhoek)$|^Atlantic/(South_Georgia|Stanley)$|' +
    '^Indian/(Antananarivo|Mauritius|Reunion)$|^Pacific/(Auckland|Chatham|Easter|Fiji|Norfolk|Noumea|Rarotonga|Tongatapu)$|^(NZ|Chile)',
)
const isSouth = zone => SOUTH.test(zone ?? '')

const $ = id => document.getElementById(id), root = document.documentElement
const less = matchMedia('(prefers-reduced-motion: reduce)'), dark = matchMedia('(prefers-color-scheme: dark)'), CELL = 4

// Only visitors that the mod has as well. The drawing here knows a few more.
for (const n of ['company', 'bubbles', 'root', 'strider', 'breeze', 'fireflies', 'boat', 'old', 'whirl', 'frenzy']) delete MOMENTS[n]
const SHOWN = ['fry', 'frog', 'dragonfly', 'moth', 'star', 'turtle', 'rain', 'snow', 'petals', 'leaves', 'leap', 'gold', 'heron', 'duck']

const APP = {
  dark: { word: '#e4e7f2', faint: '#a6aed0', bub: '#2a3164', box: '#1d2247', go: '#ea6b4a', onGo: '#161a39', veil: PALETTE.dark.veil },
  light: { word: '#0f1e32', faint: '#33485f', bub: '#a7c6d9', box: '#d3e3eb', go: '#b93a25', onGo: '#ffffff', veil: PALETTE.light.veil },
}
let picked = null, pond = null, shownDay = -1, isWide = true, isStill = less.matches
const isNight = () => picked ?? (root.dataset.theme ? root.dataset.theme === 'dark' : dark.matches || !matchMedia('(prefers-color-scheme: light)').matches)

// The chat is as wide as it can be while there is still water on both sides.
function shape() {
  const w = root.clientWidth, h = innerHeight; isWide = w >= 900
  if (!isWide) return { w, h: Math.round(Math.min(h * 0.4, 380) / CELL) * CELL, layout: {} }
  const cw = Math.min(680, w - 360), cl = Math.round((w - cw) / 2 / CELL) * CELL
  const foot = Math.floor((h - 44) / CELL) * CELL // as much water below the chat as above it
  root.style.setProperty('--cw', cw + 'px'); root.style.setProperty('--cl', cl + 'px'); root.style.setProperty('--foot', h - foot + 'px')
  return { w, h, layout: { title: -20, open: { left: 0, right: w }, column: { left: cl, right: cl + cw, top: foot - 28 - $('box').offsetHeight, bottom: foot } } }
}
// As many koi as the mod would have in as much water.
const koiFor = ({ w, h, layout: { column: c } }) => {
  if (!c) return 3
  const room = 2 * Math.min(3, ((c.left / CELL - 17) * (h / CELL)) / 9916)
  return Math.max(1, Math.min(7, Math.round(Math.min(1 + room * 3, 2.2 + room * 1.35))))
}

const blend = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')
function dress() {
  const t = shownDay = pond.day
  for (const k in APP.dark) root.style.setProperty('--' + k, ['word', 'faint', 'onGo'].includes(k) ? (t < 0.5 ? APP.dark : APP.light)[k] : blend(APP.dark[k], APP.light[k], t))
  root.style.colorScheme = t < 0.5 ? 'dark' : 'light'
  $('time').textContent = pond.dayGoal ? 'Switch to night' : 'Switch to day'
  document.querySelectorAll('.me').forEach(moor)
}
// A small pad moored to each question, drawn by the pond so that it always matches.
function moor(el, n) {
  const W = 19, H = 17, px = new Uint32Array(W * H), put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c }, cv = document.createElement('canvas')
  const { dots } = pond.padSprite({ r: [6.4, 5.4, 7][n % 3], layer: [2, 1, 2][n % 3], k: 0.2 + n * 0.31, notch: [3.6, 2.2, 4.4][n % 3] })
  for (let i = 0; i < dots.length; i += 3) put(9 + dots[i], 8 + dots[i + 1], dots[i + 2])
  cv.width = W; cv.height = H; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, H), 0, 0)
  const i = el.querySelector('i') ?? el.appendChild(document.createElement('i')); i.style.backgroundImage = `url(${cv.toDataURL()})`
}

const show = () => $('water').getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pond.draw().buffer), pond.W, pond.H), 0, 0)
function build() {
  const g = shape(), cv = $('water')
  pond = new Pond({ width: g.w, height: g.h, layout: g.layout, mode: isNight() ? 'dark' : 'light', cell: CELL, pace: isStill ? 0 : 1, date: new Date(), count: koiFor(g), south: isSouth(new Intl.DateTimeFormat().resolvedOptions().timeZone) })
  pond.onMoment = n => say(MOMENTS[n]?.say)
  cv.width = pond.W; cv.height = pond.H; cv.style.width = pond.W * CELL + 'px'; cv.style.height = pond.H * CELL + 'px'
  dress(); show()
}

let last = 0, owed = 0
function tick(now) {
  requestAnimationFrame(tick)
  if (document.hidden) { last = now; return }
  owed = Math.min(owed + (now - last) / 1000, 0.2); last = now
  while (owed > 1 / 30) { owed -= 1 / 30; if (!isStill || pond.day !== pond.dayGoal) pond.step(1 / 30) }
  if (pond.day !== shownDay) dress()
  if (pond.dirty) show()
}

let off = 0
const say = t => { if (!t) return; $('note').textContent = t; clearTimeout(off); off = setTimeout(() => { $('note').textContent = '' }, 9000) }

// ---- the hand ----
const spot = e => { const b = $('water').getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
const SAID = { food: 'The nearest koi is coming for the crumb.', pad: 'You nudged a pad.', moon: 'The moon breaks up and gathers again.', frog: 'The frog is off.', turtle: 'It tucks in and waits for you to go away.', duck: 'You gave the duck a push.' }
$('water').addEventListener('pointermove', e => { const [x, y] = spot(e); if (!isStill) pond.look(x, y, !pond.isWater(x / CELL, y / CELL)) })
$('water').addEventListener('pointerleave', () => { pond.pointer = null })
$('water').addEventListener('pointerdown', e => {
  const [x, y] = spot(e); if (!pond.isWater(x / CELL, y / CELL)) return
  const got = pond.drop(x, y, isStill); if (!isStill) say(SAID[got])
})
addEventListener('wheel', e => { if (isWide && e.target === $('water')) $('chat').scrollTop += e.deltaY }, { passive: true })

// ---- the message box ----
let quiet = 0
const grow = () => { const s = $('say'); s.style.height = '30px'; s.style.height = Math.min(s.scrollHeight, 120) + 'px' }
$('say').addEventListener('input', () => { grow(); pond.waiting = false; pond.typing = true; clearTimeout(quiet); quiet = setTimeout(() => { pond.typing = false }, 2500) })
$('say').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('box').requestSubmit() } })
const REPLIES = [
  () => (isWide ? 'Nobody reads this, since it’s only a demo. But it’s your turn again now, so a koi is on its way to the message box.' : 'Nobody reads this, since it’s only a demo. On a wider screen, a koi would be on its way to the message box now.'),
  () => 'Still only a demo. Here’s a hint for the visitor that has to be called. It has to do with the moon.',
  () => 'Still a demo, and the koi are happy to have you. If you want this behind your real chats, the line to run is further up.',
]
let sent = 0
$('box').addEventListener('submit', e => {
  e.preventDefault()
  const text = $('say').value.trim(); if (!text) return $('say').focus()
  const mine = document.createElement('p'), reply = document.createElement('p')
  mine.className = 'me'; mine.textContent = text; reply.textContent = REPLIES[Math.min(sent++, REPLIES.length - 1)]()
  $('chat').append(mine, reply); moor(mine, sent); $('say').value = ''; grow()
  pond.typing = false; pond.waiting = true
  const behavior = less.matches ? 'auto' : 'smooth'
  if (isWide) $('chat').scrollTo({ top: $('chat').scrollHeight, behavior }); else reply.scrollIntoView({ block: 'center', behavior })
})

// ---- moments, day and night ----
let bag = []
$('next').addEventListener('click', () => {
  if (isStill) { isStill = false; pond.pace = 1 } // asked for by hand
  const night = pond.dayGoal === 0, fits = n => (night ? !MOMENTS[n].day : !MOMENTS[n].night)
  for (let tries = 0; tries < SHOWN.length * 2; tries++) {
    if (!bag.length) bag = [...SHOWN].sort(() => Math.random() - 0.5)
    const n = bag.pop(); if (!fits(n)) continue
    pond.actors = pond.actors.filter(a => a.isResident && a.name !== n)
    const z = pond.zones[Math.floor(Math.random() * pond.zones.length)]
    if (z && pond.director.play(n, { x: (z.l + z.r) / 2, y: z.t + (z.b - z.t) * 0.6 })) return
  }
})
const turn = () => { pond.setMode(isNight() ? 'dark' : 'light'); $('time').textContent = pond.dayGoal ? 'Switch to night' : 'Switch to day' }
$('time').addEventListener('click', () => { picked = pond.dayGoal === 1; turn() })
dark.addEventListener('change', turn)
new MutationObserver(turn).observe(root, { attributes: true, attributeFilter: ['data-theme'] })

$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('line').textContent); $('copy').textContent = 'Copied' } catch { getSelection().selectAllChildren($('line')); $('copy').textContent = 'Selected' }
  setTimeout(() => { $('copy').textContent = 'Copy' }, 2000)
})

build()
requestAnimationFrame(t => { last = t; requestAnimationFrame(tick) })
let again = 0
addEventListener('resize', () => { clearTimeout(again); again = setTimeout(() => { const g = shape(); if (Math.ceil(g.w / CELL) !== pond.W || Math.abs(g.h - pond.H * CELL) > 90) build() }, 150) })
