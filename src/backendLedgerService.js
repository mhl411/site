// Strict ledger & wallet-split layer for the site's demo economy.
//
// Pure functions only: every call takes a wallet-shaped object and returns a new one, with no
// framework or storage dependency, so this module can move to a real Node.js/Supabase service
// later with the call sites in App.jsx unchanged.
//
// A wallet looks like:
//   { mainBalance, bonusBalance, ledger: [...], wager: { target, progress } }
//
// mainBalance is the only balance a "withdraw to game account" order may ever spend (see
// `withdrawMain` below) — bonusBalance can only be spent inside the site (packs, Arcade,
// Upgrader, SBC, Draft). The welcome bonus and promo/wheel coin prizes land in bonusBalance;
// everything else that credits coins for a non-gameplay reason (Coin Shop orders, daily bonus,
// challenge/Draft rewards, quick-sell proceeds, admin top-ups) lands in mainBalance.
//
// Wagering: a stake is drawn from bonusBalance first, then mainBalance, for any amount still
// short. Every coin drawn from bonusBalance counts toward `wager.progress`. While
// `wager.progress < wager.target`, a win on a round that touched bonus money is paid back into
// bonusBalance (it stays locked). Once progress reaches target, the wager is cleared: the win
// (and whatever bonus balance is still sitting there) converts to mainBalance, and future wins
// go straight to mainBalance from then on.

export const TX_TYPES = ["DEPOSIT", "BONUS", "WELCOME_BONUS", "GAME_BET", "GAME_WIN", "WITHDRAW_HOLD", "ADMIN_ADJUST", "TOURNAMENT_PRIZE"];
const LEDGER_CAP = 500;

const txId = () => `tx_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

function pushTx(ledger, tx) {
  const entry = { id: txId(), timestamp: Date.now(), ...tx };
  return [entry, ...(ledger || [])].slice(0, LEDGER_CAP);
}

export function initWallet() {
  return { mainBalance: 0, bonusBalance: 0, ledger: [], wager: { target: 0, progress: 0 } };
}

// An existing (pre-ledger) balance becomes mainBalance as-is: the player already owned it, so it
// is not treated as a fresh, non-withdrawable bonus.
export function migrateWallet(existingCoins) {
  return { ...initWallet(), mainBalance: Math.max(0, Math.round(existingCoins || 0)) };
}

function assertPositive(amount) {
  if (!(amount > 0)) throw new Error("ledger: amount must be a positive number");
}

// ---- crediting coins for a reason that is not a gameplay win ----

// Straight into mainBalance: Coin Shop orders, daily bonus, SBC/Challenge/Draft rewards,
// quick-sell proceeds, admin top-ups, support/VIP bonuses — anything that isn't the registration
// bonus or a promo/wheel prize.
export function deposit(w, userId, amount, { type = "DEPOSIT" } = {}) {
  assertPositive(amount);
  const mainBalance = w.mainBalance + amount;
  return { ...w, mainBalance, ledger: pushTx(w.ledger, { userId, type, wallet: "main", amount, balanceAfter: mainBalance }) };
}

// Into bonusBalance, with a fresh (or extended) wager target: the registration welcome bonus and
// promo-code / Bonus Wheel coin prizes.
export function creditBonus(w, userId, amount, wagerMultiplier = 3, type = "BONUS") {
  assertPositive(amount);
  const bonusBalance = w.bonusBalance + amount;
  const target = (w.wager?.target || 0) + amount * wagerMultiplier;
  return {
    ...w, bonusBalance,
    wager: { target, progress: w.wager?.progress || 0 },
    ledger: pushTx(w.ledger, { userId, type, wallet: "bonus", amount, balanceAfter: bonusBalance }),
  };
}

// An admin's manual +/- on one named wallet. A negative amount is a correction, never a real
// withdrawal, so it is allowed to go through either wallet and is clamped at 0.
export function adminAdjust(w, userId, amount, wallet = "main") {
  if (!amount) return w;
  if (wallet === "bonus") {
    const bonusBalance = Math.max(0, w.bonusBalance + amount);
    return { ...w, bonusBalance, ledger: pushTx(w.ledger, { userId, type: "ADMIN_ADJUST", wallet: "bonus", amount, balanceAfter: bonusBalance }) };
  }
  const mainBalance = Math.max(0, w.mainBalance + amount);
  return { ...w, mainBalance, ledger: pushTx(w.ledger, { userId, type: "ADMIN_ADJUST", wallet: "main", amount, balanceAfter: mainBalance }) };
}

// ---- gameplay: packs, Arcade, the Upgrader, SBC market buys, Draft entries ----

// Bonus-first stake. Throws (rather than silently clamping) on an invalid or oversized amount —
// the caller is expected to have already checked affordability against mainBalance+bonusBalance,
// same as every existing "can I afford this" check in the app; this is the ledger's own guard
// against a bad amount slipping through regardless.
export function placeBet(w, userId, amount) {
  assertPositive(amount);
  const total = w.mainBalance + w.bonusBalance;
  if (amount > total) throw new Error("ledger: insufficient balance");
  let { mainBalance, bonusBalance, ledger, wager } = w;
  const fromBonus = Math.min(bonusBalance, amount);
  const fromMain = amount - fromBonus;
  if (fromBonus > 0) {
    bonusBalance -= fromBonus;
    ledger = pushTx(ledger, { userId, type: "GAME_BET", wallet: "bonus", amount: -fromBonus, balanceAfter: bonusBalance });
    wager = { target: wager?.target || 0, progress: (wager?.progress || 0) + fromBonus };
  }
  if (fromMain > 0) {
    mainBalance -= fromMain;
    ledger = pushTx(ledger, { userId, type: "GAME_BET", wallet: "main", amount: -fromMain, balanceAfter: mainBalance });
  }
  return { ...w, mainBalance, bonusBalance, ledger, wager, lastBetSplit: { fromBonus, fromMain } };
}

// A win following a placeBet. betSplit is the `lastBetSplit` that placeBet returned for that
// round — pass it through unchanged so the payout is routed by what actually funded the stake,
// not by whatever the wallet looks like now.
export function settleWin(w, userId, amount, betSplit) {
  if (!(amount > 0)) return w;
  let { mainBalance, bonusBalance, ledger, wager } = w;
  const playedOnBonus = !!betSplit?.fromBonus;
  const wagerCleared = !wager?.target || (wager.progress || 0) >= wager.target;
  if (!playedOnBonus || wagerCleared) {
    mainBalance += amount;
    ledger = pushTx(ledger, { userId, type: "GAME_WIN", wallet: "main", amount, balanceAfter: mainBalance });
    if (wagerCleared && wager?.target && bonusBalance > 0) {
      // the wager is done: whatever bonus money is left converts to real, withdrawable money too
      mainBalance += bonusBalance;
      ledger = pushTx(ledger, { userId, type: "ADMIN_ADJUST", wallet: "main", amount: bonusBalance, balanceAfter: mainBalance, note: "wager_cleared" });
      bonusBalance = 0;
      wager = { target: 0, progress: 0 };
    }
  } else {
    bonusBalance += amount;
    ledger = pushTx(ledger, { userId, type: "GAME_WIN", wallet: "bonus", amount, balanceAfter: bonusBalance });
  }
  return { ...w, mainBalance, bonusBalance, ledger, wager };
}

// ---- withdrawal ----

// The only place a "withdraw to game account" order may draw from: mainBalance alone, never
// bonusBalance, whatever the total wallet shows. Throws if mainBalance can't cover it so the
// caller never has to re-derive this rule itself.
export function withdrawMain(w, userId, amount) {
  assertPositive(amount);
  if (amount > w.mainBalance) throw new Error("ledger: main balance too low for this withdrawal");
  const mainBalance = w.mainBalance - amount;
  return { ...w, mainBalance, ledger: pushTx(w.ledger, { userId, type: "WITHDRAW_HOLD", wallet: "main", amount: -amount, balanceAfter: mainBalance }) };
}
