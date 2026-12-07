// Neutral stand-in for a card with no real photo: a flat, faceless kit-coloured silhouette.
// No illustrated face, hair or skin — just a shape, so a missing photo never reads as a
// cartoon portrait next to real cutouts.
export default function PlayerSilhouette({ jerseyPrimaryColor = "#333", jerseySecondaryColor = "#fff", rim = null, className = "", style }) {
  const c1 = jerseyPrimaryColor, c2 = jerseySecondaryColor;
  return (
    <svg viewBox="0 0 300 340" className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id="pshG1" cx="50%" cy="34%" r="62%">
          <stop offset="0" stopColor={c1} stopOpacity=".5" />
          <stop offset="1" stopColor={c1} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pshG2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c1} stopOpacity=".92" />
          <stop offset="1" stopColor={c1} stopOpacity=".62" />
        </linearGradient>
        {rim && (
          <filter id="pshRim" x="-15%" y="-15%" width="130%" height="130%">
            <feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="d" />
            <feFlood floodColor={rim} /><feComposite in2="d" operator="in" result="c" />
            <feGaussianBlur in="c" stdDeviation="2.4" result="g" />
            <feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        )}
      </defs>
      <circle cx="150" cy="180" r="160" fill="url(#pshG1)" />
      <g filter={rim ? "url(#pshRim)" : undefined} opacity=".85">
        <circle cx="150" cy="104" r="48" fill="url(#pshG2)" />
        <rect x="134" y="146" width="32" height="44" fill="url(#pshG2)" />
        <path d="M64 340 C64 246 100 196 150 196 C200 196 236 246 236 340 Z" fill="url(#pshG2)" />
        <rect x="40" y="300" width="220" height="6" rx="3" fill={c2} opacity=".55" />
      </g>
    </svg>
  );
}
