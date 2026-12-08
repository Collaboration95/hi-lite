# Hi-Lite final video trust review

| Export | Verdict | Release decision |
|---|---|---|
| Presentation · 4:54.73 | **REVISE** | The unsafe contact wording and the claim that Kai received a call are resolved. Complete the bridge view, correct caption timing and finish the slide 9 label before release. |
| Demo · 0:45 | **RELEASE** | Kai’s and Mei’s incoming bubbles are labelled, both edits identify the student as the writer, and the pending beam has neutral labels. |
| Walkthrough · 1:22 | **RELEASE** | The first tap opens the full contact sheet. The practice segment distinguishes the scripted recording from what live practice sends to the server. |

## Must fix before 12:00 SGT

1. **Slides owner — slide 6, 2:35.60–3:08.63.** At 2:51 the centre phone runs off the bottom of the encoded frame after step 1. The large contact rows are correct and readable. The viewer misses step 2 about safe contact and secrecy, and the closing support line. In `06-bridge.html`, use the full landscape bridge already visible at walkthrough 0:09 for a readable hold within the existing slide time. Keep the emergency-first order and four channel-labelled rows.
2. **Presentation pipeline — subtitle cues 42–45 and 67–69 in particular.** The words match the VO, but the timing can pair speech with the wrong instruction. At about 2:50.3 the narrator is saying the emergency number while cue 42 still says to bring in an adult. Cue 43 first displays the emergency instruction at 2:51.190, and stays up into the SOS instruction. At about 4:25.8 the narrator is giving the training count while cue 67 still concerns invitations. Align the 75 cues to phrases in the final audio in `scripts/media/pres/render.mjs`, which currently assigns duration by character count. Remux the corrected English track and export the matching SRT. Check the contact sequence with captions enabled.
3. **Slides owner — slide 9, 3:47.17–4:13.13.** The example under “Respectful action” already has a local “dramatised” label. This measures slide is the remaining fictional excerpt without the scene-wide “Dramatised demo” badge requested in v1. Add the same badge in `09-measures.html` and retain the local label. Refresh the deck before the presentation pipeline renders the final export.

## Disposition of all eight v1 fixes

| v1 rank | Status | Evidence in the final exports |
|---:|---|---|
| 1 · Bridge channels and full view | Partial | Presentation 2:35.60–3:08.63 puts the emergency route first. The phone and enlarged rows agree. The VO specifies separate WhatsApp numbers. Walkthrough 0:06–0:18 shows the full guidance. The presentation still crops it. |
| 2 · What the tap does and when help is available | Landed | Slide 6 reads “One tap shows who to contact.” Slide 7 says human help is there any time, with “whenever you’re worried” under the contacts. The walkthrough shows the choice screen opening before typing. |
| 3 · Privacy by mode | Landed | At 1:03–1:20 the presentation distinguishes on-phone everyday checks, a fictional practice draft sent to the server for one cue, made-up details and no chat import. At walkthrough 1:00 the recording says “Scripted practice” and the second line explains what live practice sends. |
| 4 · Risk and fictional outcome | Landed | The opener says “may feel brushed off” and “team decides for them.” It attributes no subsequent silence to the helper. At 4:45–4:50 the VO and captions say Kai asks for a call and the groupmate chooses to keep Part B. |
| 5 · Fiction labels | Partial | Slides 1, 3, 4, 5, 7 and 11 and the embedded demo carry the scene badge. Slide 4’s first and later incoming messages each carry a local label, as do the Kai and Mei chats in the standalone demo and the Kai chat in the walkthrough. Slide 9 labels its sole quoted message locally. The outstanding scene badge is identified above. |
| 6 · Subtitles and source lines | Partial | The MP4 has a default English mov_text track. All 75 cue texts and timings match the sidecar. A local transcription of the final AAC confirms the spoken content, including the contact digits, privacy qualifier, untested youth cue and cost scope. The 36-second product clip at 1:59.60–2:35.60 has no VO to caption. The historical figures now have source lines. Some cue boundaries still drift across phrases. |
| 7 · Cost scope | Landed | Slide 10 displays an estimate of S$380–620 for hosting and model use per year for 1,000 active students. The VO repeats that scope. The four-week pilot and hosts are proposed, and funding is described as sought. |
| 8 · Pending beam | Landed | In the demo at 0:26.3 and the walkthrough at 0:45 and 1:03.8, the takeover draft is visible with all three position labels neutral. The filled “pity” result appears afterward. The later student edit earns the level result. |

## Cross-checks

**Contacts.** Presentation slide 6 and the full walkthrough bridge agree digit for digit with PACK §10 and the service listings. Emergency call 995 appears first, SOS call 1767 is separate from CareText WhatsApp 9151 1767, and mindline call 1771 is separate from WhatsApp +65 6669 1771. The three spoken numbers and captions agree. The retired number occurs in none of the reviewed exports. [SCDF](https://www.scdf.gov.sg/home/about-scdf/emergency-medical-services) · [SOS](https://www.sos.org.sg/contact-us/) · [MOH mindline service channels](https://www.moh.gov.sg/newsroom/national-mindline-1771-to-provide--round-the-clock-support-for-mental-health/)

**Research figures.** Slide 2 attributes 94.1% to Beyond the Label FY2025 via the organiser’s problem statement, 35.1% of 940 Singapore students aged 14–18 to Pang 2017, and the on-screen 70% help-seeking figure to MOH. Slide 8 cites Hart 2022 for the 12-month result and Sharma 2023 for 19.6% among 300 TalkLife peer supporters. The narrator calls the Hi-Lite youth cue untested. Slide 10 attributes the 2023 count of over 2,200 trained IHL peer supporters to HPB via MOH. Every research figure has an on-screen source. The pilot duration, follow-up and budget are planning quantities. [Pang](https://doi.org/10.1136/bmjopen-2017-016432) · [MOH help-seeking figure](https://www.moh.gov.sg/newsroom/public-consultation-on-proposed-guidelines-to-support-young-persons--access-to-mental-health-services/) · [Hart](https://doi.org/10.1186/s12889-022-13554-6) · [Sharma](https://doi.org/10.1038/s42256-022-00593-2) · [MOH training count, paragraph 9](https://www.moh.gov.sg/newsroom/speech-by-mdm-rahayu-mahzam-senior-parliamentary-secretary-ministry-of-health-ministry-of-law-at-the-motion-debate-on-advancing-mental-health-on-7-february-2024/)

**Authorship and clinical claims.** Across the exports, Hi-Lite highlights a phrase and offers a cue. The student writes the revised words, copies them and uses a separate demo send action. The practice sample is identified as fictional. The psychiatrist is part of a character’s disclosure. No video claims the app diagnoses, provides therapy, writes a reply or has demonstrated a clinical outcome.

**Review scope.** Inspected frames decoded from each delivery MP4, including every presentation slide, the embedded demo, both standalone chats, privacy disclosure, bridge and three pending-beam beats. Compared the muxed captions with the SRT and checked an independent, word-timed transcription of the encoded narration. Speech timings quoted above are approximate. SHA-256 prefixes are `f7b202532838` (presentation), `3e62f8b07b7f` (SRT), `0b059a4f3c1a` (demo) and `63a7b9a7cc48` (walkthrough).

## Re-check (v3)

**RELEASE.** All three presentation findings are resolved. No must-fix remains. The reviewed MP4 runs **4:54.733**, within the five-minute limit. SHA-256 prefixes are `f6760e51e8ae` for the MP4 and `68b76319abcd` for the SRT.

**Slide 6.** Decoded frames at 2:36, 2:51 and 3:07 show the complete landscape bridge. “Danger now? Call 995 first.” appears above all four contacts. The cards read SOS call **1767**, SOS CareText WhatsApp **9151 1767**, mindline call **1771** and mindline WhatsApp **+65 6669 1771**. Both numbered steps and the closing “You don’t have to carry this alone either” are fully in frame. The narration and captions give the three call numbers in order and direct viewers to the separate WhatsApp numbers on screen. The retired number does not appear.

**Caption timing.** Compared the embedded cue starts with an independent local word-timed transcription and the waveform of the final AAC. Spoken phrase onsets below are approximate. At 2:50.3 the emergency caption is active as the narrator gives 995. At 4:25.8 the training-count caption is active as the narrator gives the count.

| Cue | Phrase | Embedded cue start | Spoken onset |
|---:|---|---:|---:|
| 42 | The screen says | 2:44.960 | 2:44.9 |
| 43 | Danger now | 2:49.380 | 2:49.1 |
| 44 | Then SOS | 2:52.040 | 2:52.1 |
| 45 | Use the call numbers | 2:57.140 | 2:57.0 |
| 67 | We’d invite adult peer supporters | 4:22.163 | 4:22.2 |
| 68 | HPB trained over 2,200 | 4:24.703 | 4:24.5 |
| 69 | The pilot is four weeks | 4:30.403 | 4:30.5 |

The default English `mov_text` track demuxed to 75 cues. Every cue’s text, line breaks, start and end matched the delivered SRT to the millisecond.

**Fiction labels.** Slide 9 shows the scene-wide “Dramatised demo” badge and the local “dramatised” label on the quoted reply at 3:48, 4:03 and 4:12. Decoded frames also show the scene badge on slides 1, 3, 4, 5, 7 and 11 and during both Kai’s and Mei’s portions of the embedded demo. The standalone demo and walkthrough SHA-256 prefixes still match the reviewed v2 exports.
