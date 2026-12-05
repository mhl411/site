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
// the timer above. "cancelled" refunds the points and never credits coins.
export const ADMIN_STATUS = [
  { id: "pending", label: "Pending", stage: 0 },
  { id: "processing", label: "In progress", stage: 2 },
  { id: "completed", label: "Completed ✓", stage: 3 },
  { id: "cancelled", label: "Cancelled", stage: 0 },
];
export const isCancelled = o => o.status === "cancelled";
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
