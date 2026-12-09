import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, GraduationCap, Target, ShieldCheck, Flag, Compass, Video, CalendarClock, Send, Check, ArrowRight, Mail, FileText, Clock, Globe2, MonitorPlay } from "lucide-react";
import { Card, CardHeader, Badge, Segmented, Button, Input, Modal } from "../ui/index.js";
import { page, ease } from "../motion.js";
import { GUIDES, COACHES, TIERS, LEVELS, CONTACT_EMAIL } from "../guides.js";

const TAG_ICON = { Defending: ShieldCheck, "Build-up": Compass, Attacking: Target, "Set pieces": Flag, Tactics: BookOpen };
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

function CoachCard({ c }) {
  return (
    <Card tone={1} pad="md" className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-bg-2 text-fg-2"><Video className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-[15px] font-bold uppercase text-fg-1">{c.nick}</div>
          <div className="text-small text-fg-3">{c.spec}</div>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end sm:gap-1">
        <Badge tone="brand" size="sm">{c.format}</Badge>
        <span className="text-[11px] text-fg-3">{c.slots}</span>
      </div>
    </Card>
  );
}

// Compact format/price card, shown up front (hero area) so the format and the real
// conditions (duration, language, tool, turnaround) read without opening anything.
function TierCard({ tp, onBook }) {
  return (
    <Card tone={1} pad="md" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <Badge tone="gold" size="sm">{tp.format}</Badge>
        <span className="num font-display text-[1.375rem] font-black text-fg-1">{usd(tp.priceUsdCents)}</span>
      </div>
      <CardHeader icon={<CalendarClock />} title={tp.title} description={tp.desc} />
      <ul className="space-y-1 text-[12.5px] text-fg-3">
        <li className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 shrink-0" />{tp.duration}</li>
        <li className="flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5 shrink-0" />{tp.language}</li>
        <li className="flex items-center gap-1.5"><MonitorPlay className="h-3.5 w-3.5 shrink-0" />{tp.tool}</li>
        <li className="flex items-center gap-1.5"><Send className="h-3.5 w-3.5 shrink-0" />{tp.turnaround}</li>
      </ul>
      <Button variant="gold" size="md" block onClick={() => onBook(tp)}>Book this</Button>
    </Card>
  );
}

const PLATFORMS = [{ id: "pc", label: "PC" }, { id: "ps", label: "PlayStation" }, { id: "xbox", label: "Xbox" }];
const CONTACTS = [{ id: "telegram", label: "Telegram" }, { id: "discord", label: "Discord" }];

function BookingSheet({ tier, onClose, onSelectOffer }) {
  const [platform, setPlatform] = useState("pc");
  const [tz, setTz] = useState("");
  const [contactKind, setContactKind] = useState("telegram");
  const [handle, setHandle] = useState("");
  const [link, setLink] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);

  const handleOk = handle.trim().length >= 2;
  const tzOk = tz.trim().length >= 2;
  const blocked = !handleOk || !tzOk;

  const submit = () => {
    if (blocked) { setTried(true); return; }
    onSelectOffer({
      offerId: tier.id,
      title: tier.title,
      priceUsdCents: tier.priceUsdCents,
      booking: { platform, timezone: tz.trim(), contactKind, handle: handle.trim(), matchLink: link.trim() || null },
    });
    setSent(true);
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-brand/15 text-brand"><Check className="h-7 w-7" /></span>
        <h3 className="font-display text-display-m uppercase text-fg-1">Request sent</h3>
        <p className="max-w-xs text-small text-fg-3">{tier.title} · {usd(tier.priceUsdCents)}. The coach will reach you on {CONTACTS.find(c => c.id === contactKind)?.label} at {handle}. Payment is arranged outside the site.</p>
        <Button variant="outline" size="md" onClick={onClose}>Close</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 text-label uppercase text-fg-3">Platform</div>
        <Segmented size="sm" label="Platform" value={platform} onChange={setPlatform} options={PLATFORMS.map(p => ({ value: p.id, label: p.label }))} />
      </div>
      <Input label="Your timezone" placeholder="e.g. UTC+4 (Dubai)" value={tz} onChange={e => setTz(e.target.value)}
        error={tried && !tzOk ? "Enter your timezone (at least 2 characters)." : undefined} inputClassName="text-[16px]" />
      <div>
        <div className="mb-1.5 text-label uppercase text-fg-3">Contact</div>
        <Segmented size="sm" label="Contact" value={contactKind} onChange={setContactKind} options={CONTACTS.map(c => ({ value: c.id, label: c.label }))} />
      </div>
      <Input label={contactKind === "telegram" ? "@telegram" : "Discord tag"} placeholder={contactKind === "telegram" ? "@yourname" : "yourname#0000"} value={handle} onChange={e => setHandle(e.target.value)}
        error={tried && !handleOk ? "Enter a contact handle." : undefined} inputClassName="text-[16px]" />
      <Input label="Match recording link (optional)" placeholder="https://…" value={link} onChange={e => setLink(e.target.value)} inputClassName="text-[16px]" />
      {tried && blocked && <p role="alert" className="text-small text-danger">Fill in your timezone and contact handle to continue.</p>}
      <div className="rounded-field border border-line bg-bg-2/60 px-3 py-2.5 text-small text-fg-3">
        {tier.title} — <b className="num text-fg-1">{usd(tier.priceUsdCents)}</b>. This only sends the booking request; payment is set up separately by the site, not collected here.
      </div>
      <Button variant="primary" size="lg" block icon={<Send className="h-4 w-4" />} onClick={submit} className={blocked ? "opacity-60" : ""}>Send booking request</Button>
    </div>
  );
}

const TERMS_TEXT = (
  <div className="space-y-3 text-small text-fg-2">
    <p>These terms cover guides and 1-on-1 coaching bookings on this page only.</p>
    <p>Guides are free and open to everyone — no booking, no payment, no account needed.</p>
    <p>A coaching booking only sends a request with your contact details to the coach. No payment is collected on this page; the coach (or the site, once a payment provider is connected) will arrange payment with you separately.</p>
    <p>A session's result depends on the player — a coach can only promise effort and honest feedback, never a specific rank, outcome or result.</p>
    <p>Questions about a booking: {CONTACT_EMAIL}.</p>
  </div>
);

const REFUND_TEXT = (
  <div className="space-y-3 text-small text-fg-2">
    <p>Live session (60-minute session, or a session inside the 4-session package): free to reschedule or cancel up to 24 hours before the scheduled time. Cancelling with less notice, or not joining, forfeits that session.</p>
    <p>Match recording review: refundable in full any time before the coach has started writing it. Once delivered, it isn't refundable.</p>
    <p>4-session package: unused sessions can be refunded; a session already completed is not.</p>
    <p>To request a change or a refund, contact {CONTACT_EMAIL} with your booking details.</p>
  </div>
);

function PolicyModal({ open, onClose, title, children }) {
  return (
    <Modal open={open} onClose={onClose} label={title} title={title} accent="#10b981" width={480}>
      <div className="px-6 pb-6">{children}</div>
    </Modal>
  );
}

// "Guides & Coaching": short, practical guides plus a booking flow for 1-on-1 coaching
// tiers. Pure UI — no wallet, localStorage or admin writes; selecting a paid tier only
// calls onSelectOffer(...), never moves coins or collects payment details itself.
export default function GuidesCoaching({ onSelectOffer }) {
  const [sub, setSub] = useState("guides");
  const [level, setLevel] = useState("all");
  const [tier, setTier] = useState(null);
  const [policy, setPolicy] = useState(null); // "terms" | "refund" | null
  const pricingRef = useRef(null);

  const guides = GUIDES.filter(g => level === "all" || g.level === level);
  const goToPricing = () => { setSub("coaching"); pricingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  return (
    <motion.div variants={page} initial="hidden" animate="show" exit="exit" className="space-y-6 sm:space-y-8">
      {/* Hero: the whole first screen on arrival — title, one line, two actions. No promo
          banners, timers or badges in here on purpose, so the offer reads clean. */}
      <div className="flex flex-col items-center gap-4 pt-1 text-center sm:pt-3">
        <h1 className="font-display text-[1.75rem] font-black uppercase italic leading-tight text-fg-1 sm:text-[2.25rem]">Guides & 1-on-1 coaching</h1>
        <p className="max-w-lg text-small text-fg-3 sm:text-body">Match breakdowns, tactics and real online training — book a coach or read a free guide.</p>
        <div className="flex w-full max-w-sm flex-col gap-2.5 sm:w-auto sm:flex-row">
          <Button variant="gold" size="lg" block onClick={goToPricing}>Choose a lesson</Button>
          <Button variant="outline" size="lg" block onClick={() => setSub("guides")}>Read guides</Button>
        </div>
      </div>

      {/* Pricing strip: real formats and conditions, visible up front regardless of subtab. */}
      <div ref={pricingRef} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {TIERS.map(tp => <TierCard key={tp.id} tp={tp} onBook={setTier} />)}
      </div>

      <div className="flex flex-col items-center gap-3 text-center">
        <div className="relative mx-auto w-fit max-w-full rounded-[18px] p-px [background:linear-gradient(90deg,transparent,rgb(var(--brand)/.55),rgb(56_189_248/.45),transparent)]">
          <div className="max-w-full rounded-[17px] bg-bg-0/90 p-1.5">
            <Segmented size="lg" label="Section" value={sub} onChange={setSub}
              options={[{ value: "guides", label: "Guides", icon: <BookOpen /> }, { value: "coaching", label: "1-on-1 Lessons", icon: <GraduationCap /> }]} />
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
        ) : (
          <motion.div key="coaching" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }} className="space-y-3">
            <h3 className="font-display text-display-m uppercase text-fg-1">Coaches</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {COACHES.map(c => <CoachCard key={c.id} c={c} />)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={!!tier} onClose={() => setTier(null)} label="Book a coaching tier" title={tier?.title} accent="#f59e0b" width={460}>
        {tier && <BookingSheet tier={tier} onClose={() => setTier(null)} onSelectOffer={d => onSelectOffer?.(d)} />}
      </Modal>

      <PolicyModal open={policy === "terms"} onClose={() => setPolicy(null)} title="Terms">{TERMS_TEXT}</PolicyModal>
      <PolicyModal open={policy === "refund"} onClose={() => setPolicy(null)} title="Refund Policy">{REFUND_TEXT}</PolicyModal>

      <footer className="flex flex-col items-center gap-2 border-t border-line pt-5 text-[12.5px] text-fg-3 sm:flex-row sm:justify-center sm:gap-5">
        <button type="button" onClick={() => setPolicy("terms")} className="inline-flex items-center gap-1.5 hover:text-fg-1"><FileText className="h-3.5 w-3.5" />Terms</button>
        <button type="button" onClick={() => setPolicy("refund")} className="inline-flex items-center gap-1.5 hover:text-fg-1"><FileText className="h-3.5 w-3.5" />Refund Policy</button>
        <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center gap-1.5 hover:text-fg-1"><Mail className="h-3.5 w-3.5" />{CONTACT_EMAIL}</a>
      </footer>
    </motion.div>
  );
}
