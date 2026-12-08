// STUB (shell slice)
import { useEffect, type ReactNode } from 'react';
import { MOVES, SITUATIONS, SUPPORT } from '../moves';
import type { CoachResult, SituationId, Span } from '../types';
import Beam from '../components/Beam';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';

interface Props {
  situation: SituationId;
  draft: string;
  coach: CoachResult | null;
  checkin: boolean;
  played: boolean;
  onPlayed: () => void;
  onDismiss: () => void;
  onWrite: () => void;
  onTalk: () => void;
  caption?: string;
}

function fixSpan(draft: string, s: Span | null): Span | null {
  if (!s) return null;
  if (s.start >= 0 && s.end <= draft.length && s.end > s.start && draft.slice(s.start, s.end) === s.text) return s;
  const i = draft.toLowerCase().indexOf(s.text.toLowerCase());
  return i >= 0 && s.text ? { start: i, end: i + s.text.length, text: draft.slice(i, i + s.text.length) } : null;
}

export default function CoachScreen({
  situation,
  draft,
  coach,
  checkin,
  played,
  onPlayed,
  onDismiss,
  onWrite,
  onTalk,
  caption,
}: Props) {
  const label = SITUATIONS.find((s) => s.id === situation)?.label ?? '';
  const hl = coach ? fixSpan(draft, coach.highlight) : null;
  const move = coach ? MOVES[coach.move] : null;
  const isOpened = situation === 'opened' || coach?.zone !== null;

  useEffect(() => {
    if (coach && !played) onPlayed();
  }, [coach, played, onPlayed]);

  let content: ReactNode = draft;
  if (hl) {
    content = (
      <>
        {draft.slice(0, hl.start)}
        <mark className="coach-mark" data-testid="hl-mark">
          {draft.slice(hl.start, hl.end)}
        </mark>
        {draft.slice(hl.end)}
      </>
    );
  }

  const firstLines = SUPPORT.filter((s) => s.id === '995' || s.id === 'sos' || s.id === 'mindline');

  return (
    <section className="screen coach" data-testid="screen-coach" data-phase={coach ? 'done' : 'wait'} aria-label="your draft, coached">
      <div className="coach-top">
        <span className="ctx-pill">{label}</span>
        {caption && <span className="coach-caption">{caption}</span>}
      </div>

      {checkin && (
        <div className="checkin" role="note">
          <p>if they mean it, ask directly</p>
          <div className="checkin-lines">
            {firstLines.map((s) => (
              <a key={s.id} href={s.href}>
                {s.name}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="coach-paper">
        <p className="paper-text">{content}</p>
      </div>

      {isOpened && coach ? (
        <div className="coach-beam">
          <Beam zone={coach.zone ?? 'pity'} animate={!played} size="lg" />
          {move && (
            <div className="move-card is-up" data-testid="move-card">
              <p className="move-kicker">one move</p>
              <h2 className="move-title">{move.title}</h2>
              <p className="move-line">{move.line}</p>
              <button
                type="button"
                className="move-x"
                data-testid="move-dismiss"
                aria-label="dismiss move card"
                onClick={onDismiss}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="card-stage">
          {move && (
            <div className="move-card is-up" data-testid="move-card">
              <p className="move-kicker">one move</p>
              <h2 className="move-title">{move.title}</h2>
              <p className="move-line">{move.line}</p>
              <button
                type="button"
                className="move-x"
                data-testid="move-dismiss"
                aria-label="dismiss move card"
                onClick={onDismiss}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          )}
          <div className="slot">
            <Mascot pose={move ? 'card' : 'ready'} className="slot-mascot" />
          </div>
        </div>
      )}

      <div className="grow" />
      <div className="foot">
        <button type="button" className="btn btn-ink" data-testid="write-reply" onClick={onWrite}>
          write my reply
        </button>
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
