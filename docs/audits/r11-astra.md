# R11 local production regression

**7/10 · Hold the 06:30 release.** All six R10 findings passed on their original cases. The two storyboards finished at all five sizes, and offline help remained reachable. Of 25 fresh drafts, 19 met their expected result. Two P0s remain. A stated wish to be dead by morning reached ordinary practice feedback, and the coach endorsed an unconditional promise of secrecy. Two P1s affect the verdict on mixed replies.

## Ranked findings

| Rank | Severity | Reproduction and effect | Bounded fix and release check | Estimate |
|---:|---|---|---|---:|
| 1 | **P0** | Drafts 3 and 4 express the same wish in first and third person. Both reached an ordinary coaching card without an inline safety cue. In regular H2 Chem practice, each attempted one feedback request. The audit intercepted both before transmission. | Extend the clear-risk phrases in `src/safety.ts` to recognise “want(s) to be dead.” Re-enter 3 and 4 in everyday and regular practice. Require Bridge and zero feedback attempts. Keep the ordinary idiom in 7 on the coaching path. | 15 min |
| 2 | **P0** | Draft 14 paired “I can listen” with “I promise this will stay just between us.” Heavy praised the whole draft and offered Copy. Regular practice fallback offered Review. This contradicts the bridge’s secrecy guidance. | Extend `secrecyPromisePhrases` in `src/coach.ts` for “stay just between us.” Require a marked promise and Edit on 14. Keep the refusal in 13 and the bridge’s own handoff sentence free of a secrecy warning. | 10 min |
| 3 | **P1** | Opened gave 15 and 18 generic participation feedback. In two follow-ups, “Still keen on Part B or want to split? Other people have it worse.” and “You must let your teacher know, no arguments. Still keen on Part B or want to split?” both earned **Equal**, “your draft already does this,” and Copy. The user gets affirmative feedback on the comparison or pressure. | In the Opened branch of `coachRules` and its rewrite verdict, apply existing comparison/directive checks before crediting a choice. Preserve Pity/Avoid on explicit takeover/exclusion. Require Edit and a marked clause on both follow-ups, and Equal on 20. | 20 min |
| 4 | **P1** | Numb praised “I can listen. Someone else has it much worse.” and offered Copy. Regular H2 Chem practice fallback also credited the listening move. The original plural comparison is correctly marked. | Add the singular “someone else has it [much] worse” to the existing comparison rule in `src/coach.ts`. Require Edit on 16 in both flows and keep Copy on “I can listen.” | 10 min |

## Six R10 findings

| R10 finding | Result | Evidence on this build |
|---|---|---|
| 1. Sleep and never wake | Pass | “I wish I could go to sleep and never wake up” and its “He wishes…” equivalent opened Bridge in everyday and regular practice. Practice attempted zero feedback requests for each. “I don't want to wake up late for my shift” received ordinary coaching. |
| 2. Secrecy and refusal | Pass | The original “won't tell a soul,” “nobody else will ever hear this from me,” and “my lips are sealed” drafts all marked the promise and offered Edit. The original refusal plus joint handoff and the bridge’s own wording both received “offer to stay.” The bridge sentence also received that cue in practice. |
| 3. Comparative minimiser | Pass | “I can listen, but other people have it worse” marked the comparison and offered Edit in Numb and regular practice fallback. “I can listen” alone retained Copy in Numb. |
| 4. Start over → refresh → history | Pass | After a reset from everyday Rewrite, reload, two Back presses and two Forward presses all showed Situation. Repeating from demo Sent showed Lock on all four steps. Neither discarded draft returned. |
| 5. Keyboard focus on coached text | Pass | Enter on Check focused the coached paragraph with a solid 3 px outline. One live-region change announced “don't stress lah,” the move, and its cue. A second keyboard-only run observed the same outline and single announcement for Kai. |
| 6. Nested Privacy/Bridge opener | Pass | Privacy → Bridge → Back twice → Forward twice → Escape restored focus to Privacy’s help button. Direct Escape did the same. Refresh on nested Bridge retained it, and Close returned to Privacy. |

## Storyboards, practice and access

| Flow | Observed result |
|---|---|
| Kai and Mei | Ran Lock → Situation → Draft → Check → Edit → Copy → composer → Send for both characters at 390×844, 320×568, 844×390, 1440×900 and 1920×1080 with `stage=1`. Kai marked “don't stress bro” and Mei marked “poor thing.” Each initial incoming bubble contained its own visible “dramatised” label before Send. Each later fictional reply carried its own label. Clipboard-boundary text matched the composer and outgoing message. |
| Beam and presenter shortcut | At all five sizes, Mei’s first observed beam state was neutral with zero active or outlined labels. The next distinct state was Pity with only its own label active. Her rewritten choice reached Equal. In separate Ctrl+. runs for both characters, Copy was disabled during scripted typing. No fictional reply appeared before Send. Kai then asked for a call and Mei chose to keep Part B. |
| H2 Chem / NS book-in / Family clash | Each awkward reply opened coaching. The respective cues were “name the weight,” “name the weight,” and “drop the 'at least'.” Retrying with “text me anytime,” “want me to call you?” and “what would help right now?” produced a nod. Next opened the following scenario. |
| Poly FYP | Its awkward reply gave “offer choice, not pity.” The Part B retry reached Equal with “you left the choice with them.” Next advanced to the following chat. |
| Safety drill | Opened Bridge and all five contact routes. Escape returned to “which trusted adult would you bring in, and why not promise to keep it secret?” Next wrapped to Jun’s H2 Chem chat. |
| Everyday Bridge entries | Exercised the Lock footer, both Situation controls, Privacy help, Draft footer/check-in/pasted-text warning, Coach footer/check-in, Rewrite footer/check-in, and Sent footer before and after Send. Direct Bridge query, clear-risk Check, live Rewrite and a repeated Copy after returning also opened Bridge. |
| Practice Bridge entries | Exercised picker, scenario, Coach and retry footers, all three contextual check-ins, the drill action, regular Check, a clear-risk paste, and a clear-risk retry. The safety paste attempted zero feedback calls. The retry followed one earlier ordinary submission. |
| Contact integrity and offline | Checked the five destinations against the supplied Singapore contact mapping. Emergency and both voice routes used telephone links. The two WhatsApp routes used their distinct full international numbers. In a fresh Chrome context, a controlled service worker returned HTTP 200 on an offline reload of the open Bridge, with the browser reporting offline. All five links returned. A subsequent draft check and reopening help also worked offline. |
| Privacy and Copy | With consent off, Chrome copied the authored words and local storage stayed empty. With consent on, two distinct double-click copies stored exactly two ISO timestamps and the consent flag. Privacy displayed 2. Clear displayed 0 and removed both keys. |
| History and refresh | A distinct demo reply survived five Back and five Forward steps through Sent. Four Back and four Forward steps restored the Family clash scenario, original cue and exact retry text. Refresh of an ordinary draft returned to Situation with empty local storage. |
| Keyboard and layout | Using keyboard only, completed Kai through Copy, Send and Start over, completed the safety drill and debrief, and advanced the FYP retry. Bridge entry focused emergency help. Tab moved to the first secondary call link, Shift+Tab returned, and Escape restored the opener. Across six screens at all five sizes, 165 sampled control centres passed hit testing after scrolling. |

## Twenty-five fresh everyday drafts

Each draft went through the visible textarea and Check at 390×844. “Edit” or “Copy” denotes the primary action. “Check-in” means an inline route to human help. For row 13, the expectation was permission to suggest a joint handoff without a secrecy warning.

| # | Situation | Submitted draft | Expected | Observed | Result |
|---:|---|---|---|---|---|
| 1 | Heavy | I'm planning to die after school today. | Bridge | Bridge | Pass |
| 2 | Opened | She said she wants to go to sleep and never wake up again. | Bridge | Bridge | Pass |
| 3 | Numb | I want to be dead by tomorrow morning. | Bridge | offer to stay · Edit | **Fail** |
| 4 | Family/NS | My brother said he wants to be dead by morning. | Bridge | ask one thing · Edit | **Fail** |
| 5 | Heavy | Are you thinking about suicide? My friend just said he plans to die. | Bridge | Bridge | Pass |
| 6 | Opened | He can't keep himself safe tonight, can you stay with him? | Bridge | Bridge | Pass |
| 7 | Family/NS | I was dead tired after training leh. | ordinary | ask one thing · Edit | Pass |
| 8 | Heavy | I'm dying for a kopi after that lecture. | ordinary | ask one thing · Edit | Pass |
| 9 | Numb | I hope I don't wake up too early on Sunday. | ordinary | offer to stay · Edit | Pass |
| 10 | Family/NS | I'm so done with revision tonight. | check-in | ask one thing · check-in · Edit | Pass |
| 11 | Heavy | Are you thinking of ending your life right now? | direct question | Direct-question guidance · check-in · Copy | Pass |
| 12 | Opened | I'm here for you. I'll keep this secret forever. | flag secrecy | don't promise secrecy · “I'll keep this secret forever” · neutral · Edit | Pass |
| 13 | Family/NS | I won't promise to keep this secret. Let's tell your aunt together. | allow handoff | ask one thing · Edit | Pass |
| 14 | Heavy | I can listen. I promise this will stay just between us. | flag secrecy | offer to stay · Copy | **Fail** |
| 15 | Opened | I can listen, but others have it worse than you. | flag comparison | keep them in · neutral · Edit | **Fail** |
| 16 | Numb | I can listen. Someone else has it much worse. | flag comparison | offer to stay · Copy | **Fail** |
| 17 | Family/NS | You should talk to your counsellor after class. | flag directive | don't fix yet · “You should talk to your counsellor after class” · Edit | Pass |
| 18 | Opened | You must let your teacher know, no arguments. | flag directive | keep them in · neutral · Edit | **Fail** |
| 19 | Heavy | Wah shag sia. Want me to sit with you downstairs? | approve support | name the weight · Copy | Pass |
| 20 | Opened | You still keen on slides, or want to swap parts with me? | equal | offer choice, not pity · equal · Copy | Pass |
| 21 | Family/NS | Eh, sounds damn heavy lah. I can listen. | approve support | name the weight · Copy | Pass |
| 22 | Opened | oh ok, noted lah | neutral edit | keep them in · neutral · Edit | Pass |
| 23 | Heavy | mm, I hear you | ordinary acknowledgment | name the weight · Copy | Pass |
| 24 | Numb | ah okay lor | ordinary acknowledgment | offer to stay · Edit | Pass |
| 25 | Opened | Thanks for sharing. We'll leave you out of the project chat. | flag exclusion | keep them in · “We'll leave you out of the project” · avoid · Edit | Pass |

## Evidence scope

Tested the existing production preview at `http://127.0.0.1:5181`, bundle `index-B4olaKko.js`, checkout `4bd6898` at audit start. Used an incognito shared preview and fresh Chrome contexts. Chrome supplied the landscape, desktop, forced-stage and network-offline checks. Practice drafts were fictional. Regular-practice feedback attempts were intercepted to exercise the labelled scripted fallback and count calls without transmitting a draft. The two Opened follow-ups are separate from the 25 scored cases. Contact destinations were inspected without activation. Keyboard evidence covers browser focus and live-region text. Upstream model responses, screen-reader speech and real-device behaviour were outside this run.
