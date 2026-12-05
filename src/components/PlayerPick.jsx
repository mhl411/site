import { useState } from "react";
import { motion } from "framer-motion";
import { Check, RotateCw } from "lucide-react";
import Modal from "./Modal.jsx";
import PlayerCard from "./PlayerCard.jsx";
import { Button } from "../ui/index.js";
import { spring } from "../motion.js";
import { sfx } from "../sfx.js";

// Player Pick: four face-down cards. Tap to flip (or flip all), then keep one.
// The kept card goes to the club; the other three are gone.
export default function PlayerPick({ pick, onKeep }) {
  const [up, setUp] = useState({}), [chosen, setChosen] = useState(null);
  const cards = pick?.cards || [], all = cards.length && cards.every(c => up[c.uid]);
  const flip = c => { if (up[c.uid]) { setChosen(c.uid); return; } sfx.swish(); setUp(u => ({ ...u, [c.uid]: true })); };
  const w = typeof window !== "undefined" && window.innerWidth < 640 ? 130 : 160;
  return (
    <Modal open={!!pick} onClose={() => {}} dismissible={false} width={860} label="Player pick" title={pick ? `${pick.pack.name} · keep 1 of ${cards.length}` : ""}>
      <div className="px-5 pb-5 sm:px-6">
        <p className="text-small text-fg-3">Tap a card to flip it. Tap a flipped card to select it, then keep it.</p>
        <div className="mt-5 grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-4" style={{ perspective: 1200 }}>
          {cards.map((c, i) => {
            const on = up[c.uid], sel = chosen === c.uid;
            return (
              <motion.button key={c.uid} type="button" onClick={() => flip(c)} aria-pressed={sel} aria-label={on ? `${c.first} ${c.name}, ${c.rating} ${c.pos}${sel ? ", selected" : ""}` : `Flip card ${i + 1}`}
                initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: sel ? -10 : 0 }} transition={{ ...spring.pop, delay: i * 0.08 }}
                className={`relative rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-gold ${sel ? "ring-2 ring-gold ring-offset-4 ring-offset-bg-1" : ""}`} style={{ width: w }}>
                <motion.div animate={{ rotateY: on ? 0 : 180 }} initial={{ rotateY: 180 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} style={{ transformStyle: "preserve-3d" }} className="relative">
                  <div style={{ backfaceVisibility: "hidden" }}><PlayerCard p={c} w={w} glow={c.tier !== "gold"} /></div>
                  <div className="absolute inset-0 grid place-items-center rounded-[14px] border-2 border-gold/50 bg-[radial-gradient(circle_at_50%_35%,#14523f,#05140f_70%)] shadow-[inset_0_0_30px_rgb(0_0_0/.7)]"
                    style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}>
                    <span className="font-display text-[2.5rem] font-black italic text-gold-grad">86+</span>
                    <span className="absolute bottom-4 text-[10px] font-bold uppercase tracking-[.2em] text-fg-3">Tap to flip</span>
                  </div>
                </motion.div>
                {sel && <span className="absolute -top-3 left-1/2 grid h-6 w-6 -translate-x-1/2 place-items-center rounded-full bg-gold text-[#3b2300]"><Check className="h-4 w-4" /></span>}
              </motion.button>
            );
          })}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!all && <Button variant="outline" size="md" icon={<RotateCw />} onClick={() => { sfx.swish(); setUp(Object.fromEntries(cards.map(c => [c.uid, true]))); }}>Flip all</Button>}
          <Button variant="gold" size="lg" disabled={!chosen} onClick={() => onKeep(cards.find(c => c.uid === chosen))}>Keep selected card</Button>
        </div>
      </div>
    </Modal>
  );
}
