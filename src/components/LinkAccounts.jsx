import { useState } from "react";
import { motion } from "framer-motion";
import { Gamepad, Gamepad2, Monitor, Send, Check, Loader2, ShieldCheck, Star } from "lucide-react";

// Public gaming IDs only. Patterns follow each network's public naming rules (loosely).
export const LINKS = [
  { key: "psn", platform: "ps", title: "PlayStation Network", field: "PSN ID", icon: Gamepad2, color: "#3b82f6", re: /^[A-Za-z][A-Za-z0-9_-]{2,15}$/, hint: "3–16 characters, starts with a letter" },
  { key: "xbox", platform: "xbox", title: "Xbox Live", field: "Gamertag", icon: Gamepad, color: "#22c55e", re: /^[A-Za-z][A-Za-z0-9 ]{0,14}$/, hint: "Up to 15 characters" },
  { key: "ea", platform: "pc", title: "EA App / Steam", field: "EA ID or Steam ID", icon: Monitor, color: "#f97316", re: /^[A-Za-z0-9_.-]{4,32}$/, hint: "4–32 characters" },
];

export default function LinkAccounts({ user, update, compact }) {
  const [draft, setDraft] = useState(() => ({ psn: user.gaming.psn, xbox: user.gaming.xbox, ea: user.gaming.ea })), [bot, setBot] = useState(false);
  const save = (k, val) => update(u => ({ ...u, gaming: { ...u.gaming, [k]: val, primary: u.gaming.primary || (val ? LINKS.find(l => l.key === k).platform : null) } }));
  const setPrimary = p => update(u => ({ ...u, gaming: { ...u.gaming, primary: p } }));
  const linkBot = async () => { setBot(true); await new Promise(r => setTimeout(r, 1000)); update(u => ({ ...u, telegramBot: { linked: true, at: Date.now() } })); setBot(false); };

  return (
    <div className="space-y-3">
      {LINKS.map(l => {
        const val = user.gaming[l.key], d = draft[l.key] ?? "", ok = l.re.test(d.trim()), primary = user.gaming.primary === l.platform && !!val;
        return (
          <div key={l.key} className={`rounded-2xl border p-4 transition ${primary ? "border-neon-mint/50 bg-neon-mint/[.06]" : "border-white/10 bg-white/[.03]"}`}>
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: `${l.color}22`, color: l.color }}><l.icon className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{l.title}</div>
                <div className="text-xs text-slate-400">{val ? <>Linked: <b className="text-white">{val}</b></> : `Link your public ${l.field}`}</div>
              </div>
              {val && (primary
                ? <span className="flex items-center gap-1 rounded-md bg-neon-mint/15 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-neon-mint"><Star className="h-3 w-3" />Main</span>
                : <button onClick={() => setPrimary(l.platform)} className="rounded-md border border-white/15 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10">Make main</button>)}
            </div>
            <div className="mt-3 flex gap-2">
              <input value={d} onChange={e => setDraft(x => ({ ...x, [l.key]: e.target.value }))} placeholder={l.field} maxLength={32}
                className="h-10 min-w-0 flex-1 rounded-lg border border-white/10 bg-ink-950 px-3 text-sm outline-none focus:border-neon-mint/60" aria-label={l.field} />
              {val && d === val
                ? <button onClick={() => { save(l.key, ""); setDraft(x => ({ ...x, [l.key]: "" })); }} className="rounded-lg border border-white/10 px-3 text-xs font-semibold text-slate-300 hover:bg-white/5">Unlink</button>
                : <button disabled={!ok} onClick={() => save(l.key, d.trim())} className="rounded-lg bg-white px-4 text-xs font-bold uppercase tracking-wider text-black disabled:opacity-30">{val ? "Update" : "Link"}</button>}
            </div>
            {d && !ok && <div className="mt-1 text-[11px] text-rose-300">{l.hint}</div>}
          </div>
        );
      })}

      <div className={`flex flex-wrap items-center gap-3 rounded-2xl border p-4 ${user.telegramBot.linked ? "border-sky-400/40 bg-sky-400/[.06]" : "border-white/10 bg-white/[.03]"}`}>
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#229ED9]/20 text-[#229ED9]"><Send className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">Telegram bot notifications</div>
          <div className="text-xs text-slate-400">Order status updates from @PitchPullBot (demo: notifications appear on the site).</div>
        </div>
        {user.telegramBot.linked
          ? <motion.span initial={{ scale: .6 }} animate={{ scale: 1 }} className="flex items-center gap-1 rounded-md bg-sky-400/15 px-2.5 py-1 text-xs font-bold text-sky-300"><Check className="h-3.5 w-3.5" />Linked</motion.span>
          : <button onClick={linkBot} disabled={bot} className="flex items-center gap-1.5 rounded-lg bg-[#229ED9] px-3 py-2 text-xs font-bold text-white">{bot ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}Connect @PitchPullBot</button>}
      </div>

      {!compact && <p className="flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-neon-mint" />Only public IDs are stored. PITCHPULL never asks for PlayStation, Xbox, EA or Steam passwords, sign-in codes or backup codes. Your main platform is pre-selected in the Coin Shop calculator.</p>}
    </div>
  );
}
