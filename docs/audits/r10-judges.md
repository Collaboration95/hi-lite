# R10 5-Judge Panel Evaluation — Hi-Lite v2

**Combined weighted score:** **8.63 / 10** (R8: 8.48 → **+0.15**; R6: 8.19 → **+0.44**; R1: 7.51 → **+1.12**)  
**Problem-statement fit (PS):** **9.20 / 10** (R8: 9.06 → **+0.14**; R6: 8.86 → **+0.34**; R1: 8.40 → **+0.80**; passes ≥ 7 gate cleanly)  
**Criterion means:** **N 8.10** (25%, ±0.00) · **F 9.00** (25%, +0.28) · **E 8.94** (20%, +0.12) · **S 8.40** (20%, +0.20) · **P 8.90** (10%, +0.20)  
**Informal winning signals:** W 9.2 · R 9.4 · C 9.2 · L 8.7 · B 9.7

**Evaluated surfaces:** Local preview `http://127.0.0.1:5181` (`?demo=1&stage=1` at 1920×1080 including `ctrl+.` storyboard typing through SentScreen, `?chip=opened` real-mode free-typing + Balance Beam levelling, `?practice=1` with live `POST /api/llm` 200 OK on custom NS Singlish + `safety drill` + bridge return debrief, `?bridge=1` keyboard focus & exact contacts, `PrivacySheet` copy counter & reset, `/card.html`, and phone 390×844 real-mode free-typing incl. secrecy promise, clear-risk rewrite, third-person safety edge, and `?demo=1&screen=rewrite`), `media/deck.pdf` (pages 1–12 + appendix 13–23), `pitch/script.txt`, `docs/brief/*`, `README.md`, `docs/EVAL.md`, `docs/audits/r8-judges.md`, `src/safety.ts`, `src/moves.ts`, `src/components/PrivacySheet.tsx`, `src/components/CrisisBridge.tsx`, `src/screens/{Situation,Rewrite,Practice}Screen.tsx`, `src/styles/{stage,flow}.css`, `public/{sw.js,card.html}`, `index.html`, and `npm test` (`493/493` passing across 8 suites).

**Headline diagnosis:** Rounds 8b–9 closed the highest-severity R8 gaps and lifted engineering, clinical, and accessibility polish to finals-ready quality. `README.md`'s broken hero image (`shots/16-desktop-coach-heavy.png`) and `Slides ↗` (`media/deck.pdf`) are fixed; Appendix Slide 15 now accurately states **"Your real draft never leaves the phone"** alongside a screenshot showing the new `PrivacySheet` copy counter (`copies saved on this phone: 1 (times only, no text)`); Practice `safety drill` now closes the loop with a calm facilitator debrief prompt; R8's new `"don't promise secrecy"` on-device coaching move catches `"I won't tell anyone"` mid-draft; and R9 delivered first-focus on `995`, label-in-name crisis links, zero axe violations across 22 views, 100/100/100 Lighthouse, sound cut-off on bridge, `?demo=1` phone badge clearance, and `493` passing tests with zero console errors. Only six small code items (< 75 minutes total) remain—chief among them closing one remaining third-person safety phrasing gap verified live (`"he said everyone is better off without him"` still slips past `src/safety.ts:56`) and centering the 1920×1080 heavy-coach stage framing. Outside code, **Needs (25%)** remains flat at `8.10` until real Singapore student quotes are added, `[team name]` is filled in `pitch/script.txt`, and the pitch video is recorded and linked.

---

## Panel Score Summary (R10 vs R8)

| Judge Persona | PS (/10) | N (25%) | F (25%) | E (20%) | S (20%) | P (10%) | R10 Weighted | R8 Weighted | Delta |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1. Dr. Rachel Tan — Youth MH Practitioner | 9.4 | 8.0 | 9.0 | 9.1 | 8.5 | 8.9 | **8.66** | 8.48 | +0.18 |
| 2. Bernard Lim — MOH / HPB Policy Lead | 9.2 | 8.2 | 9.0 | 8.6 | 8.7 | 8.9 | **8.65** | 8.47 | +0.18 |
| 3. Siti Nurhaliza Rahmat — Principal Product Designer | 9.1 | 8.0 | 8.9 | 9.2 | 8.2 | 9.0 | **8.61** | 8.49 | +0.12 |
| 4. Marcus Goh — Staff Software & AI Engineer | 9.0 | 7.8 | 9.3 | 8.9 | 8.6 | 8.7 | **8.65** | 8.48 | +0.17 |
| 5. Jia Wei — 17-Year-Old JC1 Student | 9.3 | 8.5 | 8.8 | 8.9 | 8.0 | 9.0 | **8.61** | 8.49 | +0.12 |
| **Panel Mean** | **9.20** | **8.10** | **9.00** | **8.94** | **8.40** | **8.90** | **8.63** | **8.48** | **+0.15** |
| **Delta vs R8** | **+0.14** | **±0.00** | **+0.28** | **+0.12** | **+0.20** | **+0.20** | **+0.15** | — | — |

---

## Individual Judge Evaluations

### 1. Dr. Rachel Tan — Youth Mental-Health Practitioner (Clinical Psychologist / School & CHAT Advisor)
**Weighted score: 8.66 / 10 (R8: 8.48 → +0.18) · PS: 9.4 / 10 (R8: 9.2 → +0.2)**

- **PS (9.4):** Hits all three official outcomes cleanly at the exact texting moment, and now embeds SOS's anti-secrecy principle both during everyday coaching (`"don't promise secrecy"`) and in the Practice `safety drill` debrief.
- **N (8.0):** Secondary Singapore anchors (BtL FY2025 94.1%, Pang 2017 35.1%, MOH/NYMHS 70%, Hart 2022, Dazzi 2014) are cited cleanly and honestly, but Needs cannot move higher without real quotes from local youths.
- **F (9.0):** Strong clinical hardening since R8—`"he said he doesn't want to be alive anymore"` gates immediately to `CrisisBridge`, `"don't worry bro, I won't tell anyone"` highlights `"I won't tell anyone"` with `"don't promise secrecy"`, audio cuts cleanly on bridge entry, and keyboard focus lands on `995` first; one verified live gap remains (`"he said everyone is better off without him"` bypassed `src/safety.ts:56` and got `"ask one thing"`).
- **E (9.1):** Coaching against secrecy promises on-device without rewriting a single word is clinically thoughtful and separates Hi-Lite even further from generic chatbots.
- **S (8.5):** Adding the facilitator debrief prompt (`"debrief: which trusted adult would you bring in, and why not promise to keep it secret?"`) after returning from the `safety drill` bridge directly backs Slide 10 Outcome ③ for workshops.
- **P (8.9):** Appendix Slide 15 now matches `PrivacySheet` verbatim, and `pitch/script.txt` protects Slide 6 (safety) from cuts with disciplined clinical caveats.
- **Single change that would raise my score most:** Broaden `src/safety.ts:56` (`better off without me`) to cover `him|her|them|you` and add unqualified `wants to / going to end it` (excluding `end it with`) so third-person passive risk never gets normal coaching.

---

### 2. Bernard Lim — MOH / HPB Policy Lead (National Mental Health & Well-Being Strategy)
**Weighted score: 8.65 / 10 (R8: 8.47 → +0.18) · PS: 9.2 / 10 (R8: 9.1 → +0.1)**

- **PS (9.2):** Translates the Beyond the Label awareness-to-action gap into a concrete daily habit across support, inclusion, and help-seeking, now tied end-to-end from the printable card to auditable local metrics.
- **N (8.2):** Solid alignment with the National Mental Health & Well-Being Strategy, NYMHS 2024 (70%), HPB's 2,200+ IHL peer supporters, and BtL FY2025; still missing primary local student validation.
- **F (9.0):** Exact national lines (`995`, `SOS 1767`, `CareText 9151 1767`, `mindline 1771`, `+65 6669 1771`), first-focus on `995`, label-in-name accessibility, zero axe violations across 22 views, offline-cached bridge + `/card.html`, and an adults-first 18+ IHL pilot plan are ministry-ready.
- **E (8.6):** Complements mindline 1771, BtL half steps, MOE Peer Support Leaders, and HPB IHL training cleanly, with the anti-secrecy move reinforcing national SOS guidance.
- **S (8.7):** `PrivacySheet` now shows the live local count (`copies saved on this phone: 1 (times only, no text)`) and resets cleanly to `0` on clear, making Day-7 pilot self-report and PDPA transparency auditable by DPOs and participants.
- **P (8.9):** Appendix Slide 15 is fixed (`"Your real draft never leaves the phone"`) with an updated privacy screenshot; only the unrecorded pitch video link in `README.md` (`media/`) and `[team name]` in `pitch/script.txt` remain before submission.
- **Single change that would raise my score most:** Clarify `"save copy times on this device"` on `RewriteScreen` with `"for pilot"` context and add `"their text stays out"` to Screen 1 so PDPA and privacy intent are unmistakable on first tap.

---

### 3. Siti Nurhaliza Rahmat — Principal Product Designer (Consumer Mobile UX & Presentation Craft)
**Weighted score: 8.61 / 10 (R8: 8.49 → +0.12) · PS: 9.1 / 10 (R8: 9.0 → +0.1)**

- **PS (9.1):** The lime highlighter squeak, Balance Beam, and still-grey capped Nib make all three mental-health behaviours legible in seconds across desktop stage and mobile viewports.
- **N (8.0):** Both story beats (`1:14 am` text and FYP psychiatrist disclosure) feel authentic and immediate; adding genuine local student quotes on Slide 3 remains the main lift.
- **F (8.9):** Noticeable UX jump—`?demo=1` phone badge clearance on `RewriteScreen` is fixed (`y=26` badge vs `y=36` heading at 390×844), short/zoomed/landscape layouts scroll cleanly, and screen-reader announcements + zero axe violations hold across views; still docked for no `< back` button on `RewriteScreen`.
- **E (9.2):** R9's motion and audio discipline (no Nib size flash, sound cuts immediately on bridge, stable chat footer, no programmatic focus ring on filmed coach text) makes the signature interaction feel studio-crafted.
- **S (8.2):** `PrivacySheet`'s count + reset flow is clear and calm, though the `RewriteScreen` consent checkbox copy still reads slightly technical mid-flow without `"for pilot"`.
- **P (9.0):** Deck pages 1–12 and the disclosure/bridge/sent stage screens look broadcast-ready, but the 1920×1080 heavy-coach screen still sits visibly left-of-center (`~12%–68%` of frame width, leaving ~32% blank cream on the right).
- **Single change that would raise my score most:** Horizontally center the 1920×1080 heavy-coach stage layout in `src/styles/stage.css` and add a `< back` button on `RewriteScreen`.

---

### 4. Marcus Goh — Staff Software & AI Systems Engineer (Technical Judge)
**Weighted score: 8.65 / 10 (R8: 8.48 → +0.17) · PS: 9.0 / 10 (R8: 8.8 → +0.2)**

- **PS (9.0):** Clean architectural boundary between deterministic on-device coaching for private real drafts and a bounded, rate-limited JSON proxy (`{span, zone, moveId}`) for fictional practice.
- **N (7.8):** Rigorous secondary citations and clear problem framing, still awaiting primary user-test notes or peer quotes.
- **F (9.3):** Standout engineering reliability—`493/493` unit/safety/practice tests pass in ~250 ms, live `POST /api/llm` returned `200` on off-script NS Singlish (`"bro fast fast sleep lah"` → `"don't fix yet"`), Lighthouse hits `100/100/100`, `0` axe violations across 22 views, `Start over` invalidates stale history, `sw.js` registers on prod loopback and precaches `/card.html` + bundles while bypassing `/api/*`, and zero console errors occurred across the full walkthrough.
- **E (8.9):** Bounded schema validation plus rules guardrails + accessible live-region phrase announcements give a rock-solid technical answer to "why isn't this just ChatGPT?".
- **S (8.6):** Observable local-only copy timestamps (`hilite.copies`), per-IP/global `/api/llm` rate limiting, and zero-cost everyday on-device execution make the S$380–620/yr estimate genuinely defensible.
- **P (8.7):** Big jump from R8 (`8.2`) now that `README.md` fixes the broken hero image (`shots/16-desktop-coach-heavy.png`) and `Slides ↗` (`media/deck.pdf`); slight remaining ding because `Video ↗` links to `media/` (no video file present yet) and `index.html:10` still has a duplicate `<link rel="icon">`.
- **Single change that would raise my score most:** Close the `"better off without (him|her|them|you)"` gap in `src/safety.ts:56`, remove the duplicate `<link rel="icon">` in `index.html:10`, and point `README.md:9` `Video ↗` to the real pitch video once recorded.

---

### 5. Jia Wei — 17-Year-Old JC1 Student (End-User Persona)
**Weighted score: 8.61 / 10 (R8: 8.49 → +0.12) · PS: 9.3 / 10 (R8: 9.2 → +0.1)**

- **PS (9.3):** Fast, zero-login, zero-cringe help at 1 am that keeps my Singlish intact—catching `"I won't tell anyone"` and nudging me not to promise secrecy feels genuinely real for JC/Poly group chats.
- **N (8.5):** Both scenarios (`honestly I'm so done lol` and the FYP psychiatrist disclosure) still hit dead-on for Singapore students.
- **F (8.8):** Worked reliably on phone (`390×844`) for every Singlish and disclosure draft I typed, and the demo tag no longer overlaps `"edit your reply"`; I just wish there was a `< back` button on the edit screen so I can re-check the highlighted phrase without hitting browser Back.
- **E (8.9):** Feels purpose-built for Singapore students rather than a Western mental-health app or an AI ghostwriter.
- **S (8.0):** Seeing the exact saved copy count and one-tap reset in `PrivacySheet` makes me trust the app more, though `"save copy times on this device"` on the edit screen still feels random without `"for pilot"`, and long-term I'd mostly open it on tougher nights once I internalise the moves.
- **P (9.0):** Nib is super memorable, the motion/audio polish feels tight, and `pitch/script.txt` reads naturally without sounding stiff.
- **Single change that would raise my score most:** Put `"their text stays out"` right on Screen 1 and add `"for pilot"` to the consent checkbox on `RewriteScreen` so I trust both screens instantly at 1 am.

---

## Verification of README, Deck & Script Claims vs App (R8 Re-check)

### R8 Flags Verified Fixed
1. **Deck Appendix Slide 15 (`media/deck.pdf` p. 15) — FIXED:** Headline is now **"Your real draft never leaves the phone"**, explicitly separating everyday on-device rules from fictional practice server proxy, and the phone visual now shows `copies saved on this phone: 1 (times only, no text)`.
2. **`README.md` line 11 hero screenshot — FIXED:** Now points to `shots/16-desktop-coach-heavy.png`, which exists on disk.
3. **`README.md` line 9 `Slides ↗` link — FIXED:** Replaced `SLIDES_URL` placeholder with `media/deck.pdf` (verified present, 23 pages).
4. **Deck Slide 10 / Appendix Slide 19 observability & safety drill — FIXED:** `PrivacySheet` now displays `copies saved on this phone: {n} (times only, no text)` and resets cleanly to `0`, and `PracticeScreen`'s `safety drill` now displays the facilitator debrief prompt (`"debrief: which trusted adult would you bring in, and why not promise to keep it secret?"`).

### Remaining Unbacked / Drifted Claims (Minor)
1. **`README.md` line 9 — `Video ↗` links to `media/` with no video yet:** Replaced `VIDEO_URL` with `[Video ↗](media/)`, but `media/` currently contains only `deck.pdf` (no pitch video file yet). Update to the final video file or public video link once recorded before 12:00 PM.
2. **`pitch/script.txt` line 5 — Unfilled placeholder:** Still contains `Hi, we're [team name], and this is Hi-Lite.` before recording.
3. **`SPEC.md` line 16 vs `SituationScreen.tsx` line 38 — Minor Screen 1 copy drift:** `SPEC.md` specifies `"their text stays out"` on Screen 1, whereas `SituationScreen` shows `"pick one. get a cue on your reply."` and defers `"your reply only. leave their message out."` to Screen 2 (`DraftScreen`).
4. **Deck Slide 7 / Appendix Slide 16 vs `src/safety.ts:56` — Narrow third-person safety gap:** Slide 16 states `"Safety runs first"`, and most clear-risk phrasings gate reliably, but `"he said everyone is better off without him"` currently passes into normal coaching (`ask one thing`) because `src/safety.ts:56` only matches `better off without me`.

*(Note: `public/card.html` prints 8 cut-out move cards and accurately labels them `"Cut out · 8 move cards"`, while the app now includes a 9th move `no-secret-promise` in `src/moves.ts`—internally consistent because Page 2 of `card.html` covers safety/trusted-adult escalation.)*

---

## Ranked Fix List (6 Fixes, Total 75 Minutes of Coding)

*Constraints honoured: zero changes to safety hotline numbers (`995`, `SOS 1767`, `CareText 9151 1767`, `mindline 1771`, `+65 6669 1771`); zero fabricated statistics.*

| Rank | Fix | Target Files | Est. Time | Primary Rubric Lift |
|---:|---|---|---:|---|
| 1 | **Close remaining third-person & unqualified clear-risk safety regex gaps:** Broaden `src/safety.ts:56` from `/\bbetter off without me\b/` to `/\bbetter off without (?:me\|him\|her\|them\|you)\b/` and add `/\b(?:wants? to\|going to\|gonna) end it(?:\s+all)?\b(?!\s+with\b)/` to `clear` with regression tests (leave all hotline numbers and bridge copy untouched). | `src/safety.ts`, `tests/` | 15 min | **F (+0.2)**, Practitioner trust |
| 2 | **Center 1920×1080 heavy-coach stage framing:** Balance `.screen.coach.coach-heavy-mode` horizontally inside `.stage-wide` (currently spans ~12%–68% of the 1920px frame with ~32% empty right margin) while keeping Nib's hand anchored on the move card corner. | `src/styles/stage.css` | 20 min | **P (+0.2), W (+0.2)** |
| 3 | **Add a subtle `< back` button on `RewriteScreen`:** Allow helpers to step back from `RewriteScreen` to `CoachScreen` to re-read their highlighted draft and cue without browser Back or losing text via `start over` (matching `DraftScreen` and `PracticeScreen`). | `src/screens/RewriteScreen.tsx`, `src/App.tsx`, `src/styles/flow.css`, `src/styles/stage.css` | 15 min | **F (+0.1)**, Mobile UX |
| 4 | **Clarify `RewriteScreen` consent checkbox copy for students:** Tighten `"save copy times on this device"` / `"only the time is saved, never your text."` to `"save copy count for pilot"` / `"times only on this phone, never text"`. | `src/screens/RewriteScreen.tsx` | 10 min | **S (+0.1)**, Youth & DPO clarity |
| 5 | **Add `"their text stays out"` reassurance on Screen 1:** Surface `"their text stays out."` in the Screen 1 subline (`SituationScreen.tsx:38`), matching `SPEC.md:16` and `public/card.html:780`. | `src/screens/SituationScreen.tsx` | 10 min | **F (+0.1), PS (+0.1)** |
| 6 | **Remove duplicate favicon in `index.html` & update `README.md` video link once recorded:** Delete the redundant inline data-URI `<link rel="icon">` on `index.html:10` (keeping `/favicon.svg`), and point `README.md:9` `[Video ↗]` to the actual pitch video file/URL once media is recorded. | `index.html`, `README.md` | 5 min | **P (+0.1)**, Technical polish |

**Total estimated coding time (Fixes 1–6):** **75 minutes (1 hour 15 minutes)** — cleanly under the 90-minute cap.

> **Non-code note for the pitch team (outside the 90-minute code budget):** **Needs (25%)** remains unchanged at `8.10/10` because there is still no primary youth signal. Adding 5–6 genuine, unfabricated quotes from real Singapore JC/Poly/Uni/ITE students trying the live app before 12:00 PM—plus filling `[team name]` in `pitch/script.txt` and recording/linking the ≤5-min pitch video—is the single largest remaining lift toward an ~8.9–9.1 finals score.
