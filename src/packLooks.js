// Visual themes for PackVisual, one per pack.
const GOLD_TEXT = "linear-gradient(180deg, #fffbe6 0%, #ffe07a 38%, #c58a12 52%, #ffd65c 70%, #fff3c0 100%)";
const NEON_TEXT = "linear-gradient(180deg, #ffffff 0%, #a5f3ff 38%, #5b6cff 54%, #c4b5fd 74%, #ffffff 100%)";
const PLAT_TEXT = "linear-gradient(180deg, #ffffff 0%, #eef1f5 36%, #8c95a3 52%, #dfe4ea 70%, #ffffff 100%)";

export const LOOKS = {
  "gold-rare": {
    kicker: "Elite", title: ["Gold", "Rare"], badge: "12 Rare", emblem: "ball", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #fff3b0 0%, #f6c443 22%, #b97d0d 48%, #f2b833 66%, #6b4204 100%)",
    lower: "carbon", lowerTint: "rgba(255,170,40,.10)", crimp: "#7a5208",
    neon: "#ffb020", ray: "#ffd56a", text: GOLD_TEXT, metal: ["#fff6cf", "#e9b531", "#7a4d05", "#ffe38c"], holo: .15, glow: "#ffae1a",
  },
  "pick-86": {
    kicker: "Player", title: ["Pick", "86+"], badge: "1 of 4", emblem: "star", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #fffbe0 0%, #f6d36b 22%, #0f8f6a 55%, #0b3d30 100%)",
    lower: "carbon", lowerTint: "rgba(25,245,166,.10)", crimp: "#0c5a45",
    neon: "#19f5a6", ray: "#fde68a", text: GOLD_TEXT, metal: ["#fff6cf", "#e9b531", "#065f46", "#b5ffe6"], holo: .3, glow: "#19f5a6",
  },
  "premium-gold": {
    kicker: "Squad", title: ["Premium", "Gold"], badge: "1 Rare", emblem: "star", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #fffbe8 0%, #f1d78a 25%, #a7822e 50%, #e8cd7d 70%, #5f4a1a 100%)",
    lower: "carbon", lowerTint: "rgba(220,220,230,.06)", crimp: "#6c5a2a",
    neon: "#f4e4a6", ray: "#fff2c2", text: GOLD_TEXT, metal: ["#ffffff", "#d7dbe2", "#6b7280", "#f4e4a6"], holo: .12, glow: "#f0d27a",
  },
  "bronze": {
    kicker: "Starter", title: ["Bronze"], badge: "12 Items", emblem: "ball", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #ffd9b8 0%, #e08a4c 25%, #8a4518 52%, #d47b3f 70%, #3d1a06 100%)",
    lower: "carbon", lowerTint: "rgba(255,120,40,.08)", crimp: "#5a2a0c",
    neon: "#ff8a3d", ray: "#ffb27a", text: "linear-gradient(180deg,#fff1e6,#ffb27a 40%,#9a4a18 54%,#ffc79a 75%,#fff1e6)", metal: ["#ffe1c8", "#d0783d", "#5a2a0c", "#ffb27a"], holo: .1, glow: "#ff7a2a",
  },
  "season-stars": {
    kicker: "Ultimate", title: ["Season", "Stars"], badge: "86+ Star", emblem: "bolt", shape: "diamond",
    main: "radial-gradient(110% 70% at 50% 28%, #6fe7ff 0%, #2f6bff 26%, #3a12a8 56%, #12063f 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #120a45, #070320)", crimp: "#1c0f6b",
    neon: "#22d3ee", ray: "#9ff3ff", text: NEON_TEXT, metal: ["#e6fbff", "#5ad8ff", "#4b2bd6", "#d8b4fe"], holo: .55, glow: "#7c3aed", bolts: true,
  },
  "matchday": {
    kicker: "Weekly", title: ["Matchday", "Stars"], badge: "1 Star", emblem: "star", shape: "diamond",
    main: "radial-gradient(110% 70% at 50% 28%, #b9ffe6 0%, #19d99a 26%, #06705a 56%, #021f1a 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #03261f, #010d0b)", crimp: "#04382c",
    neon: "#19f5a6", ray: "#b5ffe6", text: "linear-gradient(180deg,#ffffff,#b5ffe6 38%,#14b886 54%,#a5f3fc 74%,#ffffff)", metal: ["#e6fff6", "#2fd9a0", "#065f46", "#a5f3fc"], holo: .4, glow: "#10b981",
  },
  "legend-guarantee": {
    kicker: "Guaranteed", title: ["Legend"], badge: "Legend 100%", emblem: "crown", shape: "shield",
    main: "marble", crimp: "#b9bec7",
    lower: "platinum", neon: "#ffc933", ray: "#f2be3a", text: PLAT_TEXT, metal: ["#fffbea", "#f1c94a", "#9a7416", "#fff1b8"], holo: .25, glow: "#ffcc33", dark: true,
  },
  "silver": {
    kicker: "Classic", title: ["Silver"], badge: "1 Rare", emblem: "ball", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #ffffff 0%, #d6dbe3 24%, #7d8796 50%, #c9d0da 70%, #2f3540 100%)",
    lower: "carbon", lowerTint: "rgba(200,210,225,.06)", crimp: "#4b5362",
    neon: "#e2e8f0", ray: "#ffffff", text: PLAT_TEXT, metal: ["#ffffff", "#cfd5de", "#4b5362", "#eef1f5"], holo: .14, glow: "#cbd5e1",
  },
  "daily-free": {
    kicker: "Every day", title: ["Daily", "Free"], badge: "Free", emblem: "ball", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #c9f2ff 0%, #38bdf8 26%, #0b5a8a 56%, #04182a 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #06263d, #020c14)", crimp: "#0b3b5c",
    neon: "#7dd3fc", ray: "#e0f7ff", text: NEON_TEXT, metal: ["#e0f7ff", "#38bdf8", "#0b3b5c", "#b5ffe6"], holo: .3, glow: "#38bdf8",
  },
  "starter": {
    kicker: "Welcome", title: ["Kick-off"], badge: "-50%", emblem: "star", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #f2ffd0 0%, #a3e635 26%, #3f6212 56%, #0f1a04 100%)",
    lower: "carbon", lowerTint: "rgba(163,230,53,.08)", crimp: "#365314",
    neon: "#bef264", ray: "#f2ffd0", text: "linear-gradient(180deg,#ffffff,#ecfccb 38%,#65a30d 54%,#d9f99d 74%,#ffffff)", metal: ["#f7ffe0", "#a3e635", "#365314", "#d9f99d"], holo: .25, glow: "#84cc16",
  },
  "lightning-gold": {
    kicker: "Lightning", title: ["Gold", "Rush"], badge: "84+ Rare", emblem: "bolt", shape: "diamond",
    main: "radial-gradient(110% 70% at 50% 28%, #fff7c2 0%, #facc15 24%, #a16207 52%, #1c1200 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #2a1e02, #0c0800)", crimp: "#5a4206",
    neon: "#fde047", ray: "#fff7c2", text: GOLD_TEXT, metal: ["#fff7c2", "#facc15", "#713f12", "#7dd3fc"], holo: .3, glow: "#facc15", bolts: true,
  },
  "lightning-stars": {
    kicker: "Lightning", title: ["Star", "Rush"], badge: "1 Star", emblem: "bolt", shape: "diamond",
    main: "radial-gradient(110% 70% at 50% 28%, #f3e8ff 0%, #c084fc 24%, #6d28d9 52%, #12053a 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #1e0b4a, #08021c)", crimp: "#3b1a7a",
    neon: "#d8b4fe", ray: "#f3e8ff", text: NEON_TEXT, metal: ["#f3e8ff", "#c084fc", "#3b1a7a", "#a5f3fc"], holo: .5, glow: "#a855f7", bolts: true,
  },
  "milestone": {
    kicker: "Reward", title: ["Mile", "stone"], badge: "84+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #d1fae5 0%, #34d399 24%, #047857 52%, #021a12 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#065f46",
    neon: "#fbbf24", ray: "#fef3c7", text: GOLD_TEXT, metal: ["#fef3c7", "#fbbf24", "#78350f", "#a7f3d0"], holo: .25, glow: "#10b981",
  },
  "sbc-rare": {
    kicker: "Challenge", title: ["Rare", "84+"], badge: "84+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #d1fae5 0%, #34d399 24%, #047857 52%, #021a12 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#065f46",
    neon: "#fbbf24", ray: "#fef3c7", text: GOLD_TEXT, metal: ["#fef3c7", "#fbbf24", "#78350f", "#a7f3d0"], holo: .25, glow: "#10b981",
  },
  "sbc-small": {
    kicker: "Challenge", title: ["Small", "Pack"], badge: "75+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #fed7aa 0%, #cd7f32 24%, #7c2d12 52%, #1c0a02 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#065f46",
    neon: "#fbbf24", ray: "#fef3c7", text: GOLD_TEXT, metal: ["#fef3c7", "#fbbf24", "#78350f", "#a7f3d0"], holo: .25, glow: "#10b981",
  },
  "sbc-rarepack": {
    kicker: "Challenge", title: ["Rare", "Players"], badge: "5 RARE", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #fef3c7 0%, #fbbf24 24%, #92400e 52%, #1f1302 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#065f46",
    neon: "#fbbf24", ray: "#fef3c7", text: GOLD_TEXT, metal: ["#fef3c7", "#fbbf24", "#78350f", "#a7f3d0"], holo: .25, glow: "#10b981",
  },
  "sbc-mega": {
    kicker: "Challenge", title: ["Mega", "Pack"], badge: "84+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #cffafe 0%, #22d3ee 24%, #6d28d9 52%, #0b0322 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#065f46",
    neon: "#fbbf24", ray: "#fef3c7", text: GOLD_TEXT, metal: ["#fef3c7", "#fbbf24", "#78350f", "#a7f3d0"], holo: .25, glow: "#10b981",
  },
  "sbc-81": {
    kicker: "Challenge", title: ["81+", "Pick"], badge: "81+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #fef9c3 0%, #fde68a 24%, #a16207 52%, #1a1203 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#065f46",
    neon: "#fbbf24", ray: "#fef3c7", text: GOLD_TEXT, metal: ["#fef3c7", "#fbbf24", "#78350f", "#a7f3d0"], holo: .25, glow: "#10b981",
  },
  "sbc-85x3": {
    kicker: "Challenge", title: ["85+", "×3"], badge: "85+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #ffedd5 0%, #f97316 24%, #9a3412 52%, #1c0802 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#065f46",
    neon: "#fbbf24", ray: "#fef3c7", text: GOLD_TEXT, metal: ["#fef3c7", "#fbbf24", "#78350f", "#a7f3d0"], holo: .25, glow: "#10b981",
  },
  "sbc-reward": {
    kicker: "Challenge", title: ["Squad", "Reward"], badge: "90+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #fce7f3 0%, #f472b6 24%, #7e22ce 52%, #12031f 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#065f46",
    neon: "#fbbf24", ray: "#fef3c7", text: GOLD_TEXT, metal: ["#fef3c7", "#fbbf24", "#78350f", "#a7f3d0"], holo: .25, glow: "#10b981",
  },
};
