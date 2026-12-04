// Simulated order pipeline for the Coin Shop. Status is derived from the time since creation,
// so orders keep progressing across reloads. Nothing leaves the browser.
export const STAGES = [
  { id: "created", label: "Order created", note: "Points reserved from your wallet" },
  { id: "processing", label: "Processing", note: "Checking the order details" },
  { id: "delivering", label: "Delivering", note: "Coins on their way to your wallet" },
  { id: "completed", label: "Completed", note: "Coins credited" },
];
const OFFSETS = { instant: [0, 600, 1300, 2100], boost: [0, 1500, 3200, 5000] };

export const newOrderId = () => `#REQ-${Math.floor(10000 + Math.random() * 90000)}`;
export const stageIndex = (o, now = Date.now()) => {
  const off = OFFSETS[o.mode] || OFFSETS.instant, el = now - o.created;
  let i = 0; off.forEach((t, k) => { if (el >= t) i = k; }); return i;
};
export const progress = (o, now = Date.now()) => {
  const off = OFFSETS[o.mode] || OFFSETS.instant; return Math.min(1, (now - o.created) / off[off.length - 1]);
};
export const isDone = (o, now = Date.now()) => stageIndex(o, now) === STAGES.length - 1;
export const stageTime = (o, i) => o.created + (OFFSETS[o.mode] || OFFSETS.instant)[i];
