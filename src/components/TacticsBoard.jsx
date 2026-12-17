import { track } from "../analytics.js";
import { useRef, useState } from "react";
import { Lock, RotateCcw, Save, Download } from "lucide-react";
import { Card, Segmented, Button } from "../ui/index.js";

// Real, working software: drag markers freely on the pitch. Save/export are the paid
// "Pro" feature (DIGITAL_PRODUCTS' tactics-pro) — everything else here is free to use.
const FORMATIONS = {
  "4-3-3": [[50, 94], [18, 78], [38, 80], [62, 80], [82, 78], [28, 56], [50, 60], [72, 56], [22, 26], [50, 20], [78, 26]],
  "4-4-2": [[50, 94], [18, 78], [38, 80], [62, 80], [82, 78], [16, 50], [40, 54], [60, 54], [84, 50], [38, 22], [62, 22]],
  "3-5-2": [[50, 94], [28, 80], [50, 84], [72, 80], [12, 54], [34, 58], [50, 50], [66, 58], [88, 54], [40, 22], [60, 22]],
};

export default function TacticsBoard({ unlocked, onUnlock }) {
  const [formation, setFormation] = useState("4-3-3");
  const [tokens, setTokens] = useState(() => FORMATIONS["4-3-3"].map(([x, y], i) => ({ id: i, x, y })));
  const boardRef = useRef(null);
  const dragId = useRef(null);

  const reset = f => { setFormation(f); setTokens(FORMATIONS[f].map(([x, y], i) => ({ id: i, x, y }))); };

  const moveTo = (id, clientX, clientY) => {
    const r = boardRef.current.getBoundingClientRect();
    const x = Math.min(97, Math.max(3, ((clientX - r.left) / r.width) * 100));
    const y = Math.min(97, Math.max(3, ((clientY - r.top) / r.height) * 100));
    setTokens(ts => ts.map(t => (t.id === id ? { ...t, x, y } : t)));
  };

  const start = (id, e) => { dragId.current = id; e.preventDefault(); };
  const move = e => {
    if (dragId.current == null) return;
    const p = e.touches ? e.touches[0] : e;
    moveTo(dragId.current, p.clientX, p.clientY);
  };
  const end = () => { dragId.current = null; };

  return (
    <Card tone={1} pad="md" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-display-m uppercase text-fg-1">Tactics Board</div>
          <p className="text-small text-fg-3">Drag any marker to set up your own formation. Free to use.</p>
        </div>
        <Segmented size="sm" label="Formation" value={formation} onChange={reset}
          options={Object.keys(FORMATIONS).map(f => ({ value: f, label: f }))} />
      </div>

      <div ref={boardRef} onMouseMove={move} onMouseUp={end} onMouseLeave={end}
        onTouchMove={move} onTouchEnd={end}
        className="relative aspect-[3/4] w-full select-none overflow-hidden rounded-card border border-line bg-[#12201A] sm:aspect-[4/5]">
        {/* Pitch markings */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full " preserveAspectRatio="none">
          <rect x="2" y="2" width="96" height="96" fill="none" stroke="#ffffff26" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
          <line x1="2" y1="50" x2="98" y2="50" stroke="#ffffff26" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
          <circle cx="50" cy="50" r="8" fill="none" stroke="#ffffff26" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
          <rect x="22" y="2" width="56" height="16" fill="none" stroke="#ffffff26" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
          <rect x="22" y="82" width="56" height="16" fill="none" stroke="#ffffff26" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
        </svg>
        {tokens.map(t => (
          <button key={t.id} type="button"
            onMouseDown={e => start(t.id, e)} onTouchStart={e => start(t.id, e)}
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
            className="absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-brand text-[11px] font-bold text-bg-0 active:cursor-grabbing sm:h-8 sm:w-8">
            {t.id === 0 ? "GK" : t.id}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" size="sm" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => reset(formation)}>Reset formation</Button>
        {unlocked ? (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" icon={<Save className="h-3.5 w-3.5" />} onClick={() => track("save_tactics", { formation, tool: "tactics_board" })}>Save formation</Button>
            <Button variant="outline" size="sm" icon={<Download className="h-3.5 w-3.5" />}>Export</Button>
          </div>
        ) : (
          <Button variant="gold" size="sm" icon={<Lock className="h-3.5 w-3.5" />} onClick={onUnlock}>Unlock Tactics Board Pro — save &amp; export</Button>
        )}
      </div>
    </Card>
  );
}
