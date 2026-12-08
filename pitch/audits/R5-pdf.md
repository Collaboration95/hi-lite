# R5 PDF-Alone Audit — `pitch/v1/out/deck.pdf`

23 pages (`1440×810 pt`, 1.6 MB vector). Audited from rendered PNGs + PDF text/annotations against `pitch/BRIEF.md` (C1–C16) and `pitch/script.txt`. Format: `page · issue · fix` (most severe first).

## Must-fix (Severe)
- **p. 11 (Slide 10)** · **Low-contrast headline**: `"We start at a table of peer supporters."` is dark ink (`#14161e`) on forest green (`#208046`) = **3.64:1** (breaks white-headline style of pp. 2–10). · Switch headline fill to `#ffffff` (4.98:1) or lighten the field.
- **p. 11 (Slide 10)** · **Unqualified funding claim (C12)**: `Pay` card says `funding: NYC Young ChangeMakers, PAYM` with no `"to seek"` / `"proposed"` qualifier — reads as confirmed funding to a PDF-only judge. Also omits Year 2 option (`IHL wellness office`) despite blank lower half. · Change to `funding to seek: NYC Young ChangeMakers, PAYM` and add `yr 2 option (proposed): IHL wellness office`.
- **p. 14 (App 1)** · **Bottom-border collision / overflow**: Last row (`2,200+ IHL peer supporters trained in 2023` | `MOH speech, Feb 2024`) has ~2 pt (3 px) clearance from the card's bottom dark border (descenders nearly touch). · Tighten table row padding or card top padding by ~12–16 pt; also add `"HPB"` (`HPB trained 2,200+...`) per C9.
- **p. 7 (Slide 6)** · **Mid-line text clipping**: Second phone (`crisis bridge`) slices Step 2 (`2 Stay in touch if safe. Don't promise...`) horizontally through the letters at the bottom edge of the page. · Shift phone 2 slightly down/crop cleanly above Step 2's card border so Step 1 finishes cleanly with no sliced text.
- **p. 15 (App 2)** · **Unreadable screenshot text at fit-to-width**: Bullet copy inside the right-hand phone (`what stays on your phone`) renders at ~5–6 px cap height (~7–9 pt equiv. on a 13–14" laptop); footer `talk to a person now` is ~7–8 px. · Enlarge/crop the phone to show the bullet list larger, or move key bullets to native vector text beside a cropped top header.

## Should-fix (Medium)
- **p. 11 (Slide 10)** · **Missing C9 stat & table-game label**: BRIEF assigns C9 (`HPB trained 2,200+ IHL peer supporters in 2023`) to Slide 10, but it appears only on p. 14. Also `Start` card drawing lacks a `"Marker & Beam table game"` caption (PDF-alone judge won't know what the circle drawing depicts), and `Pilot → Pay` lacks the `→` arrow shown on `Start → Pilot`. · Add `"Marker & Beam table game → QR"` under the Start graphic, note `"HPB trained 2,200+ in 2023"` under `IHL peer supporters 18+`, and mirror the `→` arrow.
- **p. 6 (Slide 5)** · **Stray ghost-beam box, cramped pill, bottom specks**: (1) Faint translucent tilted rectangle border appears behind the dashed ghost beam; (2) `Dramatised demo` pill sits ~4 px from `we'll take your slides` shadow and shifts placement across slides (p. 2 bottom-right, p. 5 top-right, p. 6 bottom-center); (3) tilted phone clips two dark letter specks right at the bottom edge. · Remove border on the ghost-beam wrapper, move `Dramatised demo` to top-right (matching p. 5), and nudge the phone down ~10 pt to hide the stray specks.
- **p. 13 (Appendix grid)** · **Non-clickable index tiles**: None of the 10 tiles (`1–9, 0`) have internal PDF `/GoTo` links to pp. 14–23. · Convert tiles to `<a href="#app-1">` (etc.) anchors targeting each appendix page so Chromium emits `/GoTo` annotations.
- **p. 7 (Slide 6)** · **WhatsApp crisis lines small inside screenshot**: `SOS CareText 9151 1767` and `mindline +65 6669 1771` appear only inside phone 2 (~8–10 px at fit-to-width; `WhatsApp` ~8 px) while the right-hand cards show only call numbers. · Add WhatsApp numbers as a compact second line on the `SOS 1767` and `mindline 1771` cards (or keep full prominence and rely on p. 16).
- **p. 10 (Slide 9)** · **Missing "proposed" cue (C13)**: Outcome metrics omit `"proposed"` / `"in the pilot"` (unlike p. 19). · Add a subtle `"proposed pilot measures"` subline or pill tag.

## Polish (Low)
- **p. 15 (App 2)** · Headline `"Your draft never leaves the phone"` slightly overstates (fictional practice goes to the server proxy, as body text notes). · Reword to `"Your real draft never leaves the phone"`.
- **p. 12 (Slide 11)** · Bare `Part B` pill at bottom-left is cryptic PDF-alone without the spoken callback (`"our teammate kept Part B"`). · Change pill to `kept Part B` (or `Part B ✓`).
- **p. 5 (Slide 4)** · Headline lime pill `"still awake?"` nearly touches the middle phone bezel (~4 px gap); minor chrome inside screenshots (`only the time is saved.` ~7–8 px, bubble timestamps ~6 px) is small but non-essential. · Nudge phones down ~8–10 pt.
- **p. 13 (Appendix grid)** · Tile 4 says `how S$380–620 adds up` without `(est.)`; tiles 7 & 9 lack subtitles while the other 8 have them. · Add `est.` to tile 4 and brief subtitles to 7 & 9.
- **p. 14 (App 1)** · Row 4 wraps orphan `5, 22` onto a new line after `pp.`. · Use non-breaking spaces (`pp.&nbsp;5,&nbsp;22`).

## Verified Clean & Clickable Links
- **Typos & text sizes**: 0 typos across all 23 pages; British/SG spelling consistent (`behaviour`, `counsellor`, `Dramatised`). All native vector text ≥ 23.6 pt on 1440×810 pt pages (legible at fit-to-width).
- **Crisis numbers & qualifiers**: `995`, `SOS 1767`, `SOS CareText WhatsApp 9151 1767`, `mindline 1771`, `+65 6669 1771` exact; **0 occurrences of `6389 2222`**; no crisis numbers on p. 8 (Slide 7). `"Dramatised demo"` present on **pp. 2, 5, 6** (plus `dramatised` on p. 12). C1–C8, C10–C11, C14–C16 match `BRIEF.md`.
- **Appendix completeness**: All 10 appendix cards (pp. 14–23) render with content; none empty or broken.
- **PDF link annotations (4 `/URI` total, 0 `/GoTo`)**:
  - p. 12 QR box → `https://hi-lite.54-251-104-130.sslip.io/` (clickable, hitbox exact)
  - p. 12 URL text → `https://hi-lite.54-251-104-130.sslip.io/` (clickable, hitbox exact)
  - p. 23 Live app → `https://hi-lite.54-251-104-130.sslip.io/` (clickable, hitbox exact)
  - p. 23 Code → `https://github.com/Collaboration95/hi-lite` (clickable, hitbox exact)
