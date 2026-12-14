import { Ball, Trophy } from "./FootballArt.jsx";

// Banner backdrops: flat graphite-green surface with thin 1px pitch line-art. No lights, no glow, no gradients.
const PITCH = "#12201A";
const LINE = "rgba(255,255,255,.15)";

function PitchArt({ w, h, children }) {
  const cx = w / 2, cy = h / 2;
  return (
    <>
      <rect width={w} height={h} fill={PITCH} />
      <g fill="none" stroke={LINE} strokeWidth="1" vectorEffect="non-scaling-stroke">
        <rect x="16" y="16" width={w - 32} height={h - 32} />
        <path d={`M${cx} 16 V${h - 16}`} />
        <circle cx={cx} cy={cy} r={Math.min(w, h) * 0.18} />
        <rect x="16" y={cy - h * 0.22} width={w * 0.1} height={h * 0.44} />
        <rect x={w - 16 - w * 0.1} y={cy - h * 0.22} width={w * 0.1} height={h * 0.44} />
      </g>
      {children}
    </>
  );
}

// Coin Shop: flat pitch with a ball on the right edge.
export function CoinShopScene({ className = "" }) {
  return (
    <svg viewBox="0 0 900 360" preserveAspectRatio="xMaxYMax slice" className={className} aria-hidden="true">
      <PitchArt w={900} h={360}>
        <Ball x="740" y="210" width="96" height="96" />
      </PitchArt>
    </svg>
  );
}

// Club: trophy on a flat pitch.
export function TrophyRoomScene({ className = "" }) {
  return (
    <svg viewBox="0 0 900 360" preserveAspectRatio="xMaxYMax slice" className={className} aria-hidden="true">
      <PitchArt w={900} h={360}>
        <Trophy x="680" y="90" width="120" height="156" />
      </PitchArt>
    </svg>
  );
}

// Store hero stage behind the floating pack.
export function PackStageScene({ className = "" }) {
  return (
    <svg viewBox="0 0 600 480" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <PitchArt w={600} h={480} />
    </svg>
  );
}

// Flat plinth line under the floating pack.
export function Plinth({ className = "", tint = "#8a95a3" }) {
  return (
    <svg viewBox="0 0 260 70" className={className} aria-hidden="true">
      <ellipse cx="130" cy="30" rx="112" ry="16" fill="#1A1E23" stroke="rgba(255,255,255,.2)" strokeWidth="1" />
    </svg>
  );
}
