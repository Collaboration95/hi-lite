# R6 5-Judge Panel Evaluation — Hi-Lite v2

**Combined weighted score:** **8.19 / 10** (R1: 7.51 → **+0.68**)  
**Problem-statement fit (PS):** **8.86 / 10** (R1: 8.40 → **+0.46**; passes ≥ 7 gate cleanly)  
**Criterion means:** **N 8.10** (25%) · **F 8.00** (25%) · **E 8.66** (20%) · **S 7.86** (20%) · **P 8.64** (10%)  
**Informal winning signals:** W 8.8 · R 9.2 · C 9.0 · L 8.2 · B 9.4  

**Evaluated surfaces:** Local preview `http://127.0.0.1:5181` (`?demo=1` with `ctrl+.`, `?chip=opened`, `?practice=1` with live `POST /api/llm` 200 OK, `?bridge=1`, `?stage=1` at 1920×1080, phone at 390×844, `/card.html`), `media/deck.pdf` (pages 1–12 + appendix 13–23), `docs/brief/*`, `README.md`, and core `src/` + `server/` + `public/sw.js` files.

**Headline diagnosis:** R2–R5 erased almost every R1 Feasibility blocker—live cloud practice returns `200` with rules guardrails, safety runs before paste-block, offline crisis bridge precaches cleanly, 1080p stage mode makes the wow beats broadcast-clear, and the 12-slide deck (+ 10-slide Q&A appendix) is disciplined and honest. What now separates Hi-Lite v2 from a 9/10 finals winner is closing a handful of narrow real-mode safety/Singlish blind spots, protecting the public `/api/llm` proxy with rate limiting, linking the orphaned `/card.html` facilitator card inside the app, fixing `?chip=opened` deep-linking, and (outside code) adding real primary youth quotes to Needs.

---

## Panel Score Summary

| Judge Persona | PS (/10) | N (25%) | F (25%) | E (20%) | S (20%) | P (10%) | Weighted (/10) |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1. Dr. Rachel Tan — Youth MH Practitioner | 9.0 | 8.0 | 7.8 | 8.8 | 8.0 | 8.6 | **8.17** |
| 2. Bernard Lim — MOH / HPB Policy Lead | 9.0 | 8.2 | 8.0 | 8.4 | 8.0 | 8.5 | **8.18** |
| 3. Siti Nurhaliza Rahmat — Principal Product Designer | 8.8 | 8.0 | 8.2 | 9.0 | 7.8 | 9.0 | **8.31** |
| 4. Marcus Goh — Staff Software & AI Engineer | 8.5 | 7.8 | 8.4 | 8.5 | 8.0 | 8.3 | **8.18** |
| 5. Jia Wei — 17-Year-Old JC1 Student | 9.0 | 8.5 | 7.6 | 8.6 | 7.5 | 8.8 | **8.13** |
| **Panel Mean** | **8.86** | **8.10** | **8.00** | **8.66** | **7.86** | **8.64** | **8.19** |

---

## Individual Judge Evaluations

### 1. Dr. Rachel Tan — Youth Mental-Health Practitioner (Clinical Psychologist / School & CHAT Advisor)
**Weighted score: 8.17 / 10 · PS: 9.0 / 10**

- **PS (9.0):** Hits all three desired outcomes in an everyday 1:14 am & groupwork context, naming uncertainty, benevolent stigma/pity, and the secrecy norm as the exact barriers.
- **N (8.0):** Grounded in verified Singapore evidence (BtL FY2025 94.1%, Pang 2017 35.1%, MOH/NYMHS 70%, Hart 2022), but still lacks primary feedback or quotes from real local youths.
- **F (7.8):** The 995-first crisis bridge, Dazzi-backed direct ask, SOS anti-secrecy script, self-help line, safety-before-paste order, and calm ambiguous check-in are clinically responsible, but `src/safety.ts` still misses common clear-risk phrasing like `"don't want to live"`, `"tired of living"`, `"better off dead"`, and `"hurt themself"`.
- **E (8.8):** Crisp "before → during → after" differentiation from Teen MHFA, Kognito, HAILEY, and ChatGPT—deliberately refusing to auto-write the message protects authenticity and helper agency.
- **S (8.0):** Measuring 7-day choice-offered replies, blind vignette ratings vs a static tip card, facilitated safety-drill completion, and WHO-5 is methodologically honest, though the in-app `safety drill` needs a brief facilitator debrief prompt.
- **P (8.6):** Respectful, non-diagnostic tone throughout; Nib capping itself in still matte grey during crisis is exemplary safety UX, and dramatised bubbles are honestly labelled.
- **Single change that would raise my score most:** Close the clear-risk blind spots in `src/safety.ts` (`don't want to live`, `tired of living`, `not worth living`, `better off dead`, `hurt themself`) and add a 1-line facilitator debrief prompt on the Practice `safety drill`.

---

### 2. Bernard Lim — MOH / HPB Policy Lead (National Mental Health & Well-Being Strategy)
**Weighted score: 8.18 / 10 · PS: 9.0 / 10**

- **PS (9.0):** Directly operationalises Singapore's BtL awareness-to-action gap by targeting daily peer-to-peer behaviour rather than another awareness campaign.
- **N (8.2):** Accurately cites MOH's National Mental Health Strategy, NYMHS 2024 (70%), BtL FY2025, Pang 2017, Chua & Lee 2024, and HPB's 2,200+ IHL peer supporters; only missing a small primary youth signal.
- **F (8.0):** Adults-first (18+ IHL before JC consent), on-device real drafts, accurate national lines (`995`, `SOS 1767`, `CareText 9151 1767`, `mindline 1771`), and realistic S$380–620/yr budget are policy-ready, but the printable Marker & Beam card (`/card.html`) is unlinked inside the app and `/api/llm` lacks rate limiting to guarantee cost ceilings.
- **E (8.4):** Positions Hi-Lite cleanly as a complement to—not a duplicate of—mindline 1771, BtL half steps, MOE Peer Support Leaders, and HPB IHL training.
- **S (8.0):** Tiny hosting footprint and sensible IHL wellness-office / NYC Young ChangeMakers path, though `PrivacySheet` never surfaces the saved local copy count so DPOs and Day-7 pilot participants can verify what is stored.
- **P (8.5):** The 12-slide deck plus 10-slide appendix pre-empts every ministry Q&A (sources, PDPA/minors, data flow, cost, Singlish) without inflated claims.
- **Single change that would raise my score most:** Link `/card.html` directly inside the app (Situation/Practice) and display the exact count of saved copy timestamps inside `PrivacySheet` right above `"clear data on this phone"`.

---

### 3. Siti Nurhaliza Rahmat — Principal Product Designer (Consumer Mobile UX & Presentation Craft)
**Weighted score: 8.31 / 10 · PS: 8.8 / 10**

- **PS (8.8):** Turns abstract empathy principles into two unforgettable physical metaphors—a highlighter streak and a live Balance Beam—inside a frictionless 30-second mobile flow.
- **N (8.0):** The 1:14 am lock screen and FYP slides moment land with immediate emotional clarity; a few real student quotes on Slide 3 would make the pain feel lived-in rather than purely academic.
- **F (8.2):** Zero console errors, crisp 390×844 ergonomics, and strong `?stage=1` projector scaling on the Balance Beam and Crisis Bridge; docked for `?chip=opened` failing to open the `opened` draft directly, no `< back` button on `RewriteScreen`, and the `?demo=1` corner tag nearly colliding with `"edit your reply"` on 390px phone.
- **E (9.0):** Refusing a rewrite button and letting benevolent stigma physically tip a seesaw until the user writes a choice-preserving reply is standout interaction design.
- **S (7.8):** Physical-to-digital onboarding (`Marker & Beam` → QR → pocket coach) is smart, but `/card.html` is hidden from app visitors and the `"save copy times on this device"` checkbox feels cryptic mid-flow.
- **P (9.0):** Deck pages 1–12 are remarkably clean, legible, and memorable; 1080p stage mode is almost broadcast-ready except that the heavy-coach stage screen sits noticeably left-of-center (`~13%–66%` of 1920px).
- **Single change that would raise my score most:** Fix `?chip=<id>` deep-linking to open that situation's draft directly, horizontally center the 1920×1080 heavy-coach stage layout, and add a `< back` button on `RewriteScreen`.

---

### 4. Marcus Goh — Staff Software & AI Systems Engineer (Technical Judge)
**Weighted score: 8.18 / 10 · PS: 8.5 / 10**

- **PS (8.5):** Architecture matches the problem constraints intelligently: deterministic on-device rules keep private real chats off the wire while bounded LLM inference handles fictional practice.
- **N (7.8):** Well-documented evidence anchors, though lacking primary user testing logs or peer quotes from the target cohort.
- **F (8.4):** Live `/api/llm` returns `200`, keeps `OPENAI_API_KEY` server-side, enforces strict JSON `{span, zone, moveId}` + `applyRulesGuardrail`, precaches Vite bundles in `public/sw.js`, and runs 282 passing tests; docked for **zero rate limiting** on the public `/api/llm` proxy, `safety.ts` clear-risk omissions, and the `?chip=opened` routing bug.
- **E (8.5):** Constraining the LLM to a span/zone/move classifier instead of a free-text chatbot is a genuinely technical answer to "isn't this just ChatGPT?".
- **S (8.0):** On-device everyday coaching keeps marginal costs near zero, but without per-IP rate limiting on `/api/llm`, a single abusive script hitting the QR URL on Slide 12 could blow past the S$18/yr model budget.
- **P (8.3):** Clear architecture diagram, transparent `"on-device rules"` vs `"AI practice feedback"` captions, and clean codebase; docked because `README.md` still ships dead placeholder links (`SLIDES_URL`, `VIDEO_URL`) and omits `/card.html`.
- **Single change that would raise my score most:** Add an in-memory per-IP rate limiter to `POST /api/llm` in `server/llmPlugin.ts` (returning `429` so the client gracefully falls back to on-device rules) and replace the placeholder links in `README.md`.

---

### 5. Jia Wei — 17-Year-Old JC1 Student (End-User Persona)
**Weighted score: 8.13 / 10 · PS: 9.0 / 10**

- **PS (9.0):** Actually helps in the exact 1 am moment when you want to reply fast and end up typing something awkward, without feeling preachy like a school assembly talk.
- **N (8.5):** `"honestly I'm so done lol"` → `"don't stress bro, sleep early can already"` and `"poor thing, we'll take your slides"` feel 100% real for JC/Poly chats.
- **F (7.6):** No login and super fast on phone, but when I type my own off-script Singlish (`"aiya don't emo lah"`, `"tmr will be better lah"`, `"wah shag bro, call me anytime"`, `"u okay?"`), the on-device rules miss common minimisers or fail to give Nib's nod, and `"save copy times on this device"` feels slightly suspicious at 1 am without context.
- **E (8.6):** Way more natural than pasting a friend's text into ChatGPT—my friend won't think I sent them an AI essay.
- **S (7.5):** I'd definitely try it in a CCA/peer-support session and pull it up on rough nights; once I internalise the 8 moves I might open it less often, which is actually a good sign of learning if framed clearly.
- **P (8.8):** Nib is genuinely cute, the slides are punchy and zero-cringe, and the demo payoff feels real.
- **Single change that would raise my score most:** Broaden `src/coach.ts` Singlish minimiser and empathy-nod rules so natural off-script student replies work smoothly, and explain the `"save copy times"` checkbox in plain student language.

---

## Ranked Fix List (≤ 10 Fixes, Total < 6 Hours of Coding)

*Constraints honoured: no new features touching safety hotline numbers; no fabricated statistics.*

| Rank | Fix | Target Files | Est. Time | Primary Rubric Lift |
|---:|---|---|---:|---|
| 1 | **Close clear-risk phrase gaps in the deterministic safety gate:** Add explicit phrases currently missed by both `clear` and `ambiguous` (`don't want to live`, `tired of living`, `not worth living`, `better off dead`, `hurt themself`) plus unit tests. Do not alter crisis numbers or bridge copy. | `src/safety.ts`, `tests/` | 20 min | **F (+0.4), Practitioner trust** |
| 2 | **Add per-IP rate limiting to `POST /api/llm`:** Add a lightweight in-memory sliding-window/token-bucket cap (e.g., 20 req/min per IP, returning `429`) so public QR traffic cannot exhaust the API key; client already falls back cleanly to on-device rules on non-200. | `server/llmPlugin.ts`, `tests/` | 30 min | **F (+0.3), S (+0.2)** |
| 3 | **Surface the orphaned Marker & Beam facilitator card (`/card.html`) in-app and in `README.md`:** Add a `"table game card"` link on `PracticeScreen` (and/or `SituationScreen` footer) + `README.md`, and optionally precache `/card.html` in `public/sw.js` for spotty campus Wi-Fi. | `src/screens/PracticeScreen.tsx`, `src/screens/SituationScreen.tsx`, `public/sw.js`, `README.md` | 20 min | **F (+0.2), S (+0.3)** |
| 4 | **Expand Singlish & everyday empathy/minimiser coverage in on-device rules:** Add common SG minimisers (`don't emo` / `dun emo`, `tmr will be better`, `tomorrow will be better`, `just move on`, `you'll get over it`, `don't think too much`) and warm replies (`wah shag`, `sounds shag`, `that sucks`, `must be tough/sian`, `call/text me anytime`, `u okay?` / `are you okay?`) + tests so off-script youths get reliable cues and nods. | `src/coach.ts`, `tests/` | 50 min | **F (+0.3), Youth usability** |
| 5 | **Fix `?chip=<id>` deep-linking without `?screen=draft`:** In `startState()`, when a valid `?chip=` is supplied without `?screen=` or `?practice=1`, open `'draft'` directly with `situation = chip` (and prefill `demoFor(chip).draft` when `?demo=1`). | `src/App.tsx`, `tests/` | 15 min | **F (+0.2), P (+0.1)** |
| 6 | **Show local copy-time count in `PrivacySheet` & clarify `RewriteScreen` checkbox copy:** Display `"{n} copy times saved on this phone (times only, no text)"` above `"clear data on this phone"` (resetting to `0` on clear), and tighten the `RewriteScreen` checkbox copy (`"save copy count for pilot (times only, no text)"`) so it never feels sketchy at 1 am. | `src/components/PrivacySheet.tsx`, `src/screens/RewriteScreen.tsx` | 35 min | **S (+0.2), Policy/Youth trust** |
| 7 | **Center 1920×1080 heavy-coach stage composition & polish `RewriteScreen` navigation:** Horizontally center the heavy-coach + Nib group in `?stage=1` (matching the balanced disclosure stage layout), add a subtle `< back` button on `RewriteScreen` to re-view the coached cue, and give the `?demo=1` corner tag clearance from `"edit your reply"` at 390px. | `src/styles/flow.css`, `src/styles/stage.css`, `src/screens/RewriteScreen.tsx` | 40 min | **P (+0.2), W (+0.2)** |
| 8 | **Add a 1-line facilitator debrief cue on Practice `safety drill`:** Keep the immediate capped-Nib `"this one needs a person."` lock, and add a brief line (`"facilitated drill · discuss who you'd bring in and why not to promise secrecy"`) plus a link to `/card.html` to connect directly to Deck Slide 10's Outcome ③ metric. | `src/screens/PracticeScreen.tsx` | 25 min | **S (+0.2), Practitioner trust** |
| 9 | **Clean up `README.md` placeholder links, Screen 1 trust subline, and duplicate favicon:** Replace `[Slides ↗](SLIDES_URL) · [Video ↗](VIDEO_URL)` in `README.md` before submission (avoiding 404s from Deck Appendix Slide 23), add the brief `"their text stays out"` cue on `SituationScreen` (matching `SPEC.md` screen 1), and remove the duplicate `<link rel="icon">` in `index.html`. | `README.md`, `src/screens/SituationScreen.tsx`, `index.html` | 20 min | **P (+0.2), F (+0.1)** |

**Total estimated coding time (Fixes 1–9):** **~4 hours 15 minutes** (fits comfortably inside the 6-hour budget).

> **Non-code note for the pitch team (not counted in code hours):** All five judges noted that **Needs (25%)** is currently capped around `8.1/10` solely because there is no primary youth signal yet. Gathering 5–8 genuine, unfabricated quotes from real JC/Poly/Uni/ITE peers trying the link tonight (for Slide 3 or Q&A) is the single highest-leverage non-code lift before the 12:00 PM deadline.
