// Data for the "Guides & Coaching" tab: short, practical guides plus a 1-on-1 coaching
// booking catalogue. No game branding — invented coach handles and guide names only.
// Pricing is real USD (shown, never charged here): a tier's checkout is left to whatever
// real payment provider the site owner wires up outside this component.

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

// Invented coach handles — no real people, no club/brand names.
export const COACHES = [
  { id: "nx-ray", nick: "NX_Ray", spec: "Defending & 1v1s", format: "Match recording review", slots: "3 slots this week" },
  { id: "k2-finisher", nick: "K2.Finisher", spec: "Attacking & finishing", format: "Live online session", slots: "Open today" },
  { id: "pressbreaker", nick: "PressBreaker", spec: "Build-up & press resistance", format: "Match recording review", slots: "2 slots left" },
  { id: "setpiece-mo", nick: "SetPiece.Mo", spec: "Set pieces & tactics", format: "Live online session", slots: "5 slots this week" },
];

// Real conditions shown up front, honestly — no promised rank or result, just what's
// actually delivered: duration, language, the tool it runs on, and turnaround time.
export const TIERS = [
  {
    id: "review", format: "Written review", title: "Match recording review",
    desc: "Send a recording, get a written breakdown with timestamps.", priceUsdCents: 2900,
    duration: "No live call", language: "English or Russian, your choice", tool: "Discord (file) + written notes", turnaround: "Delivered within 48h",
  },
  {
    id: "session", format: "1-on-1 Lesson", title: "60-minute session (online)",
    desc: "Live 1-on-1 session with screen share.", priceUsdCents: 5900,
    duration: "60 minutes, live", language: "English or Russian, your choice", tool: "Discord screen share", turnaround: "Scheduled at booking",
  },
  {
    id: "package", format: "Online coaching", title: "4 sessions + a plan",
    desc: "Four sessions plus a short written improvement plan.", priceUsdCents: 19900,
    duration: "4 × 60 minutes, live", language: "English or Russian, your choice", tool: "Discord screen share", turnaround: "Plan delivered after session 1",
  },
];

// Support contact shown in the tab's footer. Placeholder on the owner's own domain —
// swap src/guides.js's CONTACT_EMAIL for a real inbox before relying on it.
export const CONTACT_EMAIL = "support@fc-zone.com";
