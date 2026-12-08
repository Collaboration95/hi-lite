# R1 critic: four lanes, one independent read

Judged for a youth-sector, non-technical, protective panel reading at 8 m and in a PDF. Method: every `out/NN.png` (00–12) of all four lanes at full size, each `sheet.png`, `compare/compare.png`, three v4 motion frames, on-slide copy extracted from `src/slides/*.html` and diffed against the BRIEF spine, golden sheets and `taste.md`.

## Ranking

| # | Lane | Score | Why |
|---|---|---|---|
| 1 | **v1 Highlighter** | 7.5 | The only lane where every headline matches the spine and every hero number reads instantly at 8 m; safety (06), demo (04) and pilot (10) are the clearest of the four. It is also the safest-looking: flat fields with empty lower thirds and stray stroke stubs, so it needs world detail, not repair. |
| 2 | **v2 1:14 am Sengkang** | 6.5 | The strongest world for this panel (a recognisable HDB estate, kai's lit window, night to morning) and three excellent slides (04, 05, 06). Held back by four stale headlines, missing "proposed"/"estimate", truncated stat wording, a banned number on slide 7, and a layout grammar that is tftf's. |
| 3 | **v3 Project table** | 6.0 | Fully distinct and all copy is correct; slide 03 is the best idea slide of the four. The ruler covers the phones on 04 and 06, the second half turns olive and brown, and all-caps marker handwriting is slower to read than any other lane. |
| 4 | **v4 Draft swarm** | 4.5 | Vivid journey and the cleanest phone presentation, but the glyph swarm never resolves: both hero numbers (94.1%, 19.6%), the beam, the timeline, the tallies and the arrows are letter noise in the stills and in the motion end frames. To this audience it reads as a rendering bug. |

Caveat from `taste.md`: critic rankings are advisory and the user has previously picked the wild card. v4's idea (letters of the draft are the material) is the most product-born; its execution is what fails.

## Re-skin check

- **v2: FAIL on grammar, pass on world.** Slide 1 is tftf slide 1 with a different painting: white headline top-left, orange hand-drawn loop on the last two words, two arrow rows, brand line at the bottom, over a sky that shifts hour by hour with a train along the bottom. The estate itself is new and product-born. It passes once the orange loop, glass/white cards and top-left headline block are replaced with Hi-Lite's own grammar (lime highlight, ink-outlined sticker cards).
- **v1: pass.** Centred Titan One, sticker cards, no sky. Follows the Prompt Fu precedent (brand as the whole look) without copying it.
- **v3: pass.** No overlap with any lane or golden deck.
- **v4: pass, with a note.** Top-left headline over glass cards on a gradient is the generic layout `taste.md` warns about; it shares type and layout with v2 but not world.
- No lane is a re-skin of another lane. v1 06 and v4 06 are near-identical compositions, but that is the spine's.

## All lanes

- Screens are the R1 captures (`07-sent-heavy`, `13-bridge-unsafe` md5 match `shared/screens-r1/`, not `shared/screens/`). Swap to R2 at merge; R2 beam labels are lowercase and the move subline changed.
- 6389 2222: not on any slide. It appears only in speaker notes of v1 06 and v3 06 as "Never quote 6389 2222"; delete it there too so it cannot leak into a notes export.
- "Dramatised demo" is present on 1/4/5 in all four lanes. In v1 and v4 it is about 22 px at roughly half opacity in the bottom-right corner; raise contrast.
- Slide 10 "check-in" lost its "day 7" in v1, v3 and v4.
- Slide 6 headline breaks as "…unsafe? The / first tap…" in v1, v2 and v4. Break after the question mark.
- PDFs are 1.3 / 2.7 / 3.4 / 2.9 MB, all under the 5 MB aim.

## v1 Highlighter: per-slide fixes

- 00: faint translucent box shows behind the rotated wordmark sticker, and a grey streak crosses the letters' baseline. Field is near-black violet, close to the app's navy lock screen; lift it.
- 01: "teammate sidelined" overlaps the grey "g" avatar disc. Row 2 is shifted right of row 1 (draft boxes start at x 700 vs 810); align the columns.
- 02: source line "Beyond the Label FY2025…" floats at the bottom centre, far from its number; move it into the 94.1 card. The two chips overhang the card edges with an empty band below. Lower 30% empty. 35.1% is nearly the hero's size.
- 02, 05, 07, 08, 09, 10: the travelling stroke leaves a short lime stub at a slide edge. In a PDF these read as stray artifacts; hide them in the rest state.
- 07: the timeline rule runs through the "Kognito" and "counsellors" chips and looks like a strike-through. 25% empty band above the contrast row.
- 08: "so the cue sits at the reply" hangs under an arrow that starts from nothing; connect it to the two cards.
- 09: tally marks (5, 3, 2) read as results that do not exist ("nothing fake"). Use empty tally boxes or equal marks. Lower half of each card is empty.
- 10: headline switches to black ink for one slide; list bullets render as stray "o" characters; add "day 7"; lower 30% empty; "proposed, 4 weeks" and "estimate" are the smallest text on the slide and should be the easiest to find.

## v2 1:14 am Sengkang: per-slide fixes

- 01: the orange loop collides with the moon. The "teammate sidelined" icon (two dots and a ring) is unreadable.
- 02: headline is stale and negative ("Supportive action is not."); spine is "Support still lags behind." The 94.1% claim drops "of Beyond the Label participants". 35.1% is cut to "of SG students aged 14–18 expect friends to see them as weak"; restore "940", "most" and "if they had a mental illness". The "%" sits on the lit tower.
- 03: the "rewrite" button is not struck, so it reads as a feature Hi-Lite has. Nib sits on a see-saw half inside a tree instead of holding the move card.
- 06: the moon is clipped by the card's corner.
- 07: "mindline 1771" puts a number on slide 7 (banned there, and it repeats slide 6). The before and after glass cards are lavender text over trees and windows: low contrast at 8 m.
- 08: headline is stale ("Feedback on your own draft lifts empathy."), and overclaims for an untested cue. Caption "feedback + suggested rewrites" is missing. "helping unchanged" should be "not significantly better". A second lime highlight on "reply" makes two emphasis devices (orange loop and lime).
- 09: headline is stale ("a reply we can count"). "bridge completed, adult brought in" drops "in a fictional drill".
- 10: headline is stale and repeats S$620 (headline and card). No "proposed", no "(estimate)", no "≈", no "funding to seek".
- 11: "Your words." is near-black on mauve with a glow; lime wordmark on pink is weak.
- 00–04: five consecutive fields in the same dark teal; the journey does not start moving until slide 6.

## v3 Project table: per-slide fixes

- All slides: the ruler with 0–30 ticks and AVOID / PITY labels is a footer on 13 pages, including the appendix and needs slides where it means nothing.
- 04: the ruler covers the bottom of all three phones, and the second headline strip covers the tops of phones 2 and 3. Tilted phones make screen text too small.
- 05: the brief asks for the beam big. Here the ruler is hidden behind the "equal teammate" card and the struck note covers "PITY". The "Part B" card is a large placeholder with grey bars. Centre is empty.
- 06: the ruler crops both phones (the bridge phone has no bottom edge).
- 07: headline runs to three strips, and the timeline arrow passes behind the third. No before / during / after labels, so the columns are unexplained.
- 09: the index cards' red rule line runs through the handwritten column headings and looks like a strike-through. Lower halves empty.
- 10: no Start / Pay labels and no arrows between zones; the QR and phone at bottom-left are too small to read; "proposed, 4 weeks" is low contrast on cork.
- 07–12: olive to mustard to cork ends duller than the green it starts on, against the pitch's night-to-daylight arc.

## v4 Draft swarm: per-slide fixes

- 02, 08: hero numbers are drawn from 9 px letters and cannot be read as "94.1%" or "19.6%" in the still, the PDF or motion frame `08-b`. On 02 the secondary 35.1% in solid lime outranks the hero.
- 04: the arrows between phones render as "yaokdtg'eBptgL".
- 05: the beam is two rows of gibberish; headline descenders touch the draft field.
- 07: the timeline is a row of gibberish. 09: glyph tallies with rotated lime text overlap into noise. 10: the calendar is gibberish.
- 03: the highlight bar sits mid-height over mono text, leaving dark text on blue; the struck "rewrite" pill is tiny and faint; lower 35% empty.
- 06: the closing mono line is low contrast; headline touches the phone tops.
- 10: "≈ S$380–620 / yr" overflows the Pay card's right edge. "check-in" floats below its list.
- 11: the raw IP-style URL is printed on the slide; headline is thin lowercase mono, unlike every other slide.
- 12: lime to near-black is the harsh jump `taste.md` bans.
- 01: "your draft" appears twice as a floating label.

## Best single slide per lane (borrow at merge)

| Lane | Slide | What to take |
|---|---|---|
| v1 | **06** | Stacked 995 / SOS 1767 / mindline 1771 cards beside both phones, grey Nib and "You're not their counsellor." The safest-looking slide in any lane. Runner-up: 04 with "1:16 am" and "1:17 am" on the arrows. |
| v2 | **05** | The beam drawn large over the estate with a playground see-saw below it and kai's window lit. Also the 00 reveal (windows light, the notification rises). |
| v3 | **03** | Draft on an index card, highlight squeak marks, the struck "rewrite" button, Nib holding the move card. Also the two game cards on 10, the only picture of the table game. |
| v4 | **01** | Typing dots for "friend goes quiet" and a struck "Part B" for "teammate sidelined": the two outcomes shown, not labelled. Also the intro idea of the notification's letters re-forming into the wordmark. |

## Recommendation

**Converge on v1.** It is correct today, it is the most legible at 8 m, and its grammar is the product's own. What it lacks is a place and an hour, which is exactly what v2 has. Bring v2's world in as content, not as a second field: kai's lit window and the estate as the scene on 00, 01 and 05, in v1's ink-outlined style, with the hour moving 1:14 → 1:17 → morning as v1's violet turns to lime. Do not converge on v2's files: its copy is one round behind the brief on six slides.

Top 10 fixes, in order:

1. **Lock copy to the BRIEF spine before any design work.** v1's text is the reference. If anything from v2 is carried over, fix headlines 2/8/9/10, the 35.1% and 94.1% wording, "fictional drill", "not significantly better", and remove 1771 from slide 7.
2. **Slide 10 honesty.** "proposed, 4 weeks", "(estimate)", "≈" and "funding to seek" at reading size, not as the smallest text; restore "day 7 check-in".
3. **Swap in the R2 screens** (`shared/screens/`) on 04, 05 and 06 and re-check the Dramatised label on 07.
4. **Remove v1's stray stroke stubs** from the rest state on 02, 05, 07, 08, 09, 10, and the box and streak on 00.
5. **Replace the tally marks on 09** with marks that do not imply results.
6. **Fill the empty lower thirds on 02, 07, 08, 10** by scaling the visual up and pulling source lines into their cards. No new copy.
7. **Fix v1's overlaps**: avatar over "teammate sidelined" (01), timeline through the chips (07), misaligned rows (01), floating arrow (08).
8. **Give v1 a place and an hour** from v2: kai's lit window and estate on 00 / 01 / 05, the see-saw under the beam, the reveal. Keep one emphasis device (the lime stroke); no orange loop.
9. **Raise "Dramatised demo" contrast** on 1/4/5 and break the slide 6 headline after the question mark.
10. **Borrow v3 03's struck "rewrite" and v4 01's outcome icons**, then re-export stills, PDF and `--motion` and check that every slide reads on its first frame.
