# R7 Sol UI/UX audit

**Projector 8.7/10.** At 1280×720 and 1920×1080, the cue, beam, next action and human-help route read together. A short browser viewport can fall back to a small, cropped phone frame. The practice beam can also contradict its caption or safety prompt.

**30–60 s video 9.0/10.** Kai's sweep and Mei's beam are legible as distinct beats. The cut depends on matching the copy and send actions on screen and using the recorded storyboard wording for Kai's labelled reply.

Checked the local preview at 390×844, 1280×720 and 1920×1080 CSS pixels, plus 1280×650 to simulate browser chrome on a 720p projector. The shared preview failed on a second resize to 1920×1080, so the timed passes used local Chromium against `http://127.0.0.1:5181`. Practice ran in scripted demo mode. Audio timings measure browser scheduling. Check playback and capture levels in the recording setup.

## R6 recheck

| # | R6 fix | R7 result |
|---|---|---|
| 1 | Clear-risk gate after Back | **Pass.** On phone, enter `kms`, Check, go back, then Check unchanged. Both demo and everyday modes reopen the bridge. In Edit, the automatic bridge returns to the unchanged text, and explicit **Copy reply** routes back to help. |
| 2 | Practice retry actions in frame | **Pass.** The new two-column FYP and H2 layouts put **Next chat** at y421–477 and **Talk to a person now** at y666–710 at 720p. Both actions also fit at 1080p. The safety drill opens the bridge and returns to its completion prompt. |
| 3 | Disclosure reveal clears the beam | **Pass.** The card rises 8 px in its slot. On the phone it stays below y423, with the labels at y379–409. On stage it stays in the draft column. Pity lights about 2.18–2.21 s after Check and all three labels remain visible through the paper snap and reveal. |
| 4 | Fictional copy handoff | **Pass in the app.** **Copy reply** shows “copied. opening the dramatised chat.” The prefilled composer opens about 0.45 s after the click. **Send in demo** adds the student's bubble and the storyboard reply begins to appear about 0.71 s later. PACK §4 still describes an external paste. |
| 5 | Larger stage sweep | **Pass.** Mid-stroke Nib is 48×36 px at 720p, 52×39 px at 1080p and still 24×18 px on phone. Kai's sentence fits on one line in the 880 px draft card at 1080p. Use a tighter insert for Nib's expression at full-width video export. |
| 6 | Dismiss persists into Edit | **Pass.** Dismiss Kai's card, then Edit. The original text stays and the cue and highlight stay hidden. Editing still triggers fresh feedback. |
| 7 | Privacy copy and size | **Pass.** The sheet explains fictional server practice, clipboard use and the optional copy timestamp. It fits in an 800 px stage column at 22 px (720p) and 24 px (1080p). The renamed clear button removed the test consent and copy timestamp and showed “cleared.” Back returned focus to Privacy on phone. |

**Other R7 checks.** `?chip=opened` opens Mei's prefilled draft directly in demo mode. Both table-game links open the local **Marker & Beam** facilitator card in a separate tab with **Print / Save PDF** available, preserving the original screen. The local card fits a 390 px viewport. The scripted Kai and Mei sends both show **Dramatised** beside the incoming reply. A custom Kai edit that still earned Nib's nod ended at the student's own bubble.

## Ranked fixes

1. **Suppress beam judgments while the practice safety check-in is visible.** In Poly FYP groupmate → **In your words**, level the beam, then replace the reply with `sian until want to die`. The check-in appears immediately beside a lime **Equal teammate** for about 450 ms. With `sian until want to die. poor thing, we'll take your slides`, the lime **Pity** classification remains after the check. Show a level, unscored beam while the check-in is visible, clear active lime labels immediately, and keep **Talk to a person** as the visual priority. The check-in, textarea and footer already fit.
2. **Match PACK §4 to the actual handoff and lock Kai's wording.** Replace **Copy to WhatsApp** → paste → send with **Copy reply** → prefilled dramatised chat → **Send in demo**. The checked variation ending “on call for a bit?” received a nod and sent successfully, then stopped at the outgoing bubble. Record the exact storyboard text and hold the incoming **Dramatised** label in the same crop. If using the presenter shortcut, mark the edit as scripted student typing so the accelerated text cannot look like a generated suggestion.
3. **Force stage layout in the projector launch links.** At 1280×650 CSS pixels, the automatic layout switches to a roughly 278 px-wide phone and clips the lower bridge at the window edge. The same URL with `&stage=1` keeps the full bridge readable. Carry `stage=1` on all desktop demo and recovery links, and rehearse fullscreen at 100% zoom. Keep `frame=1` for the lock-screen insert.
4. **Land practice approval with the beam.** In the FYP retry, “you left the choice with them” and the lime **Next chat** state start as the plank begins to move, while the active label still says **Pity**. Reuse the everyday rewrite's settled-zone callback to trigger the caption and CTA accent when **Equal teammate**, Nib's nod and the clack arrive together. Keep **Next chat** usable throughout.
5. **Confirm a custom send using the action the presenter just took.** After a free-typed **Send in demo**, the outgoing bubble appears and the badge says “reply copied”. Change the badge to **sent in this demo** or omit it beside the outgoing bubble and persistent **dramatised chat** header. Keep fictional incoming replies limited to the matched storyboard wording.

## Filming notes for PACK §4

Record a 1920×1080 **content** viewport at 100% zoom. Use `?demo=1&clean=1&stage=1` on the desktop shots. Start on `&screen=draft` for Kai. Use `&screen=situation` to show the second chip being selected. For a Mei pickup, `&chip=opened` starts directly on the prefilled draft. Use `&screen=sent` for a chat pickup and press **Send in demo** to capture the incoming bubble. Let **On-device rules · Dramatised demo** persist across each fictional example, using the in-app source label on the coach when legible. Drop the extra caption in chat where its own label is visible, and keep **Dramatised** inside the incoming bubble. Record tab audio.

| Time in slide 5 | Action and hold |
|---|---|
| 00.00–03.00 | Start on Kai's prefilled **Your draft**. Hold “don't stress bro, sleep early can already” and the instruction to leave the friend's message out. |
| 03.00–08.00 | Click **Check draft** at 03.00. Sigh around 03.47, squeak and stroke around 04.26, card snap around 05.07. Use a tighter insert from 03.10 to 04.90 that includes the area above the draft, then return to the full card and Nib. The card sequence settles by about 05.42. Duck the narration over the squeak. |
| 08.00–11.00 | Hold **Name the weight**, the marked draft, the dismiss × and **Edit my reply** in the same frame. |
| 11.00–16.00 | Click **Edit my reply** at 11.00. Show the student editing at 11.25. The deterministic pickup uses `Ctrl+.` at 11.25 and finishes around 13.63. Nib nods around 14.25. Hold “eh sounds damn heavy lah. still awake? want to vent or just sit on call?” through the next click. |
| 16.00–20.00 | Click **Copy reply** at 16.00. The fictional composer opens around 16.45. Click **Send in demo** at 17.00. Kai's “actually yeah, can call for 10 mins?” starts appearing around 17.71. Hold the incoming bubble and its **Dramatised** label through 20.00. |
| 20.00–25.00 | Cut to Situation at 20.00. Click **they opened up** at 20.35 and **Check draft** at 20.85. Keep the draft, all three labels and Nib in frame. The beam reaches **Pity** and the paper snap starts at about 23.03. The card reaches full opacity around 23.23. Hold **Offer choice, not pity** through 25.00. |
| 25.00–30.00 | Click **Edit my reply** at 25.00. Show the student editing at 25.25. `Ctrl+.` completes “still keen on Part B or want to split?” around 26.97. The clack, **Equal teammate**, Nib's nod and “you left the choice with them” land around 28.08. Hold the question and beam through 30.00. |

The 30 s cut fits PACK slide 5 at **1:35–2:05**. For a standalone 45 s cut, use **00.00–04.00** for Kai's 1:14 lock-screen insert with `?demo=1&clean=1&frame=1`, then run the 30 s cut at **04.00–34.00**. Hold Mei's level beam through **36.00**. Click **Copy reply** at **36.00**, **Send in demo** at **37.00**, and hold **“ok can, I keep Part B”** with **Dramatised** from about **38.00–45.00**.

For PACK slide 7, use the first **I'm worried they may be unsafe** button or `&bridge=1&stage=1` for a direct pickup. Cut the music and hold the full bridge with the emergency action, trusted-adult instruction and contact blocks in frame. If filming table-game onboarding for slide 3, capture the facilitator card directly so the projector stays on the intended tab.
