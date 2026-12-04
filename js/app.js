{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = n => Math.round(n).toLocaleString("en-US");
const START_COINS = 50000;
let state; try { state = JSON.parse(localStorage.getItem("pp_state")); } catch(e) {}
if (!state || !Array.isArray(state.club)) state = {coins: START_COINS, club: []};
const save = () => { try { localStorage.setItem("pp_state", JSON.stringify(state)); } catch(e) {} renderHeader(); };

/* ---------- Header: animated coin counter, sliding tab indicator ---------- */
const coinView = {v: state.coins};
function renderHeader(){
  gsap.to(coinView, {v: state.coins, duration: .9, ease: "power2.out", onUpdate: () => $("#coins").textContent = fmt(coinView.v)});
  $("#clubCount").textContent = state.club.length;
  $$(".buy").forEach(b => b.disabled = state.coins < +b.dataset.price);
}
const ind = document.createElement("span"); ind.className = "tab-ind"; $(".tabs").prepend(ind);
function moveInd(instant){ const t = $(".tab.active"); gsap.to(ind, {x: t.offsetLeft-4, width: t.offsetWidth, duration: instant?0:.55, ease: "expo.out"}); gsap.set(ind,{left:4}); }
$$(".tab").forEach(t => t.onclick = () => {
  $$(".tab,.view").forEach(e => e.classList.remove("active"));
  t.classList.add("active"); const v = $("#view-"+t.dataset.view); v.classList.add("active"); moveInd();
  if (t.dataset.view==="club") renderClub(); else enterStore();
});
addEventListener("resize", () => moveInd(true));
$("#refill").onclick = () => { state.coins += 50000; save(); gsap.fromTo(".wallet",{scale:1.12},{scale:1,duration:.6,ease:"elastic.out(1,.4)"}); };

/* ---------- 3D tilt with glare (pointer-tracked) ---------- */
function tilt(zone, target, max=14){
  const rx = gsap.quickTo(target, "rotationX", {duration:.5, ease:"power3.out"}), ry = gsap.quickTo(target, "rotationY", {duration:.5, ease:"power3.out"});
  zone.addEventListener("pointermove", e => {
    const r = zone.getBoundingClientRect(), x = (e.clientX-r.left)/r.width, y = (e.clientY-r.top)/r.height;
    ry((x-.5)*max*2); rx(-(y-.5)*max*2);
    target.style.setProperty("--mx", (x*100)+"%"); target.style.setProperty("--my", (y*100)+"%");
  });
  zone.addEventListener("pointerleave", () => { gsap.to(target, {rotationX:0, rotationY:0, duration:1.2, ease:"elastic.out(1,.35)"}); });
}

/* ---------- Store ---------- */
const splitWords = t => t.split(" ").map(w => `<span class="word"><span>${w}</span></span>`).join(" ");
const splitChars = t => [...t].map(c => `<span class="ch">${c===" "?"&nbsp;":c}</span>`).join("");
function oddsHTML(pk){
  return Object.entries(pk.odds).map(([r,w]) => `<div class="o" style="--rc:${RARITY[r].glow}"><span>${RARITY[r].label}</span><div class="bar"><i style="width:${Math.max(2,w)}%"></i></div><b>${w}%</b></div>`).join("");
}
function renderStore(){
  const f = PACKS.find(p => p.tag==="Featured");
  $("#featured").innerHTML = `<div class="glowbg"></div>
    <div><span class="kicker">Featured pack · Legends drop</span>
      <h1>${splitWords(f.name)}</h1><p>${f.blurb}</p>
      <div class="cta"><button class="buy big" data-pack="${f.id}" data-price="${f.price}"><span class="coin"></span>${fmt(f.price)}</button>
      <span class="odds-inline">Legend 10% · Hero 20% · Matchday Star 30%</span></div></div>
    <div class="pack-slot">${packHTML(f)}</div>`;
  $("#packs").innerHTML = PACKS.map(pk => `<div class="pack-tile t-${pk.theme}">
      <span class="chip">${pk.tag}</span>
      <div class="pack-slot">${packHTML(pk)}</div>
      <h3>${pk.name}</h3><div class="meta">${pk.blurb}</div>
      <div class="odds">${oddsHTML(pk)}</div>
      <button class="buy" data-pack="${pk.id}" data-price="${pk.price}"><span class="coin"></span>${fmt(pk.price)}</button>
    </div>`).join("");
  $$(".buy").forEach(b => b.onclick = () => startOpening(PACKS.find(p => p.id===b.dataset.pack), b));
  tilt($("#featured .pack-slot"), $("#featured .pack"), 16);
  $$(".pack-tile").forEach(t => tilt(t, t.querySelector(".pack"), 18));
  $$(".pack-slot .pack").forEach((p,i) => gsap.to(p, {y:-10, duration:1.8+i*.2, yoyo:true, repeat:-1, ease:"sine.inOut", delay:i*.3}));
  renderHeader(); enterStore();
}
function enterStore(){
  gsap.fromTo("#featured .word>span", {yPercent:110, rotate:6}, {yPercent:0, rotate:0, duration:1, stagger:.08, ease:"expo.out"});
  gsap.fromTo("#featured .pack", {opacity:0, scale:.6, rotationY:-120}, {opacity:1, scale:1, rotationY:0, duration:1.4, ease:"expo.out", delay:.15});
  gsap.fromTo(".pack-tile", {opacity:0, y:70, rotationX:-12}, {opacity:1, y:0, rotationX:0, duration:1, stagger:.09, ease:"expo.out", delay:.2});
  gsap.fromTo(".odds .bar i", {scaleX:0, transformOrigin:"0 50%"}, {scaleX:1, duration:1.2, stagger:.03, ease:"power3.out", delay:.5});
}
function renderClub(){
  const sorted = [...state.club].sort((a,b) => b.ovr-a.ovr);
  $("#clubValue").textContent = sorted.length;
  $("#clubGrid").innerHTML = sorted.length ? sorted.map(p =>
    `<div class="club-item">${cardHTML(p,"mini")}<button class="sell" data-id="${p.id}">Quick sell · ${fmt(quickSell(p))}</button></div>`).join("")
    : `<div class="empty">Your club is empty. Open a pack in the store to sign your first players.</div>`;
  gsap.fromTo(".club-item", {opacity:0, y:40, rotationY:-60}, {opacity:1, y:0, rotationY:0, duration:.8, stagger:.04, ease:"expo.out"});
  $$(".club-item").forEach(it => tilt(it, it.querySelector(".card"), 16));
  $$(".sell").forEach(b => b.onclick = () => {
    const item = b.closest(".club-item");
    gsap.to(item, {scale:.4, opacity:0, y:-40, rotate:8, duration:.45, ease:"back.in(2)", onComplete: () => {
      const i = state.club.findIndex(p => p.id===b.dataset.id);
      state.coins += quickSell(state.club[i]); state.club.splice(i,1); save(); renderClub();
    }});
  });
}

/* ---------- Crowd: stands with flickering camera flashes ---------- */
const crowd = $("#crowd"), cctx = crowd.getContext("2d"); let crowdBase;
function drawCrowd(){
  crowd.width = innerWidth; crowd.height = Math.round(innerHeight*.24);
  crowdBase = document.createElement("canvas"); crowdBase.width = crowd.width; crowdBase.height = crowd.height;
  const b = crowdBase.getContext("2d"), cols = ["#1d2a44","#22314f","#2b1f3a","#1a3a3a","#3a2a22","#283246"];
  for (let y=4; y<crowd.height; y+=6) for (let x=(y/6%2)*3; x<crowd.width; x+=6){
    b.fillStyle = cols[(x*7+y*13)%cols.length]; b.globalAlpha = .35 + Math.random()*.5; b.fillRect(x, y+Math.random()*2, 3, 3);
  }
}
let lastC = 0;
function crowdLoop(t){
  if (t-lastC > 60){ lastC = t; cctx.clearRect(0,0,crowd.width,crowd.height); cctx.drawImage(crowdBase,0,0);
    for (let i=0;i<6;i++){ const x = Math.random()*crowd.width, y = Math.random()*crowd.height, r = Math.random()*2+1;
      const g = cctx.createRadialGradient(x,y,0,x,y,r*6); g.addColorStop(0,"rgba(255,255,255,.95)"); g.addColorStop(1,"rgba(255,255,255,0)");
      cctx.fillStyle = g; cctx.fillRect(x-r*6,y-r*6,r*12,r*12); } }
  requestAnimationFrame(crowdLoop);
}
drawCrowd(); addEventListener("resize", drawCrowd); requestAnimationFrame(crowdLoop);

/* ---------- FX canvas: sparks, confetti ribbons, embers ---------- */
const cv = $("#fx"), ctx = cv.getContext("2d"); let parts = [], fxOn = false, embers = null;
const DPR = Math.min(devicePixelRatio||1, 2);
function sizeFx(){ cv.width = innerWidth*DPR; cv.height = innerHeight*DPR; }
addEventListener("resize", sizeFx); sizeFx();
function sparks(color, n=120, power=16){
  const cx = cv.width/2, cy = cv.height/2;
  for (let i=0;i<n;i++){ const a = Math.random()*Math.PI*2, v = (Math.random()*power+2)*DPR;
    parts.push({t:"s", x:cx, y:cy, vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:1, d:.008+Math.random()*.012, size:(Math.random()*2.5+.8)*DPR, color: Math.random()<.35?"#fff":color}); }
  startFx();
}
function confetti(colors, n=140){
  for (let i=0;i<n;i++){ const left = i%2===0;
    parts.push({t:"c", x: left ? -10 : cv.width+10, y: cv.height*(.55+Math.random()*.4), vx:(left?1:-1)*(8+Math.random()*14)*DPR, vy:-(10+Math.random()*16)*DPR,
      life:1, d:.004+Math.random()*.004, w:(6+Math.random()*6)*DPR, h:(3+Math.random()*4)*DPR, rot:Math.random()*6, vr:(Math.random()-.5)*.4, ph:Math.random()*6, color: colors[i%colors.length]}); }
  startFx();
}
function startFx(){ if (!fxOn){ fxOn = true; requestAnimationFrame(fxLoop); } }
function fxLoop(){
  ctx.clearRect(0,0,cv.width,cv.height);
  if (embers) for (let i=0;i<2;i++) parts.push({t:"e", x:Math.random()*cv.width, y:cv.height+10, vx:(Math.random()-.5)*.6*DPR, vy:-(1+Math.random()*2.5)*DPR, life:1, d:.004, size:(Math.random()*2+.6)*DPR, color:embers});
  parts = parts.filter(p => p.life > 0);
  for (const p of parts){
    p.life -= p.d; ctx.globalAlpha = Math.min(1, p.life*1.5);
    if (p.t==="c"){ p.vy += .35*DPR; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.ph += .2;
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.ph)); ctx.fillStyle = p.color; ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h); ctx.restore(); continue; }
    if (p.t==="s"){ p.vx *= .955; p.vy = p.vy*.955 + .12*DPR; }
    p.x += p.vx; p.y += p.vy;
    ctx.fillStyle = p.color; ctx.shadowBlur = 14; ctx.shadowColor = p.color;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,7); ctx.fill(); ctx.shadowBlur = 0;
  }
  if (parts.length || embers) requestAnimationFrame(fxLoop); else { fxOn = false; ctx.clearRect(0,0,cv.width,cv.height); }
}

/* ---------- Opening sequence ---------- */
let run = null;
const T = t => (run && run.tweens.push(t), t);
const done = t => new Promise(res => { t.eventCallback("onComplete", res); run.cancel.push(res); });
function wait(ms){ const r = run; return new Promise(res => { const t = setTimeout(res, ms); r.cancel.push(() => { clearTimeout(t); res(); }); }); }
function waitClick(el){ const r = run; return new Promise(res => { el.addEventListener("click", res, {once:true}); r.cancel.push(res); }); }
const skipped = () => !run || run.skipped;
const stage = $("#stage"), ov = $("#opening");

function bloom(scale=60){ const b = document.createElement("div"); b.className = "bloom"; ov.append(b);
  T(gsap.timeline({onComplete:() => b.remove()}).fromTo(b,{scale:0,opacity:1},{scale,duration:.5,ease:"expo.out"}).to(b,{opacity:0,duration:.7},"-=.15")); }
function ring(delay=0, size=40){ const r = document.createElement("div"); r.className = "ring"; ov.append(r);
  T(gsap.fromTo(r,{scale:.2,opacity:1},{scale:size,opacity:0,duration:1.4,delay,ease:"expo.out",onComplete:() => r.remove()})); }
function shake(power=14){ T(gsap.fromTo(stage,{x:0,y:0},{x:`random(-${power},${power})`,y:`random(-${power},${power})`,duration:.05,repeat:9,yoyo:true,ease:"none",onComplete:() => gsap.set(stage,{x:0,y:0})})); }
function animateSplit(el, delay=0){
  return T(gsap.fromTo(el.querySelectorAll(".ch"), {opacity:0, y:50, rotationX:-90, filter:"blur(10px)"},
    {opacity:1, y:0, rotationX:0, filter:"blur(0px)", duration:.8, stagger:.035, delay, ease:"expo.out"}));
}

async function startOpening(pack, btn){
  if (state.coins < pack.price || run) return;
  state.coins -= pack.price; save();
  const cards = openPack(pack), best = cards[0], R = RARITY[best.rarity];
  run = {cards, skipped:false, cancel:[], tweens:[]};
  if (btn) gsap.fromTo(btn,{scale:.94},{scale:1,duration:.5,ease:"elastic.out(1,.4)"});

  ov.classList.remove("hidden"); $("#results").classList.add("hidden");
  $("#walkout").innerHTML = $("#reveal").innerHTML = $("#bigword").textContent = "";
  const packGlow = getComputedStyle($(`.t-${pack.theme}`)).getPropertyValue("--glow").trim();
  gsap.set(ov, {"--glow": packGlow}); gsap.set([".rays",".spot","#bigword"], {opacity:0}); gsap.set(stage, {scale:1, x:0, y:0});
  T(gsap.fromTo(".op-bg", {opacity:0}, {opacity:1, duration:.5}));

  // 1. Pack drops in with a 3D spin, then floats; it follows the pointer.
  $("#packStage").innerHTML = `<div class="pwrap"><div class="half top">${packHTML(pack)}</div><div class="half bot">${packHTML(pack)}</div><div class="seam"></div></div><div class="hint">Tap the pack to open</div>`;
  const pw = $(".pwrap");
  T(gsap.fromTo(pw, {y:-520, rotationY:-540, rotationX:25, scale:.4, opacity:0}, {y:0, rotationY:0, rotationX:0, scale:1, opacity:1, duration:1.5, ease:"expo.out"}));
  T(gsap.fromTo(".hint", {opacity:0, y:10}, {opacity:1, y:0, delay:1.1, duration:.5}));
  const idle = T(gsap.to(pw, {y:-14, duration:1.7, yoyo:true, repeat:-1, ease:"sine.inOut", delay:1.5}));
  tilt(ov, pw, 12);
  await waitClick(pw); if (skipped()) return;

  // 2. Charge: camera push-in, shake builds, light seam spreads, glow turns to the best card's colour.
  idle.kill(); gsap.to(".hint", {opacity:0, duration:.2});
  const charge = T(gsap.timeline());
  charge.to(stage, {scale:1.14, duration:2, ease:"power2.in"}, 0)
    .to(pw, {x:"random(-3,3)", rotation:"random(-1,1)", duration:.06, repeat:16, yoyo:true, ease:"none"}, 0)
    .to(pw, {x:"random(-8,8)", y:"random(-5,5)", rotation:"random(-2.5,2.5)", duration:.04, repeat:20, yoyo:true, ease:"none"}, 1)
    .to(".seam", {scale:1, duration:1.6, ease:"power2.in"}, .3)
    .to(".rays", {opacity:.5, duration:1.2}, .6)
    .to(ov, {"--glow": R.glow, duration:.8}, .9)
    .to(".pwrap .pack", {filter:"brightness(1.6)", duration:1.4}, .5);
  await done(charge); if (skipped()) return;

  // 3. Tear: halves fly apart, bloom, shockwave rings, sparks, screen shake.
  const tear = T(gsap.timeline());
  tear.to(".half.top", {y:-460, x:-80, rotation:-28, rotationX:50, opacity:0, duration:1, ease:"power3.out"}, 0)
    .to(".half.bot", {y:460, x:70, rotation:22, rotationX:-40, opacity:0, duration:1, ease:"power3.out"}, 0)
    .to(".seam", {scaleY:12, opacity:0, duration:.4}, 0)
    .to(stage, {scale:1, duration:1.2, ease:"expo.out"}, 0);
  bloom(R.walkout?80:45); ring(0, 40); ring(.12, 30); shake(R.walkout?16:8);
  sparks(R.glow, R.walkout?240:110, R.walkout?20:13);
  await wait(650); $("#packStage").innerHTML = ""; if (skipped()) return;

  // 4. Walkout for rare cards: nation → position → club.
  if (R.walkout){
    embers = R.glow; startFx();
    T(gsap.to(".rays", {opacity:1, duration:1}));
    T(gsap.fromTo(".s1", {rotation:-35, opacity:0}, {rotation:15, opacity:.55, duration:2.4, yoyo:true, repeat:-1, ease:"sine.inOut"}));
    T(gsap.fromTo(".s2", {rotation:35, opacity:0}, {rotation:-15, opacity:.55, duration:2.4, yoyo:true, repeat:-1, ease:"sine.inOut", delay:.3}));
    const steps = [
      {word: best.nation.n, big: `<div class="glass">${flagSVG(best.nation.id,130)}</div>`, title: best.nation.n, sub:"Nation"},
      {word: best.pos, big: `<div class="glass"><span class="posbig">${best.pos}</span></div>`, title: POS_NAME[best.pos], sub:"Position"},
      {word: best.club.s, big: `<div class="glass">${crestSVG(best.club,110)}</div>`, title: best.club.n, sub:"Club"}
    ];
    for (const s of steps){
      $("#bigword").textContent = s.word;
      $("#walkout").innerHTML = `<div class="teaser">${s.big}<div class="split">${splitChars(s.title)}</div><div class="sub">${s.sub}</div></div>`;
      T(gsap.fromTo("#bigword", {opacity:0, xPercent:12, scale:1.1}, {opacity:1, xPercent:-12, scale:1, duration:2.4, ease:"none"}));
      T(gsap.fromTo("#walkout .glass", {opacity:0, scale:.3, rotationY:-200, filter:"blur(24px)"}, {opacity:1, scale:1, rotationY:0, filter:"blur(0px)", duration:1.1, ease:"expo.out"}));
      T(gsap.fromTo("#walkout .glass", {y:0}, {y:-8, duration:1, yoyo:true, repeat:-1, ease:"sine.inOut", delay:1.1}));
      ring(.15, 22); animateSplit($("#walkout .split"), .3);
      T(gsap.fromTo("#walkout .sub", {opacity:0, letterSpacing:"14px"}, {opacity:1, letterSpacing:"3px", duration:1, delay:.6, ease:"expo.out"}));
      await wait(1900); if (skipped()) return;
      gsap.killTweensOf("#bigword");
      const out = T(gsap.to(["#walkout .teaser", "#bigword"], {opacity:0, y:-50, scale:1.15, filter:"blur(14px)", duration:.5, ease:"power2.in"}));
      await done(out); if (skipped()) return;
      gsap.set("#bigword", {y:0, filter:"none"});
    }
    $("#walkout").innerHTML = "";
  }

  // 5. Card: rises as a silhouette, then lights up with a flash; rating counts up.
  $("#reveal").innerHTML = `<div class="cardwrap">${cardHTML(best)}</div>
    <div class="rar-label split">${splitChars(R.label)}</div>
    <button class="btn primary continue">Continue</button>`;
  const cw = $("#reveal .cardwrap"), ovrEl = cw.querySelector(".ovr");
  ovrEl.textContent = "0";
  const rise = T(gsap.timeline());
  rise.fromTo(cw, {y:420, rotationY: R.walkout?-720:-180, opacity:0, filter:"brightness(0)"}, {y:0, rotationY:0, opacity:1, duration: R.walkout?1.6:1, ease:"expo.out"});
  await done(rise); if (skipped()) return;
  if (R.walkout) await wait(450); if (skipped()) return;
  bloom(30); ring(0, 30); shake(R.walkout?10:5);
  T(gsap.to(cw, {filter:"brightness(1)", duration:.5, ease:"power2.out"}));
  T(gsap.fromTo(cw, {scale:1.18}, {scale:1, duration:1, ease:"elastic.out(1,.45)"}));
  const cnt = {v:0}; T(gsap.to(cnt, {v:best.ovr, duration:1, ease:"power3.out", onUpdate: () => ovrEl.textContent = Math.round(cnt.v)}));
  sparks(R.glow, R.walkout?220:100, R.walkout?18:12);
  if (R.walkout) confetti([R.glow, R.color, "#ffffff", "#19f5a6"], 180);
  if (best.rarity==="legend" || best.rarity==="hero"){ await wait(250); sparks("#ffffff", 160, 22); ring(0, 45); }
  animateSplit($("#reveal .rar-label"), .3);
  T(gsap.to("#reveal .continue", {opacity:1, duration:.5, delay:1}));
  T(gsap.to(cw, {y:-12, duration:1.8, yoyo:true, repeat:-1, ease:"sine.inOut", delay:1}));
  tilt(ov, cw.querySelector(".card"), 14);
  await waitClick($("#reveal .continue")); if (skipped()) return;
  showResults();
}

function stopFx(){ run && run.tweens.forEach(t => t.kill()); embers = null; gsap.set([".rays",".spot","#bigword"], {opacity:0}); gsap.set(stage, {scale:1, x:0, y:0}); }
function showResults(){
  const {cards} = run; stopFx();
  $("#packStage").innerHTML = $("#walkout").innerHTML = $("#reveal").innerHTML = "";
  $("#results").classList.remove("hidden");
  $("#resultsGrid").innerHTML = cards.map(p => cardHTML(p)).join("");
  $("#sellSum").textContent = fmt(cards.reduce((s,p) => s+quickSell(p), 0));
  gsap.fromTo("#results h2", {opacity:0, y:-20, letterSpacing:"20px"}, {opacity:1, y:0, letterSpacing:"0px", duration:.9, ease:"expo.out"});
  gsap.fromTo("#resultsGrid .card", {opacity:0, y:240, scale:.3, rotationY:180, rotationZ:"random(-20,20)"},
    {opacity:1, y:0, scale:1, rotationY:0, rotationZ:0, duration:1, stagger:.08, ease:"back.out(1.3)"});
  gsap.fromTo("#results .actions", {opacity:0, y:20}, {opacity:1, y:0, delay:.4+cards.length*.08, duration:.6});
  $$("#resultsGrid .card").forEach(c => tilt(c, c, 16));
}
function closeOpening(){
  gsap.to(ov, {opacity:0, duration:.35, onComplete: () => { ov.classList.add("hidden"); gsap.set(ov,{opacity:1}); }});
  stopFx(); run = null; renderHeader();
}
$("#skip").onclick = () => {
  if (!run) return;
  if ($("#results").classList.contains("hidden")){ run.skipped = true; run.cancel.forEach(f => f()); showResults(); }
  else keepAll();
};
function keepAll(){ state.club.push(...run.cards); save(); closeOpening(); }
$("#keepAll").onclick = keepAll;
$("#sellAll").onclick = () => { state.coins += run.cards.reduce((s,p) => s+quickSell(p), 0); save(); closeOpening(); };

renderStore(); moveInd(true);
window.__pp = {state, openPackOverride: null};
}
