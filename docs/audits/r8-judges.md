# R8 5-Judge Panel Evaluation — Hi-Lite v2

**Combined weighted score:** **8.48 / 10** (R6: 8.19 → **+0.29**; R1: 7.51 → **+0.97**)  
**Problem-statement fit (PS):** **9.06 / 10** (R6: 8.86 → **+0.20**; R1: 8.40 → **+0.66**; passes ≥ 7 gate cleanly)  
**Criterion means:** **N 8.10** (25%, ±0.00) · **F 8.72** (25%, +0.72) · **E 8.82** (20%, +0.16) · **S 8.20** (20%, +0.34) · **P 8.70** (10%, +0.06)  
**Informal winning signals:** W 9.0 · R 9.4 · C 9.1 · L 8.6 · B 9.6

**Evaluated surfaces:** Local preview `http://127.0.0.1:5181` (`?demo=1&stage=1` at 1920×1080 including `ctrl+.` storyboard typing through SentScreen, `?chip=opened` real-mode free-typing, `?practice=1` with live `POST /api/llm` 200 OK on custom NS Singlish + `safety drill`, `?bridge=1`, phone 390×844 real-mode Singlish & third-person clear-risk rewrite + `?demo=1&screen=rewrite`, and `/card.html`), `media/deck.pdf` (pages 1–12 + appendix 13–23), `pitch/script.txt`, `docs/brief/*`, `README.md`, `docs/EVAL.md`, `docs/audits/r6-judges.md`, and core `src/` + `server/` + `public/` files.

**Headline diagnosis:** R6 and R7 closed five of R6's top nine findings—eliminating the major Feasibility drag (+0.72). Clear-risk and third-person safety phrasing (`can't keep himself safe tonight`, `don't want to live`, `wish I wouldn't wake up`) now gates reliably with state-bound approval (stale nod clears cleanly on crisis rewrite); `POST /api/llm` enforces per-IP and global rate limits (`429` fallback) while returning `200` on off-script Singlish (`fast fast sleep` → `don't fix yet`); `/card.html` is linked in-app (`SituationScreen`, `PracticeScreen`) and offline-precached; `?chip=opened` deep-links directly; and off-script Singlish (`don't emo lah`, `wah shag bro, u okay? call me anytime`) works smoothly with 424 passing tests and zero console errors. What keeps Hi-Lite v2 from ~8.8–9.0 is now small polish (<2 hours of code): fixing a broken README hero screenshot and placeholder links, closing a few narrow safety phrasing edges, surfacing the local copy count in `PrivacySheet`, centering 1080p heavy-coach stage framing, adding a `< back` button on `RewriteScreen`, adding a 1-line facilitator debrief cue on `safety drill`, and—outside code—gathering real primary youth quotes for Needs (25%).

---

## Panel Score Summary (R8 vs R6)

| Judge Persona | PS (/10) | N (25%) | F (25%) | E (20%) | S (20%) | P (10%) | R8 Weighted | R6 Weighted | Delta |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1. Dr. Rachel Tan — Youth MH Practitioner | 9.2 | 8.0 | 8.7 | 8.9 | 8.2 | 8.8 | **8.48** | 8.17 | +0.31 |
| 2. Bernard Lim — MOH / HPB Policy Lead | 9.1 | 8.2 | 8.7 | 8.5 | 8.4 | 8.6 | **8.47** | 8.18 | +0.29 |
| 3. Siti Nurhaliza Rahmat — Principal Product Designer | 9.0 | 8.0 | 8.6 | 9.1 | 8.1 | 9.0 | **8.49** | 8.31 | +0.18 |
| 4. Marcus Goh — Staff Software & AI Engineer | 8.8 | 7.8 | 9.0 | 8.8 | 8.5 | 8.2 | **8.48** | 8.18 | +0.30 |
| 5. Jia Wei — 17-Year-Old JC1 Student | 9.2 | 8.5 | 8.6 | 8.8 | 7.8 | 8.9 | **8.49** | 8.13 | +0.36 |
| **Panel Mean** | **9.06** | **8.10** | **8.72** | **8.82** | **8.20** | **8.70** | **8.48** | **8.19** | **+0.29** |
| **Delta vs R6** | **+0.20** | **±0.00** | **+0.72** | **+0.16** | **+0.34** | **+0.06** | **+0.29** | — | — |

---

## Individual Judge Evaluations

### 1. Dr. Rachel Tan — Youth Mental-Health Practitioner (Clinical Psychologist / School & CHAT Advisor)
**Weighted score: 8.48 / 10 (R6: 8.17 → +0.31) · PS: 9.2 / 10 (R6: 9.0 → +0.2)**

- **PS (9.2):** Directly targets all three desired outcomes at the exact everyday texting moment, with direct safety enquiry (`are you thinking about suicide?`) and anti-secrecy handoff now behaving calmly end-to-end.
- **N (8.0):** Verified Singapore anchors (BtL FY2025 94.1%, Pang 2017 35.1%, MOH/NYMHS 70%, Hart 2022, Dazzi 2014) remain crisp and honest, but Needs is still capped without real primary quotes from local students.
- **F (8.7):** Major safety leap since R6—third-person clear-risk (`he said he can't keep himself safe tonight`) opens the bridge immediately, stale nods clear on return, bridge re-gates after Back, and direct helper safety questions get the calm `DIRECT_ASK_LINE` instead of a trap; minor residual regex edges remain (`don't want to be alive`, `wish i was/were dead`, `better off without him/her/them`, `can't take it anymore`).
- **E (8.9):** Refusing to generate replies while catching sarcasm, exclusion, and benevolent pity makes the clinical distinction from chatbots even sharper.
- **S (8.2):** Linking the printable `Marker & Beam` table game inside Practice and Situation strengthens facilitated workshop adoption, though the Practice `safety drill` still lacks a 1-line facilitator debrief cue connecting to Slide 10 Outcome ③.
- **P (8.8):** `pitch/script.txt` is disciplined, respects the 5-minute ceiling, explicitly forbids cutting Slide 6 (safety), and keeps every clinical caveat intact.
- **Single change that would raise my score most:** Close the remaining clear/ambiguous phrasing edges in `src/safety.ts` (`want to be alive`, `wish i was/were dead`, `better off without him/her/them`, `can't take it anymore`) and add a 1-line facilitator debrief prompt to the Practice `safety drill`.

---

### 2. Bernard Lim — MOH / HPB Policy Lead (National Mental Health & Well-Being Strategy)
**Weighted score: 8.47 / 10 (R6: 8.18 → +0.29) · PS: 9.1 / 10 (R6: 9.0 → +0.1)**

- **PS (9.1):** Operationalises the BtL awareness-to-action gap into a repeatable daily peer habit, now seamlessly bridged from the table-game onboarding card into the pocket tool.
- **N (8.2):** Clean alignment with MOH's National Mental Health & Well-Being Strategy, NYMHS 2024 (70%), HPB's 2,200+ IHL peer supporters, and BtL FY2025; still waiting on a small local primary youth signal.
- **F (8.7):** Linking `/card.html` inside the app (and precaching it in `sw.js`), rate-limiting `POST /api/llm`, preserving exact national lines (`995`, `SOS 1767`, `CareText 9151 1767`, `mindline 1771`), and keeping an adults-first 18+ IHL pilot path make this policy-ready.
- **E (8.5):** Clearly complements—without duplicating—mindline 1771, BtL half steps, MOE Peer Support Leaders, and HPB IHL programmes.
- **S (8.4):** Per-IP and global rate limits make the S$380–620/yr budget defensible under public QR traffic, though `PrivacySheet` still omits the saved local copy count so DPOs and Day-7 pilot participants can verify what is stored on-device.
- **P (8.6):** Deck pages 1–12 plus the 10-slide Q&A appendix handle every ministry objection honestly, though Appendix Slide 15's headline (`"Your draft never leaves the phone"`) should say `"Your real draft"` so it never appears to contradict cloud practice.
- **Single change that would raise my score most:** Display the exact count of saved local copy timestamps (`getCopies().length`) inside `PrivacySheet` above the clear button and tighten Appendix Slide 15's headline to `"Your real draft never leaves the phone"`.

---

### 3. Siti Nurhaliza Rahmat — Principal Product Designer (Consumer Mobile UX & Presentation Craft)
**Weighted score: 8.49 / 10 (R6: 8.31 → +0.18) · PS: 9.0 / 10 (R6: 8.8 → +0.2)**

- **PS (9.0):** The highlighter squeak and Balance Beam remain two of the clearest behavioural metaphors in the track, and `?chip=opened` now lands directly on the disclosure draft as expected.
- **N (8.0):** The 1:14 am text and FYP slides moment hook immediately; adding real student quotes on Slide 3 remains the main way to lift Needs.
- **F (8.6):** Zero console errors, crisp 390×844 phone ergonomics, scrollable long drafts, and gorgeous 1920×1080 disclosure coach/rewrite screens; still docked for no `< back` button on `RewriteScreen` and the `?demo=1` corner badge grazing `"edit your reply"` at 390px phone width.
- **E (9.1):** Dual-span highlighting (`poor thing lah` + `we'll handle your slides`) paired with the live Balance Beam and deliberate absence of a rewrite button is standout interaction design.
- **S (8.1):** Wiring `table game` and `printable table game` into `SituationScreen` and `PracticeScreen` closes the physical-to-digital loop, though the `"save copy times on this device"` checkbox on `RewriteScreen` still feels slightly unexplained mid-flow.
- **P (9.0):** Deck pages 1–12 and the 1080p stage disclosure/bridge/sent screens look broadcast-ready, but the 1920×1080 heavy-coach screen still sits noticeably left-of-center (`~12%–68%` of frame width).
- **Single change that would raise my score most:** Horizontally center the 1920×1080 heavy-coach stage layout, add a `< back` button on `RewriteScreen`, and give the `?demo=1` corner badge clearance from `"edit your reply"` on 390px phone.

---

### 4. Marcus Goh — Staff Software & AI Systems Engineer (Technical Judge)
**Weighted score: 8.48 / 10 (R6: 8.18 → +0.30) · PS: 8.8 / 10 (R6: 8.5 → +0.3)**

- **PS (8.8):** Clean architectural separation—deterministic on-device rules keep private real drafts off the wire while a bounded, rate-limited LLM proxy handles fictional practice.
- **N (7.8):** Rigorous secondary citations and clear problem framing, still missing primary user-test logs or peer quotes.
- **F (9.0):** Strong engineering jump—`createRateLimiter` (20 req/min per IP, 300 global, `429` + `Retry-After`) protects `/api/llm`, live `POST /api/llm` returned `200` in ~1.7 s and caught off-script Singlish (`fast fast sleep` → `don't fix yet`), `applyRulesGuardrail` prevents model regressions, `public/sw.js` precaches `/card.html` and Vite bundles while bypassing `/api/*`, `?chip=opened` works cleanly, and 424 tests pass with zero console errors.
- **E (8.8):** Seeing the bounded `{span, zone, moveId}` LLM classifier catch colloquial Singlish outside the regex library while refusing to generate reply text is a compelling, concrete answer to "isn't this just ChatGPT?".
- **S (8.5):** Rate limiting plus on-device everyday execution makes the S$18/yr model estimate credibly bounded even when judges and students scan the Slide 12 QR code.
- **P (8.2):** Docked slightly from R6 because `README.md` now ships a **broken hero image** (`shots/15-desktop-coach-heavy.png` does not exist; the file is `shots/16-desktop-coach-heavy.png`) alongside the unresolved `SLIDES_URL` / `VIDEO_URL` placeholders, and `index.html` retains a duplicate `<link rel="icon">`.
- **Single change that would raise my score most:** Fix the broken README hero image (`shots/16-desktop-coach-heavy.png`) and replace `SLIDES_URL` / `VIDEO_URL` placeholders before judges open the GitHub link from Appendix Slide 23.

---

### 5. Jia Wei — 17-Year-Old JC1 Student (End-User Persona)
**Weighted score: 8.49 / 10 (R6: 8.13 → +0.36) · PS: 9.2 / 10 (R6: 9.0 → +0.2)**

- **PS (9.2):** Actually works for real 1 am JC/Poly texts now—fast, zero login, zero preachiness, and keeps your reply sounding like you.
- **N (8.5):** Both scenarios (`honestly I'm so done lol` and the FYP psychiatrist disclosure) feel dead-on for Singapore student group chats.
- **F (8.6):** Biggest personal lift since R6—my own off-script Singlish (`"aiya don't emo lah, tmr will be better"` → highlights `don't emo lah`; `"wah shag bro, u okay? call me anytime"` → gets Nib's nod; `"aiyo poor thing lah, we'll handle your slides so you just rest"` → highlights both phrases and tips to `pity`) all worked on the first try, and sarcastic/excluding drafts are no longer praised.
- **E (8.8):** Feels genuinely built for Singapore students rather than a generic Western wellbeing app or an AI ghostwriter.
- **S (7.8):** Seeing `table game` right on the home screen makes CCA/peer-support club onboarding obvious; still slightly puzzled by `"save copy times on this device"` at 1 am without a two-word explanation (`for pilot`), and once I learn the 8 moves I'd open it mainly on harder nights.
- **P (8.9):** Nib is adorable, the pitch script is natural and zero-cringe, and the `sent in demo` chat payoff lands cleanly.
- **Single change that would raise my score most:** Clarify the `"save copy times on this device"` checkbox on `RewriteScreen` in plain student language (`"for pilot · times only, never text"`) and add `"their text stays out"` on Screen 1 so I trust it immediately before tapping a chip.

---

## Claims in README, Deck, or Script Not Fully Backed by the App

1. **`README.md` line 11 — Broken hero screenshot path:** References `shots/15-desktop-coach-heavy.png`, which does not exist in the repository (the heavy desktop coach screenshot was renumbered to `shots/16-desktop-coach-heavy.png` when `15-sent-no-nod.png` was added). Judges viewing GitHub from Appendix Slide 23 will see a broken hero image.
2. **`README.md` line 9 — Dead placeholder links:** `[Slides ↗](SLIDES_URL) · [Video ↗](VIDEO_URL)` remain literal placeholders that 404 on GitHub.
3. **Deck Appendix Slide 15 (`media/deck.pdf` p. 15) — Over-broad headline vs cloud practice:** The headline states **"Your draft never leaves the phone"**, whereas fictional practice drafts *do* go to `POST /api/llm` → OpenAI (correctly noted in the smaller body copy below and accurately explained in `src/components/PrivacySheet.tsx`). Changing the headline to `"Your real draft never leaves the phone"` removes the contradiction.
4. **Deck Slide 10 / Appendix Slide 19 (`media/deck.pdf` pp. 10, 19) — Partial in-app visibility for local metrics & safety drill:** Opt-in `"Reply copied"` timestamps are logged to `localStorage` (`hilite.copies`), but `PrivacySheet` never displays the saved count (`getCopies().length`), so users/DPOs cannot verify what is stored. Likewise, `PracticeScreen`'s `safety drill` locks appropriately to `CrisisBridge` but lacks a facilitator debrief cue. *(Note: the 7-day self-report, blind vignette ratings, and WHO-5 are explicitly labelled `(proposed)` on Slides 11 and 19, so those are honest pilot proposals rather than unbacked app claims.)*
5. **`pitch/script.txt` line 5 — Unfilled placeholder:** Still contains `Hi, we're [team name], and this is Hi-Lite.` before recording.
6. **`SPEC.md` line 16 vs `SituationScreen.tsx` line 37 — Minor Screen 1 copy drift:** `SPEC.md` specifies `"their text stays out"` on Screen 1, whereas the app currently shows `"pick one. get a cue on your reply."` on Screen 1 and defers `"your reply only. leave their message out."` to Screen 2 (`DraftScreen`).

---

## Ranked Fix List (7 Fixes, Total < 2 Hours of Coding)

*Constraints honoured: zero changes to safety hotline numbers (`995`, `SOS 1767`, `CareText 9151 1767`, `mindline 1771`, `+65 6669 1771`); zero fabricated statistics.*

| Rank | Fix | Target Files | Est. Time | Primary Rubric Lift |
|---:|---|---|---:|---|
| 1 | **Fix `README.md` broken hero screenshot & placeholder links:** Change `shots/15-desktop-coach-heavy.png` → `shots/16-desktop-coach-heavy.png` (`README.md:11`) and replace `SLIDES_URL` / `VIDEO_URL` (`README.md:9`) with live public links (or remove dead placeholders until published). | `README.md` | 10 min | **P (+0.3), Technical credibility** |
| 2 | **Close remaining narrow safety-gate phrasing edges:** Add `don't/doesn't want to be alive`, `wish (i\|he\|she\|they) (was\|were) dead`, `rather be dead`, `better off without (him\|her\|them\|you)`, and `going to / want to end it` to `clear`, plus `can't/cannot take (it\|this) anymore` to `ambiguous`, with unit tests. Leave crisis numbers and bridge copy untouched. | `src/safety.ts`, `tests/` | 15 min | **F (+0.2), Practitioner trust** |
| 3 | **Surface local copy-time count in `PrivacySheet` & clarify `RewriteScreen` consent copy:** Display `"{n} copy times saved on this phone (times only, no text)"` above the clear button (resetting to `0` on clear) using `getCopies().length`, and tighten the `RewriteScreen` checkbox copy to `"save copy count for pilot"` / `"times only on this device, never text"`. | `src/components/PrivacySheet.tsx`, `src/screens/RewriteScreen.tsx` | 20 min | **S (+0.2), Policy/Youth trust** |
| 4 | **Add a 1-line facilitator debrief cue on Practice `safety drill`:** Keep the still, capped-Nib `"this one needs a person."` lock and add one calm debrief line (`"facilitated drill · discuss which trusted adult to bring in and why not to promise secrecy"`) tying directly to Deck Slide 10 Outcome ③. | `src/screens/PracticeScreen.tsx`, `src/styles/practice.css` | 10 min | **S (+0.1), Practitioner trust** |
| 5 | **Center 1920×1080 heavy-coach stage framing & clear `?demo=1` tag on 390px phone:** Horizontally center the heavy-coach + Nib block in `.stage-wide` (matching the balanced disclosure stage layout), and add top/right clearance on ≤430px phone so the `?demo=1` tag no longer grazes `"edit your reply"`. | `src/styles/stage.css`, `src/styles/flow.css` | 20 min | **P (+0.2), W (+0.1)** |
| 6 | **Add a subtle `< back` button on `RewriteScreen`:** Let helpers return from `RewriteScreen` to `CoachScreen` to re-read their highlighted draft and move cue without relying on browser Back (matching `DraftScreen` and `PracticeScreen`). | `src/screens/RewriteScreen.tsx`, `src/App.tsx` | 15 min | **F (+0.1), Mobile UX** |
| 7 | **Add `"their text stays out"` cue on Screen 1 & remove duplicate favicon in `index.html`:** Add the brief `"their text stays out."` reassurance to `SituationScreen` (aligning with `SPEC.md` Screen 1 and `public/card.html`) and delete the redundant inline data-URI `<link rel="icon">` on `index.html:11`. | `src/screens/SituationScreen.tsx`, `index.html` | 10 min | **F (+0.1), P (+0.1)** |

**Total estimated coding time (Fixes 1–7):** **100 minutes (1 hour 40 minutes)** — cleanly under the 2-hour cap.

> **Non-code note for the pitch team (outside the 2-hour code budget):** **Needs (25%)** remained unchanged at `8.10/10` because there is still no primary youth signal. Even 5–6 genuine, unfabricated quotes from real Singapore JC/Poly/Uni/ITE peers trying the app before 12:00 PM (plus filling `[team name]` in `pitch/script.txt` and adding `"real"` to Appendix Slide 15's headline) is the single biggest remaining lift toward an ~8.8–9.0 finals score.
