# Hi-Lite v2 Wireframe UI/UX Audit

Audited `index.html` + `preview.png` against `WIREFRAME_BRIEF.md` and canonical `SPEC.md` (498 lines, self-contained, zero console errors in headless Chrome).

## Fixed
1. **Screen 1 safety priority:** Moved and elevated **"⚠ I'm worried they may be unsafe"** to first, bold-bordered primary chip (routes directly to crisis bridge, no typing); retained `"their text stays out"` and 4 chips below.
2. **Crisis bridge wording (Screen 6):** Updated step 3 to `"If they might not be safe, bring in a trusted adult — even if they say no."`, added secrecy script (`"I care too much to keep this secret — let's tell someone together."`) under step 2, kept `"You're not their counsellor. Bring in an adult with them."`, `"Danger now? Call 995 first."`, and still grey capped Nib.
3. **Final chat screen (Screen 7):** Added AA-contrast `dramatised` pill on the friend's reply bubble; confirmed zero time-pressure copy anywhere.
4. **Dead space & wow scale (Screens 2–5):** Centered vertical stages to eliminate ~200–270 px voids; scaled up highlight swipe, static-visible `squeak!` mark, 154 px card-holding Nib, and 316 px Balance Beam; added `no rewrite` cue above sole `"write my reply"` CTA on heavy-text coach.
5. **Accessibility, copy & numbers:** ≤6 words UI copy on flow screens; AA+ contrast (`#18191b`/`#52524c`, ≥6.2:1); 3 px `:focus-visible` rings; `prefers-reduced-motion` static end states; `"talk to a person now"` on every screen (persistent button on 1–5, 7 + helpline label on 6); numbers `995` · `SOS 1767` · `CareText 9151 1767` · `mindline 1771` (`WA 6669 1771`), retired IMH number absent.

## Verification
- Served via `python3 -m http.server`, captured all 8 static states in headless Chrome (2× DPR), tiled 4×2 into `preview.png`.
- Automated CDP check: 0 console/page errors, 0 screen overflows (`776/776` px across all 8 views), full click-through flow verified.
