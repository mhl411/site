// Signature traits: Z1-FUT's own play-style tags shown on the card details. Each card gets
// a stable set from its id and position; higher ratings get more, and 88+ cards turn their
// best trait into an elite "+" version.
export const TRAITS = {
  clinical: { label: "Clinical Finish", desc: "Placed shots find the corner more often." },
  strike: { label: "Power Strike", desc: "Hard, low drives from outside the box." },
  aerial: { label: "Aerial Threat", desc: "Wins headers in both boxes." },
  first: { label: "First-Time Shot", desc: "Shoots without taking a touch." },
  burst: { label: "Rapid Burst", desc: "Explosive first few metres." },
  control: { label: "Close Control", desc: "Keeps the ball tight in traffic." },
  cross: { label: "Pinpoint Cross", desc: "Whipped crosses land on a teammate." },
  flair: { label: "Skill Flair", desc: "Tricks come out faster and cleaner." },
  onetouch: { label: "One-Touch Passing", desc: "Quick combinations in tight spaces." },
  vision: { label: "Through-Ball Vision", desc: "Spots runs others miss." },
  ranger: { label: "Long Ranger", desc: "Accurate long passes and switches." },
  press: { label: "Press Resistant", desc: "Stays calm under pressure." },
  intercept: { label: "Interceptor", desc: "Reads passes and steps in early." },
  wall: { label: "Iron Wall", desc: "Strong in one-on-one defending." },
  recovery: { label: "Recovery Sprint", desc: "Gets back fast after losing the ball." },
  block: { label: "Block Master", desc: "Throws himself in front of shots." },
  reflex: { label: "Cat Reflexes", desc: "Fast reactions on close-range shots." },
  hands: { label: "Safe Hands", desc: "Catches instead of parrying." },
  distrib: { label: "Long Distributor", desc: "Launches quick counter-attacks." },
  sweeper: { label: "Sweeper Keeper", desc: "Rushes out to clear through balls." },
};
const BY_POS = {
  ST: ["clinical", "strike", "aerial", "first", "burst"],
  LW: ["burst", "control", "cross", "flair", "clinical"], RW: ["burst", "control", "cross", "flair", "clinical"],
  CAM: ["vision", "onetouch", "flair", "control", "strike"], CM: ["onetouch", "vision", "ranger", "press", "intercept"],
  CDM: ["intercept", "ranger", "press", "wall", "onetouch"],
  CB: ["wall", "intercept", "aerial", "block", "recovery"], LB: ["recovery", "cross", "intercept", "burst", "wall"], RB: ["recovery", "cross", "intercept", "burst", "wall"],
  GK: ["reflex", "hands", "distrib", "sweeper"],
};
const hash = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };

export function traitsFor(p) {
  const list = BY_POS[p.pos] || BY_POS.CM, seed = hash(String(p.pid || `${p.first}${p.name}${p.rating}`));
  const n = p.rating >= 90 ? 4 : p.rating >= 85 ? 3 : p.rating >= 78 ? 2 : 1;
  const order = [...list].sort((a, b) => ((hash(a) ^ seed) >>> 0) - ((hash(b) ^ seed) >>> 0)).slice(0, n);
  const plus = p.rating >= 92 ? 2 : p.rating >= 88 ? 1 : 0;
  return order.map((id, i) => ({ id, ...TRAITS[id], plus: i < plus }));
}
