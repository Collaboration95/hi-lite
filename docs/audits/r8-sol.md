# R8 Sol UI/UX audit

**Projector 9.0/10.** At 1280×720 and 1920×1080, the draft, cue, next action and human-help route fit together. The beam reads as a clear second beat. With `stage=1`, the bridge also fits at 1280×650. Nib’s moving marker is the smallest important detail on stage.

**Video 9.2/10.** Both student edits and both labelled demo replies play through at 1920×1080. The full-frame highlight and beam carry the story. The final cut needs the fiction and typing labels, the real copy/send actions and an audible squeak and clack.

Reviewed the local preview at 390×844, 1280×720 and 1920×1080 against SPEC, PACK §§2 and 4, and the rubric’s communication and feasibility criteria. Also checked the 390×690 phone edge and 1280×650 projector edge. Timings below are from browser visual changes. Practice used the scripted demo mode. Screenshots are in `/tmp/hi-lite-r8-sol.zWMFEQ/`.

## R7 and R7b recheck

| Check | Observed result |
|---|---|
| R7 #1 · Safety check-in versus practice beam | **Pass.** After approving an FYP retry, I replaced it with `sian until want to die. poor thing, we'll take your slides`. The beam went neutral on the same frame as the check-in. Approval and the lime CTA accent cleared, the beam stayed neutral, and **Talk to a person** remained in view. |
| R7 #4 · Practice approval lands with the beam | **Pass.** At 720p, **Equal teammate**, **you left the choice with them** and lime **Next chat** appeared in the same sampled frame, about 1.00 s after the replacement edit began. The dark **Next chat** was already visible during the transition. |
| R7 #5 · Custom send confirmation | **Pass.** A free-typed Kai variation earned the nod and ended with the outgoing bubble and **sent in this demo**. Both storyboard edits showed the scripted incoming reply with **Dramatised** inside its bubble. |
| R7b · Capped quote and storyboard framing | **Pass for the shots.** Kai’s and Mei’s quotes had zero scroll range at all three requested sizes. On phone, Mei’s beam labels ended at y409 and the settled card began at y423. On the stage the card and beam stayed in separate columns. Long phone quotes capped at 250 px at 390×844 and opened at the marked phrase. Page Up/Down scrolled inside the quote. The outer coach scroll remains clipped in a shorter viewport, as detailed below. |
| R7b · Approval follows the exact draft | **Pass.** After `text me anytime` earned a nod, replacing it with `stop whining lah` cleared the nod before Copy. The composer used the changed text and Send ended at the student’s bubble. On phone, a clear-risk replacement opened the bridge. Back retained the new text and calm check-in without approval. Copy reopened the bridge. |
| R7b · Direct helper question | **Pass in everyday Draft, Coach and Edit.** `Are you thinking about suicide?` showed “asking directly is okay. if they say yes, talk to a person now.” Coach kept the disclosure beam neutral and showed no move. Edit kept the help action and no nod. Practice Draft and Retry still use the generic check-in for the same question. |
| R7b · Neutral thanks | **Pass.** In **they opened up**, `thanks for telling us` showed **keep them in** and “thank them, then carry on as normal” with a neutral beam. |

## Ranked fixes for the next two hours

1. **Restore outer coach scrolling on a short phone.** At 390×690, a long disclosure quote left **Edit my reply** at y668–727 and **Talk to a person now** at y735–779. A scroll over the outer screen left `scrollTop` at 0. The later `.screen { overflow: hidden }` in `src/styles.css` wins over the single-class `.coach` rule in `src/styles/coach.css`. Give `.screen.coach` vertical scrolling and preserve the inner cap. Recheck scrolling outside the quote, reach both buttons at 390×690, and keep the three storyboard viewports in the same framing. ~25 min.
2. **Use the direct-question line throughout Practice.** In the Poly FYP chat, the same `Are you thinking about suicide?` showed “worried about your safety or theirs?” in Draft and Retry and the specific direct-question line in Coach. Use the existing direct-question distinction in both Practice editors. Keep the help action and neutral beam. ~20 min.
3. **Align PACK §4 with the app and lock the exact edit.** Replace the WhatsApp paste direction with **Copy reply → prefilled dramatised chat → Send in demo**. Use the exact Kai edit below. The free-typed “on call for a bit?” variant earned a nod but ended at the student’s bubble. ~5 min.
4. **Add the fiction, source and typing overlays before export.** `clean=1` removes the general demo tag. Add **Dramatised demo** where specified below and keep the in-app **Dramatised** on each incoming bubble. Put **Scripted student typing** over every `Ctrl+.` edit. Keep **On-device rules** on the everyday examples and identify the practice footage as scripted. ~15 min.
5. **Give the sweep a readable full-frame beat.** The moving Nib measured 52×39 px at 1080p. Preserve its lead-in, duck narration over the squeak, and use **Nib marks one phrase** during the walkthrough. Hold the finished lime phrase and **Name the weight** together. Check the exported shot at normal playback size. ~10 min.

## Final filming plan

Capture the browser content at **1920×1080**, 100% browser zoom. Export every shot as a full frame. Use the wide lock screen for the opener and its 42 px notification text. Record tab audio. Rest the cursor in the margin during each hold. Let the bridge play in silence.

Keep the in-app **Dramatised demo** above Kai’s notification on the opener. From the first cut through the end of each clip, place **Dramatised demo** in the top-right safe area, 64 px from the right and top, at approximately 28 px in a high-contrast label. In chat keep **Dramatised** immediately above the incoming reply text inside its bubble. On other beats, place the callout in the lower-left safe area, around x72/y920. The sources **On-device rules** and **Scripted practice** can share the lower-left line with the action callout when both need to be visible.

| Pickup | Exact local URL |
|---|---|
| Kai lock screen | `http://127.0.0.1:5181/?demo=1&clean=1&screen=lock&stage=1` |
| Situation | `http://127.0.0.1:5181/?demo=1&clean=1&screen=situation&stage=1` |
| Kai’s prefilled draft | `http://127.0.0.1:5181/?demo=1&clean=1&screen=draft&stage=1` |
| Mei’s prefilled draft | `http://127.0.0.1:5181/?demo=1&clean=1&chip=opened&stage=1` |
| Bridge pickup | `http://127.0.0.1:5181/?demo=1&clean=1&bridge=1&stage=1` |
| Practice picker | `http://127.0.0.1:5181/?demo=1&clean=1&practice=1&stage=1` |
| Optional framed lock insert | `http://127.0.0.1:5181/?demo=1&clean=1&screen=lock&frame=1&stage=1` |

In the everyday Edit screens, `Ctrl+.` types Kai’s `eh sounds damn heavy lah. still awake? want to vent or just sit on call?` or Mei’s `still keen on Part B or want to split?`. The Kai edit finishes in about 2.38 s and nods at 2.98 s. Mei’s finishes in about 1.72 s and the level beam and approval land at 2.83 s. The composer opens about 0.45 s after Copy. The incoming bubble starts about 0.71 s after Send. Use the full Copy and Send sequence to preserve those on-screen actions.

### Product demo · 45 s

| Time | Picture, action and callout |
|---|---|
| 00–04 | Open **Kai lock screen**. Hold the 1:14 notification and its native label. |
| 04–07 | Cut to **Kai’s prefilled draft**. Hold “don't stress bro, sleep early can already” and “your reply only. leave their message out.” Add **On-device rules**. |
| 07–15 | Click **Check draft** at 07.00. Sigh at about 07.46, stroke and squeak at about 08.26, card starts at about 09.06. Hold the mark, **Name the weight**, dismiss × and **Edit my reply** in frame. |
| 15–20 | Click **Edit my reply** at 15.00 and press `Ctrl+.` at 15.25. Add **On-device rules · Scripted student typing** while the text changes. Hold on the exact student edit and Nib’s nod from about 18.23. |
| 20–24 | Click **Copy reply** at 20.00 and **Send in demo** at 21.00. Hold Kai’s “actually yeah, can call for 10 mins?” with its label from about 21.71. |
| 24–29 | Cut to **Situation**. Click **they opened up** at 24.35 and **Check draft** at 24.85. Add **On-device rules** again. Show the full beam as **Pity** and the cue appear at about 27.02. |
| 29–36 | Click **Edit my reply** at 29.00 and press `Ctrl+.` at 29.25. Use **On-device rules · Scripted student typing** while the text changes. Keep the full beam in frame for the clack and **Equal teammate** landing at about 32.08. Hold the Part B question. |
| 36–45 | Click **Copy reply** at 36.00 and **Send in demo** at 37.00. Hold the incoming “ok can, I keep Part B” with its label from about 37.71 to the end. |

The 04–34 segment is the 30 s cut for PACK slide 5 at 1:35–2:05. The edit lands on the Part B question and level beam.

### Walkthrough · 82 s

| Time | Picture and actions | Exact callout |
|---|---|---|
| 00–06 | Start on **Situation**. Hold **I’m worried they may be unsafe** above the everyday chips. | Human help before typing |
| 06–18 | Click the safety button. Hold the full bridge with the 995 action, trusted-adult instruction and contact blocks. The **Bridge pickup** restores the same panel if a take needs it. | Bring in a trusted adult |
| 18–24 | Click **Back** at 18.00 and **heavy text** at 19.25. Hold the prefilled reply and its field instruction. | On-device rules · Type your reply only |
| 24–32 | Click **Check draft** at 24.00. Give the squeak room at about 25.26. Hold **Name the weight**, the highlighted words and the dismiss ×. | On-device rules · Nib marks one phrase |
| 32–42 | Click **Edit my reply** at 32.00 and press `Ctrl+.` at 32.25. Click **Copy reply** at 37.50, **Send in demo** at 38.50, and hold Kai’s labelled incoming bubble from about 39.21. | On-device rules · Scripted student typing → Copied into the demo chat |
| 42–50 | Cut to **Mei’s prefilled draft**. Click **Check draft** at 44.00. Hold **Pity** and **Offer choice, not pity** from about 46.17. | On-device rules · Let your teammate choose |
| 50–57 | Click **Edit my reply** at 50.00 and press `Ctrl+.` at 50.25. Keep the Part B question and all three beam positions in frame. Hold the settled **Equal teammate** from about 53.08. | On-device rules · Scripted student typing → Equal teammate |
| 57–65 | Cut to **Practice picker**. Select **Poly FYP groupmate** at 59.00, **Try the awkward one** at 61.00 and **Check draft** at 63.00. Show the in-app **Fictional** badge on the prompt. | Scripted practice · Fictional chats |
| 65–70 | Hold the practice cue once it lands at about 65.17. Keep **Edit my reply** in view. | Scripted practice · One cue to try |
| 70–82 | Click **Edit my reply** at 70.00. Type `still keen on Part B or want to split?` manually from 71.00 to about 77.00. Hold the level beam, approval and **Next chat** through 82.00. | Scripted practice · Try again in your own words |
