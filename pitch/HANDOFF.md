# Hi-Lite pitch: handoff

Youth Impact Hack 2026, Mental Health track. 5-minute presentation + 3-minute Q&A, deck submitted as a PDF and narrated in a ≤ 5-minute video.

## Where things are

| What | Path |
|---|---|
| Deck (pick: v1 Highlighter), one self-contained file | `pitch/v1/index.html` (double-click; no network) |
| Deck source | `pitch/v1/src/` (slides in `src/slides/NN-*.html`, theme in `src/theme.css`, deck code in `src/lib/`) |
| PDF (final) | `media/deck.pdf` (copy of `pitch/v1/out/deck.pdf`) |
| Speaker script (4:45, ~645 words) | `pitch/script.txt` |
| Judge Q&A | `pitch/faq.txt` (12 questions, each points to an appendix card) |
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

Click, → or Space: next · ← back · 0: empty intro (press once to play the reveal) · 1–9: jump to slides 1–9 · arrows reach 10, 11 and the appendix · on the appendix, 1–9 and 0 open cards, Esc closes · `n` notes · `f` fullscreen.

## Spine (headlines)

0 reveal · 1 We care. Then we type the wrong thing. · 2 Awareness is high. Support still lags behind. · 3 Hi-Lite highlights one phrase. You write the reply. · 4 "Don't stress bro" became "still awake?" · 5 "Poor thing" tips to pity. A choice levels it. · 6 Worried they're unsafe? One tap shows who to contact. · 7 Hi-Lite is during the reply. Human help is there any time. · 8 Feedback while writing made replies more empathic. · 9 Each outcome becomes a behaviour we can count. · 10 We start at a table of peer supporters. · 11 Your words. Their choice. · Appendix (10 cards, also pages 14–23 of the PDF).

## Before you present

- Replace `[team name]` in `pitch/script.txt` line 5 and in the slide 0 notes (`pitch/v1/src/slides/00-intro.html`), then re-export.
- Every staged scene says "Dramatised demo" (slides 1, 4, 5) and the incoming reply says "dramatised". Keep it in the video.
- Crisis numbers: 995 · SOS 1767 · SOS CareText WhatsApp 9151 1767 · mindline 1771 (WhatsApp +65 6669 1771). Never 6389 2222.
- Partners, pilot and cost are proposals and an estimate; say so if asked (FAQ 7).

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
