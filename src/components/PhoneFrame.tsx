import { useEffect, useState, type ReactNode } from 'react';
import '../styles/stage.css';

export const PHONE_W = 390;
export const PHONE_H = 844;
export const STAGE_MIN_W = 1200;
export const STAGE_MIN_H = 700;

type LayoutMode = 'bare' | 'framed' | 'stage';

interface Fit {
  mode: LayoutMode;
  scale: number;
}

function measure(): Fit {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const q = new URLSearchParams(window.location.search);
  const forceFrame = q.get('frame') === '1';
  const forceStage = q.get('stage') === '1';

  if (forceFrame) {
    const scale = Math.min((h * 0.92) / (PHONE_H + 22), (w * 0.94) / (PHONE_W + 12));
    return { mode: 'framed', scale };
  }
  if (forceStage || (w >= STAGE_MIN_W && h >= STAGE_MIN_H)) {
    return { mode: 'stage', scale: 1 };
  }
  if (w <= 430) {
    return { mode: 'bare', scale: 1 };
  }
  // Account for 6px border each side + 10px chunky bottom shadow so margins stay generous on desktop.
  const scale = Math.min((h * 0.92) / (PHONE_H + 22), (w * 0.94) / (PHONE_W + 12));
  return { mode: 'framed', scale };
}

/**
 * On phones ≤430px wide, fills the screen.
 * On wide desktop/projector (≥1200×700 or ?stage=1), opens the bezel-free stage canvas.
 * On mid-size viewports or ?frame=1, sits in the classic framed phone on the cream stage.
 */
export default function PhoneFrame({ children, corner }: { children: ReactNode; corner?: ReactNode }) {
  const [fit, setFit] = useState<Fit>(measure);
  useEffect(() => {
    const on = () => setFit(measure());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  if (fit.mode === 'bare') {
    return (
      <div className="stage stage-bare">
        <div className="phone phone-bare">{children}</div>
        {corner}
      </div>
    );
  }
  if (fit.mode === 'stage') {
    return (
      <div className="stage stage-wide" data-stage="wide">
        <div className="phone phone-stage">{children}</div>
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
