import { useId } from "react";

// Z1-FUT mark: "football zone". A top-down pitch (mown stripes, halfway line, centre
// circle, both boxes) with the Z1 monogram cutting through the centre circle and a ball
// flying into the top corner. Fills its tile; `draw` adds the route loader's stroke classes.
export default function LogoMark({ className = "h-full w-full", draw = false }) {
  const id = useId().replace(/:/g, "");
  const line = "rgb(134 255 211 / .55)";
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}z`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B9FFE6" /><stop offset=".5" stopColor="#19F5A6" /><stop offset="1" stopColor="#08B276" /></linearGradient>
        <radialGradient id={`${id}glow`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#19F5A6" stopOpacity=".28" /><stop offset="1" stopColor="#19F5A6" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}p`}><rect x="7" y="5" width="50" height="54" rx="5" /></clipPath>
      </defs>
      {/* pitch with mown stripes */}
      <g clipPath={`url(#${id}p)`}>
        <rect x="7" y="5" width="50" height="54" fill="#0A1F18" />
        {[0, 2, 4, 6, 8].map(i => <rect key={i} x="7" y={5 + i * 6} width="50" height="6" fill="#0E2A20" />)}
        <circle cx="32" cy="32" r="22" fill={`url(#${id}glow)`} />
      </g>
      <g fill="none" stroke={line} strokeWidth="1.6">
        <rect x="7" y="5" width="50" height="54" rx="5" />
        <path d="M7 32h50" />
        <circle cx="32" cy="32" r="9" />
        <path d="M21 5v8h22V5M21 59v-8h22v8" />
      </g>
      {/* monogram */}
      <path className={draw ? "route-draw" : undefined} pathLength="100" d="M17 23h15L17 42h15" fill="none" stroke={`url(#${id}z)`} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      <path className={draw ? "route-draw route-draw-2" : undefined} pathLength="100" d="M39 26l4.5-3V42" fill="none" stroke="#F1F5F9" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* ball at the end of the run */}
      <g transform="translate(50.5 18.5)">
        <circle r="5.4" fill="#F8FAFC" stroke="#0A1F18" strokeWidth="1.1" />
        <path d="M0-2.3l2.2 1.6-.85 2.6h-2.7l-.85-2.6z" fill="#0A1F18" />
        <path d="M0-2.3V-5.2M2.2-.7l2.8-.9M1.35 1.9l1.7 2.4M-1.35 1.9l-1.7 2.4M-2.2-.7l-2.8-.9" stroke="#0A1F18" strokeWidth=".9" />
      </g>
    </svg>
  );
}
