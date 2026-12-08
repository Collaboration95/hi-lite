/* The carry device: a wooden ruler balanced on an eraser along the bottom of every slide (the Balance Beam as a
   real object on the project table). Each slide says its mood: <div class="rl" data-tilt="5"></div>
     data-tilt   resting angle in degrees: negative = left end down (toward "avoid"), positive = right end down ("pity")
     data-path   optional arrival path "a@t,b@t" (targets switched at t seconds), e.g. "-5@0,5@.5" for slide 1
     data-clack  show the wooden clack when it reaches level
     data-still  never moves on arrival (the crisis slide)
   Children of .rl ride on the ruler (cards on the beam). On a forward change the ruler swings from the previous
   slide's angle to this one on a damped spring (≤ 1.2 s) while the content cuts; anything else rests at data-tilt.
   Also: injects the ceiling-fan shadow (.fan) into every slide without data-nofan, and computes ink for tape/cards. */
(() => {
  const NS = 'http://www.w3.org/2000/svg'
  const W = 1200, H = 76
  const rulerSvg = () => {
    let ticks = ''
    const x0 = 30, cm = 38
    for (let i = 0; i <= 300; i++) {
      const x = (x0 + i * cm / 10).toFixed(1), l = i % 10 === 0 ? 20 : i % 5 === 0 ? 13 : 7
      ticks += `M${x} 2v${l}`
    }
    let nums = ''
    for (let i = 0; i <= 30; i++) nums += `<text x="${x0 + i * cm}" y="44">${i}</text>`
    return `<svg class="rl-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
      <defs><linearGradient id="rlw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0D29C"/><stop offset=".55" stop-color="#DDB072"/><stop offset="1" stop-color="#C6955A"/></linearGradient></defs>
      <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="7" fill="url(#rlw)" stroke="#9E7038" stroke-width="2"/>
      <path d="M14 58 C 300 54 520 62 760 57 S 1080 52 1186 58 M10 66 C 260 63 640 70 900 64 S 1110 62 1190 66 M20 30 C 200 34 330 27 520 31" stroke="#8A5A26" stroke-opacity=".16" stroke-width="2" fill="none"/>
      <path d="M8 4h${W - 16}" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>
      <path d="${ticks}" stroke="#3B2A16" stroke-opacity=".78" stroke-width="1.6"/>
      <g font-family="Fredoka" font-weight="500" font-size="22" fill="#3B2A16" fill-opacity=".8" text-anchor="middle">${nums}</g>
      <g font-family="Permanent Marker" font-size="34" fill="#2b2350"><text x="60" y="72" transform="rotate(-2 64 70)">avoid</text><text x="${W - 60}" y="72" text-anchor="end" transform="rotate(-2 ${W - 64} 70)">pity</text></g>
    </svg>`
  }
  const eraserSvg = `<svg class="rl-er" viewBox="0 0 170 80" width="170" height="80" aria-hidden="true">
      <path d="M38 4 Q85 -1 132 4 L164 72 Q85 80 6 72 Z" fill="#F29AA6" stroke="#B85A6A" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M40 6 Q85 2 130 6 L140 26 Q85 22 30 26 Z" fill="#FFC6CD" opacity=".9"/>
      <path d="M22 52 Q85 58 148 52 L160 70 Q85 77 10 70 Z" fill="#5C7FD1" stroke="#3B58A3" stroke-width="2"/>
    </svg>`
  const crumbs = '<i class="rl-cr" style="left:470px;top:182px;--s:1"></i><i class="rl-cr" style="left:452px;top:174px;--s:.7"></i><i class="rl-cr" style="left:712px;top:186px;--s:.85"></i>'
  const clack = '<svg class="rl-clack" viewBox="0 0 220 60" aria-hidden="true"><path d="M30 40 L6 30 M34 24 L18 6 M190 40 L214 30 M186 24 L202 6" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>'

  const state = new WeakMap()
  function build(rl) {
    if (rl.querySelector('.rl-arm')) return
    const kids = [...rl.childNodes]
    rl.insertAdjacentHTML('afterbegin', crumbs + '<div class="rl-base">' + eraserSvg + '</div><div class="rl-arm">' + rulerSvg() + '</div>' + clack)
    const arm = rl.querySelector('.rl-arm')
    kids.forEach(k => arm.appendChild(k))
    set(rl, +rl.dataset.tilt || 0)
  }
  function set(rl, a) { const arm = rl.querySelector('.rl-arm'); if (arm) arm.style.transform = `rotate(${a.toFixed(3)}deg)`; state.set(rl, a) }
  const parsePath = (s, to) => (s ? s.split(',').map(p => { const [a, t] = p.split('@'); return [+t || 0, +a] }) : [[0, to]])
  // damped spring toward piecewise targets, integrated at 240 Hz; snaps to the last target at 1.2 s
  function run(rl, from, path, o = {}) {
    cancelAnimationFrame(rl._raf)
    const k = o.k ?? 196, c = o.c ?? 14, END = Math.min(1.2, o.end ?? 1.2)
    const last = path[path.length - 1][1]
    let a = from, v = 0, t = 0, crossed = false
    const tgt = tt => { let g = path[0][1]; for (const [ts, val] of path) if (tt >= ts) g = val; return g }
    const t0 = performance.now()
    const step = () => {
      const now = Math.min(END, (performance.now() - t0) / 1000)
      while (t < now) {
        const g = tgt(t), dt = 1 / 240, prev = a - last
        v += (-k * (a - g) - c * v) * dt; a += v * dt; t += dt
        if (!crossed && rl.hasAttribute('data-clack') && t > (path.length > 1 ? path[path.length - 1][0] : 0) && Math.sign(prev) !== Math.sign(a - last) && Math.abs(v) > 2) { crossed = true; doClack(rl) }
      }
      if (now >= END) { set(rl, last); if (rl.hasAttribute('data-clack') && !crossed) doClack(rl); return }
      set(rl, a)
      rl._raf = requestAnimationFrame(step)
    }
    step()
  }
  function doClack(rl) { const c = rl.querySelector('.rl-clack'); if (!c) return; c.classList.remove('on'); void c.getBoundingClientRect(); c.classList.add('on') }

  let lastA = null
  function onChange(el, ctx) {
    const rl = el.querySelector(':scope > .rl')
    if (!rl) return
    const to = +rl.dataset.tilt || 0
    if (rl.dataset.own) { lastA = to; return } // the slide drives its own ruler (the intro)
    if (lastA === null) { // fresh load on this slide: swing from the previous slide's resting angle
      const all = [...document.querySelectorAll('section.slide')], prev = all[all.indexOf(el) - 1], pr = prev && prev.querySelector(':scope > .rl')
      lastA = pr ? (+pr.dataset.tilt || 0) : to
    }
    if (ctx.play && !rl.hasAttribute('data-still')) run(rl, lastA, parsePath(rl.dataset.path, to))
    else set(rl, to)
    lastA = to
  }

  function init() {
    document.querySelectorAll('.rl').forEach(build)
    document.querySelectorAll('section.slide:not([data-nofan])').forEach(s => { if (!s.querySelector(':scope > .fan')) s.insertAdjacentHTML('afterbegin', '<div class="fan" aria-hidden="true"></div>') })
    const r = document.documentElement.style
    r.setProperty('--on-tape', Deck.inkOn('#EDE2C0')); r.setProperty('--on-card', Deck.inkOn('#FBF8EE'))
    r.setProperty('--on-sticky', Deck.inkOn('#EEFB7A')); r.setProperty('--on-kraft', Deck.inkOn('#CBA772'))
    Deck.onChange(onChange)
  }
  window.Ruler = { set, run, build, clack: doClack, angle: rl => state.get(rl) ?? 0, parsePath }
  init()
})()
