# Hi-Lite v2 — SPEC (v2 finalist A, canonical)

**Pitch:** When a friend texts "I'm so done lol", Hi-Lite coaches your reply. It never writes it.
**Repo:** reuse `hi-lite` (Collaboration95/hi-lite). v1 spec: hack/finalists/hi-lite/SPEC.md. Gen-2 detail: hack/v2/ideas/gen2/A-hi-lite-v2.md. Red team: hack/reviews/v2-gen1.md.

## The problem moment
1:14 am. A friend texts "honestly I'm so done lol". You care, so you type "don't stress bro, sleep early can already" and freeze over Send. Or a groupmate says "actually I've been seeing a psychiatrist", and the group's kind instinct is "poor thing, we'll take your slides". That quietly sidelines them. In Hart's Australian Teen MHFA trial, students gave better intended responses in a vignette. Measured peer-helping behaviours did not significantly improve at 12 months. Hi-Lite tests support at the moment of the reply.

## Who
Any 16–25 student who is the friend someone texts. Proposed first users include MOE Peer Support Leaders and HPB-trained IHL peer supporters.

## Entry point
Use the proposed 20-minute **Marker & Beam** table game as optional onboarding for the pocket tool at a peer-supporter club, CCA or PAYM youth night. Friends try a fictional draft and scan the card to open Hi-Lite. A student can also open it directly. During a real reply, on-device rules select a cue from the phrase library. Invite IHL peer supporters aged 18+ first, and approach IMPART LEVEL and Youth Corps Singapore about facilitating. Approach JC Peer Support Leader cohorts after agreeing consent arrangements with the school.

## The one flow (5 screens)
1. **Situation.** First and biggest: **"⚠ I'm worried they may be unsafe"**, which goes straight to the crisis bridge, before any typing. Then chips, with no login and no paste: `heavy text` · `they opened up` · `exhausted / numb` · `family / NS`. Subline: "their text stays out".
2. **Your draft.** You type only *your* reply. An on-device pasted-quote blocker runs, plus the two-beat safety gate. A quiet cue sits on heavy-text chips: "could 'done' mean more? You can ask directly."
3. **The coach (the wow).** For everyday use, rules on the phone select the highlighted span and move. The cloud model only handles fictional practice.
   - *Heavy text:* Nib the highlighter sighs at "sleep early can already" and squeaks a yellow streak under "don't stress bro". It holds up **one** dismissible move card: **"Name the weight"**. There is **no rewrite button**.
   - *They opened up:* Nib tips the **Balance Beam** (Avoid ← Equal teammate → Pity) toward *Pity* over "poor thing, we'll take your slides" and shows one move: **"Offer choice, not pity"**.
4. **Your words → Copy.** You rewrite in your own voice. Nib nods and the beam levels. With consent, "Copy to WhatsApp" logs a content-free local timestamp. That's the **reply copied** metric. Whether it was **sent** comes from the 7-day self-report. The friend replies (in the demo, labelled **"Dramatised"**): "actually yeah, can call for 10 mins?"
5. **Crisis bridge** (from ⚠, "talk to a person now", or a clear-risk gate). Nib caps shut and goes grey and still:
   - **"You're not their counsellor. Bring in an adult *with* them."**
   - **Danger now? Call 995 first.**
   - 1. If you feel able, ask directly (wording for practitioner review). You can get help even if you can't ask or they go quiet. 2. Stay in touch if safe. **Don't promise secrecy:** "I care too much to keep this secret, so let's tell someone together." 3. If you think they might not be safe, bring in a trusted adult now, even if they say no.
   - **SOS 1767** · **SOS CareText WhatsApp 9151 1767** · **mindline 1771** (WhatsApp +65 6669 1771).
   - "You don't have to carry this alone either."

Optional: **Practice mode** with 5 fictional SG scenarios (H2 Chem prelims, poly FYP groupmate, NS book-in Sunday, family clash, a facilitated safety drill) for daytime peer-supporter sessions.

## Wow moment (projector, 20 s)
Caption the everyday demo **On-device rules**. Messy draft → Nib's deadpan sigh → the marker **squeak** under "don't stress bro" → one move card. The camera shows **no "rewrite" button** → the student retypes in their own Singlish → the friend's reply bubble arrives. A 10-second second beat: the disclosure chip, with the beam tipping to "Pity" and then snapping level.

## Character
**Nib**, a chunky lime-yellow felt-tip highlighter with stubby arms, big eyes and a clickable cap.
- **Precedents named on the comparison slide:** HAILEY (feedback and suggested rewrites for TalkLife peer supporters), Kognito (simulated conversations), Grammarly tone and Koko. Hi-Lite tests whether **one cue on your own words** helps you preserve the friend's or teammate's choice.
- **Poses:** sweep-squeak · beam-tilt / card-hold · happy nod · **capped grey** (safety: still, matte, no jokes).
- **Voice:** "their text stays out" · "ask before you fix" · "equal teammate, not porcelain" · "your words, not mine".

## PS mapping
| Outcome | Screen | Behaviour metric | Barrier |
|---|---|---|---|
| ① Concrete, respectful action | 2–4 | **Reply sent offering a choice** (7-day self-report: did an opportunity arise? did you send a reply offering a choice?). Local copy taps measure copying. Blind-rate empathy on fictional vignettes against a static tip card using criteria informed by [EPITOME](https://behavioral-data.github.io/resources/pubpdfs/sharma2020computational.pdf#page=3). | Uncertainty ("I don't know what to say") |
| ② Inclusive spaces | Chip 2 + Balance Beam | "Equal-choice offer sent" (7-day self-report) and an attitude item on the same theme as BtL. The original BtL items are unavailable. | Benevolent stigma / pity, avoidance |
| ③ Help-seeking as strength | Crisis bridge | Bridge completion in practice, reported adult handoff where relevant, helper help-seeking willingness and the [WHO-5 wellbeing questionnaire](https://www.who.int/publications/m/item/who-ucn-msd-mhe-2024.01). | "Snitching" norm, secrecy |

## Evidence (safe wording from hack/research/anchors-verified.md + hack/v2/research/behaviour-evidence.md)
- **HAILEY (Sharma 2023, Nat Mach Intell):** In a 300-person TalkLife trial, feedback with suggested rewrites was associated with 19.6% higher expressed empathy in replies, and 38.9% higher among supporters who reported difficulty providing support. A secondary exploration of empathy scores had mixed results. Hi-Lite's youth draft cue remains untested. [Author manuscript, pp. 10–12](https://behavioral-data.github.io/resources/pubpdfs/sharma2023human.pdf#page=12)
- **Hart 2022:** "Teen MHFA improved students' intended responses to a peer in a vignette, while measured peer-helping behaviours did not significantly improve at 12 months." This is why the help sits at the moment.
- **Dazzi 2014:** "A review of 13 studies found no statistically significant increase in suicidal thoughts after participants were asked about suicide." The review concerns direct enquiry in studied settings. The draft-only safety gate still needs testing.
- **SG:** the hackathon brief cites a Beyond the Label evaluation suggesting a gap between awareness and supportive attitudes. Resource awareness was reported as **94.1% of 2,087 BtL programme participants (FY2025, secondary press)**. The original evaluation could not be independently verified. MOH reported in 2026 that 70% of young persons with mental health symptoms did not seek professional support, citing the 2024 National Youth Mental Health Study. HPB trained over 2,200 IHL student peer supporters in 2023.

## Safety
- The deterministic two-beat gate runs **before** any model call. Clear risk goes straight to the crisis bridge. Ambiguous SG hyperbole ("sian until want to die") gets a calm check-in with help already visible, and "just venting" never counts as proof of safety.
- Keep "talk to a person now" reachable on every screen. The bridge offers direct human help without making a diagnosis.

## Privacy
- The app has no chat import. Ask helpers to type their own reply and omit names. The on-device blocker checks for pasted friend quotes and can miss typed names or identifying details.
- **Practice mode (fictional drafts)** uses the cloud model via a server-side proxy that returns strict JSON `{span, zone, moveId}`. It never returns a generated reply.
- **Real conversations are on-device only in the pilot.** A typed draft can still name a classmate. Feedback comes from on-device pattern rules and a phrase library, with a small local model as a later option. Cloud practice uses fictional drafts. Any later live cloud mode would need explicit opt-in, verified retention terms and checked network logs. Give age-appropriate privacy information and a separate choice about pilot research.
- No accounts. Cache the crisis bridge after the first load and verify offline display on pilot devices. Calls and messages require service.

## What we added to fit the PS (vs the v1 Hi-Lite build)
1. Chip 2 becomes "they opened up", with the **Balance Beam** (outcome ②, benevolent stigma).
2. The crisis bridge is rewritten helper-first, including the [SOS guidance against promising secrecy](https://www.sos.org.sg/i-want-to-help-someone-who-has-suicidal-thoughts/) (outcome ③).
3. The on-device pasted-quote blocker + deterministic gate in `safety.ts`.
4. The content-free copy event and a separate seven-day question about sending a reply.
5. A printable "Marker & Beam" card for non-tech partner workshops.
6. Walk-with-you is excluded (it belongs to Plus-One).

## Distinctness
| | **A Hi-Lite v2** | B Care Label | D Plus-One |
|---|---|---|---|
| Who's struggling | the friend | anyone | me |
| When | the 1 am text / a disclosure | calm day → read on rough days | before the scary step |
| Hero | ① support | ② inclusion | ③ help-seeking |
| Wow | highlighter on *your* draft | the ramble stitches into a tag | +1 Pass + the plate clangs |

## What's new vs existing
- **Beyond the Label:** its mini-series suggests everyday actions. Hi-Lite offers a cue on the helper's draft and asks separately whether a reply was sent. [BtL half steps](https://beyondthelabel.sg/btl-mini-series)
- **Kognito Friend2Friend:** adolescents practise in a role-play simulation. Hi-Lite offers a cue when writing to a friend. [Kognito](https://kognito.com/solution/friend2friend/)
- **Empact's Chat Circles:** scheduled conversations pair young people with volunteer listeners. [MCCY](https://www.mccy.gov.sg/about-us/news-and-resources/launch-of-empact-s-chat-circles/)
- **MOE Peer Support Leaders and HPB-trained IHL peer supporters:** Hi-Lite's practice card and draft cue could complement existing school and campus peer-support programmes. [MOE](https://www.moe.gov.sg/news/parliamentary-replies/20210225-peer-support-network-programmes) · [HPB](https://www.hpb.gov.sg/schools/school-programmes/health-promoting-programmes-for-tertiary-institutions/)
- **ChatGPT:** can draft messages. Hi-Lite offers one cue from a fixed library. [OpenAI Academy](https://academy.openai.com/public/clubs/work-users-ynjqu/resources/chatgpt-for-any-role)

## Pilot + cost
- **Proposed outreach:** one IHL peer-supporter club, IMPART LEVEL and Youth Corps Singapore as possible facilitators, and one JC Peer Support Leader cohort after school consent arrangements. Ask practitioners to review the copy.
- **Month 1:** consent and baseline → table-game onboarding for the pocket tool, including ten minutes with fictional drafts, followed by optional everyday use. Compare Hi-Lite with a static tip card using seven-day self-report and blind vignette ratings.
- **Cost:** proposed free access for students. About S$380–620/year for hosting and model use at 1,000 active students, a planning estimate using the assumptions in PACK §8. Ask PAYM about local funding and consider NYC's Young ChangeMakers grant. Eligibility and caps are to verify.
