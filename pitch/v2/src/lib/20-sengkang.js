/* Sengkang at 1:14 am · one long painted HDB panorama for Pack.pan (lib/10-pan.js).
   The camera walks along one estate while the hour moves on: 1:14 am blue-teal night (slides 0–3) → kai's window warms
   at the call (4–5) → a grey, quiet stop for the crisis slide (6) → pre-dawn violet (7–9) → 6:45 am apricot-pink (10–12).
   Every layer takes its colour from the hour at the place the camera stands, so far blocks sit in the same haze as
   the sky behind them. Slides join with V2.stop('sN') (stop k = k × STOP px).
   Planes, back to front:
     .00 sky        stars, the moon going down, the sun coming up, a plane's blink on the Changi approach
     .08 clouds     long low streaks lit from below by the estate
     .20 far        point blocks of the next estate, red aviation lights on the tallest roofs
     .27 kai        one tall point block; one window on floor 22 is kai's (phone-blue at 1:14, lamp-warm at 1:17)
     .62 slabs      HDB slab blocks: corridor lights on every floor, void decks, block numbers, a moth, the cat
     .80 viaduct    the LRT viaduct; the last train glides through every ~24 s
     1.0 street     rain trees lit from below, LED lamps, a covered linkway, the playground see-saw
     1.3 hedge      a low hedge that sweeps past fastest
   Slide 6 (crisis): no train, no moth, no plane, no flicker; the cat sleeps. */
;(() => {
  const VW = 1920, STOP = 820, NS = 13
  const W = STOP * (NS - 1) + VW, TRAVEL = W - VW
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const f1 = v => (+v).toFixed(1)
  const hx = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))
  const toHex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)) }

  /* the hour, keyed by journey progress p (stop k sits at p = k / 12)
       p     sky top    sky mid    horizon    land (nearest silhouette) */
  const J = [
    [0.00, '#081F2E', '#0E3B50', '#2A6C78', '#05131C'],
    [0.30, '#0A2233', '#114258', '#2E737D', '#061620'],
    [0.42, '#0D2535', '#17475B', '#4C7A7A', '#071922'],
    [0.50, '#1B252C', '#2D3A41', '#4E5C61', '#10171B'],
    [0.58, '#2D2763', '#4B3A7E', '#80598F', '#15122E'],
    [0.75, '#41348A', '#7A5498', '#C57F98', '#1E1838'],
    [0.86, '#7A68B2', '#D8909F', '#FFBC93', '#4A3456'],
    [1.00, '#A48ACB', '#F0A0A4', '#FFCA97', '#5E4160'],
  ]
  const hour = p => {
    let i = 0
    while (i < J.length - 2 && p > J[i + 1][0]) i++
    const a = J[i], b = J[i + 1], t = clamp((p - a[0]) / (b[0] - a[0]))
    return { top: mix(a[1], b[1], t), mid: mix(a[2], b[2], t), hor: mix(a[3], b[3], t), land: mix(a[4], b[4], t) }
  }
  /* the hour at a plane x (the place a slide's camera centres on that x) */
  const pAt = (x, d) => clamp((x - VW / 2) / (d * TRAVEL))
  const tone = (x, d, haze, lift = 0) => { const h = hour(pAt(x, d)); return mix(mix(h.land, h.hor, haze), h.mid, lift) }
  const isNight = p => p < .84
  const corridorOn = p => 1 - sstep(.86, .93, p)

  /* soft glows painted once into the plane pictures */
  const DEFS = `<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3D6" stop-opacity=".12"/><stop offset="1" stop-color="#FFF3D6" stop-opacity="0"/></linearGradient><filter id="g6" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="g14" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="g30" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="30"/></filter>
    <filter id="pt" x="-3%" y="-6%" width="106%" height="112%"><feTurbulence type="fractalNoise" baseFrequency=".045 .06" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>`

  /* ---------- the slab blocks (.62): one deterministic layout shared by draw and live ---------- */
  const D_SLAB = .62, G_SLAB = 905, FH = 19
  const slabs = (() => {
    const R = rng(263), out = []
    const wS = Math.round(VW + TRAVEL * D_SLAB)
    let x = -380
    while (x < wS + 480) {
      const w = 420 + R() * 520, floors = 9 + Math.floor(R() * 5), gap = 70 + R() * 190
      out.push({ x, w, floors, num: `${261 + out.length}${'ABCD'[Math.floor(R() * 4)]}`, seed: Math.floor(R() * 1e6) })
      x += w + gap
    }
    return out
  })()
  const slabTop = b => G_SLAB - 34 - b.floors * FH

  /* ---------- kai's point block (.27) ---------- */
  const D_KAI = .27, KAI = { x: 1240, w: 250, top: 318, floors: 30, cols: 6 }
  KAI.fh = (G_SLAB - 40 - KAI.top) / KAI.floors
  const kaiWin = (f, c) => ({ x: KAI.x + 22 + c * ((KAI.w - 44) / KAI.cols) + 4, y: KAI.top + 14 + f * KAI.fh + 4, w: (KAI.w - 44) / KAI.cols - 12, h: KAI.fh - 8 })
  const KAI_WIN = { f: 8, c: 3 }   /* floor 22 from the ground, fourth window: kai's */
  const REVEAL = [[24, 1], [5, 4], [17, 0], [11, 5], [20, 2], [2, 2], [14, 4], [26, 3], [9, 1], [22, 5], [6, 0], [18, 3], [12, 2]]

  /* ---------- the street (1.0) ---------- */
  const D_ST = 1, G_ST = 932
  const SEESAW_X = 5060

  const towers = c => { const R = rng(7), out = []; for (let x = -c.m; x < c.w + c.m;) { const w = 60 + R() * 70, h = 170 + R() * 230; out.push({ x, w, h }); x += w + 20 + R() * 120 } return out }

  function sky() { return p => { const h = hour(p); return `linear-gradient(180deg,${h.top} 0%,${h.mid} 46%,${h.hor} 80%,${h.hor} 100%)` } }

  const planes = [
    { /* sky furniture: stars, moon, sun, a plane on the approach */
      depth: 0,
      live: c => {
        const R = rng(41), st = []
        for (let i = 0; i < 150; i++) { const x = R() * 1920, y = Math.pow(R(), 1.5) * 560, r = .6 + R() * R() * 1.7; st.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${r.toFixed(2)}"${i < 18 ? ` class="tw" data-k="${(R() * 6.3).toFixed(2)}"` : ''}/>`) }
        return `<defs><radialGradient id="${c.uid}m"><stop offset="0" stop-color="#E8F6FF" stop-opacity=".5"/><stop offset=".25" stop-color="#BFE3F0" stop-opacity=".16"/><stop offset="1" stop-color="#BFE3F0" stop-opacity="0"/></radialGradient>
          <radialGradient id="${c.uid}s"><stop offset="0" stop-color="#FFF3D6" stop-opacity=".95"/><stop offset=".2" stop-color="#FFD39A" stop-opacity=".5"/><stop offset="1" stop-color="#FFB38A" stop-opacity="0"/></radialGradient></defs>
          <g class="stars" fill="#F2FBFF">${st.join('')}</g>
          <mask id="${c.uid}k"><rect x="-40" y="-40" width="80" height="80" fill="#fff"/><circle cx="11" cy="-7" r="23" fill="#000"/></mask>
          <g class="moon"><circle r="150" fill="url(#${c.uid}m)"/><circle r="26" fill="#F4FAF6" mask="url(#${c.uid}k)"/><circle class="bite" r="0"/></g>
          <g class="sun" opacity="0"><circle r="420" fill="url(#${c.uid}s)"/><circle r="46" fill="#FFE9C2"/></g>
          <g class="jet" opacity="0"><circle r="2.2" fill="#fff"/><circle class="bl" cx="-7" r="2.4" fill="#FF5A5A"/></g>`
      },
      tick(node, t, still, cam, p, v) {
        const S = node.__s || (node.__s = { stars: node.querySelector('.stars'), tw: [...node.querySelectorAll('.tw')], moon: node.querySelector('.moon'), bite: node.querySelector('.bite'), sun: node.querySelector('.sun'), jet: node.querySelector('.jet'), bl: node.querySelector('.bl'), p: -1 })
        const quiet = v?.el?.id === 's6'
        if (S.p !== p) {
          S.p = p
          S.stars.setAttribute('opacity', (1 - sstep(.6, .84, p)).toFixed(3))
          const m = sstep(0, .7, p)   /* the moon goes down to the right through the night */
          S.moon.setAttribute('transform', `translate(${f1(1610 + 200 * m)} ${f1(64 + 470 * m * m)})`)
          S.moon.setAttribute('opacity', (1 - sstep(.55, .72, p)).toFixed(3))
                    const s = sstep(.78, 1, p)   /* the sun comes up behind the blocks on the right */
          S.sun.setAttribute('transform', `translate(${f1(1420 + 120 * s)} ${f1(900 - 300 * s)})`)
          S.sun.setAttribute('opacity', s.toFixed(3))
        }
        if (p < .84) for (const s of S.tw) s.setAttribute('opacity', (.3 + .7 * Math.abs(Math.sin((still ? 3 : t) * .9 + +s.dataset.k))).toFixed(2))
        /* a plane on the approach, high and slow, once every 47 s, blinking */
        const j = still || quiet ? -1 : (t % 47) / 30
        if (j >= 0 && j < 1) {
          S.jet.setAttribute('transform', `translate(${f1(2000 - 2200 * j)} ${f1(150 - 50 * j)})`)
          S.jet.setAttribute('opacity', (sstep(0, .06, j) * (1 - sstep(.94, 1, j)) * (1 - sstep(.7, .86, p))).toFixed(2))
          S.bl.setAttribute('opacity', (t * 1.1 % 1) < .18 ? 1 : .05)
        } else S.jet.setAttribute('opacity', 0)
      },
    },
    { /* low clouds lit from below by the estate */
      depth: .08,
      live: c => {
        const R = rng(17), cl = []
        for (let i = 0; i < 11; i++) {
          const x = -c.m + R() * (c.w + 2 * c.m), y = 200 + R() * 240, s = .7 + R() * 1.1, puffs = []
          for (let j = 0; j < 6; j++) puffs.push(`<ellipse cx="${f1((j - 2.5) * 70 * s + (R() - .5) * 30)}" cy="${f1(-Math.sin(j / 5 * Math.PI) * 14 * s + R() * 8)}" rx="${f1((90 + R() * 60) * s)}" ry="${f1((14 + R() * 10) * s)}"/>`)
          cl.push(`<g data-x="${f1(x)}" data-y="${f1(y)}" data-v="${(2 + R() * 4).toFixed(2)}" opacity="${(.16 + R() * .16).toFixed(2)}">${puffs.join('')}</g>`)
        }
        return `<defs><radialGradient id="${c.uid}c"><stop class="c0" offset="0" stop-color="#9FD0D6" stop-opacity=".9"/><stop class="c1" offset=".6" stop-color="#9FD0D6" stop-opacity=".45"/><stop class="c2" offset="1" stop-color="#9FD0D6" stop-opacity="0"/></radialGradient></defs><g fill="url(#${c.uid}c)">${cl.join('')}</g>`
      },
      tick(node, t, still, cam, p) {
        const L = node.__c || (node.__c = { g: [...node.querySelectorAll('g[data-x]')].map(g => ({ g, x: +g.dataset.x, y: +g.dataset.y, v: +g.dataset.v })), st: [...node.querySelectorAll('stop')], p: -1 })
        if (L.p !== p) { L.p = p; const h = hour(p), col = mix(h.hor, '#ffffff', isNight(p) ? .25 : .55); for (const s of L.st) s.setAttribute('stop-color', col) }
        const span = node.viewBox.baseVal.width, x0 = node.viewBox.baseVal.x
        for (const k of L.g) k.g.setAttribute('transform', `translate(${f1(x0 + ((k.x - x0 + t * k.v) % span + span) % span)} ${k.y})`)
      },
    },
    { /* the next estate: tall point blocks in haze */
      depth: .2,
      draw: c => {
        const R = rng(8), out = []
        for (const { x, w, h } of towers(c)) {
          const y = 820 - h, col = tone(x, c.depth, .62, .05)
          out.push(`<path d="M${f1(x)} 1340V${f1(y + 8)}h${f1(w * .3)}v-8h${f1(w * .4)}v8h${f1(w * .3)}V1340Z" fill="${col}"/>`)
          const p = pAt(x, c.depth), lit = isNight(p) ? .06 : .14, wc = isNight(p) ? '#BFE6F2' : '#FFD8A0'
          for (let yy = y + 16; yy < 800; yy += 9) for (let xx = x + 6; xx < x + w - 8; xx += 9) if (R() < lit) out.push(`<rect x="${f1(xx)}" y="${f1(yy)}" width="4" height="3" fill="${wc}" opacity="${(.35 + R() * .4).toFixed(2)}"/>`)
        }
        for (let x = -c.m; x < c.w + c.m; x += 700) { const h = hour(pAt(x + 350, c.depth)); out.push(`<ellipse cx="${f1(x + 350)}" cy="800" rx="620" ry="150" fill="${mix(h.hor, '#ffffff', .18)}" opacity=".32" filter="url(#g30)"/>`) }
        return DEFS + out.join('')
      },
      live: c => towers(c).filter(o => o.h > 330).map(({ x, w, h }, k) => `<circle class="av" data-k="${k % 5}" cx="${f1(x + w / 2)}" cy="${f1(820 - h - 4)}" r="3.2" fill="#FF4A3D"/>`).join(''),   /* red aviation lights on the tallest roofs */
      tick(node, t, still, cam, p) {
        const L = node.__a || (node.__a = [...node.querySelectorAll('.av')])
        const on = 1 - sstep(.86, .95, p)
        for (const a of L) { const ph = ((still ? 1.2 : t) * .5 + +a.dataset.k * .13) % 1; a.setAttribute('opacity', (on * (ph < .5 ? .95 : .15)).toFixed(2)) }
      },
    },
    { /* kai's point block */
      depth: D_KAI,
      draw: c => {
        const x0 = KAI.x, w = KAI.w, top = KAI.top, base = 1340
        const col = tone(x0 + w / 2, c.depth, .46, .04), edge = mix(col, '#ffffff', .07)
        const R = rng(22), wins = []
        for (let f = 0; f < KAI.floors; f++) for (let k = 0; k < KAI.cols; k++) {
          if (f === KAI_WIN.f && k === KAI_WIN.c) continue
          if (REVEAL.some(([a, b]) => a === f && b === k)) continue
          const r = kaiWin(f, k), lit = R() < .035
          wins.push(`<rect x="${f1(r.x)}" y="${f1(r.y)}" width="${f1(r.w)}" height="${f1(r.h)}" rx="1.5" fill="${lit ? '#9FCDE0' : '#000'}" opacity="${lit ? .55 : .22}"/>`)
        }
        return DEFS + `<path d="M${x0} ${base}V${top + 10}h${w * .2}v-26h${w * .26}v26h${w * .54}V${base}Z" fill="${col}"/>
          <rect x="${x0}" y="${top + 10}" width="6" height="${base - top}" fill="${edge}" opacity=".5"/>
          ${wins.join('')}`
      },
      live: c => {
        const k = kaiWin(KAI_WIN.f, KAI_WIN.c)
        const rv = REVEAL.map(([f, cc], i) => { const r = kaiWin(f, cc); return `<rect class="v2-rw" data-i="${i}" x="${f1(r.x)}" y="${f1(r.y)}" width="${f1(r.w)}" height="${f1(r.h)}" rx="1.5" fill="${i % 3 ? '#FFD48A' : '#BFE4F2'}" opacity=".85"/>` }).join('')
        return `${rv}<g class="v2-kai"><rect class="halo" x="${f1(k.x - 22)}" y="${f1(k.y - 18)}" width="${f1(k.w + 44)}" height="${f1(k.h + 36)}" rx="18" fill="#BFE8FF" opacity=".35" filter="url(#${c.uid}b)"/><rect class="pane" x="${f1(k.x)}" y="${f1(k.y)}" width="${f1(k.w)}" height="${f1(k.h)}" rx="1.5" fill="#CFEFFF"/></g>
          <defs><filter id="${c.uid}b" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="9"/></filter></defs>`
      },
      tick(node, t, still, cam, p) {
        const S = node.__k || (node.__k = { halo: node.querySelector('.halo'), pane: node.querySelector('.pane'), p: -1 })
        if (S.p === p) return
        S.p = p
        /* 1:14 a cold phone glow; by the call (slides 4–5) a warm lamp; it stays warm into the morning */
        const w = sstep(.22, .36, p), col = mix('#CFEFFF', '#FFC874', w), halo = mix('#9FDCFF', '#FFB054', w)
        S.pane.setAttribute('fill', col); S.halo.setAttribute('fill', halo)
        S.halo.setAttribute('opacity', (.35 + .35 * w - .3 * sstep(.88, 1, p)).toFixed(2))
      },
    },
    { /* HDB slab blocks with corridor lights, void decks, block numbers */
      depth: D_SLAB,
      draw: c => {
        const out = []
        for (const b of slabs) {
          const R = rng(b.seed), cx = b.x + b.w / 2, p = pAt(cx, c.depth), h = hour(p)
          const top = slabTop(b), col = tone(cx, c.depth, .22, .03), dark = mix(col, '#000000', .25), lit = mix(col, h.mid, .25)
          const cor = corridorOn(p), id = `sl${b.seed}`
          out.push(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lit}"/><stop offset=".7" stop-color="${col}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>`)
          /* roof furniture, the slab, the gable end */
          out.push(`<rect x="${f1(b.x + b.w * .12)}" y="${f1(top - 24)}" width="${f1(b.w * .09)}" height="26" fill="${col}"/><rect x="${f1(b.x + b.w * .72)}" y="${f1(top - 18)}" width="${f1(b.w * .07)}" height="20" fill="${col}"/>`)
          out.push(`<path d="M${f1(b.x)} ${G_SLAB}V${f1(top)}H${f1(b.x + b.w)}V${G_SLAB}Z" fill="url(#${id})"/>`)
          out.push(`<rect x="${f1(b.x)}" y="${f1(top)}" width="${f1(b.w)}" height="5" fill="${mix(col, '#ffffff', .12)}"/>`)
          const gw = 34
          out.push(`<rect x="${f1(b.x + b.w - gw)}" y="${f1(top)}" width="${gw}" height="${f1(G_SLAB - top)}" fill="${dark}" opacity=".55"/>`)
          out.push(`<text x="${f1(b.x + b.w - gw / 2)}" y="${f1(top + 30)}" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="700" font-size="13" text-anchor="middle" fill="${mix(col, '#ffffff', .35)}" opacity=".8" writing-mode="tb">${b.num}</text>`)
          /* each floor: the corridor slab line, corridor lights in a row, a few lit units */
          for (let f = 0; f < b.floors; f++) {
            const y = top + 8 + f * FH
            out.push(`<rect x="${f1(b.x)}" y="${f1(y + FH - 5)}" width="${f1(b.w - gw)}" height="3" fill="${mix(col, '#ffffff', .09)}"/>`)
            if (cor > .02) {
              const halo = [], dots = []
              for (let xx = b.x + 18 + R() * 20; xx < b.x + b.w - gw - 14; xx += 74 + R() * 14) {
                if (R() < .06) continue
                dots.push(`<rect x="${f1(xx)}" y="${f1(y + 1)}" width="9" height="2.4" rx="1"/>`)
                halo.push(`<ellipse cx="${f1(xx + 4.5)}" cy="${f1(y + 4)}" rx="16" ry="5"/>`)
              }
              out.push(`<g fill="#CFF7E6" opacity="${(.06 * cor).toFixed(3)}">${halo.join('')}</g><g fill="#EFFFF6" opacity="${(.62 * cor).toFixed(3)}">${dots.join('')}</g>`)
            }
            const litP = isNight(p) ? (p > .45 && p < .55 ? .02 : .05) : .2
            for (let xx = b.x + 10; xx < b.x + b.w - gw - 24; xx += 26) if (R() < litP) {
              const warm = !isNight(p) || R() < .45
              out.push(`<rect x="${f1(xx)}" y="${f1(y + 6)}" width="14" height="${FH - 12}" rx="1" fill="${warm ? '#FFCF86' : '#BBE3F4'}" opacity="${(.55 + R() * .3).toFixed(2)}"/>`)
            }
          }
          /* the void deck: pillars, a lit ceiling, a bench, the odd bicycle */
          const vt = G_SLAB - 34
          out.push(`<rect x="${f1(b.x)}" y="${vt}" width="${f1(b.w)}" height="34" fill="${mix(dark, '#000000', .3)}"/>`)
          out.push(`<rect x="${f1(b.x + 6)}" y="${vt + 2}" width="${f1(b.w - 12)}" height="30" fill="#CFF0E2" opacity="${(.1 + .12 * cor).toFixed(3)}"/>`)
          for (let xx = b.x + 4; xx < b.x + b.w - 10; xx += 64) out.push(`<rect x="${f1(xx)}" y="${vt}" width="10" height="34" fill="${dark}"/>`)
          out.push(`<rect x="${f1(b.x + b.w * .4)}" y="${G_SLAB - 10}" width="34" height="4" fill="${dark}"/><rect x="${f1(b.x + b.w * .4 + 3)}" y="${G_SLAB - 7}" width="3" height="7" fill="${dark}"/><rect x="${f1(b.x + b.w * .4 + 28)}" y="${G_SLAB - 7}" width="3" height="7" fill="${dark}"/>`)
          if (R() < .5) { const bx = b.x + b.w * .62; out.push(`<g fill="none" stroke="${dark}" stroke-width="2"><circle cx="${f1(bx)}" cy="${G_SLAB - 7}" r="6"/><circle cx="${f1(bx + 20)}" cy="${G_SLAB - 7}" r="6"/><path d="M${f1(bx)} ${G_SLAB - 7}l8-9h9l3 9M${f1(bx + 8)} ${G_SLAB - 16}l-2-3"/></g>`) }
        }
        /* rain trees along the blocks, lit from below */
        const R = rng(91)
        for (let x = -c.m; x < c.w + c.m; x += 260 + R() * 420) {
          const p = pAt(x, c.depth), col = tone(x, c.depth, .14), s = .8 + R() * .5, y = G_SLAB - 6
          const crowns = [[0, -60, 46], [-44, -48, 34], [46, -50, 36], [-20, -84, 32], [24, -82, 34]].map(([a, bb, r]) => `<circle cx="${f1(x + a * s)}" cy="${f1(y + bb * s)}" r="${f1(r * s)}"/>`).join('')
          out.push(`<g filter="url(#pt)"><rect x="${f1(x - 4)}" y="${f1(y - 40 * s)}" width="8" height="${f1(46 * s)}" fill="${col}"/><g fill="${col}">${crowns}</g></g>`)
        }
        out.push(`<rect x="${-c.m}" y="${G_SLAB}" width="${c.w + 2 * c.m}" height="${1340 - G_SLAB}" fill="${tone(c.w / 2, c.depth, .16)}"/>`)
        return DEFS + out.join('')
      },
      live: c => {
        /* the moth at one corridor light (slides 1–3), the flicker tubes, the cat on a void deck */
        const mb = slabs.find(b => b.x + b.w > 2240) || slabs[3], my = slabTop(mb) + 8 + 3 * FH
        const tubes = slabs.filter((_, i) => i % 3 === 1).map(b => { const y = slabTop(b) + 8 + (2 + b.seed % 6) * FH; return `<rect class="fl" data-k="${b.seed % 17}" x="${f1(b.x + b.w * .5)}" y="${f1(y + 1)}" width="9" height="2.4" rx="1" fill="#EFFFF6"/>` }).join('')
        const cb = slabs.find(b => b.x + b.w > 1700) || slabs[2], cx = Math.max(cb.x + 40, 1640)
        return `<g class="moth" data-x="${f1(mb.x + mb.w - 120)}" data-y="${f1(my + 2)}"><circle r="26" fill="#F4FFE8" opacity=".14"/><circle r="9" fill="#F6FFEE" opacity=".35"/><g class="m"><ellipse class="wl" cx="-2.6" rx="3" ry="2" fill="#E9E2CF"/><ellipse class="wr" cx="2.6" rx="3" ry="2" fill="#E9E2CF"/><ellipse rx="1.1" ry="2" fill="#7A6E5A"/></g></g>
          ${tubes}
          <g class="cat" transform="translate(${f1(cx)} ${G_SLAB})" fill="#06121A">
            <ellipse cx="0" cy="-9" rx="13" ry="9"/><circle cx="10" cy="-20" r="7"/><path d="M5.5 -25l1.5 -7 4 5zM12 -26l3.5 -6 1.5 7z"/>
            <path class="tail" d="M-11 -5 C-24 -4 -26 -16 -20 -24" fill="none" stroke="#06121A" stroke-width="3.2" stroke-linecap="round"/>
            <g class="eyes" fill="#D8FF7A"><circle cx="9" cy="-21" r="1.3"/><circle cx="13.6" cy="-21" r="1.3"/></g>
          </g>`
      },
      tick(node, t, still, cam, p, v) {
        const S = node.__m || (node.__m = { moth: node.querySelector('.moth'), m: node.querySelector('.m'), wl: node.querySelector('.wl'), wr: node.querySelector('.wr'), fl: [...node.querySelectorAll('.fl')], tail: node.querySelector('.tail'), eyes: node.querySelector('.eyes') })
        const quiet = v?.el?.id === 's6', cor = corridorOn(p)
        const mx = +S.moth.dataset.x, my = +S.moth.dataset.y
        S.moth.setAttribute('transform', `translate(${mx} ${my})`)
        S.moth.setAttribute('opacity', quiet || cor < .3 ? 0 : 1)
        if (!quiet) {   /* the moth loops the light, bumps it, loops again */
          const tt = still ? 2.1 : t, a = tt * 3.1, r = 14 + 6 * Math.sin(tt * 1.3)
          S.m.setAttribute('transform', `translate(${f1(Math.cos(a) * r)} ${f1(Math.sin(a * 1.7) * r * .55)})`)
          const fl = .35 + .65 * Math.abs(Math.sin(tt * 38))
          S.wl.setAttribute('ry', f1(2 * fl)); S.wr.setAttribute('ry', f1(2 * fl))
        }
        for (const f of S.fl) {   /* one corridor tube flickers, out of step with the others */
          const ph = ((still ? 0 : t) + +f.dataset.k) % 17
          f.setAttribute('opacity', (quiet || cor < .3 ? 0 : ph > 16.2 && ph < 16.8 && Math.sin(ph * 90) > 0 ? .15 : .9 * cor).toFixed(2))
        }
        /* the cat: tail swishes, eyes catch the light; asleep on the quiet slide */
        const tt = still ? 1 : t
        S.tail.setAttribute('d', `M-11 -5 C-24 -4 ${f1(-26 + 4 * Math.sin(tt * 1.7))} -16 ${f1(-20 + 5 * Math.sin(tt * 1.7 + .6))} -24`)
        const blink = (tt % 6.3) < .16
        S.eyes.setAttribute('opacity', quiet || blink || p > .86 ? 0 : 1)
      },
    },
    { /* the LRT viaduct and the last train */
      depth: .8,
      draw: c => {
        const out = [], y = 748
        for (let x = -c.m; x < c.w + c.m; x += 340) { const col = tone(x, c.depth, .18); out.push(`<rect x="${f1(x - 11)}" y="${y + 18}" width="22" height="${G_ST - y - 18}" fill="${col}"/><path d="M${f1(x - 26)} ${y + 18}h52l-10 12h-32z" fill="${col}"/>`) }
        for (let x = -c.m; x < c.w + c.m; x += 120) {
          const col = tone(x, c.depth, .18), lit = mix(col, hour(pAt(x, c.depth)).mid, .4)
          out.push(`<rect x="${f1(x)}" y="${y}" width="121" height="18" fill="${col}"/><rect x="${f1(x)}" y="${y - 8}" width="121" height="8" fill="${lit}" opacity=".8"/><rect x="${f1(x)}" y="${y + 16}" width="121" height="2" fill="#000" opacity=".25"/>`)
        }
        return out.join('')
      },
      live: () => {
        const car = dx => `<g transform="translate(${dx} 0)"><path d="M6 0h84q8 0 10 8v22H-4V8q2-8 10-8z" fill="#D9E4E8"/><rect x="-4" y="20" width="104" height="6" fill="#8FA5AE"/>${[8, 30, 52, 74].map(x => `<rect x="${x}" y="5" width="16" height="11" rx="2" fill="#FFF3C4"/>`).join('')}</g>`
        return `<g class="train" opacity="0"><g class="glow"><ellipse cx="100" cy="14" rx="150" ry="26" fill="#FFF3C4" opacity=".1"/></g>${car(0)}${car(104)}<circle cx="205" cy="20" r="3" fill="#FFF8DE"/></g>`
      },
      tick(node, t, still, cam, p, v) {
        const tr = node.__t || (node.__t = node.querySelector('.train'))
        const quiet = v?.el?.id === 's6'
        /* the train runs relative to the camera, so every slide sees it pass once every 24 s (print: mid-frame) */
        const per = 24, sp = 150, tt = still ? 11.4 : t
        const ph = (tt % per) * sp - 520
        const x = cam.x * .8 + ph
        tr.setAttribute('transform', `translate(${f1(x)} 718)`)
        tr.setAttribute('opacity', quiet || ph > 2400 ? 0 : (1 - .25 * sstep(.86, 1, p)).toFixed(2))
      },
    },
    { /* the street: rain trees lit from below, LED lamps, a covered linkway, the playground */
      depth: D_ST,
      draw: c => {
        const out = [], R = rng(55)
        const gcol = x => tone(x, 1, .06)
        /* ground and the road */
        for (let x = -c.m; x < c.w + c.m; x += 400) {
          const g = gcol(x), road = mix(g, '#000000', .2), p = pAt(x, 1)
          out.push(`<rect x="${f1(x)}" y="${G_ST}" width="401" height="${1340 - G_ST}" fill="${g}"/><rect x="${f1(x)}" y="${G_ST + 56}" width="401" height="70" fill="${road}"/><rect x="${f1(x)}" y="${G_ST + 54}" width="401" height="3" fill="${mix(g, '#ffffff', .12)}"/>`)
          if (isNight(p)) out.push(`<rect x="${f1(x)}" y="${G_ST + 90}" width="30" height="3" fill="#fff" opacity=".18"/><rect x="${f1(x + 200)}" y="${G_ST + 90}" width="30" height="3" fill="#fff" opacity=".18"/>`)
        }
        /* covered linkways */
        for (let x = 300; x < c.w + c.m; x += 1500 + R() * 900) {
          const L = 360 + R() * 300, col = gcol(x), p = pAt(x, 1), on = isNight(p) ? 1 : 0
          out.push(`<path d="M${f1(x)} ${G_ST - 66}q${f1(L / 2)} -16 ${f1(L)} 0v8q${f1(-L / 2)} -14 ${f1(-L)} 0z" fill="${col}"/>`)
          for (let k = 0; k <= L; k += 90) out.push(`<rect x="${f1(x + k - 3)}" y="${G_ST - 60}" width="6" height="60" fill="${col}"/>`)
          if (on) out.push(`<rect x="${f1(x + 6)}" y="${G_ST - 56}" width="${f1(L - 12)}" height="40" fill="#E2FFF1" opacity=".07"/>`)
        }
        /* LED street lamps with a pool of light */
        for (let x = 140; x < c.w + c.m; x += 640 + R() * 200) {
          const col = gcol(x), p = pAt(x, 1), on = 1 - sstep(.86, .9, p)
          out.push(`<rect x="${f1(x - 3)}" y="${G_ST - 210}" width="6" height="210" fill="${col}"/><path d="M${f1(x)} ${G_ST - 208}q0 -14 26 -14h18v6h-18q-20 0 -20 10z" fill="${col}"/>`)
          if (on > .02) out.push(`<g opacity="${on.toFixed(2)}"><ellipse cx="${f1(x + 36)}" cy="${G_ST - 214}" rx="16" ry="5" fill="#FFF8E6" opacity=".9"/><ellipse cx="${f1(x + 36)}" cy="${G_ST - 205}" rx="60" ry="24" fill="#FFF2CF" opacity=".12" filter="url(#g14)"/><path d="M${f1(x + 26)} ${G_ST - 212}L${f1(x - 50)} ${G_ST + 30}H${f1(x + 130)}L${f1(x + 46)} ${G_ST - 212}Z" fill="url(#cone)" filter="url(#g6)"/><ellipse cx="${f1(x + 40)}" cy="${G_ST + 30}" rx="110" ry="16" fill="#FFF0C8" opacity=".12" filter="url(#g6)"/></g>`)
        }
        /* rain trees, the street's big umbrellas, undersides lit by the lamps */
        for (let x = -c.m + 120; x < c.w + c.m; x += 700 + R() * 900) {
          if (Math.abs(x - SEESAW_X) < 260) continue
          const col = mix(gcol(x), '#000000', .1), p = pAt(x, 1), s = .9 + R() * .5, y = G_ST
          const cr = []
          for (let k = 0; k < 26; k++) { const a = (R() - .5) * 2, rr = (22 + R() * 26) * s; cr.push(`<circle cx="${f1(x + a * 170 * s)}" cy="${f1(y - 196 * s + a * a * 46 * s + (R() - .5) * 40 * s)}" r="${f1(rr)}"/>`) }
          out.push(`<g filter="url(#pt)"><path d="M${f1(x - 9)} ${y}C${f1(x - 6)} ${f1(y - 70 * s)} ${f1(x - 40 * s)} ${f1(y - 120 * s)} ${f1(x - 90 * s)} ${f1(y - 150 * s)}h14C${f1(x - 20 * s)} ${f1(y - 130 * s)} ${f1(x)} ${f1(y - 120 * s)} ${f1(x + 4)} ${f1(y - 110 * s)}C${f1(x + 30 * s)} ${f1(y - 140 * s)} ${f1(x + 60 * s)} ${f1(y - 150 * s)} ${f1(x + 90 * s)} ${f1(y - 160 * s)}h12C${f1(x + 40 * s)} ${f1(y - 130 * s)} ${f1(x + 10)} ${f1(y - 80 * s)} ${f1(x + 9)} ${y}Z" fill="${col}"/>
            <g fill="${col}">${cr.join('')}</g>
            </g><ellipse cx="${f1(x + 10)}" cy="${f1(y - 168 * s)}" rx="${f1(140 * s)}" ry="${f1(16 * s)}" fill="${isNight(p) ? '#E9FFD8' : '#FFD2A0'}" opacity=".1" filter="url(#g14)"/>`)
        }
        /* the playground: a soft mat, a small climbing frame; the see-saw itself is live */
        const px = SEESAW_X, pc = gcol(px)
        out.push(`<ellipse cx="${px}" cy="${G_ST + 6}" rx="190" ry="14" fill="${mix(pc, '#8A4A5A', .35)}"/>
          <g fill="none" stroke="${mix(pc, '#000', .1)}" stroke-width="7" stroke-linecap="round"><path d="M${px + 90} ${G_ST}v-86h70v86M${px + 90} ${G_ST - 50}h70"/><path d="M${px + 160} ${G_ST - 86}l44 86"/></g>`)
        return DEFS + out.join('')
      },
      live: () => `<g class="seesaw" transform="translate(${SEESAW_X - 40} ${G_ST})">
          <path d="M-12 0L0 -26L12 0Z" fill="#081620"/>
          <g class="plank" transform="translate(0 -26) rotate(-9)"><rect x="-110" y="-5" width="220" height="10" rx="5" fill="#0A1A24"/><path d="M-96 -5v-14M96 -5v-14" stroke="#0A1A24" stroke-width="5" stroke-linecap="round"/></g>
        </g>`,
      tick(node, t, still, cam, p, v) {
        const pl = node.__p || (node.__p = node.querySelector('.plank'))
        /* the see-saw sits tipped; on the Balance Beam slide it levels with the beam (V2.beamAt) */
        let a = -9
        if (v?.el?.id === 's5') { const b = window.V2?.beamAngle?.(); if (b != null) a = b * .6 }
        pl.setAttribute('transform', `translate(0 -26) rotate(${f1(a)})`)
      },
    },
    { /* the hedge */
      depth: 1.3,
      draw: c => {
        const R = rng(12), bumps = []
        for (let x = -c.m; x < c.w + c.m; x += 40 + R() * 50) bumps.push(`<circle cx="${f1(x)}" cy="${f1(1078 + R() * 14)}" r="${f1(30 + R() * 26)}"/>`)
        const out = []
        for (let x = -c.m; x < c.w + c.m; x += 600) out.push(`<rect x="${f1(x)}" y="1070" width="601" height="300" fill="${tone(x, 1.3, 0)}"/>`)
        return out.join('') + `<g fill="${tone(c.w / 2, 1.3, 0)}" filter="url(#pt)">${bumps.join('')}</g>` + DEFS
      },
    },
  ]

  Pack.pan.scene({ width: W, seed: 7, lift: .02, entry: 0, printT: 14, sky: sky(), skyTop: p => { const h = hour(p); return `${h.top} ${h.top} ${h.mid}` }, planes })

  window.V2 = Object.assign(window.V2 || {}, {
    STOP, W, hour, KAI, D_KAI, kaiWin, KAI_WIN, REVEAL,
    stop: (id, o = {}) => Pack.pan.stop(id, { x: (+id.slice(1)) * STOP, ...o }),
  })
})()
