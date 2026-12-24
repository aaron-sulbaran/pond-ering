// Films the README's pictures: node media/film.mjs <scene> <dark|light|both> [still]. Needs playwright-core and img2webp (from
// the webp tools). A scene is stepped twelve times a second. One that loops ends in the first second of itself, so it has no seam.
import { createServer } from 'node:http'
import { readFileSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core')
const [name, modes = 'both', still] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname.replaceAll('%20', ' '), tmp = (process.env.TMP_FILM || '/tmp') + '/film/', FPS = 12, OUT = process.env.OUT || root + 'media/'
const T = { html: 'text/html', css: 'text/css', js: 'text/javascript' }, srv = createServer((q, r) => { try { const b = readFileSync(root + decodeURIComponent(q.url.slice(1).split('?')[0])); r.writeHead(200, { 'content-type': T[q.url.split('?')[0].split('.').pop()] ?? 'text/plain' }); r.end(b) } catch { r.writeHead(404); r.end() } }).listen(0)
const b = await chromium.launch({ channel: 'chrome' })
await Promise.all((modes === 'both' ? ['dark', 'light'] : [modes]).map(async mode => {
  const p = await b.newPage({ viewport: { width: 1600, height: 1100 }, deviceScaleFactor: 1.25 }); p.on('pageerror', e => console.log('ERROR', e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/media/stage/index.html`); await p.waitForFunction(() => window.stage, null, { timeout: 8000 })
  const c = (await p.evaluate(() => window.stage.names)).find(s => s.name === name); if (!c) throw new Error('no scene ' + name)
  await p.setViewportSize({ width: c.w, height: c.h }); await p.evaluate(([n, m]) => window.stage.open(n, m), [name, mode]); await p.waitForTimeout(250)
  const say = c.once ? name : `${name}-${mode === 'dark' ? 'night' : 'day'}`, clip = { x: 0, y: 0, width: c.w, height: c.h }
  if (c.still || still) { if (+still) for (let i = 1; i <= +still * FPS; i++) await p.evaluate(([i, t]) => window.stage.frame(i, t), [i, i / FPS]); const f = OUT + say + '.png'; await p.screenshot({ path: f, clip, omitBackground: true }); console.log(say, (statSync(f).size / 1024).toFixed(0), 'KB'); return }
  const dir = tmp + say + '/'; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); const n = Math.round(c.secs * FPS), over = Math.round(c.loop * FPS)
  for (let i = 0; i < n + over; i++) { await p.evaluate(([i, t]) => window.stage.frame(i, t), [i, i / FPS]); await p.screenshot({ path: dir + String(i).padStart(4, '0') + '.png', clip }) }
  execFileSync('python3', [root + 'media/loop.py', dir, String(n), String(over), OUT + say + '.webp', String(Math.round(1000 / FPS))], { stdio: 'inherit' })
}))
await b.close(); srv.close()
