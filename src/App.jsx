import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Background from "./components/Background.jsx";
import Header from "./components/Header.jsx";
import Featured from "./components/Featured.jsx";
import PackCard from "./components/PackCard.jsx";
import Club from "./components/Club.jsx";
import CoinShop from "./components/CoinShop.jsx";
import CoinInfo from "./components/CoinInfo.jsx";
import { OrderModal, OrdersPanel, useNow } from "./components/Orders.jsx";
import { newOrderId, isDone } from "./orders.js";
import { TaxCalculator, Faq, HelpChat } from "./components/Extras.jsx";
import PackOpening from "./opening/PackOpening.jsx";
import { openPack, sellValue, cardKey } from "./odds.js";
import OddsModal from "./components/OddsModal.jsx";
import TopUpModal from "./components/TopUpModal.jsx";
import { PACKS, START, fmt } from "./data.js";
import { CoinIcon, PointsIcon } from "./components/Icons.jsx";
import { Ball } from "./components/FootballArt.jsx";
import PenaltyGame from "./components/PenaltyGame.jsx";
import ArcadeHub from "./components/ArcadeHub.jsx";
import WeeklyCup from "./components/WeeklyCup.jsx";
import AuthModal from "./components/AuthModal.jsx";
import ProfileWidget from "./components/ProfileWidget.jsx";
import Dashboard from "./components/Dashboard.jsx";
import LinkAccounts from "./components/LinkAccounts.jsx";
import Modal from "./components/Modal.jsx";
import { useAuth, tierOf, WELCOME_BONUS, DAILY_BONUS, canClaimDaily } from "./auth.js";
import { seasonOf, seasonById, standings, CUP_PRIZES, roundXp } from "./cup.js";

const load = () => { try { return JSON.parse(localStorage.getItem("pp_store_v3")) || null; } catch { return null; } };

export default function App() {
  const [s, setS] = useState(() => load() || { coins: START.coins, points: START.points, owned: [], players: [] });
  const [view, setView] = useState("store"), [tab, setTab] = useState("promo"), [toast, setToast] = useState(null), [opening, setOpening] = useState(null);
  const [oddsPack, setOddsPack] = useState(null), [topUp, setTopUp] = useState(false);
  const [orderDraft, setOrderDraft] = useState(null), [viewOrder, setViewOrder] = useState(null);
  const orders = s.orders || [];
  const now = useNow(orders.some(o => !o.credited), 250);
  // credit coins once an order reaches "Completed"
  useEffect(() => {
    const due = orders.filter(o => !o.credited && isDone(o, now));
    if (!due.length) return;
    const ids = new Set(due.map(o => o.id)), gain = due.reduce((a, o) => a + o.total, 0);
    setS(v => ({ ...v, coins: v.coins + gain, orders: (v.orders || []).map(o => (ids.has(o.id) ? { ...o, credited: true } : o)),
      history: [...due.map(o => ({ id: o.id + "h", t: Date.now(), type: "exchange", coins: o.total, price: o.price, platform: o.platform, mode: o.modeLabel })), ...(v.history || [])].slice(0, 50) }));
    setToast({ kind: "exchange", currency: "coins", gain });
  }, [now]);
  const confirmOrder = () => {
    const d = orderDraft; if (!d || s.points < d.price) return;
    setS(v => ({ ...v, points: v.points - d.price, orders: [{ ...d, created: Date.now(), credited: false }, ...(v.orders || [])].slice(0, 30) }));
    setOrderDraft(null); setViewOrder(d.id);
  };
  useEffect(() => { try { localStorage.setItem("pp_store_v3", JSON.stringify(s)); } catch {} }, [s]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); }, [toast]);

  const buy = (pack, currency) => {
    const price = currency === "coins" ? pack.coins : pack.points;
    if (s[currency] < price) return;
    const uid = Date.now() + Math.random();
    setS(v => ({ ...v, [currency]: v[currency] - price, owned: [{ uid, id: pack.id, currency }, ...v.owned] }));
    setToast({ kind: "buy", pack, currency, price, uid });
  };
  const byId = Object.fromEntries(PACKS.map(p => [p.id, p]));
  const open = uid => { const o = s.owned.find(x => x.uid === uid); if (o) setOpening({ uid, pack: byId[o.id], players: openPack(o.id) }); };
  const finish = players => {
    setS(v => ({ ...v, owned: v.owned.filter(x => x.uid !== opening.uid), players: [...players, ...v.players],
      history: [{ id: Date.now() + Math.random(), t: Date.now(), type: "pack", pack: opening.pack.name, best: `${players[0].rating} ${players[0].pos} ${players[0].name}` }, ...(v.history || [])].slice(0, 50) }));
    setOpening(null); setView("club");
  };
  const sell = uids => {
    const set = new Set(uids), sold = s.players.filter(p => set.has(p.uid)), gain = sold.reduce((a, p) => a + sellValue(p), 0);
    setS(v => ({ ...v, coins: v.coins + gain, players: v.players.filter(p => !set.has(p.uid)) }));
    setToast({ kind: "sell", n: sold.length, gain });
  };
  // Weekly Arcade Cup: XP per round, prizes when a season ends (or on the demo "end now" button)
  const cup = s.cup && s.cup.season === seasonOf().id ? s.cup : { season: seasonOf().id, xp: 0, rounds: 0 };
  const finishSeason = (c, t) => {
    const me = standings(seasonById(c.season), c.xp, t).find(p => p.you), prize = c.rounds ? CUP_PRIZES[me.rank - 1] : null;
    setS(v => ({ ...v, coins: v.coins + (prize?.coins || 0), vip: v.vip || !!prize?.vip, codes: prize?.code ? [...new Set([...(v.codes || []), prize.code])] : v.codes,
      freeSpins: (v.freeSpins || 0) + (prize?.spins || 0), cup: { season: seasonOf().id, xp: 0, rounds: 0 } }));
    setToast({ kind: "cup", rank: me.rank, prize });
  };
  useEffect(() => {
    const check = () => { if (s.cup && s.cup.season !== seasonOf().id) finishSeason(s.cup, seasonById(s.cup.season).end); };
    check(); const i = setInterval(check, 60000); return () => clearInterval(i);
  }, [s.cup?.season]);
  // ---- accounts ----
  const auth = useAuth(), user = auth.user;
  const afterOnboard = useRef(null);
  const [authAsk, setAuthAsk] = useState(null), [onboard, setOnboard] = useState(false), [dashTab, setDashTab] = useState("overview");
  const volume = orders.filter(o => o.credited).reduce((a, o) => a + o.total, 0);
  const tier = tierOf(volume), personalPct = Math.max(user ? tier.discount : 0, s.vip ? 15 : 0);
  const personalLabel = s.vip && 15 >= tier.discount ? "Cup VIP" : tier.name;
  const needAuth = (reason, then) => { if (user) return then(); setAuthAsk({ reason, then }); };
  const onAuthed = ({ isNew }) => {
    if (isNew) { setS(v => ({ ...v, coins: v.coins + WELCOME_BONUS })); setToast({ kind: "topup", currency: "coins", gain: WELCOME_BONUS, label: "Welcome bonus" }); setOnboard(true); }
    const then = authAsk?.then; setAuthAsk(null);
    if (then) { if (isNew) afterOnboard.current = then; else setTimeout(then, 50); }
  };
  const claimDaily = () => needAuth("Sign in to claim your daily bonus.", () => {
    if (user && !canClaimDaily(user)) return;
    auth.update({ dailyAt: Date.now() }); setS(v => ({ ...v, coins: v.coins + DAILY_BONUS })); setToast({ kind: "topup", currency: "coins", gain: DAILY_BONUS, label: "Daily bonus" });
  });
  const closeOnboard = () => { setOnboard(false); const f = afterOnboard.current; afterOnboard.current = null; if (f) setTimeout(f, 250); };
  const openDash = t => { setDashTab(t); setView("account"); window.scrollTo({ top: 0 }); };
  useEffect(() => { if (view === "account" && !user) setView("store"); }, [view, user]);
  const doTopUp = (kind, amount) => { setS(v => ({ ...v, [kind]: v[kind] + amount })); setToast({ kind: "topup", currency: kind, gain: amount }); };
  const clubKeys = new Set(s.players.map(cardKey));
  useEffect(() => { document.body.style.overflow = opening ? "hidden" : ""; }, [opening]);
  const tabs = [{ id: "promo", label: "Promo Packs" }, { id: "classic", label: "Classic Packs" }];
  const list = PACKS.filter(p => p.tab === tab && !(tab === "promo" && p.id === "season-stars"));

  return (
    <div className="relative min-h-screen">
      <Background />
      <div className="bg-amber-950/70 px-4 py-1.5 text-center text-[12px] text-amber-200/90">Independent fan-made interface, not affiliated with EA or any game publisher. Players and clubs are fictional. Coins and points are free demo currency with no real value.</div>
      <Header view={view} setView={setView} coins={s.coins} points={s.points} clubCount={s.players.length} packCount={s.owned.length}
        onTopUp={() => setTopUp(true)}
        account={<ProfileWidget user={user} volume={volume} coins={s.coins} onSignIn={() => setAuthAsk({ reason: null })} onOpen={openDash} onDaily={claimDaily} onSignOut={() => { auth.signOut(); if (view === "account") setView("store"); }} />} />

      <main className="mx-auto max-w-[1320px] px-4 pb-24 pt-8 sm:px-8">
        <AnimatePresence mode="wait">
          {view === "store" ? (
            <motion.div key="store" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-10">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[.08]">
                <div className="flex gap-1">
                  {tabs.map(t => (
                    <button key={t.id} onClick={() => setTab(t.id)} className={`relative px-5 pb-4 pt-2 font-display text-2xl font-bold uppercase tracking-wide transition-colors ${tab === t.id ? "text-white" : "text-slate-500 hover:text-slate-300"}`}>
                      {t.label}
                      <span className="ml-2 align-middle text-sm text-slate-500">{PACKS.filter(p => p.tab === t.id).length}</span>
                      {tab === t.id && <motion.span layoutId="tabLine" className="absolute inset-x-3 -bottom-px h-[3px] rounded-full bg-gradient-to-r from-neon-mint via-cyan-400 to-violet-500 shadow-[0_0_14px_rgba(34,211,238,.8)]" />}
                    </button>
                  ))}
                </div>
                <p className="flex items-center gap-2 pb-4 text-sm text-slate-400"><motion.span className="inline-block w-6" animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: "linear" }}><Ball className="w-full" /></motion.span>Hover a pack to inspect it. Prices in demo coins or points.</p>
              </div>
              <AnimatePresence mode="wait">
                <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: .15 } }} className="space-y-10">
                  {s.coins < 15000 && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/25 bg-amber-300/[.07] px-5 py-3">
                      <span className="flex items-center gap-3 text-sm text-amber-100"><CoinIcon className="h-6 w-6" />Running low on coins. Top up your demo balance for free, or sell duplicates in your club.</span>
                      <button onClick={() => setTopUp(true)} className="rounded-lg bg-gradient-to-b from-amber-200 to-amber-500 px-4 py-2 font-display text-base font-bold uppercase tracking-wider text-black hover:brightness-110">Top up balance</button>
                    </motion.div>
                  )}
                  {tab === "promo" && <Featured pack={PACKS[0]} coins={s.coins} points={s.points} onBuy={buy} onOdds={setOddsPack} onTopUp={() => setTopUp(true)} />}
                  <div className={`grid gap-6 sm:grid-cols-2 ${list.length > 2 ? "xl:grid-cols-3" : ""}`}>
                    {list.map((p, i) => <PackCard key={p.id} pack={p} index={i} coins={s.coins} points={s.points} onBuy={buy} onOdds={setOddsPack} onTopUp={() => setTopUp(true)} />)}
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          ) : view === "coins" ? (
            <motion.div key="coins" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <CoinShop points={s.points} orderCount={orders[0]?.id} discountPct={personalPct} discountLabel={personalLabel} defaultPlatform={user?.gaming.primary || null} codes={s.codes || []} freeSpins={s.freeSpins || 0} onUseFreeSpin={() => setS(v => ({ ...v, freeSpins: Math.max(0, (v.freeSpins || 0) - 1) }))} onTopUp={() => setTopUp(true)} onCreateOrder={d => needAuth("Sign in to create an order.", () => setOrderDraft({ ...d, id: newOrderId() }))} />
              <div className="mt-6"><OrdersPanel orders={orders} onOpen={setViewOrder} onClear={() => setS(v => ({ ...v, orders: (v.orders || []).filter(o => !o.credited) }))} /></div>
              <div className="mt-6 grid gap-6 lg:grid-cols-2"><TaxCalculator /><Faq /></div>
              <div className="mt-6"><CoinInfo history={s.history || []} players={s.players} /></div>
            </motion.div>
          ) : view === "account" && user ? (
            <motion.div key="account" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Dashboard user={user} update={auth.update} tab={dashTab} setTab={setDashTab} orders={orders} stats={s.arcadeStats || {}} volume={volume} now={Date.now()} cupVip={!!s.vip}
                onRepeat={o => setOrderDraft({ platform: o.platform, platformId: o.platformId, mode: o.mode, modeLabel: o.modeLabel, eta: o.eta, coins: o.coins, bonus: o.bonus, bonusPct: o.bonusPct, total: o.total - (o.wheelBonus || 0), promo: null, discount: 0, vipDiscount: o.vipDiscount, discountLabel: o.discountLabel, base: o.base, price: o.base - (o.vipDiscount || 0), wheelBonus: 0, id: newOrderId() })}
                onReferralDemo={() => { auth.update(u => ({ ...u, referral: { ...u.referral, invited: u.referral.invited + 1, earned: u.referral.earned + 100000 } })); setS(v => ({ ...v, coins: v.coins + 100000 })); setToast({ kind: "topup", currency: "coins", gain: 100000, label: "Referral bonus" }); }}
                onSignOut={() => { auth.signOut(); setView("store"); }} />
            </motion.div>
          ) : view === "arcade" ? (
            <motion.div key="arcade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ArcadeHub coins={s.coins} history={s.arcade || []}
                onSpend={n => setS(v => ({ ...v, coins: v.coins - n }))}
                onWin={n => setS(v => ({ ...v, coins: v.coins + n }))}
                onAddDemo={() => doTopUp("coins", 500000)}
                onRecord={e => setS(v => {
                  const c = v.cup && v.cup.season === seasonOf().id ? v.cup : { season: seasonOf().id, xp: 0, rounds: 0 };
                  const st = v.arcadeStats || { rounds: 0, wins: 0 };
                  return { ...v, arcade: [e, ...(v.arcade || [])].slice(0, 20), cup: { ...c, xp: c.xp + roundXp(e), rounds: c.rounds + 1 }, arcadeStats: { rounds: st.rounds + 1, wins: st.wins + (e.payout > e.stake ? 1 : 0) } };
                })}
                cup={<WeeklyCup xp={cup.xp} rounds={cup.rounds} onEndSeason={() => finishSeason(cup, Date.now())} />} />
            </motion.div>
          ) : (
            <motion.div key="club" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Club owned={s.owned} players={s.players} onOpen={open} onSell={sell} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 26 }}
            className="fixed bottom-24 left-1/2 z-50 flex w-max lg:bottom-6 max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-ink-800/95 px-5 py-3 shadow-2xl">
            {toast.kind === "buy" ? (<>
              {toast.currency === "coins" ? <CoinIcon className="h-6 w-6" /> : <PointsIcon className="h-6 w-6" />}
              <span className="text-sm"><b className="font-semibold">{toast.pack.name}</b> added to your club · −{fmt(toast.price)}</span>
              <button onClick={() => { open(toast.uid); setToast(null); }} className="ml-2 rounded-md bg-neon-mint px-3 py-1 text-xs font-bold uppercase tracking-wider text-black hover:brightness-110">Open now</button>
              <button onClick={() => { setView("club"); setToast(null); }} className="text-sm font-semibold text-slate-300 hover:underline">Club</button>
            </>) : toast.kind === "cup" ? (<>
              <span className="text-xl">🏆</span>
              <span className="text-sm">Weekly Arcade Cup finished · you placed <b>#{toast.rank}</b>{toast.prize ? <> · <b className="text-amber-200">+{fmt(toast.prize.coins)} coins</b>{toast.prize.vip ? " + VIP 15% off" : toast.prize.code ? ` + code ${toast.prize.code}` : toast.prize.spins ? ` + ${toast.prize.spins} free spins` : ""}</> : " · outside the top 10, no prize this time"}</span>
            </>) : (<>
              {toast.currency === "points" ? <PointsIcon className="h-6 w-6" /> : <CoinIcon className="h-6 w-6" />}
              <span className="text-sm">{toast.kind === "sell" ? <>Sold <b>{toast.n}</b> card{toast.n > 1 ? "s" : ""}</> : toast.kind === "exchange" ? "Order completed" : toast.label || "Balance topped up"} · <b className={toast.currency === "points" ? "text-sky-200" : "text-amber-200"}>+{fmt(toast.gain)}</b></span>
            </>)}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{opening && <PackOpening key={opening.uid} pack={opening.pack} players={opening.players} clubKeys={clubKeys} onFinish={finish} />}</AnimatePresence>

      <HelpChat raised={view === "coins"} />
      <OrderModal draft={orderDraft} order={viewOrder ? orders.find(o => o.id === viewOrder) : null} points={s.points} onConfirm={confirmOrder}
        onClose={() => { setOrderDraft(null); setViewOrder(null); }} />
      <OddsModal pack={oddsPack} onClose={() => setOddsPack(null)} />
      <AuthModal open={!!authAsk} reason={authAsk?.reason} onClose={() => setAuthAsk(null)} onAuthed={onAuthed} />
      <Modal open={onboard && !!user} onClose={closeOnboard} accent="#19f5a6" width={560} label="Link your gaming profile">
        {user && <div className="p-6 sm:p-7">
          <div className="text-[11px] font-semibold uppercase tracking-[.3em] text-neon-mint">Welcome, {user.nickname}</div>
          <h3 className="font-display text-3xl font-black uppercase italic leading-tight">Link your gaming profile</h3>
          <p className="mb-4 mt-1 text-sm text-slate-400">Pick your main platform and add your public ID. It will be pre-selected in the Coin Shop.</p>
          <LinkAccounts user={user} update={auth.update} />
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={closeOnboard} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-400 hover:text-white">Skip for now</button>
            <button onClick={() => { auth.update({ onboarded: true }); closeOnboard(); }} className="rounded-xl bg-neon-mint px-5 py-2.5 text-sm font-bold text-black">Done</button>
          </div>
        </div>}
      </Modal>
      <TopUpModal open={topUp} onClose={() => setTopUp(false)} onTopUp={doTopUp} coins={s.coins} points={s.points} />

      <footer className="relative mt-10 overflow-hidden border-t border-white/[.06] pb-8 pt-10 text-center text-xs text-slate-500">
        <div className="absolute inset-x-0 bottom-0 h-40 bg-[repeating-linear-gradient(90deg,rgba(22,101,52,.22)_0_80px,rgba(21,128,61,.16)_80px_160px)] [mask-image:linear-gradient(to_top,#000,transparent)]" />
        {view !== "arcade" && <div className="relative px-4"><PenaltyGame onReward={n => setS(v => ({ ...v, coins: v.coins + n }))} /></div>}
        <p className="relative mx-auto mt-6 max-w-3xl px-4">PITCHPULL is an independent fan-made simulator. Not an official EA store and not affiliated with Electronic Arts or any game publisher. No real money is accepted or paid out.</p>
      </footer>
    </div>
  );
}
