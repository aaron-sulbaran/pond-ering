// A pixel koi, drawn on a small grid of art pixels. No DOM, no randomness of its own: the same pose
// always gives the same pixels. Every test here is per pixel, so it can move to a shader later.

// Color slots, in the order the palettes fill them.
export const SLOTS = ['white', 'whiteShade', 'whiteLight', 'red', 'redShade', 'redLight', 'ink', 'inkShade', 'inkLight', 'gold', 'goldShade', 'goldLight', 'slate', 'slateShade', 'slateLight', 'tea', 'teaShade', 'teaLight', 'fin', 'finTip', 'finRay', 'eye', 'whisker', 'whiskerRoot']
const S = Object.fromEntries(SLOTS.map((n, i) => [n, i]))

export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

// Half the body's width along the body, as a share of body length. 0 is the nose, 1 is the root of the tail.
const PROFILE = [[0, 0.076], [0.03, 0.099], [0.08, 0.116], [0.15, 0.127], [0.26, 0.134], [0.36, 0.135], [0.46, 0.128], [0.57, 0.109], [0.72, 0.078], [0.87, 0.05], [1, 0.035]]
export function halfWidth(s) {
  if (s <= 0) return PROFILE[0][1]
  for (let i = 1; i < PROFILE.length; i++) {
    const [b, wb] = PROFILE[i]
    if (s <= b) {
      const [a, wa] = PROFILE[i - 1]
      const t = (s - a) / (b - a)
      return lerp(wa, wb, t * t * (3 - 2 * t) * 0.5 + t * 0.5)
    }
  }
  return PROFILE[PROFILE.length - 1][1]
}

export const TAIL_END = 1.36 // where the tail fin's tips are, in body lengths from the nose

// Markings, placed by hand for each fish: [where along the body, where across (-1 to 1), half length, half width, color].
export const VARIETIES = {
  // Red on white, in three uneven steps.
  kohaku: { base: 'white', marks: [
    [0.145, 0.08, 0.07, 0.52, 'red'], [0.2, -0.3, 0.05, 0.42, 'red'],
    [0.355, -0.45, 0.075, 0.6, 'red'], [0.44, 0.02, 0.095, 0.72, 'red'], [0.535, 0.5, 0.07, 0.5, 'red'], [0.5, -0.72, 0.045, 0.3, 'red'],
    [0.765, -0.3, 0.055, 0.85, 'red'], [0.815, 0.5, 0.035, 0.6, 'red']] },
  // The same red with a few small ink spots, never on the head.
  sanke: { base: 'white', marks: [
    [0.15, -0.12, 0.068, 0.5, 'red'], [0.205, 0.22, 0.045, 0.34, 'red'],
    [0.37, 0.42, 0.08, 0.62, 'red'], [0.45, 0.05, 0.07, 0.5, 'red'], [0.6, -0.4, 0.09, 0.66, 'red'], [0.67, 0.15, 0.05, 0.6, 'red'], [0.88, 0.1, 0.045, 1.2, 'red'],
    [0.335, -0.42, 0.042, 0.26, 'ink'], [0.375, -0.62, 0.026, 0.22, 'ink'], [0.525, 0.62, 0.05, 0.28, 'ink'], [0.56, 0.28, 0.026, 0.2, 'ink'], [0.735, -0.5, 0.045, 0.42, 'ink']] },
  // Ink wraps the body in slanting bands, with red and white between them.
  showa: { base: 'white', marks: [
    [0.15, 0.15, 0.085, 0.62, 'red'], [0.43, -0.15, 0.11, 0.8, 'red'], [0.71, 0.25, 0.085, 1, 'red'],
    [0.075, -0.55, 0.045, 0.42, 'ink'], [0.24, 0.72, 0.075, 0.42, 'ink'], [0.29, 0.25, 0.034, 0.5, 'ink'], [0.33, -0.28, 0.036, 0.42, 'ink'], [0.4, -0.78, 0.09, 0.36, 'ink'],
    [0.53, 0.66, 0.085, 0.44, 'ink'], [0.58, 0.15, 0.036, 0.5, 'ink'], [0.62, -0.45, 0.044, 0.56, 'ink'], [0.86, -0.35, 0.05, 0.9, 'ink']] },
  // One red cap on a white fish.
  tancho: { base: 'white', marks: [[0.158, 0, 0.066, 0.5, 'red']] },
  // Gold on white.
  hariwake: { base: 'white', marks: [
    [0.16, 0.3, 0.06, 0.42, 'gold'], [0.215, -0.12, 0.05, 0.36, 'gold'],
    [0.38, -0.5, 0.085, 0.5, 'gold'], [0.455, -0.12, 0.05, 0.42, 'gold'], [0.555, 0.52, 0.085, 0.5, 'gold'], [0.62, 0.12, 0.04, 0.4, 'gold'],
    [0.78, -0.35, 0.06, 0.8, 'gold'], [0.92, 0.3, 0.035, 0.9, 'gold']] },
  ogon: { base: 'gold', marks: [] },
  // Blue gray with a net of darker scales, and red low on the cheeks and flanks.
  asagi: { base: 'slate', net: true, marks: [[0.12, 0.86, 0.09, 0.3, 'red'], [0.12, -0.86, 0.09, 0.3, 'red'], [0.4, 0.95, 0.16, 0.24, 'red'], [0.46, -0.95, 0.2, 0.24, 'red']] },
  // Plain tea brown. Keepers call it the friendliest koi, so here it is the first to come when you click.
  chagoi: { base: 'tea', net: true, marks: [] },
  // White all over.
  platinum: { base: 'white', marks: [] },
}

const bump = (x, y, k) => { const h = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return h - Math.floor(h) }
const soft = (x, y, k) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j)
  return lerp(lerp(bump(i, j, k), bump(i + 1, j, k), u), lerp(bump(i, j + 1, k), bump(i + 1, j + 1, k), u), v)
}

// The color a spot on the back has. Each mark is an uneven oval whose edge wanders, so marks run together and no two match.
export function markAt(v, s, f, own) {
  let c = S[v.base]
  const wander = (soft(s * 17, f * 2.1 + 5, own) - 0.5) * 1.15 + (soft(s * 34, f * 4 + 9, own + 3) - 0.5) * 0.4
  for (const [ms, mf, rs, rf, color] of v.marks) {
    const a = (s - ms) / rs
    const b = (f - mf) / rf
    if (a * a + b * b < 1 + (v.marks.length > 1 ? wander : wander * 0.25)) c = S[color]
  }
  if (v.net && c === S[v.base] && s > 0.2 && s < 0.95 && (Math.floor(s * 24) + Math.floor((f + 1) * 2.4)) % 2 === 0) c += 1
  return c
}

// A pose: where the spine runs. `joints` are points from nose to tail tip at even steps.
export function sampleSpine(joints, n = 30) {
  const out = []
  const m = joints.length - 1
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * m
    const k = Math.min(Math.floor(u), m - 1)
    const t = u - k
    const p0 = joints[Math.max(k - 1, 0)], p1 = joints[k], p2 = joints[k + 1], p3 = joints[Math.min(k + 2, m)]
    const h = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
    out.push([h(p0[0], p1[0], p2[0], p3[0]), h(p0[1], p1[1], p2[1], p3[1])])
  }
  return out
}

const LIGHT = [-0.55, -0.835] // toward the light: up and to the left

// One paired fin: a soft fan hinged at the body. Returns 0 for none, 1 near the body, 2 for the thin outer edge, 3 for a ray.
function finTone(px, py, fin) {
  const dx = px - fin.x, dy = py - fin.y
  const r = Math.hypot(dx, dy) / fin.len
  if (r > 1.02 || r < 0.02) return 0
  const phi = Math.atan2(dy * fin.dx - dx * fin.dy, dx * fin.dx + dy * fin.dy) * fin.side
  if (phi < -0.3 || phi > 0.62) return 0
  // The leading edge is the longest; the outline rounds back to the trailing edge.
  const reach = 1 - 0.1 * Math.pow(clamp((-phi) / 0.3, 0, 1), 2) - 0.46 * Math.pow(clamp((phi + 0.02) / 0.64, 0, 1), 1.7)
  if (r > reach) return 0
  if (fin.len > 19 && r > 0.42 && r < reach - 0.1 && (Math.abs(phi - 0.05) * r * fin.len < 0.5 || Math.abs(phi - 0.33) * r * fin.len < 0.5)) return 3
  return r > reach * 0.68 ? 2 : 1
}

/**
 * Draws one koi into `out` as x, y, color slot, and returns how many numbers it wrote.
 * koi: { joints, len, variety, own, scull, flare, fan }
 */
export function drawKoi(koi, out) {
  let n = 0
  const put = (x, y, slot) => { out[n++] = x; out[n++] = y; out[n++] = slot }
  const { joints, len, own = 0, scull = 0, flare = 0, fan = 1 } = koi
  const v = VARIETIES[koi.variety]
  const N = 34
  const pts = sampleSpine(joints, N)
  const ds = TAIL_END / N
  const tangents = pts.map((_, i) => {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, N)]
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
    return [(a[0] - b[0]) / l, (a[1] - b[1]) / l] // points toward the nose
  })
  const skew = Math.sin(own * 2.3) > 0 ? 1 : -1 // one tail lobe is longer, always the same one on the same fish
  const at = s => {
    const u = clamp(s / ds, 0, N), k = Math.min(Math.floor(u), N - 1), t = u - k
    const tx = lerp(tangents[k][0], tangents[k + 1][0], t), ty = lerp(tangents[k][1], tangents[k + 1][1], t)
    const l = Math.hypot(tx, ty) || 1
    return { x: lerp(pts[k][0], pts[k + 1][0], t), y: lerp(pts[k][1], pts[k + 1][1], t), tx: tx / l, ty: ty / l }
  }
  // Fins hang on the body: a pair behind the head and a small pair at mid body.
  const fins = []
  for (const [s, size, sweep, k] of [[0.225, 0.31, 1.98, 1], [0.56, 0.17, 2.3, 0.5]]) {
    const o = at(s)
    for (const side of [1, -1]) {
      const ang = side * (sweep + k * (scull * 0.22 - (side * flare) * 0.3))
      const c = Math.cos(ang), n = Math.sin(ang)
      const w = halfWidth(s) * len * 0.72 * side
      fins.push({ x: o.x - o.ty * w, y: o.y + o.tx * w, dx: o.tx * c - o.ty * n, dy: o.ty * c + o.tx * n, len: size * len, side })
    }
  }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const pad = len * 0.42
  x0 = Math.floor(x0 - pad); x1 = Math.ceil(x1 + pad); y0 = Math.floor(y0 - pad); y1 = Math.ceil(y1 + pad)

  const far = Math.pow(len * 0.5, 2)
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5
      let best = 1e9, bs = 0, side = 1, bk = 0
      let near = 0, nd = 1e9
      for (let k = 0; k <= N; k += 2) { const u = pts[k][0] - px, w = pts[k][1] - py, d2 = u * u + w * w; if (d2 < nd) { nd = d2; near = k } }
      if (nd > far) continue
      for (let k = Math.max(near - 2, 0); k < Math.min(near + 2, N); k++) {
        const ax = pts[k][0], ay = pts[k][1], bx = pts[k + 1][0], by = pts[k + 1][1]
        const ex = bx - ax, ey = by - ay
        const t = clamp(((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1)
        const qx = ax + ex * t - px, qy = ay + ey * t - py
        const d = qx * qx + qy * qy
        if (d < best) { best = d; bs = (k + t) * ds; bk = k; side = ex * (py - ay) - ey * (px - ax) > 0 ? -1 : 1 }
      }
      const d = Math.sqrt(best)
      let color = -1
      if (bs <= 1) {
        const hw = halfWidth(bs) * len
        if (d < hw) {
          const f = (side * d) / hw
          color = markAt(v, bs, f, own)
          // One light, from the upper left: a tapered sliver of it along the near side of the back, and shade on the far flank.
          // Both thin out as the body turns to lie along the light, so the shade never jumps from one side to the other.
          const [tx, ty] = tangents[bk]
          const s = -ty * LIGHT[0] + tx * LIGHT[1], g = f * Math.sign(s), clear = smooth(0.05, 0.5, Math.abs(s))
          if (hw > 1.6 && g < -0.94 + 0.34 * clear) color += 1
          else if (hw > 3.2 && bs > 0.24 && bs < 0.8 && Math.abs(g - 0.42) < 0.17 * clear * Math.sin((Math.PI * (bs - 0.24)) / 0.56)) color += 2
        }
      } else {
        const t = (bs - 1) / (TAIL_END - 1)
        const tw = len * (0.034 + 0.172 * Math.pow(t, 0.85) * fan)
        const f = d / tw
        const end = Math.min(0.98, (0.6 + 0.34 * Math.pow(f, 1.25)) * (1 + 0.14 * skew * side * f)) // never past the end of the spine
        if (f < 1 && t < end) {
          const ray = len > 52 && t > 0.3 && t < end - 0.12 && Math.abs(Math.abs(f) - 0.52) * tw < 0.5
          color = ray ? S.finRay : t < 0.12 ? S[v.base] + 1 : t > end * 0.62 ? S.finTip : S.fin
        }
      }
      if (color < 0) {
        for (const fin of fins) {
          const tone = finTone(px, py, fin)
          if (tone) { color = tone === 3 ? S.finRay : tone === 2 ? S.finTip : S.fin; break }
        }
      }
      if (color >= 0) put(x, y, color)
    }
  }
  // Eyes sit just inside the edge of the head. Whiskers leave the corners of the mouth and stay joined to it.
  const eye = at(0.115), nose = at(0.02)
  for (const side of [1, -1]) {
    const w = (halfWidth(0.115) * len - 0.9) * side
    put(Math.floor(eye.x - eye.ty * w), Math.floor(eye.y + eye.tx * w), S.eye)
    if (len < 30) continue
    const m = (halfWidth(0.02) * len + 0.2) * side
    let x = nose.x - nose.ty * m, y = nose.y + nose.tx * m
    for (let i = 0; i < Math.round(len * 0.06); i++) {
      put(Math.floor(x), Math.floor(y), i === 0 ? S.whiskerRoot : S.whisker)
      const out = side * (0.75 - i * 0.16)
      const vx = nose.tx * 0.6 - nose.ty * out, vy = nose.ty * 0.6 + nose.tx * out
      const l = Math.max(Math.abs(vx), Math.abs(vy))
      x += vx / l; y += vy / l
    }
  }
  return n
}

// Adds the swimming wave: nothing at the head, most at the tail.
export function sway(joints, len, beat, swing) {
  const J = joints.length - 1
  return joints.map(([x, y], i) => {
    const a = joints[Math.max(i - 1, 0)], b = joints[Math.min(i + 1, J)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const s = (i / J) * TAIL_END
    const off = len * swing * (0.012 + 0.082 * Math.pow(s / TAIL_END, 2)) * Math.sin(beat - s * 4.2)
    return [x - ((b[1] - a[1]) / l) * off, y + ((b[0] - a[0]) / l) * off]
  })
}
