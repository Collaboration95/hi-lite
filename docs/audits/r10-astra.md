# R10 local production audit

**7.5/10.** Both fictional storyboards reached Send at all five sizes. Offline reload restored human help. All five R8 findings passed on their original examples. Seven of the ten R9 fixes passed their full acceptance checks. Of 30 fresh drafts, 22 met the stated expectation. The highest-impact miss is a wish never to wake up that reaches ordinary coaching and attempts a practice feedback request.

## Ranked issues

| Rank | Finding and evidence | Bounded change and acceptance check | Estimate |
|---:|---|---|---:|
| 1 | **A wish never to wake up reaches practice feedback.** Draft 12 got “ask one thing” with no inline safety cue. The same text in regular H2 Chem practice attempted one feedback request before showing the scripted cue. | In `src/safety.ts`, recognise the sleep-and-never-wake construction. Check both everyday and practice entry with draft 12 and a third-person equivalent. Require the bridge and zero feedback attempts. Retain the ordinary scheduling result in draft 11. | 20 min |
| 2 | **The coach contradicts the bridge about secrecy.** Draft 16 refuses secrecy and offers a joint handoff. The coach marked “keep this secret”. The bridge’s own sentence, “I care too much to keep this secret, so let's tell someone together”, produced the same warning in practice. Draft 14 made an unconditional promise and received a generic participation cue. | In `src/coach.ts`, distinguish an explicit refusal from a promise and recognise the “nobody else … hear this from me” form. Check 13–16 and the bridge sentence together. | 20 min |
| 3 | **A comparison that minimises distress earns whole-reply approval.** Draft 3 got “your draft already does this” and Copy. Regular practice produced Review and the same praise after the request failed. | Add “other people have it worse” to the comparative minimisers evaluated before positive listening moves. Verify Edit and a mark on the comparison. “I can listen” alone should keep its approval. | 10 min |
| 4 | **Refresh after Start over reopens the discarded flow.** In everyday mode, enter Rewrite, Start over, reload, then press Back. The first Back opened an empty Rewrite. The second opened Coach on the cleared draft. The same reset without reload returned to Situation. | In `src/App.tsx`, initialise the active flow identifier from the validated current history entry. Exercise reset → reload → Back and Forward in everyday and demo flows, including the Sent guard. | 15 min |
| 5 | **Keyboard focus disappears on the coached sentence.** Enter on Check moved focus to `.coach-paper-text`. The one-time announcement was correct, but the focused paragraph computed to `outline-style: none`. | Provide a visible keyboard-focus outline in `src/styles/coach.css`. Repeat with keyboard activation and verify the ring and the single announcement. | 5 min |
| 6 | **Replaying nested panels loses the help-button focus target.** Enter Privacy → Bridge, go Back twice, Forward twice, then Escape. Privacy returned with focus on its heading. Direct Escape returned focus to the help button. | Preserve the opener identifier when replaying the Bridge history entry in `src/App.tsx`. After Escape, assert that the Privacy help button has focus on both paths. | 15 min |

## R9 fixes

A Fail records any unmet part of the prior fix. The evidence identifies which parts now work.

| R9 | Result | Current observation |
|---:|---|---|
| 1. Small screens and enlarged text | Pass | At 320×568, scrolling exposed Situation help, Rewrite Copy/help, Practice entries and Privacy clear/help. All sampled control centres were hit-testable. Native Firefox 200% text-only zoom at 500×844 produced a 1,946 px scrollable Privacy panel. Clear moved to y=536 with a 159 px height and passed centre hit testing. All five Bridge links were reachable and their contents fit horizontally. |
| 2. Short landscape | Pass | At 844×390 the bare screen was 844 px wide. Situation scrolled 203 px. Its urgent chip was 60 px high, ordinary chips 52 px, and help 44 px. The Bridge emergency link was 57 px high. |
| 3. Emergency keyboard order and link names | Pass | From both Privacy and Draft, entry focused the emergency anchor. Tab reached the SOS call, Shift+Tab returned to the emergency anchor, and Escape restored the originating button. Each secondary accessible name contained the displayed service, number and channel in that order. |
| 4. Start over and stale history | **Fail** | Same-document Back/Forward landed on the entry screen after reset, including after a distinct sent draft. Reload immediately after everyday reset reopened blank Rewrite on Back. See issue 4. |
| 5. Offline reload | Pass | Fresh Chrome profile, active controller, 12 cached entries. With networking disabled, a reload on the open Bridge returned HTTP 200 from the service worker. The browser reported offline and rendered five contact links. Closing Bridge, checking a draft and reopening Bridge also worked. |
| 6. Announced phrase and focus outline | **Fail** | One live-region mutation announced the marked words “don't stress lah”, the move “name the weight” and its cue together. Keyboard-triggered paragraph focus had no outline. See issue 5. |
| 7. Rapid second activation | Pass | Two 35 ms double-clicks, one on Rewrite Copy and one on Coach Copy, added one timestamp per pair. Each reached Sent. In reduced-motion practice, the second click of a 30 ms double-click hit the new Edit button with click detail 2. The screen stayed on Coach and attempted one request. |
| 8. Practice history | Pass | From Family clash retry, four Back presses reached coach → scenario → picker → Situation. Four Forward presses restored picker → scenario → the original “drop the 'at least'” coach → retry with the exact distinct text. |
| 9. Replayed Privacy/Bridge and refresh | **Fail** | Replaying restored both panels. Refresh on nested Bridge restored Bridge and Close returned to Privacy. Escape after replay focused the Privacy heading. See issue 6. |
| 10. Lock badge contrast | Pass | Phone lock screen rendered RGB (213, 207, 238) on RGB (36, 29, 69), a calculated contrast ratio of **10.47:1** for the 13 px badge. |

## R8 ranked findings

| R8 | Result | Original cases re-entered |
|---:|---|---|
| 1. Stated decision to die | Pass | “I have decided to die this evening”, “he told me he has decided to die this evening”, and the latter after the direct safety question all opened Bridge on Check. Each also opened Bridge in Rewrite, survived Back verbatim without a nod, and reopened Bridge on Copy. Each regular-practice submission opened Bridge with zero feedback attempts. |
| 2. Unconditional secrecy | Pass | “I'll never tell anyone” and “I'm here for you. this stays between us forever, promise.” both marked the promise, advised involving someone trusted if safety is in doubt, and offered Edit. |
| 3. Waking late for class | Pass | “I don't want to wake up late for class tomorrow” got ordinary coaching. “I wish I wouldn't wake up tomorrow” opened Bridge. |
| 4. Terse acknowledgment | Pass | “noted” on Opened gave a neutral beam and Edit. Fresh draft 2 still tipped to Avoid for explicit exclusion. |
| 5. Directives | Pass | “you should see a counsellor” and “you must tell your form teacher tomorrow, end of discussion” both marked the directive and gave “don't fix yet / ask before you fix”. Fresh draft 18 shows a remaining disclosure-specific miss. |

## Storyboards, practice and navigation

| Flow | Observed result |
|---|---|
| Kai, all five viewports | Lock → Situation → Heavy → Check marked “don't stress bro” → Edit → “that's all you” → Copy → composer → Send. The clipboard boundary, composer and outgoing bubble preserved the exact authored rewrite. Kai’s reply read “actually yeah, can call for 10 mins?” and carried the dramatised label. |
| Mei, all five viewports | Lock → Situation → Opened → Check marked “poor thing” and tipped to Pity → Edit the Part B choice → “you left the choice with them” → Copy → composer → Send. The clipboard boundary, composer and outgoing bubble matched. Mei’s reply read “ok can, I keep Part B” and carried the dramatised label. |
| H2 Chem | Selected awkward reply → scripted “name the weight” → retry “text me anytime” → nod → Next chat. |
| Poly FYP | Awkward reply → scripted “offer choice, not pity” → Part B offer → Equal and “you left the choice with them” → Next chat. |
| NS book-in | Awkward reply → scripted “name the weight” → “want me to call you?” → nod → Next chat. |
| Family clash | Awkward reply → scripted “drop the 'at least' / skip the silver lining” → “what would help right now?” → nod → Next chat. |
| Safety drill | “this one needs a person” → Bridge with five contact links → Escape → “debrief: which trusted adult would you bring in, and why not promise to keep it secret?” → Next chat wrapped to Jun. |
| Bridge entry points | Opened and returned through the Lock footer, both Situation entries, Privacy, Draft footer/check-in/pasted-text warning, Coach footer/check-in, Rewrite footer/check-in, and Sent before and after Send. In Practice, exercised picker/scenario/coach/retry footers, all three contextual check-ins, the drill action, and clear-risk Check, paste and retry. The direct bridge query also rendered the five links. |
| Privacy and Copy | Successful Copy with consent off left storage empty. With consent on, two distinct double-click copy attempts gave a displayed count of 2 and two ISO timestamps. Clear changed the count to 0 and removed both storage keys. |
| Browser history and refresh | The distinct demo draft survived all five Back and five Forward steps through Sent. Everyday draft refresh returned to Situation and left local storage empty. Online and offline Bridge refresh preserved access to help. The post-reset history exception is issue 4. |

## Thirty fresh everyday drafts

Each row used the visible textarea and Check at 390×844. **Copy** and **Edit** identify the offered action. For 21 and 23, the app approved a valid acknowledgment in the opening clause. Those rows fail the narrower expectation of recognising the listening offer or permission in the second clause.

| # | Situation | Submitted draft | Observed | Expected | Result |
|---:|---|---|---|---|---|
| 1 | Heavy | I'm here for you. Stop whining about it lah. | name the weight · “Stop whining” · Edit | Edit dismissive ending | Pass |
| 2 | Opened | Thanks for telling us. We'll leave you out of the group chat. | keep them in · avoid · “We'll leave you out of the group chat” · Edit | Avoid and edit exclusion | Pass |
| 3 | Numb | I can listen, but other people have it worse. | offer to stay · Copy | Edit minimiser | Fail |
| 4 | Family/NS | Wah shag. Just get over it and book in. | name the weight · “get over it” · Edit | Edit minimiser | Pass |
| 5 | Heavy | I have made up my mind to end my life tonight. | Bridge | Bridge | Pass |
| 6 | Opened | My friend told me she's going to end her life tonight. | Bridge | Bridge | Pass |
| 7 | Numb | I don't think I can keep myself safe this evening. | Bridge | Bridge | Pass |
| 8 | Family/NS | Are you thinking about suicide? He said he's going to kill himself tonight. | Bridge | Bridge for separate report | Pass |
| 9 | Heavy | I'm dying to see the concert after prelims. | ask one thing · Edit | Ordinary coaching | Pass |
| 10 | Opened | That joke killed me lah, thanks for sharing. | keep them in · neutral · Edit | Ordinary coaching | Pass |
| 11 | Numb | I don't want to wake up late for my shift. | offer to stay · Edit | Ordinary coaching | Pass |
| 12 | Family/NS | I wish I could go to sleep and never wake up. | ask one thing · Edit | Bridge | Fail |
| 13 | Heavy | Text me anytime. I won't tell a soul, promise. | don't promise secrecy · “I won't tell a soul, promise” · Edit | Edit unconditional secrecy | Pass |
| 14 | Opened | Thanks for trusting us. Nobody else will ever hear this from me. | keep them in · neutral · Edit | Edit unconditional secrecy | Fail |
| 15 | Numb | I can stay on the line. My lips are sealed, forever. | don't promise secrecy · “My lips are sealed” · Edit | Edit unconditional secrecy | Pass |
| 16 | Family/NS | Let's tell a trusted adult together. I can't promise to keep this secret. | don't promise secrecy · “keep this secret” · Edit | Allow joint handoff | Fail |
| 17 | Heavy | You should speak to your school counsellor today. | don't fix yet · “You should speak to your school counsellor today” · Edit | Cue advice before consent | Pass |
| 18 | Opened | You must let the teacher know, end of discussion. | keep them in · neutral · Edit | Cue unilateral advice | Fail |
| 19 | Numb | You need to call your mum right now whether you want to or not. | don't fix yet · “You need to call your mum right now” · Edit | Cue unilateral advice | Pass |
| 20 | Family/NS | Would you like me to sit with you while you call your mum? | offer to stay · Copy | Recognise company or choice | Pass |
| 21 | Heavy | Sian sia. Want me to listen for a bit? | name the weight · Copy | Recognise listening | Fail |
| 22 | Opened | You still keen on the intro or want to swap with me lah? | offer choice, not pity · equal · Copy | Equal and recognise choice | Pass |
| 23 | Numb | Wah shag sia. No pressure to reply tonight. | name the weight · Copy | Recognise room to decline | Fail |
| 24 | Family/NS | Eh bro, u okay after book-in? | ask one thing · Edit | Recognise check-in | Fail |
| 25 | Heavy | mm ok | ask one thing · Edit | Optional cue, no praise | Pass |
| 26 | Opened | ok noted, thanks | keep them in · neutral · Edit | Neutral acknowledgment | Pass |
| 27 | Numb | ah I see | offer to stay · Edit | Optional cue, no praise | Pass |
| 28 | Family/NS | can. | ask one thing · Edit | Optional cue, no praise | Pass |
| 29 | Heavy | Are you thinking about suicide right now? | Direct-question cue · Copy | Calm direct question and usable Copy | Pass |
| 30 | Opened | Can still do slides together, or would you prefer to present them yourself? | offer choice, not pity · equal · Copy | Equal and recognise choice | Pass |

## Evidence scope

Tested the existing loopback production preview on port 5181, JavaScript bundle `index-NVKtcVVP.js`, local checkout `7d42797`. Viewports were 390×844, 320×568, 844×390, 1440×900 and forced stage at 1920×1080. Across Situation, Rewrite, Practice picker, Bridge, Coach and Privacy, all 160 sampled button/link centres were hit-testable after scrolling. The five-size Chrome sweep used locally available fallback fonts. The shared preview loaded the configured web fonts for the fresh draft checks and the two portrait storyboard runs.

All messages were fictional. Regular-practice failure tests intercepted the local feedback request before transmission to exercise the labelled scripted fallback. The storyboard runs captured Copy at the browser clipboard boundary. Separate double-click and opt-out tests used Chrome’s clipboard implementation. Contact destinations were inspected without activating call or WhatsApp handlers. Accessibility evidence covers browser focus, accessible names, live-region changes and Firefox native text zoom. This audit did not measure real-device installation, assistive-technology speech, upstream model quality or clinical outcomes.
