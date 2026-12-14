import { FlaskConical } from "lucide-react";

// Compact one-line reminder above every screen: the whole site is a simulation.
// Normal page flow (not a fixed overlay), rendered once at the app shell level.
export default function SimulationBadge() {
  return (
    <div className="relative z-30 border-b border-line bg-bg-1">
      <p className="mx-auto flex h-7 max-w-content items-center justify-center gap-1.5 whitespace-nowrap px-3 text-center text-[10px] font-semibold uppercase tracking-[.06em] text-gold sm:text-[11px]">
        <FlaskConical className="h-3 w-3 shrink-0" aria-hidden="true" />Simulation — nothing here is real
      </p>
    </div>
  );
}
