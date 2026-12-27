/* Rotor sound synthesised from the instantaneous speed of the four motors (Web Audio, no recordings).
   Per rotor: blade-passing tone with harmonics, broadband noise modulated by the blades, electric whine.
   Then distance, Doppler, obstacles, wind on the camera and impacts. */
(function (root) {
'use strict';
class RotorAudio {
  constructor(ctx) {
    this.c = ctx; const c = ctx, G = v => { const g = c.createGain(); g.gain.value = v; return g; };
    this.master = G(0); const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .15;
    this.pan = c.createStereoPanner ? c.createStereoPanner() : G(1); this.air = c.createBiquadFilter(); this.air.type = 'lowpass'; this.air.frequency.value = 16000; this.air.Q.value = .3;
    this.dist = G(1); this.dist.connect(this.air).connect(this.pan).connect(this.master); this.master.connect(lim).connect(c.destination);
    const b = this.noise = c.createBuffer(1, c.sampleRate*3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1;
    this.mot = [0, 1, 2, 3].map(i => {
      const o = c.createOscillator(), g = G(0), w = c.createOscillator(), wg = G(0), n = this.src(i*.7), f = c.createBiquadFilter(), ng = G(0), am = G(0), amp = c.createOscillator();
      f.type = 'bandpass'; f.Q.value = .7; w.type = 'triangle'; o.connect(g).connect(this.dist); w.connect(wg).connect(this.dist); n.connect(f).connect(ng).connect(this.dist); amp.connect(am).connect(ng.gain); o.start(); w.start(); amp.start(); return {o, g, w, wg, f, ng, am, amp};
    });
    const wn = this.src(.3), wf = this.wf = c.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 300; this.wg = G(0); wn.connect(wf).connect(this.wg).connect(this.master);
    this.blades(2);
  }
  src(at) { const s = this.c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(0, at); return s; }
  blades(B) { if (B === this.B) return; this.B = B; const N = 32*B, re = new Float32Array(N+1), im = new Float32Array(N+1); // fundamental = shaft revolution
    for (let k = 1; k <= N; k++) { const a = k % B ? .05/Math.sqrt(k) : Math.pow(k/B, -1.15), p = k*k*1.7; re[k] = a*Math.cos(p); im[k] = a*Math.sin(p); }
    const w = this.c.createPeriodicWave(re, im); this.mot.forEach(m => m.o.setPeriodicWave(w)); }
  /* s: w[4] rad/s, wh hover speed, I[4] current, R radius, B blades, d distance, vr receding speed, pan, occ obstacle, air airspeed on camera, vol 0..1, slow */
  update(s, t = this.c.currentTime) {
    const set = (p, v, k = .03) => p.setTargetAtTime(v, t, k), dop = 343/(343+Math.max(-150, Math.min(150, s.vr || 0)))*Math.sqrt(s.slow ?? 1);
    this.blades(s.B); set(this.master.gain, s.vol, .05);
    this.mot.forEach((m, i) => {
      const w = Math.max(0, s.w[i]), f = Math.max(1, w/(2*Math.PI)*dop), x = w/s.wh, on = Math.min(1, w/40), tip = w*s.R;
      set(m.o.frequency, f, .015); set(m.amp.frequency, f*s.B, .015); set(m.w.frequency, Math.min(15000, f*42), .015);
      set(m.g.gain, .085*on*Math.min(4, Math.pow(x, 1.8))); set(m.wg.gain, .0022*on*Math.min(4, Math.abs(s.I[i])/3+.3));
      const n = .07*on*Math.min(5, Math.pow(x, 2.4)); set(m.ng.gain, n); set(m.am.gain, n*.45); set(m.f.frequency, Math.min(9000, 700+tip*22)*Math.sqrt(dop));
    });
    set(this.dist.gain, (s.size || 1)*(s.occ ? .45 : 1)/(1+Math.max(0, s.d-1.5)/5), .06); set(this.air.frequency, Math.max(500, (s.occ ? 1400 : 17000)*Math.exp(-s.d/110)), .06); if (this.pan.pan) set(this.pan.pan, Math.max(-.8, Math.min(.8, s.pan || 0)), .05);
    const a = s.air || 0; set(this.wg.gain, Math.min(.6, a*a*.0011), .12); set(this.wf.frequency, 180+a*45, .12);
  }
  hit(v, t = this.c.currentTime) { // impact: a thud plus a plastic snap
    const c = this.c, k = Math.min(1, v/9); for (const [type, f, q, g, d] of [['lowpass', 260, 1, 1.5, .16], ['bandpass', 1900, 1.5, .8, .06]]) { const s = this.src(Math.random()*2), b = c.createBiquadFilter(), e = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; e.gain.setValueAtTime(g*k, t); e.gain.exponentialRampToValueAtTime(.0005, t+d+k*.25); s.connect(b).connect(e).connect(this.dist); s.stop(t+1); }
  }
}
if (typeof module !== 'undefined' && module.exports) module.exports = {RotorAudio}; else root.RotorAudio = RotorAudio;
})(typeof self !== 'undefined' ? self : this);
