# R6 Final Read-Only Audit

## Findings (ranked by severity)

| Severity | Page / File | Exact current text | Problem | Exact suggested fix |
|---|---|---|---|---|
| Medium | `pitch/faq.txt` (Q2, L9) | `SOS 1767, SOS CareText WhatsApp 9151 1767, mindline 1771.` | Omits `mindline WhatsApp +65 6669 1771`, which appears on slide 6 (p.7) and appendix 3 (p.16). | `SOS 1767, SOS CareText WhatsApp 9151 1767, mindline 1771, mindline WhatsApp +65 6669 1771.` |
| Low | `pitch/script.txt` (slide 0, L5) | `Hi, we're [team name], and this is Hi-Lite.` | Unfilled presenter placeholder (already tracked in `BRIEF.md`; `vo.mjs` handles it for video). | Replace `[team name]` with the team name before live delivery. |

## Check summary

1. **Typos, spelling, capitalisation, British spelling**: none. ("Hi-Lite" in prose, lowercase "hi-lite" only as wordmark; "dramatised", "counsellor", "behaviour" consistent.)
2. **Legibility at 1920×1080 (clipping, overlap, < 22px on spoken slides)**: none. (All spoken-slide CSS text ≥ 24px; phone bottom bleeds on p.5 and p.7 are intentional and clean.)
3. **Consistency (crisis numbers, no 6389 2222, cost estimate, proposed pilot/partners, stats vs BRIEF.md)**: 1 finding (`pitch/faq.txt` Q2 missing mindline WhatsApp; `6389 2222` absent everywhere; cost, proposed labels, and all 5 stats match `BRIEF.md` with sources).
4. **On-device vs practice draft distinction & "any time" human help**: none. (All slides, appendix cards 2/5/8, script, and FAQ distinguish everyday on-device drafts from fictional practice drafts and frame human help as "any time".)
5. **Dramatised labelling on fictional chat slides**: none. (Slides 1, 3, 4, 5, 7, 11 carry the "Dramatised demo" pill; slides 1, 4, 7, 9, 11 also carry inline "dramatised" tags.)
