// 3D night stadium, drone show, walkout. Everything is procedural: no external models or images.
import * as THREE from "three";
import { EffectComposer } from "./vendor/three/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/three/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/three/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/three/postprocessing/OutputPass.js";
import { ShaderPass } from "./vendor/three/postprocessing/ShaderPass.js";

const rand = (a,b) => a + Math.random()*(b-a);
const TAU = Math.PI*2;

/* ---------------- textures ---------------- */
function glowTex(){
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
  const r = g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,"rgba(255,255,255,1)"); r.addColorStop(.25,"rgba(255,255,255,.75)"); r.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0,0,64,64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function smokeTex(){
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  for (let i=0;i<40;i++){ const x = 64+rand(-28,28), y = 64+rand(-28,28), r = rand(14,40);
    const gr = g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,"rgba(255,255,255,.12)"); gr.addColorStop(1,"rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0,0,128,128); }
  return new THREE.CanvasTexture(c);
}
function pitchTex(){
  const W = 1536, H = 996, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const bands = 18;
  for (let i=0;i<bands;i++){ g.fillStyle = i%2 ? "#1d5a2b" : "#236a33"; g.fillRect(i*W/bands, 0, W/bands+1, H); }
  for (let i=0;i<9000;i++){ g.fillStyle = `rgba(${Math.random()<.5?"0,0,0":"255,255,255"},.035)`; g.fillRect(Math.random()*W, Math.random()*H, 3, 3); }
  const s = W/115, ox = 5*s, oy = 5*s;               // 105x68 pitch inside 115x78 texture
  const X = m => ox + m*s, Y = m => oy + m*s;
  g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = .14*s;
  g.strokeRect(X(0),Y(0),105*s,68*s);
  g.beginPath(); g.moveTo(X(52.5),Y(0)); g.lineTo(X(52.5),Y(68)); g.stroke();
  g.beginPath(); g.arc(X(52.5),Y(34),9.15*s,0,TAU); g.stroke();
  g.fillStyle = "#fff"; g.beginPath(); g.arc(X(52.5),Y(34),.3*s,0,TAU); g.fill();
  for (const side of [0,1]){
    const x0 = side ? X(105) : X(0), d = side ? -1 : 1;
    g.strokeRect(Math.min(x0, x0+d*16.5*s), Y(13.84), 16.5*s, 40.32*s);
    g.strokeRect(Math.min(x0, x0+d*5.5*s), Y(24.84), 5.5*s, 18.32*s);
    g.beginPath(); g.arc(x0+d*11*s, Y(34), .3*s, 0, TAU); g.fill();
    g.beginPath(); g.arc(x0+d*11*s, Y(34), 9.15*s, side ? Math.PI-.93+0 : -.93, side ? Math.PI+.93 : .93); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function lampTex(){
  const c = document.createElement("canvas"); c.width = 128; c.height = 64; const g = c.getContext("2d");
  g.fillStyle = "#0a0d14"; g.fillRect(0,0,128,64);
  for (let y=0;y<4;y++) for (let x=0;x<8;x++){ g.fillStyle = "#fff"; g.fillRect(4+x*15.5, 4+y*15, 12, 11); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------------- rim-light material (backlit silhouettes) ---------------- */
function rimMaterial(base, rim, power=2.4, strength=1.6){
  return new THREE.ShaderMaterial({
    uniforms:{ base:{value:new THREE.Color(base)}, rim:{value:new THREE.Color(rim)}, power:{value:power}, strength:{value:strength}, top:{value:.35} },
    vertexShader:`varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz);
      vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*mv; }`,
    fragmentShader:`uniform vec3 base; uniform vec3 rim; uniform float power; uniform float strength; uniform float top;
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ float f = pow(1.-max(dot(vN,vV),0.), power);
        float up = max(vN.y,0.)*top;
        vec3 c = base*(.6+.4*vN.y) + rim*(f*strength + up*.25);
        gl_FragColor = vec4(c,1.); }`
  });
}

/* ---------------- footballer (stylised mannequin, rim-lit) ---------------- */
function makePlayer(rimColor, kitColor="#0b0e14"){
  const mat = rimMaterial(new THREE.Color(kitColor).multiplyScalar(.6), rimColor, 2.0, 2.2);
  const skin = rimMaterial(new THREE.Color("#0c0a09"), rimColor, 2.0, 2.2);
  const P = new THREE.Group(), root = new THREE.Group(); P.add(root); root.position.y = 1.0;
  const cap = (r,l,m=mat) => new THREE.Mesh(new THREE.CapsuleGeometry(r,l,6,14), m);
  const sph = (r,m=mat) => new THREE.Mesh(new THREE.SphereGeometry(r,20,16), m);
  const pelvis = sph(.15); pelvis.scale.set(1.25,.8,.85); root.add(pelvis);
  const spine = new THREE.Group(); root.add(spine);
  const torso = cap(.16,.30); torso.scale.set(1.38,1,.8); torso.position.y = .32; spine.add(torso);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.05,.06,.12,12), skin); neck.position.y = .69; spine.add(neck);
  const head = sph(.112, skin); head.scale.set(.9,1.12,1); head.position.y = .83; spine.add(head);
  const hair = sph(.116, mat); hair.scale.set(.92,.75,1.02); hair.position.set(0,.88,-.01); spine.add(hair);
  const limb = (parent, x, y, r1, l1, r2, l2, endR, foot) => {
    const j1 = new THREE.Group(); j1.position.set(x,y,0); parent.add(j1);
    const a = cap(r1,l1, foot ? mat : mat); a.position.y = -(l1/2+r1*.6); j1.add(a);
    const j2 = new THREE.Group(); j2.position.y = -(l1+r1*1.2); j1.add(j2);
    const b = cap(r2,l2, foot ? mat : skin); b.position.y = -(l2/2+r2*.6); j2.add(b);
    if (foot){ const f = new THREE.Mesh(new THREE.BoxGeometry(.1,.07,.26), mat); f.position.set(0,-(l2+r2*1.4),.06); j2.add(f); }
    else { const h = sph(endR, skin); h.position.y = -(l2+r2*1.6); j2.add(h); }
    return [j1,j2];
  };
  const [shL, elL] = limb(spine, -.235, .55, .052,.22, .044,.2, .045);
  const [shR, elR] = limb(spine,  .235, .55, .052,.22, .044,.2, .045);
  const [hpL, knL] = limb(root, -.1, -.04, .078,.33, .06,.33, 0, true);
  const [hpR, knR] = limb(root,  .1, -.04, .078,.33, .06,.33, 0, true);
  shL.rotation.z = -.12; shR.rotation.z = .12;
  P.userData = {root, spine, shL, elL, shR, elR, hpL, knL, hpR, knR, mats:[mat,skin]};
  return P;
}
function setRim(P, color){ P.userData.mats.forEach(m => m.uniforms.rim.value.set(color)); }
function walkPose(P, p){
  const u = P.userData, s = Math.sin(p);
  u.hpL.rotation.x = -s*.5; u.hpR.rotation.x = s*.5;
  u.knL.rotation.x = Math.max(0, Math.sin(p+1.6))*.75 + .05; u.knR.rotation.x = Math.max(0, Math.sin(p+1.6+Math.PI))*.75 + .05;
  u.shL.rotation.x = s*.42; u.shR.rotation.x = -s*.42; u.elL.rotation.x = u.elR.rotation.x = -.35;
  u.root.position.y = 1.0 + Math.abs(Math.cos(p))*.035; u.spine.rotation.y = s*.06; u.spine.rotation.x = .04;
}
function setPose(P, name){
  const u = P.userData; walkPose(P, 0);
  Object.assign(u.root.rotation, {x:0,y:0,z:0}); u.root.position.set(0,1,0); u.spine.rotation.set(0,0,0);
  if (name==="kick"){ u.hpR.rotation.x = -1.35; u.knR.rotation.x = .25; u.hpL.rotation.x = .25; u.knL.rotation.x = .35;
    u.shL.rotation.set(.3,0,-1.15); u.shR.rotation.set(-.4,0,.8); u.elL.rotation.x = -.4; u.elR.rotation.x = -.5; u.spine.rotation.x = -.22; u.root.position.y = .96; }
  if (name==="dive"){ u.root.rotation.z = 1.15; u.root.position.set(-.2,1.05,0);
    u.shL.rotation.set(0,0,-2.9); u.shR.rotation.set(0,0,2.7); u.elL.rotation.x = u.elR.rotation.x = 0;
    u.hpL.rotation.set(0,0,-.25); u.hpR.rotation.set(.2,0,.15); u.knL.rotation.x = .5; u.knR.rotation.x = .2; }
  if (name==="juggle"){ u.hpR.rotation.x = -1.25; u.knR.rotation.x = 1.45; u.shL.rotation.set(0,0,-.6); u.shR.rotation.set(0,0,.55); u.elL.rotation.x = u.elR.rotation.x = -.5; }
  if (name==="celebrate"){ u.shL.rotation.set(0,0,-2.55); u.shR.rotation.set(0,0,2.55); u.elL.rotation.x = u.elR.rotation.x = -.15; u.spine.rotation.x = -.18;
    u.hpL.rotation.x = .1; u.hpR.rotation.x = -.15; u.knL.rotation.x = .15; u.knR.rotation.x = .3; }
}
function makeBall(r=.11){
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d");
  g.fillStyle = "#f2f4f7"; g.fillRect(0,0,256,128); g.fillStyle = "#11141a";
  for (let i=0;i<12;i++){ const x = (i%6)*44 + (i>5?22:0), y = i>5 ? 86 : 38; g.beginPath();
    for (let k=0;k<5;k++){ const a = -Math.PI/2 + k*TAU/5; g[k?"lineTo":"moveTo"](x+Math.cos(a)*13, y+Math.sin(a)*13); } g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.SphereGeometry(r,24,18), new THREE.MeshBasicMaterial({map:t}));
}

/* ---------------- snapshots: pack art and card portraits ---------------- */
export function renderSnapshots(packs, rarities){
  const W = 420, H = 560;
  const r = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
  r.setSize(W, H, false); r.setClearColor(0x000000, 0); r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W/H, .1, 50);
  const out = {packs:{}, busts:{}};
  const poses = {ball:"juggle", striker:"kick", keeper:"dive", trophy:"celebrate"};
  for (const pk of packs){
    sc.clear(); const p = makePlayer(pk.glow, "#10131a"); setPose(p, poses[pk.art]); sc.add(p);
    if (pk.art==="striker"){ const b = makeBall(); b.position.set(.12,.62,.62); sc.add(b); }
    if (pk.art==="ball"){ const b = makeBall(); b.position.set(.1,1.02,.32); sc.add(b); }
    if (pk.art==="keeper"){ const b = makeBall(); b.position.set(-1.25,1.95,0); sc.add(b); }
    p.rotation.y = pk.art==="keeper" ? .25 : -.55;
    cam.position.set(0, 1.05, pk.art==="keeper" ? 6.4 : 5.6); cam.lookAt(0, pk.art==="keeper" ? 1.05 : .98, 0);
    r.render(sc, cam); out.packs[pk.id] = r.domElement.toDataURL("image/png");
  }
  r.setSize(300, 300, false); cam.aspect = 1; cam.updateProjectionMatrix();
  for (const [k, R] of Object.entries(rarities)){
    sc.clear(); const p = makePlayer(R.glow, "#0e1117"); setPose(p, "stand"); p.rotation.y = -.3; sc.add(p);
    cam.position.set(0, 1.72, 1.55); cam.lookAt(0, 1.62, 0);
    r.render(sc, cam); out.busts[k] = r.domElement.toDataURL("image/png");
  }
  r.dispose(); r.forceContextLoss();
  return out;
}

/* ================= STADIUM ================= */
export class Stadium {
  constructor(canvas){
    this.canvas = canvas;
    const R = this.renderer = new THREE.WebGLRenderer({canvas, antialias:true});
    R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    R.outputColorSpace = THREE.SRGBColorSpace;
    this.glow = glowTex();
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color(0x02040a); S.fog = new THREE.FogExp2(0x04070f, .0045);
    this.camera = new THREE.PerspectiveCamera(45, 1, .5, 700);
    this.camTarget = new THREE.Vector3(); this.mode = "idle"; this.orbit = 0; this.t = 0;
    this.flood = 1; this.showLevel = 0; this.showColor = new THREE.Color("#ffffff"); this.tunnelLight = 0;
        this.composer = new EffectComposer(R);
    this.composer.addPass(new RenderPass(S, this.camera));
    // Guard: some GPUs produce NaN/Inf pixels; bloom would smear them into a black screen.
    this.composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},
      vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`uniform sampler2D tDiffuse; varying vec2 vUv;
        void main(){ vec4 c = texture2D(tDiffuse, vUv);
          if (any(isnan(c)) || any(isinf(c))) c = vec4(0.,0.,0.,1.);
          gl_FragColor = clamp(c, 0., 16.); }`}));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512,512), .55, .45, .85); this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.build(); this.resize(); addEventListener("resize", () => this.resize());
    // If the browser drops the 3D context, switch to the flat background for good (no on/off flicker).
    canvas.addEventListener("webglcontextlost", () => { this.lost = true; R.setAnimationLoop(null); document.body.classList.add("no3d"); console.warn("PITCHPULL: WebGL context lost, using flat background"); });
    this.useBloom = !/lite/.test(location.hash); try { if (localStorage.getItem("pp_lite")=="1") this.useBloom = false; } catch(e) {}
    this.frames = 0; this.fpsT = 0; this.quality = 2;
    this.clock = new THREE.Clock(); R.setAnimationLoop(() => this.tick());
  }
  resize(){ const w = innerWidth, h = innerHeight; this.renderer.setSize(w,h,false); this.composer.setSize(w,h); this.camera.aspect = w/h; this.camera.updateProjectionMatrix(); }

  build(){
    const S = this.scene;
    this.hemi = new THREE.HemisphereLight(0x9fc3ff, 0x0b1a0f, .9); S.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xe8f2ff, 1.6); this.sun.position.set(30,80,20); S.add(this.sun);
    // pitch + surround
    const sur = new THREE.Mesh(new THREE.PlaneGeometry(140,100), new THREE.MeshStandardMaterial({color:0x173f20, roughness:1}));
    sur.rotation.x = -Math.PI/2; sur.position.y = -.25; S.add(sur);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(115,78), new THREE.MeshStandardMaterial({map:pitchTex(), roughness:.92}));
    pitch.rotation.x = -Math.PI/2; S.add(pitch);
    // stands: oval bowl
    const prof = [[64,0],[64,3.5],[66,3.5],[98,26],[98,30],[103,34],[103,38]].map(([x,y]) => new THREE.Vector2(x,y));
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), new THREE.MeshStandardMaterial({color:0x0b1019, roughness:.9, side:THREE.DoubleSide}));
    bowl.scale.z = .72; S.add(bowl);
    const ad = document.createElement("canvas"); ad.width = 1024; ad.height = 32; const ag = ad.getContext("2d");
    for (let i=0;i<16;i++){ ag.fillStyle = i%2 ? "#0a2a3a" : "#06131d"; ag.fillRect(i*64,0,64,32); ag.fillStyle = "#19f5a6"; ag.font = "bold 18px sans-serif"; ag.fillText("PITCHPULL", i*64+6, 23); }
    const adT = new THREE.CanvasTexture(ad); adT.wrapS = THREE.RepeatWrapping; adT.repeat.x = 4; adT.colorSpace = THREE.SRGBColorSpace;
    this.boards = new THREE.Mesh(new THREE.CylinderGeometry(63.5,63.5,1.1,96,1,true), new THREE.MeshBasicMaterial({map:adT, side:THREE.BackSide, color:0x8899aa}));
    this.boards.scale.z = .72; this.boards.position.y = .9; S.add(this.boards);
    // crowd
    const N = 9000, pos = new Float32Array(N*3), col = new Float32Array(N*3), ph = new Float32Array(N);
    const pal = [[.10,.13,.22],[.2,.08,.1],[.05,.16,.2],[.18,.18,.2],[.25,.2,.12],[.08,.1,.14]];
    for (let i=0;i<N;i++){ const t = Math.random(), a = Math.random()*TAU, r = 66.5+31.5*t, y = 3.9+22*t+.5;
      pos.set([Math.cos(a)*r, y, Math.sin(a)*r*.72], i*3); col.set(pal[i%pal.length], i*3); ph[i] = Math.random()*1000; }
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.BufferAttribute(pos,3)); cg.setAttribute("color", new THREE.BufferAttribute(col,3)); cg.setAttribute("phase", new THREE.BufferAttribute(ph,1));
    this.crowd = new THREE.Points(cg, new THREE.PointsMaterial({size:1.1, map:this.glow, transparent:true, opacity:.7, depthWrite:false, vertexColors:true, sizeAttenuation:true})); S.add(this.crowd);
    this.flashMat = new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
      uniforms:{time:{value:0}, phones:{value:0}, map:{value:this.glow}},
      vertexShader:`attribute float phase; uniform float time; uniform float phones; varying float vA;
        void main(){ float f = pow(max(0., sin(time*1.7+phase)), 60.); f *= step(.95, fract(phase*.731));
          float p = phones*step(.93, fract(phase*.137))*(.35+.25*sin(time*2.+phase));
          vA = max(f, p); vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = mv.z < -1. ? (.6 + 1.6*f + .7*p)*(170./-mv.z) : 0.; gl_Position = projectionMatrix*mv; }`,
      fragmentShader:`uniform sampler2D map; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(1.,.97,.9)*t.rgb, t.a*vA); }`});
    S.add(new THREE.Points(cg, this.flashMat));
    // stars
    const st = new Float32Array(1500*3); for (let i=0;i<1500;i++){ const a = Math.random()*TAU, e = rand(.15,1.4), d = 380; st.set([Math.cos(a)*Math.cos(e)*d, Math.sin(e)*d, Math.sin(a)*Math.cos(e)*d], i*3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(st,3));
    S.add(new THREE.Points(sg, new THREE.PointsMaterial({size:1.1, color:0x8899bb, fog:false})));
    // floodlight towers + volumetric beams
    this.beams = []; this.lamps = [];
    const lampMat = new THREE.MeshBasicMaterial({map:lampTex(), color:0xffffff}); this.lampMat = lampMat;
    for (const a of [.62, Math.PI-.62, Math.PI+.62, TAU-.62]){
      const x = Math.cos(a)*112, z = Math.sin(a)*82;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.6,1,52,8), new THREE.MeshStandardMaterial({color:0x1a1f2a})); pole.position.set(x,26,z); S.add(pole);
      const head = new THREE.Mesh(new THREE.PlaneGeometry(16,8), lampMat); head.position.set(x,54,z); head.lookAt(0,0,0); S.add(head);
      const beam = this.makeBeam(26, Math.hypot(x,54,z)*.95, new THREE.Color(0xdfeeff), .09);
      beam.position.set(x,54,z); beam.lookAt(0,0,0); S.add(beam); this.beams.push(beam);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({map:this.glow, color:0xcfe6ff, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
      spr.scale.set(40,26,1); spr.position.copy(head.position); S.add(spr); this.lamps.push(spr);
    }
    // show spotlights (coloured, sweeping)
    this.spots = [];
    for (let i=0;i<8;i++){
      const a = i/8*TAU + .2, x = Math.cos(a)*90, z = Math.sin(a)*66;
      const b = this.makeBeam(3.5, 95, new THREE.Color(0xffffff), 0); b.position.set(x,30,z); S.add(b);
      this.spots.push({mesh:b, a, base:new THREE.Vector3(x,30,z), ph:Math.random()*10});
    }
    this.spotL = [0,1,2].map(i => { const l = new THREE.SpotLight(0xffffff, 0, 140, .22, .6, 1); l.position.set([-40,0,40][i], 32, 60); S.add(l); S.add(l.target); return l; });
    // tunnel
    const tg = new THREE.Group(); tg.position.set(0,0,43.5); S.add(tg);
    const frameM = new THREE.MeshStandardMaterial({color:0x05070b, roughness:.9});
    const block = new THREE.Mesh(new THREE.BoxGeometry(16,7,4), frameM); block.position.y = 3.5; block.position.z = 1.2; tg.add(block);
    this.tunnelGlow = new THREE.Mesh(new THREE.PlaneGeometry(6,4.2), new THREE.MeshBasicMaterial({color:0xffffff})); this.tunnelGlow.position.set(0,2.1,-.9); this.tunnelGlow.rotation.y = Math.PI; tg.add(this.tunnelGlow);
    this.tunnelGlow.material.color.setScalar(.04);
    const tlab = document.createElement("canvas"); tlab.width = 512; tlab.height = 64; const tl = tlab.getContext("2d");
    tl.fillStyle = "#0d1118"; tl.fillRect(0,0,512,64); tl.fillStyle = "#dfe6f2"; tl.font = "600 34px sans-serif"; tl.textAlign = "center"; tl.fillText("PLAYERS ENTRANCE", 256, 44);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(6,.75), new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(tlab)})); lab.position.set(0,5.1,-.9); lab.rotation.y = Math.PI; tg.add(lab);
    this.tunnelBack = new THREE.PointLight(0xffffff, 0, 30, 1.5); this.tunnelBack.position.set(0,2.4,41.6); S.add(this.tunnelBack);
    // smoke
    const smT = smokeTex(); this.smoke = [];
    for (let i=0;i<46;i++){ const m = new THREE.SpriteMaterial({map:smT, color:0x5d6b80, transparent:true, opacity:0, depthWrite:false});
      const s = new THREE.Sprite(m); const sz = rand(5,10); s.scale.set(sz,sz,1); s.position.set(rand(-9,9), rand(.3,2.5), rand(34,42.5)); s.userData = {v:rand(.15,.4), o:rand(.05,.12)}; S.add(s); this.smoke.push(s); }
    // walkout player
    this.player = makePlayer("#ffffff"); this.player.visible = false; this.player.rotation.y = Math.PI; S.add(this.player);
    // drones
    this.ND = 440; const dp = new Float32Array(this.ND*3), dc = new Float32Array(this.ND*3);
    this.dPos = []; this.dTar = []; this.dCol = []; this.dTc = []; this.dK = [];
    for (let i=0;i<this.ND;i++){ const p = new THREE.Vector3(rand(-30,30), .3, rand(-20,20));
      this.dPos.push(p); this.dTar.push(p.clone()); this.dCol.push(new THREE.Color(0,0,0)); this.dTc.push(new THREE.Color(0,0,0)); this.dK.push(rand(1.1,2.2)); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp,3)); dg.setAttribute("color", new THREE.BufferAttribute(dc,3));
    this.drones = new THREE.Points(dg, new THREE.PointsMaterial({size:1.15, map:this.glow, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}));
    this.drones.frustumCulled = false; S.add(this.drones); this.wave = 0;
    // particles: pyro + fireworks
    this.NP = 4000; const pp = new Float32Array(this.NP*3).fill(-999), pc = new Float32Array(this.NP*3);
    this.pv = new Float32Array(this.NP*3); this.pl = new Float32Array(this.NP); this.pBase = new Float32Array(this.NP*3); this.pi = 0;
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp,3)); pg.setAttribute("color", new THREE.BufferAttribute(pc,3));
    this.parts = new THREE.Points(pg, new THREE.PointsMaterial({size:.5, map:this.glow, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}));
    this.parts.frustumCulled = false; S.add(this.parts); this.pyroOn = false;
  }
  makeBeam(radius, length, color, opacity){
    const g = new THREE.ConeGeometry(radius, length, 40, 1, true); g.translate(0, -length/2, 0); g.rotateX(-Math.PI/2);
    const m = new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide,
      uniforms:{color:{value:color}, opacity:{value:opacity}, len:{value:length}},
      vertexShader:`varying float vD; varying vec3 vN; varying vec3 vV; uniform float len;
        void main(){ vD = clamp(position.z/len,0.,1.); vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader:`uniform vec3 color; uniform float opacity; varying float vD; varying vec3 vN; varying vec3 vV;
        void main(){ float edge = pow(abs(dot(vN,vV)), 1.6); float a = opacity*edge*pow(1.-vD,1.4); gl_FragColor = vec4(color*a, a); }`});
    return new THREE.Mesh(g, m);
  }

  /* ---------- particles ---------- */
  emit(x,y,z, vx,vy,vz, life, color){
    const i = this.pi = (this.pi+1) % this.NP, P = this.parts.geometry.attributes;
    P.position.array.set([x,y,z], i*3); this.pv.set([vx,vy,vz], i*3); this.pl[i] = life; this.pBase.set([color.r,color.g,color.b], i*3);
  }
  firework(color, x=rand(-30,30), y=rand(30,48), z=rand(-30,10), n=220){
    const c = new THREE.Color(color), w = new THREE.Color(1,1,1);
    for (let i=0;i<n;i++){ const u = Math.random()*2-1, a = Math.random()*TAU, s = rand(9,14), q = Math.sqrt(1-u*u);
      this.emit(x,y,z, Math.cos(a)*q*s, u*s, Math.sin(a)*q*s, rand(1.4,2.2), Math.random()<.2 ? w : c); }
  }
  stepParticles(dt){
    const P = this.parts.geometry.attributes, p = P.position.array, c = P.color.array;
    if (this.pyroOn) for (const sx of [-5.5,5.5]) for (let k=0;k<14;k++)
      this.emit(sx+rand(-.2,.2), .2, 38+rand(-.2,.2), rand(-1.2,1.2), rand(11,16), rand(-1.2,1.2), rand(.8,1.3), new THREE.Color().setHSL(rand(.07,.12),1,rand(.55,.8)));
    for (let i=0;i<this.NP;i++){ if (this.pl[i] <= 0) { if (p[i*3+1] > -900){ p[i*3+1] = -999; c[i*3]=c[i*3+1]=c[i*3+2]=0; } continue; }
      this.pl[i] -= dt; this.pv[i*3+1] -= 9.8*dt*.9; for (let k=0;k<3;k++){ this.pv[i*3+k] *= (1-.9*dt); p[i*3+k] += this.pv[i*3+k]*dt; }
      const f = Math.min(1, this.pl[i]); for (let k=0;k<3;k++) c[i*3+k] = this.pBase[i*3+k]*f; }
    P.position.needsUpdate = P.color.needsUpdate = true;
  }

  /* ---------- drone formations ---------- */
  sample(draw, w, h, step=1){
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h);
    const d = g.getImageData(0,0,w,h).data, pts = [];
    for (let y=0;y<h;y+=step) for (let x=0;x<w;x+=step){ const i = (y*w+x)*4; if (d[i+3] > 140) pts.push({x:x/w-.5, y:.5-y/h, c:new THREE.Color(`rgb(${d[i]},${d[i+1]},${d[i+2]})`)}); }
    return pts;
  }
  form(pts, center, width, aspect, colorOverride, mirror){
    const n = this.ND; let list = pts;
    if (list.length > n){ const s = list.length/n; list = Array.from({length:n}, (_,i) => list[Math.floor(i*s)]); }
    const order = [...Array(n).keys()].sort(() => Math.random()-.5);
    this.formation = {center, width, aspect};
    order.forEach((di, k) => {
      if (k < list.length){ const q = list[k]; this.dTar[di].set(center.x + (mirror?-1:1)*q.x*width, center.y + q.y*width/aspect, center.z);
        this.dTc[di].copy(colorOverride || q.c); this.dTar[di].userData = {fx:q.x}; }
      else { this.dTar[di].set(center.x + rand(-.6,.6)*width, center.y + rand(.7,1)*width/aspect*.9, center.z - rand(4,12)); this.dTc[di].setRGB(0,0,0); this.dTar[di].userData = null; }
    });
  }
  async formImage(svg, center, width, gw, gh){
    const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg"`));
    await img.decode().catch(() => {});
    this.form(this.sample((g,w,h) => g.drawImage(img,0,0,w,h), gw, gh), center, width, gw/gh);
  }
  formText(text, color, center, width, mirror=false, font="900 italic 120px 'Barlow Condensed', Impact, sans-serif"){
    const gw = 120, gh = 60;
    const draw = (g,w,h) => { g.font = font.replace("120px", Math.round(h*1.05)+"px"); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
      const m = g.measureText(text).width; if (m > w*.96){ g.font = font.replace("120px", Math.round(h*1.05*w*.96/m)+"px"); } g.fillText(text, w/2, h/2+2); };
    let pts = [], step = 1;
    for (step=1; step<6; step++){ pts = this.sample(draw, gw, gh, step); if (pts.length <= this.ND) break; }
    pts.forEach(p => { p.x += (Math.random()-.5)*.002; });
    this.form(pts, center, width, gw/gh, new THREE.Color(color), mirror);
  }
  launchDrones(){ for (let i=0;i<this.ND;i++){ this.dPos[i].set(rand(-40,40), .4, rand(-26,26)); this.dCol[i].setRGB(.3,.3,.35);
      this.dTar[i].set(this.dPos[i].x*.7, rand(14,30), this.dPos[i].z*.4 - 8); this.dTc[i].setRGB(.8,.85,1); this.dTar[i].userData = null; } this.dronesOn = true; }
  landDrones(){ for (let i=0;i<this.ND;i++){ this.dTar[i].set(rand(-40,40), -3, rand(-26,26)); this.dTc[i].setRGB(0,0,0); } }
  stepDrones(dt){
    const P = this.drones.geometry.attributes, p = P.position.array, c = P.color.array; this.wave += dt;
    for (let i=0;i<this.ND;i++){ const k = 1 - Math.exp(-dt*this.dK[i]*1.6), T = this.dTar[i];
      let tz = T.z; if (T.userData && this.flagWave) tz += Math.sin(T.userData.fx*7 + this.wave*3)*1.4;
      const pos = this.dPos[i]; pos.x += (T.x-pos.x)*k; pos.y += (T.y-pos.y)*k; pos.z += (tz-pos.z)*k;
      this.dCol[i].lerp(this.dTc[i], k*1.2); const tw = .85 + .15*Math.sin(this.wave*6 + i);
      p[i*3] = pos.x; p[i*3+1] = pos.y + Math.sin(this.wave*1.3+i)*.08; p[i*3+2] = pos.z;
      c[i*3] = this.dCol[i].r*tw*1.6; c[i*3+1] = this.dCol[i].g*tw*1.6; c[i*3+2] = this.dCol[i].b*tw*1.6; }
    P.position.needsUpdate = P.color.needsUpdate = true;
  }

  /* ---------- walkout ---------- */
  startWalk(color){ setRim(this.player, color); this.player.visible = true; this.player.position.set(0,0,42.2); this.walking = true; this.walkP = 0; }
  stepWalk(dt){
    if (!this.player.visible) return;
    if (this.walking){ this.walkP += dt*5.2; this.player.position.z -= dt*1.45; walkPose(this.player, this.walkP);
      if (this.player.position.z <= 30.4){ this.walking = false; setPose(this.player, "stand"); } }
  }

  // If post-processing renders a black frame on this GPU, fall back to plain rendering.
  checkBlack(){
    const gl = this.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4); let sum = 0;
    for (const [x,y] of [[.5,.3],[.3,.25],[.7,.35],[.5,.5],[.2,.6],[.8,.6]]){ gl.readPixels(Math.floor(w*x), Math.floor(h*y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); sum += px[0]+px[1]+px[2]; }
    this.blackCheck = sum;
    if (sum < 30){ this.useBloom = false; console.warn("PITCHPULL: post-processing looked black, using plain rendering"); }
  }

  /* ---------- per frame ---------- */
  tick(){
    const dt = Math.min(this.clock.getDelta(), .05); this.t += dt;
    if (this.mode === "idle"){ this.orbit += dt*.03; this.camera.position.set(Math.cos(this.orbit)*95, 34+Math.sin(this.t*.2)*3, Math.sin(this.orbit)*70); this.camTarget.set(0,0,0); }
    this.camera.lookAt(this.camTarget);
    // lighting levels
    const f = this.flood;
    this.hemi.intensity = .12 + .85*f; this.sun.intensity = .05 + 1.6*f;
    this.beams.forEach(b => b.material.uniforms.opacity.value = .09*f);
    this.lamps.forEach(l => l.material.opacity = .15 + .85*f); this.lampMat.color.setScalar(.12 + .88*f);
    this.flashMat.uniforms.time.value = this.t; this.flashMat.uniforms.phones.value = 1 - f;
    this.boards.material.color.setScalar(.25 + .5*f); this.crowd.material.color.setScalar(.12 + .88*f);
    // show spots
    this.spots.forEach((s,i) => { const m = s.mesh.material.uniforms; m.opacity.value = .35*this.showLevel; m.color.value.copy(this.showColor);
      const tx = this.spotFocus ? this.spotFocus.x + Math.sin(this.t*1.3+s.ph)*2 : Math.sin(this.t*.6+s.ph)*30;
      const tz = this.spotFocus ? this.spotFocus.z + Math.cos(this.t*1.1+s.ph)*2 : Math.cos(this.t*.5+s.ph)*20;
      s.mesh.lookAt(tx, this.spotFocus ? this.spotFocus.y : 0, tz); });
    this.spotL.forEach((l,i) => { l.intensity = 500*this.showLevel*(this.spotFocus ? .35 : 1); l.color.copy(this.showColor);
      const tx = this.spotFocus ? this.spotFocus.x : Math.sin(this.t*.7+i*2)*25, tz = this.spotFocus ? this.spotFocus.z : Math.cos(this.t*.6+i*2)*18;
      l.target.position.set(tx, 0, tz); });
    // tunnel + smoke
    this.tunnelGlow.material.color.setScalar(.04 + this.tunnelLight*.75); this.tunnelBack.intensity = 6*this.tunnelLight;
    this.smoke.forEach(s => { s.position.y += s.userData.v*dt*.4; s.position.x += Math.sin(this.t*.3+s.userData.v*20)*dt*.3;
      if (s.position.y > 6){ s.position.y = .5; } s.material.opacity += ((this.smokeOn ? s.userData.o : 0) - s.material.opacity)*dt*.8; });
    if (this.dronesOn) this.stepDrones(dt);
    this.stepWalk(dt); this.stepParticles(dt);
    // adaptive quality: drop resolution, then bloom, if the device struggles
    this.frames++; this.fpsT += this.clock.elapsedTime ? dt : 0;
    if (this.fpsT > 2.5){ const fps = this.frames/this.fpsT; this.frames = 0; this.fpsT = 0;
      if (fps < 40 && this.quality > 0){ this.quality--;
        if (this.quality === 1){ this.renderer.setPixelRatio(1); this.resize(); } else this.useBloom = false; } }
    if (this.useBloom) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    if (this.useBloom && this.mode === "idle" && this.t > 1.5 && !this.checked){ this.checked = true; this.checkBlack(); }
  }
}
