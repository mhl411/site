import { FlaskConical } from "lucide-react";

// A thin strip shown above every screen (user's own request, 2026-12-08) — a plain, always
// visible reminder that the whole site is a simulation. Lives right under the existing
// Disclaimer bar, in the normal page flow (not a fixed overlay), so it can never cover the
// header's own controls or any other floating widget (chat bubble, toasts) on any breakpoint.
// Rendered once at the app shell level, outside the per-view switch, so it's on every tab.
export default function SimulationBadge() {
  return (
    <div className="relative z-30 border-b border-gold/20 bg-gold/[.06]">
      <p className="mx-auto flex h-7 max-w-content items-center justify-center gap-1.5 px-3 text-center text-[10px] font-bold uppercase tracking-[.08em] text-gold sm:text-[11px]">
        <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Simulation — nothing here is real
      </p>
    </div>
  );
}
