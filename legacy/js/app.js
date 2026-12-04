import { Stadium, renderSnapshots } from "./scene.js";

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = n => Math.round(n).toLocaleString("en-US");
const START_COINS = 50000;
let state; try { state = JSON.parse(localStorage.getItem("pp_state")); } catch(e) {}
if (!state || !Array.isArray(state.club)) state = {coins: START_COINS, club: []};
const save = () => { try { localStorage.setItem("pp_state", JSON.stringify(state)); } catch(e) {} renderHeader(); };

/* ---------- boot: 3D stadium + rendered player images ---------- */
await document.fonts.ready.catch(() => {});
const themeGlow = {bronze:"#ff8a3d", gold:"#ffd23f", premium:"#19f5a6", legend:"#ffb8f0"};
Object.assign(SNAP, renderSnapshots(PACKS.map(p => ({...p, glow: themeGlow[p.theme]})), RARITY));
let stadium;
try { stadium = new Stadium($("#scene")); } catch(e) { document.body.classList.add("no3d"); console.warn(e); }
window.__stadium = stadium;

/* ---------- header ---------- */
const coinView = {v: state.coins};
function renderHeader(){
  gsap.to(coinView, {v: state.coins, duration: .9, ease: "power2.out", onUpdate: () => $("#coins").textContent = fmt(coinView.v)});
  $("#clubCount").textContent = state.club.length;
  $$(".buy").forEach(b => b.disabled = state.coins < +b.dataset.price);
}
const ind = document.createElement("span"); ind.className = "tab-ind"; $(".tabs").prepend(ind);
function moveInd(instant){ const t = $(".tab.active"); gsap.set(ind,{left:0}); gsap.to(ind, {x: t.offsetLeft, width: t.offsetWidth, duration: instant?0:.5, ease: "expo.out"}); }
$$(".tab").forEach(t => t.onclick = () => {
  $$(".tab,.view").forEach(e => e.classList.remove("active"));
  t.classList.add("active"); $("#view-"+t.dataset.view).classList.add("active"); moveInd();
  if (t.dataset.view==="club") renderClub(); else enterStore();
});
addEventListener("resize", () => moveInd(true));
$("#refill").onclick = () => { state.coins += 50000; save(); };

/* ---------- 3D tilt with glare ---------- */
function tilt(zone, target, max=14){
  const rx = gsap.quickTo(target, "rotationX", {duration:.5, ease:"power3.out"}), ry = gsap.quickTo(target, "rotationY", {duration:.5, ease:"power3.out"});
  const move = e => { const r = zone.getBoundingClientRect(), x = (e.clientX-r.left)/r.width, y = (e.clientY-r.top)/r.height;
    ry((x-.5)*max*2); rx(-(y-.5)*max*2); target.style.setProperty("--mx", (x*100)+"%"); target.style.setProperty("--my", (y*100)+"%"); };
  const leave = () => gsap.to(target, {rotationX:0, rotationY:0, duration:1, ease:"elastic.out(1,.4)"});
  zone.addEventListener("pointermove", move); zone.addEventListener("pointerleave", leave);
  return () => { zone.removeEventListener("pointermove", move); zone.removeEventListener("pointerleave", leave); };
}

/* ---------- store ---------- */
const splitWords = t => t.split(" ").map(w => `<span class="word"><span>${w}</span></span>`).join(" ");
const splitChars = t => [...t].map(c => `<span class="ch">${c===" "?"&nbsp;":c}</span>`).join("");
const oddsHTML = pk => Object.entries(pk.odds).map(([r,w]) => `<div class="o" style="--rc:${RARITY[r].glow}"><span>${RARITY[r].label}</span><div class="bar"><i style="width:${Math.max(2,w)}%"></i></div><b>${w}%</b></div>`).join("");
function renderStore(){
  const f = PACKS.find(p => p.tag==="Featured");
  $("#featured").innerHTML = `<div><span class="kicker">Featured pack</span>
      <h1>${splitWords(f.name)}</h1><p>${f.blurb}</p>
      <div class="cta"><button class="buy big" data-pack="${f.id}" data-price="${f.price}"><span class="coin"></span>${fmt(f.price)}</button>
      <span class="odds-inline">Legend 10% · Hero 20% · Matchday Star 30%</span></div></div>
    <div class="pack-slot">${packHTML(f)}</div>`;
  $("#packs").innerHTML = PACKS.map(pk => `<div class="pack-tile t-${pk.theme}">
      <div class="pack-slot">${packHTML(pk)}</div>
      <h3>${pk.name}</h3><div class="meta">${pk.blurb}</div>
      <div class="odds">${oddsHTML(pk)}</div>
      <button class="buy" data-pack="${pk.id}" data-price="${pk.price}"><span class="coin"></span>${fmt(pk.price)}</button>
    </div>`).join("");
  $$(".buy").forEach(b => b.onclick = () => startOpening(PACKS.find(p => p.id===b.dataset.pack)));
  tilt($("#featured .pack-slot"), $("#featured .pack"), 14);
  $$(".pack-tile").forEach(t => tilt(t, t.querySelector(".pack"), 14));
  $$(".pack-slot .pack").forEach((p,i) => gsap.to(p, {y:-8, duration:2.2+i*.2, yoyo:true, repeat:-1, ease:"sine.inOut", delay:i*.3}));
  renderHeader(); enterStore();
}
function enterStore(){
  gsap.fromTo("#featured .word>span", {yPercent:110}, {yPercent:0, duration:1, stagger:.08, ease:"expo.out"});
  gsap.fromTo("#featured .pack", {opacity:0, y:40}, {opacity:1, y:0, duration:1.2, ease:"expo.out", delay:.1});
  gsap.fromTo(".pack-tile", {opacity:0, y:50}, {opacity:1, y:0, duration:.9, stagger:.08, ease:"expo.out", delay:.15});
  gsap.fromTo(".odds .bar i", {scaleX:0, transformOrigin:"0 50%"}, {scaleX:1, duration:1.2, stagger:.03, ease:"power3.out", delay:.4});
}
function renderClub(){
  const sorted = [...state.club].sort((a,b) => b.ovr-a.ovr);
  $("#clubValue").textContent = sorted.length;
  $("#clubGrid").innerHTML = sorted.length ? sorted.map(p =>
    `<div class="club-item">${cardHTML(p,"mini")}<button class="sell" data-id="${p.id}">Quick sell · ${fmt(quickSell(p))}</button></div>`).join("")
    : `<div class="empty">Your club is empty. Open a pack in the store to sign your first players.</div>`;
  gsap.fromTo(".club-item", {opacity:0, y:30}, {opacity:1, y:0, duration:.7, stagger:.03, ease:"expo.out"});
  $$(".club-item").forEach(it => tilt(it, it.querySelector(".card"), 14));
  $$(".sell").forEach(b => b.onclick = () => {
    gsap.to(b.closest(".club-item"), {scale:.5, opacity:0, duration:.35, ease:"back.in(2)", onComplete: () => {
      const i = state.club.findIndex(p => p.id===b.dataset.id);
      state.coins += quickSell(state.club[i]); state.club.splice(i,1); save(); renderClub();
    }});
  });
}

/* ---------- 2D sparks (pack tear) ---------- */
const cv = $("#fx"), ctx = cv.getContext("2d"); let parts = [], fxOn = false;
const DPR = Math.min(devicePixelRatio||1, 2);
const sizeFx = () => { cv.width = innerWidth*DPR; cv.height = innerHeight*DPR; }; addEventListener("resize", sizeFx); sizeFx();
function sparks(color, n=120, power=16){
  for (let i=0;i<n;i++){ const a = Math.random()*Math.PI*2, v = (Math.random()*power+2)*DPR;
    parts.push({x:cv.width/2, y:cv.height/2, vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:1, d:.01+Math.random()*.012, size:(Math.random()*2.2+.6)*DPR, color: Math.random()<.4?"#fff":color}); }
  if (!fxOn){ fxOn = true; requestAnimationFrame(fxLoop); }
}
function fxLoop(){
  ctx.clearRect(0,0,cv.width,cv.height); parts = parts.filter(p => p.life > 0);
  for (const p of parts){ p.life -= p.d; p.vx *= .955; p.vy = p.vy*.955 + .12*DPR; p.x += p.vx; p.y += p.vy;
    ctx.globalAlpha = Math.min(1,p.life*1.5); ctx.fillStyle = p.color; ctx.shadowBlur = 12; ctx.shadowColor = p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,7); ctx.fill(); }
  ctx.shadowBlur = 0;
  if (parts.length) requestAnimationFrame(fxLoop); else { fxOn = false; ctx.clearRect(0,0,cv.width,cv.height); }
}

/* ---------- camera presets ---------- */
const SHOTS = {
  pack:    {pos:[0,7,36],     tgt:[0,6,-20],  fov:45},
  drones:  {pos:[0,4,31],     tgt:[0,20,-8],  fov:45},
  tunnel:  {pos:[0,1.6,33],   tgt:[0,2,50],   fov:42},
  follow:  {pos:[0,1.7,30.5], tgt:[0,1.9,46], fov:42},
  wide:    {pos:[0,2.6,28],   tgt:[0,10,52],  fov:60}
};
function shot(name, dur=2.4, ease="power2.inOut"){
  const s = SHOTS[name], c = stadium.camera; stadium.mode = "cine";
  const tl = gsap.timeline();
  tl.to(c.position, {x:s.pos[0], y:s.pos[1], z:s.pos[2], duration:dur, ease}, 0)
    .to(stadium.camTarget, {x:s.tgt[0], y:s.tgt[1], z:s.tgt[2], duration:dur, ease}, 0)
    .to(c, {fov:s.fov, duration:dur, ease, onUpdate: () => c.updateProjectionMatrix()}, 0);
  return T(tl);
}

/* ---------- opening sequence ---------- */
let run = null;
const T = t => (run && run.tweens.push(t), t);
const done = t => new Promise(res => { t.eventCallback("onComplete", res); run.cancel.push(res); });
function wait(ms){ const r = run; return new Promise(res => { const t = setTimeout(res, ms); r.cancel.push(() => { clearTimeout(t); res(); }); }); }
function waitClick(el){ const r = run; return new Promise(res => { el.addEventListener("click", res, {once:true}); r.cancel.push(res); }); }
const skipped = () => !run || run.skipped;
const stage = $("#stage"), ov = $("#opening");
const flashEl = document.createElement("div"); flashEl.className = "flash"; ov.append(flashEl);
const flash = (o=1, d=.8) => T(gsap.fromTo(flashEl, {opacity:o}, {opacity:0, duration:d, ease:"power2.out"}));
function bloom(scale=60){ const b = document.createElement("div"); b.className = "bloom"; ov.append(b);
  T(gsap.timeline({onComplete:() => b.remove()}).fromTo(b,{scale:0,opacity:1},{scale,duration:.5,ease:"expo.out"}).to(b,{opacity:0,duration:.7},"-=.15")); }
function ring(delay=0, size=40){ const r = document.createElement("div"); r.className = "ring"; ov.append(r);
  T(gsap.fromTo(r,{scale:.2,opacity:1},{scale:size,opacity:0,duration:1.4,delay,ease:"expo.out",onComplete:() => r.remove()})); }
function shake(power=12){ T(gsap.fromTo(stage,{x:0,y:0},{x:`random(-${power},${power})`,y:`random(-${power},${power})`,duration:.05,repeat:9,yoyo:true,ease:"none",onComplete:() => gsap.set(stage,{x:0,y:0})})); }
const splitIn = (sel, delay=0) => T(gsap.fromTo(sel, {opacity:0, y:30, filter:"blur(8px)"}, {opacity:1, y:0, filter:"blur(0px)", duration:.7, stagger:.03, delay, ease:"expo.out"}));
async function caption(label, value, hold=2000){
  $("#caption small").textContent = label; $("#caption b").innerHTML = splitChars(value);
  T(gsap.fromTo("#caption", {opacity:0, x:-30}, {opacity:1, x:0, duration:.6, ease:"expo.out"}));
  T(gsap.fromTo("#caption i", {scaleY:0}, {scaleY:1, duration:.5, ease:"expo.out"}));
  splitIn("#caption .ch", .15);
  await wait(hold); if (skipped()) return;
  await done(T(gsap.to("#caption", {opacity:0, x:20, duration:.4, ease:"power2.in"})));
}

async function startOpening(pack){
  if (state.coins < pack.price || run) return;
  state.coins -= pack.price; save();
  const cards = openPack(pack), best = cards[0], R = RARITY[best.rarity];
  run = {cards, skipped:false, cancel:[], tweens:[]};
  document.body.classList.add("ui-hide"); gsap.to(".shade", {opacity:0, duration:.8});
  ov.classList.remove("hidden"); $("#results").classList.add("hidden");
  $("#walkout").innerHTML = $("#reveal").innerHTML = ""; gsap.set("#caption", {opacity:0});
  gsap.set(ov, {"--glow": themeGlow[pack.theme]}); gsap.set(stage, {scale:1, x:0, y:0});

  // 1. Camera flies down to pitch level; the pack drops in.
  shot("pack", 2.2);
  $("#packStage").innerHTML = `<div class="pwrap"><div class="half top">${packHTML(pack)}</div><div class="half bot">${packHTML(pack)}</div><div class="seam"></div></div><div class="hint">Click the pack to open</div>`;
  const pw = $(".pwrap");
  T(gsap.fromTo(pw, {y:-600, rotationY:-360, rotationX:20, scale:.5, opacity:0}, {y:0, rotationY:0, rotationX:0, scale:1, opacity:1, duration:1.6, delay:.6, ease:"expo.out"}));
  T(gsap.fromTo(".hint", {opacity:0}, {opacity:1, delay:1.8, duration:.6}));
  const idle = T(gsap.to(pw, {y:-12, duration:1.8, yoyo:true, repeat:-1, ease:"sine.inOut", delay:2.2}));
  run.untilt = tilt(ov, pw, 10);
  await waitClick(pw); if (skipped()) return;

  // 2. Charge and tear.
  idle.kill(); run.untilt(); gsap.to(".hint", {opacity:0, duration:.2});
  const charge = T(gsap.timeline());
  charge.to(stage, {scale:1.12, duration:1.8, ease:"power2.in"}, 0)
    .to(pw, {x:"random(-3,3)", rotation:"random(-1,1)", duration:.06, repeat:14, yoyo:true, ease:"none"}, 0)
    .to(pw, {x:"random(-8,8)", y:"random(-5,5)", rotation:"random(-2,2)", duration:.04, repeat:18, yoyo:true, ease:"none"}, .9)
    .to(".seam", {scale:1, duration:1.5, ease:"power2.in"}, .2)
    .to(ov, {"--glow": R.glow, duration:.8}, .8)
    .to(".pwrap .pack", {filter:"brightness(1.5)", duration:1.3}, .4)
    .to(stadium, {flood: R.walkout ? .6 : 1, duration:1.6}, 0);
  await done(charge); if (skipped()) return;
  const tear = T(gsap.timeline());
  tear.to(".half.top", {y:-480, x:-80, rotation:-26, rotationX:50, opacity:0, duration:1, ease:"power3.out"}, 0)
    .to(".half.bot", {y:480, x:70, rotation:20, rotationX:-40, opacity:0, duration:1, ease:"power3.out"}, 0)
    .to(".seam", {scaleY:12, opacity:0, duration:.4}, 0)
    .to(stage, {scale:1, duration:1.2, ease:"expo.out"}, 0);
  bloom(R.walkout?70:40); ring(0, 40); shake(R.walkout?14:7); sparks(R.glow, R.walkout?200:110, R.walkout?18:13);
  await wait(700); $("#packStage").innerHTML = ""; if (skipped()) return;

  if (R.walkout){
    // 3. Blackout. Phone lights in the crowd. Drones take off.
    T(gsap.to(stadium, {flood:.28, duration:1.2, ease:"power2.out"}));
    await wait(900); if (skipped()) return;
    stadium.showColor.set(R.glow); stadium.spotFocus = null;
    T(gsap.to(stadium, {showLevel:1, duration:1.5}));
    stadium.launchDrones(); shot("drones", 3);
    await wait(2600); if (skipped()) return;

    // 4. Drone formations: nation flag → position → club crest.
    const C = {x:0, y:24, z:-12};
    stadium.flagWave = true; await stadium.formImage(flagSVG(best.nation.id, 120), C, 40, 26, 17);
    await wait(1700); if (skipped()) return;
    await caption("Nation", best.nation.n, 2000); if (skipped()) return;
    stadium.flagWave = false; stadium.formText(best.pos, R.glow, C, 34);
    await wait(1600); if (skipped()) return;
    await caption("Position", POS_NAME[best.pos], 1800); if (skipped()) return;
    await stadium.formImage(crestSVG(best.club, 60), {x:0, y:24, z:-12}, 20, 18, 21);
    await wait(1600); if (skipped()) return;
    await caption("Club", best.club.n, 1800); if (skipped()) return;

    // 5. Tunnel: smoke, lights come on, the player walks out of the tunnel, pyro at the mouth.
    stadium.formText(String(best.ovr), R.glow, {x:0, y:27, z:62}, 40, true); stadium.smokeOn = true;
    shot("tunnel", 2.6);
    stadium.spotFocus = {x:0, y:0, z:42};
    T(gsap.to(stadium, {tunnelLight:1, duration:1.6, delay:.8}));
    await wait(2500); if (skipped()) return;
    const gk = best.pos === "GK";
    stadium.startWalk(R.glow, {kit: gk ? "#19f5a6" : best.club.c[0], kit2: best.club.c[1], sock: gk ? "#19f5a6" : best.club.c[0],
      skin: best.look.skin, hair: best.look.hair, hairStyle: best.look.style % 3, gloves: gk});
    shot("follow", 7.5, "sine.inOut");
    T(gsap.to(stadium, {keyLight:1, duration:3, delay:2.5}));
    await wait(4700); if (skipped()) return;
    stadium.pyroOn = true; flash(.2, .6);
    for (let i=0;i<60 && stadium.walking;i++){ await wait(250); if (skipped()) return; }
    await wait(500); if (skipped()) return;
    shot("wide", 3, "power2.inOut");
    await wait(3400); if (skipped()) return;
    stadium.pyroOn = false;
    for (let i=0;i<5;i++) setTimeout(() => stadium.firework(i%2 ? R.glow : "#ffffff", -30+i*15, 34+Math.random()*10, 62+Math.random()*8), i*180);
    flash(.85, 1.1);
  } else {
    for (let i=0;i<3;i++) setTimeout(() => stadium.firework(R.glow, -20+i*20, 22, -20), i*200);
  }

  // 6. The card.
  gsap.set("#reveal", {x: R.walkout && innerWidth > 900 ? innerWidth*.24 : 0});
  $("#reveal").innerHTML = `<div class="cardwrap">${cardHTML(best)}</div>
    <div class="reveal-info"><small>${R.label} · ${best.club.n}</small><b>${splitChars(best.name)}</b></div>
    <button class="btn primary continue">Continue</button>`;
  const cw = $("#reveal .cardwrap"), ovrEl = cw.querySelector(".ovr"); ovrEl.textContent = "0";
  const rise = T(gsap.timeline());
  rise.fromTo(cw, {y:380, rotationY:-540, opacity:0, filter:"brightness(0)"}, {y:0, rotationY:0, opacity:1, duration:1.4, ease:"expo.out"});
  await done(rise); if (skipped()) return;
  ring(0, 30); shake(R.walkout?8:4);
  T(gsap.to(cw, {filter:"brightness(1)", duration:.5}));
  T(gsap.fromTo(cw, {scale:1.15}, {scale:1, duration:1, ease:"elastic.out(1,.45)"}));
  const cnt = {v:0}; T(gsap.to(cnt, {v:best.ovr, duration:1, ease:"power3.out", onUpdate: () => ovrEl.textContent = Math.round(cnt.v)}));
  sparks(R.glow, R.walkout?180:90, 14);
  T(gsap.fromTo("#reveal .reveal-info small", {opacity:0, letterSpacing:"12px"}, {opacity:1, letterSpacing:"4px", duration:1, ease:"expo.out"}));
  splitIn("#reveal .reveal-info .ch", .2);
  T(gsap.to("#reveal .continue", {opacity:1, duration:.5, delay:1}));
  T(gsap.to(cw, {y:-10, duration:2, yoyo:true, repeat:-1, ease:"sine.inOut", delay:1}));
  run.untilt = tilt(ov, cw.querySelector(".card"), 12);
  await waitClick($("#reveal .continue")); if (skipped()) return;
  showResults();
}

function resetScene(){
  stadium.pyroOn = false; stadium.smokeOn = false; stadium.flagWave = false; stadium.spotFocus = null; stadium.walking = false;
  stadium.removePlayer(); stadium.dronesOn = false; stadium.drones.geometry.attributes.color.array.fill(0); stadium.drones.geometry.attributes.color.needsUpdate = true;
  gsap.to(stadium, {flood:1, showLevel:0, tunnelLight:0, keyLight:0, duration:1});
}
function stopRun(){ if (run){ run.tweens.forEach(t => t.kill()); run.untilt && run.untilt(); } gsap.set(stage, {scale:1, x:0, y:0}); gsap.set("#caption", {opacity:0}); }
function showResults(){
  const {cards} = run; stopRun(); resetScene();
  $("#packStage").innerHTML = $("#walkout").innerHTML = $("#reveal").innerHTML = "";
  $("#results").classList.remove("hidden");
  $("#resultsGrid").innerHTML = cards.map(p => cardHTML(p)).join("");
  $("#sellSum").textContent = fmt(cards.reduce((s,p) => s+quickSell(p), 0));
  gsap.fromTo("#results h2", {opacity:0, y:-16}, {opacity:1, y:0, duration:.8, ease:"expo.out"});
  gsap.fromTo("#resultsGrid .card", {opacity:0, y:200, scale:.4, rotationY:180}, {opacity:1, y:0, scale:1, rotationY:0, duration:.9, stagger:.07, ease:"back.out(1.2)"});
  gsap.fromTo("#results .actions", {opacity:0, y:20}, {opacity:1, y:0, delay:.4+cards.length*.07, duration:.6});
  $$("#resultsGrid .card").forEach(c => tilt(c, c, 14));
}
function closeOpening(){
  gsap.to(ov, {opacity:0, duration:.4, onComplete: () => { ov.classList.add("hidden"); gsap.set(ov,{opacity:1}); }});
  stopRun(); resetScene(); run = null; stadium.mode = "idle"; stadium.camera.fov = 45; stadium.camera.updateProjectionMatrix();
  document.body.classList.remove("ui-hide"); gsap.to(".shade", {opacity:1, duration:.8}); renderHeader();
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
const liteBtn = $("#lite");
const syncLite = () => liteBtn.textContent = "Graphics: " + (stadium && stadium.useBloom ? "High" : "Low");
liteBtn.onclick = () => { if (!stadium) return; stadium.useBloom = !stadium.useBloom; stadium.checked = true;
  try { localStorage.setItem("pp_lite", stadium.useBloom ? "0" : "1"); } catch(e) {} syncLite(); };
setTimeout(syncLite, 2500);
gsap.to("#boot", {opacity:0, duration:.8, delay:.3, onComplete: () => $("#boot").remove()});
