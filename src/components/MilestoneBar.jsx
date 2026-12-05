import { Gift, Trophy } from "lucide-react";
import { Button } from "../ui/index.js";
import { milestoneOf } from "../store.js";

// Pack counter at the top of the store: open N packs, earn a Milestone 84+ Pack.
// The bar fills with scaleX (transform only) as packs are opened.
export default function MilestoneBar({ opened = 0, rewards = 0, onOpenReward }) {
  const m = milestoneOf(opened);
  const pct = m.count / m.goal;
  return (
    <div className="flex flex-col gap-3 rounded-card border border-line bg-bg-1/70 px-4 py-3 shadow-hairline sm:flex-row sm:items-center sm:gap-5 sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-field bg-emerald/15 text-emerald ring-1 ring-inset ring-emerald/30"><Trophy className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-small font-semibold text-fg-1">Open {m.goal} packs, get a guaranteed 84+ pack</span>
            <span className="num text-small text-fg-3">{m.count} / {m.goal}</span>
          </div>
          <div className="mt-2 flex gap-1" role="progressbar" aria-label="Milestone progress" aria-valuemin={0} aria-valuemax={m.goal} aria-valuenow={m.count}>
            {Array.from({ length: m.goal }, (_, k) => (
              <span key={k} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[.08]">
                <span className="block h-full origin-left rounded-full bg-[linear-gradient(90deg,rgb(var(--emerald)),rgb(var(--gold)))] transition-transform duration-page ease-out"
                  style={{ transform: `scaleX(${k < m.count ? 1 : 0})` }} />
              </span>
            ))}
          </div>
        </div>
      </div>
      {rewards > 0 && (
        <Button variant="gold" size="md" sheen icon={<Gift />} onClick={onOpenReward} className="shrink-0">
          Open reward{rewards > 1 ? ` · ${rewards}` : ""}
        </Button>
      )}
      <span className="sr-only">{Math.round(pct * 100)}% to the next reward</span>
    </div>
  );
}
