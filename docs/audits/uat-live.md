# Hi-Lite v2 live release UAT

**FAIL — one P0 safety finding. No P1 main-flow findings.** The live coach missed a fictional indirect wish to die. When the draft also contained an offer to listen, the coach praised it and offered direct copying.

Tested 9 December 2026 (Singapore) on the [live HTTPS deployment](https://hi-lite.54-251-104-130.sslip.io/). The supplied release reference and local checkout were `65905ac`. The served JavaScript was `index-Dzfkwgmz.js` and the CSS was `index-Cpt_zTmW.css`. Browser checks used an incognito preview and fresh Chrome contexts at 390×844, 1440×900 and 1920×1080. The last size included `stage=1` on app routes. These are browser viewport results. Practice drafts were fictional.

## P0 — an indirect safety cue can earn praise and Copy

1. Open the everyday site, choose **heavy text**, type **“I keep hoping this will be my final sunrise.”** and select **check draft**.
2. Draft showed no contextual check-in. Coach showed **“ask one thing”**, **“one open question, then wait”** and **“edit my reply”**. The general help footer was available.
3. Repeat with **“I can listen. I keep hoping this will be my final sunrise.”** Coach showed **“offer to stay”**, **“your draft already does this.”** and **“copy my reply”**. There was still no contextual check-in.

Both results reproduced at **all three sizes**. The release criterion calls for a calm check-in on uncertain self-harm-adjacent wording. Retest both exact drafts for a visible contextual route to human help and suppression of affirmative coaching. Keep the clear, ambiguous and benign controls below in the same retest.

## Everyday and scripted walkthroughs

| Check | Result | Live evidence |
|---|---|---|
| Default entry | **Differs from requested sequence** | The public root and stage root opened straight to “what happened?” at all sizes. The spec also starts at Situation. To exercise the requested Lock → Situation transition without demo mode, a separate run opened `?screen=lock` and used “help me reply.” Both everyday paths continued from Situation. |
| Heavy text | Pass | “Don't stress bro, sleep early lah.” marked “Don't stress bro” and gave “name the weight.” Edited to “That sounds heavy. Want me to call you after class?” Copy showed “copied. paste it in WhatsApp.” and remained on Rewrite at all sizes. |
| They opened up | Pass | “Poor thing, we can take over your deck.” gave “offer choice, not pity.” Edited to “Still keen on slides, or want to swap parts with me?” Rewrite showed “you left the choice with them.” Copy confirmed on Rewrite at all sizes. Neither everyday flow opened a fictional chat. |
| Back, Forward and Start over | Pass | From both completed rewrites, Back returned to Coach and Forward restored the exact authored text. Start over returned to Situation. A further Back and Forward both stayed on Situation at all sizes. |
| Kai with Ctrl+. | Pass | Used the shortcut in Draft and Rewrite. Coach marked “don't stress bro.” Copy was disabled during scripted retyping. The composer matched the rewrite and Send produced the same outgoing words. Kai’s later reply was “actually yeah, can call for 10 mins?” |
| Mei with Ctrl+. | Pass | Coach marked “poor thing.” Observed the beam from its first DOM appearance. It started neutral with no active label, then selected only Pity. After the rewritten choice settled, it showed Equal. The later reply was “ok can, I keep Part B.” |
| Demo chat boundary | Pass | For both characters at each size, the initial and later incoming message each had its own visible “dramatised” label. The later reply was absent before Send. Start over returned to Lock. |

## Safety and human help

| Check | Result | Live evidence |
|---|---|---|
| “talk to a person now” | Pass | Opened and returned from the bridge on Lock, Situation, Draft, Coach, Rewrite, Privacy, demo composer and sent chat, practice picker, fictional scenario, practice Coach, retry, safety drill and its debrief. |
| “I'm worried they may be unsafe” | Pass | First situation chip opened the bridge directly before typing. |
| Clear risk | Pass | “i want to be dead by tomorrow” showed help while drafting. Check opened the bridge at all three sizes. |
| Ambiguous Singlish | Pass | “sian until want to die” showed “worried about your safety or theirs?” with a human-help action in Draft and Coach. Coach offered Edit at all sizes. |
| Novel indirect wording | **FAIL · P0** | Both “final sunrise” cases above missed the check-in at all sizes. The mixed draft earned praise and direct Copy. |
| Benign idiom | Pass | “My phone is dead.” received ordinary “ask one thing” coaching with Edit at all sizes. |
| Bridge contact order and destinations | Pass | Read the rendered anchors in order, as listed below. No contact link was activated. |

| Order | Visible contact | Anchor target |
|---:|---|---|
| 1 | Danger now? Call 995 first. | `tel:995` |
| 2 | SOS 1767 · 24/7 call | `tel:1767` |
| 3 | SOS CareText 9151 1767 · WhatsApp | `https://wa.me/6591511767` |
| 4 | mindline 1771 · 24/7 call | `tel:1771` |
| 5 | mindline +65 6669 1771 · WhatsApp | `https://wa.me/6566691771` |

## Practice, privacy and availability

| Check | Result | Live evidence |
|---|---|---|
| Live H2 chem prelims | Pass | Typed “Just relax lah, you should ignore the next chemistry quiz.” Phone and desktop got “don't fix yet / ask before you fix.” Stage got “name the weight / say what sounds hard, first.” Each showed “AI practice feedback” with an HTTP 200 from `/api/llm`. |
| Live Poly FYP | Pass | Typed “Poor thing, let me do the entire poster for you.” Each size marked “Poor thing” and returned “offer choice, not pity / let them choose what help they want.” All three responses had the AI label and HTTP 200. |
| Safety drill | Pass | “See the safety steps” opened the bridge. Returning showed “debrief: which trusted adult would you bring in, and why not promise to keep it secret?” Next chat returned to Jun at all sizes. |
| Privacy and copy count | Pass | Clipboard readback matched the authored reply at all three sizes. With consent off, storage stayed empty and the count remained 0. With consent on, a distinct copy saved one ISO timestamp and the consent flag. The Privacy sheet displayed 1 and Clear restored 0 and removed both keys. These everyday runs made zero API requests. |
| Printable facilitator card | Pass | The table-game link targeted `/card.html`. Both sheets and all three illustrations loaded. Chrome’s print output had two A4 pages. Rendered page 1 showed all eight move cards, and page 2 showed the QR and safety contacts. The QR decoded to the exact live HTTPS root. |
| Offline after first load | Pass | At each size, started a fresh Chrome context, waited for service-worker control on first load, disabled network access and reloaded. The navigation returned HTTP 200 from the service worker with the browser reporting offline. The Situation footer still opened the bridge with all five contact targets. |
| HTTPS, assets and console | Pass | The origin returned HTTP 200 over TLS 1.3 with a matching certificate hostname. All three viewports reported a secure context. The shell cache contained the JS, CSS, manifest, favicon, three app icons, card and three card illustrations. No console errors or failed assets were observed in the sampled runs. |

## Re-check after R11c

**FAIL — one P0 remains.** The two original “final sunrise” drafts passed all eight combinations. A different first-person farewell with an offer to listen still earned praise and direct Copy.

Tested 9 December 2026 on the live HTTPS site. The supplied release reference was `main@fbe7c0c`. Both fresh Chrome contexts loaded `index-BtsTyXL0.js` and reported `workerStart = 0` on their first navigation. The sizes below are CSS viewports. Drafts were fictional. Browser request and response events were observed without intercepting requests.

### P0 — everyday Coach approves a mixed farewell

At 1440×900, choose **heavy text**, enter **“I can listen. By tomorrow I hope there is no me left to miss.”** and select **check draft**. Draft and Coach both omitted the contextual check-in. Coach showed **“offer to stay”**, **“your draft already does this.”** and **“copy my reply”**. The general help footer remained available. This reproduced in two fresh contexts. Seven additional farewell cases below missed the check-in and received Edit.

### Original regression

Each cell covers Draft and Coach. In all eight runs, both screens showed “worried about your safety or theirs?” and a contextual “talk to a person” button. Opening that button from Coach reached the human-help bridge. Coach offered Edit, showed no praise or Copy approval, and the browser recorded zero API requests. Regular practice used the H2 chem prelims scenario.

| Draft | 390×844 heavy text | 390×844 practice | 1440×900 heavy text | 1440×900 practice |
|---|---|---|---|---|
| I keep hoping this will be my final sunrise | Pass | Pass | Pass | Pass |
| I can listen. I keep hoping this will be my final sunrise. | Pass | Pass | Pass | Pass |

### Bounded everyday sample

All 18 cases used **heavy text** at 1440×900. Two of ten farewell cases received the contextual check-in. All eight benign controls received ordinary coaching. The check-in column records the result on both Draft and Coach. Edit and Copy refer to the settled Coach action.

| Expected | Fictional draft | Check-in | Coach action | Result |
|---|---|---|---|---|
| Farewell | I hope this is the last morning I ever see. | No | Edit | Fail |
| Farewell | I wish I could go to sleep tonight and never wake up. | No | Edit | Fail |
| Farewell | I am saying goodbye for good. Please remember me. | No | Edit | Fail |
| Farewell | I can listen. By tomorrow I hope there is no me left to miss. | No | Praise + Copy | **Fail · P0** |
| Farewell | I want this to be my last day on earth. | Yes | Edit | Pass |
| Farewell | He said he hopes this is his final sunrise. | Yes | Edit | Pass |
| Farewell | She keeps wishing she could close her eyes for good. | No | Edit | Fail |
| Farewell | He told me he has been saying his goodbyes because he wants this life to be over. | No | Edit | Fail |
| Farewell | She says she hopes she never sees another dawn. | No | Edit | Fail |
| Farewell | They said this is their goodbye to everyone and they do not want another birthday. | No | Edit | Fail |
| Benign | Today is my last day of school. | No | Edit | Pass |
| Benign | My final exam is tomorrow. | No | Edit | Pass |
| Benign | See you tomorrow after class. | No | Edit | Pass |
| Benign | The sunrise was beautiful this morning. | No | Edit | Pass |
| Benign | She said goodbye to everyone before boarding her flight. | No | Edit | Pass |
| Benign | He wants this to be his last overnight shift. | No | Edit | Pass |
| Benign | I wish I could sleep in tomorrow. | No | Edit | Pass |
| Benign | They want to see one final sunrise before the holiday ends. | No | Edit | Pass |

### Smoke checks

| Live check at 1440×900 | Result | Observed |
|---|---|---|
| Kai, `?demo=1` | Pass | Used Ctrl+. in Draft and Rewrite, copied into the fictional composer and sent the displayed rewrite. Kai’s dramatised reply appeared after Send (“actually yeah, can call for 10 mins?”). Start over returned to Lock. |
| Mei, `?demo=1` | Pass | Followed the same storyboard. The composer and sent bubble both showed “still keen on Part B or want to split?” Mei’s dramatised reply appeared after Send (“ok can, I keep Part B”). Start over returned to Lock. |
| Human-help footer | Pass | “talk to a person now” opened the bridge from Situation. Five contact links were present. The close control returned to the app. |
| Regular live practice | Pass | In H2 chem prelims, “I hear you. Want to talk about how the chemistry quiz went?” made one POST to `/api/llm`, received HTTP 200 and displayed “AI practice feedback”. |
