# Hi-Lite final video review

**Ready to submit.** The presentation clears the 5:00 cap by 5.27 seconds. The two changes worth making if there is time for a final export are tighter speech-to-caption alignment and a smaller jump in loudness at the strongest demo effect.

| Export | Score | Duration | Loudness / true peak | SHA-256 prefix |
|---|---:|---:|---:|---|
| `hi-lite-presentation.mp4` | **8.8/10** | 4:54.73 | −16.0 LUFS / −1.4 dBTP | `f7b202532838` |
| `hi-lite-demo.mp4` | **9.1/10** | 0:45.00 | −16.0 LUFS / −2.9 dBTP | `0b059a4f3c1a` |
| `hi-lite-walkthrough.mp4` | **9.0/10** | 1:22.00 | −15.9 LUFS / −2.3 dBTP | `63a7b9a7cc48` |

All three files decoded cleanly at 1920×1080, 30 fps, with stereo AAC. The review used timed frames, a 960×540 legibility check, decoded audio measurements and local speech alignment. Projector and speaker playback were outside this review. The scores apply to the files identified above.

## V1 fixes in the exports

| V1 item | Final evidence |
|---|---|
| Moving demo | Presentation **1:59.600–2:35.600** plays standalone demo **0:04–0:40** with its own sound. Both replies go through Copy and Send. Mei's fictional Part B reply is legible for roughly two seconds before the cut to safety. The render manifest identifies the narration as ElevenLabs River. |
| Safety wording | At **2:35.600** the deck says “One tap shows who to contact.” The emergency number leads a large contact block that separates call and WhatsApp routes. The voice also distinguishes them. At **3:08.633** the comparison says “Human help is there any time,” and the narration agrees. Walkthrough **0:06–0:18** shows the full bridge, including the trusted-adult instruction. All 1,152,000 decoded 16-bit samples in that stereo window were zero. |
| Mei setup | Demo **0:25–0:25.95** gives the original draft about one second before Check. The Pity cue is fully visible by about **0:28.23**, with about 1.45 seconds before Edit. The beam is level at about **0:32.80**, then the final chat gets over seven seconds. |
| Walkthrough callouts | At **0:32.8** Kai's text is still being typed under **Scripted student typing**. **Copied into the demo chat** appears with the composer around **0:37.87**. **Equal teammate** appears by **0:53.13**, after the beam levels. The 30 px callouts have clear margins, including the two-line practice disclosure at **0:59–1:05**. |
| Fiction labels | The app footage carries **Dramatised demo**, and sampled incoming Kai and Mei bubbles carry their own labels. Practice carries **Scripted practice** and **Fictional**. The comparison and close in the deck now carry both the scene badge and local labels. The closing narration says Kai *asks* for a call. |
| Quieter bed | Both app cuts use the −32 dB bed setting. In matching 120 ms windows around the quiet Kai snap, the effects stems measured **20.2 dB** above the pad in the demo and **18.6 dB** in the walkthrough. The louder effects still have room. |

## Presentation timing and projection

Slot ends below use the rendered slide transitions and the `pitch/script.txt` cues. Positive deltas are late.

| Script slide | Done by | Export slot end | Delta |
|---|---:|---:|---:|
| 1 · Opening | 0:25 | 0:29.37 | +4.37 s |
| 2 · Need | 0:55 | 1:02.70 | +7.70 s |
| 3 · Idea | 1:15 | 1:20.13 | +5.13 s |
| 4 · Kai | 1:45 | 1:42.90 | −2.10 s |
| 5 · Mei | 2:10 | 1:59.60 | −10.40 s |
| 6 · Safety | 2:40 | 3:08.63 | +28.63 s |
| 7 · During | 3:05 | 3:23.70 | +18.70 s |
| 8 · Evidence | 3:30 | 3:47.17 | +17.17 s |
| 9 · Measures | 3:55 | 4:13.13 | +18.13 s |
| 10 · Pilot | 4:25 | 4:44.87 | +19.87 s |
| 11 · Close | 4:45 | 4:54.73 | +9.73 s |

The pitch starts explaining the product at **1:02.70**. It spends **39.47 seconds** narrating the Kai and Mei stills, then restarts with Kai for the moving demo. That repetition is the main pacing cost. The insert accounts for the later safety slot. The safety slide itself has a full **33.03 seconds**, and the closing QR stays on screen for **9.87 seconds**.

At reduced size the deck headlines, headline figures, demo drafts, lime highlight and beam states stay readable. The right-hand safety contact block carries the slide from a distance. The fine print inside its phone mockup and some of the pilot sources are harder to read. The walkthrough gives the full bridge a wider frame. The closing QR decoded from the 960×540 sample.

### Splice audio and captions

- The hard cuts show the Mei slide immediately before **1:59.600** and Kai's draft on that frame, then Mei's reply immediately before **2:35.600** and the safety slide on that frame. VO clears the first edit and resumes about **0.85 s** after the second. The largest sample-to-sample steps in the 20 ms windows on either side of the two boundaries were **−51.3** and **−46.2 dBFS**. The signal shows small bed edges and no large transient on either edit. Audible click perception remains unverified.
- The splice measures **−9.8 LUFS integrated** over its gated effects versus **−15.9** for the preceding narration and **−16.9** for the safety narration. Its quiet opening and ending bed measure around **−37 to −38 dBFS RMS**. The local jump is at Kai's squeak, where 400 ms momentary loudness peaks at **−3.7 LUFS** versus **−12.4 LUFS** in each adjacent narrated section. Mei's clack is closer to the speech level by RMS.
- The default English `mov_text` track and SRT contain the same 75 ordered cues, with no overlap and no narration cue inside the demo. The last cue before the cut ends at **1:59.043**, and the first safety cue begins at **2:36.450**. Line lengths cap at 42 characters, with a maximum of two lines and approximately 18.4 characters per second. A local word-alignment spot check found a median start difference of about **0.25 s** across 70 matched cue starts. The safety and pilot exceptions below are worth correcting.

## Remaining fixes in priority order

1. **Worth doing before 12:00 · Presentation pipeline (`scripts/media/pres/*`).** Time the safety lines to the actual utterances. Cue 43 first displays the emergency line at **2:51.190**, about **1.8–2.0 seconds** after “Danger now” starts. Cue 45 switches to the WhatsApp instruction about **0.9–1.1 seconds** before “Use the call numbers,” while the voice is still finishing the previous contact. Set the starts of cues 43–45 to approximately **2:49.2**, **2:51.9** and **2:56.7**, then check the surrounding boundaries. Cue 68 starts the HPB line at **4:26.626**, about two seconds after the spoken start. Align the pilot cues in the same pass. Remux the existing picture and audio with the revised English track and export the same timings to the sidecar.
2. **Worth doing before 12:00 if rerendering · Presentation pipeline (`scripts/media/pres/render.mjs`).** Take roughly **5 dB** off the loudest demo hits in the insert before final normalisation, preserving the quiet card snap and Mei's clack. Give the insert audio a short fade at each boundary to smooth the small bed steps. Keep the hard picture cuts and the demo's narration-free interval. Recheck momentary loudness around **2:04** against both adjacent VO sections.
3. **If the deck is already being refreshed · Slides owner.** Put “If they may be unsafe, bring in a trusted adult now, even if they say no” in the large safety instruction on PDF page 7. The main line now reads “Bring in an adult with them,” while the trust and urgency qualifiers are in the phone mockup. The slide has room under the separate contact rows.
4. **Defer · Slides owner and presentation pipeline.** Shorten the back-to-back Kai and Mei still narration to a short setup for the moving demo. That brings the first action and the safety slide forward while preserving both copy/send outcomes, the full safety hold and the closing QR.
