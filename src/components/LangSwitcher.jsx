import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LANGS, useLang } from "../i18n.js";

// Header language menu: flag + code on the button, the six languages in a dropdown.
// Switching is instant (no reload) and remembered in localStorage pp_lang.
export default function LangSwitcher({ className = "" }) {
  const { lang, t, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const cur = LANGS.find(l => l.id === lang) || LANGS[0];
  useEffect(() => {
    if (!open) return undefined;
    const down = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const key = e => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", down);
    window.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); window.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={ref} className={`relative ${className}`}>
      <button type="button" onClick={() => setOpen(o => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={`${t("lang.label")}: ${cur.label}`} title={t("lang.label")}
        className="pressable flex h-7 items-center gap-1.5 rounded-[8px] border border-line bg-bg-1/70 px-1.5 text-[12px] font-semibold text-fg-2 transition-colors hover:text-fg-1 sm:h-9 sm:rounded-[10px] sm:px-2">
        <span className="text-[15px] leading-none" aria-hidden="true">{cur.flag}</span>
        <span className="hidden sm:inline">{cur.short}</span>
        <ChevronDown className={`hidden h-3.5 w-3.5 text-fg-3 transition-transform sm:block ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul role="listbox" aria-label={t("lang.label")} initial={{ opacity: 0, y: -6, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: .16 }}
            className="absolute end-0 top-[calc(100%+8px)] z-50 w-48 overflow-hidden rounded-[12px] border border-line-strong bg-bg-2/95 p-1 shadow-[0_18px_40px_-12px_rgb(0_0_0/.8)] backdrop-blur">
            <li className="flex items-center gap-1.5 px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[.14em] text-fg-3"><Globe className="h-3 w-3" aria-hidden="true" />{t("lang.label")}</li>
            {LANGS.map(l => (
              <li key={l.id} role="option" aria-selected={l.id === lang}>
                <button type="button" lang={l.id} dir={l.rtl ? "rtl" : "ltr"} onClick={() => { setLang(l.id); setOpen(false); }}
                  className={`flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-start text-[13px] transition-colors ${l.id === lang ? "bg-bg-3 text-fg-1" : "text-fg-2 hover:bg-bg-3/60 hover:text-fg-1"}`}>
                  <span className="text-[16px] leading-none" aria-hidden="true">{l.flag}</span>
                  <span className="flex-1">{l.label}</span>
                  <span className="text-[11px] font-semibold text-fg-3">{l.short}</span>
                  {l.id === lang && <Check className="h-3.5 w-3.5 text-brand" aria-hidden="true" />}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
