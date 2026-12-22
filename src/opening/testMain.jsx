// Stand-alone preview of the pack opening with local test players (no network, no shop state).
// Not part of the site build: built with vite.opening.config.js for the review artifact.
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, MotionConfig } from "framer-motion";
import PackOpening from "./PackOpening.jsx";
import db from "../db/players.json";
import "../index.css";

const by = (pid, extra = {}) => { const p = db.find(x => x.pid === pid); return { ...p, uid: pid + Math.random().toString(36).slice(2, 6), ...extra }; };
const filler = [by("z1-kobbie_mainoo"), by("z1-arda_guler"), by("z1-bukayo_saka"), by("z1-florian_wirtz")];
const SETS = {
  "Common · Silver 77": [by("z1-kobbie_mainoo"), ...filler.slice(1)],
  "Rare · Gold 85": [by("z1-bukayo_saka"), ...filler.slice(0, 3)],
  "Walkout · Season Star 86": [by("z1-virgil_van_dijk"), ...filler.slice(0, 3)],
  "Walkout · Elite Gold 92": [by("z1-erling_haaland"), ...filler.slice(0, 3)],
  "Icon · Legend 98": [by("z1-pele"), ...filler.slice(0, 3)],
  "Double walkout": [by("z1-kylian_mbappe"), by("z1-pele"), ...filler.slice(0, 2)],
};
const LONG = { nationName: "Bundesrepublik Deutschland", clubName: "Borussia Mönchengladbach Fußball-Verein", first: "Maximilian", name: "Schwarzenegger-Müller" };

function Demo() {
  const [open, setOpen] = useState(null);
  const [rtl, setRtl] = useState(false), [long, setLong] = useState(false);
  document.documentElement.dir = rtl ? "rtl" : "ltr";
  const start = k => { const ps = SETS[k].map(p => ({ ...p, ...(long ? LONG : {}), uid: p.uid + Math.random() })); setOpen({ uid: Math.random(), players: ps, k }); };
  return (
    <div className="min-h-screen bg-bg-0 p-6 text-fg-1">
      <h1 className="font-display text-4xl font-black uppercase">Pack opening — preview</h1>
      <p className="mt-2 max-w-xl text-fg-2">Pick a card to open. Players here are local test data; in the shop the walkout uses the real photo of the pulled player. Sound on/off and Skip are inside the scene.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {Object.keys(SETS).map(k => <button key={k} onClick={() => start(k)} className="rounded-field border border-line bg-bg-2 px-5 py-3 font-display text-lg font-bold uppercase tracking-wide hover:bg-bg-3">{k}</button>)}
      </div>
      <div className="mt-5 flex gap-5 text-sm text-fg-2">
        <label><input type="checkbox" checked={rtl} onChange={e => setRtl(e.target.checked)} /> RTL (Arabic)</label>
        <label><input type="checkbox" checked={long} onChange={e => setLong(e.target.checked)} /> Long German names</label>
      </div>
      <AnimatePresence>{open && <PackOpening key={open.uid} pack={{ id: "demo", name: "Premium Gold Pack" }} players={open.players} clubKeys={[]} onFinish={() => setOpen(null)} />}</AnimatePresence>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<MotionConfig reducedMotion="user"><Demo /></MotionConfig>);
