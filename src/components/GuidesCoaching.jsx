import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Target, ShieldCheck, Flag, Compass, FileDown, Film, Library, Blocks, Send, Check, ArrowRight, Mail, FileText, Clock } from "lucide-react";
import { Card, CardHeader, Badge, Segmented, Button, Input, Modal } from "../ui/index.js";
import { page, ease } from "../motion.js";
import TacticsBoard from "./TacticsBoard.jsx";
import { GUIDES, DIGITAL_PRODUCTS, LEVELS, CONTACT_EMAIL } from "../guides.js";

const TAG_ICON = { Defending: ShieldCheck, "Build-up": Compass, Attacking: Target, "Set pieces": Flag, Tactics: BookOpen };
const SUB_ICON = { review: Film, plans: FileDown, library: Library, tactics: Blocks };
const usd = cents => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0 })}`;

function GuideCard({ g }) {
  const [open, setOpen] = useState(false);
  const Icon = TAG_ICON[g.tag] || BookOpen;
  return (
    <Card tone={1} pad="md" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Badge tone="emerald" size="sm">Free guide</Badge>
        <Badge tone={g.level === "adv" ? "gold" : g.level === "mid" ? "info" : "neutral"} size="sm">{LEVELS.find(l => l.id === g.level)?.label}</Badge>
      </div>
      <CardHeader icon={<Icon />} eyebrow={g.tag} title={g.title} />
      <button type="button" onClick={() => setOpen(v => !v)} className="flex items-center gap-1.5 self-start text-small font-semibold text-brand">
        {open ? "Hide the breakdown" : "Show the breakdown"}
        <ArrowRight className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, ease: ease.out }} className="overflow-hidden">
            <ol className="space-y-1.5 border-l border-line pl-3 text-small text-fg-2">
              {g.steps.map((s, i) => <li key={i} className="flex gap-2"><span className="num shrink-0 text-fg-3">{i + 1}.</span>{s}</li>)}
            </ol>
            <p className="mt-3 rounded-field border border-danger/25 bg-danger/[.06] px-3 py-2 text-small text-[rgb(254_202_202)]"><b className="font-semibold text-danger">Common mistake — </b>{g.mistake}</p>
            <p className="mt-2 rounded-field border border-brand/25 bg-brand/[.06] px-3 py-2 text-small text-fg-2"><b className="font-semibold text-brand">10-minute drill — </b>{g.drill}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

// A digital product: a file (video/PDF) or a software unlock — never a scheduled call.
function ProductCard({ p, onBuy }) {
  const Icon = SUB_ICON[p.tab] || FileDown;
  return (
    <Card tone={1} pad="md" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <Badge tone="gold" size="sm">{p.format}</Badge>
        <span className="num font-display text-[1.375rem] font-black text-fg-1">{usd(p.priceUsdCents)}</span>
      </div>
      <CardHeader icon={<Icon />} title={p.title} description={p.desc} />
      <ul className="space-y-1 text-[12.5px] text-fg-3">
        <li className="flex items-center gap-1.5"><FileDown className="h-3.5 w-3.5 shrink-0" />{p.delivery}</li>
        <li className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 shrink-0" />{p.turnaround}</li>
      </ul>
      <Button variant="gold" size="md" block onClick={() => onBuy(p)}>Buy</Button>
    </Card>
  );
}

function PurchaseSheet({ product, onClose, onSelectOffer }) {
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const submit = () => {
    if (!emailOk) { setTried(true); return; }
    onSelectOffer({ offerId: product.id, title: product.title, priceUsdCents: product.priceUsdCents, email: email.trim() });
    setSent(true);
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-brand/15 text-brand"><Check className="h-7 w-7" /></span>
        <h3 className="font-display text-display-m uppercase text-fg-1">Request sent</h3>
        <p className="max-w-xs text-small text-fg-3">{product.title} · {usd(product.priceUsdCents)}. We'll email {email} once payment is set up on the site — no card details are collected here.</p>
        <Button variant="outline" size="md" onClick={onClose}>Close</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-field border border-line bg-bg-2/60 px-3 py-2.5 text-small text-fg-3">
        {product.title} — <b className="num text-fg-1">{usd(product.priceUsdCents)}</b>. {product.delivery}, {product.turnaround.toLowerCase()}.
      </div>
      <Input label="Email (for delivery)" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}
        error={tried && !emailOk ? "Enter a valid email." : undefined} inputClassName="text-[16px]" />
      <p className="text-[12px] text-fg-3">This only sends a purchase request; no payment is collected on this page. Payment is set up separately by the site.</p>
      <Button variant="primary" size="lg" block icon={<Send className="h-4 w-4" />} onClick={submit} className={!emailOk && tried ? "opacity-60" : ""}>Send purchase request</Button>
    </div>
  );
}

const SECTIONS = [
  { value: "guides", label: "Free Guides", icon: <BookOpen /> },
  { value: "review", label: "Video Reviews", icon: <Film /> },
  { value: "plans", label: "Training Plans", icon: <FileDown /> },
  { value: "library", label: "Premium Pack", icon: <Library /> },
  { value: "tactics", label: "Tactics Board", icon: <Blocks /> },
];

// "Guides": free guides plus a catalogue of digital products — files and a software tool,
// never a scheduled live call. Pure UI — no wallet, localStorage or admin writes; buying a
// product only calls onSelectOffer(...), never moves coins or collects payment itself.
export default function GuidesCoaching({ onSelectOffer }) {
  const [sub, setSub] = useState("guides");
  const [level, setLevel] = useState("all");
  const [product, setProduct] = useState(null);
  const [toolUnlocked, setToolUnlocked] = useState(false);

  const guides = GUIDES.filter(g => level === "all" || g.level === level);
  const productsFor = tab => DIGITAL_PRODUCTS.filter(p => p.tab === tab);

  const buy = p => {
    if (p.id === "tactics-pro") { setToolUnlocked(false); }
    setProduct(p);
  };
  const onBought = d => { onSelectOffer?.(d); if (d.offerId === "tactics-pro") setToolUnlocked(true); };

  return (
    <motion.div variants={page} initial="hidden" animate="show" exit="exit" className="space-y-6 sm:space-y-8">
      {/* Hero: the whole first screen on arrival — title, one line, two actions. No promo
          banners, timers or badges in here on purpose, so the offer reads clean. */}
      <div className="flex flex-col items-center gap-4 pt-1 text-center sm:pt-3">
        <h1 className="font-display text-[1.75rem] font-black uppercase italic leading-tight text-fg-1 sm:text-[2.25rem]">Guides &amp; digital products</h1>
        <p className="max-w-lg text-small text-fg-3 sm:text-body">Free guides, plus downloadable training plans, video breakdowns and a tactics tool.</p>
        <div className="flex w-full max-w-sm flex-col gap-2.5 sm:w-auto sm:flex-row">
          <Button variant="gold" size="lg" block onClick={() => setSub("plans")}>Browse digital products</Button>
          <Button variant="outline" size="lg" block onClick={() => setSub("guides")}>Read guides</Button>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 text-center">
        <div className="relative mx-auto w-fit max-w-full rounded-[18px] p-px [background:linear-gradient(90deg,transparent,rgb(var(--brand)/.55),rgb(56_189_248/.45),transparent)]">
          <div className="max-w-full rounded-[17px] bg-bg-0/90 p-1.5">
            <Segmented size="lg" label="Section" value={sub} onChange={setSub} options={SECTIONS} />
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {sub === "guides" ? (
          <motion.div key="guides" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }} className="space-y-5">
            <Segmented size="sm" label="Level" value={level} onChange={setLevel}
              options={[{ value: "all", label: "All" }, ...LEVELS.map(l => ({ value: l.id, label: l.label }))]} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {guides.map(g => <GuideCard key={g.id} g={g} />)}
            </div>
          </motion.div>
        ) : sub === "tactics" ? (
          <motion.div key="tactics" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }} className="space-y-3">
            <TacticsBoard unlocked={toolUnlocked} onUnlock={() => buy(DIGITAL_PRODUCTS.find(p => p.id === "tactics-pro"))} />
          </motion.div>
        ) : (
          <motion.div key={sub} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {productsFor(sub).map(p => <ProductCard key={p.id} p={p} onBuy={buy} />)}
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={!!product} onClose={() => setProduct(null)} label="Buy a digital product" title={product?.title} accent="#f59e0b" width={460}>
        {product && <PurchaseSheet product={product} onClose={() => setProduct(null)} onSelectOffer={onBought} />}
      </Modal>

      <footer className="flex flex-col items-center gap-2 border-t border-line pt-5 text-[12.5px] text-fg-3 sm:flex-row sm:justify-center sm:gap-5">
        <a href="./terms.html" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-fg-1"><FileText className="h-3.5 w-3.5" />Terms</a>
        <a href="./privacy.html" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-fg-1"><FileText className="h-3.5 w-3.5" />Privacy Policy</a>
        <a href="./refund.html" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-fg-1"><FileText className="h-3.5 w-3.5" />Refund Policy</a>
        <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center gap-1.5 hover:text-fg-1"><Mail className="h-3.5 w-3.5" />{CONTACT_EMAIL}</a>
      </footer>
    </motion.div>
  );
}
