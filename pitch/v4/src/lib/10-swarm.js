/* Glyph swarm (carry device for the Hi-Lite v4 deck).
   One pool of letters taken from the real drafts in the demo run. On every forward slide change the letters fly from
   where they are to the new slide's figure (≤ 1.1 s) and retype into new characters mid-flight; the slide content
   itself cuts instantly. Each slide owns its canvas (first child) and draws its own final frame for print.

   GS.slide(id, { figure(sl) → targets[], order, dur, under(g, sl, t, P), over(g, sl, t, P), still, band })
     targets: { x, y, s, c:[r,g,b], a, ch?, wt?, hl? }  (ch given = the glyph retypes into it; none = keeps its own)
   GS.text(el)          targets for every non-space char of [data-gs] elements in el (text stays laid out by CSS,
                        rendered transparent; the canvas draws the letters exactly where the DOM puts them)
   GS.shape(el, o)      fills the ink of a transparent DOM word/number with glyphs on a grid (auto pitch to budget)
   GS.poly(pts, o)      glyph slots along a polyline
   order: 'random' | 'type' (left→right as if typed) | 'pile' (bottom first, like sand) | 'fall' (gravity, no curl) */
(() => {
  const W = 1920, H = 1080
  const DRAFTS = ["honestly I'm so done lol", "don't stress bro, sleep early can already", "poor thing, we'll take your slides", 'still keen on Part B or want to split?']
  const CH = [...DRAFTS.join('').replace(/\s/g, '')]
  const N = 1400
  const MONO = '"JetBrains Mono",ui-monospace,Menlo,monospace'
  const fr = x => x - Math.floor(x)
  const hash = (i, k) => fr(Math.sin(i * 127.1 + k * 311.7) * 43758.5453)
  const pool = Array.from({ length: N }, (_, i) => ({ i, ch: CH[i % CH.length], h: hash(i, 1), h2: hash(i, 2), h3: hash(i, 3) }))
  const cx = document.createElement('canvas').getContext('2d')
  const rgb = s => { cx.fillStyle = '#010203'; cx.fillStyle = String(s).trim(); const v = cx.fillStyle; if (v[0] === '#') return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)); const m = v.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [255, 255, 255] }
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
  const easeOut = p => 1 - Math.pow(1 - p, 3)
  const slides = {}
  let disp = null, tr = null

  const scaleOf = el => el.getBoundingClientRect().width / W || 1
  const rel = (el, r) => { const b = el.getBoundingClientRect(), k = scaleOf(el); return { x: (r.left - b.left) / k, y: (r.top - b.top) / k, w: r.width / k, h: r.height / k } }
  const varOf = (el, k, d) => getComputedStyle(el).getPropertyValue(k).trim() || d

  function text(slide, sel = '[data-gs]') {
    const out = []
    slide.querySelectorAll(sel).forEach(el => {
      const cs = getComputedStyle(el), s = parseFloat(cs.fontSize), wt = cs.fontWeight, ff = /mono/i.test(cs.fontFamily) ? null : cs.fontFamily
      const c = rgb(varOf(el, '--gs-c', varOf(slide, '--gs-ink', '#fff'))), a = +(varOf(el, '--gs-a', '1'))
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      let n, k = 0
      while ((n = walk.nextNode())) {
        const hl = !!n.parentElement.closest('.sq')
        for (let i = 0; i < n.length; i++) {
          const ch = n.data[i]
          if (/\s/.test(ch)) continue
          const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1)
          const b = r.getBoundingClientRect(); if (!b.width) continue
          const q = rel(slide, b)
          out.push({ x: q.x + q.w / 2, y: q.y + q.h / 2, s, wt, c, a, ch, hl, ff, k: k++ })
        }
      }
    })
    return out
  }

  function shape(slide, el, o = {}) {
    const cs = getComputedStyle(el), q = rel(slide, el.getBoundingClientRect())
    const off = document.createElement('canvas'); off.width = W; off.height = H
    const g = off.getContext('2d')
    g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    g.textBaseline = 'middle'; g.fillStyle = '#000'
    const txt = el.textContent.trim(), tw = g.measureText(txt).width
    const al = cs.textAlign
    const x0 = al === 'center' ? q.x + (q.w - tw) / 2 : al === 'right' || al === 'end' ? q.x + q.w - tw : q.x
    g.fillText(txt, x0, q.y + q.h / 2 + parseFloat(cs.fontSize) * (o.dy ?? .04))
    const data = g.getImageData(0, 0, W, H).data
    const at = (x, y) => data[((y | 0) * W + (x | 0)) * 4 + 3] > 120
    const budget = o.budget ?? Math.round(N * .94)
    const grid = p => { const pts = []; for (let y = Math.max(0, q.y - 40) + p / 2; y < Math.min(H, q.y + q.h + 40); y += p * 1.28) for (let x = Math.max(0, x0 - 40) + p / 2; x < Math.min(W, x0 + tw + 40); x += p) if (at(x, y)) pts.push([x, y]); return pts }
    let lo = 4, hi = 60, pts = null
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2, p = grid(m); if (p.length > budget) lo = m; else { hi = m; pts = p } }
    pts = pts || grid(hi)
    const c = rgb(o.c || varOf(el, '--gs-c', varOf(slide, '--gs-ink', '#fff')))
    const s = hi * (o.k ?? 1.6)
    return pts.map(([x, y], k) => ({ x, y, s, wt: o.wt ?? 700, c, a: o.a ?? 1, k }))
  }

  function poly(pts, o = {}) {
    const p = o.pitch ?? 24, out = [], c = rgb(o.c || '#fff')
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / p))
      for (let j = (i ? 1 : 0); j <= n; j++) out.push({ x: x0 + (x1 - x0) * j / n, y: y0 + (y1 - y0) * j / n, s: o.s ?? p * 1.05, wt: o.wt ?? 700, c, a: o.a ?? 1, ch: o.ch, k: out.length })
    }
    return out
  }

  const dustOf = (sl, p) => ({ x: 40 + p.h * (W - 80), y: 40 + p.h2 * (H - 80), s: 18 + p.h3 * 8, wt: 500, c: sl.dust, a: sl.o.still || p.h3 > sl.dustN ? 0 : sl.dustA * (.55 + p.h * .45), ch: null, dust: true })

  /* assign the slide's targets to pool glyphs: rank by x, so the field flows rather than criss-crosses */
  function assign(sl, from) {
    const T = sl.targets.slice(0, N), M = T.length
    const ids = pool.map(p => p.i).sort((a, b) => (from ? from[a].x - from[b].x : pool[a].h - pool[b].h) || a - b)
    const used = new Set(), to = new Array(N)
    const ts = T.map((t, k) => [t, k]).sort((a, b) => a[0].x - b[0].x || a[1] - b[1])
    ts.forEach(([t], r) => { const id = ids[Math.floor(r * N / Math.max(1, M))]; used.add(id); to[id] = t })
    pool.forEach(p => { if (!used.has(p.i)) to[p.i] = dustOf(sl, p) })
    return to
  }

  function ensure(sl) {
    if (sl.targets) return
    sl.dust = rgb(varOf(sl.el, '--gs-dust', '#ffffff')); sl.dustA = +varOf(sl.el, '--gs-dust-a', '.16'); sl.dustN = +varOf(sl.el, '--gs-dust-n', '.15')
    sl.hi = varOf(sl.el, '--gs-hi', '#e4ff3a'); sl.onHi = rgb(varOf(sl.el, '--gs-on-hi', '#2b2350'))
    sl.targets = sl.o.figure(sl) || []
    sl.final = assign(sl, null)
    const hl = sl.targets.filter(t => t.hl)
    sl.bands = []
    if (hl.length) {
      const rows = {}; hl.forEach(t => (rows[Math.round(t.y / 8)] ||= []).push(t))
      for (const r of Object.values(rows)) { const s = r[0].s; sl.bands.push({ x0: Math.min(...r.map(t => t.x)) - s * .42, x1: Math.max(...r.map(t => t.x)) + s * .42, y0: r[0].y - s * .2, y1: r[0].y + s * .44 }) }
    }
    if (sl.o.bandRect) sl.bands.push(sl.o.bandRect(sl))
  }

  /* felt-tip band: overlapping rounded strokes with a ragged start and a soft end, like a real highlighter pass */
  function band(g, sl, b, p) {
    if (p <= 0) return
    const w = (b.x1 - b.x0) * p, h = b.y1 - b.y0
    g.save(); g.fillStyle = sl.hi
    for (let k = 0; k < 3; k++) {
      const dy = (k - 1) * h * .06, r = h * .48
      g.globalAlpha = k === 1 ? .95 : .55
      g.beginPath(); g.roundRect(b.x0 - k * 2, b.y0 + dy + (k === 2 ? h * .08 : 0), Math.max(r * 2, w + k * 3), h * (k === 1 ? 1 : .9), r); g.fill()
    }
    g.restore()
  }
  const bandP = (sl, t) => sl.o.band ? clamp((t - sl.o.band.at) / sl.o.band.dur) : 1
  const inBand = (sl, x, y, p) => sl.bands.some(b => y > b.y0 - 2 && y < b.y1 + 6 && x < b.x0 + (b.x1 - b.x0) * p + 4 && x > b.x0 - 4)

  function draw(sl, now, still) {
    ensure(sl)
    const g = sl.g; g.clearRect(0, 0, W, H)
    const playing = tr && tr.id === sl.id
    const ta = playing ? (now - tr.t0) / 1000 : sl.manual ? sl.manual(now) : Infinity
    const P = clamp(ta / 1.2), clock = now / 1000
    sl.o.under?.(g, sl, ta, P)
    const bp = sl.bands.length ? (playing ? bandP(sl, ta) : 1) : 0
    if (sl.manualHide) { sl.o.over?.(g, sl, ta, P); return }
    sl.bands.forEach(b => band(g, sl, b, bp))
    const cur = disp || (disp = sl.final.map(t => ({ ...t })))
    const tgt = playing ? tr.to : sl.final
    g.textAlign = 'center'; g.textBaseline = 'middle'
    let font = ''
    for (let i = 0; i < N; i++) {
      const p = pool[i], t0 = tgt[i], t = sl.o.warp && t0.grp ? { ...t0, ...sl.o.warp(t0, ta) } : t0
      let x = t.x, y = t.y, s = t.s, a = t.a, c = t.c, ch = t.ch || p.ch, wt = t.wt, ff = t.ff
      if (playing) {
        const f = tr.from[i], d = tr.delay[i], q = clamp((ta - d) / tr.dur)
        if (q < 1) {
          const e = tr.order === 'fall' ? q * q : ease(q)
          const dx = t.x - f.x, dy = t.y - f.y, L = Math.hypot(dx, dy) || 1, curl = tr.order === 'fall' ? 0 : Math.sin(Math.PI * e) * (p.h2 - .5) * Math.min(160, L * .35)
          x = f.x + dx * (tr.order === 'fall' ? easeOut(q) : e) - dy / L * curl
          y = f.y + dy * e + dx / L * curl
          s = f.s + (t.s - f.s) * e; a = f.a + (t.a - f.a) * e
          c = [0, 1, 2].map(j => f.c[j] + (t.c[j] - f.c[j]) * e)
          ch = q < .55 ? (f.ch || p.ch) : ch
          wt = q < .5 ? f.wt : t.wt
          ff = q < .55 ? f.ff : t.ff
        }
      }
      if (!still && !sl.o.still) {
        const amp = t.dust ? 7 : (sl.o.breathe ?? .7)
        x += Math.sin(clock * (t.dust ? .22 : .9) + p.h * 6.283) * amp
        y += Math.cos(clock * (t.dust ? .17 : .8) + p.h2 * 6.283) * amp
        /* now and then one dust letter quietly retypes itself */
        if (t.dust && fr(clock * .05 + p.h3) < .012) ch = CH[(p.i + Math.floor(clock)) % CH.length]
      }
      cur[i] = { x, y, s, a, c, ch, wt }
      if (a < .01) continue
      if (bp && t.hl !== false && inBand(sl, x, y, bp) && (t.hl || sl.o.bandAll)) c = sl.onHi
      const fs = `${wt} ${s.toFixed(1)}px ${ff || MONO}`
      if (fs !== font) { g.font = fs; font = fs }
      g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`
      g.fillText(ch, x, y)
    }
    sl.o.over?.(g, sl, ta, P)
  }

  function start(sl, from, now, o = {}) {
    ensure(sl)
    const to = assign(sl, from)
    if ((o.order || sl.o.order) === 'fall') to.forEach((t, i) => { if (t.dust) to[i] = { ...t, x: from[i].x, y: H + 40, a: 0 } })
    const order = o.order || sl.o.order || 'random'
    const xs = to.map(t => t.x), minX = Math.min(...xs), spanX = (Math.max(...xs) - minX) || 1
    const ys = to.filter(t => !t.dust).map(t => t.y), minY = Math.min(...ys), spanY = (Math.max(...ys) - minY) || 1
    const maxD = o.maxDelay ?? sl.o.maxDelay ?? .24
    const delay = to.map((t, i) => {
      const p = pool[i]
      if (t.dust) return p.h * maxD
      if (order === 'type') return ((t.k ?? 0) / Math.max(1, sl.targets.length)) * maxD + p.h3 * .03
      if (order === 'pile') return (1 - (t.y - minY) / spanY) * maxD + p.h3 * .05
      if (order === 'fall') return p.h * .18
      return p.h3 * maxD
    })
    tr = { id: sl.id, from: from.map(f => ({ ...f })), to, delay, order, dur: o.dur ?? sl.o.dur ?? .7, t0: now }
    sl.final = to
  }

  const cloud = sl => sl.final.map((t, i) => ({ ...t, x: t.x + (pool[i].h - .5) * 260, y: t.y + (pool[i].h2 - .5) * 200, a: t.a * .5 }))

  function onChange(el, ctx) {
    const sl = slides[el.id]
    if (!sl) return
    ensure(sl)
    if (sl.manualOwn) return
    if (ctx.play && !ctx.jump) start(sl, disp && disp.length === N ? disp : cloud(sl), performance.now())
    else { tr = null; sl.final = sl.final || assign(sl, null); disp = sl.final.map(t => ({ ...t })) }
    draw(sl, performance.now(), ctx.reduce)
  }

  window.GS = {
    N, pool, DRAFTS, rgb, text, shape, poly, clamp, ease, easeOut,
    slide(id, o) {
      const el = document.getElementById(id)
      let cv = el.querySelector(':scope>canvas.gs')
      if (!cv) { cv = document.createElement('canvas'); cv.className = 'gs'; cv.width = W; cv.height = H; cv.setAttribute('aria-hidden', 'true'); el.prepend(cv) }
      const sl = slides[id] = { id, el, cv, g: cv.getContext('2d'), o, targets: null }
      Deck.clock(cv, (t, _, still) => draw(sl, still ? 1e9 : performance.now(), still), { printT: 30 })
      Deck.on(id, { final: () => { if (tr?.id === id) tr = null; sl.targets = null; ensure(sl); draw(sl, 1e9, true) } })
      return sl
    },
    get: id => slides[id],
    start: (id, from, o) => start(slides[id], from, performance.now(), o),
    setDisp: d => { disp = d },
    getDisp: () => disp,
    stop: () => { tr = null },
    draw: (id, now, still) => draw(slides[id], now ?? performance.now(), still),
    invalidate() { for (const s of Object.values(slides)) { s.targets = null; s.final = null } },
  }
  Deck.onChange(onChange)
  document.fonts?.ready.then(() => { GS.invalidate(); const c = Deck.current?.(); if (c && slides[c.id]) { for (const s of Object.values(slides)) ensure(s); if (!tr) { disp = slides[c.id].final.map(t => ({ ...t })) } draw(slides[c.id], performance.now(), false) } })
})()
