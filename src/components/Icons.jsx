export const CoinIcon = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="cg" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff7cc" /><stop offset=".45" stopColor="#fcd34d" /><stop offset="1" stopColor="#a16207" /></radialGradient>
    </defs>
    <circle cx="12" cy="12" r="10.5" fill="url(#cg)" stroke="#7c4a03" strokeWidth=".8" />
    <circle cx="12" cy="12" r="7.6" fill="none" stroke="#fff3b0" strokeOpacity=".7" strokeWidth="1" />
    <path d="M9.3 8.2h3.6a2.4 2.4 0 0 1 0 4.8H10.6v3" fill="none" stroke="#7c4a03" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const PointsIcon = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a5f3fc" /><stop offset=".5" stopColor="#38bdf8" /><stop offset="1" stopColor="#6d28d9" /></linearGradient>
    </defs>
    <path d="M12 1.8 21 7v10l-9 5.2L3 17V7z" fill="url(#pg)" stroke="#1e1b4b" strokeWidth=".8" />
    <path d="M12 1.8V12m0 0 9-5M12 12 3 7m9 5v10.2" stroke="#e0f2fe" strokeOpacity=".55" strokeWidth=".9" />
  </svg>
);
export const ClubIcon = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z" /><path d="m9 12 2 2 4-4" />
  </svg>
);
export const StoreIcon = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M3 9 5 3h14l2 6M3 9h18v11H3zM9 20v-6h6v6" />
  </svg>
);
export const ClockIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
