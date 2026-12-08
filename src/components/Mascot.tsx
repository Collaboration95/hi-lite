import { useId, type ReactNode } from 'react';

export type Pose = 'peek' | 'ready' | 'calm' | 'hop' | 'squint' | 'sigh' | 'sweep' | 'card' | 'tilt' | 'nod' | 'capped';

const INK = '#2b2350';
const HL = '#e4ff3a';
const HL_DEEP = '#bfd924';
const GREY = '#d6d3de';
const GREY_DEEP = '#bdb8cb';
const CREAM = '#fff8ec';
const MITT_SHINE = '#5b4f8f';

/** Body centre and nib tip in the upright drawing (viewBox units). */
const C = { x: 70, y: 92 };
const NIB_TIP = { x: 58, y: 16 };
/** The sweep pose leans Nib forward below the text baseline so the nib tip leads at the top and the body stays tucked in the lane below. */
const SWEEP_ANGLE = 58;
export const SWEEP_BOX = { x: -6, y: 36, w: 148, h: 112 };

function rot(p: { x: number; y: number }, deg: number) {
  const a = (deg * Math.PI) / 180;
  const dx = p.x - C.x;
  const dy = p.y - C.y;
  return { x: C.x + dx * Math.cos(a) - dy * Math.sin(a), y: C.y + dx * Math.sin(a) + dy * Math.cos(a) };
}

/** Where the nib tip sits inside the sweep svg, as a 0..1 fraction of its box. */
export const SWEEP_TIP = (() => {
  const t = rot(NIB_TIP, SWEEP_ANGLE);
  return { fx: (t.x - SWEEP_BOX.x) / SWEEP_BOX.w, fy: (t.y - SWEEP_BOX.y) / SWEEP_BOX.h };
})();

/** Upright poses: feet touch the ground at this fraction of the svg height. */
export const FEET_FY = 138 / 150;

function Mitt({ x, y, r = 0, className }: { x: number; y: number; r?: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      {/* CSS transforms would override the attribute, so animate an inner group */}
      <g className={className}>
        <rect x={-8.5} y={-10} width={17} height={20} rx={7} fill={INK} />
        <rect x={-4.5} y={-6.5} width={6} height={5} rx={2.5} fill={MITT_SHINE} />
      </g>
    </g>
  );
}

function Eye({ x, y, dx = 0, dy = 0, small = false }: { x: number; y: number; dx?: number; dy?: number; small?: boolean }) {
  const rx = small ? 7.5 : 9.5;
  const ry = small ? 8.5 : 11;
  return (
    <g>
      <ellipse cx={x + dx} cy={y + dy} rx={rx} ry={ry} fill={INK} />
      <circle cx={x + dx - rx * 0.32} cy={y + dy - ry * 0.38} r={small ? 2.8 : 3.8} fill="#fff" />
      {!small && <circle cx={x + dx + rx * 0.36} cy={y + dy + ry * 0.4} r={1.7} fill="#fff" />}
    </g>
  );
}

function HalfEye({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x - 9.5} ${y} A9.5 9.5 0 0 0 ${x + 9.5} ${y} Z`} fill={INK} />
      <circle cx={x - 3} cy={y + 3.2} r={1.9} fill="#fff" />
      <path d={`M${x - 11.5} ${y - 0.5} L${x + 11.5} ${y - 0.5}`} stroke={INK} strokeWidth={4.2} strokeLinecap="round" />
    </g>
  );
}

function HappyEye({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 8.5} ${y + 3} Q${x} ${y - 8} ${x + 8.5} ${y + 3}`} fill="none" stroke={INK} strokeWidth={4.4} strokeLinecap="round" />;
}

/** The barrel, collar and nib (or cap), drawn upright. */
function Barrel({ capped, clipId }: { capped: boolean; clipId: string }) {
  const fill = capped ? GREY : HL;
  const deep = capped ? GREY_DEEP : HL_DEEP;
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={30} y={52} width={80} height={80} rx={30} />
        </clipPath>
      </defs>
      {capped ? (
        <g>
          <path d="M44 60 V26 Q44 12 58 12 H82 Q96 12 96 26 V60 Z" fill={GREY_DEEP} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M46 26 Q47 17 56 16" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" opacity={0.6} />
          <rect x={92} y={18} width={10} height={30} rx={5} fill={GREY} stroke={INK} strokeWidth={3.5} />
        </g>
      ) : (
        <g>
          <polygon points="52,42 58,16 86,23 90,42" fill={HL} />
          <polygon points="76,20.5 86,23 90,42 80,42" fill={HL_DEEP} />
          <polygon points="52,42 58,16 86,23 90,42" fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <rect x={42} y={38} width={56} height={18} rx={7} fill={CREAM} stroke={INK} strokeWidth={4} />
        </g>
      )}
      <rect x={30} y={52} width={80} height={80} rx={30} fill={fill} />
      <g clipPath={`url(#${clipId})`}>
        <path d="M95 48 Q106 92 93 136 L118 136 L118 48 Z" fill={deep} />
      </g>
      <rect x={30} y={52} width={80} height={80} rx={30} fill="none" stroke={INK} strokeWidth={4} />
      <path d="M40 78 Q40 66 48 61" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.75} />
    </g>
  );
}

function Feet({ lift = 0 }: { lift?: number }) {
  return (
    <g>
      <rect x={47} y={126 - lift} width={17} height={13} rx={5.5} fill={INK} />
      <rect x={76} y={126 - lift} width={17} height={13} rx={5.5} fill={INK} />
    </g>
  );
}

function Blush({ strong = false }: { strong?: boolean }) {
  return (
    <g fill="#ff9db3" opacity={strong ? 0.8 : 0.55}>
      <ellipse cx={42} cy={101} rx={6.5} ry={3.6} />
      <ellipse cx={98} cy={101} rx={6.5} ry={3.6} />
    </g>
  );
}

function Upright({ pose, clipId }: { pose: Exclude<Pose, 'sweep'>; clipId: string }) {
  const capped = pose === 'capped';
  const shadow = pose !== 'peek' && pose !== 'tilt' && (
    <ellipse className="m-shadow" cx={70} cy={141} rx={36} ry={5.5} fill={INK} opacity={0.12} />
  );
  let eyes: ReactNode;
  let mouth: ReactNode;
  let extra: ReactNode = null;
  let backExtra: ReactNode = null;
  let mitts: ReactNode;

  switch (pose) {
    case 'peek':
      eyes = (<><Eye x={55} y={86} dx={-2.5} dy={-2} /><Eye x={85} y={86} dx={-2.5} dy={-2} /></>);
      mouth = <path d="M63 101 Q70 108 77 101" fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />;
      mitts = (<><Mitt x={27} y={104} r={12} /><Mitt x={111} y={70} r={-20} className="m-wave" /></>);
      break;
    case 'hop':
      eyes = (<><Eye x={55} y={87} dy={1} /><Eye x={85} y={87} dy={1} /></>);
      extra = <path d="M45 70 Q53 65 61 69 M79 69 Q87 65 95 70" fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />;
      mouth = <ellipse cx={70} cy={104} rx={4.2} ry={5} fill={INK} />;
      mitts = (<><Mitt x={22} y={80} r={28} /><Mitt x={118} y={80} r={-28} /></>);
      break;
    case 'squint':
      eyes = (<><HalfEye x={55} y={88} /><HalfEye x={85} y={88} /></>);
      mouth = <path d="M62 105 Q66 102.5 70 105 T78 105" fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />;
      mitts = (<><Mitt x={27} y={106} r={10} /><Mitt x={113} y={108} r={-10} /></>);
      break;
    case 'sigh':
      eyes = (<><HalfEye x={55} y={91} /><HalfEye x={85} y={91} /></>);
      mouth = <path d="M64 107 Q70 105 76 107" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />;
      mitts = (<><Mitt x={26} y={110} r={8} /><Mitt x={113} y={114} r={-10} /></>);
      extra = (
        <g className="m-puff">
          <path d="M84 103 Q91 101 96 99" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <path
            d="M104 94 C104 86 114 84 120 89 C127 86 136 91 134 99 C136 106 127 110 119 107 C113 111 103 107 105 100 C102 98 102 96 104 94 Z"
            fill={CREAM}
            stroke={INK}
            strokeWidth={3.2}
            strokeLinejoin="round"
          />
          <path d="M112 96 Q118 94 124 97" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" opacity={0.45} />
        </g>
      );
      break;
    case 'card':
      eyes = (<><Eye x={55} y={86} dx={-2} dy={-2} /><Eye x={85} y={86} dx={-2} dy={-2} /></>);
      mouth = <path d="M62 101 Q70 109 78 101 Z" fill={INK} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />;
      backExtra = <path d="M34 80 Q14 48 10 6" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />;
      mitts = (<><Mitt x={9} y={3} r={-16} /><Mitt x={113} y={102} r={-14} /></>);
      break;
    case 'calm':
      eyes = (<><Eye x={55} y={86} dy={1.5} /><Eye x={85} y={86} dy={1.5} /></>);
      mouth = <path d="M65 104 L75 104" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />;
      mitts = (<><Mitt x={27} y={104} r={12} /><Mitt x={113} y={104} r={-12} /></>);
      break;
    case 'tilt':
      eyes = (<><Eye x={55} y={86} dx={2.5} dy={1.5} /><Eye x={85} y={86} dx={2.5} dy={1.5} /></>);
      extra = <path d="M44 72 Q52 67 60 71 M80 69 Q88 65 96 71" fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />;
      mouth = <ellipse cx={70} cy={104} rx={4.6} ry={3.8} fill="none" stroke={INK} strokeWidth={3.4} />;
      backExtra = (
        <path
          d="M32 90 Q16 86 9 74 M108 92 Q124 96 131 106"
          fill="none"
          stroke={INK}
          strokeWidth={6.5}
          strokeLinecap="round"
        />
      );
      mitts = (<><Mitt x={7} y={71} r={38} /><Mitt x={133} y={108} r={-42} /></>);
      break;
    case 'nod':
      eyes = (<><HappyEye x={55} y={88} /><HappyEye x={85} y={88} /></>);
      mouth = <path d="M61 100 Q70 111 79 100 Z" fill={INK} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />;
      mitts = (<><Mitt x={24} y={96} r={22} /><Mitt x={116} y={96} r={-22} /></>);
      break;
    case 'capped':
      eyes = (<><Eye x={56} y={88} small /><Eye x={84} y={88} small /></>);
      mouth = <path d="M64 104 L76 104" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />;
      mitts = (<><Mitt x={29} y={110} r={4} /><Mitt x={111} y={110} r={-4} /></>);
      break;
    default:
      eyes = (<><Eye x={55} y={86} dy={1.5} /><Eye x={85} y={86} dy={1.5} /></>);
      mouth = <path d="M63 101 Q70 107 77 101" fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />;
      mitts = (<><Mitt x={27} y={104} r={12} /><Mitt x={113} y={104} r={-12} /></>);
  }

  const sticker = `${clipId}s`;
  const inner = (
    <>
      {pose === 'tilt' && backExtra}
      <Barrel capped={capped} clipId={clipId} />
      {!capped && pose !== 'squint' && pose !== 'sigh' && pose !== 'calm' && <Blush strong={pose === 'nod'} />}
      {extra}
      {eyes}
      {mouth}
      {mitts}
    </>
  );

  return (
    <svg viewBox="0 0 140 150" aria-hidden="true" focusable="false">
      {pose === 'peek' && (
        <defs>
          <filter id={sticker} x="-10%" y="-10%" width="120%" height="120%">
            <feMorphology in="SourceAlpha" operator="dilate" radius="3.5" result="grow" />
            <feFlood floodColor={CREAM} />
            <feComposite in2="grow" operator="in" result="rim" />
            <feMerge>
              <feMergeNode in="rim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      )}
      {shadow}
      {pose !== 'peek' && (
        <g className="m-feet">
          <Feet lift={pose === 'hop' ? 6 : 0} />
        </g>
      )}
      {pose === 'card' && backExtra}
      <g className="m-body" filter={pose === 'peek' ? `url(#${sticker})` : undefined}>
        {pose === 'tilt' ? <g transform="rotate(5 70 128)">{inner}</g> : inner}
      </g>
    </svg>
  );
}

function Sweep({ clipId }: { clipId: string }) {
  const b = SWEEP_BOX;
  return (
    <svg viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} aria-hidden="true" focusable="false">
      <path d="M-2 78 H10 M-4 94 H8 M0 110 H10" stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.45} />
      <g transform={`rotate(${SWEEP_ANGLE} ${C.x} ${C.y})`}>
        <Feet lift={4} />
        <Barrel capped={false} clipId={clipId} />
        <Blush />
        <Eye x={55} y={86} dx={3} dy={-2.5} />
        <Eye x={85} y={86} dx={3} dy={-2.5} />
        <path d="M44 71 L60 75 M80 75 L96 71" fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
        <path d="M62 102 Q70 109 78 102 Z" fill={INK} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        <Mitt x={26} y={102} r={24} />
        <Mitt x={114} y={92} r={-32} />
      </g>
    </svg>
  );
}

interface Props {
  pose: Pose;
  className?: string;
  /** Leave the testid off when another mascot on screen owns it. */
  quiet?: boolean;
}

export default function Mascot({ pose, className, quiet }: Props) {
  const clipId = `mc${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div
      className={`mascot pose-${pose}${className ? ` ${className}` : ''}`}
      data-testid={quiet ? undefined : 'mascot'}
      data-pose={pose}
    >
      {pose === 'sweep' ? <Sweep clipId={clipId} /> : <Upright pose={pose} clipId={clipId} />}
    </div>
  );
}
