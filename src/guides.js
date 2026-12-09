// Data for the "Guides" tab: free practical guides plus a catalogue of digital products
// (pre-recorded/written analysis, downloadable PDFs, a premium guide library unlock, and a
// software feature unlock for the Tactics Board tool). No live calls, no scheduling — every
// paid item here is delivered as a file or an account unlock. Pricing is real USD (shown,
// never charged here): checkout is left to whatever real payment provider the site owner
// wires up outside this component.

export const LEVELS = [
  { id: "base", label: "Base" },
  { id: "mid", label: "Medium" },
  { id: "adv", label: "Advanced" },
];

export const GUIDES = [
  {
    id: "defense-no-fouls",
    title: "Clean defending, no fouls given away",
    level: "base",
    tag: "Defending",
    steps: [
      "Show the attacker onto their weaker foot before you close in.",
      "Jockey — stay on your feet, don't commit to a tackle early.",
      "Only dive in once a teammate has cut off the pass back.",
    ],
    mistake: "Sliding in from behind out of panic — gives away a free kick and takes you out of the play.",
    drill: "10 min: 1v1 jockey drill, defender must stay upright for 5 seconds before any tackle attempt.",
  },
  {
    id: "beat-the-press",
    title: "Playing out of a high press",
    level: "mid",
    tag: "Build-up",
    steps: [
      "Keeper and both centre-backs spread wide before the goal kick.",
      "First pass goes short and square, never straight up the middle.",
      "A holding mid drops between the centre-backs to open a passing lane.",
    ],
    mistake: "Rushing a long ball under pressure — it's the easiest turnover on the pitch.",
    drill: "10 min: 4v3 rondo in your own half, defenders must win the ball in under 8 passes.",
  },
  {
    id: "finishing-in-the-box",
    title: "Finishing one-on-one in the box",
    level: "mid",
    tag: "Attacking",
    steps: [
      "Take one extra touch to set the ball, don't shoot off your first contact.",
      "Aim for the far post low — keepers save near-post shots far more often.",
      "If the keeper commits early, go around them instead of through them.",
    ],
    mistake: "Blasting the shot as hard as possible — placement beats power inside the box almost every time.",
    drill: "10 min: 15 one-on-ones vs a keeper, alternating near-post and far-post finishes.",
  },
  {
    id: "set-pieces",
    title: "Set pieces: corners and free kicks",
    level: "adv",
    tag: "Set pieces",
    steps: [
      "Pick one dedicated near-post runner and one far-post runner, every time.",
      "Delivery should beat the first defender, not just reach the box.",
      "On defence, mark zones first, then switch to man-marking only the two biggest runners.",
    ],
    mistake: "Sending everyone to the same spot in the box — it crowds your own runners out.",
    drill: "10 min: 15 corners in a row, alternating near- and far-post delivery, track how many beat the first defender.",
  },
  {
    id: "tactics-for-your-style",
    title: "Picking a tactic that fits how you actually play",
    level: "adv",
    tag: "Tactics",
    steps: [
      "Write down your 3 most common chances created last session — that's your real style.",
      "Match the formation's width/depth to that, not to whatever is popular online.",
      "Change one instruction at a time, then play at least 3 games before judging it.",
    ],
    mistake: "Copying a pro's exact tactic without the players or playstyle to support it.",
    drill: "10 min: review your last match's heatmap/shot map and note where chances actually came from.",
  },
];

// Digital products: every one is delivered as a file or an account/tool unlock, never a
// scheduled live call. `tab` groups them under the matching subtab in GuidesCoaching.jsx.
export const DIGITAL_PRODUCTS = [
  {
    id: "review", tab: "review", format: "Video + written analysis", title: "Match recording breakdown",
    desc: "Send a recording; get it back as an annotated video plus written notes with timestamps.",
    priceUsdCents: 2900, delivery: "Downloadable video file + PDF notes", turnaround: "Delivered within 48h",
  },
  {
    id: "plan-4wk", tab: "plans", format: "PDF download", title: "4-Week Training Plan",
    desc: "A structured 4-week improvement plan: sessions, drills and weekly targets.",
    priceUsdCents: 1400, delivery: "PDF file", turnaround: "Delivered within 24h", file: "./downloads/Z1-4-Week-Training-Plan.pdf",
  },
  {
    id: "plan-8wk", tab: "plans", format: "PDF download", title: "8-Week Training Plan",
    desc: "An extended 8-week plan covering technique, fitness and tactical drills.",
    priceUsdCents: 2200, delivery: "PDF file", turnaround: "Delivered within 24h", file: "./downloads/Z1-8-Week-Training-Plan.pdf",
  },
  {
    id: "library", tab: "library", format: "Digital library access", title: "Premium Guide Pack",
    desc: "11 extended guides on top of the 5 free guides on the site, each with steps, a common mistake and a 10-minute drill.",
    priceUsdCents: 3900, delivery: "PDF file", turnaround: "Delivered within 24h", file: "./downloads/Z1-Premium-Guide-Pack.pdf",
  },
  {
    id: "tactics-pro", tab: "tactics", format: "Web app unlock", title: "Tactics Board Pro",
    desc: "Unlocks saving, exporting and unlimited custom formations in the Tactics Board tool below.",
    priceUsdCents: 900, delivery: "Unlocked in your browser", turnaround: "Unlocked within 24h of purchase",
  },
];

// Support contact shown in the tab's footer. Placeholder on the owner's own domain —
// swap src/guides.js's CONTACT_EMAIL for a real inbox before relying on it.
export const CONTACT_EMAIL = "support@fc-zone.com";
