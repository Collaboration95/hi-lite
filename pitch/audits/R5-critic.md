# R5 critic: v1 Highlighter, near-final

Read: taste.md, golden.md + sheets, BRIEF, `out/sheet.png`, `out/00–12.png` at full size, all 26 motion frames, every `src/slides/*.html` with notes, `script.txt` (637 words), `faq.txt`, `deck.pdf` (13 pages, text-extracted and rendered).
Clean: lint, no 6389, every number on one slide only, Dramatised label on 1/4/5, headlines match the spine, nothing under 28 px on cards.

## 1. Scores

**Overall 7.3 / 10.** Correct, legible and honest. The first half (1–6) is close to the golden bar; the back half (7–10) is four teal slides of white cards, and that is where 65% of the marks sit.

| Criterion | Score | What would raise it |
|---|---|---|
| Needs (25) | 7.5 | Slide 2 shows two numbers but never draws the conclusion; add the "so" line that links stigma among friends to the reply. |
| Feasibility (25) | 7.0 | Slide 10's headline promises a table of peer supporters and shows two blank squares; draw the table, say who (proposed), make the pilot rows readable. |
| Existing solutions & innovation (20) | 7.5 | Slide 8 runs against the spoken order and can be read as proof; put "before" evidence left, "during" right, and print "the pilot tests it". |
| Impact & sustainability (20) | 6.5 | Slide 9's icons are abstract; show each outcome as the demo beat the judge just watched (4, 5, 6). |
| Presentation (10) | 8.0 | Nib is missing from 6 of 11 slides and 7–10 share one layout; put him back and break the card row twice. |
| HMW fit | 8.0 | Say the HMW's own words once ("active empathy, inclusion and support") on slide 9. |
| User's taste | 6.5 | Arrival stories are good (1, 3, 5), but there is no place, no hour and one 46 px ambient actor. It is the safe lane R1 said it was. |

## 2. PDF alone

**Verdict: partly.** A silent reader gets the problem, the product and the safety story (pages 2–8) and then loses the argument on pages 9–11. No appendix card can be opened, and nothing in the PDF is clickable (0 link annotations).

PDF page = slide number + 1.

| PDF page | Fails because | Smallest fix |
|---|---|---|
| 13 appendix | Ten tiles promise sources, safety copy, consent and cost; the cards exist only behind key presses. | Append the 10 cards as pages 14–23 (`tools/cards.mjs` already renders them). |
| 12 close | QR and URL are not links; a laptop reader cannot scan their own screen. | Wrap `.qr` and `.url` in `<a href>` so Chrome writes a PDF link. |
| 6 beam | Headline says "tips to pity"; the still shows only a level beam. The tipped state exists in motion only. | Leave a ghost of the tipped beam (rotate 11deg, opacity .28) behind the level one, fallen chips under its low end. |
| 10 measures | "?" bubble, "Part B" box and bridge glyph need the speaker. | Replace icons with the demo's own pictures (see slide 9 below). |
| 11 pilot | "wk 1 review", "wk 2–3 vs tip card", "day 7 check-in" are shorthand; no table, no who. | Rows from C11 in full words; one "proposed with" line. |
| 9 evidence | Reads as "Hi-Lite is proven"; "Teen MHFA" card has no stated role. | Add "the pilot tests it" to the conclusion line; tag the cards before / during. |
| 3 needs | Two statistics, no conclusion; the jump to a reply coach is spoken only. | One line under the cards: "so the moment that matters is the reply a friend writes". |
| 1 cover | Wordmark only; sits 100 px right of centre with 40% empty below. | Centre the lockup (band left 340, Nib left 1330). |

Pages 2, 4, 5, 7, 8 pass.

## 3. Per-slide fixes, most impactful first

**10 pilot (Feasibility 25%)**
- No table and no peers under "We start at a table of peer supporters". Panel item F3 is still open. Replace the two tilted squares with a top-down table: ink-outlined round sticker, 5 seat dots (the lime/white circles from slide 9), the Marker and Beam cards on it, a small phone with the QR. Give Start about 45% of the width; narrow Pilot and Pay.
- Pilot rows: "wk 1 · practitioner review + consent", "wk 2–3 · table game vs tip card", "day 7 · self-report", "wk 4 · debrief" (all C11).
- Pilot and Pay cards are empty from y≈870 to 990. Fill Pilot with "proposed with: IHL peer supporters 18+ · IMPART LEVEL · Youth Corps Singapore" (C12). Three judges' organisations are in C12 and none is on the slide. Keep the "proposed" tag at the same size.
- The arrow Pilot → Pay implies a step. Drop it or change to a "+".

**09 measures (Impact 20%)**
- Three identical cards with icons is the LLM tell in taste §10. Swap each icon for the product picture from the matching demo slide: card 1 the lime sent bubble "still awake? want to vent or just sit on call?"; card 2 the level beam with the "equal teammate" chip; card 3 capped grey Nib beside "bring in an adult with them". The judge then sees slides 4, 5, 6 mapped to outcomes ①②③.
- Cards 2 and 3 have no method line and 30% empty bottoms (R2 item, still open). Add "after a disclosure · self-report" and "facilitated drill".
- "WHO-5" → "WHO-5 wellbeing". Remove `.o{min-height:116px}`, which leaves a 65 px hole under "Inclusive spaces".

**12 appendix**
- Export cards as PDF pages (above). Card 9 prints "src/coach.ts · PACK FAQ 8": delete it. Tiles 7 and 9 have no subline; top 45% of every tile is blank, so cut `min-height` 300 → 220 and centre the grid.

**05 beam**
- Ghost tipped beam for the still (above).
- Phone q1 is cut by q2 mid-word: "we'll take", "not pi", "not po". Remove q1 and let the big beam be the before; run `.scale` at 1.0 with q2 alone at `--w:680px`.
- "pity" (x 882–942) touches the phone bezel at x≈945. The floor rule at y≈908 reads as a stray line in the still.
- "Dramatised demo" floats at bottom centre (x 640) like a caption for the fallen chips. Put it bottom-right as on slide 1; use one position on 1, 4 and 5.
- Motion frame 05-a: "we'll take your slides" covers half of "poor thing". Start `.fa` at `translate:150px -372px`.

**08 evidence**
- The script speaks Hart first, then HAILEY; the slide puts 19.6% left. Swap: faded Teen MHFA card left tagged "before", 19.6% hero right tagged "during", matching slide 7's left-to-right timeline.
- Conclusion line: "so the cue sits at the reply · the pilot tests it".
- Same composition as slide 2 (hero card + tilted card). The swap fixes that too.

**02 needs**
- The tension is not drawn: the two "↓" marks are 26 px, so the chips read as tags. Raise `.dn` to 44 px, prefix the chip row with "yet" (C1 wording) and set the chip borders in the arrow's magenta.
- Add the "so" line in the empty band y 910–1040 (script sentence, no new claim).

**11 close**
- Clickable QR and URL. The printed address looks like a raw IP to a non-technical judge; set the visible text to "hi-lite · live app" and keep the full URL in the href and appendix.
- Bottom 25% is empty and the story has no payoff on screen. Bookend slide 1: the "Part B" chip, struck there, returns unstruck beside "Their choice.", and kai's "can call for 10 mins?" bubble beside "Your words." (with the Dramatised tag). That is the script's last line as a picture.
- Nib is lime on lime; stand him on a paper sticker disc.

**03 idea**
- "on-device rules" is jargon for this panel. Chip → "stays on your phone".
- Struck "rewrite it for me": ink strike on grey-lilac is weak at 8 m. Use a 10 px strike in the slide-2 magenta.
- Nothing connects the highlighted phrase to the move card. Draw a short ink tick from the end of the highlight (x≈850, y 425) down to the card Nib holds.

**07 during**
- "before" and "after" headings still sit 65 px off their boxes (R2 item). Set `.heads` columns to `1fr 1.25fr 1fr` with the arrows inside the gaps.
- The slide never shows why "during" is empty. Put kai's lock-screen notification ("kai · 1:14 am", from screen 01) above "your reply •••" in the centre card: workshops are in class, hotlines are a call, 1:14 am is you and a phone.
- Empty band y 805–940: move the contrast row up to y≈860.

**01 problem**
- "Part B" has no referent until slide 5. Chip → struck "their slides", the draft's own words.
- Row 2's draft bubble ends 160 px before its arrow (R2 item). Stretch `.bub.mine` to the column or right-align.
- Typing dots pill is 95 × 45 px in grey on purple; scale 1.5× and use #fdfcff dots.

**04 heavy**
- Straight `"` marks in Titan One; the closing one sits outside the lime band. Use “ ” and take both inside the highlight.
- No Nib outside the phones on the "wow" slide: add the nod pose at 150 px between phones 2 and 3.

**06 bridge**: the best slide; leave it. Note for Q&A: the first tap reaches the numbers, the call reaches the person.

**Deck-wide**
- Nib is on 0, 3, 6, 11 only. The matrix promised "Nib beside the visual as presenter". Add `nib-tilt` at 160 px watching the arrows fall on 02, `nib-card` holding "your reply" on 07, Nib at the table on 10.
- Colour: 00–04 are five near-identical violets and 07–10 four near-identical teals, so the filmstrip reads as three blocks. Push 03 to grape #6a1d8f and 04 to #861a86; warm 09–10 toward #2f9a5a so daylight builds before the flood.
- The "night to daylight" arc has no hour after slide 4. A small ink clock chip in the 04 style ("1:14 am" on 01, "morning" on 11) costs two spans.

**Script**
- Slide 3: "rules on the phone, so your friend's text never enters the app" is a non sequitur. Say: "Coaching runs on the phone, so your draft never leaves it. Your friend's text never enters the app at all."
- Slide 9: open with "The brief asks for active empathy, inclusion and support. Each becomes something we can count."
- `[team name]` is still a placeholder in script.txt and slide 0 notes.

## 4. Three changes, under 2 hours total

1. **PDF pack (30 min).** Appendix cards as pages 14–23, QR and URL as links, delete the file-path line on card 9. Turns the PDF verdict from "partly" to "yes" for sources, safety and consent.
2. **Slide 9 as the demo recap (40 min).** Product pictures instead of icons, method line on every card, HMW words in the script. Impact 6.5 → about 7.5.
3. **Slide 10 with a real table (45 min).** Table scene, full-word pilot rows, "proposed with" line naming the IHL, IMPART LEVEL and Youth Corps. Feasibility 7 → about 8.

Next, 15 minutes each: swap and tag slide 8; ghost beam and single phone on 5; "yet" and "so" on 2.
