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
};
