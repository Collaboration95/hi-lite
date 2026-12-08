/* The travelling highlighter stroke (v1 carry device).
   Every slide holds ONE stroke anchor: [data-hl] (a felt phrase .hl, a resting .streak at the edge, or the close's
   flood). On a forward step, a lime comet squeaks from where the previous slide's stroke ENDED to where this slide's
   stroke STARTS, then the anchor's own CSS squeak draws it. The crisis slide has no anchor: Nib is capped, no ink,
   so the stroke skips it and the next slide picks up from the berry slide's streak.
   Print and reduced motion: no overlay; each slide's anchor is its own static final state. */
(() => {
  if (Deck.PRINT || Deck.REDUCE) return
  const NS = 'http://www.w3.org/2000/svg'
  let svg, path, anim
  const stage = () => document.getElementById('stage')
  const pt = (el, side) => {
    const forced = el.dataset[side === 'in' ? 'hlIn' : 'hlOut']
    if (forced) return forced.split(',').map(Number)
    const s = stage().getBoundingClientRect(), k = s.width / 1920, r = el.getBoundingClientRect()
    const y = (r.top + r.height / 2 - s.top) / k
    return side === 'in' ? [(r.left - s.left) / k, y] : [(r.right - s.left) / k, y]
  }
  const anchor = sec => sec?.querySelector('[data-hl]')
  const ensure = () => {
    if (svg) return
    svg = document.createElementNS(NS, 'svg'); svg.id = 'hl-travel'; svg.setAttribute('viewBox', '0 0 1920 1080'); svg.setAttribute('aria-hidden', 'true')
    path = document.createElementNS(NS, 'path'); path.setAttribute('stroke-width', '20'); path.style.opacity = 0
    svg.appendChild(path); stage().appendChild(svg)
  }
  Deck.onChange((el, ctx) => {
    ensure(); anim?.cancel(); path.style.opacity = 0
    if (!ctx.play || ctx.jump || ctx.from == null) return
    const to = anchor(el); if (!to) return
    // walk back to the last slide that still has ink (skips the capped crisis slide)
    const all = [...document.querySelectorAll('section.slide')]
    let i = all.indexOf(el) - 1, from = null
    while (i >= 0 && !(from = anchor(all[i]))) i--
    if (!from) return
    const [x0, y0] = pt(from, 'out'), [x1, y1] = pt(to, 'in')
    const dx = x1 - x0, dy = y1 - y0, lift = Math.min(260, 80 + Math.hypot(dx, dy) * .18)
    // a hand's arc: rises off the page a little, then comes down onto the next phrase
    const d = `M${x0.toFixed(0)} ${y0.toFixed(0)} C${(x0 + dx * .3).toFixed(0)} ${(y0 + dy * .1 - lift).toFixed(0)} ${(x0 + dx * .75).toFixed(0)} ${(y1 - lift * .4).toFixed(0)} ${x1.toFixed(0)} ${y1.toFixed(0)}`
    path.setAttribute('d', d)
    const L = path.getTotalLength(), seg = Math.min(L * .42, 560)
    path.style.strokeDasharray = `${seg} ${L + seg + 10}`
    path.style.opacity = 1
    anim = path.animate([{ strokeDashoffset: seg, strokeWidth: 12 }, { strokeWidth: 22, offset: .55 }, { strokeDashoffset: -L, strokeWidth: 14 }],
      { duration: 720, easing: 'cubic-bezier(.55,.05,.3,1)', fill: 'forwards' })
    anim.onfinish = () => { path.style.opacity = 0 }
  })
})()
