import { forwardRef, useRef, type ReactNode } from 'react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  testId: string;
  label: string;
  /** Phrase(s) to keep highlighted behind the text while still present. */
  mark?: string | ReadonlyArray<string | null | undefined> | null;
  placeholder?: string;
  autoFocus?: boolean;
  onBlur?: () => void;
}

interface CardProps {
  children: ReactNode;
  className?: string;
}

/** Read-only chunky paper card sharing InkText's visual language for coached drafts. */
export const InkCard = forwardRef<HTMLDivElement, CardProps>(function InkCard({ children, className }, ref) {
  return (
    <div ref={ref} className={`ink-card${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  );
});

function withMark(text: string, mark: Props['mark']): ReactNode {
  if (!mark) return text;
  const list = (Array.isArray(mark) ? mark : [mark]).filter((m): m is string => Boolean(m));
  if (!list.length) return text;

  const lower = text.toLowerCase();
  const ranges: Array<{ start: number; end: number }> = [];
  for (const phrase of list) {
    const i = lower.indexOf(phrase.toLowerCase());
    if (i < 0) continue;
    const end = i + phrase.length;
    if (!ranges.some((r) => i < r.end && r.start < end)) {
      ranges.push({ start: i, end });
    }
  }
  if (!ranges.length) return text;
  ranges.sort((a, b) => a.start - b.start);

  const out: ReactNode[] = [];
  let at = 0;
  for (const r of ranges) {
    if (r.start > at) out.push(text.slice(at, r.start));
    out.push(<mark key={r.start}>{text.slice(r.start, r.end)}</mark>);
    at = r.end;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/** A chunky textarea. A mirrored backdrop paints the highlight under the user's own words. */
const InkText = forwardRef<HTMLTextAreaElement, Props>(function InkText(
  { value, onChange, testId, label, mark, placeholder, autoFocus, onBlur },
  ref,
) {
  const back = useRef<HTMLDivElement>(null);
  return (
    <div className="ink-text">
      <div className="ink-back" ref={back} aria-hidden="true">
        {withMark(value, mark)}
        {'\n'}
      </div>
      <textarea
        ref={ref}
        data-testid={testId}
        aria-label={label}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        spellCheck={false}
        autoCapitalize="off"
        rows={4}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        onScroll={(e) => {
          if (back.current) back.current.scrollTop = e.currentTarget.scrollTop;
        }}
      />
    </div>
  );
});

export default InkText;
