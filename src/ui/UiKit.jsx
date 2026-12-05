import { useState } from "react";
import { Gift, Sparkles, Search, Mail, ArrowRight, Settings, Trophy, Zap } from "lucide-react";
import Background from "../components/Background.jsx";
import { GoldCoinIcon, ProPointsIcon } from "../components/CurrencyIcons.jsx";
import { Button, IconButton, Card, CardHeader, SectionHeader, Badge, Stat, Segmented, Input, Reveal, RevealGroup, Modal } from "./index.js";
import { getPerfSetting, setPerfSetting, usePerfMode } from "../motion.js";

// Living style guide for the primitives. Open the site with #ui at the end of the address.
// It is for reviewing the design system; nothing here touches the saved store data.
const COLORS = [
  ["bg-0", "#05070F"], ["bg-1", "#0B0F1A"], ["bg-2", "#121829"], ["bg-3", "#1A2236"],
  ["fg-1", "#F1F5F9"], ["fg-2", "#A3AEC2"], ["fg-3", "#8590A5"],
  ["brand", "#19F5A6"], ["gold", "#FBBF24"], ["emerald", "#34D399"], ["danger", "#FB7185"], ["info", "#38BDF8"],
];
const TYPE = [
  ["display-xl", "font-display italic uppercase text-display-xl", "Season Stars"],
  ["display-l", "font-display uppercase text-display-l", "Coin Shop"],
  ["display-m", "font-display uppercase text-display-m", "Order summary"],
  ["title", "text-title", "Instant credit"],
  ["body", "text-body text-fg-2", "Swap your demo points for coins to open more packs."],
  ["small", "text-small text-fg-2", "Fast tracked delivery, coins land in seconds."],
  ["label", "text-label uppercase text-fg-3", "Guaranteed"],
  ["numeric", "num font-display text-[2rem] font-bold text-gold", "1,250,000"],
];

function Section({ title, children }) {
  return (
    <Reveal as="section" className="mb-section-sm">
      <h2 className="mb-5 text-label uppercase text-fg-3">{title}</h2>
      {children}
    </Reveal>
  );
}

export default function UiKit() {
  const [seg, setSeg] = useState("promo"), [stake, setStake] = useState("25k"), [modal, setModal] = useState(false);
  const [email, setEmail] = useState(""), [err, setErr] = useState(null), [loading, setLoading] = useState(false), [value, setValue] = useState(1250000);
  const perf = usePerfMode();
  const [perfSetting, setPerf] = useState(getPerfSetting());

  return (
    <div className="relative min-h-dvh">
      <Background view="store" />
      <main className="mx-auto max-w-content px-4 py-12 sm:px-8 sm:py-section">
        <SectionHeader eyebrow="Design system" title="Z1-FUT UI kit" description="Every primitive of the redesign in one place. Tab through the page to check focus, resize to a phone width to see the bottom sheet."
          action={<Button variant="outline" iconRight={<ArrowRight />} onClick={() => { location.hash = ""; }}>Back to the site</Button>} />

        <Section title="Colour tokens">
          <RevealGroup className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {COLORS.map(([n, hex]) => (
              <div key={n} className="overflow-hidden rounded-field border border-line bg-bg-1">
                <div className="h-14" style={{ background: hex }} />
                <div className="px-3 py-2"><div className="text-small font-semibold text-fg-1">{n}</div><div className="num text-[11px] text-fg-3">{hex}</div></div>
              </div>
            ))}
          </RevealGroup>
        </Section>

        <Section title="Type scale">
          <Card pad="lg" className="space-y-5">
            {TYPE.map(([n, cls, sample]) => (
              <div key={n} className="flex flex-col gap-1 border-b border-line pb-5 last:border-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-8">
                <span className="w-28 shrink-0 text-label uppercase text-fg-3">{n}</span>
                <span className={cls}>{sample}</span>
              </div>
            ))}
          </Card>
        </Section>

        <Section title="Buttons">
          <Card pad="lg" className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" magnetic sheen icon={<Zap />}>Create order</Button>
              <Button variant="gold" magnetic sheen icon={<GoldCoinIcon glow={false} />}>150,000</Button>
              <Button variant="emerald" icon={<ProPointsIcon glow={false} />}>1,800</Button>
              <Button variant="outline">Pack probabilities</Button>
              <Button variant="ghost" icon={<Settings />}>Settings</Button>
              <Button variant="danger">Sell duplicates</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button><Button size="md">Medium</Button><Button size="lg">Large</Button><Button size="xl" variant="gold">Extra large</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button loading={loading} onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 1600); }}>Click to load</Button>
              <Button disabled>Disabled</Button>
              <IconButton label="Rewards" variant="outline"><Gift /></IconButton>
              <IconButton label="Search"><Search /></IconButton>
            </div>
          </Card>
        </Section>

        <Section title="Cards">
          <RevealGroup className="grid gap-6 md:grid-cols-3">
            <Card interactive accent>
              <CardHeader eyebrow="Tone 1" title="Interactive" description="Lifts 6 px and follows the cursor with a soft light." icon={<Sparkles />} />
            </Card>
            <Card tone={2} interactive spot="251 191 36" accent>
              <CardHeader eyebrow="Tone 2 · gold spot" title="Raised" description="For cards inside cards or the main summary." icon={<Trophy />} />
            </Card>
            <Card tone="glass">
              <CardHeader eyebrow="Glass" title="Glass" description="Only over something visible: header, sheets, toasts." />
            </Card>
          </RevealGroup>
        </Section>

        <Section title="Badges and stats">
          <div className="mb-6 flex flex-wrap gap-2">
            <Badge tone="brand" dot pulse>Live promo</Badge><Badge tone="gold">+10% bonus</Badge><Badge tone="emerald">Fast</Badge>
            <Badge tone="danger">2d 13h</Badge><Badge tone="info">Demo</Badge><Badge>1 per account</Badge>
            <Badge tone="gold" variant="solid">Popular</Badge><Badge tone="brand" variant="solid">New</Badge>
          </div>
          <RevealGroup className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Balance" value={value} tone="gold" icon={<GoldCoinIcon glow={false} />} />
            <Stat label="Packs opened" value={128} delta="+12" />
            <Stat label="Collection" value="24 / 40" progress={0.6} />
            <Stat label="Win rate" value={62} format={n => `${Math.round(n)}%`} delta="-3%" />
          </RevealGroup>
          <div className="mt-4"><Button size="sm" variant="outline" onClick={() => setValue(v => v + 250000)}>Add 250,000 (watch it roll)</Button></div>
        </Section>

        <Section title="Segmented controls">
          <div className="flex flex-col gap-4">
            <Segmented label="Pack tab" size="lg" value={seg} onChange={setSeg} options={[{ value: "promo", label: "Promo packs", badge: 3 }, { value: "classic", label: "Classic packs", badge: 3 }]} />
            <Segmented label="Stake" tone="gold" value={stake} onChange={setStake} options={["10k", "25k", "50k", "100k", "250k"].map(v => ({ value: v, label: v.toUpperCase() }))} />
            <div className="max-w-md"><Segmented label="Mode" block size="sm" tone="neutral" value={seg} onChange={setSeg} options={[{ value: "promo", label: "I list for" }, { value: "classic", label: "I want to receive" }]} /></div>
          </div>
        </Section>

        <Section title="Inputs">
          <Card pad="lg" className="grid gap-5 md:grid-cols-2">
            <Input label="Email" type="email" prefix={<Mail />} value={email} onChange={e => { setEmail(e.target.value); setErr(null); }}
              error={err} hint="Press Check with an invalid address to see the error state."
              suffix={<Button size="sm" variant="ghost" onClick={() => setErr(/^\S+@\S+\.\S+$/.test(email) ? null : `“${email || "empty"}” is not a valid email`)}>Check</Button>} />
            <Input label="Coins amount" size="lg" inputMode="numeric" defaultValue="1,000,000" prefix={<GoldCoinIcon glow={false} />} suffix={<span className="text-small">coins</span>} />
          </Card>
        </Section>

        <Section title="Modal">
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => setModal(true)}>Open modal</Button>
            <span className="text-small text-fg-3">Desktop: centred panel. Under 640 px: bottom sheet, drag the handle down to close.</span>
          </div>
        </Section>

        <Section title="Performance mode">
          <Card pad="lg" className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-prose text-small text-fg-2">Current mode: <b className="text-fg-1">{perf}</b>. Auto switches to low when frames take longer than 20 ms in the first seconds. Low turns off decorative loops and glass blur.</p>
            <Segmented label="Performance" size="sm" value={perfSetting} onChange={v => { setPerf(v); setPerfSetting(v); }}
              options={[{ value: "auto", label: "Auto" }, { value: "high", label: "High" }, { value: "low", label: "Low" }]} />
          </Card>
        </Section>
      </main>

      <Modal open={modal} onClose={() => setModal(false)} label="Example dialog" title="Example dialog" accent="#FBBF24" width={520}>
        <div className="space-y-5 px-6 pb-6 pt-4">
          <p className="text-body text-fg-2">Focus is trapped here: Tab cycles between the fields and buttons, Escape closes, and focus returns to the button that opened it.</p>
          <Input label="Promo code" data-autofocus />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setModal(false)}>Cancel</Button>
            <Button variant="gold" onClick={() => setModal(false)}>Apply</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
