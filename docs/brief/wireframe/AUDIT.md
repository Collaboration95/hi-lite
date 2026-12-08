# Hi-Lite Wireframe Audit (`index.html`)

Audited against `WIREFRAME_BRIEF.md` and `hack/finalists/hi-lite/SPEC.md` at `390×780` in headless Chrome (all 7 screens + mid-sweep frame).

## 1. Copy (before → after)

All UI text stays ≤6 words per screen, lowercase, warm, plain, with no Singlish parody or dev chrome:

- Screen 1: `Sunday` → `sunday`
- Screen 1 CTA: `Open Hi-Lite` → `open hi-lite`
- Screen 3 context: pill badge `exam spiral` → plain muted text `exam spiral`
- Screen 3 & 4 sample draft: `don't stress bro, sleep early can already` → `don't stress bro, sleep early` (matches spec line 6, drops Singlish parody)
- Screen 3 CTA: `Check draft` → `check draft`
- Screen 4 dev control: `↻ replay squeak` → removed (tapping the card-holding mascot replays silently via `aria-label="Replay highlight animation"`)
- Screen 4 CTA: `Write my reply` → `write my reply`
- Screen 5 CTA: `Copy → open WhatsApp` → `copy to whatsapp`
- Screen 6 step 2: `stay` → `stay · don't promise secrecy` (matches spec safety protocol)
- Screen 6 CareText button: `CareText` / `9151 1767` → `CareText` / `WhatsApp 9151 1767`
- Screen 6 status lines: `Call SOS · 1767 (24/7)` → `call SOS at 1767 (24/7)` (and lowercase across all 4 crisis actions)
- Screen 7 sent timestamp: `1:16 am ✓✓` → `1:16 am`
- Screen 7 reset button: `↻ Start over` → `start over`
- All non-crisis screens (1, 2, 3, 4, 5, 7): added quiet `talk to a person now` button

## 2. Character & Wow Moment

- Added distinct poses across screens: `peek` (1), `ready` with enter-hop (2), `hop` with raised brows/lifted feet (3), `sweep` with nib-anchored path (4a), `card` holding the move card cleanly overhead with unclipped nib (4b), `nod` (5 & 7), `capped` calm grey still (6).
- Fixed Screen 4 highlight sweep math (`transform-origin` anchored to chisel nib tip using measured `--hl-x`, `--hl-y`, `--hl-w`) so the nib glides directly along `"don't stress bro"`, `"squeak!"` floats clear above-left without overlapping the mascot, and the full sweep + card lands in ~1.3s.
- Fixed Screen 4 card-holder overlap (`margin-top: -4px` with raised arms gripping the bottom edge of `.move-card`) so the mascot's chisel nib is no longer clipped behind the card.
- Fixed Screen 1 peeking mascot overflow (`scrollH` 742px → 714px, 0px overflow) and cleaned up its waving arm on the dark background.

## 3. Slop Removal

- Removed `.ctx-pill` rounded badge on Screen 3.
- Removed `.squeak-tag` bordered neon pill badge on Screen 4 (replaced with plain tilted italic text).
- Removed decorative neon pill bars (`.move-card::before` on Screen 4 and `.good-bar` on Screen 5).
- Removed dev/symbol clutter (`↻ replay squeak`, `↻` on start over, `→` on copy CTA, `✓✓` on timestamp). Kept `⚠` only on `⚠ scared for them` for instant safety recognition.
- Verified zero gradients, zero shadow stacks, and file trimmed from 494 to 398 lines.

## 4. Accessibility & Verification

- Programmatically verified WCAG AA text contrast on all 7 screens at `390×780`: minimum ratio across all visible text is **6.33:1** (screen 6 muted caption); dark lock screen muted text bumped `#aeb1b8` → `#c0c3ca` (min **8.79:1**); yellow-green `#d8ff3d` is only paired with `#18191b` ink (**~15.6:1**).
- Expanded `.dot` pager button hit targets (`padding: 8px 4px` around the 8px visual pill) while preserving visual size.
- Verified real `<button>` elements, visible `:focus-visible` outlines, `aria-label`s, `aria-live="polite"` on crisis status, and `prefers-reduced-motion: reduce` coverage (including the new `.mascot-hop` animation).
- Zero console or runtime errors in headless Chrome.

## 5. Safety Bridge

- Verified all 4 crisis numbers: **SOS 1767**, **CareText WhatsApp 9151 1767**, **mindline 1771**, **995** (no retired IMH number).
- Screen 6 stays calm grey and completely still, sits at step 6 of 7 (not the last screen), is reachable from every non-crisis screen via `talk to a person now` (plus `⚠ scared for them` on Screen 2), and `← back` now returns to whichever screen opened it.
