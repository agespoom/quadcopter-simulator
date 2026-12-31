/* Quadcopter physics engine — no dependencies, runs in the browser and in Node.
   SI units. World: x east, y north, z up. Body: x forward, y left, z up.
   State s[17]: position(3) velocity(3) body→world quaternion wxyz(4) body angular rate(3) rotor speeds rad/s(4) */
(function (root) {
'use strict';
const G = 9.80665, RHO0 = 1.225;

const MODELS = /*MODELS*/{"m350":{"name":"DJI Matrice 350 RTK","group":"survey","form":"heavy","m":6.47,"arm":0.4475,"h":0.27,"I":[0.3239,0.3628,0.583],"D":0.533,"Ct":0.11,"Cp":0.04356,"B":2,"KV":99.81,"R":0.7407,"I0":0.1764,"Imax":18.28,"Jr":0.0007,"J0":0.85,"cells":12,"Ah":11.76,"Rb":0.08078,"Ia":0.3947,"ch":0.015,"CdA":[0.05514,0.06341,0.09925],"vmax":23,"climb":6,"tilt":30,"rate":150,"kp":10,"ka":4,"pay":2.73,"dim":[0.81,0.67,0.43],"cam":-10,"tough":4,"hover":50,"nogps":false,"est":["hover","motors"],"top":23},
"m4e":{"name":"DJI Matrice 4E","group":"survey","form":"fold","m":1.219,"arm":0.2194,"h":0.075,"I":[0.01467,0.01643,0.02641],"D":0.274,"Ct":0.11,"Cp":0.05293,"B":2,"KV":521.6,"R":0.3413,"I0":0.5487,"Imax":13.23,"Jr":0.00005,"J0":0.85,"cells":4,"Ah":6.741,"Rb":0.03946,"Ia":0.6579,"ch":0.015,"CdA":[0.01356,0.01559,0.02441],"vmax":21,"climb":10,"tilt":35,"rate":200,"kp":15,"ka":6,"pay":0.2,"dim":[0.307,0.3875,0.1495],"cam":-10,"tough":5,"hover":42,"nogps":false,"est":["motors"],"top":21},
"m3e":{"name":"DJI Mavic 3 Enterprise","group":"survey","form":"fold","m":0.915,"arm":0.19,"h":0.055,"I":[0.008262,0.009254,0.01487],"D":0.239,"Ct":0.11,"Cp":0.05293,"B":2,"KV":594,"R":0.4426,"I0":0.6585,"Imax":10.2,"Jr":0.000032,"J0":0.85,"cells":4,"Ah":5,"Rb":0.04813,"Ia":0.5921,"ch":0.015,"CdA":[0.01015,0.01168,0.01828],"vmax":21,"climb":8,"tilt":35,"rate":200,"kp":16,"ka":6,"pay":0.135,"dim":[0.3475,0.283,0.1077],"cam":-10,"tough":5,"hover":38,"nogps":false,"est":["motors"],"top":21},
"p4r":{"name":"DJI Phantom 4 RTK","group":"survey","form":"shell","m":1.391,"arm":0.175,"h":0.13,"I":[0.01065,0.01193,0.01917],"D":0.239,"Ct":0.11,"Cp":0.05293,"B":2,"KV":675.9,"R":0.3154,"I0":0.4408,"Imax":14.31,"Jr":0.00004,"J0":0.85,"cells":4,"Ah":5.87,"Rb":0.03021,"Ia":0.5921,"ch":0.015,"CdA":[0.0342,0.03933,0.06156],"vmax":16.1,"climb":6,"tilt":35,"rate":150,"kp":16,"ka":6,"pay":0.15,"dim":[0.29,0.29,0.196],"cam":-10,"tough":5,"hover":28,"nogps":false,"est":["hover","motors"],"top":16.1},
"mini4":{"name":"DJI Mini 4 Pro","group":"mini","form":"fold","m":0.249,"arm":0.1235,"h":0.035,"I":[0.0009495,0.001063,0.001709],"D":0.152,"Ct":0.11,"Cp":0.05293,"B":2,"KV":1445,"R":0.4967,"I0":0.7861,"Imax":4.544,"Jr":0.000003,"J0":0.85,"cells":2,"Ah":2.59,"Rb":0.03668,"Ia":0.5263,"ch":0.015,"CdA":[0.005041,0.005797,0.009074],"vmax":16,"climb":5,"tilt":35,"rate":200,"kp":20,"ka":7,"pay":0.04,"dim":[0.298,0.373,0.101],"cam":-10,"tough":5,"hover":30,"nogps":false,"est":["wheelbase","props","motors"],"top":16},
"neo":{"name":"DJI Neo","group":"mini","form":"guard","m":0.135,"arm":0.0575,"h":0.022,"I":[0.0001116,0.000125,0.0002009],"D":0.0508,"Ct":0.15,"Cp":0.09272,"B":3,"KV":8488,"R":0.3897,"I0":0.4677,"Imax":5.792,"Jr":1.6e-7,"J0":0.95,"cells":2,"Ah":1.435,"Rb":0.03972,"Ia":0.2632,"ch":0.1,"CdA":[0.003277,0.003769,0.005899],"vmax":8,"climb":3,"tilt":45,"rate":350,"kp":24,"ka":8,"pay":0.02,"dim":[0.13,0.157,0.0485],"cam":-5,"tough":8,"hover":18,"nogps":false,"est":["wheelbase","motors"],"top":16},
"tello":{"name":"Ryze Tello","group":"mini","form":"guard","m":0.08,"arm":0.0575,"h":0.02,"I":[0.00006613,0.00007406,0.000119],"D":0.0762,"Ct":0.11,"Cp":0.05293,"B":2,"KV":5798,"R":0.3346,"I0":1.178,"Imax":3.373,"Jr":2.4e-7,"J0":0.85,"cells":1,"Ah":1.1,"Rb":0.01655,"Ia":0.2632,"ch":0.1,"CdA":[0.001414,0.001627,0.002546],"vmax":8,"climb":2,"tilt":25,"rate":200,"kp":20,"ka":7,"pay":0.02,"dim":[0.098,0.0925,0.041],"cam":-5,"tough":8,"hover":11.5,"nogps":true,"est":["wheelbase","hover","motors"],"top":8},
"avata2":{"name":"DJI Avata 2","group":"fpv","form":"duct","m":0.377,"arm":0.075,"h":0.03,"I":[0.0005302,0.0005938,0.0009543],"D":0.07566,"Ct":0.15,"Cp":0.09272,"B":3,"KV":3965,"R":0.2828,"I0":0.3993,"Imax":15.97,"Jr":9e-7,"J0":1.1,"cells":4,"Ah":2.15,"Rb":0.06186,"Ia":0.2632,"ch":0.1,"CdA":[0.005496,0.006321,0.009893],"vmax":16,"climb":9,"tilt":40,"rate":500,"kp":24,"ka":8,"pay":0.05,"dim":[0.185,0.212,0.064],"cam":10,"tough":8,"hover":21,"nogps":false,"est":["wheelbase","motors"],"top":27},
"naz5":{"name":"iFlight Nazgul Evoque F5","group":"fpv","form":"frame","m":0.695,"arm":0.1125,"h":0.028,"I":[0.002199,0.002463,0.003958],"D":0.13,"Ct":0.165,"Cp":0.107,"B":3,"KV":1750,"R":0.2241,"I0":3.534,"Imax":43.94,"Jr":0.0000065,"J0":1.45,"cells":6,"Ah":1.4,"Rb":0.05429,"Ia":0.1754,"ch":0.1,"CdA":[0.002409,0.002771,0.004337],"vmax":20,"climb":12,"tilt":55,"rate":650,"kp":28,"ka":9,"pay":0.4,"dim":[0.19,0.136,0.036],"cam":30,"tough":7,"hover":8,"nogps":false,"est":["resistance"],"top":52.8},
"met75":{"name":"BETAFPV Meteor75 Pro","group":"micro","form":"whoop","m":0.0453,"arm":0.0404,"h":0.014,"I":[0.00001848,0.0000207,0.00003327],"D":0.045,"Ct":0.17,"Cp":0.1119,"B":3,"KV":22000,"R":0.1157,"I0":2.19,"Imax":14.19,"Jr":4e-8,"J0":1.1,"cells":1,"Ah":0.55,"Rb":0.01871,"Ia":0.1579,"ch":0.1,"CdA":[0.002012,0.002314,0.003621],"vmax":8,"climb":5,"tilt":45,"rate":600,"kp":32,"ka":10,"pay":0.01,"dim":[0.105,0.105,0.045],"cam":25,"tough":10,"hover":6.5,"nogps":true,"est":["speed"],"top":15},
"met65":{"name":"BETAFPV Meteor65 Pro","group":"micro","form":"whoop","m":0.031,"arm":0.033,"h":0.012,"I":[0.00000844,0.000009453,0.00001519],"D":0.035,"Ct":0.19,"Cp":0.1322,"B":3,"KV":19500,"R":0.3959,"I0":1.122,"Imax":4.146,"Jr":1.7e-8,"J0":1.1,"cells":1,"Ah":0.3,"Rb":0.02375,"Ia":0.1579,"ch":0.1,"CdA":[0.002471,0.002842,0.004448],"vmax":7,"climb":4,"tilt":45,"rate":600,"kp":32,"ka":10,"pay":0.006,"dim":[0.082,0.082,0.04],"cam":25,"tough":10,"hover":4.5,"nogps":true,"est":["battWeight","speed"],"top":12},
"cf21":{"name":"Bitcraze Crazyflie 2.1","group":"micro","form":"board","m":0.027,"arm":0.046,"h":0.012,"I":[0.000014,0.0000144,0.0000217],"D":0.045,"Ct":0.12,"Cp":0.06031,"B":2,"KV":9487,"R":0.8822,"I0":0.4742,"Imax":1.279,"Jr":4.5e-8,"J0":0.85,"cells":1,"Ah":0.25,"Rb":0.04433,"Ia":0.1053,"ch":0.1,"CdA":[0.002553,0.002937,0.004596],"vmax":5,"climb":1.5,"tilt":25,"rate":250,"kp":22,"ka":8,"pay":0.015,"dim":[0.092,0.092,0.029],"cam":-5,"tough":9,"hover":7,"nogps":true,"est":["props","speed","motors"],"top":5}}/*END*/;

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const qmul = (a, b) => [
  a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3], a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],
  a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1], a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
const rotm = (w, x, y, z) => [
  1-2*(y*y+z*z), 2*(x*y-w*z), 2*(x*z+w*y),
  2*(x*y+w*z), 1-2*(x*x+z*z), 2*(y*z-w*x),
  2*(x*z-w*y), 2*(y*z+w*x), 1-2*(x*x+y*y)];
const mul = (R, v) => [R[0]*v[0]+R[1]*v[1]+R[2]*v[2], R[3]*v[0]+R[4]*v[1]+R[5]*v[2], R[6]*v[0]+R[7]*v[1]+R[8]*v[2]];
const mulT = (R, v) => [R[0]*v[0]+R[3]*v[1]+R[6]*v[2], R[1]*v[0]+R[4]*v[1]+R[7]*v[2], R[2]*v[0]+R[5]*v[1]+R[8]*v[2]];
const len = v => Math.hypot(v[0], v[1], v[2]);
const norm = v => { const n = len(v) || 1; return [v[0]/n, v[1]/n, v[2]/n]; };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function quatFromAxes(x, y, z) { // columns of the body→world matrix
  const t = x[0] + y[1] + z[2]; let q;
  if (t > 0) { const s = 2*Math.sqrt(t+1); q = [s/4, (y[2]-z[1])/s, (z[0]-x[2])/s, (x[1]-y[0])/s]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = 2*Math.sqrt(1+x[0]-y[1]-z[2]); q = [(y[2]-z[1])/s, s/4, (y[0]+x[1])/s, (z[0]+x[2])/s]; }
  else if (y[1] > z[2]) { const s = 2*Math.sqrt(1+y[1]-x[0]-z[2]); q = [(z[0]-x[2])/s, (y[0]+x[1])/s, s/4, (z[1]+y[2])/s]; }
  else { const s = 2*Math.sqrt(1+z[2]-x[0]-y[1]); q = [(x[1]-y[0])/s, (z[0]+x[2])/s, (z[1]+y[2])/s, s/4]; }
  return q;
}

class Quad {
  constructor(model = 'm3e', opt = {}) {
    this.dt = 0.001;
    this.wind = { speed: 0, from: 315, turb: 0 };       // m/s at 10 m, direction it blows from in degrees, intensity 0..0.4
    this.fx = { ground: true, vortex: true, gyro: true, blade: true, shelter: true, nav: true };
    this.endless = false;                               // battery that never runs down
    this.obstacles = [];                                // spheres {c:[x,y,z], r}
    this.collider = null; this.planes = null;           // survey mesh (MeshKit.Collider)
    this.floor = 0; this.groundZ = 0; this.z0 = 0; this.alt = 0; // bottom plane, ground under the drone, take-off height, altitude above sea level
    this.payload = 0;
    this.seed = opt.seed || 12345;
    this.setModel(model);
    this.reset();
  }
  rand() { this.seed = (this.seed*1664525 + 1013904223) >>> 0; return (this.seed + 0.5)/4294967296; }
  gauss() { return Math.sqrt(-2*Math.log(this.rand()))*Math.cos(2*Math.PI*this.rand()); }

  setModel(key) {
    const P = this.P = Object.assign({}, MODELS[key]); this.key = key;
    const l = P.arm/Math.SQRT2;
    this.l = l; this.Rr = P.D/2;
    // 0 front left, 1 front right, 2 rear right, 3 rear left — dir: +1 counter-clockwise from above
    this.rot = [[l, l, -1], [l, -l, 1], [-l, -l, -1], [-l, l, 1]];
    this.kT = P.Ct*Math.pow(P.D, 4)/(4*Math.PI*Math.PI);       // T = rho kT w²
    this.kQ = P.Cp/(2*Math.PI)*Math.pow(P.D, 5)/(4*Math.PI*Math.PI);
    this.Kt = 60/(2*Math.PI*P.KV);
    // rotor aerodynamics: zero-thrust and hover inflow ratios, share of the hover torque due to induced flow
    this.A = Math.PI*this.Rr*this.Rr; this.l0 = (P.J0 || 0.85)/Math.PI; this.lh = Math.sqrt(this.kT/(2*this.A*this.Rr*this.Rr));
    this.fi = Math.min(0.8, 1.15*this.kT*this.lh*this.Rr/this.kQ);
    this.pts = [];
    for (const r of this.rot) { this.pts.push([r[0], r[1], -P.h]); const k = 1 + (/duct|guard|whoop/.test(P.form) ? 1.05 : 0.6)*P.D/2/P.arm; this.pts.push([r[0]*k, r[1]*k, P.arm*0.17]); }
    this.reach = Math.max(...this.pts.map(len));
    this.setPayload(this.payload);
    // maximum static thrust of one motor at nominal voltage
    let a = 0, b = P.KV*P.cells*4.2*Math.PI/30;
    for (let i = 0; i < 50; i++) { const w = (a+b)/2, I = Math.min(P.Imax, (P.cells*3.8 - this.Kt*w)/P.R); (this.Kt*(I-P.I0) > RHO0*this.kQ*w*w) ? a = w : b = w; }
    this.Tmax = RHO0*this.kT*a*a;
  }
  setPayload(kg) { this.payload = kg; this.m = this.P.m + kg; const f = 1 + 0.35*kg/this.P.m; this.I = this.P.I.map(i => i*f); }

  reset(pos = [0, 0, 0], yaw = 0, flying = false) {
    const w = flying ? Math.sqrt(this.m*G/(4*RHO0*this.kT)) : 0, z = Math.max(pos[2], this.floor + this.P.h);
    this.s = [pos[0], pos[1], z, 0, 0, 0, Math.cos(yaw/2), 0, 0, Math.sin(yaw/2), 0, 0, 0, w, w, w, w];
    this.t = 0; this.soc = 1; this.V = this.P.cells*4.2; this.Vp = 0; this.Ib = 0; this.n = 0; this.Wh = 0;
    this.u = [0, 0, 0, 0]; this.dead = [0, 0, 0, 0]; this.gust = [0, 0, 0];
    this.vi = [0, 0, 0, 0].map(() => this.lh*w*this.Rr); this.gr = [0, 0, 0, 0].map(() => this.groundZ); this.ce = [1e9, 1e9, 1e9, 1e9]; this.sh = 0; this.sh1 = 0;
    this.crash = null; this.contact = false; this.planes = null; this.swept = 0; this.out = this.aux();
  }
  aux() { return { T: [0, 0, 0, 0], tm: [0, 0, 0, 0], F: [0, 0, 0], drag: [0, 0, 0], uz: [0, 0, 0, 0], uh: [0, 0, 0, 0], Ti: [0, 0, 0, 0], vrs: 0, ge: 1, hit: 0 }; }

  windAt(z) { // logarithmic profile + turbulence
    const W = this.wind, k = W.speed*clamp(Math.log(Math.max(z, 0.1)/0.03)/Math.log(10/0.03), 0, 1.6)*(1 - 0.85*this.sh), a = W.from*Math.PI/180;
    return [-Math.sin(a)*k + this.gust[0], -Math.cos(a)*k + this.gust[1], this.gust[2]];
  }
  stepWind() { // first-order Dryden process
    const z = clamp(this.s[2]-this.z0, 1, 150), V = Math.max(this.wind.speed, 0.5), sg = (this.wind.turb + 0.22*this.sh)*this.wind.speed;
    for (let i = 0; i < 3; i++) {
      const L = i < 2 ? 12 + 1.2*z : 3 + 0.5*z, a = Math.exp(-this.dt*V/L), s = i < 2 ? sg : 0.5*sg;
      this.gust[i] = a*this.gust[i] + s*Math.sqrt(1-a*a)*this.gauss();
    }
  }

  deriv(s, wind, o) {
    const P = this.P, m = this.m, I = this.I, fx = this.fx, rho = RHO0*Math.exp(-(this.alt+s[2]-this.z0)/8500);
    const n = Math.hypot(s[6], s[7], s[8], s[9]), R = rotm(s[6]/n, s[7]/n, s[8]/n, s[9]/n);
    const w = [s[10], s[11], s[12]], va = mulT(R, [s[3]-wind[0], s[4]-wind[1], s[5]-wind[2]]);
    const F = [0, 0, 0], M = [0, 0, 0], d = new Array(17); let hz = 0;
    // airframe: quadratic drag per axis
    const sp = len(va);
    for (let i = 0; i < 3; i++) F[i] = -0.5*rho*P.CdA[i]*sp*va[i];
    o.drag = F.slice(); o.vrs = 0; o.ge = 1;
    for (let i = 0; i < 4; i++) {
      const [x, y, dir] = this.rot[i], W = Math.max(s[13+i], 0);
      // air velocity at the rotor hub
      const ux = va[0] - w[2]*y, uy = va[1] + w[2]*x, uz = va[2] + w[0]*y - w[1]*x;
      let T = 0, Q = 0;
      if (W > 1) {
        // blade element theory with the induced velocity vi of each rotor: thrust falls as the flow through the disc grows
        const tip = W*this.Rr, vh = Math.hypot(ux, uy), mu2 = Math.min(vh*vh/(tip*tip), 0.1), lam = (uz + this.vi[i])/tip;
        const f = clamp((this.l0*(1 + 1.5*mu2) - lam)/(this.l0 - this.lh), -0.3, 1.5);
        T = rho*this.kT*W*W*f; Q = rho*this.kQ*W*W*clamp((1 - this.fi)*(1 + 4.65*mu2) + this.fi*f*lam/this.lh, -0.1, 1.8);
        o.uz[i] = uz; o.uh[i] = vh; o.Ti[i] = T;
        if (fx.vortex) { // vortex ring state: descending into its own wake
          const vi = Math.sqrt(Math.max(rho*this.kT*W*W, 1e-6)/(2*rho*Math.PI*this.Rr*this.Rr)), r = -uz/vi;
          const k = Math.max(0, 1 - Math.abs(r - 1.1)/0.6)*Math.max(0, 1 - vh/vi);
          T *= 1 - k*(0.28 + 0.12*Math.sin(37*this.t + 1.9*i)); o.vrs = Math.max(o.vrs, k);
        }
        if (fx.ground) {
          const h = s[2] + R[6]*x + R[7]*y, z = Math.max(h - this.gr[i], this.Rr*0.6), g = 1/(1 - Math.pow(this.Rr/(4*z), 2)), zc = Math.max(this.ce[i] - h, this.Rr*0.5), gc = 1/(1 - 0.5*Math.pow(this.Rr/(4*zc), 2)), k = 1 + (g-1 + gc-1)*Math.max(R[8], 0); // Cheeseman-Bennett, floor and ceiling
          T *= k; o.ge = Math.max(o.ge, k);
        }
        if (fx.blade) { // H-force: blade flapping and induced drag
          const c = (P.ch ?? 0.1)*rho*Math.pow(this.Rr, 3)*W, hx = -c*ux, hy = -c*uy;
          F[0] += hx; F[1] += hy; M[2] += x*hy - y*hx; o.drag[0] += hx; o.drag[1] += hy;
        }
      }
      // brushless motor + ESC
      const Im = this.dead[i] ? 0 : clamp((this.u[i]*this.V - this.Kt*W)/P.R, -P.Imax*0.5, P.Imax);
      const fr = this.Kt*P.I0*Math.min(W/20, 1), tm = this.dead[i] ? 0 : this.Kt*Im;
      d[13+i] = (tm - fr - Q)/P.Jr;
      F[2] += T; M[0] += y*T; M[1] -= x*T; M[2] -= dir*(tm - fr);
      hz += dir*P.Jr*W; o.T[i] = T; o.tm[i] = Im;
    }
    o.F = F.slice();
    if (fx.gyro) { M[0] -= w[1]*hz; M[1] += w[0]*hz; }
    const Fw = mul(R, F); Fw[2] -= m*G;
    // contacts: spring-damper with Coulomb friction
    o.hit = 0; o.touch = 0;
    const near = this.obstacles.length ? this.nearObs(s) : null;
    const pl = this.planes;
    if (s[2] - this.floor < P.arm*2 + 0.1 || near || pl) for (let j = 0; j < this.pts.length; j++) {
      const p = this.pts[j], r = mul(R, p), wx = [s[0]+r[0], s[1]+r[1], s[2]+r[2]];
      let pen = this.floor - wx[2], N = [0, 0, 1];
      if (pl && pl[j]) { const c = pl[j], q = this.collider.r - ((wx[0]-c[0])*c[3] + (wx[1]-c[1])*c[4] + (wx[2]-c[2])*c[5]); if (q > pen) { pen = q; N = [c[3], c[4], c[5]]; } }
      if (near) for (const b of near) {
        const e = [wx[0]-b.c[0], wx[1]-b.c[1], wx[2]-b.c[2]], L = len(e), q = b.r - L;
        if (q > pen) { pen = q; N = [e[0]/L, e[1]/L, e[2]/L]; }
      }
      if (pen <= 0) continue;
      const vr = mul(R, cross(w, p)), v = [s[3]+vr[0], s[4]+vr[1], s[5]+vr[2]], vn = v[0]*N[0]+v[1]*N[1]+v[2]*N[2];
      const fn = Math.max(0, m*(5000*pen - 35*vn)), vt = [v[0]-vn*N[0], v[1]-vn*N[1], v[2]-vn*N[2]], L = len(vt);
      const ft = L > 1e-6 ? -Math.min(0.6*fn, m*40*L)/L : 0;
      const f = [fn*N[0]+ft*vt[0], fn*N[1]+ft*vt[1], fn*N[2]+ft*vt[2]];
      for (let i = 0; i < 3; i++) Fw[i] += f[i];
      const t = cross(p, mulT(R, f)); M[0] += t[0]; M[1] += t[1]; M[2] += t[2];
      o.hit = Math.max(o.hit, -vn); o.touch++;
    }
    d[0] = s[3]; d[1] = s[4]; d[2] = s[5];
    d[3] = Fw[0]/m; d[4] = Fw[1]/m; d[5] = Fw[2]/m;
    const q = qmul([s[6], s[7], s[8], s[9]], [0, w[0], w[1], w[2]]);
    for (let i = 0; i < 4; i++) d[6+i] = q[i]/2;
    d[10] = (M[0] - (I[2]-I[1])*w[1]*w[2])/I[0];
    d[11] = (M[1] - (I[0]-I[2])*w[2]*w[0])/I[1];
    d[12] = (M[2] - (I[1]-I[0])*w[0]*w[1])/I[2];
    return d;
  }
  // induced velocity: momentum theory (Glauert) with the inertia of the air moved by the disc, so thrust lags behind the motor and grows in forward flight
  stepInflow(o) {
    const h = this.dt, rho = RHO0*Math.exp(-(this.alt+this.s[2]-this.z0)/8500), M = 8/3*rho*Math.pow(this.Rr, 3), A2 = 2*rho*this.A;
    for (let i = 0; i < 4; i++) {
      const W = this.s[13+i], v = this.vi[i]; if (W < 1) { this.vi[i] = v*0.98; continue; }
      const wh = this.lh*W*this.Rr, r = -o.uz[i]/wh, k = this.fx.vortex ? 0.55*clamp(r, 0, 1)*clamp((2.2 - r)/0.6, 0, 1) : r > 0 ? 1 : 0; // momentum theory fails in descent: empirical floor
      const V = Math.sqrt(o.uh[i]**2 + (o.uz[i] + v)**2 + (k*wh)**2);
      this.vi[i] = v + h*(o.Ti[i] - A2*v*V)/(M + h*A2*(V + Math.abs(v)));
    }
  }
  // what surrounds the drone: ground under and ceiling above each rotor, obstacles that stop the wind
  probe() {
    const s = this.s, c = this.collider, R = this.R();
    if (!c) { this.gr.fill(this.groundZ); this.ce.fill(1e9); this.sh1 = 0; }
    else {
      if (this.n % 10 === 0 && this.fx.ground) for (let i = 0; i < 4; i++) {
        const [x, y] = this.rot[i], p = [s[0]+R[0]*x+R[1]*y, s[1]+R[3]*x+R[4]*y, s[2]+R[6]*x+R[7]*y], L = this.Rr*8, a = c.ray(p, [0, 0, -1], L), b = c.ray(p, [0, 0, 1], L);
        this.gr[i] = a ? a.p[2] : p[2]-1e3; this.ce[i] = b ? b.p[2] : 1e9;
      }
      if (this.n % 50 === 0) { let k = 0; if (this.fx.shelter && this.wind.speed > 0) for (const d of [-0.4, 0, 0.4]) { const a = this.wind.from*Math.PI/180 + d, h = c.ray([s[0], s[1], s[2]], [Math.sin(a)*0.99, Math.cos(a)*0.99, 0.141], 60); if (h) k += Math.exp(-h.t/25)/3; } this.sh1 = k; }
    }
    this.sh += (this.sh1 - this.sh)*this.dt/0.4; this.n++;
  }
  nearObs(s) {
    const a = this.P.arm*2, r = this.obstacles.filter(b => Math.hypot(s[0]-b.c[0], s[1]-b.c[1], s[2]-b.c[2]) < b.r + a);
    return r.length ? r : null;
  }

  step(cmd) { // cmd: 4 ESC duty cycles 0..1
    const h = this.dt, s = this.s, o = this.out;
    for (let i = 0; i < 4; i++) this.u[i] = this.crash || this.soc <= 0 ? 0 : clamp(cmd[i], 0, 1);
    this.probe(); this.stepWind(); const from = [s[0], s[1], s[2]];
    if (this.collider) this.collider.contacts(this);
    const W = this.windAt(s[2]-this.z0), add = (k, f) => s.map((v, i) => v + f*k[i]), x = this._x || (this._x = this.aux());
    const k1 = this.deriv(s, W, o), k2 = this.deriv(add(k1, h/2), W, x), k3 = this.deriv(add(k2, h/2), W, x), k4 = this.deriv(add(k3, h), W, x);
    for (let i = 0; i < 17; i++) s[i] += h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]);
    const n = Math.hypot(s[6], s[7], s[8], s[9]); for (let i = 6; i < 10; i++) s[i] /= n;
    for (let i = 13; i < 17; i++) if (s[i] < 0) s[i] = 0;
    if (this.collider) { this.collider.sweep(from, s, this); if (this.swept) { o.hit = Math.max(o.hit, this.swept); o.touch++; this.swept = 0; } }
    this.stepInflow(o);
    // battery: open-circuit voltage from state of charge, instant drop on the internal resistance and slow polarisation that recovers at rest
    let Ib = this.P.Ia ?? 0.3; for (let i = 0; i < 4; i++) Ib += this.u[i]*o.tm[i];
    this.Ib = Ib; this.soc = this.endless ? 1 : Math.max(0, this.soc - Ib*h/(this.P.Ah*3600)); this.Wh += this.V*Ib*h/3600;
    const voc = this.P.cells*(3.5 + 0.7*this.soc - 0.4*Math.exp(-25*this.soc));
    this.Vp += (0.35*Ib*this.P.Rb - this.Vp)*h/12;
    this.V = Math.max(0, voc - 0.65*Ib*this.P.Rb - this.Vp);
    this.contact = o.touch > 0; this.acc = [k1[3], k1[4], k1[5]];
    if (!this.crash && (o.hit > (this.P.tough || 5) || (o.touch && this.up() < 0.2))) this.crash = { v: Math.max(o.hit, len([s[3], s[4], s[5]])) };
    this.t += h;
  }
  R() { return rotm(this.s[6], this.s[7], this.s[8], this.s[9]); }
  up() { const s = this.s; return 1 - 2*(s[7]*s[7] + s[8]*s[8]); }
  yaw() { const s = this.s; return Math.atan2(2*(s[6]*s[9]+s[7]*s[8]), 1-2*(s[8]*s[8]+s[9]*s[9])); }
}

/* Cascaded flight controller: position → velocity → attitude → angular rate → motors.
   The gyro is noisy; position and velocity carry the slow error of the satellite, visual and barometric sensors. */
class Pilot {
  constructor(quad) { this.q = quad; this.mode = 'gps'; this.stick = { roll: 0, pitch: 0, yaw: 0, thr: 0 }; this.reset(); }
  reset() {
    const s = this.q.s; this.set = [s[0], s[1], s[2]]; this.yawSet = this.q.yaw();
    this.iv = [0, 0, 0]; this.iw = [0, 0, 0]; this.gy = [0, 0, 0]; this.holdXY = this.holdZ = true;
    this.er = [0, 0, 0]; this.tg = [0, 0, 0]; this.ve = [0, 0, 0];
  }
  sense(h) { // slow drift: a few centimetres with RTK or close to the ground, where the cameras help, decimetres with GPS alone
    const q = this.q, z = q.s[2]-q.groundZ, far = clamp((z-6)/8, 0, 1), sg = [0.05 + (q.P.group === 'survey' ? 0.02 : 0.3)*far, 0, 0.04 + 0.08*far]; sg[1] = sg[0];
    const on = q.fx.nav ? 1 : 0, k = h/20;
    for (let i = 0; i < 3; i++) { this.tg[i] += -k*this.tg[i] + on*sg[i]*Math.sqrt(2*k)*q.gauss(); if (!on) this.tg[i] = this.er[i] = 0; this.ve[i] = (this.tg[i]-this.er[i])/3; this.er[i] += this.ve[i]*h; }
    return q.s.map((v, i) => i < 3 ? v + this.er[i] : i < 6 ? v + this.ve[i-3] : v);
  }
  step(h) {
    const q = this.q, P = q.P, s = this.sense(h), st = this.stick, c = Math.cos, sn = Math.sin;
    if (this.landed) { if (!(st.thr > 0.1)) return [0, 0, 0, 0]; this.landed = false; this.reset(); }
    let wsp, T, D = P.rate*Math.PI/180;
    if (this.mode === 'acro') {
      wsp = [st.roll*D, st.pitch*D, -st.yaw*D*0.6]; T = clamp(st.thr, 0, 1)*4*q.Tmax; this.wantV = null;
    } else {
      this.yawSet -= st.yaw*1.8*h;
      const y = this.yawSet, S = this.set, a = [0, 0, 0], v = [0, 0, 0];
      // horizontal axes
      const mv = this.mode === 'gps' && Math.hypot(st.roll, st.pitch) > 0.04;
      const mz = Math.abs(st.thr) > 0.04;
      if (mv) { v[0] = P.vmax*(st.pitch*c(y) + st.roll*sn(y)); v[1] = P.vmax*(st.pitch*sn(y) - st.roll*c(y)); this.holdXY = false; }
      else {
        if (!this.holdXY) { if (Math.hypot(s[3], s[4]) < 0.6) this.holdXY = true; S[0] = s[0]; S[1] = s[1]; }
        const e = [S[0]-s[0], S[1]-s[1]], k = Math.min(1, 6/(Math.hypot(e[0], e[1])+1e-6)); v[0] += e[0]*k; v[1] += e[1]*k;
      }
      if (mz) { v[2] = st.thr > 0 ? st.thr*P.climb : st.thr*Math.min(P.climb, 2.5); this.holdZ = false; }
      else { if (!this.holdZ) { if (Math.abs(s[5]) < 0.3) this.holdZ = true; S[2] = s[2]; } v[2] += clamp(1.5*(S[2]-s[2]), -2.5, P.climb); }
      this.wantV = v;
      const grounded = q.contact && s[2] - q.groundZ < P.h + (q.collider ? P.arm : 0.05) && q.up() > 0.7;
      for (let i = 0; i < 3; i++) {
        const e = clamp(v[i]-s[3+i], -8, 8);
        this.iv[i] = grounded && i < 2 ? 0 : clamp(this.iv[i] + (i < 2 ? 0.8 : 2)*e*h, -6, 6);
        a[i] = (i < 2 ? 2.2 : 5)*e + this.iv[i];
      }
      if (this.mode === 'angle') {
        const t = P.tilt*Math.PI/180, ax = G*Math.tan(st.pitch*t), ay = -G*Math.tan(st.roll*t);
        a[0] = ax*c(y) - ay*sn(y); a[1] = ax*sn(y) + ay*c(y); this.iv[0] = this.iv[1] = 0; S[0] = s[0]; S[1] = s[1];
      }
      a[2] = Math.max(a[2] + G, 0.3*G);
      const ah = Math.hypot(a[0], a[1]), lim = a[2]*Math.tan(P.tilt*Math.PI/180);
      if (ah > lim) { a[0] *= lim/ah; a[1] *= lim/ah; }
      const z = norm(a), yy = norm(cross(z, [c(y), sn(y), 0])), x = cross(yy, z), qd = quatFromAxes(x, yy, z);
      const R = q.R(), up = [R[2], R[5], R[8]];
      T = Math.max(0, q.m*(a[0]*up[0]+a[1]*up[1]+a[2]*up[2]));
      const e = qmul([s[6], -s[7], -s[8], -s[9]], qd), g = e[0] < 0 ? -2*P.ka : 2*P.ka;
      wsp = [clamp(g*e[1], -D, D), clamp(g*e[2], -D, D), clamp(0.4*g*e[3], -2.5, 2.5)];
      if (grounded && v[2] < 0) { T *= 0.2; this.iw = [0, 0, 0]; this.yawSet = q.yaw(); }
    }
    this.wantW = wsp;
    // inner loop: PID on angular rates
    const I = q.I, w = [s[10], s[11], s[12]], tau = [0, 0, 0], f = 1 - Math.exp(-h*2*Math.PI*90);
    for (let i = 0; i < 3; i++) {
      const old = this.gy[i]; this.gy[i] += f*(w[i] + 0.02*q.gauss() - old);
      const e = wsp[i] - this.gy[i], k = i < 2 ? P.kp : P.kp*0.35;
      this.iw[i] = clamp(this.iw[i] + e*h*k*2.5, -60, 60);
      tau[i] = I[i]*(k*e + this.iw[i]);
    }
    // mixer with roll and pitch priority
    const l = q.l, kap = q.kQ/q.kT, r = q.rot, tilt = r.map(p => (tau[0]*p[1] - tau[1]*p[0])/(4*l*l)), cap = q.Tmax;
    const mt = Math.max(...tilt.map(Math.abs)), kt = Math.min(1, 0.5*cap/(mt+1e-9)), min = 0.012*cap, acro = this.mode === 'acro'; for (let i = 0; i < 4; i++) tilt[i] *= kt;
    let base = T/4, yw; const lo = -Math.min(...tilt), hi = cap - Math.max(...tilt);
    if (acro) { // air mode: the average thrust rises when needed, so roll, pitch and yaw work with the throttle closed too
      yw = clamp(tau[2]/(4*kap), -0.2*cap, 0.2*cap); const D = tilt.map((t, i) => t - r[i][2]*yw); base = Math.max(base, min - Math.min(...D));
    } else {
      base = clamp(base, Math.min(lo*0.9, hi), hi);
      const room = Math.max(0, Math.min(base - lo, hi - base)) + 0.05*cap; yw = clamp(tau[2]/(4*kap), -room, room);
    }
    const df = tilt.map((t, i) => t - r[i][2]*yw), V = Math.max(q.V, 1);
    const duty = (b, k, i) => { const Ti = clamp(b + k*df[i], min, cap*1.5), W = Math.sqrt(Ti/(RHO0*q.kT)), K = 0.6*P.Jr/0.02*(W - s[13+i]); return (q.Kt*W + P.R*((RHO0*q.kQ*W*W + K)/q.Kt + P.I0))/V; }; // K: feed-forward against propeller inertia
    // full throttle with a sagging battery: the motors cannot all speed up, so lower the average and keep the difference between them, or the drone stops turning
    const top = (b, k) => Math.max(duty(b, k, 0), duty(b, k, 1), duty(b, k, 2), duty(b, k, 3)); let k = 1;
    if (top(base, 1) > 1) {
      let a = Math.min(base, Math.max(min - Math.min(...df), 0)), b = base;
      if (top(a, 1) > 1) { let x = 0; k = 1; for (let n = 0; n < 7; n++) { const m = (x+k)/2; if (top(a, m) > 1) k = m; else x = m; } base = a; k = x; }
      else { for (let n = 0; n < 9; n++) { const m = (a+b)/2; if (top(m, 1) > 1) b = m; else a = m; } base = a; }
    }
    this.sat = k < 1 || base < T/4 - 0.02*cap;
    return df.map((_, i) => clamp(duty(base, k, i), 0, 1));
  }
}

const api = { Quad, Pilot, MODELS, G, rotm, mul, mulT };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.QuadEngine = api;
})(typeof self !== 'undefined' ? self : this);
