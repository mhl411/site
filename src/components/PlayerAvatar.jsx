import { useId } from "react";

// Vector waist-up portrait, used only as a stand-in when a real player has no photo available.
// Props: skinTone 0-5, hairStyle, hairColor, beard, eyeColor, jerseyPrimaryColor, jerseySecondaryColor,
// pattern (plain | stripes | hoops | sash | halves | pinstripe | chevron), collar (v | crew | polo), pose (crossed | celebrate | turn).

export const SKIN = [
  { b: "#f2c9a8", s: "#cf9673", d: "#a86c4f", l: "#fde6d3", lip: "#c07563" },
  { b: "#e3ae86", s: "#bb8058", d: "#8f5a3a", l: "#f4cdab", lip: "#ad6754" },
  { b: "#c98d60", s: "#9f6741", d: "#774628", l: "#e2ad83", lip: "#8d5040" },
  { b: "#a96c44", s: "#7d4b2c", d: "#5a321b", l: "#c98c62", lip: "#6c3a2a" },
  { b: "#7e4c2e", s: "#58321d", d: "#3d2111", l: "#9d6846", lip: "#4e2a1c" },
  { b: "#5b3421", s: "#3c2115", d: "#28150b", l: "#7b4c33", lip: "#3a1f15" },
];
export const HAIR_COLORS = { black: "#17110e", darkBrown: "#33211a", brown: "#5e3b22", blond: "#c49a55", ginger: "#9a4423", grey: "#8c8782" };
export const HAIR_STYLES = ["buzz", "fade", "curly", "slick", "long", "bun", "mohawk", "bald"];
export const BEARDS = ["none", "stubble", "short", "full", "goatee"];
export const EYES = ["#3b2416", "#5a3a1f", "#6b5a2a", "#3d6a8a", "#4c6b3d"];
export const POSES = ["crossed", "celebrate", "turn"];

// Tapered capsule between two points, used for arms.
function limb(x1, y1, x2, y2, r1, r2) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const a1 = [x1 + nx * r1, y1 + ny * r1], b1 = [x1 - nx * r1, y1 - ny * r1], a2 = [x2 + nx * r2, y2 + ny * r2], b2 = [x2 - nx * r2, y2 - ny * r2];
  const f = v => v.map(n => n.toFixed(1)).join(" ");
  return `M${f(a1)} L${f(a2)} A${r2} ${r2} 0 0 0 ${f(b2)} L${f(b1)} A${r1} ${r1} 0 0 0 ${f(a1)} Z`;
}
const lerp = (a, b, t) => a + (b - a) * t;

export default function PlayerAvatar({
  skinTone = 2, hairStyle = "fade", hairColor = "black", beard = "none", eyeColor = 0,
  jerseyPrimaryColor = "#0e3a8a", jerseySecondaryColor = "#f5c518", pattern = "plain", collar = "v", pose = "crossed",
  rim = null, className = "", style,
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = k => `${uid}${k}`, u = k => `url(#${uid}${k})`;
  const sk = SKIN[skinTone] || SKIN[2], hc = HAIR_COLORS[hairColor] || hairColor, eye = EYES[eyeColor] || EYES[0];
  const c1 = jerseyPrimaryColor, c2 = jerseySecondaryColor;
  const fx = pose === "turn" ? -5 : 0; // features shift for a three-quarter look
  const tilt = pose === "celebrate" ? -4 : pose === "turn" ? 2 : 0;
  const shout = pose === "celebrate";

  // ---- arms per pose
  const arm = (x1, y1, x2, y2, r1, r2, sleeveT = .5, key) => {
    const sx = lerp(x1, x2, sleeveT), sy = lerp(y1, y2, sleeveT);
    return (
      <g key={key}>
        <path d={limb(x1, y1, x2, y2, r1, r2)} fill={u("skinArm")} />
        <path d={limb(x1, y1, x2, y2, r1 * .45, r2 * .45)} fill={sk.l} opacity=".22" transform={`translate(${-r1 * .25} ${-r1 * .15})`} />
        <path d={limb(x1, y1, sx, sy, r1 + 3, lerp(r1, r2, sleeveT) + 3)} fill={c1} />
        <path d={limb(x1, y1, sx, sy, r1 + 3, lerp(r1, r2, sleeveT) + 3)} fill={u("sleeveShade")} />
        {cuff(x1, y1, x2, y2, sx, sy, lerp(r1, r2, sleeveT) + 3)}
      </g>
    );
  };
  // thin band at the end of a sleeve, perpendicular to the arm
  const cuff = (x1, y1, x2, y2, sx, sy, r) => {
    const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L, ux = (x2 - x1) / L * 2.5, uy = (y2 - y1) / L * 2.5;
    return <path d={`M${sx + nx * r - ux} ${sy + ny * r - uy} L${sx - nx * r - ux} ${sy - ny * r - uy}`} stroke={c2} strokeWidth="5" strokeLinecap="round" />;
  };
  const fist = (cx, cy, r, flip = 1, key) => (
    <g key={key}>
      <ellipse cx={cx} cy={cy} rx={r} ry={r * .82} fill={u("skinArm")} />
      <ellipse cx={cx - r * .2 * flip} cy={cy - r * .3} rx={r * .6} ry={r * .35} fill={sk.l} opacity=".35" />
      {[-.45, -.1, .25].map((o, i) => <path key={i} d={`M${cx + o * r * flip} ${cy - r * .55} q ${2 * flip} ${r * .5} 0 ${r}`} stroke={sk.d} strokeWidth="1.4" fill="none" opacity=".55" />)}
      <path d={`M${cx - r * .9} ${cy + r * .2} q ${r * .9} ${r * .7} ${r * 1.8} 0`} stroke={sk.d} strokeWidth="1.6" fill="none" opacity=".45" />
    </g>
  );

  let backArms = [], frontArms = [];
  if (pose === "crossed") {
    backArms = [arm(50, 220, 30, 292, 25, 21, .6, "lu"), arm(250, 220, 270, 294, 25, 21, .6, "ru")];
    frontArms = [
      <path key="lfs" d={limb(30, 296, 226, 266, 21, 16)} fill="#000" opacity=".28" transform="translate(0 7)" />,
      <path key="lf" d={limb(30, 296, 226, 266, 21, 16)} fill={u("skinArm")} />,
      <path key="lfh" d={limb(44, 288, 212, 262, 7, 5)} fill={sk.l} opacity=".25" />,
      fist(234, 262, 16, -1, "lfist"),
      <path key="rfs" d={limb(270, 298, 76, 272, 22, 17)} fill="#000" opacity=".3" transform="translate(0 7)" />,
      <path key="rf" d={limb(270, 298, 76, 272, 22, 17)} fill={u("skinArm")} />,
      <path key="rfh" d={limb(256, 288, 90, 266, 8, 5)} fill={sk.l} opacity=".28" />,
      <path key="vein" d="M232 296 C200 288 170 286 140 282" stroke={sk.d} strokeWidth="1.2" fill="none" opacity=".25" />,
      fist(68, 270, 17, 1, "rfist"),
    ];
  } else if (pose === "celebrate") {
    backArms = [arm(48, 224, 28, 340, 25, 20, .45, "lu")];
    frontArms = [
      <path key="rf" d={limb(268, 142, 248, 64, 19, 15)} fill={u("skinArm")} />,
      <path key="rfh" d={limb(262, 138, 244, 72, 7, 5)} fill={sk.l} opacity=".25" />,
      arm(240, 214, 268, 142, 25, 20, .62, "ru"),
      fist(246, 50, 19, -1, "fist"),
    ];
  } else {
    backArms = [arm(46, 226, 30, 340, 25, 20, .45, "lu"), arm(254, 226, 270, 340, 25, 20, .45, "ru")];
  }

  // ---- hair
  const hairTop = {
    buzz: <path d="M106 98 C102 62 124 46 150 46 C176 46 198 62 194 98 C188 80 176 68 150 66 C124 68 112 80 106 98 Z" fill={hc} opacity=".88" />,
    fade: (<>
      <path d="M106 100 C102 72 112 54 128 46 C122 60 116 76 112 100 Z M194 100 C198 72 188 54 172 46 C178 60 184 76 188 100 Z" fill={hc} opacity=".45" />
      <path d="M110 86 C104 54 126 34 154 34 C182 34 200 54 192 88 C186 72 178 62 166 60 C152 66 128 62 118 70 C113 75 111 80 110 86 Z" fill={hc} />
      <path d="M124 54 C138 42 162 40 178 50" stroke="#fff" strokeOpacity=".14" strokeWidth="3" fill="none" />
    </>),
    curly: (<>
      <path d="M102 104 C92 60 118 30 150 30 C182 30 208 60 198 104 C192 84 180 70 150 70 C120 70 108 84 102 104 Z" fill={hc} />
      {Array.from({ length: 15 }, (_, i) => { const a = Math.PI + (i / 14) * Math.PI, x = 150 + Math.cos(a) * 50, y = 72 + Math.sin(a) * 40; return <circle key={i} cx={x} cy={y} r={11 + (i % 3)} fill={hc} />; })}
      {Array.from({ length: 12 }, (_, i) => { const a = Math.PI * 1.08 + (i / 11) * Math.PI * .84, x = 150 + Math.cos(a) * 44, y = 70 + Math.sin(a) * 33; return <circle key={"h" + i} cx={x} cy={y} r="4" fill="#fff" opacity=".06" />; })}
    </>),
    slick: (<>
      <path d="M106 96 C100 56 128 36 158 38 C186 40 200 62 194 96 C190 78 182 64 160 60 C138 58 118 70 106 96 Z" fill={hc} />
      {[0, 1, 2, 3].map(i => <path key={i} d={`M${118 + i * 14} ${72 - i * 4} C${132 + i * 12} ${52 - i * 2} ${160 + i * 8} ${46} ${182 + i * 2} ${56 + i * 4}`} stroke="#fff" strokeOpacity=".13" strokeWidth="2" fill="none" />)}
    </>),
    long: (<>
      <path d="M108 90 C102 54 126 36 152 36 C180 36 200 56 192 92 C184 72 170 62 150 64 C132 64 118 72 108 90 Z" fill={hc} />
      <path d="M150 38 C150 54 140 66 124 74" stroke="#fff" strokeOpacity=".12" strokeWidth="2" fill="none" />
    </>),
    bun: (<>
      <circle cx="152" cy="32" r="15" fill={hc} /><path d="M140 30 C146 22 160 22 164 30" stroke="#fff" strokeOpacity=".15" strokeWidth="2" fill="none" />
      <path d="M106 96 C100 58 126 40 154 40 C182 40 200 60 194 96 C188 76 176 64 152 62 C130 62 116 74 106 96 Z" fill={hc} />
      {[0, 1, 2].map(i => <path key={i} d={`M${120 + i * 16} ${74 - i * 6} C${136 + i * 10} ${54} ${156} ${44} 154 ${42}`} stroke="#fff" strokeOpacity=".12" strokeWidth="2" fill="none" />)}
    </>),
    mohawk: (<>
      <path d="M106 98 C102 64 124 48 150 48 C176 48 198 64 194 98 C188 80 176 70 150 68 C124 70 112 80 106 98 Z" fill={hc} opacity=".35" />
      <path d="M134 72 C130 50 138 28 152 22 C166 28 172 50 166 72 C158 66 142 66 134 72 Z" fill={hc} />
    </>),
    bald: <path d="M120 62 C134 50 160 48 176 60" stroke="#fff" strokeOpacity=".25" strokeWidth="5" strokeLinecap="round" fill="none" />,
  }[hairStyle];
  const hairBack = hairStyle === "long"
    ? <path d="M104 90 C96 120 98 160 92 186 C110 194 124 186 128 168 L172 168 C176 186 190 194 208 186 C202 160 204 120 196 90 Z" fill={hc} />
    : null;

  // ---- beard
  const beardPath = {
    stubble: { d: "M110 118 C112 142 130 162 150 164 C170 162 188 142 190 118 C186 136 174 148 164 146 C158 152 142 152 136 146 C126 148 114 136 110 118 Z", o: .3 },
    short: { d: "M110 116 C112 144 128 164 150 166 C172 164 188 144 190 116 C186 134 176 146 166 144 C160 152 140 152 134 144 C124 146 114 134 110 116 Z", o: .9 },
    full: { d: "M108 110 C108 150 126 176 150 178 C174 176 192 150 192 110 C188 130 178 144 168 142 C160 152 140 152 132 142 C122 144 112 130 108 110 Z", o: .95 },
    goatee: { d: "M138 148 C140 160 146 166 150 166 C154 166 160 160 162 148 C158 152 142 152 138 148 Z", o: .9 },
  }[beard];
  const moustache = beard !== "none" && beard !== "stubble";

  // ---- jersey pattern (clipped to torso)
  const pat = {
    stripes: [0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={30 + i * 44} y="160" width="20" height="200" fill={c2} />),
    pinstripe: Array.from({ length: 14 }, (_, i) => <rect key={i} x={36 + i * 18} y="160" width="3" height="200" fill={c2} opacity=".6" />),
    hoops: [0, 1, 2, 3].map(i => <rect key={i} x="0" y={214 + i * 40} width="300" height="18" fill={c2} />),
    sash: <path d="M60 190 L104 190 L260 340 L214 340 Z" fill={c2} />,
    halves: <rect x="150" y="160" width="160" height="200" fill={c2} />,
    chevron: <path d="M40 232 L150 290 L260 232 L260 258 L150 316 L40 258 Z" fill={c2} />,
  }[pattern];
  const torso = "M128 176 L150 210 L172 176 C188 184 208 190 228 196 C246 202 258 216 260 238 L252 340 L48 340 L40 238 C42 216 54 202 72 196 C92 190 112 184 128 176 Z";

  return (
    <svg viewBox="0 0 300 340" className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id={id("skin")} cx="42%" cy="38%" r="70%"><stop offset="0" stopColor={sk.l} /><stop offset=".45" stopColor={sk.b} /><stop offset="1" stopColor={sk.s} /></radialGradient>
        <linearGradient id={id("skinArm")} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={sk.l} /><stop offset=".4" stopColor={sk.b} /><stop offset="1" stopColor={sk.s} /></linearGradient>
        <linearGradient id={id("neck")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sk.d} /><stop offset=".55" stopColor={sk.s} /><stop offset="1" stopColor={sk.b} /></linearGradient>
        <linearGradient id={id("side")} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset=".62" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".32" /></linearGradient>
        <linearGradient id={id("torsoH")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".5" /><stop offset=".22" stopColor="#000" stopOpacity="0" /><stop offset=".38" stopColor="#fff" stopOpacity=".14" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset=".8" stopColor="#000" stopOpacity=".18" /><stop offset="1" stopColor="#000" stopOpacity=".6" />
        </linearGradient>
        <linearGradient id={id("torsoV")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".1" /><stop offset=".35" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
        <linearGradient id={id("sleeveShade")} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".45" /><stop offset=".5" stopColor="#fff" stopOpacity=".08" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></linearGradient>
        <radialGradient id={id("cheek")} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={sk.l} stopOpacity=".7" /><stop offset="1" stopColor={sk.l} stopOpacity="0" /></radialGradient>
        <radialGradient id={id("socket")} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={sk.d} stopOpacity=".45" /><stop offset="1" stopColor={sk.d} stopOpacity="0" /></radialGradient>
        <linearGradient id={id("hairG")} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".18" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
        <clipPath id={id("torsoClip")}><path d={torso} /></clipPath>
        <clipPath id={id("headClip")}><path d="M150 50 C178 50 194 70 194 100 C194 116 191 130 186 140 C178 156 166 166 150 168 C134 166 122 156 114 140 C109 130 106 116 106 100 C106 70 122 50 150 50 Z" /></clipPath>
        <linearGradient id={id("fade")} x1="0" y1="0" x2="0" y2="1"><stop offset=".76" stopColor="#fff" /><stop offset=".98" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id={id("vig")} maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="340"><rect width="300" height="340" fill={u("fade")} /></mask>
        {rim && <filter id={id("rim")} x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="d" /><feFlood floodColor={rim} /><feComposite in2="d" operator="in" result="c" /><feGaussianBlur in="c" stdDeviation="2.4" result="g" /><feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge></filter>}
      </defs>

      <g mask={u("vig")}>
        <g filter={rim ? u("rim") : undefined}>
          {hairBack}
          {backArms}
          {/* neck */}
          <path d="M130 140 L128 190 C140 204 160 204 172 190 L170 140 Z" fill={u("neck")} />
          <path d="M136 168 C140 186 146 198 150 204 M164 168 C160 186 154 198 150 204" stroke={sk.d} strokeWidth="2" opacity=".35" fill="none" />
          {/* torso */}
          <path d={torso} fill={c1} />
          <g clipPath={u("torsoClip")}>
            {pat}
            <rect x="0" y="160" width="300" height="180" fill={u("torsoH")} />
            <rect x="0" y="160" width="300" height="180" fill={u("torsoV")} />
            {/* chest and fabric folds */}
            <path d="M82 258 C104 272 136 272 148 258 M152 258 C164 272 196 272 218 258" stroke="#000" strokeOpacity=".1" strokeWidth="3" fill="none" />
            <path d="M90 300 C110 290 128 296 140 310 M170 312 C186 296 204 292 220 300" stroke="#000" strokeOpacity=".14" strokeWidth="4" fill="none" />
            <path d="M88 250 C104 262 128 264 142 254" stroke="#fff" strokeOpacity=".1" strokeWidth="2" fill="none" />
            <path d="M72 198 C70 230 68 260 72 300 M228 198 C230 230 232 260 228 300" stroke="#000" strokeOpacity=".25" strokeWidth="2" fill="none" />
            {/* small badge */}
            <circle cx="196" cy="236" r="9" fill={c2} opacity=".95" /><circle cx="196" cy="236" r="5.5" fill={c1} /><path d="M193 236 l3 -3 l3 3 l-3 3 Z" fill={c2} />
          </g>
          {/* collar */}
          {collar === "v" && <path d="M126 175 L150 211 L174 175" stroke={c2} strokeWidth="7" fill="none" strokeLinejoin="round" />}
          {collar === "crew" && <path d="M126 176 C134 196 166 196 174 176" stroke={c2} strokeWidth="8" fill="none" strokeLinecap="round" />}
          {collar === "polo" && (<>
            <path d="M124 174 L150 206 L176 174" stroke={c2} strokeWidth="5" fill="none" />
            <path d="M122 170 L136 168 L150 206 L128 196 Z M178 170 L164 168 L150 206 L172 196 Z" fill={c2} /><path d="M122 170 L136 168 L150 206 L128 196 Z M178 170 L164 168 L150 206 L172 196 Z" fill="#000" opacity=".12" />
            <circle cx="150" cy="214" r="2" fill={c2} />
          </>)}
          {frontArms}

          {/* head */}
          <g transform={`rotate(${tilt} 150 160)`}>
            <path d="M108 96 C98 90 94 104 98 114 C100 122 106 126 112 122 Z" fill={sk.s} /><path d="M106 104 C102 104 101 110 104 114" stroke={sk.d} strokeWidth="1.6" fill="none" />
            <path d="M192 96 C202 90 206 104 202 114 C200 122 194 126 188 122 Z" fill={sk.s} /><path d="M194 104 C198 104 199 110 196 114" stroke={sk.d} strokeWidth="1.6" fill="none" />
            <path d="M150 50 C178 50 194 70 194 100 C194 116 191 130 186 140 C178 156 166 166 150 168 C134 166 122 156 114 140 C109 130 106 116 106 100 C106 70 122 50 150 50 Z" fill={u("skin")} />
            <g clipPath={u("headClip")}>
              <rect x="100" y="40" width="100" height="140" fill={u("side")} />
              {/* cheekbones & sockets */}
              <ellipse cx={124 + fx} cy="122" rx="14" ry="9" fill={u("cheek")} />
              <ellipse cx={176 + fx} cy="122" rx="12" ry="8" fill={u("cheek")} opacity=".6" />
              <path d={`M${116 + fx} 130 C${122 + fx} 140 ${130 + fx} 146 ${136 + fx} 148 M${184 + fx} 130 C${178 + fx} 140 ${170 + fx} 146 ${164 + fx} 148`} stroke={sk.d} strokeWidth="3" opacity=".18" fill="none" />
              <ellipse cx={132 + fx} cy="102" rx="17" ry="11" fill={u("socket")} /><ellipse cx={168 + fx} cy="102" rx="17" ry="11" fill={u("socket")} />
              <ellipse cx={150} cy="164" rx="22" ry="8" fill={sk.d} opacity=".2" />
              {beardPath && <path d={beardPath.d} transform={`translate(${fx * .4} 0)`} fill={hc} opacity={beardPath.o} />}
              {beardPath && beard !== "stubble" && <path d={beardPath.d} transform={`translate(${fx * .4} 0)`} fill={u("hairG")} />}
              {beard === "stubble" && <path d={`M${136 + fx} 135 C${144 + fx} 132 ${156 + fx} 132 ${164 + fx} 135 L${164 + fx} 138 C${156 + fx} 136 ${144 + fx} 136 ${136 + fx} 138 Z`} fill={hc} opacity=".3" />}
            </g>
            <g transform={`translate(${fx} 0)`}>
              {/* eyes */}
              {[[132, 1], [168, -1]].map(([cx, s]) => (
                <g key={cx}>
                  <path d={`M${cx - 12} 102 C${cx - 8} 96 ${cx + 6} 95 ${cx + 12} ${101 - s}  C${cx + 6} 106 ${cx - 6} 107 ${cx - 12} 102 Z`} fill="#f4eee8" />
                  <circle cx={cx + (pose === "turn" ? -2.5 : 0)} cy="101.5" r="4.9" fill={eye} />
                  <circle cx={cx + (pose === "turn" ? -2.5 : 0)} cy="101.5" r="2.3" fill="#0a0605" />
                  <circle cx={cx + 1.6 + (pose === "turn" ? -2.5 : 0)} cy="99.6" r="1.3" fill="#fff" />
                  <path d={`M${cx - 13} 102 C${cx - 8} 95 ${cx + 6} 94 ${cx + 13} ${100 - s}`} stroke="#1a100b" strokeWidth={shout ? 3 : 2.4} fill="none" strokeLinecap="round" />
                  <path d={`M${cx - 10} 105 C${cx - 4} 108 ${cx + 6} 107 ${cx + 10} 104`} stroke={sk.d} strokeWidth="1" opacity=".5" fill="none" />
                  <path d={`M${cx - 11} 93 C${cx - 4} 90 ${cx + 6} 90 ${cx + 11} 93`} stroke={sk.d} strokeWidth="1.2" opacity=".35" fill="none" />
                </g>
              ))}
              {/* brows */}
              <path d={shout ? "M117 90 C125 86 137 88 146 94 L145 98 C136 93 126 92 118 95 Z" : "M117 91 C125 85 137 85 146 89 L145 93 C136 90 126 90 118 95 Z"} fill={hc === HAIR_COLORS.blond ? "#7a5a2e" : hc} />
              <path d={shout ? "M183 90 C175 86 163 88 154 94 L155 98 C164 93 174 92 182 95 Z" : "M183 91 C175 85 163 85 154 89 L155 93 C164 90 174 90 182 95 Z"} fill={hc === HAIR_COLORS.blond ? "#7a5a2e" : hc} />
              {/* nose */}
              <path d="M148 104 C146 112 143 120 141 126" stroke={sk.d} strokeWidth="2" opacity=".35" fill="none" strokeLinecap="round" />
              <path d="M153 104 C154 112 155 118 156 122" stroke={sk.l} strokeWidth="2.4" opacity=".55" fill="none" strokeLinecap="round" />
              <path d="M139 127 C142 133 158 133 161 127 C158 129 154 128 150 130 C146 128 142 129 139 127 Z" fill={sk.d} opacity=".55" />
              <ellipse cx="144.5" cy="129" rx="2.6" ry="1.5" fill="#1b0f0a" opacity=".6" /><ellipse cx="155.5" cy="129" rx="2.6" ry="1.5" fill="#1b0f0a" opacity=".6" />
              {/* mouth */}
              {moustache && <path d="M134 137 C140 131 160 131 166 137 C160 139 156 137 150 138 C144 137 140 139 134 137 Z" fill={hc} />}
              {shout ? (<>
                <path d="M136 141 C140 136 160 136 164 141 C162 154 156 160 150 160 C144 160 138 154 136 141 Z" fill="#3a0f0c" />
                <path d="M139 141 C144 139 156 139 161 141 L160 144 C154 143 146 143 140 144 Z" fill="#f3eee6" />
                <path d="M143 156 C147 152 153 152 157 156 C154 159 146 159 143 156 Z" fill="#b3473d" />
                <path d="M136 141 C140 136 160 136 164 141" stroke={sk.lip} strokeWidth="2.5" fill="none" />
              </>) : (<>
                <path d="M137 141 C142 138 146 139 150 140 C154 139 158 138 163 141 C157 142 143 142 137 141 Z" fill={sk.lip} />
                <path d="M139 142 C144 148 156 148 161 142 C155 143 145 143 139 142 Z" fill={sk.lip} opacity=".85" />
                <path d="M137 141.4 C144 143 156 143 163 141.4" stroke="#2a120c" strokeWidth="1.3" opacity=".7" fill="none" />
                <path d="M144 145.5 C147 146.5 153 146.5 156 145.5" stroke="#fff" strokeOpacity=".25" strokeWidth="1" fill="none" />
              </>)}
            </g>
            {/* hair */}
            <g>{hairTop}</g>
          </g>
        </g>
      </g>
    </svg>
  );
}

// Stable look for a player, derived from their id so the same player always looks the same.
const hash = str => { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
export function looksFor(p, club) {
  const h = hash(p.pid || p.uid || p.name), pick = (arr, k) => arr[Math.floor(h / k) % arr.length];
  const hairColor = pick(["black", "black", "darkBrown", "darkBrown", "brown", "blond", "ginger", "grey"], 7);
  return {
    skinTone: h % 6, hairStyle: pick(HAIR_STYLES, 11), hairColor, beard: pick(BEARDS, 13), eyeColor: Math.floor(h / 17) % EYES.length,
    pose: p.tier === "legend" || p.tier === "star" ? pick(["celebrate", "crossed"], 19) : pick(POSES, 19),
    jerseyPrimaryColor: club?.c1 || "#333", jerseySecondaryColor: club?.c2 || "#fff", pattern: club?.kit || "plain", collar: club?.collar || "v",
  };
}
