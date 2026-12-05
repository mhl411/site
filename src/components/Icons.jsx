import { GoldCoinIcon, ProPointsIcon } from "./CurrencyIcons.jsx";

// Currency icons now come from CurrencyIcons.jsx (kept under the old names for existing imports).
export const CoinIcon = ({ className = "h-5 w-5" }) => <GoldCoinIcon className={className} />;
export const PointsIcon = ({ className = "h-5 w-5" }) => <ProPointsIcon className={className} />;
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
