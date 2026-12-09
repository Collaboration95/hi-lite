# Hi-Lite v2 pitch: hub brief

Every lane reads this file. Copy on slides comes from here only. Lanes may not add claims or numbers that are not in it.

## Must know

| | |
|---|---|
| Optimising for | Winning Youth Impact Hack 2026, Mental Health track (Singapore). Weights: Needs 25% · Feasibility 25% · Existing solutions & innovation 20% · Social impact & sustainability 20% · Presentation 10%. Plus fit to the official HMW: "everyday experiences that help young people move from awareness of mental health to active empathy, inclusion and support". |
| Slot | 5-min presentation + 3-min Q&A. The deck is also submitted as a PDF (≤ 20 MB, aim ≤ 5 MB) and narrated in a ≤ 5-min presentation video. Content must fit 5 min (~640 spoken words). |
| Audience | Youth-sector panel (The Youth Side, NYC, partner orgs: CCSS, IMPART, Tagother for Good, PAYM Sengkang East). Mostly non-technical and protective of youths. Plain words, no tech jargon, safety visible. |
| Ethos (picked) | **"Help a friend in your own words, and leave them the choice."** |
| Golden demo run | below |
| Must say | PS-outcome mapping · real needs (verified stats only) · comparison with existing SG options · feasibility (pilot partner, cost, safety: 995 / SOS 1767 / mindline 1771) · impact metrics · the demo moment · "Dramatised demo" on any staged scene |
| Must not say | IMH 6389 2222 (never) · "AI therapist", diagnosis, clinical claims · that Hi-Lite is proven (the cue is untested; the pilot tests it) · BtL 94.1% as "of Singapore youth" · partners as confirmed (they are proposed) · that the app writes replies |

Ethos drafts: (a) "Help a friend in your own words, and leave them the choice." **picked**: it carries both wow beats (your words = no rewrite; their choice = the beam) and outcomes ① and ②. (b) "The right words should come from you, not an app." (too anti-tech for a tech demo). (c) "Kindness that doesn't take over." (misses the frozen-helper half).
Close bookend line (spoken and on the close slide): **"Your words. Their choice."**

## Golden demo run (real values from the v2 app, `shots/`, commit 2eddee3)

Path A, heavy text (outcome ①)
- Lock screen 1:14, notification from **kai**: "honestly I'm so done lol"
- Situation screen: first and largest "⚠ I'm worried they may be unsafe", then heavy text · they opened up · exhausted / numb · family / NS; subline "their text stays out"
- Draft: "don't stress bro, sleep early can already"
- Coach (caption "on-device rules"): Nib sighs, highlight squeaks under **"don't stress bro"**, one move card **"name the weight"** ("say what sounds hard, first" as of R3), "no rewrite. your words."
- Rewrite: "eh sounds damn heavy lah. still awake? want to vent or just sit on call?" (1:16 am), Nib nods
- Sent: kai replies "actually yeah, can call for 10 mins?" (1:17 am) with the **Dramatised** label beside the bubble

Path B, they opened up (outcome ②)
- Draft: "poor thing, we'll take your slides"; highlight on **"poor thing"**
- Balance Beam (Avoid ← Equal teammate → Pity) tips to **Pity**; move **"offer choice, not pity"** ("let them choose what help they want"; R2 also highlights "we'll take your slides" and adds "equal teammate, not porcelain")
- Rewrite: "still keen on Part B or want to split?" (app R5b dropped "thanks for telling us.") Beam levels on **Equal teammate** with a wooden clack

Path C, crisis bridge (outcome ③), from ⚠ or "talk to a person now" on every screen
- Nib capped, grey, still. "You're not their counsellor. Bring in an adult *with* them."
- **Danger now? Call 995 first.**
- 1 If you feel able, ask directly. You can get help even if you can't ask or they go quiet. 2 Stay in touch if safe. Don't promise secrecy: "I care too much to keep this secret, so let's tell someone together." 3 If you think they might not be safe, bring in a trusted adult now, even if they say no.
- SOS 1767 (24h call) · SOS CareText WhatsApp 9151 1767 · mindline 1771 (24/7 call) · mindline WhatsApp +65 6669 1771
- "You don't have to carry this alone either."

## Claims inventory (every number, with source; nothing else may appear)

| # | Claim, slide wording | Source | Slide | Status |
|---|---|---|---|---|
| C1 | **94.1%** of Beyond the Label programme participants were aware of mental-health support and resources (FY2025), yet positive attitudes and willingness to seek help both declined | Official problem statement (organiser); secondary press (The Flux Media). Primary evaluation not opened | 2 | As cited in the brief. On-slide qualifier: "Beyond the Label FY2025, as cited in the problem statement". Never "of SG youth" |
| C2 | **35.1%** of 940 Singapore students aged 14–18 anticipated most friends would see them as weak if they had a mental illness | Pang et al. 2017, BMJ Open, table 4, doi 10.1136/bmjopen-2017-016432 | 2 | VERIFIED |
| C3 | MOH reported in 2026 that **70%** of young persons with mental-health symptoms did not seek professional support (2024 National Youth Mental Health Study) | MOH newsroom 2026 | script + appendix only | VERIFIED |
| C4 | Singapore's 2023 National Mental Health and Well-Being Strategy calls for early, stigma-free support; its youth approach includes peer support and help-seeking skills; it says campaigns alone won't change attitudes (p. 22) | file.go.gov.sg strategy report 2023 pp. 5, 22 | script + appendix (logo-free mention on slide 2 allowed as a source line) | VERIFIED |
| C5 | NUS researchers found attitudes, stigma and self-reliance relevant to young adults' help-seeking intentions in Singapore | NUS FASS, Chua & Lee 2024, doi 10.1080/29949769.2024.2442577 | script + appendix | PARTLY (sample unverified, don't state n) |
| C6 | In a **300**-person TalkLife RCT, AI feedback on peer supporters' drafts was associated with **19.6%** higher conversational empathy (38.9% among those who found supporting hard). HAILEY also suggested rewrites; Hi-Lite's single cue is untested | Sharma et al. 2023, Nat Mach Intell, doi 10.1038/s42256-022-00593-2 | 8 | VERIFIED |
| C7 | Teen Mental Health First Aid improved students' intended responses to a peer in a vignette; measured peer-helping behaviour did not significantly improve at 12 months | Hart et al. 2022, BMC Public Health, doi 10.1186/s12889-022-13554-6 | 8 | VERIFIED |
| C8 | A review of 13 studies found no significant rise in suicidal thoughts after people were asked about suicide | Dazzi et al. 2014 | appendix (safety card) + notes | VERIFIED |
| C9 | HPB trained over **2,200** IHL student peer supporters in 2023 | MOH speech, 7 Feb 2024 | 10 | VERIFIED (historical count, not active) |
| C10 | Cost: about **S$380–620 a year** for hosting and model use at 1,000 active students (planning estimate: S$30–50/month hosting + ~S$18/yr model traffic for 120,000 fictional practice checks) | PACK §8 | 10 | ESTIMATE, say "estimate" in notes |
| C11 | Pilot: 4 weeks. Week 1 practitioner + lived-experience review of copy, consent with host DPO, baseline. Weeks 2–3 Marker & Beam table game onboarding (Hi-Lite arm) vs static tip card (comparison arm). Day 7 self-report. Week 4 debrief | PACK §8 | 10 | PROPOSED |
| C12 | Proposed partners: IHL peer supporters aged 18+ first; IMPART LEVEL and Youth Corps Singapore as facilitators; a JC Peer Support Leader cohort after school consent; PAYM Sengkang East / CCSS can run the paper card. Funding: NYC Young ChangeMakers, PAYM; year 2 an IHL wellness office covers hosting | PACK §8 | 10 | PROPOSED, not confirmed |
| C13 | Measures: 7-day self-report "did an opportunity come up? did you send a reply offering a choice?"; equal-choice offer after a disclosure; bridge completion in a facilitated fictional drill + adult handoff; blind-rated fictional vignettes vs tip card; WHO-5; attitude + help-seeking willingness items on BtL themes. "Reply copied" = content-free local timestamp, opt-in | PACK §5 | 9 | PROPOSED |
| C14 | Crisis lines: 995 (immediate danger) · SOS 1767 · SOS CareText WhatsApp 9151 1767 · mindline 1771 (WhatsApp +65 6669 1771). Never 6389 2222 | SOS, MOH | 6 | VERIFIED |
| C15 | Built: live phone web app; everyday coaching runs on-device rules (draft never leaves the phone); fictional practice uses a server proxy that returns only `{span, zone, moveId}`, never reply text; deterministic safety gate + paste blocker run first; crisis bridge cached offline after first load | repo README, src/safety.ts | 3/10/appendix | REAL (this repo) |
| C16 | Existing options: Beyond the Label half steps (campaign) · MOE Peer Support Leaders + HPB IHL peer supporters (training) · Kognito Friend2Friend (role-play sim) · Empact Chat Circles (scheduled listeners) · mindline 1771, SOS (professional help after) · HAILEY (suggests rewrites to adult TalkLife supporters) · general chat assistants (write the whole reply) | PACK §7 | 7 | VERIFIED descriptions |

Simulated/staged: every chat scene (kai, the groupmate) is fictional. The incoming reply is scripted and carries **Dramatised** beside it. Slides showing staged scenes carry one small "Dramatised demo" qualifier.

## Spine (11 slides + intro + appendix, 4:45 spoken)

Headlines are fixed copy. Lanes may restyle, not reword (flag better copy in the return note instead).

| # | Headline | Job (rubric) | One visual | Spoken |
|---|---|---|---|---|
| 0 | (empty → reveal "hi-lite" + Nib) | brand moment | the lane's reveal | greeting |
| 1 | **We care. Then we type the wrong thing.** | felt two-sided problem + what it is (Needs) | two arrow rows. Row 1: kai "honestly I'm so done lol" → your draft "don't stress bro, sleep early can already" → friend goes quiet. Row 2: groupmate "I've been seeing a psychiatrist" → "poor thing, we'll take your slides" → teammate sidelined. Marker on "wrong thing". Bottom line: **"Hi-Lite coaches your reply to a friend. It never writes it."** Small "Dramatised demo" | yes |
| 2 | **Awareness is high. Support still lags behind.** | Singapore needs (Needs 25%) | hero **94.1%** "of Beyond the Label participants were aware of support and resources" with two falling arrows "positive attitudes ↓" "willingness to seek help ↓"; source line "Beyond the Label FY2025, as cited in the problem statement". Second, smaller: **35.1%** of 940 Singapore students aged 14–18 expected most friends to see them as weak if they had a mental illness (Pang 2017) | yes |
| 3 | **Hi-Lite highlights one phrase. You write the reply.** | the idea in one picture (Innovation) | the signature: a draft "don't stress bro, sleep early can already" with the lime highlight squeaking under "don't stress bro", Nib holding one move card "name the weight", a struck-through "rewrite" button. Keyword row: on-device rules · one cue · your words | yes |
| 4 | **"Don't stress bro" became "still awake?"** | demo beat 1: respectful action ① (Feasibility, Presentation) | 3 framed phones rising in sequence: coach-heavy (04) → rewrite-nod (06) → sent with Dramatised (07). Small "Dramatised demo" | yes, the wow |
| 5 | **"Poor thing" tips to pity. A choice levels it.** | demo beat 2: inclusion ② | the Balance Beam big (Avoid · Equal teammate · Pity) tipping to Pity then levelling with a clack; phones coach-opened (09) → rewrite-equal (10) | yes |
| 6 | **Worried they're unsafe? One tap shows who to contact.** | help-seeking ③, safety (Feasibility) | situation screen (02) with ⚠ first → bridge screen (13) with Nib capped grey. Big: **995 · SOS 1767 · mindline 1771**. This slide is still: no motion beyond arrival, greyer field | yes |
| 7 | **Hi-Lite is during the reply. Human help is there any time.** | existing SG solutions (Existing solutions 20%) | a before → during → after timeline of the reply moment. Before: Beyond the Label · Peer Support Leaders · Kognito. After: mindline · SOS · counsellors (no numbers on this slide; they live on slide 6). During: Hi-Lite. Under it one contrast row: chat assistants write the reply → Hi-Lite gives one cue, you write it | yes |
| 8 | **Feedback while writing made replies more empathic.** | evidence (Innovation, Needs) | hero **19.6%** "more empathy in replies" (300 TalkLife peer supporters, Sharma 2023) (caption: "feedback + suggested rewrites") beside a faded card: "Teen MHFA: intended responses up; measured helping not significantly better at 12 months" (Hart 2022). Arrow: "so the cue sits at the reply" | yes |
| 9 | **Each outcome becomes a behaviour we can count.** | PS mapping + impact metrics (Impact 20%) | three columns, word-labelled by outcome: **Respectful action** → reply offering a choice sent (7-day self-report) · **Inclusive spaces** → equal-choice offer after a disclosure · **Help-seeking as strength** → bridge completed in a fictional drill, adult brought in. Footer row: vs a static tip card · blind-rated drafts · WHO-5 | yes |
| 10 | **We start at a table of peer supporters.** | feasibility + sustainability (Feasibility 25%, Sustainability) | three zones as a flow: **Start** Marker & Beam table game → QR → Hi-Lite in your pocket · **Pilot (proposed, 4 weeks)** wk 1 review → wk 2–3 onboard vs tip card → check-in → wk 4 debrief, with peer supporters (HPB trained 2,200+ IHL peer supporters in 2023) · **Pay** ≈ S$380–620 / yr per 1,000 students (estimate); funding to seek: NYC Young ChangeMakers, PAYM; yr 2 option: IHL wellness office | yes |
| 11 | **Your words. Their choice.** | close bookend | big QR (≥ 420 px) to the live app https://hi-lite.54-251-104-130.sslip.io/, Nib happy, wordmark. "Try it" | yes |
| A | Appendix | Q&A backup | numbered tiles: 1 Sources · 2 Data flow (on-device vs fictional cloud practice) · 3 Safety gate + bridge copy · 4 Cost assumptions · 5 Full comparison · 6 Pilot measures · 7 "Isn't this just ChatGPT?" · 8 Minors' consent + PDPA · 9 Singlish misreads · 0 Links | no |

Each number appears on one slide only (94.1 and 35.1 on 2, 19.6 on 8, 2,200 and S$ on 10, crisis numbers on 6).

## World bible (Hi-Lite's world, absorbed from the product)

- **Brand**: Nib, a chunky lime-yellow felt-tip highlighter with stubby arms, big eyes, a clickable cap; poses: sweep-squeak, beam-tilt / card-hold, happy nod, capped grey (safety: still, matte, no jokes). Art: `pitch/shared/art/nib-*.svg|png`. Wordmark "hi-lite" lowercase in Titan One. Ink navy `#2b2350` outlines, solid offset "chunky" shadows (no blur), highlighter lime `#e4ff3a`-ish, cream app pages, Fredoka UI. Voice: lowercase, warm, Singlish-friendly ("their text stays out", "no rewrite. your words.", "equal teammate, not porcelain").
- **The app's own backgrounds (never use as a slide field)**: cream `#fff7ec` / `#f3eee4` pages, navy lock screen `#241f48`, grey bridge `#e6e5ea`.
- **Place**: a Singapore student at 1:14 am in an HDB bedroom, phone glow; a poly/JC group-project room with shared slides; a void deck; a peer-supporter club table (the Marker & Beam card game); the last train on the NEL viaduct.
- **Hour**: 1:14 am → 1:17 am (the call) → morning. The pitch moves from a frozen late-night moment toward daylight.
- **Objects and materials**: a highlighter and its cap, the squeak of felt on paper, lime streaks, index cards, sticky notes, a printed group-project slide "Part B", WhatsApp bubbles and typing dots, a see-saw/ruler on an eraser (the Balance Beam), a lock-screen notification, a QR card.
- **Actors at the edge of attention**: a moth at the corridor light, a void-deck cat, the last train, a ceiling fan, one window that lights late, typing dots that start and stop, a second highlighter cap rolling.
- **The data's own shape**: the draft (text), the highlight span, three beam zones, a fixed move library (cards), the 7-day questions.
- **Verbs**: highlight squeaks, cap clicks shut, beam tips and clacks level, bubbles arrive, letters retype, a window lights.

## Diversity matrix (one row per lane; no two rows share more than two cells)

| Lane | World (where) | Colour journey | Reveal | Carry device | Type | Component grammar | Layout grammar |
|---|---|---|---|---|---|---|---|
| v1 **Highlighter** (product world) | Nib's world: every slide is a page Nib is marking | deep ink-violet night → grape → magenta-berry → teal → highlighter-lime daylight at the close | Nib squeaks one lime stroke across the empty field; the stroke leaves "hi-lite"; the cap clicks on | one lime highlighter stroke that travels: each slide's stroke starts where the last slide's ended and lands on that slide's felt phrase (the stroke IS the marker device) | Titan One headlines + Fredoka | chunky ink-outlined sticker cards with solid offset shadows (the product's grammar) | centred sticker compositions, Nib beside the visual as presenter |
| v2 **1:14 am, Sengkang** (place journey) | an HDB estate at night: blocks, void deck, a playground see-saw, the NEL viaduct with the last train; one lit window is kai's | 1:14 am blue-teal night → 1:17 the lit window warms → pre-dawn violet → 6:45 apricot-pink morning at the close | windows light one by one across a block, the last one lights, a notification "honestly I'm so done lol" rises from it and resolves into "hi-lite" | a camera pan along one long painted HDB panorama while the sky shifts hour by hour | Fredoka 700 headlines, Titan One numerals | lock-screen notification cards and chat bubbles with soft depth floating in the sky | painted scene fills the slide; headline in the sky, content at street level |
| v3 **The project table** (tactile) | the group-project / peer-supporter club table where Marker & Beam is played | self-healing cutting-mat green → teal felt → mustard kraft → cork at the close | a highlighter cap pops off with a click and the word is swiped in lime onto an index card that slaps onto the mat | a wooden ruler balanced on an eraser along the bottom of every slide that tilts to each slide's mood (avoid / pity) and clacks level on the close | a marker handwriting face (Permanent Marker or Patrick Hand, local woff2) + Fredoka | index cards, sticky notes, masking tape, printed phone cut-outs, game cards | objects laid on the table at slight angles; headline written on a strip of masking tape |
| v4 **Draft swarm** (data-born wild card) | the draft itself: real drafts' letters are the material | continuous hue rotation: hot coral (problem) → deep blue (needs) → electric violet (demo) → slate, desaturated and still (safety) → teal (evidence) → green (pilot) → lime (close) | "honestly I'm so done lol" types out, then the letters scatter and re-form into "hi-lite" with a lime highlight | a glyph swarm: the draft's letters reform into each slide's figure (≤ 1.2 s), point-field pack adapted to glyphs | Fredoka + a mono (JetBrains Mono / IBM Plex Mono) for draft text | luminous text-field cards, a blinking caret, typing dots, chips | the visual is the full slide; headline over it |

## Shared assets (`pitch/shared/`)

- `screens/NN-*.png` v2 app at 390 × 844 @2x (780 × 1688): 01 lock · 02 situation · 03 draft heavy · 04 coach heavy · 05 rewrite start · 06 rewrite nod · 07 sent heavy (Dramatised) · 08 draft opened · 09 coach opened (beam on Pity) · 10 rewrite opened (Equal teammate) · 11 sent opened · 12/13 bridge · 14 practice · 15–17 desktop stage 1920 × 1080. Always in `.phone` frames.
- `art/nib-{happy,sweep,tilt,card,capped}.svg|png`, `favicon.svg`, `architecture.png` (appendix only).
- `fonts/` Titan One 400, Fredoka 400–700 (woff2, OFL).

## Links

- Live app: https://hi-lite.54-251-104-130.sslip.io/ (v2 live)
- Repo: https://github.com/Collaboration95/hi-lite
- Deck: `pitch/<pick>/index.html` · PDF: `media/deck.pdf` (final)

## Feedback tracker

| # | From | Item | Status |
|---|---|---|---|
| F1 | brief | "Dramatised demo" label on every staged scene | open |
| F2 | brief | never 6389 2222 | open |
| F3 | panel (FINAL_EVAL) | "1 am friction / solo app": show the group-first Marker & Beam table game | open, slide 10 |
| F5 | Neon R0 fact check | headlines 2/8/9/10 reworded; 35.1% full wording; BtL population on slide; 'proposed'/'estimate' on slide 10; no 1771 on slide 7 | done in BRIEF, apply at merge |
| F4 | panel | "teen in charge of a crisis checklist": show "You're not their counsellor. Bring in an adult with them." | open, slide 6 |

## Rounds

- R0 21:31 SGT: brief read, heartbeat set, shared assets captured, spine written. Launching 4 Opus lanes.
- 22:0x SGT: live app moved to https://hi-lite.54-251-104-130.sslip.io/ (bare host is now a 3-app landing page). All lanes steered. Demo flags: `?demo=1&clean=1`, `&chip=opened&screen=coach` (beam beat), `?bridge=1`. Build thread R2 restyles land within the hour: recapture screens into pitch/shared/screens before the final merge.
- 21:52 heartbeat: app R2 shots pulled (build d9bcbb7). shared/screens = R2 (now 18 files: 15 sent-no-nod, 16–18 desktop); R1 kept in shared/screens-r1. R2 07 puts "dramatised" inside the reply bubble and adds "dramatised chat" in the header; bridge 13 lists contacts before the steps. Swap R2 screens into the picked lane at merge.
- 22:00 build ping: R2 restyles live at main@d9c6d43; shared/screens synced (01, 02, 04, 09, 10, 11, 16, 17 changed). R2 beam labels are lowercase (avoid · equal teammate · pity); move subline now "let them choose what help they want". R3 "stage mode" (wide projector view) in ~1 h: consider it for the demo slides.
- 21:55 R1: all four lanes back, lint clean. PDFs v1 1.2 MB (vector) · v2 2.5 MB (raster) · v3 3.3 MB (raster) · v4 2.8 MB (vector). Filmstrip pitch/compare/compare.png. v2 missed the fact-check headline update (2, 8, 9, 10). Fable critic running → audits/R1-critic.md.
- 22:20 R1 critic (Fable, audits/R1-critic.md): v1 7.5 > v2 6.5 > v3 6.0 > v4 4.5. v2 fails the re-skin check on grammar (tftf slide 1). **Pick: v1**, borrowing v2 05 (big beam), v4 01 (dots go grey, struck Part B), v3 03 idea (struck rewrite). R2 converge sent to the v1 lane (13 items: R2 screens, no stroke stubs, ≥ 28 px card text, fill lower thirds, slide 9 icons not tallies, slide 10 honesty at reading size, notes = script.txt). v2/v3/v4 kept as alternates.
- 22:13 heartbeat: app R3 (stage mode, 0fcce20) shots synced to shared/screens (+19-privacy). Move copy now "say what sounds hard, first". v1 lane steered.
- 22:40 R2 copy audit (Neon, audits/R2-copy.md): headlines, notes, spelling, crisis numbers clean. Fixed in v1 src: appendix card 1 source wordings (BtL population, Pang, MOH 70%, NUS intentions, HAILEY rewrites, Dazzi), card 3 now carries 995/SOS/CareText/mindline + full secrecy line, card 4 '(estimate)' + year-2 'option (proposed)', card 8 '(proposed)', 'Hi-Lite' capitalised in prose on 1 and 7; removed '6389' from v3 notes. Open: [team name] placeholder (user).
- 22:45 R2 legibility audit (Neon, audits/R2-legibility.md): phone text on 04/05/06 too small, invisible ring on 06, pill overlap on 05, Marker/Beam collision on 10, count-up overflow on 02. Sent as round 3 to the v1 lane (phones enlarged, bleeding off the bottom edge).
- 23:00 R3 back: phones on 04/05/06 enlarged and bleeding off the bottom (claim text ~22–26 px), ring visible, overlaps fixed. PDF 1.4 MB vector. Round 4 sent (slide 3 polish, 0.3 s timing on 07/08/11, URL under QR, consistency pass). Interim PDF heads-up sent to build loop.
- 22:31 SGT heartbeat (log times above 22:31 were estimates; clock now authoritative): app R4 (a1d3ee1) shots synced; bridge puts 995 first. v1 lane steered to re-copy before round-4 export. No media/ yet.
- R5 critic (Fable, audits/R5-critic.md): 7.3/10; PDF-alone 'partly'. Round 5 sent to v1 lane (appendix pages in PDF, slide 10 table drawing + full pilot rows + proposed partners, slide 9 demo pictures, slide 8 before/during swap, slide 5 ghost beam, slide 11 clickable QR + bookend, Nib on 2/7/10, plain words, field variety 7–10). Script: slide 3 split, slide 9 HMW words, slide 11 bookend; 645 words.
- 22:51 heartbeat: app 9c598c3 shots synced (01, 03, 04, 05). New 04 has a line-gap regression in the draft card: flagged to build loop; deck keeps its current 04. Round 5 running.
- 23:05 R5 back: 23-page PDF (slides + appendix grid + 10 cards), 1.6 MB vector, clickable QR/links; slide 10 table drawing, 9 demo pictures, 8 before/during, 5 ghost beam, 11 bookend, Nib on 2/7/10, field variety 7–10. I restored slide 2 'willingness to seek help' + 'as cited' (lane had trimmed to 'help-seeking'), dropped the band line for the word budget, and swapped in fixed app screens 04/09/10 (line-gap fixed at b0824e2).
- 23:04 R5 PDF audit (Neon, audits/R5-pdf.md): 0 typos, numbers exact, 4 live links. Fixed: slide 10 field darkened so the headline computes white; 'funding to seek:'; appendix 1 HPB attribution + tighter rows; appendix 2 privacy phone enlarged. Kept the slide 6 bleed crop (intentional). Year-2 option lives on appendix card 4 (word budget).
- 23:11 heartbeat: app eb9803e shots synced; bridge adds 'Worried about yourself? These lines are for you too.' Swapped 02/13 into v1 (slide 6 checked). Script + slide 6 notes say it; trims on 8 and 10; 650 words.
- 23:12 media/deck.pdf pushed (df1d43f, 23 pages, 1.7 MB); build thread + build-loop session notified. Further heartbeats: only sync screens / fix regressions; re-push and re-notify if the PDF changes.
- 23:33 heartbeat: app R5b shots (d621016) synced; deck 02/06/09/10 swapped (rewrite now 'still keen on Part B or want to split?'); slides 4–5 checked; media/deck.pdf refreshed.
- 23:51 heartbeat: app R6 trust fixes (e3612b6) touch logic, not the screens the deck shows; deck screens match shots/. No change to the PDF.
- 00:12 heartbeat: app R6d shots (51eab08) synced; deck 02 (adds 'table game' link), 09, 19 (privacy now names the clipboard) swapped; appendix card 2 mentions the clipboard. media/deck.pdf refreshed.
- 00:31 heartbeat: app R7a shots (389eafb) synced to shared/screens; deck screens (02/04/06/07/09/10/13/19) show no visible change, so the deck and media/deck.pdf stay as they are.
- 00:52 heartbeat: R8 judge panel + loop note: appendix card 2 headline → 'Your real draft never leaves the phone' (practice drafts go to the server proxy). R8a shots synced (deck screens unchanged). media/deck.pdf refreshed. Judges' top remaining lift for Needs is real youth quotes from people who try the app; we won't make any up, so they have to come from the team.
- 01:12 heartbeat: app R8c shots (68fefca) synced; deck 02/06/10/19 swapped (privacy screen now shows saved copy count); appendix card 2 body notes the count. Slides 4, 5, p15 checked. media/deck.pdf refreshed.
- 01:31 heartbeat: R9 app polish merged (coach/sent/situation) but R9 shots not committed yet; deck unchanged, waiting for 'Shots after R9'.
- 01:51 heartbeat: R9a/R9b shots (598e42d, a88af07) synced; the 8 deck screens are byte-identical, so the deck and media/deck.pdf stay as they are.
- 02:11 heartbeat: R10a shots (7c35e97) synced; deck screens unchanged. R10 judge panel confirms the p.15 fix and raises no new deck issues. Open items are outside the deck: [team name], real youth quotes, pitch video.
- 02:31 heartbeat: R10b shots (f54ce5a) synced; deck 02/06/10 swapped (back link, 'their text stays out'); slide 6 checked. media/deck.pdf refreshed. NOTE: build loop's video pipeline (scripts/media/pres/vo.mjs) parses pitch/script.txt '(slide N, done by m:ss)' markers and holds media/deck.pdf pages 1–12. Keep the marker format and page order stable; tell the build loop after any script change.
- 02:35 build loop ack: presentation pipeline merged (scripts/media/pres); slide N = PDF page N+1; ElevenLabs voice 'River', draft 4:25; opener drops [team name] (vo.mjs --team-name). Final render at 09:30 from the deck as it stands then. Deck's own 'Dramatised demo' pills kept, no overlay added.
- 02:58 heartbeat: build loop's frame audit (docs/audits/m0-presentation-frames.md) fixed: (1) slide 7 Kai bubble now labelled 'kai · 1:14 am · dramatised' (top-right pill collided with the full-width headline); (2) slide 5 phone --w 680→645, so the line under 'equal teammate' sits inside the frame; (3) .dram standardised top-right (top 56, right 64) on slides 1, 4 and 5, with per-slide overrides removed; (5) slide 6 phone 2 raised 16px. Script slide 4: 'They copy it to WhatsApp and send it.' → 'They copy the reply and send it.' (also in the notes). media/deck.pdf refreshed.
- 03:00 build loop ack 58ab7ce: slide 4 VO regenerated (River); pure VO 4:10; hard cuts once pipeline fix lands; next frame audit re-checks items 1, 2, 3 and 5.
- 03:11 heartbeat: A11 shots (2976659) synced; 02 has no visible change, so the deck and media/deck.pdf stay as they are. M3 pipeline merged (hard cuts); drafts re-rendered.
- 03:35 Astra video trust review (docs/audits/v1-astra-videos.md), all 7 slide items: (1) slide 6: 995 first, then labelled rows (SOS 1767 call · SOS CareText 9151 1767 WhatsApp · mindline 1771 call · mindline +65 6669 1771 WhatsApp); script 'Use the call numbers or the separate WhatsApp numbers on screen.' (2) headlines: 6 'One tap shows who to contact.', 7 'Hi-Lite is during the reply. Human help is there any time.' (zone 'after' → 'any time' + 'whenever you're worried', second arrow removed; script 7 reworded). (3) slide 3 chip 'everyday drafts checked on your phone' + practice line (fictional draft to server for one cue, made-up details, no chat import); script 3 matches. (4) slide 1 costs → 'may feel brushed off' / 'team decides for them'; close 'In our demo, Kai asks for a call, and the groupmate chooses to keep Part B.' (5) 'Dramatised demo' badge on 1, 3, 4, 5, 7, 11 (top 24, right 64); 'dramatised' beside incoming words on 1, 7, 9, 11. (6) source lines: slide 2 MOH 70% footer; slide 10 'HPB 2023: 2,200+ trained · MOH'. (7) cost → 'hosting + model / yr, 1,000 active students' on slide 10, appendix 4 and script. Slides 2 and 10 trimmed to stay ≤60 words. Script ~679 words.
- 03:33 heartbeat: A12 (52cea1b) adds 'dramatised' to Kai's first incoming bubble; screen 07 recaptured into slide 4 (Astra item 5 closed). media/deck.pdf refreshed.
- 03:45 build loop asked for ~10–15 s so the 30 s demo splice fits under 5:00: cut the optional MOH 70% line (slide 2; figure stays on screen) and the chat-assistant line (slide 7; contrast row stays). Script 650 words; markers unchanged; notes synced.
- 03:51 heartbeat: no shot changes. Presentation renders at 4:49 with the 30 s demo splice (VO 4:05). App code freeze ~05:00, then final recapture; I swap the final shots after that.
- 03:58 R11 judges (deck 9.1): appendix p.18 'mindline 1771, SOS · professional help · after' → '· any time' (matches slide 7); card 8 'drafts stay on the phone' → 'everyday drafts stay on the phone'. media/deck.pdf refreshed.
- 04:11 heartbeat: code freeze (R11b, 09838c8). All 8 deck screens are byte-identical to the frozen shots, so the deck already matches the final build. Deck 9.1 at R11 judges. Remaining until 09:30: [team name] if supplied, final export + handoff.
- 04:30 R6 final audit (Neon, audits/R6-final.md): 0 high, 1 medium fixed (FAQ Q2 now lists all four labelled contacts incl. mindline WhatsApp +65 6669 1771), 1 low open ([team name], user). Typos, legibility, stats, privacy wording and dramatised labels all clean.
- 05:00 video-review items (LOOP 04:50): (1) slide 6 now shows the full landscape bridge (frozen shot 18, cropped): 995 first, four labelled contact cards, steps 1–2 incl. secrecy, support line; a ringed ⚠ first-button sticker sits left. (2) slide 9 'Dramatised demo' pill added, local tag kept (drill label trimmed to stay ≤60). (3) .dram is opaque #1e1b4b with a 56 px top inset on every slide. (4) slide 5 phone +6 px, no button sliver. Script unchanged. media/deck.pdf refreshed.
- 04:51 heartbeat: the build loop rendered the final presentation (4:55) from deck 32dda37 and promoted it to media/hi-lite-presentation.mp4 + .srt. App frozen (R11d). The deck matches the final video. Open: [team name] (would need a VO + render).
- 05:15 FINAL: deck final (media/deck.pdf = pitch/v1/out/deck.pdf from 32dda37 source), HANDOFF finalised, heartbeat paused. Open: [team name] (user).
- 05:45 R7 (user via Care Label): appendix retired, Dramatised labels removed, Neon verbosity cuts applied (~36 words; see HANDOFF R7). PDF 12 pp. Script unchanged.
