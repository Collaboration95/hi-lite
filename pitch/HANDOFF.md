# Hi-Lite pitch: handoff

**Status: FINAL (05:15 SGT, 9 Dec).** `media/deck.pdf` is the final deck (12 pages, vector; appendix retired at the user's request, R7). The final presentation video `media/hi-lite-presentation.mp4` (4:55, subtitled) was rendered from this exact deck (commit 32dda37) and signed off by the build loop's reviewers. The only open item is the team name (see "Before you present").

Youth Impact Hack 2026, Mental Health track. 5-minute presentation + 3-minute Q&A, deck submitted as a PDF and narrated in a ≤ 5-minute video.

## Where things are

| What | Path |
|---|---|
| Deck (pick: v1 Highlighter), one self-contained file | `pitch/v1/index.html` (double-click; no network) |
| Deck source | `pitch/v1/src/` (slides in `src/slides/NN-*.html`, theme in `src/theme.css`, deck code in `src/lib/`) |
| PDF (final) | `media/deck.pdf` (copy of `pitch/v1/out/deck.pdf`) |
| Speaker script (~4:30 live, 650 words; the video narration runs 4:05 plus a 30 s demo clip) | `pitch/script.txt` |
| Judge Q&A | `pitch/faq.txt` (12 questions; sources for every number in `pitch/BRIEF.md`) |
| Retired appendix (kept, not built) | `pitch/v1/retired/12-appendix.html` (sources, data flow, safety gate, cost, comparison, pilot, ChatGPT, consent, Singlish, links): handy for Q&A prep |
| Hub brief: ethos, claims inventory with sources, spine, world bible, round log | `pitch/BRIEF.md` |
| Audits (fact check, critics, legibility, copy, PDF) | `pitch/audits/` |
| Alternate directions (not picked) | `pitch/v2` Sengkang night · `pitch/v3` Project table · `pitch/v4` Draft swarm; filmstrip `pitch/compare/compare.png` |
| App screens used | `pitch/shared/screens/` (synced from `shots/`; R1 set in `screens-r1/`) |

Rebuild and export from the repo root:

```sh
node ~/personal/agent-skills/pitch-deck/scripts/export.mjs pitch/v1          # stills, sheet, PDF, lint
node ~/personal/agent-skills/pitch-deck/scripts/export.mjs pitch/v1 --motion # plus 0.3 s / 1.6 s arrival frames
```

Use the real path above, not the `~/.claude/skills/pitch-deck` symlink: `build.mjs` run through the symlink silently writes nothing.

## Keys

Click, → or Space: next · ← back · 0: empty intro (press once to play the reveal) · 1–9: jump to slides 1–9 · arrows reach 10 and 11 · `n` notes · `f` fullscreen.

## Spine (headlines)

0 reveal · 1 We care. Then we type the wrong thing. · 2 Awareness is high. Support still lags behind. · 3 Hi-Lite highlights one phrase. You write the reply. · 4 "Don't stress bro" became "still awake?" · 5 "Poor thing" tips to pity. A choice levels it. · 6 Worried they're unsafe? One tap shows who to contact. · 7 Hi-Lite is during the reply. Human help is there any time. · 8 Feedback while writing made replies more empathic. · 9 Each outcome becomes a behaviour we can count. · 10 We start at a table of peer supporters. · 11 Your words. Their choice.

## Before you present

- **Team name.** Replace `[team name]` in `pitch/script.txt` line 5 and in the slide 0 notes (`pitch/v1/src/slides/00-intro.html`), re-export, copy `pitch/v1/out/deck.pdf` to `media/deck.pdf`. For the video, the build loop re-records the opener with `node scripts/media/pres/vo.mjs --team-name "..."` and re-renders (the video is at 4:55 of a 5:00 cap, so keep the opener to a few words).
- **Script length is locked for the video.** Don't add words; trade one for one. Keep the `(slide N, done by m:ss)` markers: the video tool reads them.
- **Labels.** At the user's request (R7) the slides carry no "Dramatised demo" labels. The narration still says "in our dramatised demo" on slide 4 and "in our demo" on slide 11, the app screenshots still show "dramatised chat", and the speaker notes say the names and chats are fictional.
- **Crisis numbers.** 995 first; SOS 1767 (call) · SOS CareText 9151 1767 (WhatsApp) · mindline 1771 (call) · mindline +65 6669 1771 (WhatsApp). Never 6389 2222.
- **Privacy.** Everyday drafts are checked on the phone; fictional practice drafts go to our server for one cue. Don't say "your draft never leaves the phone" without "everyday" or "real".
- **Honesty.** Partners and the 4-week pilot are proposed; the S$380–620 is an estimate of hosting and model cost for 1,000 active students (FAQ 7).
- **Optional lift (judges).** 5–6 genuine quotes from young people who try the app would raise the Needs score. Never invent them.

## What changed per round

(See `pitch/BRIEF.md` "Rounds" for the timestamped log.)

- **R0** Brief read, heartbeat on, v2 app screens captured, spine + claims inventory + world bible + 4-row diversity matrix. Neon fact check reworded headlines 2, 8, 9, 10 and the 35.1% / 94.1% wording.
- **R1** Four Opus lanes in parallel (v1 Highlighter, v2 Sengkang night, v3 Project table, v4 Draft swarm). Fable critic: v1 7.5 > v2 6.5 > v3 6.0 > v4 4.5; v2 failed the re-skin check. Picked v1.
- **R2** Converge on v1: R2/R3 app screens and copy, stroke stubs removed, ≥ 28 px card text, beam as slide 5 hero, slide 9 icons, slide 10 honesty at reading size, notes = script. Neon copy audit fixed appendix source wording.
- **R3** Neon legibility: demo phones enlarged and bleeding off the bottom so claim text reads; slide 6 ring, overlaps, count-up overflow fixed.
- **R4** Slide 3 polish, everything readable at 0.3 s, URL under the QR, consistency pass (one headline size, radius, shadow, chip style).
- **R5** Fable critic 7.3/10: appendix cards appended as PDF pages, clickable QR/links, slide 10 table drawing with proposed partners, slide 9 demo pictures, slide 8 before/during order, slide 5 ghost beam, close bookend, Nib on 2/7/10, field variety 7–10. Script: slide 3 split, HMW words on 9, bookend on 11. Restored "willingness to seek help" on slide 2.
- **R5b** Neon PDF audit: slide 10 headline contrast and "funding to seek", appendix fixes. Latest app bridge screen ("these lines are for you too") on slide 6; script line added. **23:12 SGT: media/deck.pdf pushed (df1d43f) and the build thread notified.**

- 00:52 SGT: appendix card 2 headline now says "Your real draft never leaves the phone" (R8 judge panel flagged the old line as clashing with cloud practice). media/deck.pdf refreshed.
- 01:12 SGT: R8c app screens; privacy card mentions the saved-count line. media/deck.pdf refreshed.
- 02:31 SGT: R10b app screens. Build loop's video pipeline now reads pitch/script.txt and media/deck.pdf pp.1–12, so keep script markers and page order stable.
- 02:58 SGT: frame-audit fixes (dramatised labels standardised + slide 7 bubble label, slide 5/6 bottom clipping); script slide 4 'copy the reply' (no WhatsApp). media/deck.pdf refreshed.
- 03:35 SGT: Astra video trust review applied (safety contacts labelled, headlines 6/7, practice disclosure on 3, risk wording on 1, dramatised labels, source lines, cost scope). Script updated; build loop regenerates VO.
- 05:00 SGT: slide 6 shows the full bridge; dramatised pill opaque navy, also on slide 9; slide 5 edge cleaned. media/deck.pdf refreshed.
- 05:15 SGT: **final.** Build loop rendered the final presentation video from deck 32dda37 (Astra v3: RELEASE). App frozen at R11d; all 8 deck screens are byte-identical to the frozen shots. Neon R6 final audit (pitch/audits/R6-final.md): 0 high; FAQ crisis contacts fixed. Slides heartbeat paused.

### Overnight rounds in one paragraph (R6–R11)

App screens were re-synced every 20 minutes (R6–R11 shots). Judge panels R8–R11 drove: appendix "real draft" headline, privacy saved-count, p.18 "any time". The video pipeline's frame audit drove: consistent Dramatised pills, slide 7 bubble label, slide 5/6 bottom clipping, "copy the reply" in the script. Astra's video trust review drove the biggest copy change: labelled call/WhatsApp rows and "One tap shows who to contact" on 6; "Human help is there any time" on 7; the practice-server disclosure on 3; risk wording on 1; source lines for MOH 70% and HPB 2,200+; cost scoped to hosting + model. Then two optional script lines (MOH 70%, chat assistant) were cut so the 30 s demo splice fits under 5:00, and slide 6 switched to the full landscape bridge.
- **R7 (user request, relayed from Care Label, ~05:40 SGT):** appendix retired to `pitch/v1/retired/` (PDF now 12 pages; FAQ/keys/notes references dropped). All on-slide "Dramatised demo" pills and inline "dramatised" tags removed (notes keep "names and chats are fictional"; narration unchanged). Neon verbosity review (`audits/R7-verbosity.md`, 101 words proposed): applied ~36 words: slide 1 bottom sentence; slide 3 fine print shortened (kept "Use made-up details") + "one cue"/"your words" chips; slide 5 "we'll take your slides" pill; slide 7 "kai · 1:14 am"; slide 10 "table game" → "game"; slide 11 Kai/Part B bookend (would have been an unlabelled fictional quote). Rejected: headline trims (2, 6, 7, 8, 9, 10: spine and safety framing, stat wording), slide 10 partner names/consent/day 7 (feasibility), slide 7 "whenever you're worried" (Astra), slide 4 clocks and slide 1 time (story), slide 9 adult inset and tip-card chip (PS mapping/visual), slide 3 move subline and "rewrite" (clarity). Slides 1 and 11 re-centred. Script and Say notes unchanged.
