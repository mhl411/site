// Visual themes for PackVisual, one per pack.
const GOLD_TEXT = "#e0c27a";
const NEON_TEXT = "#dfe6ee";
const PLAT_TEXT = "#e6eaef";

export const LOOKS = {
  "gold-rare": {
    kicker: "Elite", title: ["Gold", "Rare"], badge: "12 Rare", emblem: "ball", shape: "shield",
    main: "#a98334",
    lower: "carbon", lowerTint: "rgba(255,180,60,.5)", crimp: "#7a5208",
    neon: "#d9a649", ray: "#ffd56a", text: GOLD_TEXT, metal: ["#fff6cf", "#e9b531", "#7a4d05", "#ffe38c"], holo: 0.1, glow: "#d6a245",
  },
  "pick-86": {
    kicker: "Player", title: ["Pick", "86+"], badge: "1 of 4", emblem: "star", shape: "shield",
    main: "#1f6b55",
    lower: "carbon", lowerTint: "rgba(25,245,166,.10)", crimp: "#0c5a45",
    neon: "#6cbb95", ray: "#dcc98a", text: GOLD_TEXT, metal: ["#fff6cf", "#e9b531", "#3c5c4c", "#bcdfd1"], holo: 0.2, glow: "#6cbb95",
  },
  "premium-gold": {
    kicker: "Squad", title: ["Premium", "Gold"], badge: "1 Rare", emblem: "star", shape: "shield",
    main: "#9c8446",
    lower: "carbon", lowerTint: "rgba(244,212,122,.45)", crimp: "#6c5a2a",
    neon: "#f4e4a6", ray: "#fff2c2", text: GOLD_TEXT, metal: ["#ffffff", "#d7dbe2", "#6b7280", "#f4e4a6"], holo: 0.08, glow: "#f0d27a",
  },
  "bronze": {
    kicker: "Starter", title: ["Bronze"], badge: "12 Items", emblem: "ball", shape: "shield",
    main: "#8a5530",
    lower: "carbon", lowerTint: "rgba(255,120,40,.08)", crimp: "#5a2a0c",
    neon: "#ff8a3d", ray: "#ffb27a", text: "#e8e2d2", metal: ["#ffe1c8", "#d0783d", "#5a2a0c", "#ffb27a"], holo: 0.07, glow: "#ff7a2a",
  },
  "season-stars": {
    kicker: "Ultimate", title: ["Season", "Stars"], badge: "86+ Star", emblem: "bolt", shape: "diamond",
    main: "#3d4a78",
    lower: "hex", lowerBg: "#12151a", crimp: "#1c0f6b",
    neon: "#6fb3bd", ray: "#cdeef0", text: NEON_TEXT, metal: ["#e6fbff", "#8fc4d6", "#5a4a86", "#dad0ea"], holo: 0.36, glow: "#8a7bbd", bolts: true,
  },
  "matchday": {
    kicker: "Weekly", title: ["Matchday", "Stars"], badge: "1 Star", emblem: "star", shape: "diamond",
    main: "#1d6a58",
    lower: "hex", lowerBg: "#12151a", crimp: "#04382c",
    neon: "#6cbb95", ray: "#bcdfd1", text: "#e8e2d2", metal: ["#e6fff6", "#2fd9a0", "#3c5c4c", "#c1e3e1"], holo: 0.26, glow: "#4f8f74",
  },
  "legend-guarantee": {
    kicker: "Guaranteed", title: ["Legend"], badge: "Legend 100%", emblem: "crown", shape: "shield",
    main: "marble", crimp: "#b9bec7",
    lower: "platinum", neon: "#ffc933", ray: "#f2be3a", text: PLAT_TEXT, metal: ["#fffbea", "#f1c94a", "#9a7416", "#fff1b8"], holo: 0.16, glow: "#ffcc33", dark: true,
  },
  "silver": {
    kicker: "Classic", title: ["Silver"], badge: "1 Rare", emblem: "ball", shape: "shield",
    main: "#7d8796",
    lower: "carbon", lowerTint: "rgba(200,210,225,.06)", crimp: "#4b5362",
    neon: "#e2e8f0", ray: "#ffffff", text: PLAT_TEXT, metal: ["#ffffff", "#cfd5de", "#4b5362", "#eef1f5"], holo: 0.09, glow: "#cbd5e1",
  },
  "daily-free": {
    kicker: "Every day", title: ["Daily", "Free"], badge: "Free", emblem: "ball", shape: "shield",
    main: "#235f86",
    lower: "hex", lowerBg: "#12151a", crimp: "#0b3b5c",
    neon: "#9bc3d6", ray: "#eaf5f6", text: NEON_TEXT, metal: ["#eaf5f6", "#6fa3c2", "#0b3b5c", "#bcdfd1"], holo: 0.2, glow: "#6fa3c2",
  },
  "starter": {
    kicker: "Welcome", title: ["Kick-off"], badge: "-50%", emblem: "star", shape: "shield",
    main: "#4f6638",
    lower: "carbon", lowerTint: "rgba(163,230,53,.08)", crimp: "#3a4326",
    neon: "#c3d79b", ray: "#eef1de", text: "#e8e2d2", metal: ["#f7ffe0", "#9cbd73", "#3a4326", "#dde6c4"], holo: 0.16, glow: "#8fa75f",
  },
  "lightning-gold": {
    kicker: "Lightning", title: ["Gold", "Rush"], badge: "84+ Rare", emblem: "bolt", shape: "diamond",
    main: "#7d6a3c",
    lower: "hex", lowerBg: "#12151a", crimp: "#5a4206",
    neon: "#e6d696", ray: "#f1e7c4", text: GOLD_TEXT, metal: ["#f1e7c4", "#d8bd71", "#5f4626", "#9bc3d6"], holo: 0.2, glow: "#d8bd71", bolts: true,
  },
  "lightning-stars": {
    kicker: "Lightning", title: ["Star", "Rush"], badge: "1 Star", emblem: "bolt", shape: "diamond",
    main: "#5b4f80",
    lower: "hex", lowerBg: "#12151a", crimp: "#473a63",
    neon: "#dad0ea", ray: "#f0ebf5", text: NEON_TEXT, metal: ["#f0ebf5", "#c4b2dd", "#473a63", "#c1e3e1"], holo: 0.33, glow: "#a292c9", bolts: true,
  },
  "milestone": {
    kicker: "Reward", title: ["Mile", "stone"], badge: "84+", emblem: "crown", shape: "shield",
    main: "#3f6e5a",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-rare": {
    kicker: "Challenge", title: ["Rare", "84+"], badge: "84+", emblem: "crown", shape: "shield",
    main: "#3f6e5a",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-small": {
    kicker: "Challenge", title: ["Small", "Pack"], badge: "75+", emblem: "crown", shape: "shield",
    main: "#7f4a2a",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-rarepack": {
    kicker: "Challenge", title: ["Rare", "Players"], badge: "5 RARE", emblem: "crown", shape: "shield",
    main: "#8a6a2c",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-mega": {
    kicker: "Challenge", title: ["Mega", "Pack"], badge: "84+", emblem: "crown", shape: "shield",
    main: "#4d5f86",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-81": {
    kicker: "Challenge", title: ["81+", "Pick"], badge: "81+", emblem: "crown", shape: "shield",
    main: "#7d6a3c",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-85x3": {
    kicker: "Challenge", title: ["85+", "×3"], badge: "85+", emblem: "crown", shape: "shield",
    main: "#8a4a2c",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
  "sbc-reward": {
    kicker: "Challenge", title: ["Squad", "Reward"], badge: "90+", emblem: "crown", shape: "shield",
    main: "#5b4a78",
    lower: "carbon", lowerTint: "rgba(251,191,36,.08)", crimp: "#3c5c4c",
    neon: "#cfa851", ray: "#ede3c2", text: GOLD_TEXT, metal: ["#ede3c2", "#cfa851", "#5f4b30", "#c2ddc9"], holo: 0.16, glow: "#4f8f74",
  },
};
