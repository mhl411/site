// Small synthesized sound kit (Web Audio API, no audio files). Everything is created on demand
// from a user gesture, and nothing plays while muted.
import { useEffect, useState } from "react";

let ctx = null, master = null, noiseBuf = null;
let muted = (() => { try { return localStorage.getItem("pp_sound") === "off"; } catch { return false; } })();
const subs = new Set();

function ac() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = .55; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
const env = (g, t, a, peak, decay) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + decay); };
function tone({ type = "sine", f, f2, at = 0, a = .005, peak = .5, decay = .2, dest }) {
  const c = ac(); if (!c) return; const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + decay);
  env(g, t, a, peak, decay); o.connect(g).connect(dest || master); o.start(t); o.stop(t + a + decay + .05);
  return o;
}
function noise({ at = 0, a = .003, peak = .4, decay = .12, filter = "bandpass", freq = 1200, q = 1, f2 }) {
  const c = ac(); if (!c) return; const t = c.currentTime + at;
  const s = c.createBufferSource(), bq = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; bq.type = filter; bq.frequency.setValueAtTime(freq, t); bq.Q.value = q;
  if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + a + decay);
  env(g, t, a, peak, decay); s.connect(bq).connect(g).connect(master); s.start(t, Math.random() * .5); s.stop(t + a + decay + .05);
}

export const sfx = {
  // boot on ball: low thump + leather slap
  kick(power = .6) { tone({ f: 160 + power * 60, f2: 45, peak: .9, decay: .18 }); noise({ freq: 2500, q: .7, peak: .35 + power * .25, decay: .05 }); },
  // ball ringing off the metal post / crossbar
  post() { [1180, 2390, 3540, 5010].forEach((f, i) => tone({ type: "sine", f, peak: .32 / (i + 1), a: .002, decay: 1.1 - i * .2 })); noise({ freq: 4000, q: 2, peak: .25, decay: .04 }); },
  // plinko peg tick, pitch varies with the row
  peg(row = 0) { tone({ type: "triangle", f: 900 + row * 70 + Math.random() * 60, peak: .18, decay: .07 }); },
  // ball dropping into a pocket
  pocket(big) { tone({ type: "sine", f: big ? 523 : 330, f2: big ? 1046 : 300, peak: .3, decay: .25 }); },
  // referee whistle (two short trills) for a win
  whistle() {
    const c = ac(); if (!c) return;
    [0, .32].forEach((at, k) => {
      const t = c.currentTime + at, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
      o.type = "sine"; o.frequency.value = 2650 + k * 120; lfo.frequency.value = 32; lg.gain.value = 140;
      lfo.connect(lg).connect(o.frequency); env(g, t, .02, .22, k ? .5 : .22);
      o.connect(g).connect(master); o.start(t); lfo.start(t); o.stop(t + .8); lfo.stop(t + .8);
      noise({ at, freq: 2700, q: 4, peak: .05, decay: k ? .5 : .22 });
    });
  },
  lose() { tone({ type: "sawtooth", f: 220, f2: 110, peak: .12, decay: .45 }); },
  swish() { noise({ freq: 700, f2: 2400, q: .8, peak: .16, a: .03, decay: .14 }); },
  net() { noise({ filter: "lowpass", freq: 1800, f2: 300, peak: .4, decay: .35 }); },
  rip() { noise({ filter: "highpass", freq: 1500, peak: .5, decay: .5 }); tone({ f: 90, f2: 40, peak: .7, decay: .4 }); },
  crowd() { noise({ filter: "bandpass", freq: 600, q: .5, a: .25, peak: .25, decay: 1.2 }); },
  // UI: soft tick for tab switches and taps
  tap() { tone({ type: "triangle", f: 1500, f2: 900, peak: .12, decay: .06 }); },
  // pack opening: rising sweep with a shimmer on top
  // ---- pack-opening walkout ----
  whoosh() { noise({ freq: 250, f2: 4200, q: .8, a: .3, peak: .22, decay: .5 }); tone({ f: 70, f2: 38, peak: .8, a: .01, decay: .5 }); },
  tick(i = 0) { tone({ type: "triangle", f: 620 + i * 38, peak: .1, a: .002, decay: .05 }); },
  // the rating locks on: sub boom + a bright shimmer that grows with the rarity level (0..2)
  hit(level = 0) {
    tone({ f: 85, f2: 34, peak: .95, a: .005, decay: .6 }); noise({ filter: "lowpass", freq: 900, f2: 120, peak: .45, decay: .4 });
    if (level > 0) [1046, 1318, 1568, 2093].forEach((f, i) => tone({ f, at: .03 + i * .05, peak: .1, decay: .8 }));
    if (level > 1) noise({ filter: "highpass", freq: 3000, peak: .22, a: .01, decay: .9 });
  },
  step() { tone({ f: 95, f2: 48, peak: .4, a: .003, decay: .14 }); noise({ filter: "lowpass", freq: 500, peak: .12, decay: .09 }); },
  // heroic brass motif, then a held chord, timpani and the stadium roar
  walkFanfare(level = 1) {
    const c = ac(); if (!c) return;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200; lp.connect(master);
    const brass = (f, at, d, peak = .085) => { tone({ type: "sawtooth", f, at, a: .035, peak, decay: d, dest: lp }); tone({ type: "sawtooth", f: f * 1.004, at, a: .035, peak: peak * .7, decay: d, dest: lp }); };
    [[392, 0], [392, .16], [523, .32], [659, .48]].forEach(([f, at]) => brass(f, at, .22));
    [523, 659, 784, 1046].forEach(f => brass(f, .72, 1.5 + level * .4, .075));
    if (level > 1) { [131, 196].forEach(f => brass(f, .72, 1.8, .1)); [0, .16, .32, .48, .72].forEach(at => tone({ f: 90, f2: 48, at, peak: .7, decay: .3 })); }
    noise({ filter: "bandpass", freq: 1400, q: .4, a: .6, at: .5, peak: .15 + level * .06, decay: 2 });
    this.crowd();
  },
  sparkle() { [1568, 2093, 2637, 3136].forEach((f, i) => tone({ f, at: i * .07, peak: .07, decay: .5 })); },
  packOpen() { noise({ freq: 400, f2: 3200, q: .9, a: .25, peak: .18, decay: .35 }); tone({ type: "sine", f: 220, f2: 880, a: .3, peak: .12, decay: .3 }); [1568, 2093, 2637].forEach((f, i) => tone({ type: "sine", f, at: .45 + i * .06, peak: .08, decay: .4 })); },
  // coins credited: two bright chimes
  coin() { tone({ type: "triangle", f: 1975, peak: .16, decay: .12 }); tone({ type: "triangle", f: 2637, at: .07, peak: .16, decay: .3 }); },
  // match won: short major arpeggio
  fanfare(big = false) { [523, 659, 784, 1046].concat(big ? [1318, 1568] : []).forEach((f, i) => tone({ type: "triangle", f, at: i * .09, peak: .2, decay: .35 })); if (big) this.crowd(); },
  // rising charge tone; returns a stop() function
  charge() {
    const c = ac(); if (!c) return { set() {}, stop() {} };
    const o = c.createOscillator(), g = c.createGain(); o.type = "sawtooth"; o.frequency.value = 120;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
    g.gain.value = .0001; g.gain.exponentialRampToValueAtTime(.07, c.currentTime + .05);
    o.connect(lp).connect(g).connect(master); o.start();
    return { set: p => o.frequency.setTargetAtTime(120 + p * 6, c.currentTime, .02), stop: () => { try { g.gain.setTargetAtTime(.0001, c.currentTime, .03); o.stop(c.currentTime + .15); } catch {} } };
  },
};

export const isMuted = () => muted;
export function setMuted(v) {
  muted = v; try { localStorage.setItem("pp_sound", v ? "off" : "on"); } catch {}
  if (v && ctx) ctx.suspend();
  subs.forEach(f => f(v));
}
export function useMuted() {
  const [m, setM] = useState(muted);
  useEffect(() => { subs.add(setM); return () => subs.delete(setM); }, []);
  return [m, v => setMuted(v)];
}
