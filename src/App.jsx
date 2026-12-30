import { LEGAL_LABELS, legalPath, blogPath } from "./legalLinks.js";
import { settle } from "./bank.js";
import { RARITY } from "./players.js";
import { recordLegacy, legacyDiscountPct } from "./legacy.js";
import { Suspense, lazy, useCallback, useEffect, useRef, useState, useTransition } from "react";
import RouteLoader from "./components/RouteLoader.jsx";
import { sfx } from "./sfx.js";
import { EventBar, ActivityFeed, emitActivity } from "./components/Engage.jsx";
import { loadEvent, saveEvent, eventLive } from "./engage.js";
import { loadPlayers, cachedPlayers } from "./playerApiService.js";
import { PLAYER_SOURCE } from "./config.js";
import { motion, AnimatePresence } from "framer-motion";
import Background from "./components/Background.jsx";
import { useLang } from "./i18n.js";
import Header, { Disclaimer, NAV } from "./components/Header.jsx";
import MobileNav from "./components/MobileNav.jsx";
import Toast, { ToastBody } from "./components/Toast.jsx";
import { Button, Segmented } from "./ui/index.js";
import { page, t as tr, getPerfSetting, setPerfSetting, ease } from "./motion.js";
import StoreCarousel from "./components/StoreCarousel.jsx";
import MilestoneBar from "./components/MilestoneBar.jsx";
import { leftFor, recordBuy, lightningState, canPreview, PREVIEW_COOLDOWN } from "./store.js";
import PackCard from "./components/PackCard.jsx";
import CoinShop from "./components/CoinShop.jsx";
import CoinInfo from "./components/CoinInfo.jsx";
import { OrderModal } from "./components/Orders.jsx";
import RequestProgressView from "./components/RequestProgressView.jsx";
import { newOrderId, isDone, statusOf, STAGES, stageTime, GLOBAL_ORDERS_KEY, loadOrders, saveOrders, syncCreateOrder, syncResubmitOrder, pullMyOrders } from "./orders.js";
import { Faq } from "./components/Extras.jsx";
import SupportChat from "./components/SupportChat.jsx";
import PackOpening from "./opening/PackOpening.jsx";
import { openPack, sellValue, cardKey, setPool } from "./odds.js";
import OddsModal from "./components/OddsModal.jsx";
import TopUpModal from "./components/TopUpModal.jsx";
import { PACKS, START, fmt, MILESTONE_GOAL, packById } from "./data.js";
import { CoinIcon, PointsIcon } from "./components/Icons.jsx";
import { Trophy } from "./components/FootballArt.jsx";
import TurnoverRace from "./components/TurnoverRace.jsx";
// Code-split: these three screens (Arcade — which holds the Card Upgrader too — Squad
// Challenges and Draft) are heavy and often never opened in a visit, so they're fetched only
// once that tab is actually picked (see the <Suspense> wrappers below), not bundled into the
// initial load. The Admin panel is already its own separate build entry (admin.html), so it
// was never part of this bundle to begin with.
const ArcadeHub = lazy(() => import("./components/ArcadeHub.jsx"));
const SquadChallenges = lazy(() => import("./components/SquadChallenges.jsx"));
const DraftMode = lazy(() => import("./components/DraftMode.jsx"));
const GuidesCoaching = lazy(() => import("./components/GuidesCoaching.jsx"));
import PlayerPick from "./components/PlayerPick.jsx";
import CardDetails from "./components/CardDetails.jsx";
import WeeklyStars from "./components/WeeklyStars.jsx";
import { DRAFT_COST, REWARDS as DRAFT_REWARDS, ROUNDS } from "./draft.js";
import { challengeById, rewardCard } from "./sbc.js";
import AuthModal from "./components/AuthModal.jsx";
import GateModal from "./components/GateModal.jsx";
import ProfileWidget from "./components/ProfileWidget.jsx";
import ClubHub from "./components/ClubHub.jsx";
import CoinCenter from "./components/CoinCenter.jsx";
import { REF_PCT } from "./components/Loyalty.jsx";
import { hubOf, squadOf, squadOvr, addResult, arcadeResult, addSold, spendRecovery, recoveryLeft, placeInSbc, inSquad, sbcUids } from "./club.js";
import LinkAccounts from "./components/LinkAccounts.jsx";
import Modal from "./components/Modal.jsx";
import { useAuth, tierOf, WELCOME_BONUS, DAILY_BONUS, canClaimDaily, isAdmin, consumeEmailLink, pendingEmailLink, confirmEmailLink, currentUserId, pullWalletRemote, pushClubDataRemote, pullClubDataRemote } from "./auth.js";
import { createPortal } from "react-dom";
import { useLive, usePromo, findPromo, setAdminView } from "./live.js";
import * as bls from "./backendLedgerService.js";
import { track, ledger } from "./metrics.js";
import { marketPrice } from "./sbc.js";
import { Wrench, Flame, ShieldCheck, Gift, Zap, Loader2, Vault, Check, Crown } from "lucide-react";
import { seasonOf, seasonById, standings, CUP_PRIZES, registerActivityTurnover as addActivityRaw, xpOf, xpBy } from "./cup.js";
import { logUserAction, getUserLog } from "./activityLog.js";
import { logDraftRun } from "./draftHistory.js";
import { pullSubscription, subscribeDemo, claimDividend, markDividendClaimedLocal, getDrawState, spinVipWheel, checkVipPackAccess } from "./vip.js";
import { registerTurnover, claimRankRewards } from "./ranks.js";
import { settleLocalDemo as settleBracketLocalDemo } from "./bracket.js";
import BracketPredictions from "./components/BracketPredictions.jsx";
import SiteFaq from "./components/SiteFaq.jsx";
import { parsePath, buildPath, SEO_TABS } from "./seoRoutes.js";
import { getLang } from "./i18n.js";
import VipHub from "./components/VipHub.jsx";
import VipPromoFloatingCard from "./components/VipPromoFloatingCard.jsx";
import VipEdgeTab from "./components/VipEdgeTab.jsx";
import VipSavingsBanner from "./components/VipSavingsBanner.jsx";

// Legacy, pre-accounts-isolation shared key: every visitor's club/wallet state used to live in
// this one unscoped slot. Read only once, as a one-time seed for whichever scope (guest or a
// freshly-signed-in account) has no store of its own yet — see `loadScope`/`scopeKey` below.
const load = () => { try { return JSON.parse(localStorage.getItem("pp_store_v3")) || null; } catch { return null; } };
// Each account's club/cards/balance/progress is isolated under its own key, so switching
// accounts (or signing out to guest) in the same browser never shows another account's data.
// Orders are NOT part of this blob — they live in their own global key (src/orders.js) so the
// Admin panel always sees every order from every account regardless of who is currently signed
// in on this browser.
const scopeKey = uid => `pp_store_v3::${uid || "guest"}`;
const loadScope = uid => { try { return JSON.parse(localStorage.getItem(scopeKey(uid))) || null; } catch { return null; } };
const migrateShape = raw => {
  if (!raw) return null;
  const { orders: _drop, ...partial } = raw; // orders used to live inside this blob; now global-only
  const rest = { coins: START.coins, points: START.points, owned: [], players: [], ...partial }; // baseline fields every screen assumes exist
  if (rest.mainBalance === undefined) { const w = bls.migrateWallet(rest.coins ?? START.coins); return { ...rest, ...w, coins: w.mainBalance + w.bonusBalance }; }
  return rest;
};

const ARCADE_NAMES = { penalty: "Penalty Shootout", crossbar: "Crossbar Challenge", plinko: "Pitch Plinko", evolution: "Evolution Rush", upgrade: "Card Upgrader Lab" };

// ---- strict ledger / wallet-split wrappers (backendLedgerService.js) ----
// `coins` stays the single spendable total every other part of the app already reads
// (mainBalance + bonusBalance), kept in sync after each wallet op below, so nothing outside
// this file needs to know the wallet is split in two.
const toWallet = v => ({ mainBalance: v.mainBalance ?? v.coins ?? 0, bonusBalance: v.bonusBalance ?? 0, ledger: v.ledger || [], wager: v.wager || { target: 0, progress: 0 } });
const fromWallet = w => ({ mainBalance: w.mainBalance, bonusBalance: w.bonusBalance, ledger: w.ledger, wager: w.wager, coins: w.mainBalance + w.bonusBalance });

// Credits coins for a non-gameplay reason (Coin Shop orders, daily bonus, SBC/Challenge/Draft
// rewards, quick-sell proceeds, admin or support top-ups) straight into the withdrawable main
// balance.
const creditMain = (v, uid, amount, type) => amount > 0 ? { ...v, ...fromWallet(bls.deposit(toWallet(v), uid, amount, { type })) } : v;
// Credits coins into the locked bonus wallet with a fresh wager target: the registration welcome
// bonus and promo-code / Bonus Wheel coin prizes.
const creditBonus = (v, uid, amount, mult, type) => amount > 0 ? { ...v, ...fromWallet(bls.creditBonus(toWallet(v), uid, amount, mult, type)) } : v;
// Bonus-first stake for any on-site spend: packs, Arcade/Upgrader bets, SBC market buys, Draft
// entries, quick-sell recovery buybacks.
const debitPlay = (v, uid, amount) => { const w = bls.placeBet(toWallet(v), uid, amount); return { ...v, ...fromWallet(w), _betSplit: w.lastBetSplit }; };
// Wager-aware payout following a debitPlay — pass back the `_betSplit` that debitPlay returned
// for that same round so the payout is routed by what actually funded the stake.
const creditPlay = (v, uid, amount, betSplit) => amount > 0 ? { ...v, ...fromWallet(bls.settleWin(toWallet(v), uid, amount, betSplit)) } : v;
// An admin's manual +/- on one named wallet (Admin panel's per-account "+ Main" / "+ Bonus").
const adminAdjustWallet = (v, uid, amount, wallet) => amount ? { ...v, ...fromWallet(bls.adminAdjust(toWallet(v), uid, amount, wallet)) } : v;
// The only path allowed to spend mainBalance alone: a Coin Shop order paid "from site balance"
// (i.e. a withdrawal / transfer to the game account) — never draws on bonusBalance.
const withdrawMain = (v, uid, amount) => { const w = bls.withdrawMain(toWallet(v), uid, amount); return { ...v, ...fromWallet(w) }; };

export default function App() {
  const L = useLive();
  // Declared this early (not down with the rest of the accounts code) so that `s`'s own
  // initializer below can safely read `user` on the very first render — reading it before its
  // declaration would be a TDZ crash, not just a logic bug.
  const auth = useAuth(), user = auth.user;
  const { t, lang } = useLang(); const FL = LEGAL_LABELS[lang] || LEGAL_LABELS.en; // interface language; the whole site re-renders on change   // LiveOps config from the Admin panel; re-renders the site on every change
  const [scope, setScope] = useState(() => user?.id || "guest");
  // Captured once, synchronously, during the very first render — before any effect (including
  // the save effect just below) can write anything — so it truthfully answers "did this account
  // already have a store before this page load", independent of effect ordering.
  const freshAtEntry = useRef(!loadScope(scope));
  const [s, setS] = useState(() => migrateShape(loadScope(scope)) || migrateShape(load()) || { coins: START.coins, points: START.points, owned: [], players: [] });
  // Every open tab of the SAME account mirrors its saves live; switching accounts (or to/from
  // guest) swaps the whole state to that scope's own saved data (or a clean slate), so no
  // account's club/cards/balance ever leaks into another's view.
  // This used to call localStorage.setItem — serializing the whole account blob (every card,
  // the full order/activity history) — synchronously on every single state change, which adds
  // up fast across a tap-heavy session (packs, sells, arcade spins). Writes are now debounced
  // 400ms after the last change and coalesced into one; a pending write still flushes right away
  // if the tab is backgrounded, closed, or this effect unmounts, so nothing is ever lost.
  const savePendingRef = useRef(null), saveTimerRef = useRef(null);
  useEffect(() => {
    savePendingRef.current = { scope, s };
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const p = savePendingRef.current; savePendingRef.current = null;
      if (p) try { localStorage.setItem(scopeKey(p.scope), JSON.stringify(p.s)); } catch {}
    }, 400);
  }, [s, scope]);
  useEffect(() => {
    const flush = () => {
      if (!savePendingRef.current) return;
      clearTimeout(saveTimerRef.current);
      const p = savePendingRef.current; savePendingRef.current = null;
      try { localStorage.setItem(scopeKey(p.scope), JSON.stringify(p.s)); } catch {}
    };
    const onVis = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", flush);
    return () => { flush(); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("pagehide", flush); };
  }, []);
  useEffect(() => {
    const key = scopeKey(scope);
    const on = e => { if (e.key === key && e.newValue) { try { setS(JSON.parse(e.newValue)); } catch {} } };
    window.addEventListener("storage", on); return () => window.removeEventListener("storage", on);
  }, [scope]);
  // Credits the welcome bonus exactly once for a brand-new account's own, never-before-seen
  // scope — whether that account was already signed in when the page loaded (this effect, via
  // `freshAtEntry`) or signs in partway through the session (the scope-switch effect below).
  const grantWelcomeBonus = uid => {
    const wb = L.welcomeBonus || { amount: WELCOME_BONUS, wallet: "bonus" };
    setS(v => (wb.wallet === "main" ? creditMain(v, uid, wb.amount, "DEPOSIT") : creditBonus(v, uid, wb.amount, L.wagerMultiplier, "WELCOME_BONUS")));
    auth.update(cu => ({ ...cu, welcomeBonusClaimed: true }));
    setToast({ kind: "topup", currency: "coins", gain: wb.amount, label: `Welcome bonus credited to your ${wb.wallet === "main" ? "balance" : "bonus balance"} — good luck in packs and games!` });
  };
  // Pulls this account's wallet/club-data snapshots (supabase/wallet.sql, supabase/club_data.sql)
  // and adopts whichever is NEWER than the last one this browser already applied (tracked in
  // lastRemoteAtRef, reset whenever the signed-in account changes) — never just once at first
  // sign-in, since that would miss anything changed on another browser/device after this one
  // already had its own (even empty) local copy of this account. `isFreshScope` only controls the
  // welcome-bonus decision: grant it when there is truly no snapshot anywhere for a brand-new
  // local scope; an ordinary periodic poll (scope already established) never grants it.
  const lastRemoteAtRef = useRef(0);
  useEffect(() => { lastRemoteAtRef.current = 0; }, [user?.id]);
  const pullAndMergeRemote = (uid, isFreshScope) => {
    let cancelled = false;
    Promise.all([pullWalletRemote(), pullClubDataRemote()]).then(([wallet, club]) => {
      if (cancelled) return;
      const newest = Math.max(wallet?.updatedAt || 0, club?.updatedAt || 0);
      if (newest > lastRemoteAtRef.current) {
        lastRemoteAtRef.current = newest;
        setS(v => ({ ...v, ...(club ? club.data : {}), ...(wallet ? { mainBalance: wallet.data.mainBalance, bonusBalance: wallet.data.bonusBalance, ledger: wallet.data.ledger, wager: wallet.data.wager, coins: (wallet.data.mainBalance || 0) + (wallet.data.bonusBalance || 0) } : {}) }));
        if (isFreshScope) auth.update(cu => ({ ...cu, welcomeBonusClaimed: true }));
      } else if (isFreshScope && !wallet && !club) grantWelcomeBonus(uid);
    });
    return () => { cancelled = true; };
  };
  useEffect(() => {
    if (freshAtEntry.current && user && !user.welcomeBonusClaimed) return pullAndMergeRemote(user.id, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Ongoing poll (every 20s while signed in — was 5s; this is a cross-device safety net, not a
  // live feed, and the shorter interval was pure background Supabase load for every signed-in
  // visitor with nothing to show for it most of the time), so a change made on a DIFFERENT
  // browser/device under this same account is picked up here too, not just once at sign-in.
  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    const tick = () => { if (!cancelled) pullAndMergeRemote(user.id, false); };
    const t = setInterval(tick, 20000);
    return () => { cancelled = true; clearInterval(t); };
  }, [user?.id]);
  useEffect(() => {
    const next = user?.id || "guest";
    if (next === scope) return;
    const own = loadScope(next);
    setS(migrateShape(own) || { coins: START.coins, points: START.points, owned: [], players: [] });
    setScope(next);
    // A brand-new account's very first scope load on this browser: no later "isNew" signal is
    // trustworthy here (this effect, not the sign-in handler, is what actually owns the switch to
    // this scope), so the welcome bonus is credited right here, gated on the account's own claimed
    // flag — unless a remote snapshot shows this account already played on another browser/device.
    // Even when this browser already has its own (possibly stale) copy, still pull immediately
    // (isFreshScope=false) instead of waiting for the 5s poll, so signing in shows this account's
    // latest state right away.
    if (user) return pullAndMergeRemote(user.id, !own && !user.welcomeBonusClaimed);
  }, [user?.id]);
  // Orders are global (every account's, visible as such to the Admin panel), never part of the
  // per-account blob above, and never cleared by a sign-out/sign-in — see src/orders.js.
  const [allOrders, setAllOrders] = useState(() => {
    const g = loadOrders();
    if (g.length) return g;
    const legacy = load()?.orders || [];
    if (legacy.length) saveOrders(legacy);
    return legacy;
  });
  useEffect(() => { saveOrders(allOrders); }, [allOrders]);
  useEffect(() => {
    const on = e => { if (e.key === GLOBAL_ORDERS_KEY && e.newValue) { try { setAllOrders(JSON.parse(e.newValue)); } catch {} } };
    window.addEventListener("storage", on); return () => window.removeEventListener("storage", on);
  }, []);
  // Pulls this account's own orders from Supabase every 20s while signed in (was 5s — same
  // background-load reasoning as the wallet/club poll above), so an order placed on a different
  // browser/device under the same account shows up here too — falls back to a silent no-op (this
  // browser's own copy keeps showing) if unreachable or not yet migrated.
  useEffect(() => {
    if (!user) return undefined;
    let on = true;
    const tick = () => pullMyOrders().then(() => { if (on) setAllOrders(loadOrders()); });
    tick(); const t = setInterval(tick, 20000);
    return () => { on = false; clearInterval(t); };
  }, [user?.id]);
  // FC-ZONE VIP subscription status (src/vip.js): real, server-checked when Supabase is
  // reachable (pullSubscription calls get_my_subscription(), which independently re-checks
  // auth.uid()'s own subscriptions row — a browser can't fake "active" by editing local state),
  // local-only demo fallback otherwise. Re-pulled every 60s while signed in, same pattern as the
  // orders/wallet polls above, so a dividend/wheel cooldown clearing on another device shows up
  // here too.
  const [vipSub, setVipSub] = useState({ active: false });
  useEffect(() => {
    if (!user) { setVipSub({ active: false }); return undefined; }
    let on = true;
    const tick = () => pullSubscription().then(row => { if (on) setVipSub(row); });
    tick(); const t = setInterval(tick, 60000);
    return () => { on = false; clearInterval(t); };
  }, [user?.id]);
  // 2x Turnover Race multiplier for an active FC-ZONE VIP subscriber (spec section 8): every
  // call site that already registers turnover (shop/packs/draft/arcade) goes through this one
  // wrapper, so the multiplier is applied exactly once, everywhere, without touching each call
  // site individually. Dividends and the daily VIP draw's prize never call this at all (by
  // design — see claim_weekly_dividend/execute_daily_vip_draw in supabase/vip.sql), so neither
  // ever adds Race XP. Past turnover is never retroactively doubled: this only affects the
  // delta being registered right now, at the moment vipSub.active is (or isn't) true.
  // Also reports the REAL (non-doubled) amount to the rank ladder's server-side turnover counter
  // (supabase/ranks.sql's register_turnover) — the server re-derives the 2x VIP rate itself from
  // the caller's own subscription row, it never trusts this client's vipSub.active flag for that.
  const addActivity = (cup, amount, source) => { registerTurnover(source, amount); return addActivityRaw(cup, vipSub.active ? amount * 2 : amount, source); };
  // FC-ZONE VIP actions. Dividend/wheel payouts are always credited into the local wallet state
  // here (the site's one source of truth for what a player can spend — see backendLedgerService
  // comments elsewhere), whether or not Supabase also credited the account's shared wallet row;
  // the next periodic wallet push (see the syncWallet effect) reconciles the two, same "snapshot,
  // not authoritative ledger" model the wallet already documents everywhere else.
  const onSubscribeVip = months => subscribeDemo(months).then(row => { setVipSub(row); return row; });
  const [vipSheetSignal, setVipSheetSignal] = useState(0);
  const openVipPromo = () => { setView("vip"); if (user) setVipSheetSignal(Date.now()); };
  const onClaimVipDividend = () => claimDividend(s.mainBalance ?? s.coins ?? 0).then(({ payout }) => {
    setS(v => creditMain(v, user?.id || "guest", payout, "VIP_DIVIDEND"));
    markDividendClaimedLocal();
    pullSubscription().then(setVipSub);
    setToast({ kind: "topup", currency: "coins", gain: payout, label: "FC-ZONE VIP weekly dividend" });
  }).catch(e => setToast({ kind: "vipLocked", detail: e.message }));
  const onSpinVipWheel = () => spinVipWheel().then(({ reward }) => {
    if (reward.kind === "coins") {
      setS(v => creditMain(v, user?.id || "guest", reward.amount, "VIP_WHEEL_WIN"));
      setToast({ kind: "topup", currency: "coins", gain: reward.amount, label: "VIP Wheel" });
    } else if (reward.kind === "pack" && packById[reward.packId]) {
      const uid = Date.now() + Math.random();
      setS(v => ({ ...v, owned: [{ uid, id: reward.packId, currency: "reward" }, ...v.owned] }));
      setOpening({ uid, pack: packById[reward.packId], players: openPack(reward.packId) });
    } else if (reward.kind === "cardTier") {
      const players = openPack(`vip-wheel-${reward.tier}`);
      setS(v => recordLegacy({ ...v, players: [players[0], ...v.players] }, players));
      emitActivity({ kind: "pack", text: `VIP Wheel: ${players[0].first ? players[0].first + " " : ""}${players[0].name} (${players[0].rating} ${players[0].pos}) joined your club.` });
      setToast({ kind: "info", label: `VIP Wheel: ${players[0].name} joined your club` });
    }
    pullSubscription().then(setVipSub);
  }).catch(e => setToast({ kind: "vipLocked", detail: e.message }));
  // Local-only demo settlement (no live backend reachable): bracket.js's settleLocalDemo() only
  // computes the mistake count/reward, same split as every other VIP local fallback above — the
  // actual wallet credit happens here, via the same creditMain() path, and is explicitly NOT
  // routed through addActivity/cup (a bracket payout must never add to the Turnover Race).
  const onSettleBracketDemo = () => {
    const r = settleBracketLocalDemo();
    if (r.rewardAmount > 0) {
      setS(v => creditMain(v, user?.id || "guest", r.rewardAmount, "BRACKET_PREDICTION_WIN"));
      setToast({ kind: "topup", currency: "coins", gain: r.rewardAmount, label: `Bracket Predictions · ${r.mistakesCount} mistake(s)` });
    } else {
      setToast({ kind: "info", label: `Bracket Predictions settled: ${r.mistakesCount} mistake(s), no reward this time` });
    }
    return r;
  };
  // Rank ladder (Bronze..Diamond): pays every reached-but-unclaimed tier at once. The server
  // (supabase/ranks.sql's claim_rank_rewards) is the one source of truth for which tiers are
  // reached and their reward amount — this just credits whatever it already decided, same
  // remote/local-fallback split as every VIP payout above.
  const onClaimRankRewards = () => claimRankRewards().then(r => {
    if (r.totalPaid > 0) {
      setS(v => creditMain(v, user?.id || "guest", r.totalPaid, "RANK_REWARD"));
      setToast({ kind: "topup", currency: "coins", gain: r.totalPaid, label: `Rank reward${r.claimed.length > 1 ? "s" : ""}: ${r.claimed.map(c => c.label).join(", ")}` });
    }
    return r;
  });
  // tab switches run as transitions: the old screen stays interactive and, if the new one takes
  // a moment to render, the Z1 loader shows (see RouteLoader)
  // player data: cached real players right away, then a background fetch; local DB on any failure
  const [playerSource, setPlayerSource] = useState(() => { const c = cachedPlayers(); if (c) setPool(c.players); return c?.source || "local"; });
  // Player data (live or offline, always real) must actually be in before anyone can pull from
  // a pack. True as soon as loadPlayers has settled once, by whatever source it resolved to.
  const [playersReady, setPlayersReady] = useState(() => !!cachedPlayers() || PLAYER_SOURCE === "local");
  useEffect(() => { let on = true; loadPlayers(part => { if (on && part.length) { setPool(part); setPlayerSource("thesportsdb"); setPlayersReady(true); } }).then(r => { if (!on) return; setPool(r.players); setPlayerSource(r.source); setPlayersReady(true); }); return () => { on = false; }; }, []);
  const [switching, startSwitch] = useTransition();
  // 2026-12-10: Coin Shop is the landing tab now (user's explicit request, overriding the
  // 2026-12-09 "Guides is the landing tab" choice made for Paddle review purposes — flagged
  // to the user). First thing shown on arrival; the initial tab can also be set via ?tab=,
  // and an empty or unknown value (including no param at all) falls back to "coins" too.
  const NAV_IDS = NAV.filter(n => !n.disabled).map(n => n.id);
  const demoEconomyActive = NAV.some(n => !n.disabled && n.id !== "guides");
  const initialTab = () => {
    if (typeof window === "undefined") return "coins";
    const pt = parsePath(window.location.pathname)?.tab;
    if (pt && NAV_IDS.includes(pt)) return pt;
    const q = new URLSearchParams(window.location.search).get("tab");
    return q && NAV_IDS.includes(q) ? q : "coins";
  };
  const [view, setViewNow] = useState(initialTab), [tab, setTabNow] = useState("promo");
  const [flash, setFlash] = useState(0);
  const viewRef = useRef(initialTab());
  useEffect(() => { document.documentElement.dataset.tab = view; }, [view]);
  const setView = useCallback(v => {
    if (v !== viewRef.current) { setFlash(f => f + 1); sfx.tap(); logUserAction(currentUserId(), "nav", `${viewRef.current} → ${v}`, { from: viewRef.current, to: v }); }   // brand flash + tick on every section switch
    viewRef.current = v;
    window.scrollTo({ top: 0, behavior: "instant" });
    // Best-effort only: a sandboxed embed (e.g. the Claude artifact's iframe) can refuse
    // history.replaceState with a SecurityError — that must never block the actual tab
    // switch below, so it's isolated in its own try/catch.
    try {
      const url = new URL(window.location.href);
      if (parsePath(url.pathname)) {
        // Landing-style address: keep it on the crawlable per-tab URL (/draft/, /ru/draft/ ...);
        // the landing tab is the language home, other tabs keep the ?tab= form.
        const seo = SEO_TABS.includes(v), home = v === "coins";
        url.searchParams.delete("tab");
        if (!seo && !home) url.searchParams.set("tab", v);
        const qs = url.searchParams.toString();
        window.history.replaceState(null, "", `${buildPath(getLang(), seo ? v : null)}${qs ? "?" + qs : ""}${url.hash}`);
      } else {
        url.searchParams.set("tab", v);
        window.history.replaceState(null, "", `${url.pathname}?${url.searchParams.toString()}${url.hash}`);
      }
    } catch { /* URL didn't update; the tab still switches */ }
    startSwitch(() => setViewNow(v));
  }, []);
  const setTab = useCallback(v => { window.scrollTo({ top: 0, behavior: "instant" }); startSwitch(() => setTabNow(v)); }, []);
  const [toast, setToast] = useState(null), [opening, setOpening] = useState(null);
  const [pick, setPick] = useState(null), [inspect, setInspect] = useState(null);
  const [oddsPack, setOddsPack] = useState(null), [topUp, setTopUp] = useState(false);
  const [perf, setPerf] = useState(getPerfSetting);
  const [orderDraft, setOrderDraft] = useState(null), [viewOrder, setViewOrder] = useState(null);
  // The request a visitor just created, shown once via RequestProgressView (visual-only demo
  // status screen — never the real Tracker). Opening an OLDER order from history still goes
  // through viewOrder/OrderModal's own real stage-based tracking, untouched by this.
  const [justCreated, setJustCreated] = useState(null);
  // This account's own orders only — never another account's, even though all_orders_db holds
  // everyone's (the Admin panel reads that full list directly; see src/admin/main.jsx).
  const orders = user ? allOrders.filter(o => o.userId === user.id) : [];
  const [event, setEvent] = useState(() => loadEvent());
  // eventOn used to tick every second via useClock (re-rendering the whole App 60x/min for a
  // value only two places actually read). It only ever needs to change once — the instant the
  // event's own timer expires — so a single scheduled timeout replaces the per-second ticking;
  // EventBar below owns its own 1Hz countdown display internally instead.
  const [eventOn, setEventOn] = useState(() => (event.activated && eventLive(event, Date.now())) || L.happyHour);
  useEffect(() => {
    if (L.happyHour) { setEventOn(true); return; }
    if (!event.activated) { setEventOn(false); return; }
    const live = eventLive(event, Date.now());
    setEventOn(live);
    if (!live) return;
    const t = setTimeout(() => setEventOn(eventLive(event, Date.now())), Math.max(0, event.endsAt - Date.now()) + 50);
    return () => clearTimeout(t);
  }, [event.activated, event.endsAt, event.used, L.happyHour]);
  const activateEvent = () => { setEvent(saveEvent({ ...event, activated: true })); setView("coins"); };
  // credit coins once an order reaches "Completed". Used to poll via useNow(...,250) — ticking
  // the whole App 4x/sec while any order was in flight, purely to recheck isDone(). Order
  // completion times are deterministic (stageTime), so a single scheduled timeout for the
  // soonest pending one replaces that interval/ticking state — this effect now only re-runs
  // exactly when a result could actually be due, never on an idle clock.
  const [dueCheck, setDueCheck] = useState(0);
  useEffect(() => {
    const pending = orders.filter(o => !o.credited);
    if (!pending.length) return undefined;
    const soonest = Math.min(...pending.map(o => stageTime(o, STAGES.length - 1)));
    const t = setTimeout(() => setDueCheck(n => n + 1), Math.max(50, soonest - Date.now() + 20));
    return () => clearTimeout(t);
  }, [orders]);
  useEffect(() => {
    const due = orders.filter(o => !o.credited && isDone(o));
    if (!due.length) return;
    const ids = new Set(due.map(o => o.id)), bought = due.filter(o => !o.fromBalance);
    const gain = bought.filter(o => o.dest !== "game" && o.dest !== "vault").reduce((a, o) => a + o.total, 0), all = bought.reduce((a, o) => a + o.total, 0);
    const toGame = due.filter(o => o.dest === "game").reduce((a, o) => a + o.total, 0);
    const toVaultOrders = due.filter(o => o.dest === "vault");
    const vaultBonusPct = L.seasonCarryover?.vaultBonus ?? 25;
    const toVault = toVaultOrders.reduce((a, o) => a + o.total + Math.round(o.total * vaultBonusPct / 100), 0);
    // cashback of the rank the order was placed with, into the bonus wallet (purchased orders only — a balance withdrawal isn't a new purchase)
    const cb = bought.map(o => ({ o, n: Math.round((o.coins || 0) * (o.cashbackPct || 0) / 100) })).filter(x => x.n > 0);
    const cbSum = cb.reduce((a, x) => a + x.n, 0);
    // referral: the inviter earns 10% of this friend's order coins (paid at their next sign-in here)
    if (user?.referredBy) bought.forEach(o => auth.referralReward(user.referredBy, Math.round((o.coins || 0) * REF_PCT / 100)));
    setS(v => ({ ...(gain > 0 ? creditMain(v, user?.id || "guest", gain, "DEPOSIT") : v), bonus: (v.bonus || 0) + cbSum, vault: (v.vault || 0) + toVault,
      bonusLog: [...cb.map(x => ({ id: x.o.id + "c", t: Date.now(), kind: "cashback", amount: x.n, ref: x.o.id })), ...(v.bonusLog || [])].slice(0, 40),
      cup: addActivity(v.cup, all, "shop"),
      history: [...due.map(o => ({ id: o.id + "h", t: Date.now(), type: "exchange", coins: o.total, price: o.price, platform: o.platform, mode: o.modeLabel })), ...(v.history || [])].slice(0, 50) }));
    setAllOrders(v => v.map(o => (ids.has(o.id) ? { ...o, credited: true } : o)));
    if (gain) setToast({ kind: "exchange", currency: "coins", gain });
    else if (toVault) setToast({ kind: "topup", currency: "coins", gain: toVault, label: "Added to your Season Vault" });
    else if (toGame) setToast({ kind: "topup", currency: "coins", gain: toGame, plain: true, label: "Order recorded for the game account" });
    if (cbSum) setTimeout(() => setToast({ kind: "topup", currency: "coins", gain: cbSum, label: "Cashback to your bonus balance" }), 2600);
    track("credit", { turnover: all });
    due.forEach(o => emitActivity({ kind: "order", text: o.dest === "game" ? `Your order of ${fmt(o.total)} coins is recorded for game account ${o.gameId}.` : o.dest === "vault" ? `Your order of ${fmt(o.total)} coins went to the Season Vault.` : `Your order of ${fmt(o.total)} coins was credited (${o.eta}).` }));
  }, [orders, dueCheck]);
  const confirmOrder = (note, opt = {}) => {
    const d = orderDraft; if (!d) return;
    const fromBalance = d.paySource === "balance";
    // A "pay from site balance" order is a withdrawal to the game account: it may only ever
    // draw on mainBalance (never bonusBalance), whatever the combined `coins` total shows.
    if (fromBalance ? (s.mainBalance ?? s.coins) < d.coins : s.points < d.price) return;
    const used = Math.min(d.bonusUsed || 0, s.bonus || 0);
    setS(v => ({ ...(fromBalance ? withdrawMain(v, user?.id || "guest", d.coins) : v), ...(fromBalance ? {} : { points: v.points - d.price }), bonus: Math.max(0, (v.bonus || 0) - used),
      bonusLog: used ? [{ id: d.id + "s", t: Date.now(), kind: "spent", amount: used, ref: d.id }, ...(v.bonusLog || [])].slice(0, 40) : v.bonusLog }));
    const newOrder = { ...d, ...(note ? { note } : {}), dest: fromBalance ? "game" : (opt.dest === "game" ? "game" : d.toVault ? "vault" : "balance"), fromBalance, ...((fromBalance || opt.dest === "game") ? { gameId: opt.gameId, gameEmail: opt.gameEmail } : {}), user: user?.nickname || null, userId: user?.id || null, rank: tier.name, cashbackPct: user ? tier.cashback || 0 : 0, ...((tier.priority || vipSub.active) && user ? { priority: true } : {}), ...(L.autoOrders ? {} : { status: "pending" }), created: Date.now(), credited: false };
    setAllOrders(v => [newOrder, ...v].slice(0, 300));
    if (user) syncCreateOrder(newOrder);
    if (d.eventBonus && !L.happyHour) setEvent(e => saveEvent({ ...e, used: true }));
    if (d.promo && findPromo(d.promo)) usePromo(d.promo);
    track("order", { coins: d.total });
    logUserAction(user?.id, "orders", `Created an order: ${fmt(d.total)} coins`, { platform: d.platform, dest: fromBalance ? "game" : (opt.dest === "game" ? "game" : "balance") });
    setOrderDraft(null); setJustCreated(newOrder);
  };
  // Sounds: a pack starts opening.
  useEffect(() => { if (opening) sfx.packOpen(); }, [opening?.uid]);
  const closeToast = useCallback(() => setToast(null), []);
  // New screen starts at the top (instant, the crossfade hides the jump).
  useEffect(() => { if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" }); }, [view]);

  // ---- store ----
  // Store clock: limits, lightning stock and previews are recomputed from it every 5 s.
  const [storeNow, setStoreNow] = useState(Date.now());
  useEffect(() => { if (view !== "store") return undefined; const i = setInterval(() => setStoreNow(Date.now()), 5000); return () => clearInterval(i); }, [view]);
  const buys = s.buys || {}, previews = s.previews || {};

  // Buying opens the pack straight away. It is also stored as owned until the opening
  // finishes, so a reload in the middle of the walkout keeps the pack in the club.
  // A pack bought right after its preview delivers exactly the previewed players.
  const buy = (pack, currency, fromPreviewScreen = false) => {
    if (!user) { requireAccount(() => buy(pack, currency, fromPreviewScreen)); return; }
    const t = Date.now();
    const price = currency === "free" ? 0 : currency === "coins" ? pack.coins : pack.points;
    if ((opening && !fromPreviewScreen) || (currency !== "free" && s[currency] < price)) return;
    if (leftFor(pack, buys, t) <= 0 || lightningState(pack, buys, t)?.soldOut) return;
    if (!playersReady) { setToast({ kind: "loading" }); return; }
    // VIP-only / early-access gate (FC-ZONE VIP spec section 7): server-checked when reachable
    // (see src/vip.js's checkVipPackAccess), local fallback otherwise — most packs have neither
    // flag set and this resolves instantly with no visible delay.
    checkVipPackAccess(pack.id).then(() => {
      const pv = previews[pack.id], fromPreview = pv && !pv.bought && t - pv.at < PREVIEW_COOLDOWN;
      const uid = t + Math.random();
      setS(v => ({
        ...v,
        ...(currency === "coins" ? debitPlay(v, user?.id || "guest", price) : currency === "points" ? { points: v.points - price } : {}),
        ...(currency === "coins" ? { cup: addActivity(v.cup, price, "packs") } : {}),
        buys: recordBuy(pack, v.buys || {}, t),
        previews: fromPreview ? { ...(v.previews || {}), [pack.id]: { ...pv, bought: true } } : v.previews,
        owned: [{ uid, id: pack.id, currency: currency === "free" ? "free" : currency }, ...v.owned],
      }));
      setToast(null);
      track("pack", currency === "coins" ? { turnover: price, margin: price } : {});
      if (currency === "coins") ledger("pack.sales", price);
      if (pack.pick) { sfx.packOpen(); setPick({ uid, pack, cards: openPack(pack.id) }); return; }
      setOpening({ uid, pack, players: fromPreview ? pv.players : openPack(pack.id), replay: fromPreview });
    }).catch(e => setToast({ kind: "vipLocked", detail: e.message }));
  };
  // Player Pick: the kept card joins the club, the pack leaves the owned list.
  const keepPick = c => {
    const { uid, pack } = pick;
    setS(v => recordLegacy({ ...v, owned: v.owned.filter(o => o.uid !== uid), players: [c, ...v.players], opened: (v.opened || 0) + 1,
      history: [{ id: Date.now() + Math.random(), t: Date.now(), type: "pack", pack: pack.name, best: `${c.rating} ${c.pos} ${c.name}` }, ...(v.history || [])].slice(0, 50) }, [c]));
    setPick(null);
    emitActivity({ kind: "pack", text: `You picked ${c.rating} ${c.pos} ${c.name} from ${pack.name}.` });
  };
  // Free preview: the full opening, then the choice to buy exactly these players.
  const previewPack = pack => {
    if (opening || !canPreview(pack, previews, Date.now())) return;
    if (!playersReady) { setToast({ kind: "loading" }); return; }
    const players = openPack(pack.id);
    setS(v => ({ ...v, previews: { ...(v.previews || {}), [pack.id]: { at: Date.now(), players, bought: false } } }));
    setOpening({ uid: `pv-${Date.now()}`, pack, players, preview: true });
  };
  const byId = Object.fromEntries(PACKS.map(p => [p.id, p]));
  const open = uid => {
    const o = s.owned.find(x => x.uid === uid); if (!o) return;
    if (!playersReady) { setToast({ kind: "loading" }); return; }
    if (byId[o.id].pick) setPick({ uid, pack: byId[o.id], cards: openPack(o.id) });
    else setOpening({ uid, pack: byId[o.id], players: openPack(o.id) });
  };
  // Summary decisions: keep in club, move to duplicate storage, quick sell. Every opened
  // pack except the milestone reward moves the milestone counter.
  const finish = ({ keep, storage, sell: sold }) => {
    const pack = opening.pack, all = [...keep, ...storage, ...sold], top = all.sort((a, b) => b.rating - a.rating)[0];
    const tag = p => ({ ...p, got: p.got || Date.now(), from: p.from || pack.name, ...(pack.clubOnly ? { clubOnly: true } : {}) });
    const gain = sold.reduce((a, p) => a + sellValue(p), 0); ledger("pack.quicksell", gain);
    const counts = !pack.hidden;
    const before = s.opened || 0, after = before + (counts ? 1 : 0);
    const earned = Math.floor(after / MILESTONE_GOAL) - Math.floor(before / MILESTONE_GOAL);
    setS(v => recordLegacy({
      ...(gain > 0 ? creditMain(v, user?.id || "guest", gain, "DEPOSIT") : v),
      opened: (v.opened || 0) + (counts ? 1 : 0),
      owned: [...Array.from({ length: earned }, (_, k) => ({ uid: Date.now() + k + Math.random(), id: "milestone", currency: "reward" })), ...v.owned.filter(x => x.uid !== opening.uid)],
      // SBC storage holds 50 cards; what doesn't fit goes to the club.
      players: [...keep.map(tag), ...storage.slice(Math.max(0, 50 - (v.storage || []).length)).map(tag), ...v.players],
      storage: [...storage.slice(0, Math.max(0, 50 - (v.storage || []).length)).map(tag), ...(v.storage || [])],
      history: [{ id: Date.now() + Math.random(), t: Date.now(), type: "pack", pack: pack.name, best: top ? `${top.rating} ${top.pos} ${top.name}` : "" }, ...(v.history || [])].slice(0, 50),
    }, all));
    setOpening(null);
    logUserAction(user?.id, "pack", `Opened ${pack.name}`, { best: top ? `${top.rating} ${top.pos} ${top.name}` : null, kept: keep.length, stored: storage.length, sold: sold.length });
    if (top && top.rating >= 83) emitActivity({ kind: "pack", text: `You pulled ${top.rating} ${top.pos} ${top.name} from ${pack.name}.` });
    if (earned) setToast({ kind: "milestone" });
    else if (gain) setToast({ kind: "sell", n: sold.length, gain });
    // stay where the pack was opened (store tab or club); cards are already in the club
  };
  const previewBuy = currency => {
    const pack = opening.pack;
    // Called from the preview summary: the current opening is replaced by the bought one.
    buy(pack, currency, true);
  };
  const sell = uids => {
    const set = new Set(uids), sold = s.players.filter(p => set.has(p.uid)), ids = new Set(sold.map(p => p.uid)), gain = sold.reduce((a, p) => a + sellValue(p), 0); ledger("pack.quicksell", gain);
    setS(v => ({ ...(gain > 0 ? creditMain(v, user?.id || "guest", gain, "DEPOSIT") : v), players: v.players.filter(p => !ids.has(p.uid)), recovery: addSold(v, sold) }));
    setToast({ kind: "sell", n: sold.length, gain });
    logUserAction(user?.id, "club", `Quick sold ${sold.length} card(s)`, { gain });
  };
  // Duplicate storage: move back to the club, or quick sell everything sellable.
  const storageToClub = () => setS(v => ({ ...v, players: [...(v.storage || []), ...v.players], storage: [] }));
  const sellStorage = () => {
    const st = s.storage || [], sold = st, gain = sold.reduce((a, p) => a + sellValue(p), 0); ledger("pack.quicksell", gain);
    setS(v => ({ ...(gain > 0 ? creditMain(v, user?.id || "guest", gain, "DEPOSIT") : v), storage: [], recovery: addSold(v, sold) }));
    if (sold.length) setToast({ kind: "sell", n: sold.length, gain });
  };
  const openReward = () => { const o = s.owned.find(x => x.id === "milestone"); if (o) open(o.uid); };
  // Season Vault: moves demo coins out of the spendable balance and into a separate pot that
  // carries over when the next in-site season starts, with an early-reservation bonus.
  // FC-ZONE VIP "uncrashable coins" (spec section 1): the Vault itself has always just been a
  // coin amount, never a slot count (see src/club.js — there's no card-slot concept on it at
  // all), so "11 slots instead of 3" is implemented as a much higher deposit cap for an active
  // subscriber instead of inventing slots that don't exist anywhere else in this data model.
  // Full protection from the season reset (the OTHER half of "uncrashable") is in
  // process_season_rollover (supabase/vip.sql): a subscriber's vault AND main balance both carry
  // over in full; everyone else's vault carries over at the admin's configured rate and their
  // unprotected main balance resets. See this file's reply to the user for this adaptation.
  const vaultCap = vipSub.active ? (L.vip?.vault_cap_vip ?? 20000000) : (L.vip?.vault_cap_base ?? 2000000);
  const depositToVault = amount => {
    if (!(amount > 0) || s.coins < amount) return;
    const room = Math.max(0, vaultCap - (s.vault || 0));
    const n = Math.min(amount, room);
    if (n <= 0) { setToast({ kind: "vipLocked", detail: `Season Vault is at its ${fmt(vaultCap)}-coin cap for your account. Subscribe to FC-ZONE VIP for a much higher cap.` }); return; }
    const bonus = Math.round(n * ((L.seasonCarryover?.vaultBonus ?? 25) / 100));
    setS(v => ({ ...withdrawMain(v, user?.id || "guest", n), vault: (v.vault || 0) + n + bonus }));
    setToast({ kind: "topup", currency: "coins", gain: bonus, label: "Added to Season Vault" });
  };
  // Squad Challenges: drafts per challenge, demo market buys, submit → reward walkout.
  const sbcDraft = (id, d) => setS(v => ({ ...v, sbcDraft: { ...(v.sbcDraft || {}), [id]: d } }));
  const sbcBuy = cards => {
    const cost = cards.reduce((a, c) => a + c.price, 0);
    if (!user) { requireAccount(() => {}); return false; }
    if (s.coins < cost) { setTopUp(true); return false; }
    const fresh = cards.map(({ price, ...p }) => p);
    setS(v => ({ ...debitPlay(v, user?.id || "guest", cost), cup: addActivity(v.cup, cost, "packs"), players: [...fresh, ...v.players] }));
    return true;
  };
  const toggleProtect = uid => setS(v => { const set = new Set(v.protected || []); set.has(uid) ? set.delete(uid) : set.add(uid); return { ...v, protected: [...set] }; });
  const sbcSubmit = (id, uids) => {
    if (!playersReady) { setToast({ kind: "loading" }); return; }
    const ch = challengeById[id], t = Date.now(), gone = new Set(uids);
    ledger("sbc.burned", [...s.players, ...(s.storage || [])].filter(p => gone.has(p.uid)).reduce((a, p) => a + marketPrice(p), 0));
    ledger("sbc.reward", ch.reward.coins || 0);
    setS(v => ({
      ...(ch.reward.coins > 0 && ch.reward.kind !== "coins" ? creditMain(v, user?.id || "guest", ch.reward.coins, "DEPOSIT") : v),
      players: v.players.filter(p => !gone.has(p.uid)),
      storage: (v.storage || []).filter(p => !gone.has(p.uid)),
      sbcDone: recordBuy(ch, v.sbcDone || {}, t),
      sbcDraft: { ...(v.sbcDraft || {}), [id]: {} },
      badges: ch.reward.vipBadge ? [...new Set([...(v.badges || []), id])] : v.badges,
    }));
    if (ch.reward.kind === "coins") { setS(v => creditMain(v, user?.id || "guest", ch.reward.coins, "DEPOSIT")); setToast({ kind: "topup", currency: "coins", gain: ch.reward.coins, label: `${ch.name} completed` }); return; }
    const pack = packById[ch.reward.kind === "pack" ? ch.reward.pack : "sbc-reward"];
    setOpening({ uid: `sbc-${t}`, pack, players: ch.reward.kind === "pack" ? openPack(pack.id) : [rewardCard(ch.reward.card)] });
    logUserAction(user?.id, "club", `Submitted SBC: ${ch.name}`, { cards: uids.length });
  };
  // Weekly Turnover Race: demo coin turnover, prizes when a season ends (or on the demo "end now" button)
  const cup = s.cup && s.cup.season === seasonOf().id ? s.cup : { season: seasonOf().id, turnover: 0, rounds: 0 };
  // "+N XP to the weekly Race!" whenever the visitor's Race XP grows (any section)
  const raceXp = xpOf(cup), lastXp = useRef(null), [xpPing, setXpPing] = useState(null);
  useEffect(() => {
    const prev = lastXp.current; lastXp.current = { season: cup.season, xp: raceXp };
    if (prev && prev.season === cup.season && raceXp > prev.xp) setXpPing({ n: raceXp - prev.xp, k: Date.now() });
  }, [raceXp, cup.season]);
  useEffect(() => { if (!xpPing) return undefined; const t = setTimeout(() => setXpPing(null), 2600); return () => clearTimeout(t); }, [xpPing?.k]);
  const finishSeason = (c, t) => {
    const xp = xpOf(c), me = standings(seasonById(c.season), xp, t).find(p => p.you), prize = xp ? CUP_PRIZES[me.rank - 1] : null;
    setS(v => ({ ...(prize?.coins > 0 ? creditMain(v, user?.id || "guest", prize.coins, "DEPOSIT") : v), vip: v.vip || !!prize?.vip, codes: prize?.code ? [...new Set([...(v.codes || []), prize.code])] : v.codes,
      freeSpins: (v.freeSpins || 0) + (prize?.spins || 0), raceWins: (v.raceWins || 0) + (xp && me.rank === 1 ? 1 : 0), cup: { season: seasonOf().id, turnover: 0, rounds: 0 } }));
    setToast({ kind: "cup", rank: me.rank, prize });
  };
  useEffect(() => {
    const check = () => { if (s.cup && s.cup.season !== seasonOf().id) finishSeason(s.cup, seasonById(s.cup.season).end); };
    check(); const i = setInterval(check, 60000); return () => clearInterval(i);
  }, [s.cup?.season]);
  // ---- accounts ----
  // Orders this account owns with an operator message the player hasn't opened yet (header bell).
  const myIssues = user ? orders.filter(o => o.userId === user.id && o.issue && !o.issue.seen) : [];
  const ackIssues = () => { if (!myIssues.length) return; setAllOrders(v => v.map(o => (o.issue && !o.issue.seen && o.userId === user.id ? { ...o, issue: { ...o.issue, seen: true } } : o))); };
  // Player fixes/resends a flagged order: it goes back to the New queue as a fresh pending order.
  // Only the order's own site fields (platform, credit destination, note) change here — the
  // balance it reserved at checkout was already spent then and is never touched again.
  const resubmitOrder = (id, fields = {}) => {
    setAllOrders(v => v.map(o => (o.id === id ? { ...o, ...fields, status: "pending", issue: { ...o.issue, resolved: true, fixedAt: Date.now() }, _syncedAt: Date.now() } : o)));
    syncResubmitOrder(id, fields);
    setToast({ kind: "topup", currency: "coins", gain: 0, label: "Order resent — the Z1 team will take another look" });
    logUserAction(user?.id, "orders", `Resent order after a fix: ${id}`, {});
  };
  // Guests see a zero balance everywhere it's merely displayed (the wallet itself still lives in
  // this browser's storage, unchanged, so signing back into the same account restores it).
  const viewCoins = user ? s.coins : 0, viewPoints = user ? s.points : 0;
  // Push this browser's own wallet numbers to the portal account record, so the Admin panel has
  // something to show for this account — a "last synced" snapshot, since this demo has no real
  // server-side wallet to read live.
  useEffect(() => {
    if (!user) return;
    auth.syncWallet(user.id, { mainBalance: s.mainBalance ?? s.coins ?? 0, bonusBalance: s.bonusBalance || 0, ledgerTail: (s.ledger || []).slice(0, 30), vault: s.vault || 0,
      wallet: { mainBalance: s.mainBalance ?? s.coins ?? 0, bonusBalance: s.bonusBalance || 0, ledger: s.ledger || [], wager: s.wager || { target: 0, progress: 0 } } });
  }, [user?.id, s.mainBalance, s.bonusBalance, s.ledger, s.vault]);
  // Pushes everything else in `s` (owned cards, SBC storage/progress, squad, history, …) to
  // Supabase too — see supabase/club_data.sql — debounced by 1.5s so a burst of quick changes (a
  // pack opening's reveal sequence, SBC auto-fill) sends one request instead of dozens.
  useEffect(() => {
    if (!user) return;
    const { mainBalance, bonusBalance, ledger, wager, coins, ...club } = s;
    const t = setTimeout(() => pushClubDataRemote(club), 1500);
    return () => clearTimeout(t);
  }, [user?.id, s]);
  // Same "last synced" pattern for the Turnover Race (Admin's prize tab) and this account's
  // activity log tail (Admin's per-user Activity Log) — see auth.js's syncRace/syncActivity.
  useEffect(() => {
    if (!user || !s.cup) return;
    auth.syncRace(user.id, { seasonId: s.cup.season, xp: xpOf(s.cup), by: xpBy(s.cup) });
  }, [user?.id, s.cup]);
  useEffect(() => {
    if (!user) return;
    auth.syncActivity(user.id, getUserLog(user.id));
    const id = setInterval(() => auth.syncActivity(user.id, getUserLog(user.id)), 15000);
    return () => clearInterval(id);
  }, [user?.id]);
  const afterOnboard = useRef(null);
  const [authAsk, setAuthAsk] = useState(null), [onboard, setOnboard] = useState(false), [dashTab, setDashTabNow] = useState("squad");
  const setDashTab = useCallback(v => { window.scrollTo({ top: 0, behavior: "instant" }); setDashTabNow(v); }, []);
  const volume = orders.filter(o => o.credited).reduce((a, o) => a + o.total, 0);
  const tier = tierOf(volume, user?.vipTier);
  const legacyPct = legacyDiscountPct(s.legacyHall, L.seasonCarryover?.legendDiscountStep ?? 1, L.seasonCarryover?.legendDiscountMax ?? 15);
  // FC-ZONE VIP's "supplier price" (spec section 3): folded into the same discount number the
  // Coin Shop already computes from (tier/legacy/old Turnover-Race "Cup VIP") — create_order's
  // RPC independently re-derives and clamps this down server-side from the real subscription
  // row, so a client can never grant itself this % by editing local state (see supabase/vip.sql).
  const vipSubPct = vipSub.active ? (L.vip?.supplier_discount_pct ?? 0) : 0;
  const personalPct = Math.max(user ? tier.discount : 0, s.vip ? 15 : 0) + legacyPct + vipSubPct;
  const personalLabel = (s.vip && 15 >= tier.discount ? "Cup VIP" : tier.name) + (legacyPct ? ` + Legacy ${legacyPct}%` : "") + (vipSubPct ? ` + FC-ZONE VIP ${vipSubPct}%` : "");
  const needAuth = (reason, then) => { if (user) return then(); setAuthAsk({ reason, then }); };
  // Paid actions (pack opens, Arcade/Upgrader stakes, Draft entry, Coin Shop top-up/exchange)
  // are gated on having an account at all, not on reason text — a guest's wallet is always
  // empty, so the only path forward is the gate modal's "create an account" CTA.
  const [gateAsk, setGateAsk] = useState(null);
  const requireAccount = then => { if (user) return then(); setGateAsk({ then }); };
  const onAuthed = ({ isNew, user: u }, skipOnboard) => {
    // The welcome bonus itself is credited by the scope-switch effect above (it owns moving `s`
    // to this account's own store in the first place, which must happen before any credit lands
    // on it) — this only drives the onboarding modal once sign-in is confirmed.
    if (isNew && !u.welcomeBonusClaimed && !skipOnboard) setOnboard(true);
    const then = authAsk?.then || gateAsk?.then; setAuthAsk(null); setGateAsk(null);
    if (then) { if (isNew) afterOnboard.current = then; else setTimeout(then, 50); }
  };
  const [pendingConfirm, setPendingConfirm] = useState(() => pendingEmailLink());
  const applyEmailLinkResult = r => {
    if (!r) return;
    if (r.kind === "signedin") onAuthed({ isNew: r.isNew, user: r.user }, true);
    else if (r.kind === "reset") setAuthAsk({ reason: "", newpw: true });
    else if (r.kind === "email_change") setAuthAsk({ reason: "Email changed. Sign in to continue.", admin: true });
    else if (r.kind === "error") setAuthAsk({ reason: `Confirm link error: ${r.message}`, admin: true });
  };
  const confirmBusy = useRef(false);
  const doConfirmEmailLink = () => {
    if (confirmBusy.current || !pendingConfirm) return;
    confirmBusy.current = true;
    confirmEmailLink(pendingConfirm.tokenHash, pendingConfirm.type).then(r => { setPendingConfirm(null); applyEmailLinkResult(r); });
  };
  useEffect(() => { if (!pendingConfirm) consumeEmailLink().then(applyEmailLinkResult); }, []);
  const claimDaily = () => needAuth("Sign in to claim your daily bonus.", () => {
    if (user && !canClaimDaily(user)) return;
    auth.update({ dailyAt: Date.now() }); setS(v => creditMain(v, user?.id || "guest", DAILY_BONUS, "DEPOSIT")); setToast({ kind: "topup", currency: "coins", gain: DAILY_BONUS, label: "Daily bonus" });
  });
  // ---- admin panel ----
  // Admin RTP settings apply only while an admin is signed in here (test mode).
  useEffect(() => { setAdminView(isAdmin(user)); }, [user?.id, user?.role]);
  // The Admin panel is its own page (admin.html), opened in a new tab; nothing on the site links to it.
  const openAdmin = () => { window.open("admin.html", "_blank", "noopener"); };
  // Coins (or, for a cancelled order, points/bonus) granted by an admin to this account:
  // applied while it is signed in here.
  useEffect(() => {
    if (!user?.grants?.length) return;
    const g = auth.takeGrants(user.id);
    const coinsN = g.reduce((a, x) => a + (x.coins || 0), 0);
    const pointsN = g.reduce((a, x) => a + (x.points || 0), 0);
    const bonusBackN = g.reduce((a, x) => a + (x.bonusBack || 0), 0);
    if (!coinsN && !pointsN && !bonusBackN) return;
    setS(v => {
      let acc = g.reduce((acc, x) => (x.coins ? (x.kind === "tournament" ? creditMain(acc, user.id, x.coins, "TOURNAMENT_PRIZE") : adminAdjustWallet(acc, user.id, x.coins, x.wallet || "main")) : acc), v);
      if (pointsN) acc = { ...acc, points: (acc.points || 0) + pointsN };
      if (bonusBackN) acc = { ...acc, bonus: (acc.bonus || 0) + bonusBackN, bonusLog: [{ id: `rf${Date.now()}`, t: Date.now(), kind: "refund", amount: bonusBackN }, ...(acc.bonusLog || [])].slice(0, 40) };
      return acc;
    });
    const refund = g.some(x => x.kind === "order_refund"), tournament = g.some(x => x.kind === "tournament");
    setToast({ kind: "topup", currency: coinsN ? "coins" : "points", gain: coinsN || pointsN || bonusBackN,
      label: refund ? "An order was cancelled — refunded to your balance" : tournament ? "Turnover Race prize credited!" : coinsN > 0 ? "Added by the Z1 team" : "Balance corrected by the Z1 team" });
  }, [user?.grants?.length]);
  // Referral rewards earned by this account while it was away: into the bonus wallet.
  useEffect(() => {
    if (!user?.referral?.pending) return;
    const n = auth.takeReferralBonus(user.id); if (!n) return;
    setS(v => ({ ...v, bonus: (v.bonus || 0) + n, bonusLog: [{ id: `r${Date.now()}`, t: Date.now(), kind: "referral", amount: n }, ...(v.bonusLog || [])].slice(0, 40) }));
    setToast({ kind: "topup", currency: "coins", gain: n, label: "Friends' orders: bonus coins" });
  }, [user?.id, user?.referral?.pending]);
  // Promo codes from the Admin panel that give coins, Draft tickets or wheel spins (once per browser).
  const redeem = p => {
    if ((s.redeemed || []).includes(p.code)) return { error: "You already used this code." };
    setS(v => ({
      ...(p.type === "coins" ? creditBonus(v, user?.id || "guest", p.value, L.wagerMultiplier) : v),
      redeemed: [...(v.redeemed || []), p.code],
      ...(p.type === "draft" ? { draftTokens: (v.draftTokens ?? 1) + p.value } : p.type !== "coins" ? { freeSpins: (v.freeSpins || 0) + p.value } : {}) }));
    usePromo(p.code);
    logUserAction(user?.id, "wallet", `Redeemed promo code ${p.code}`, { type: p.type, value: p.value });
    const text = p.type === "coins" ? `${p.code}: +${fmt(p.value)} coins added to your balance.` : p.type === "draft" ? `${p.code}: +${p.value} Draft ticket${p.value > 1 ? "s" : ""}.` : `${p.code}: +${p.value} free wheel spin${p.value > 1 ? "s" : ""}.`;
    if (p.type === "coins") setToast({ kind: "topup", currency: "coins", gain: p.value, label: `Code ${p.code}` });
    return { text };
  };
  const closeOnboard = () => { setOnboard(false); const f = afterOnboard.current; afterOnboard.current = null; if (f) setTimeout(f, 250); };
  const HUB_TAB = { overview: "squad", orders: "history", referrals: "invite", settings: "settings" };
  const openDash = t => { setDashTab(HUB_TAB[t] || t); setView("club"); window.scrollTo({ top: 0 }); };
  const hub = hubOf(s, user);
  const onHub = patch => setS(v => ({ ...v, hub: { ...hubOf(v, user), ...patch } }));
  // Player Action Drawer → Squad Challenges / Evolution Rush
  const [sbcReq, setSbcReq] = useState(null), [evoReq, setEvoReq] = useState(null);
  const onSbc = (chId, uids) => {
    const ch = challengeById[chId]; if (!ch) return;
    const cards = uids.map(u => s.players.find(p => p.uid === u)).filter(Boolean);
    const { draft, placed, skippedDuplicate } = placeInSbc(ch, (s.sbcDraft || {})[chId], cards, s.players);
    setS(v => ({ ...v, sbcDraft: { ...(v.sbcDraft || {}), [chId]: draft } }));
    if (skippedDuplicate?.length) setToast({ kind: "topup", currency: "coins", gain: 0, label: `This player is already in the squad: ${skippedDuplicate.map(p => p.name).join(", ")}` });
    else if (placed.length < cards.length) setToast({ kind: "topup", currency: "coins", gain: 0, label: `${placed.length} of ${cards.length} cards fit in ${ch.name}` });
    setSbcReq({ id: chId, n: Date.now() }); setView("sbc");
  };
  const onEvolve = uid => { setEvoReq({ uid, n: Date.now() }); setView("arcade"); };
  // a request is used once: leaving the section forgets it
  useEffect(() => { if (view !== "arcade") setEvoReq(null); if (view !== "sbc") setSbcReq(null); }, [view]);

  // Guides: a digital-product purchase request carries real USD pricing, but no money
  // moves here and nothing touches the wallet — it's just recorded for admin visibility,
  // the same way a Coin Shop order resend is ("Order resent — ...", no coins involved).
  const onProductOffer = d => {
    logUserAction(user?.id, "product", `Purchase request: ${d.title} (${(d.priceUsdCents / 100).toFixed(2)} USD)`, d);
    setToast({ kind: "info", label: `Purchase request sent — ${d.title}` });
  };
  const hubOvr = squadOvr(squadOf(hub, s.players).lineup);
  const recover = uid => {
    const c = (s.recovery?.list || []).find(p => p.uid === uid);
    if (!c || recoveryLeft(s) <= 0 || s.coins < c.soldFor) return;
    const { soldFor, soldAt, ...card } = c;
    setS(v => ({ ...debitPlay(v, user?.id || "guest", soldFor), players: [card, ...v.players], recovery: spendRecovery(v, uid) }));
    setToast({ kind: "topup", currency: "coins", gain: -soldFor, label: `${card.first} ${card.name} is back in your club` });
  };
  // Free demo top-up of points or coins (Coin Center, top-up window). Demo currency only.
  const onDemoTopUp = (kind, amount) => doTopUp(kind, amount);
  const [coinTab, setCoinTab] = useState("exchange");
  const repeatOrder = o => setOrderDraft({ platform: o.platform, platformId: o.platformId, mode: o.mode, modeLabel: o.modeLabel, eta: o.eta, coins: o.coins, bonus: o.bonus, bonusPct: o.bonusPct, total: o.total - (o.wheelBonus || 0) - (o.eventBonus || 0), eventBonus: 0, promo: null, discount: 0, vipDiscount: o.vipDiscount, discountLabel: o.discountLabel, base: o.base, price: o.base - (o.vipDiscount || 0), wheelBonus: 0, bonusUsed: 0, bonusOff: 0, id: newOrderId() });
  const doTopUp = (kind, amount) => { setS(v => ({ ...(kind === "coins" ? creditMain(v, user?.id || "guest", amount, "DEPOSIT") : { ...v, points: v.points + amount }), history: kind === "coins" ? [{ id: `t${Date.now()}`, t: Date.now(), type: "topup", coins: amount }, ...(v.history || [])].slice(0, 50) : v.history })); setToast({ kind: "topup", currency: kind, gain: amount }); };
  const clubKeys = new Set(s.players.map(cardKey));
  // Short labels on phones; the row scrolls sideways if it still does not fit.
  // Each pack tab gets its own colour and icon too, so the row reads as a row of
  // different things waiting (a hot promo, a steady classic pick, a free gift, a flash sale).
  const tabs = [
    { id: "promo", icon: <Flame />, accent: "#4FB477", label: <><span className="sm:hidden">{t("tab.promoShort")}</span><span className="hidden sm:inline">{t("tab.promo")}</span></> },
    { id: "classic", icon: <ShieldCheck />, accent: "#4FB477", label: <><span className="sm:hidden">{t("tab.classicShort")}</span><span className="hidden sm:inline">{t("tab.classic")}</span></> },
    { id: "foryou", icon: <Gift />, accent: "#4FB477", label: <><span className="sm:hidden">{t("tab.foryouShort")}</span><span className="hidden sm:inline">{t("tab.foryou")}</span></> },
    { id: "lightning", icon: <Zap />, accent: "#4FB477", label: <><span className="sm:hidden">{t("tab.lightningShort")}</span><span className="hidden sm:inline">{t("tab.lightning")}</span></> },
  ];
  const list = PACKS.filter(p => p.tab === tab && !p.hidden);
  const dailyReady = leftFor(byId["daily-free"], buys, storeNow) > 0;
  // Things waiting for the player, shown as nav badges: unopened packs, a finished draft
  // to claim, the free daily pack.
  const badges = { club: s.owned.length, draft: s.draft?.phase === "done" ? 1 : 0, store: dailyReady ? 1 : 0 };
  const rewards = s.owned.filter(o => o.id === "milestone").length;
  const packProps = { coins: viewCoins, points: viewPoints, buys, previews, now: storeNow, onBuy: buy, onOdds: setOddsPack, onTopUp: () => requireAccount(() => setTopUp(true)), onPreview: previewPack };

  return (
    <div className="relative min-h-dvh" style={{ paddingBottom: "var(--bottom-nav)" }}>
      <Background view={view} />
      {/* 2026-12-09: both of these banners describe the demo coin/pack economy ("demo currency
          only" / "nothing here is real") — while every tab but Guides & Coaching is closed,
          showing them on the one real, paid product would be misleading, so they're hidden
          until a disabled tab is reopened (demoEconomyActive below). */}
      {/* One slim strip instead of three stacked ones: the simulation notice (left) and the
          live bonus event (right). It scrolls away; only the header stays pinned. */}
      <EventBar lead={demoEconomyActive ? <Disclaimer /> : null} event={view === "guides" ? null : event} onActivate={activateEvent} happy={view !== "guides" && L.happyHour} />
      <Header top={null} demoEconomy={demoEconomyActive} view={view} setView={setView} coins={viewCoins} points={viewPoints} badges={badges} user={user}
        onTopUp={() => requireAccount(() => setTopUp(true))}
        onClaimBonus={() => setAuthAsk({ reason: null })}
        issueOrders={myIssues} onOpenIssue={() => { ackIssues(); openDash("orders"); }}
        account={<ProfileWidget user={user} volume={volume} coins={s.coins} bonus={s.bonus || 0} club={{ name: hub.name, crest: hub.crest, ovr: hubOvr }} onSignIn={() => setAuthAsk({ reason: null })} onOpen={openDash} onDaily={claimDaily} onSignOut={() => auth.signOut()} onAdmin={() => openAdmin()} />} />

      {L.maintenance && isAdmin(user) && (
        <div className="relative z-30 border-b border-danger/30 bg-danger/10 px-4 py-2 text-center text-[12.5px] font-semibold text-danger">
          <Wrench className="mr-1.5 inline h-3.5 w-3.5" />Maintenance mode is on: visitors see the maintenance screen. <button type="button" className="underline" onClick={() => openAdmin()}>Open admin panel</button>
        </div>
      )}

      {/* 2026-12-10: VIP's own top-nav tab was removed (user's request); this floating edge
          tab is how VIP is opened now. Hidden on "vip" itself (already there) and on "guides"
          (same Paddle-review exclusion as every other VIP promo surface). */}
      {view !== "vip" && view !== "guides" && <VipEdgeTab onOpen={openVipPromo} />}

      <main className="mx-auto max-w-content px-4 pb-16 pt-4 sm:px-8 sm:pt-10">
        <VipPromoFloatingCard activeTab={view} vipSub={vipSub} onOpenVip={openVipPromo} />
        <AnimatePresence mode="wait">
          {view === "store" ? (
            <motion.div key="store" variants={page} initial="hidden" animate="show" exit="exit" className="space-y-4 sm:space-y-6">
              {/* store tabs: centred, in a lit frame so they read as the page's main switch */}
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="relative mx-auto w-fit max-w-full rounded-card border border-line">
                  <div className="max-w-full rounded-card bg-bg-1 p-1">
                    <Segmented size="lg" label="Pack category" value={tab} onChange={setTab}
                      options={tabs.map(t => ({ value: t.id, label: t.label, icon: t.icon, accent: t.accent, badge: t.id === "foryou" && dailyReady ? "Free" : PACKS.filter(p => p.tab === t.id && !p.hidden).length }))} />
                  </div>
                </div>
                <p className="text-small text-fg-3">
                  <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">Hover a pack to inspect it. </span>Prices in demo coins or points.
                </p>
              </div>
              <MilestoneBar opened={s.opened || 0} rewards={rewards} onOpenReward={openReward} />
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: tr.enter }} exit={{ opacity: 0, transition: tr.exit }} className="space-y-5 sm:space-y-10">
                  {viewCoins < 15000 && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={tr.enter} role="status"
                      className="flex flex-col gap-3 rounded-card border border-gold/30 bg-bg-1 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                      <span className="flex items-start gap-3 text-small text-fg-2 sm:items-center"><CoinIcon className="h-6 w-6 shrink-0" />Running low on coins. Top up your demo balance for free, or sell duplicates in your club.</span>
                      <Button variant="gold" size="md" className="shrink-0" onClick={() => requireAccount(() => setTopUp(true))}>Top up balance</Button>
                    </motion.div>
                  )}
                  {tab === "promo" && <StoreCarousel packs={list} {...packProps} />}
                  <VipSavingsBanner vipSub={vipSub} onOpenVip={openVipPromo}
                    headline="Opening packs without FC-ZONE VIP?"
                    compare={[
                      { without: "Standard pack odds", withVip: "VIP-only packs with boosted drop rates" },
                      { without: "New packs on general release", withVip: "Early access, ahead of everyone else" },
                      { without: "1× Turnover Race credit", withVip: "2× Turnover Race credit on every pack" },
                    ]}
                    note="Plus entry into the daily 2,000,000-coin VIP draw and Bracket Predictions — a perfect start-to-final bracket pays up to 1,000,000 coins." />
                  {tab === "promo" && <WeeklyStars onInspect={setInspect} onShowPack={() => { setTab("promo"); setTimeout(() => document.querySelector('[data-pack="matchday"]')?.scrollIntoView({ behavior: "smooth", block: "center" }), 350); }}  />}

                  {tab === "foryou" && <TabIntro title={t("tab.foryouTitle")} text={t("tab.foryouText")} />}
                  {tab === "lightning" && <TabIntro title={t("tab.lightningTitle")} text={t("tab.lightningText")} />}
                  {tab === "classic" && <TabIntro title={t("tab.classicTitle")} text={t("tab.classicText")} />}
                  <div className={`grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 ${list.length > 3 ? "xl:grid-cols-4" : ""}`}>
                    {list.map((p, i) => <PackCard key={p.id} pack={p} index={i} {...packProps} />)}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Eternal Club headline: the site's main takeaway — coins never just expire, they
                  carry over between seasons (src/legacy.js, CoinShop's EternalClubBanner, Club's
                  Season Vault/Legacy Hall). Sits below the packs (the first screen is for the packs themselves). */}
              <motion.button type="button" onClick={() => setView("coins")}
                initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: ease.out }}
                className="group relative mx-auto flex w-full max-w-4xl items-center gap-3 overflow-hidden rounded-card border border-gold/40 bg-bg-1 px-3 py-2.5 text-left transition-colors hover:bg-bg-2 sm:px-4 sm:py-3">
                <Vault className="relative h-6 w-6 shrink-0 text-gold sm:h-7 sm:w-7" />
                <span className="relative min-w-0 flex-1">
                  <span className="block font-display text-[15px] font-bold uppercase leading-tight text-fg-1 sm:text-[19px]">
                    Your coins never just expire. <span className="text-gold-grad">They carry over between seasons.</span>
                  </span>
                  <span className="mt-0.5 hidden text-[12.5px] text-fg-3 sm:block">Season Vault + Legacy Hall of Fame — what makes Z1 different from a game's own career mode.</span>
                </span>
                <span className="relative shrink-0 whitespace-nowrap rounded-[4px] border border-gold/40 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-gold sm:text-[12px]">See how →</span>
              </motion.button>
            </motion.div>
          ) : view === "coins" ? (
            <motion.div key="coins" variants={page} initial="hidden" animate="show" exit="exit">
              <CoinCenter tab={coinTab} setTab={setCoinTab} orders={orders} coins={viewCoins} points={viewPoints} onDemoTopUp={onDemoTopUp} onOpen={setViewOrder}
                onRepeat={user ? repeatOrder : null} onClear={() => setAllOrders(v => v.filter(o => o.userId !== user?.id || (!o.credited && o.status !== "cancelled")))}
                below={<><Faq /><CoinInfo history={s.history || []} players={s.players} /></>}>
                <CoinShop user={user} volume={volume} coins={viewCoins} bonusBalance={user ? s.bonus || 0 : 0} cashbackPct={user ? tier.cashback || 0 : 0} onSignIn={() => setAuthAsk({ reason: null })} carryover={L.seasonCarryover} points={viewPoints} orderCount={orders[0]?.id} discountPct={personalPct} discountLabel={personalLabel} defaultPlatform={user?.gaming?.primary || null} codes={s.codes || []} freeSpins={s.freeSpins || 0} eventOn={eventOn} onUseFreeSpin={() => setS(v => ({ ...v, freeSpins: Math.max(0, (v.freeSpins || 0) - 1) }))} onTopUp={() => requireAccount(() => setTopUp(true))} onRedeem={redeem} onCreateOrder={d => requireAccount(() => setOrderDraft({ ...d, id: newOrderId() }))} onOpenVip={openVipPromo} vipSub={vipSub} vipSupplierPct={L.vip?.supplier_discount_pct ?? 0} onOpenBracket={() => setView("bracket")} />
              </CoinCenter>
            </motion.div>
          ) : view === "arcade" ? (
            <motion.div key="arcade" variants={page} initial="hidden" animate="show" exit="exit">
              {isAdmin(user) && (L.rtp.penalty !== 90 || Math.abs(L.rtp.crossbar - 61.2) > 0.05 || Math.abs(L.rtp.plinko - 90.2) > 0.05 || L.rtp.evolution !== 90) && (
                <div className="mb-4 rounded-card border border-gold/30 bg-gold/[.07] px-4 py-2.5 text-small text-gold">
                  RTP test mode: you are signed in as admin, so these games use your test RTP (Penalty {L.rtp.penalty}%, Crossbar {L.rtp.crossbar}%, Plinko {L.rtp.plinko}%, Evolution {L.rtp.evolution}%). Visitors play with the standard RTP.
                </div>
              )}
              <VipSavingsBanner className="mb-4" vipSub={vipSub} onOpenVip={openVipPromo}
                headline="Playing the Arcade without FC-ZONE VIP?"
                compare={[{ without: "1× Turnover Race credit on every stake", withVip: "2× Turnover Race credit on every stake" }]}
                note="Plus Bracket Predictions: a perfect start-to-final bracket pays up to 1,000,000 coins, VIP only." />
              <Suspense fallback={<RouteLoader show flash={null} />}>
              <ArcadeHub coins={viewCoins} history={s.arcade || []} players={s.players} protectedIds={s.protected || []} excludeUids={sbcUids(s)}
                onTakeCard={uid => setS(v => ({ ...v, players: v.players.filter(p => p.uid !== uid) }))}
                onGiveCard={c => { setS(v => recordLegacy({ ...v, players: [c, ...v.players] }, [c])); emitActivity({ kind: "pack", text: c.upgraded ? `Card Upgrader: ${c.first} ${c.name} (${RARITY[c.tier].label} ${c.rating}) joined your club.` : `Evolution Rush: ${c.first} ${c.name} evolved to ${RARITY[c.tier].label} ${c.rating} and joined your club.` }); }}
                onSpend={n => setS(v => debitPlay(v, user?.id || "guest", n))}
                onWin={n => setS(v => creditPlay(v, user?.id || "guest", n, v._betSplit))}
                onAddDemo={() => requireAccount(() => doTopUp("coins", 500000))}
                onLocked={() => requireAccount(() => {})}
                onRecord={e => { settle(e.stake, e.payout); track("arcade", { turnover: e.stake, margin: e.stake - e.payout }); ledger(`stake.${e.game}`, e.stake); ledger(`paid.${e.game}`, e.payout); logUserAction(user?.id, "game", `${ARCADE_NAMES[e.game] || e.game}: stake ${fmt(e.stake)} → ${fmt(e.payout)}`, { game: e.game, stake: e.stake, payout: e.payout, win: e.payout > e.stake }); if (e.payout > e.stake) emitActivity({ kind: "arcade", text: `You won x${+(e.payout / e.stake).toFixed(2)} in ${ARCADE_NAMES[e.game] || "the Arcade"} (+${fmt(e.payout)} coins).` }); setS(v => {
                  const st = v.arcadeStats || { rounds: 0, wins: 0 };
                  return { ...v, record: addResult(v, arcadeResult(e.stake, e.payout)), arcade: [e, ...(v.arcade || [])].slice(0, 20), cup: addActivity(v.cup, e.stake, "arcade"), arcadeStats: { rounds: st.rounds + 1, wins: st.wins + (e.payout > e.stake ? 1 : 0) } };
                }); }}
                onRace={() => setView("race")} evoReq={evoReq} />
              </Suspense>
            </motion.div>
          ) : view === "sbc" ? (
            <motion.div key="sbc" variants={page} initial="hidden" animate="show" exit="exit">
              <VipSavingsBanner className="mb-4" vipSub={vipSub} onOpenVip={openVipPromo}
                headline="Completing Squad Challenges without FC-ZONE VIP?"
                compare={[{ without: "1× Turnover Race credit on market buys", withVip: "2× Turnover Race credit + weekly dividends on the coins you hold" }]}
                note="Plus Bracket Predictions: a perfect start-to-final bracket pays up to 1,000,000 coins, VIP only." />
              <Suspense fallback={<RouteLoader show flash={null} />}>
              <SquadChallenges players={s.players} storage={s.storage || []} protectedIds={s.protected || []} coins={viewCoins} done={s.sbcDone || {}} drafts={s.sbcDraft || {}} badges={s.badges || []} xiUids={inSquad(hub)}
                onDraft={sbcDraft} onBuyCards={sbcBuy} onSubmit={sbcSubmit} onTopUp={() => requireAccount(() => setTopUp(true))} openReq={sbcReq} />
              </Suspense>
            </motion.div>
          ) : view === "draft" ? (
            <motion.div key="draft" variants={page} initial="hidden" animate="show" exit="exit">
              <VipSavingsBanner className="mb-4" vipSub={vipSub} onOpenVip={openVipPromo}
                headline="Playing Football Draft without FC-ZONE VIP?"
                compare={[{ without: "1× Turnover Race credit on entry", withVip: "2× Turnover Race credit + weekly dividends" }]}
                note="Plus Bracket Predictions: a perfect start-to-final bracket pays up to 1,000,000 coins, VIP only." />
              <Suspense fallback={<RouteLoader show flash={null} />}>
              <DraftMode coins={viewCoins} tokens={s.draftTokens ?? 1} trophies={s.draftTrophies || 0} draft={s.draft || null}
                onSave={d => setS(v => ({ ...v, draft: d }))}
                onMatch={r => setS(v => ({ ...v, record: addResult(v, r.pens ? "d" : r.win ? "w" : "l") }))}
                onPay={kind => { if (!user) { requireAccount(() => {}); return; } track("draft", kind === "token" ? {} : { turnover: DRAFT_COST, margin: DRAFT_COST }); if (kind !== "token") ledger("draft.entry", DRAFT_COST); logUserAction(user?.id, "draft", kind === "token" ? "Entered Draft with a token" : "Paid Draft entry", { cost: kind === "token" ? 0 : DRAFT_COST }); setS(v => { if (kind === "token") return { ...v, draftTokens: Math.max(0, (v.draftTokens ?? 1) - 1), _draftBetSplit: null }; const paid = debitPlay(v, user?.id || "guest", DRAFT_COST); return { ...paid, _draftBetSplit: paid._betSplit, cup: addActivity(v.cup, DRAFT_COST, "draft") }; }); }}
                onClaim={wins => {
                  const r = DRAFT_REWARDS[wins], t = Date.now(); ledger("draft.reward", r.coins);
                  setS(v => ({ ...(r.coins > 0 ? creditPlay(v, user?.id || "guest", r.coins, v._draftBetSplit) : v), draft: null, draftTrophies: (v.draftTrophies || 0) + (r.trophy ? 1 : 0),
                    owned: [...r.packs.map((id, k) => ({ uid: t + k + Math.random(), id, currency: "reward" })), ...v.owned] }));
                  setToast({ kind: "topup", currency: "coins", gain: r.coins, label: `Draft rewards · ${r.label} added to your club` });
                  emitActivity({ kind: "arcade", text: wins === 4 ? "You won the Football Draft! Trophy added to your profile." : `Football Draft finished with ${wins} win${wins === 1 ? "" : "s"}.` });
                  logUserAction(user?.id, "draft", `Draft finished: ${wins} win(s)`, { wins, prize: r.coins });
                  logDraftRun({ userId: user?.id || null, nickname: user?.nickname || "Guest", ovr: s.draft?.ovr || null, chem: s.draft?.chem || null, wins, stage: ROUNDS[Math.min(wins, ROUNDS.length - 1)]?.short || "—", prize: r.coins });
                }}
                onTopUp={() => requireAccount(() => setTopUp(true))} />
              </Suspense>
            </motion.div>
          ) : view === "race" ? (
            <motion.div key="race" variants={page} initial="hidden" animate="show" exit="exit">
              <TurnoverRace cup={cup} actions={cup.rounds || 0} onEndSeason={() => finishSeason(cup, Date.now())}
                onArcade={() => setView("arcade")} onStore={() => setView("store")} vipActive={vipSub.active} vipSub={vipSub} onOpenVip={openVipPromo} />
            </motion.div>
          ) : view === "vip" ? (
            <motion.div key="vip" variants={page} initial="hidden" animate="show" exit="exit">
              <VipHub user={user} vipSub={vipSub} cfg={L.vip} mainBalance={s.mainBalance ?? s.coins ?? 0}
                onSignIn={() => setAuthAsk({ reason: null })} onSubscribe={onSubscribeVip}
                onClaimDividend={onClaimVipDividend} onSpinWheel={onSpinVipWheel} openSheetSignal={vipSheetSignal} />
            </motion.div>
          ) : view === "bracket" ? (
            <motion.div key="bracket" variants={page} initial="hidden" animate="show" exit="exit">
              <BracketPredictions user={user} vipSub={vipSub} onSignIn={() => setAuthAsk({ reason: null })}
                onOpenVip={openVipPromo} onGoToBalance={() => setView("coins")} onSimulateDemo={onSettleBracketDemo} />
            </motion.div>
          ) : view === "guides" ? (
            <motion.div key="guides" variants={page} initial="hidden" animate="show" exit="exit">
              <Suspense fallback={<RouteLoader show flash={null} />}>
                <GuidesCoaching onSelectOffer={onProductOffer} />
              </Suspense>
            </motion.div>
          ) : (
            <motion.div key="club" variants={page} initial="hidden" animate="show" exit="exit">
              <ClubHub s={s} hub={hub} onHub={onHub} user={user} update={auth.update} tab={dashTab} setTab={setDashTab} orders={orders} volume={volume} now={Date.now()} onInspect={setInspect} onRecover={recover}
                carryover={L.seasonCarryover} onVaultDeposit={depositToVault} vaultCap={vaultCap} vipVaultCap={L.vip?.vault_cap_vip ?? 20000000} vipActive={vipSub.active} vipSub={vipSub} onOpenVip={openVipPromo}
                onClaimRankRewards={onClaimRankRewards}
                clubProps={{ owned: s.owned, players: s.players, storage: s.storage || [], protectedIds: s.protected || [], onProtect: toggleProtect, onOpen: open, onSell: sell, onStorageToClub: storageToClub, onSellStorage: sellStorage, onInspect: setInspect }}
                onRepeat={user ? repeatOrder : null} onFixResubmit={resubmitOrder}
                onReferralDemo={() => { const n = 1000000 * REF_PCT / 100; auth.update(u => ({ ...u, referral: { ...u.referral, invited: u.referral.invited + 1, earned: u.referral.earned + n } })); setS(v => ({ ...v, bonus: (v.bonus || 0) + n, bonusLog: [{ id: `r${Date.now()}`, t: Date.now(), kind: "referral", amount: n, ref: "demo" }, ...(v.bonusLog || [])].slice(0, 40) })); setToast({ kind: "topup", currency: "coins", gain: n, label: "Referral bonus" }); }}
                onSignIn={() => setAuthAsk({ reason: null })} onSignOut={() => { auth.signOut(); setDashTab("squad"); }} onSbc={onSbc} onEvolve={onEvolve} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {L.liveToasts && <ActivityFeed />}
      <PlayerPick key={pick?.uid} pick={pick} onKeep={keepPick} />
      <CardDetails p={inspect} onClose={() => setInspect(null)} />
      <div className="pointer-events-none fixed inset-x-0 top-[132px] z-[65] flex justify-center">
      <AnimatePresence>
        {xpPing && (
          <motion.button key={xpPing.k} type="button" onClick={() => { setXpPing(null); setView("race"); }}
            initial={{ opacity: 0, y: -14, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="pointer-events-auto rounded-[4px] border border-gold/40 bg-bg-1 px-3 py-1.5 text-[13px] font-bold text-gold">
            <span className="num">{`+${xpPing.n.toLocaleString("en-US")} XP`}</span> <span>to the weekly Race!</span>
          </motion.button>
        )}
      </AnimatePresence>
      </div>
      <Toast toast={toast} onClose={closeToast}>
        {t => t.kind === "loading" ? (
          <ToastBody icon={<Loader2 className="animate-spin" />} title="Loading players…" detail="One moment, then try again." detailClass="text-fg-3" />
        ) : t.kind === "milestone" ? (
          <ToastBody icon={<Trophy />} title="Milestone reward unlocked" detail="A Milestone 84+ Pack is waiting in your club." detailClass="text-fg-3"
            actions={<Button size="sm" onClick={() => { openReward(); closeToast(); }}>Open now</Button>} />
        ) : t.kind === "cup" ? (
          <ToastBody icon={<Trophy />} title={`Turnover Race finished · #${t.rank}`}
            detail={t.prize ? `+${fmt(t.prize.coins)} coins${t.prize.vip ? " + VIP 15% off" : t.prize.code ? ` + code ${t.prize.code}` : t.prize.spins ? ` + ${t.prize.spins} free spins` : ""}` : "Outside the top 10, no prize this time"}
            detailClass={t.prize ? "text-gold" : "text-fg-3"} />
        ) : t.kind === "info" ? (
          <ToastBody icon={<Check />} title={t.label} detailClass="text-fg-3" />
        ) : t.kind === "vipLocked" ? (
          <ToastBody icon={<Crown />} title="FC-ZONE VIP pack" detail={t.detail || "Subscribe to open this pack."} detailClass="text-gold"
            actions={<Button size="sm" onClick={() => { setView("vip"); closeToast(); }}>View VIP</Button>} />
        ) : (
          <ToastBody icon={t.currency === "points" ? <PointsIcon /> : <CoinIcon />}
            title={t.kind === "sell" ? `Sold ${t.n} card${t.n > 1 ? "s" : ""}` : t.kind === "exchange" ? "Order completed" : t.label || "Balance topped up"}
            detail={`${t.plain ? "" : t.gain < 0 ? "−" : "+"}${fmt(Math.abs(t.gain))} ${t.currency === "points" ? "points" : "coins"}`} detailClass={t.currency === "points" ? "text-emerald" : "text-gold"} />
        )}
      </Toast>

      <AnimatePresence>{opening && <PackOpening key={opening.uid} pack={opening.pack} players={opening.players} clubKeys={clubKeys} onFinish={finish}
        preview={opening.preview ? { coins: viewCoins, points: viewPoints, onBuy: previewBuy, onClose: () => setOpening(null), onTopUp: () => requireAccount(() => { setOpening(null); setTopUp(true); }) } : null} />}</AnimatePresence>

      <SupportChat raised={view === "coins"} user={user} vip={user ? tier.name : null} lastOrder={orders[0]?.id || null}
        snap={{ coins: s.coins || 0, orders: orders.slice(0, 5).map(o => ({ id: o.id, total: o.total, status: statusOf(o) })) }}
        onBonus={n => { setS(v => creditMain(v, user?.id || "guest", n, "DEPOSIT")); setToast({ kind: "topup", currency: "coins", gain: n, label: "Support bonus" }); }} />
      <RouteLoader show={switching} flash={flash} />
      <MobileNav view={view} setView={setView} badges={badges} />
      <OrderModal draft={orderDraft} order={viewOrder ? orders.find(o => o.id === viewOrder) : null} points={s.points} onConfirm={confirmOrder}
        onClose={() => { setOrderDraft(null); setViewOrder(null); }} />
      {/* Shown once, right after Confirm order creates a request — a visual-only status screen
          (always starts at QUEUED; its own bottom switcher is for previewing the other states,
          not a real tracker). Closing just clears this local view; the order itself was already
          created, and closing never re-submits or creates another one. */}
      <AnimatePresence>
        {justCreated && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4" onClick={() => setJustCreated(null)}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.25, ease: ease.out }}
              onClick={e => e.stopPropagation()}>
              <RequestProgressView request={{ id: justCreated.id, coins: justCreated.total, status: "QUEUED", priority: justCreated.priority }} onClose={() => setJustCreated(null)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <OddsModal pack={oddsPack} onClose={() => setOddsPack(null)} />
      <AuthModal open={!!authAsk && (!user || authAsk?.newpw)} reason={authAsk?.reason} mode={authAsk?.newpw ? "newpw" : authAsk?.admin ? "signin" : undefined} onClose={() => setAuthAsk(null)} onAuthed={onAuthed} />
      <GateModal open={!!gateAsk && !user} onClose={() => setGateAsk(null)} onCreate={() => { const then = gateAsk?.then; setGateAsk(null); setAuthAsk({ reason: null, then }); }} />
      {pendingConfirm && createPortal(
        <div className="fixed inset-0 z-[999] grid place-items-center bg-black/80 p-4">
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-ink-950 p-6 text-center">
            <p className="text-white">{pendingConfirm.type === "recovery" ? "Click to continue resetting your password." : pendingConfirm.type === "email_change" ? "Click to confirm your new email." : "Click to confirm your email and finish signing up."}</p>
            <button onClick={doConfirmEmailLink} className="h-12 w-full rounded-xl bg-neon-mint font-display text-lg font-bold uppercase tracking-wider text-black">Confirm</button>
          </div>
        </div>, document.body,
      )}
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
      {L.maintenance && !isAdmin(user) && <Maintenance />}
      <TopUpModal open={topUp} onClose={() => setTopUp(false)} onTopUp={doTopUp} coins={s.coins} points={s.points} />

      <SiteFaq />
      <footer className="relative mt-section-sm border-t border-line sm:mt-section">
        <div className="mx-auto flex max-w-content flex-col items-center gap-5 px-4 py-10 text-center sm:px-8 lg:flex-row lg:justify-between lg:text-left">
          <div className="max-w-prose">
            <div className="font-display text-[20px] font-bold tracking-[.1em] text-fg-1">Z<span className="text-brand">1</span></div>
            <p className="mt-2 text-small text-fg-3">Z1 does not accept or pay out real money.</p>
            <p className="mt-2 text-[12px] text-fg-3">{playerSource === "thesportsdb"
              ? <>Real player names, photos and club badges from <a href="https://www.thesportsdb.com" target="_blank" rel="noreferrer" className="link-underline hover:text-fg-2">TheSportsDB</a>. Ratings are Z1's own.</>
              : "Real players; names and ratings are Z1's own (offline database)."}</p>
            <nav aria-label="Legal" data-no-i18n className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 lg:justify-start">
              <a href={blogPath(lang, null)} className="link-underline text-small text-fg-3 hover:text-fg-2">{FL.blog}</a>
              <a href={legalPath(lang, "privacy")} className="link-underline text-small text-fg-3 hover:text-fg-2">{FL.privacy}</a>
              <a href={legalPath(lang, "terms")} className="link-underline text-small text-fg-3 hover:text-fg-2">{FL.terms}</a>
              <a href={legalPath(lang, "refund")} className="link-underline text-small text-fg-3 hover:text-fg-2">{FL.refund}</a>
              <button type="button" onClick={() => window.z1OpenCookieSettings?.()} className="link-underline text-small text-fg-3 hover:text-fg-2">{FL.cookies}</button>
            </nav>
            <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              <a href="#ui" className="link-underline text-small text-fg-3 hover:text-fg-2">Design system (UI kit)</a>
            </span>
          </div>
          <div className="flex flex-col items-center gap-2 lg:items-end">
            <span className="text-label uppercase text-fg-3">Graphics</span>
            <Segmented label="Graphics quality" size="sm" value={perf} onChange={v => { setPerf(v); setPerfSetting(v); }}
              options={[{ value: "auto", label: "Auto" }, { value: "high", label: "High" }, { value: "low", label: "Low" }]} />
            <span className="text-[12px] text-fg-3">Low turns off background motion and glass blur.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Full-screen notice while the Admin panel's maintenance switch is on (admins skip it).
function Maintenance() {
  return (
    <div className="fixed inset-0 z-[110] grid place-items-center bg-bg-0 p-6 text-center" role="alertdialog" aria-label="Maintenance">
      <div className="max-w-md">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gold/15 text-gold ring-1 ring-inset ring-gold/30"><Wrench className="h-8 w-8" /></div>
        <h1 className="mt-5 font-display text-display-l uppercase">Technical works</h1>
        <p className="mt-2 text-body text-fg-2">Z1 is getting an update. Your club, coins and orders are safe. Please check back in a few minutes.</p>
      </div>
    </div>
  );
}

// One line under the tabs that says what the tab is for.
function TabIntro({ title, text }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
      <h2 className="font-display text-display-m uppercase text-fg-1">{title}</h2>
      <p className="text-small text-fg-3">{text}</p>
    </div>
  );
}
