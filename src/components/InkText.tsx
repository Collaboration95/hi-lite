import { forwardRef, useRef, type ReactNode } from 'react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  testId: string;
  label: string;
  /** Phrase to keep highlighted behind the text while it is still there. */
  mark?: string | null;
  placeholder?: string;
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

function withMark(text: string, mark: string | null | undefined): ReactNode {
  if (!mark) return text;
  const i = text.toLowerCase().indexOf(mark.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + mark.length)}</mark>
      {text.slice(i + mark.length)}
    </>
  );
}

/** A chunky textarea. A mirrored backdrop paints the highlight under the user's own words. */
export default function InkText({ value, onChange, testId, label, mark, placeholder, onBlur }: Props) {
  const back = useRef<HTMLDivElement>(null);
  return (
    <div className="ink-text">
      <div className="ink-back" ref={back} aria-hidden="true">
        {withMark(value, mark)}
        {'\n'}
      </div>
      <textarea
        data-testid={testId}
        aria-label={label}
        value={value}
        placeholder={placeholder}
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
}
