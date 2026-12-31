/* Flight log: a black box that keeps the last minutes of commands and drone response, finds the anomalies and writes a CSV.
   No dependencies: runs in the browser and in Node. */
(function (root) {
'use strict';
const COL = ['t', 'dt_ms', 'source', 'mode', 'paused', 'landed', 'contact', 'crashed', 'focus', 'loading', 'raw0', 'raw1', 'raw2', 'raw3', 'raw4', 'raw5', 'raw6', 'raw7', 'buttons', 'raw_still_ms', 'pad_age_ms',
  'cmd_roll', 'cmd_pitch', 'cmd_yaw', 'cmd_thr', 'want_fwd', 'want_right', 'want_up', 'v_fwd', 'v_right', 'v_up', 'want_tilt_fwd', 'want_tilt_right', 'tilt_fwd', 'tilt_right', 'want_p', 'want_q', 'want_r', 'p', 'q', 'r',
  'x', 'y', 'z', 'height', 'yaw', 'rpm1', 'rpm2', 'rpm3', 'rpm4', 'volt', 'soc', 'wind', 'sim_t', 'motors_at_limit'];
const I = Object.fromEntries(COL.map((c, i) => [c, i])), N = COL.length;
const SRC = ['screen/keyboard', 'controller', 'controller, last command held', 'controller lost', 'controller not calibrated'], MODE = ['gps', 'angle', 'acro'];
class FlightLog {
  constructor(minutes = 15, hz = 50) { this.cap = Math.round(minutes*60*hz); this.hz = hz; this.d = new Float32Array(this.cap*N); this.T = new Float64Array(this.cap); this.clear(); }
  clear() { this.n = 0; this.ev = []; this.last = -1; }
  get size() { return Math.min(this.n, this.cap); }
  get seconds() { return this.size ? this.T[(this.n-1)%this.cap] - this.T[(this.n-this.size)%this.cap] : 0; }
  // o: values by column name; now: seconds. Samples closer than 1/hz are skipped unless something is wrong in that frame
  add(now, o, force) { if (!force && now-this.last < .85/this.hz) return; this.last = now; const k = (this.n++)%this.cap; this.T[k] = now; for (let i = 1; i < N; i++) { const v = o[COL[i]]; this.d[k*N+i] = v == null ? NaN : +v; } }
  event(now, kind, text = '') { this.ev.push([now, kind, String(text)]); if (this.ev.length > 3000) this.ev.shift(); }
  *rows() { for (let j = this.n-this.size; j < this.n; j++) { const k = j%this.cap; yield [this.T[k], k*N]; } }
  // moments when the drone could not, or did not, follow the commands
  analyse() {
    const d = this.d, out = [], open = {}, on = {}; let end = 0, sim = 0, ps = NaN, pt = 0;
    const flag = (k, t, bad, min, x) => { if (bad) { const o = open[k] ||= {t, x}; o.e = t; } else if (open[k]) { const o = open[k]; delete open[k]; if (o.e-o.t >= min) out.push({kind: k, t: o.t, s: o.e-o.t, x: o.x}); } };
    const hist = {}, stuck = (k, t, v, c) => { if (!c) { hist[k] = null; return false; } const h = hist[k] ||= []; h.push([t, v]); while (h.length > 1 && t-h[1][0] >= .7) h.shift(); return t-h[0][0] >= .7 && v-h[0][1] < .08; }; // not even getting closer to the command
    const since = (k, t, c, x, y = 0) => { // time since the command took this direction
      const o = on[k], n = Math.hypot(x, y); if (!c) { on[k] = null; return 0; } if (!o || x*o.x+y*o.y < .5*n) { on[k] = {t, x: x/n, y: y/n}; hist[k] = null; return 0; } return t-o.t; };
    for (const [t, b] of this.rows()) { end = t; const g = c => d[b+I[c]], fly = !g('landed') && !g('crashed') && !g('paused'), m = g('mode'), rc = g('source') === 1;
      if (g('dt_ms') > 150) out.push({kind: 'slow', t: t-g('dt_ms')/1000, s: g('dt_ms')/1000});
      flag('lost', t, g('source') === 3 || g('source') === 2, .03); flag('uncal', t, g('source') === 4, .3); flag('paused', t, g('paused') > 0, .03);
      const mid = ['cmd_roll', 'cmd_pitch', 'cmd_yaw', 'cmd_thr'].some(c => Math.abs(g(c)) > .1 && Math.abs(g(c)) < .93); flag('frozen', t, fly && rc && m !== 2 && mid && g('raw_still_ms') > 700, .05);
      const wh = Math.hypot(g('want_fwd'), g('want_right')), al = (g('v_fwd')*g('want_fwd')+g('v_right')*g('want_right'))/(wh*wh||1), wt = Math.hypot(g('want_tilt_fwd'), g('want_tilt_right')), at = (g('tilt_fwd')*g('want_tilt_fwd')+g('tilt_right')*g('want_tilt_right'))/(wt*wt||1), wr = Math.hypot(g('want_p'), g('want_q')), ar = (g('p')*g('want_p')+g('q')*g('want_q'))/(wr*wr||1), wu = g('want_up');
      const st = g('sim_t'); sim += st >= ps ? st-ps : st === st ? 0 : t-pt; ps = st; pt = t; // the response is judged in simulated time
      const s1 = since('h', sim, fly && m === 0 && wh > 2, g('want_fwd'), g('want_right')), s2 = since('u', sim, fly && m !== 2 && Math.abs(wu) > 1, wu), s3 = since('t', sim, fly && m === 1 && wt > 8, g('want_tilt_fwd'), g('want_tilt_right')), s4 = since('r', sim, fly && m === 2 && wr > 40, g('want_p'), g('want_q'));
      const k1 = stuck('h', sim, al, s1 > 0), k2 = stuck('u', sim, g('v_up')/wu, s2 > 0), k3 = stuck('t', sim, at, s3 > 0);
      flag('noresp', t, (s1 > 1.5 && al < .3 && k1) || (s2 > 1.5 && g('v_up')/wu < .25 && k2) || (s3 > 1 && at < .3 && k3) || (s4 > .25 && ar < .3), .2, m); }
    for (const k in open) flag(k, end, false, k === 'uncal' ? .3 : .03);
    return out.sort((a, b) => a.t-b.t);
  }
  csv(head = {}) {
    const L = ['# Quadcopter simulator flight log']; for (const k in head) L.push('# ' + k + ': ' + String(head[k]).replace(/[\r\n]+/g, ' ')); L.push('# source: ' + SRC.map((s, i) => i + ' = ' + s).join('; '), '# mode: ' + MODE.map((s, i) => i + ' = ' + s).join('; '), '# units: s, ms, m, m/s, degrees, degrees/s, rpm, V. want_* is what the flight controller asks for');
    const t0 = this.size ? this.T[(this.n-this.size)%this.cap] : 0; for (const a of this.analyse()) L.push('# ANOMALY ' + [(a.t-t0).toFixed(2), a.kind, a.s.toFixed(2) + ' s'].join(',')); for (const e of this.ev) if (e[0] >= t0-60) L.push('# EVENT ' + [(e[0]-t0).toFixed(2), e[1], e[2]].join(','));
    L.push(COL.join(',')); for (const [t, b] of this.rows()) { const r = [(t-t0).toFixed(3)]; for (let i = 1; i < N; i++) { const v = this.d[b+i]; r.push(v !== v ? '' : Number.isInteger(v) ? v : +v.toFixed(i >= I.raw0 && i <= I.raw7 ? 5 : 3)); } L.push(r.join(',')); } return L.join('\n') + '\n';
  }
}
FlightLog.COL = COL; root.FlightLog = FlightLog; if (typeof module !== 'undefined' && module.exports) module.exports = FlightLog;
})(typeof self !== 'undefined' ? self : globalThis);
