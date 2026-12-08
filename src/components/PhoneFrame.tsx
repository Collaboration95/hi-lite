import { useEffect, useState, type ReactNode } from 'react';

export const PHONE_W = 390;
export const PHONE_H = 844;

interface Fit {
  framed: boolean;
  scale: number;
}

function measure(): Fit {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w <= 430) return { framed: false, scale: 1 };
  const scale = Math.min((h * 0.92) / (PHONE_H + 12), (w * 0.94) / (PHONE_W + 12));
  return { framed: true, scale };
}

/** A real phone fills the screen. A laptop or projector gets a phone on a cream stage, scaled to ~92% of the height. */
export default function PhoneFrame({ children, corner }: { children: ReactNode; corner?: ReactNode }) {
  const [fit, setFit] = useState<Fit>(measure);
  useEffect(() => {
    const on = () => setFit(measure());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  if (!fit.framed) {
    return (
      <div className="stage stage-bare">
        <div className="phone phone-bare">{children}</div>
        {corner}
      </div>
    );
  }
  return (
    <div className="stage stage-framed">
      <div className="phone phone-framed" style={{ transform: `scale(${fit.scale})` }}>
        <div className="notch" aria-hidden="true" />
        {children}
      </div>
      {corner}
    </div>
  );
}
