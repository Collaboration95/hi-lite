import { useEffect, useRef } from 'react';
import { SUPPORT } from '../moves';
import Mascot from './Mascot';

interface ContactCard {
  id: string;
  label: string;
  number: string;
  note: string;
  href: string;
  ariaLabel: string;
}

const CONTACT_META: Record<string, Omit<ContactCard, 'id' | 'href' | 'ariaLabel'>> = {
  sos: {
    label: 'SOS',
    number: '1767',
    note: '24/7 call',
  },
  caretext: {
    label: 'SOS CareText',
    number: '9151 1767',
    note: 'WhatsApp',
  },
  mindline: {
    label: 'mindline',
    number: '1771',
    note: '24/7 call',
  },
  'mindline-wa': {
    label: 'mindline',
    number: '+65 6669 1771',
    note: 'WhatsApp',
  },
};

function buildContactAriaLabel(label: string, number: string, note: string): string {
  return [label, number, note].filter(Boolean).join(' ');
}

/** The crisis bridge. Grey, matte, still, capped Nib. No motion, no sound, no jokes. */
export default function CrisisBridge({
  onClose,
  backLabel = 'back',
}: {
  onClose: () => void;
  backLabel?: string;
}) {
  const emergencyRef = useRef<HTMLAnchorElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    (emergencyRef.current ?? headingRef.current)?.focus({ preventScroll: true });
    return () => {
      if (opener && opener.isConnected) {
        opener.focus();
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const e995 = SUPPORT.find((s) => s.id === '995');
  const contacts: ContactCard[] = SUPPORT.filter((s) => s.id !== '995').map((s) => {
    const meta = CONTACT_META[s.id];
    if (meta) {
      return {
        id: s.id,
        href: s.href,
        ...meta,
        ariaLabel: buildContactAriaLabel(meta.label, meta.number, meta.note),
      };
    }
    return {
      id: s.id,
      label: s.name,
      number: s.note,
      note: '',
      href: s.href,
      ariaLabel: buildContactAriaLabel(s.name, s.note, ''),
    };
  });

  return (
    <section className="screen bridge" data-testid="bridge" aria-label="crisis bridge">
      <div className="bridge-top">
        <button type="button" className="back" data-testid="bridge-close" onClick={onClose}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M12.5 4 6.5 10l6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {backLabel}
        </button>

        {e995 && (
          <a ref={emergencyRef} className="bridge-995" href={e995.href}>
            Danger now? Call 995 first.
          </a>
        )}
      </div>

      <div className="bridge-contacts">
        <div className="bridge-head">
          <Mascot pose="capped" className="bridge-mascot" />
          <h1 ref={headingRef} tabIndex={-1} className="bridge-lead">
            You're not their counsellor. Bring in an adult <em>with</em> them.
          </h1>
        </div>

        <p className="bridge-adult bridge-self" data-testid="bridge-self">
          Worried about yourself? These lines are for you too.
        </p>

        <p className="bridge-adult">
          Worried they may be unsafe? Bring in a trusted adult now (parent, teacher, school counsellor), even if they say
          no.
        </p>

        <div className="bridge-lines">
          {contacts.map((c) => (
            <a
              key={c.id}
              className="line-btn"
              href={c.href}
              aria-label={c.ariaLabel}
              target={c.href.startsWith('http') ? '_blank' : undefined}
              rel={c.href.startsWith('http') ? 'noreferrer' : undefined}
            >
              <span className="line-label">{c.label}</span>{' '}
              <span className="line-num">{c.number}</span>
              {c.note && (
                <>
                  {' '}
                  <span className="line-note">{c.note}</span>
                </>
              )}
            </a>
          ))}
        </div>
      </div>

      <div className="bridge-steps">
        <ol className="bridge-step-list">
          <li>
            <span className="step-n" aria-hidden="true">
              1
            </span>
            <p className="step-text">
              If you feel able, ask “Are you thinking about suicide?” You can get help even if you can't ask or they go
              quiet.
            </p>
          </li>
          <li>
            <span className="step-n" aria-hidden="true">
              2
            </span>
            <p className="step-text">
              Stay in touch if safe. Don't promise secrecy: “I care too much to keep this secret, so let's tell someone
              together.”
            </p>
          </li>
        </ol>

        <p className="bridge-foot">You don't have to carry this alone either.</p>
      </div>
    </section>
  );
}
