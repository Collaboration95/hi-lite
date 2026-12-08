/* Ambient life on the deck's one clock: a spare highlighter cap that rolls along the bottom edge of the page now and
   then (every slide but the intro, the crisis slide and the close). Each slide rolls it at a different phase, so it
   never looks like a loop restarting on navigation. Print and reduced motion: parked off the page. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', PERIOD = 34, ROLL = 9
  document.querySelectorAll('section.slide').forEach((sec, i) => {
    if (['s0', 's4', 's5', 's6', 's11', 's12'].includes(sec.id)) return
    const cap = document.createElementNS(NS, 'svg')
    cap.setAttribute('viewBox', '0 0 60 60'); cap.setAttribute('aria-hidden', 'true'); cap.classList.add('amb-cap')
    cap.innerHTML = '<g><path d="M14 44 V18 Q14 8 24 8 H36 Q46 8 46 18 V44 Z" fill="#e4ff3a" stroke="#2b2350" stroke-width="4" stroke-linejoin="round"/><rect x="42" y="12" width="7" height="22" rx="3.5" fill="#e4ff3a" stroke="#2b2350" stroke-width="3"/></g>'
    sec.appendChild(cap)
    const g = cap.firstChild
    Deck.clock(cap, (t, _el, still) => {
      if (still) { cap.style.opacity = 0; return }
      const p = ((t + i * 7.3) % PERIOD) / ROLL
      if (p > 1) { cap.style.opacity = 0; return }
      const x = 1980 - p * 2100, ang = -(p * 2100) / (Math.PI * 44) * 360
      cap.style.opacity = .85
      cap.style.transform = `translate(${x.toFixed(1)}px, 0)`
      g.style.transform = `rotate(${ang.toFixed(1)}deg)`
    }, { printT: 0 })
  })
})()
