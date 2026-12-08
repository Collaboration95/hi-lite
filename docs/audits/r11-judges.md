# R11 5-Judge Panel Evaluation — Hi-Lite v2 (App + Submission Media)

**Combined weighted score:** **8.73 / 10** (R10: 8.63 → **+0.10**; R8: 8.48 → **+0.25**; R6: 8.19 → **+0.54**; R1: 7.51 → **+1.22**)  
**Problem-statement fit (PS):** **9.30 / 10** (R10: 9.20 → **+0.10**; R8: 9.06 → **+0.24**; R6: 8.86 → **+0.44**; R1: 8.40 → **+0.90**; passes ≥ 7 gate cleanly)  
**Submission package score (app + videos + deck + README):** **8.8 / 10** *(first-time package audit; lifts to ~9.1–9.2 with Fixes 1–5 below)*  
**Criterion means:** **N 8.10** (25%, ±0.00) · **F 9.22** (25%, +0.22) · **E 9.02** (20%, +0.08) · **S 8.44** (20%, +0.04) · **P 9.04** (10%, +0.14)  
**Informal winning signals:** W 9.3 · R 9.4 · C 9.3 · L 8.9 · B 9.8

**Evaluated surfaces:**
- **Local preview app (`http://127.0.0.1:5181`):** `?demo=1&stage=1` at 1920×1080 (`ctrl+.` storyboard typing through `SentScreen` + dramatised reply), `?chip=opened` real-mode free-typing + Balance Beam levelling + opt-in copy + new `< back` button, `?practice=1` live `POST /api/llm` (`200 OK` on off-script NS Singlish `"bro bo bian lah, everyone also kena book-in, just tahan a bit"` → `"say what you hear"`) + `safety drill` bridge return facilitator debrief, `?bridge=1` first-focus on `tel:995` and exact contacts, `PrivacySheet` copy counter (`0 → 1 → 0`), and phone `390×844` real-mode free-typing (including R10 safety edges `"he said everyone is better off without him"` and `"he's going to end it tonight"`, Singlish + comparative minimiser `"dun stress lah, others have it worse"`, and secrecy-refusal `"I can't keep this secret, let's tell the school counsellor together"`). Zero console errors; `npm test` `562/562` passing across 11 suites.
- **Submission media:** `media/raw/demo.mp4` (45.0 s, 1920×1080 30 fps, 2.79 MB, synced SFX), `media/raw/walkthrough.mp4` (82.0 s, 1920×1080 30 fps, 4.27 MB, verified `-91.0 dB` true digital silence on Crisis Bridge `6.0–18.0 s`), `media/raw/presentation.mp4` (4:49 / 288.73 s, 1920×1080 30 fps, 12.72 MB, ElevenLabs `River` VO + `-16.03 LUFS` loudnorm + spliced 30 s demo `04–34 s` + 75-cue `mov_text` English subtitle track), `media/raw/presentation.srt`, `media/raw/pres/render-report.json`, `media/deck.pdf` (23 pages: 12 spoken + 11 Q&A appendix, 1.78 MB), `README.md`, `pitch/script.txt`, `media/SHOTLIST.md`, `scripts/media/CREDITS.md`, `index.html`, `src/coach.ts`, `docs/brief/*`, `docs/EVAL.md`, `docs/audits/r10-judges.md`.

**Headline diagnosis:** R10a–R10b closed every safety and UX code gap flagged in R10 (`562/562` tests, `"he said everyone is better off without him"` and `"he's going to end it tonight"` now route straight to `CrisisBridge`, `"I can't keep this secret, let's tell the school counsellor together"` is no longer mis-flagged, `< back` works on `RewriteScreen`, `"their text stays out"` sits on Screen 1, duplicate favicon removed), and the newly rendered submission media is remarkably cohesive—`presentation.mp4` lands cleanly at `4:49` (`12.72 MB`) with crisp 1080p slides, broadcast loudnorm, and a spliced live product demo with synced mascot audio, while `walkthrough.mp4` plays the full Crisis Bridge in verified digital silence (`-91.0 dB`). Five small ≤60-minute package fixes remain before 12:00 PM submission: chief among them extending the `presentation.mp4` demo splice by 6 seconds (`04–40 s`, total `~4:55`) so judges actually see Mei's `"ok can, I keep Part B"` reply that Slide 11 cites, promoting the final videos from `media/raw/` to `media/` and linking `README.md` `[Video ↗]`, and reconciling Appendix Slide 18 (`"after"`) with Slide 7 (`"any time"`). Outside code/media, **Needs (25%)** remains capped at `8.10` without real Singapore student quotes (never fabricate).

---

## Panel Score Summary (R11 vs R10)

| Judge Persona | PS (/10) | N (25%) | F (25%) | E (20%) | S (20%) | P (10%) | R11 Weighted | R10 Weighted | Delta |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1. Dr. Rachel Tan — Youth MH Practitioner | 9.5 | 8.0 | 9.3 | 9.2 | 8.5 | 9.1 | **8.78** | 8.66 | +0.12 |
| 2. Bernard Lim — MOH / HPB Policy Lead | 9.3 | 8.2 | 9.2 | 8.7 | 8.8 | 9.0 | **8.75** | 8.65 | +0.10 |
| 3. Siti Nurhaliza Rahmat — Principal Product Designer | 9.2 | 8.0 | 9.1 | 9.3 | 8.2 | 9.2 | **8.70** | 8.61 | +0.09 |
| 4. Marcus Goh — Staff Software & AI Engineer | 9.1 | 7.8 | 9.5 | 9.0 | 8.7 | 9.0 | **8.77** | 8.65 | +0.12 |
| 5. Jia Wei — 17-Year-Old JC1 Student | 9.4 | 8.5 | 9.0 | 8.9 | 8.0 | 8.9 | **8.65** | 8.61 | +0.04 |
| **Panel Mean** | **9.30** | **8.10** | **9.22** | **9.02** | **8.44** | **9.04** | **8.73** | **8.63** | **+0.10** |
| **Delta vs R10** | **+0.10** | **±0.00** | **+0.22** | **+0.08** | **+0.04** | **+0.14** | **+0.10** | — | — |

---

## Individual Judge Evaluations

### 1. Dr. Rachel Tan — Youth Mental-Health Practitioner (Clinical Psychologist / School & CHAT Advisor)
**Weighted score: 8.78 / 10 (R10: 8.66 → +0.12) · PS: 9.5 / 10 (R10: 9.4 → +0.1)**

- **PS (9.5):** All three official outcomes land cleanly across app, deck, and video, with clinical alignment between the anti-secrecy move, crisis bridge, and `safety drill` facilitator debrief.
- **N (8.0):** Secondary Singapore citations (BtL FY2025 94.1%, Pang 2017 35.1%, MOH/NYMHS 70%, Hart 2022, Dazzi 2014) are stated with model precision on slides and VO, but Needs stays capped without primary local youth quotes.
- **F (9.3):** R10's verified third-person and unqualified clear-risk gaps (`"he said everyone is better off without him"`, `"he's going to end it tonight"`) now gate immediately to `CrisisBridge` (`tel:995` focused first), secrecy refusal (`"I can't keep this secret, let's tell the school counsellor together"`) is handled cleanly, and `walkthrough.mp4` plays the Crisis Bridge in verified true digital silence (`-91.0 dB`).
- **E (9.2):** Watching the silent grey-capped Nib and the live Balance Beam makes the non-chatbot boundary unmistakable; minor clinical-framing ding because Appendix Slide 18 still labels `mindline 1771, SOS` as `"after"` instead of Slide 7's `"any time"`.
- **S (8.5):** The four-week IHL 18+ pilot, practitioner copy review in week 1, Day-7 behavioural check-in, and `safety drill` debrief are clearly communicated in `presentation.mp4`.
- **P (9.1):** `presentation.mp4` protects Slide 6 safety with calm pacing and exact national numbers (`995`, `SOS 1767`, `CareText 9151 1767`, `mindline 1771`, `+65 6669 1771`), and the walkthrough discloses server routing clearly on practice mode.
- **Single change that would raise my score most:** Update Appendix Slide 18 (`media/deck.pdf` p. 18) from `professional help · after` to `professional help · any time` so it never contradicts Slide 7's clinical message.

---

### 2. Bernard Lim — MOH / HPB Policy Lead (National Mental Health & Well-Being Strategy)
**Weighted score: 8.75 / 10 (R10: 8.65 → +0.10) · PS: 9.3 / 10 (R10: 9.2 → +0.1)**

- **PS (9.3):** Moves cleanly from Beyond the Label's awareness-to-action gap into measurable daily peer behaviours across all three outcomes, now backed by a complete ≤5-minute pitch package.
- **N (8.2):** Strong grounding in the National Mental Health & Well-Being Strategy, NYMHS 2024 (70%), HPB's 2,200+ IHL peer supporters, and BtL FY2025; still awaiting primary student quotes.
- **F (9.2):** `"their text stays out"` is now surfaced right on Screen 1, national crisis numbers match verbatim across app, deck, and video, `PrivacySheet` tracks and clears local timestamps transparently (`1 → 0`), and `walkthrough.mp4` explicitly flags `"Live practice sends fictional drafts to our server · use made-up details"`.
- **E (8.7):** Fits cleanly alongside mindline 1771, BtL half steps, MOE Peer Support Leaders, and HPB IHL peer supporters; only Appendix Slide 18's `"after"` wording slightly undersells national crisis lines' any-time availability.
- **S (8.8):** `presentation.mp4` articulates the 4-week adults-first (18+ IHL) pilot, Day-7 self-report vs static tip card, and S$380–620/yr estimate cleanly under 5 minutes without overclaiming partner commitments (`proposed`).
- **P (9.0):** Clear, disciplined first-cut pitch (`4:49`, `12.7 MB`) with every caveat spoken honestly (`dramatised demo`, `untested; the pilot checks it`); docked slightly because `README.md`'s `[Video ↗]` still points to `media/` rather than the finished video.
- **Single change that would raise my score most:** Promote the finished videos from `media/raw/` to `media/` and link `README.md` `[Video ↗]` directly to the pitch video before submission.

---

### 3. Siti Nurhaliza Rahmat — Principal Product Designer (Consumer Mobile UX & Presentation Craft)
**Weighted score: 8.70 / 10 (R10: 8.61 → +0.09) · PS: 9.2 / 10 (R10: 9.1 → +0.1)**

- **PS (9.2):** Seeing the highlighter squeak, Balance Beam tilt-and-level, and capped grey Nib in motion at 1080p makes all three behavioural moments legible in under 30 seconds.
- **N (8.0):** Authentic Singapore student scenarios on Slide 1 and in the demos; real student quotes remain the missing Needs lift.
- **F (9.1):** `< back` on `RewriteScreen` works cleanly on both 1920×1080 and 390×844 phone without crowding the footer, and `"their text stays out"` sits comfortably beneath the Screen 1 chips.
- **E (9.3):** Studio-grade visual consistency across `deck.pdf`, `demo.mp4`, `walkthrough.mp4`, and `presentation.mp4`—zero zoom/crop artifacts, clean safe-area callout pills, and crisp mascot SFX sync.
- **S (8.2):** Privacy transparency and printable card onboarding feel cohesive, though the `RewriteScreen` consent checkbox still reads slightly technical (`"save copy times on this device"`).
- **P (9.2):** Deck pages 1–12 and the 45 s / 82 s videos look finals-ready; docked for two small video polish seams: (1) `presentation.mp4`'s `04–34 s` demo splice cuts out ~4 seconds before Mei's `"ok can, I keep Part B"` reply that Slide 11 then references, and (2) `demo.mp4` keeps the callout on `Scripted student typing` after Mei's beam settles (`32.8–36.0 s`, whereas `walkthrough.mp4` flips it to `Equal teammate`).
- **Single change that would raise my score most:** Extend the `presentation.mp4` demo splice to `04–40 s` (`~4:55` total) so Mei's `"ok can, I keep Part B"` lands visually before Slide 11's callback, and flip `demo.mp4`'s `32.8–36.0 s` callout to `On-device rules · Equal teammate`.

---

### 4. Marcus Goh — Staff Software & AI Systems Engineer (Technical Judge)
**Weighted score: 8.77 / 10 (R10: 8.65 → +0.12) · PS: 9.1 / 10 (R10: 9.0 → +0.1)**

- **PS (9.1):** Rock-solid architectural separation between deterministic on-device rules and the bounded, rate-limited `{span, zone, moveId}` practice proxy, accurately mirrored in deck Appendix p. 15 and video callouts.
- **N (7.8):** Verified citations and clean problem framing; still awaiting primary youth test signal.
- **F (9.5):** Exceptional engineering discipline—`562/562` tests pass in ~1 s, live `POST /api/llm` returned `200 OK` on custom NS Singlish, R10 safety & comparative-minimiser edge cases verified live on mobile, duplicate `<link rel="icon">` cleaned up, zero console errors, and the Playwright + FFmpeg media pipeline delivers exact 1920×1080 30 fps H.264/AAC with `-16.03 LUFS` loudnorm and frame-synced procedural Web Audio.
- **E (9.0):** All three Singlish examples claimed on Appendix Slide 22 (`"dun stress lah"`, `"tahan a bit"`, `"bo bian"`) are verified real rules in `src/coach.ts`, and bounded practice output gives a concrete technical answer to "why isn't this just ChatGPT?".
- **S (8.7):** On-device everyday coaching keeps marginal per-student cost near zero, making the S$380–620/yr estimate genuinely defensible alongside auditable local copy timestamps.
- **P (9.0):** Big jump now that all three videos and `presentation.srt` are rendered and verified; docked because final videos remain in `media/raw/` (while `README.md:9` points to `media/`), `README.md:18` still mentions `"copy to WhatsApp"`, and soft `mov_text` subtitles may not display in Drive/Tally web players unless burned in or sidecar-uploaded.
- **Single change that would raise my score most:** Promote final videos into `media/`, update `README.md` `[Video ↗]` + `"copy reply"` wording, and verify subtitle visibility (or burn subtle captions) on the actual submission hosting link.

---

### 5. Jia Wei — 17-Year-Old JC1 Student (End-User Persona)
**Weighted score: 8.65 / 10 (R10: 8.61 → +0.04) · PS: 9.4 / 10 (R10: 9.3 → +0.1)**

- **PS (9.4):** Putting `"their text stays out"` right on Screen 1 and catching `"dun stress lah, others have it worse"` while respecting my own Singlish feels genuinely built for Singapore students at 1 am.
- **N (8.5):** Both scenarios (`1:14 am` text and FYP psychiatrist disclosure) remain spot-on.
- **F (9.0):** Adding `< back` on the edit screen fixed my biggest phone annoyance (`390×844`), and everything worked fast and smoothly without login or clutter.
- **E (8.9):** Still feels completely different from a generic chatbot or Western mindfulness app.
- **S (8.0):** Transparent copy count and reset help trust, though long-term I'd still open it mainly on harder nights once I remember the moves.
- **P (8.9):** The visuals, Nib's animations, and the 45 s demo are super memorable; slight dip (`9.0 → 8.9`) hearing/reviewing `presentation.mp4` because a middle-aged American AI narrator (`River`) reading Singlish lines (`"eh sounds damn heavy lah"`) feels slightly uncanny for a Singapore youth pitch, and the spliced demo cuts off right before Mei actually says `"ok can, I keep Part B"`.
- **Single change that would raise my score most:** Extend the spliced demo in `presentation.mp4` by 6 seconds so Mei's `"Part B"` reply actually appears (and if a teammate has 15 minutes before noon, a real Singaporean voiceover would make the pitch feel 10× more personal).

---

## Submission Package Score Breakdown (**8.8 / 10**)

| Surface | Score | Judge Assessment |
|---|---:|---|
| **App (`http://127.0.0.1:5181`)** | **9.3 / 10** | `562/562` tests pass, 0 console errors, live `/api/llm` `200 OK`, all R10 safety/UX gaps closed (`better off without him`, `going to end it`, secrecy refusal, `< back` on `RewriteScreen`, `"their text stays out"` on Screen 1, single favicon), `PrivacySheet` count/reset verified, offline bridge + `/card.html`. |
| **Slide Deck (`media/deck.pdf`)** | **9.1 / 10** | 23 pages (12 spoken + 11 Q&A appendix, 1.78 MB). Broadcast-ready visual hierarchy, honest caveats (`proposed`, `estimate`, `Dramatised demo`), updated screenshots, verified citations and Singlish examples. Minor drift: Appendix p. 18 labels mindline/SOS `"after"` vs Slide 7's `"any time"`; no primary youth quotes. |
| **Videos (`demo.mp4`, `walkthrough.mp4`, `presentation.mp4` + `.srt`)** | **8.5 / 10** | Clean 1080p 30 fps H.264/AAC, `-16.03 LUFS` loudnorm, `presentation.mp4` at `4:49` (`12.72 MB`) safely under 5:00 / 50 MB caps, synced SFX, verified `-91.0 dB` true silence on walkthrough Crisis Bridge, crisp safe-area callouts. Gaps: `04–34 s` splice cuts 4 s before Mei's `"Part B"` reply cited on Slide 11; `demo.mp4` callout stays on `"Scripted student typing"` at `32.8–36.0 s`; synthetic American VO on Singlish; soft `mov_text` subs only. |
| **README & Delivery Wiring** | **8.2 / 10** | Clear architecture diagram, safety guarantees, and local setup; docked because finished videos still live in `media/raw/` while `README.md:9` `[Video ↗]` links to `media/`, and `README.md:18` still says `"copy to WhatsApp"`. |
| **Combined Submission Package** | **8.8 / 10** | Finals-contending package already; Fixes 1–5 (≤60 min) push it cleanly into **9.1–9.2 / 10**. |

---

## Verification of Claims Across README, Deck, Videos & Script

### R10 Flags Verified Fixed
1. **Third-person & unqualified clear-risk safety regexes (`src/safety.ts`) — FIXED:** Verified live on `390×844` that `"he said everyone is better off without him"` and `"he's going to end it tonight"` immediately open `CrisisBridge`, while `"end it here"` / `"end it with"` false-positive guards hold (`562/562` tests).
2. **Secrecy refusal & comparative minimisers (`src/coach.ts`) — FIXED:** Verified live that `"I can't keep this secret, let's tell the school counsellor together"` is not mis-flagged as a secrecy promise, and `"dun stress lah, others have it worse"` is caught cleanly.
3. **Screen 1 `"their text stays out"` (`SituationScreen.tsx`) — FIXED:** Verified visible on both 1920×1080 and 390×844.
4. **`< back` button on `RewriteScreen` — FIXED:** Verified live on both desktop and phone returning cleanly to `CoachScreen`.
5. **Duplicate `<link rel="icon">` (`index.html`) — FIXED:** Single `/favicon.svg` link confirmed.
6. **Appendix Slide 22 Singlish claim (`media/deck.pdf` p. 22) — VERIFIED TRUE:** All three listed phrases (`"dun stress lah"`, `"tahan a bit"`, `"bo bian"`) match live regexes in `src/coach.ts:6,36,37`.
7. **Presentation video VO `[team name]` — CLEANLY HANDLED:** `presentation.mp4` speaks `"Hi, this is Hi-Lite."` (no literal placeholder spoken).

### Remaining Unbacked / Drifted Claims
1. **`media/raw/presentation.mp4` (`04:39` / Slide 11) vs spliced demo (`01:59–02:29`) — Continuity drift:** Slide 11 VO (`media/raw/presentation.srt:330–332`) states *"In our demo, Kai asks for a call, and the groupmate chooses to keep Part B"*, and Slide 11 shows the `Part B` pill, but the spliced `04–34 s` demo excerpt cuts right after the beam levels (`still keen on Part B or want to split?`)—3.7 seconds before Mei's `"ok can, I keep Part B"` reply appears at `37.71 s` of `demo.mp4`.
2. **`README.md:9` `[Video ↗](media/)` vs `media/SHOTLIST.md:79` — Broken delivery pointer:** `README.md` links `[Video ↗]` to `media/`, which contains only `deck.pdf` and `SHOTLIST.md`; the finished MP4s (`presentation.mp4`, `demo.mp4`, `walkthrough.mp4`) are still inside `media/raw/` rather than promoted to `media/`.
3. **`media/deck.pdf` p. 18 (Appendix Slide 18) vs p. 8 (Slide 7) — Internal framing inconsistency:** Spoken Slide 7 frames `mindline / SOS / counsellors` under **`any time` ("whenever you're worried")**, while Appendix Slide 18 ("Where Hi-Lite sits") labels `mindline 1771, SOS` as **`professional help · after`**.
4. **`README.md:18` — Outdated UI copy:** Says `"then copy to WhatsApp and send it yourself"`, whereas the app button is `"copy reply"` (clipboard only) and `media/SHOTLIST.md:17` explicitly states *"Do not show 'Copy to WhatsApp'"*.
5. **`pitch/script.txt:5` — Unfilled placeholder:** Still contains `Hi, we're [team name], and this is Hi-Lite.` (safe in the rendered video, which omitted it, but must be filled for live finals / presenter script).
6. **`scripts/media/CREDITS.md:21` — Stale audio level note:** States `-26 dB` ambient bed relative gain, whereas `media/SHOTLIST.md:88` lowered it to `-32 dB` in the final render.
7. **Unverified primary youth need (unchanged from R10):** No primary student quotes or survey data exist yet; every cited figure in the deck and video is accurately attributed to secondary sources (BtL FY2025, Pang 2017, MOH/NYMHS 2024, Hart 2022, Sharma 2023, Dazzi 2014) with zero fabricated statistics.

---

## Ranked Fix List (5 Fixes, Total 60 Minutes)

*Constraints honoured: zero changes to safety hotline numbers (`995`, `SOS 1767`, `CareText 9151 1767`, `mindline 1771`, `+65 6669 1771`); zero fabricated statistics.*

| Rank | Fix | Target Files / Pipeline | Est. Time | Primary Lift |
|---:|---|---|---:|---|
| 1 | **Extend `presentation.mp4` demo splice from `04–34 s` to `04–40 s` (`~4:55` total) & promote final videos to `media/` + update `README.md` link:** Re-splice with 6 extra seconds so Mei's `"ok can, I keep Part B"` reply lands before Slide 11's callback (staying under 5:00), copy final takes to `media/hi-lite-{presentation,demo,walkthrough}.mp4` + `.srt`, and point `README.md:9` `[Video ↗]` directly to the final pitch video (or public URL). | `scripts/media/pres/`, `media/`, `README.md` | 15 min | **P (+0.2), Package (+0.2)** |
| 2 | **Sync `demo.mp4`'s `32.8–36.0 s` callout to `On-device rules · Equal teammate` & verify subtitle playback on submission host:** Split `demo` segment `03-mei`'s callout in `scripts/media/shots.json` to match `walkthrough.mp4` (Sol fix 4) before re-splicing; if uploading `presentation.mp4` to a host that ignores soft `mov_text` tracks (e.g., direct link / Drive without sidecar `.srt`), enable `--burn-subs` or upload `presentation.srt` as a caption track. | `scripts/media/shots.json`, `scripts/media/compose.mjs` | 15 min | **P (+0.1), Package (+0.1)** |
| 3 | **Align Appendix Slide 18 (`after` → `any time`) and re-export `media/deck.pdf`:** Change `mindline 1771, SOS` on Appendix Slide 18 from `professional help · after` to `professional help · any time` so it matches Spoken Slide 7 and clinical guidance. | `pitch/` slide source → `media/deck.pdf` | 10 min | **E (+0.1), Clinical consistency** |
| 4 | **Clean up minor copy drifts in `README.md`, `pitch/script.txt`, and `scripts/media/CREDITS.md`:** Change `README.md:18` `"copy to WhatsApp"` → `"copy reply and paste into your chat"`; fill `[team name]` in `pitch/script.txt:5`; update `scripts/media/CREDITS.md:21` `-26 dB` → `-32 dB`. | `README.md`, `pitch/script.txt`, `scripts/media/CREDITS.md` | 10 min | **Package (+0.1), Hygiene** |
| 5 | **Final live-deploy & QR parity verification (`hi-lite.54-251-104-130.sslip.io`):** Confirm the public URL on Slide 11, Appendix Slide 23, `/card.html`, and `README.md:9` serves the latest R10b build (`< back`, Screen 1 `"their text stays out"`, R10 safety regexes, single favicon, `/api/llm` 200 OK) and scan-verify the Slide 11 QR code on a phone. | Deploy / live smoke check | 10 min | **F (+0.1), Submission safety** |

**Total estimated time (Fixes 1–5):** **60 minutes** — right within the ≤60-minute cap.

> **Optional human-team lifts (outside automated code/media scope):** (1) Adding 4–5 genuine, unfabricated quotes from Singapore JC/Poly/Uni/ITE students trying the live link before 12:00 PM remains the only lever to push **Needs (25%)** above `8.10` toward ~8.9–9.1 overall; (2) if a teammate records a calm 4:15 human Singaporean voiceover to swap in for ElevenLabs `River`, Jia Wei's and Siti's Presentation scores jump noticeably for finals.
