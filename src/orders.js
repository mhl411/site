// Simulated order pipeline for the Coin Shop. Status is derived from the time since creation,
// so orders keep progressing across reloads. Nothing leaves the browser.
export const STAGES = [
  { id: "created", label: "Order created", note: "Points reserved from your wallet" },
  { id: "processing", label: "Processing", note: "Checking the order details" },
  { id: "delivering", label: "Delivering", note: "Coins on their way to your wallet" },
  { id: "completed", label: "Completed", note: "Coins credited" },
];
const OFFSETS = { instant: [0, 600, 1300, 2100], boost: [0, 1500, 3200, 5000] };

export const newOrderId = () => `#ORD-${Math.floor(10000 + Math.random() * 90000)}`;
// Admin statuses. An order with a status is moved by hand (Admin panel); without one it follows
// the timer above. "cancelled" refunds the points and never credits coins. "error" is a hold:
// the operator flagged something wrong with the order and left a message for the player; it
// does not refund (the order isn't rejected, just paused for a fix) and doesn't auto-progress.
export const ADMIN_STATUS = [
  { id: "pending", label: "Pending", stage: 0 },
  { id: "processing", label: "In progress", stage: 2 },
  { id: "completed", label: "Completed ✓", stage: 3 },
  { id: "error", label: "Needs a fix", stage: 1 },
  { id: "cancelled", label: "Cancelled", stage: 0 },
];
export const isCancelled = o => o.status === "cancelled";
export const hasIssue = o => o.status === "error" && !!o.issue;

// Quick reasons the admin can pick for an order issue, worded around this site's own order
// (points → coins, no external account/marketplace involved) rather than any lot/gamertag flow.
// The admin console is Russian-only, so these are written in Russian directly.
export const ISSUE_TEMPLATES = [
  "Не удалось подтвердить оплату баллами по этому заказу.",
  "Данные заказа выглядят неверными — проверьте платформу и сумму и отправьте заявку заново.",
  "Обработка заказа заняла слишком много времени — пожалуйста, отправьте его снова.",
  "По этому аккаунту уже обрабатывается другая заявка — попробуйте чуть позже.",
];

// Stand-in for a server-side mailer: logs to the console and resolves after a short delay, so the
// UI can show a real "sending…" state. Swap the body for a real SMTP/Resend/SendGrid call later —
// the signature is the contract the rest of the admin UI relies on.
export function sendOrderIssueEmail({ userEmail, orderId, errorMessage }) {
  return new Promise(resolve => {
    console.info(`[email stub] Order issue notice → ${userEmail || "(no email on file)"} — ${orderId}: ${errorMessage}`);
    setTimeout(() => resolve({ ok: true, to: userEmail || null }), 450);
  });
}
export const statusOf = (o, now = Date.now()) => o.status || ["pending", "processing", "processing", "completed"][stageIndex(o, now)];
export const stageIndex = (o, now = Date.now()) => {
  if (o.status) return ADMIN_STATUS.find(s => s.id === o.status)?.stage ?? 0;
  const off = OFFSETS[o.mode] || OFFSETS.instant, el = now - o.created;
  let i = 0; off.forEach((t, k) => { if (el >= t) i = k; }); return i;
};
export const progress = (o, now = Date.now()) => {
  if (o.status) return o.status === "cancelled" ? 0 : stageIndex(o, now) / (STAGES.length - 1);
  const off = OFFSETS[o.mode] || OFFSETS.instant; return Math.min(1, (now - o.created) / off[off.length - 1]);
};
export const isDone = (o, now = Date.now()) => !isCancelled(o) && stageIndex(o, now) === STAGES.length - 1;
export const stageTime = (o, i) => o.created + (OFFSETS[o.mode] || OFFSETS.instant)[i];
