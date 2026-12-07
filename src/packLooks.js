// Visual themes for PackVisual, one per pack.
const GOLD_TEXT = "linear-gradient(180deg, #fffbe6 0%, #ffe07a 38%, #c58a12 52%, #e8c783 70%, #fff3c0 100%)";
const NEON_TEXT = "linear-gradient(180deg, #ffffff 0%, #cdeef2 38%, #7c86c2 54%, #d7cde8 74%, #ffffff 100%)";
const PLAT_TEXT = "linear-gradient(180deg, #ffffff 0%, #eef1f5 36%, #8c95a3 52%, #dfe4ea 70%, #ffffff 100%)";

export const LOOKS = {
  "gold-rare": {
    kicker: "Elite", title: ["Gold", "Rare"], badge: "12 Rare", emblem: "ball", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #fff3b0 0%, #ddb563 22%, #b97d0d 48%, #f2b833 66%, #6b4204 100%)",
    lower: "carbon", lowerTint: "rgba(255,180,60,.5)", crimp: "#7a5208",
    neon: "#d9a649", ray: "#ffd56a", text: GOLD_TEXT, metal: ["#fff6cf", "#e9b531", "#7a4d05", "#ffe38c"], holo: 0.1, glow: "#d6a245",
  },
  "pick-86": {
    kicker: "Player", title: ["Pick", "86+"], badge: "1 of 4", emblem: "star", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #fffbe0 0%, #f6d36b 22%, #0f8f6a 55%, #0b3d30 100%)",
    lower: "carbon", lowerTint: "rgba(25,245,166,.10)", crimp: "#0c5a45",
    neon: "#6cbb95", ray: "#dcc98a", text: GOLD_TEXT, metal: ["#fff6cf", "#e9b531", "#3c5c4c", "#bcdfd1"], holo: 0.2, glow: "#6cbb95",
  },
  "premium-gold": {
    kicker: "Squad", title: ["Premium", "Gold"], badge: "1 Rare", emblem: "star", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #fffbe8 0%, #f1d78a 25%, #a7822e 50%, #e8cd7d 70%, #5f4a1a 100%)",
    lower: "carbon", lowerTint: "rgba(244,212,122,.45)", crimp: "#6c5a2a",
    neon: "#f4e4a6", ray: "#fff2c2", text: GOLD_TEXT, metal: ["#ffffff", "#d7dbe2", "#6b7280", "#f4e4a6"], holo: 0.08, glow: "#f0d27a",
  },
  "bronze": {
    kicker: "Starter", title: ["Bronze"], badge: "12 Items", emblem: "ball", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #ffd9b8 0%, #e08a4c 25%, #8a4518 52%, #d47b3f 70%, #3d1a06 100%)",
    lower: "carbon", lowerTint: "rgba(255,120,40,.08)", crimp: "#5a2a0c",
    neon: "#ff8a3d", ray: "#ffb27a", text: "linear-gradient(180deg,#fff1e6,#ffb27a 40%,#9a4a18 54%,#ffc79a 75%,#fff1e6)", metal: ["#ffe1c8", "#d0783d", "#5a2a0c", "#ffb27a"], holo: 0.07, glow: "#ff7a2a",
  },
  "season-stars": {
    kicker: "Ultimate", title: ["Season", "Stars"], badge: "86+ Star", emblem: "bolt", shape: "diamond",
    main: "radial-gradient(110% 70% at 50% 28%, #a9d9e0 0%, #5a72b0 26%, #453568 56%, #1b1530 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #1c1733, #0f0c1c)", crimp: "#1c0f6b",
    neon: "#6fb3bd", ray: "#cdeef0", text: NEON_TEXT, metal: ["#e6fbff", "#8fc4d6", "#5a4a86", "#dad0ea"], holo: 0.36, glow: "#8a7bbd", bolts: true,
  },
  "matchday": {
    kicker: "Weekly", title: ["Matchday", "Stars"], badge: "1 Star", emblem: "star", shape: "diamond",
    main: "radial-gradient(110% 70% at 50% 28%, #b9ffe6 0%, #5fae8c 26%, #06705a 56%, #021f1a 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #03261f, #010d0b)", crimp: "#04382c",
    neon: "#6cbb95", ray: "#bcdfd1", text: "linear-gradient(180deg,#ffffff,#bcdfd1 38%,#14b886 54%,#c1e3e1 74%,#ffffff)", metal: ["#e6fff6", "#2fd9a0", "#3c5c4c", "#c1e3e1"], holo: 0.26, glow: "#4f8f74",
  },
  "legend-guarantee": {
    kicker: "Guaranteed", title: ["Legend"], badge: "Legend 100%", emblem: "crown", shape: "shield",
    main: "marble", crimp: "#b9bec7",
    lower: "platinum", neon: "#ffc933", ray: "#f2be3a", text: PLAT_TEXT, metal: ["#fffbea", "#f1c94a", "#9a7416", "#fff1b8"], holo: 0.16, glow: "#ffcc33", dark: true,
  },
  "silver": {
    kicker: "Classic", title: ["Silver"], badge: "1 Rare", emblem: "ball", shape: "shield",
    main: "radial-gradient(120% 70% at 30% 20%, #ffffff 0%, #d6dbe3 24%, #7d8796 50%, #c9d0da 70%, #2f3540 100%)",
    lower: "carbon", lowerTint: "rgba(200,210,225,.06)", crimp: "#4b5362",
    neon: "#e2e8f0", ray: "#ffffff", text: PLAT_TEXT, metal: ["#ffffff", "#cfd5de", "#4b5362", "#eef1f5"], holo: 0.09, glow: "#cbd5e1",
  },
  "daily-free": {
    kicker: "Every day", title: ["Daily", "Free"], badge: "Free", emblem: "ball", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #e3f2f3 0%, #6fa3c2 26%, #0b5a8a 56%, #04182a 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #06263d, #020c14)", crimp: "#0b3b5c",
    neon: "#9bc3d6", ray: "#eaf5f6", text: NEON_TEXT, metal: ["#eaf5f6", "#6fa3c2", "#0b3b5c", "#bcdfd1"], holo: 0.2, glow: "#6fa3c2",
  },
  "starter": {
    kicker: "Welcome", title: ["Kick-off"], badge: "-50%", emblem: "star", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #eef1de 0%, #9cbd73 26%, #45512a 56%, #13180a 100%)",
    lower: "carbon", lowerTint: "rgba(163,230,53,.08)", crimp: "#3a4326",
    neon: "#c3d79b", ray: "#eef1de", text: "linear-gradient(180deg,#ffffff,#e6ecd6 38%,#6c8445 54%,#dde6c4 74%,#ffffff)", metal: ["#f7ffe0", "#9cbd73", "#3a4326", "#dde6c4"], holo: 0.16, glow: "#8fa75f",
  },
  "lightning-gold": {
    kicker: "Lightning", title: ["Gold", "Rush"], badge: "84+ Rare", emblem: "bolt", shape: "diamond",
    main: "radial-gradient(110% 70% at 50% 28%, #f1e7c4 0%, #d8bd71 24%, #8a6a35 52%, #1c1200 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #2a1e02, #0c0800)", crimp: "#5a4206",
    neon: "#e6d696", ray: "#f1e7c4", text: GOLD_TEXT, metal: ["#f1e7c4", "#d8bd71", "#5f4626", "#9bc3d6"], holo: 0.2, glow: "#d8bd71", bolts: true,
  },
  "lightning-stars": {
    kicker: "Lightning", title: ["Star", "Rush"], badge: "1 Star", emblem: "bolt", shape: "diamond",
    main: "radial-gradient(110% 70% at 50% 28%, #f0ebf5 0%, #c4b2dd 24%, #6c5a93 52%, #12053a 100%)",
    lower: "hex", lowerBg: "linear-gradient(180deg, #241d38, #120f1c)", crimp: "#473a63",
    neon: "#dad0ea", ray: "#f0ebf5", text: NEON_TEXT, metal: ["#f0ebf5", "#c4b2dd", "#473a63", "#c1e3e1"], holo: 0.33, glow: "#a292c9", bolts: true,
  },
  "milestone": {
    kicker: "Reward", title: ["Mile", "stone"], badge: "84+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #dcebe0 0%, #6fab8c 24%, #3f6e5a 52%, #10180f 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-rare": {
    kicker: "Challenge", title: ["Rare", "84+"], badge: "84+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #dcebe0 0%, #6fab8c 24%, #3f6e5a 52%, #10180f 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-small": {
    kicker: "Challenge", title: ["Small", "Pack"], badge: "75+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #fed7aa 0%, #cd7f32 24%, #7c2d12 52%, #1c0a02 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-rarepack": {
    kicker: "Challenge", title: ["Rare", "Players"], badge: "5 RARE", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #ede3c2 0%, #cfa851 24%, #92400e 52%, #1f1302 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-mega": {
    kicker: "Challenge", title: ["Mega", "Pack"], badge: "84+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #cffafe 0%, #6fb3bd 24%, #6c5a93 52%, #0b0322 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-81": {
    kicker: "Challenge", title: ["81+", "Pick"], badge: "81+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #fef9c3 0%, #dcc98a 24%, #8a6a35 52%, #1a1203 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-85x3": {
    kicker: "Challenge", title: ["85+", "×3"], badge: "85+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #ffedd5 0%, #d98a56 24%, #9a3412 52%, #1c0802 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-reward": {
    kicker: "Challenge", title: ["Squad", "Reward"], badge: "90+", emblem: "crown", shape: "shield",
    main: "radial-gradient(110% 70% at 50% 28%, #f0e4ea 0%, #c998ac 24%, #6a5186 52%, #190f22 100%)",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
};
