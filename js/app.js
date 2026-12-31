/* The program: scene, controls, radio controller, survey loading, drawing loop. */
{
const $ = id => document.getElementById(id), {Quad, Pilot, MODELS} = QuadEngine, {t: tr, fmt} = I18N, T3 = THREE;
const DEF = {model: 'm3e', wind: 4, from: 315, turb: 15, load: 0, slow: 100, endless: false, fx: {ground: true, vortex: true, gyro: true, blade: true, shelter: true, nav: true}, arrows: true, mode: 'gps', cam: 0, tilt: null, qual: 'auto', tex: 0, vol: 60, snd: true};

const start = data => {
const C = Object.assign({}, DEF, data && data.C); if (!MODELS[C.model]) C.model = DEF.model; C.fx = Object.assign({}, DEF.fx, C.fx);
window.claude?.hot?.snapshot?.(() => ({C}));
const V = new T3.Vector3(), look = new T3.Vector3(), ZZ = new T3.Vector3(0, 0, 1);
const Z = v => new T3.Vector3(v[0], v[1], v[2]);
let seed = 7; const rnd = () => (seed = (seed*16807) % 2147483647)/2147483647;

// ---------- scene (z axis up, as in the engine) ----------
const cv = $('view'), ren = new T3.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'});
const PHONE = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900; let dpr = Math.min(devicePixelRatio, 2); ren.setPixelRatio(dpr); ren.shadowMap.enabled = true; ren.shadowMap.type = T3.PCFSoftShadowMap;
const sc = new T3.Scene(); sc.background = new T3.Color(0x8fbfe0); sc.fog = new T3.Fog(0xc3dbe6, 90, 900);
const sky = new T3.Mesh(), cam = new T3.PerspectiveCamera(60, 1, 0.03, 3000); cam.up.set(0, 0, 1);
const hem = new T3.HemisphereLight(0xdcefff, 0x8a7d55, 1.7); hem.position.set(0, 0, 1); sc.add(hem);
const sun = new T3.DirectionalLight(0xfff0d2, 2.6), SD = new T3.Vector3(-30, -45, 60); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sc.add(sun, sun.target);
const mat = (c, o) => new T3.MeshStandardMaterial(Object.assign({color: c, roughness: .85}, o));
{ // sky gradient
  const g = new T3.SphereGeometry(2000, 24, 16), c = [], p = g.attributes.position, a = new T3.Color(0x3f86c4), b = new T3.Color(0xdbe9ea), k = new T3.Color();
  for (let i = 0; i < p.count; i++) { k.copy(b).lerp(a, Math.pow(Math.max(p.getZ(i)/2000, 0), .6)); c.push(k.r, k.g, k.b); }
  g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); sky.geometry = g; sky.material = new T3.MeshBasicMaterial({vertexColors: true, side: T3.BackSide, fog: false, depthWrite: false}); sky.renderOrder = -5; sky.frustumCulled = false; sc.add(sky);
}
const land = new T3.Group(); sc.add(land);
{ // terrain: dry grass and scrub
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#b3a767'; x.fillRect(0, 0, 1024, 1024);
  const col = ['#a39a5a', '#c3b677', '#94934f', '#b9a76a', '#7f8a48'];
  for (let i = 0; i < 2600; i++) { x.globalAlpha = .1 + rnd()*.25; x.fillStyle = col[rnd()*5|0]; const r = 3 + rnd()*26, X = rnd()*1024, Y = rnd()*1024; for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) { if (X+dx < -40 || X+dx > 1064 || Y+dy < -40 || Y+dy > 1064) continue; x.beginPath(); x.ellipse(X+dx, Y+dy, r, r*.6, i, 0, 7); x.fill(); } }
  for (let i = 0; i < 9000; i++) { x.globalAlpha = .35; x.fillStyle = col[rnd()*5|0]; x.fillRect(rnd()*1024, rnd()*1024, 2, 2); }
  const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(75, 75); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8;
  const m = new T3.Mesh(new T3.PlaneGeometry(3000, 3000), mat(0xffffff, {map: t})); m.receiveShadow = true; land.add(m);
}
// granite ridges on the horizon
[[620, 60, 0x8fa3a4], [900, 130, 0xa3b8c2]].forEach(([r, h, c], j) => {
  const v = [], ix = [], N = 160;
  for (let i = 0; i <= N; i++) { const a = i/N*Math.PI*2, k = .45 + .25*Math.sin(3*a+j) + .18*Math.sin(7*a+2*j) + .08*Math.sin(19*a) + .05*Math.sin(41*a+j); v.push(r*Math.cos(a), r*Math.sin(a), -2, r*1.08*Math.cos(a), r*1.08*Math.sin(a), h*k); if (i < N) { const q = i*2; ix.push(q, q+1, q+2, q+1, q+3, q+2); } }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.setIndex(ix); land.add(new T3.Mesh(g, new T3.MeshBasicMaterial({color: c, side: T3.DoubleSide, fog: false})));
});
// boulders and cork oaks: the engine uses the same spheres for collisions
const obs = [], ico = new T3.SphereGeometry(1, 18, 12);
{ const p = ico.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .96 + .035*Math.sin(4*x+3*y) + .03*Math.sin(5*z+2*x); p.setXYZ(i, x*k, y*k, z*k); } ico.computeVertexNormals(); }
const rocks = [], crowns = [], trunks = [];
const rock = (x, y, z, r) => { rocks.push([x, y, z, r]); obs.push({c: [x, y, z], r}); };
rock(9, 7, .9, 2.2); rock(11.6, 9.2, .4, 1.5); rock(9.4, 7.3, 3.4, 1.1); rock(-10, 14, 1.2, 2.8); rock(-13.5, 12, .3, 1.4);
for (let i = 0; i < 46; i++) { const a = rnd()*6.28, d = 24 + rnd()*110, r = .7 + rnd()*rnd()*4; rock(d*Math.cos(a), 25 + d*Math.sin(a), r*.35, r); }
for (let i = 0; i < 60; i++) { const a = rnd()*6.28, d = 20 + rnd()*130, x = d*Math.cos(a), y = 25 + d*Math.sin(a), h = 2.4 + rnd()*1.8, r = 1.5 + rnd()*1.2;
  if (Math.hypot(x, y) < 12) continue; trunks.push([x, y, h]); for (const [dx, dy, dz, k] of [[0, 0, .5, 1], [r*.8, .3, 0, .75], [-r*.6, -r*.6, .1, .7]]) { const c = [x+dx, y+dy, h+r*.4+dz]; crowns.push([...c, r*k]); obs.push({c, r: r*k*.9}); } }
const inst = (g, m, list, f) => { const o = new T3.InstancedMesh(g, m, list.length), d = new T3.Object3D(), c = new T3.Color(); list.forEach((e, i) => { d.rotation.set(0, 0, 0); f(d, e, i, c); d.updateMatrix(); o.setMatrixAt(i, d.matrix); o.setColorAt(i, c); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; land.add(o); return o; };
inst(ico, mat(0xffffff), rocks, (d, e, i, c) => { d.position.set(e[0], e[1], e[2]); d.scale.setScalar(e[3]); d.rotation.set(i, i*2, i*3); c.setHSL(.07, .1, .62 + .1*Math.sin(i*5)); });
inst(ico, mat(0xffffff), crowns, (d, e, i, c) => { d.position.set(e[0], e[1], e[2]); d.scale.set(e[3], e[3], e[3]*.8); d.rotation.z = i; c.setHSL(.22, .28, .27 + .05*Math.sin(i*3)); });
{ const g = new T3.CylinderGeometry(.16, .28, 1, 7); g.rotateX(Math.PI/2); inst(g, mat(0x7a4a32), trunks, (d, e, i, c) => { d.position.set(e[0], e[1], e[2]/2); d.scale.set(1, 1, e[2]+.8); c.set(0xffffff); }); }
{ const g = new T3.BufferGeometry(), v = [], nn = []; // grass tuft: thin blades fanning out
  for (let i = 0; i < 9; i++) { const a = i*2.4, o = .1 + .16*(i%3)/2, w = .018, c = Math.cos(a), n = Math.sin(a), h = .22 + .05*(i%4); v.push(-n*w, c*w, 0, n*w, -c*w, 0, c*o, n*o, h); nn.push(0, 0, 1, 0, 0, 1, 0, 0, 1); }
  g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(nn, 3)); const l = []; for (let i = 0; i < 2600; i++) { const a = rnd()*6.28, d = 2.5 + 150*Math.sqrt(rnd())*rnd(); l.push([d*Math.cos(a), d*Math.sin(a) + (i%2)*20, .4 + rnd()*1.1]); }
  const o = inst(g, mat(0xffffff, {side: T3.DoubleSide}), l.filter(e => Math.hypot(e[0], e[1]) > 2.2), (d, e, i, c) => { d.position.set(e[0], e[1], 0); d.scale.set(e[2]*1.3, e[2]*1.3, e[2]); c.setHSL(.14 + .08*((i*7%10)/10), .34, .36 + .14*((i*3%10)/10)); }); o.castShadow = false; }
{ // landing pad
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d3222a'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.fill(); x.fillStyle = '#18232b'; x.fillRect(84, 70, 20, 116); x.fillRect(152, 70, 20, 116); x.fillRect(84, 118, 88, 20);
  const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; const m = new T3.Mesh(new T3.CircleGeometry(.9, 40), mat(0xffffff, {map: t})); m.position.z = .012; m.rotation.z = -Math.PI/2; m.receiveShadow = true; land.add(m); }

// ---------- drone ----------
let ship, props, arrows, windArrow;
const arrow = c => { const g = new T3.Group(), m = new T3.MeshBasicMaterial({color: c, depthTest: false, transparent: true}); const a = new T3.CylinderGeometry(.025, .025, 1, 8); a.rotateX(Math.PI/2); a.translate(0, 0, .5); const b = new T3.ConeGeometry(.075, .2, 12); b.rotateX(Math.PI/2); g.s = new T3.Mesh(a, m); g.h = new T3.Mesh(b, m); g.add(g.s, g.h); g.renderOrder = 9; g.s.renderOrder = g.h.renderOrder = 9; return g; };
const setArrow = (g, L, k) => { g.visible = L > .02; const s = Math.max(L, .001); g.s.scale.set(k, k, s*k); g.h.scale.setScalar(k); g.h.position.z = s*k + .08*k; };
const touchR = () => Math.max(.003, Math.min(.012, q.P.arm*.08));
const info = () => { const P = q.P, n = x => fmt(x, x % 1 ? 1 : 0);
  $('minfo').textContent = tr('info', {m: P.m < 1 ? fmt(P.m*1000, P.m < .05 ? 1 : 0) + ' g' : fmt(P.m, 2) + ' kg', w: Math.round(P.arm*2000), b: P.B, d: Math.round(P.D*1000), h: n(P.hover), v: n(P.top), t: fmt(4*q.Tmax/(P.m*9.80665), 1)});
  $('mest').textContent = tr('est', {l: P.est.map(x => tr('e_'+x)).join(', ')}) + (P.nogps ? ' ' + tr('nogps') : ''); };
const build = () => {
  if (ship) { sc.remove(ship); ship.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
  const D = buildDrone(T3, q); ship = D.ship; props = D.props; arrows = q.rot.map(([x, y], i) => { const g = arrow(0xd3222a); g.position.set(x, y, props[i].z+q.P.arm*.05); ship.add(g); return g; });
  if (SC) SC.col.r = touchR(); info();
  sc.add(ship);
};
windArrow = arrow(0x1c5fa8); sc.add(windArrow);

// ---------- simulation ----------
const q = new Quad(C.model); q.obstacles = obs; const p = new Pilot(q); p.mode = C.mode;
const apply = () => { q.wind.speed = C.wind; q.wind.from = C.from; q.wind.turb = C.turb/100; q.setPayload(q.P.pay*C.load/100); q.fx = C.fx; q.endless = C.endless; };
let SC = null;
const reset = (air) => { ev('reset', (air ? 'in the air, ' : 'on the ground, ') + C.model + ', scene ' + (SC ? SC.name : 'Gallura')); if (SC) { const t = SC.start; q.z0 = q.groundZ = t[2]; q.reset([t[0], t[1], t[2]+q.P.h+(air ? 4 : .03)], SC.yaw, air); } else q.reset(air ? [0, 0, 4] : [0, 0, 0], Math.PI/2, air); p.reset(); p.landed = !air; ks.thr = ks.yaw = 0; if (C.mode === 'acro') { sticks.sl.y = -1; place(sticks.sl); } acc = 0; $('msg').hidden = true; camP = null; ui(); };
const ks = {roll: 0, pitch: 0, yaw: 0, thr: 0}, keys = new Set(); let acc = 0, camP = null;

// ---------- on-screen sticks and keyboard ----------
const sticks = {};
const place = s => { s.k.style.left = 50 + s.x*36 + '%'; s.k.style.top = 50 - s.y*36 + '%'; };
for (const id of ['sl', 'sr']) {
  const el = $(id), s = sticks[id] = {el, k: el.querySelector('i'), x: 0, y: 0, id: null};
  const mv = e => { const r = el.getBoundingClientRect(); let x = (e.clientX-r.left-r.width/2)/(r.width*.36), y = -(e.clientY-r.top-r.height/2)/(r.height*.36); const n = Math.max(1, Math.hypot(x, y)); s.x = x/n; s.y = y/n; place(s); };
  el.addEventListener('pointerdown', e => { s.id = e.pointerId; el.setPointerCapture(e.pointerId); mv(e); });
  el.addEventListener('pointermove', e => { if (e.pointerId === s.id) mv(e); });
  const up = e => { if (e.pointerId !== s.id) return; s.id = null; s.x = 0; if (!(id === 'sl' && C.mode === 'acro')) s.y = 0; place(s); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
const ex = x => .55*x + .45*x*x*x;
const read = h => {
  const L = sticks.sl, R = sticks.sr, k = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0), ac = C.mode === 'acro';
  const tgt = {roll: k('ArrowRight', 'ArrowLeft'), pitch: k('ArrowUp', 'ArrowDown'), yaw: k('d', 'a')}; for (const i in tgt) ks[i] += (tgt[i]-ks[i])*Math.min(1, h*9);
  const t = k('w', 's'); if (ac) { if (t && L.id === null) { L.y = Math.max(-1, Math.min(1, L.y + t*h*1.2)); place(L); } } else ks.thr += (t-ks.thr)*Math.min(1, h*9);
  const c = x => Math.max(-1, Math.min(1, x)), S = p.stick;
  const rv = L.id === null && R.id === null ? rc.poll() : (rc.poll(), null);
  if (rv) { if (ac) L.y = rv.thr; S.roll = c(ex(rv.roll)+ks.roll); S.pitch = c(ex(rv.pitch)+ks.pitch); S.yaw = c(ex(rv.yaw)+ks.yaw); S.thr = ac ? Math.pow((rv.thr+1)/2, 1.3) : c(ex(rv.thr)+ks.thr);
    for (const [s, x, y] of [[L, rv.yaw, rv.thr], [R, rv.roll, rv.pitch]]) { s.k.style.left = 50 + x*36 + '%'; s.k.style.top = 50 - y*36 + '%'; } return; }
  S.roll = c(ex(R.x)+ks.roll); S.pitch = c(ex(R.y)+ks.pitch); S.yaw = c(ex(L.x)+ks.yaw); S.thr = ac ? Math.pow((L.y+1)/2, 1.3) : c(ex(L.y)+ks.thr);
  for (const i in S) if (Math.abs(S[i]) < .02 && !(ac && i === 'thr')) S[i] = 0;
};
addEventListener('keydown', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (/INPUT|SELECT/.test(e.target.tagName) || placing) return; if (['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) { keys.add(k); e.preventDefault(); } if (k === 'r') reset(false); });
addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => keys.clear());

// ---------- USB radio controller (Gamepad API) ----------
// cal = {id, map: {thr|yaw|pitch|roll: {a: axis, s: sign, lo, mid, hi}}, act: {action: {b: button} | {a: axis, v: value}}}
const KEY = 'quad-rc-v1', FN = ['thr', 'yaw', 'pitch', 'roll'];
const flog = new FlightLog(PHONE ? 8 : 15), sec = () => performance.now()/1000, ev = (k, t) => flog.event(sec(), k, t); let toastT = 0;
const toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 1500); };
const mark = () => { ev('MARK', C.mode); toast(tr('marked')); if (!$('panel').hidden) logui(); };
const ACT = {mark: ['actMark', mark], mode: ['actMode', () => { const m = ['gps', 'angle', 'acro']; setMode(m[(m.indexOf(C.mode)+1)%3]); }], cam: ['actCam', () => $('cam').click()], res: ['actRes', () => reset(false)]};
const rc = {store: {}, cal: null, id: null, idx: null, wiz: null, learn: null, prev: {}, asked: false};
try { rc.store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
rc.save = () => { rc.store[rc.id] = rc.cal; try { localStorage.setItem(KEY, JSON.stringify(rc.store)); } catch (e) {} };
rc.pads = () => { try { return [...navigator.getGamepads()].filter(g => g && g.connected && g.axes.length >= 2); } catch (e) { rc.blocked = true; return []; } };
rc.live = {n: '', t: 0};
rc.poll = () => {
  const L = rc.pads(), away = rc.id && rc.cal && !L.some(x => x.id === rc.id) && (!rc.lost || performance.now()-rc.lost < 1e4); // never jump to another device just because the radio vanished for an instant
  const g = away ? null : L.find(x => x.index === rc.idx && (x.id === rc.id || !rc.id)) || L.find(x => x.id === rc.id) || L.find(x => rc.store[x.id]) || L.find(x => /dji|2ca3/i.test(x.id)) || L.find(x => x.axes.length >= 4) || L[0];
  if (!g) { if (rc.id) return rc.gap(L); if (rc.blocked && !rc.told) { rc.told = 1; rcui(L); } return null; }
  rc.src = rc.cal ? 1 : 4; const sig = g.axes.join(); if (sig !== rc.sig) { rc.sig = sig; rc.moved = performance.now(); } rc.raw = g;
  if (rc.lost) { const s = (performance.now()-rc.lost)/1000; ev('controller back', 'after ' + s.toFixed(2) + ' s'); rc.lost = 0; rc.cuts.n++; rc.cuts.s = s; rc.cuts.at = new Date(); $('sig').hidden = true; if (rc.was && !q.crash) setMode(rc.was); rc.was = null; rc.prev = {}; rc.live.n = ''; }
  const names = L.map(x => x.index + x.id).join('|');
  if (g.id !== rc.id || g.index !== rc.idx || names !== rc.live.n) { rc.live.n = names; const nw = g.id !== rc.id; rc.id = g.id; rc.idx = g.index; rc.cal = rc.store[g.id] || null; rc.learn = null; rcui(L); ev('controller', `${g.id} index ${g.index}, ${g.axes.length} axes, mapping '${g.mapping}', ${rc.cal ? 'calibrated' : 'not calibrated'}; seen: ${names}`); if (nw && !rc.cal && !rc.asked) { rc.asked = true; startWiz(); } }
  const ax = [...g.axes], bt = g.buttons.map(b => b.pressed || b.value > .5);
  if (!$('panel').hidden) ax.forEach((v, i) => { const e = $('rcax').children[i]; if (e) e.firstChild.style.left = 50 + v*48 + '%'; });
  if (rc.wiz) { stepWiz(ax); return null; }
  if (!rc.cal) return null;
  if (rc.learn) { const l = rc.learn; l.ax ||= ax; l.bt ||= bt; const used = FN.map(f => rc.cal.map[f].a), b = bt.findIndex((x, i) => x && !l.bt[i]), a = ax.findIndex((x, i) => !used.includes(i) && Math.abs(x-l.ax[i]) > .4);
    l.bt = bt; if (b >= 0 || a >= 0) { rc.cal.act[l.k] = b >= 0 ? {b} : {a, v: ax[a]}; rc.prev[l.k] = true; rc.learn = null; rc.save(); rcui(L); } return norm4(ax); }
  for (const k in rc.cal.act) { const t = rc.cal.act[k], on = t.b != null ? !!bt[t.b] : Math.abs(ax[t.a]-t.v) < .25; if (on && rc.prev[k] === false) { ev('controller button', k); ACT[k][1](); } rc.prev[k] = on; }
  return rc.last = norm4(ax);
};
// The browser may lose sight of the controller for an instant: keep the last command for a moment, then hover, and take the flight back as soon as it returns
rc.cuts = {n: 0, s: 0, at: null}; rc.lost = 0;
rc.gap = L => {
  const now = performance.now(); rc.raw = null; if (!rc.lost) { rc.lost = now; ev('controller not seen by the browser', 'left: ' + L.map(x => x.id).join('|')); } rc.src = now-rc.lost < 250 ? 2 : 3; const t = now-rc.lost; if (t < 250) return rc.wiz ? null : rc.last || null;
  if ($('sig').hidden) { $('sig').hidden = false; $('sig').textContent = tr('rcLost'); endWiz(); if (rc.cal && C.mode !== 'gps') { const m = C.mode; setMode('gps'); rc.was = m; } for (const s of [sticks.sl, sticks.sr]) { s.x = s.y = 0; place(s); } rcui(L); }
  return null;
};
const norm4 = ax => { const o = {}; for (const f of FN) { const m = rc.cal.map[f], x = ax[m.a] - m.mid; let v = Math.max(-1, Math.min(1, (x > 0 ? x/(m.hi-m.mid) : x/(m.mid-m.lo))*m.s)); const d = f === 'thr' && C.mode !== 'acro' ? .06 : f === 'thr' ? 0 : .03; o[f] = Math.abs(v) < d ? 0 : (v - Math.sign(v)*d)/(1-d); } return o; };
const STEP = [['w0', 'all'], ['w1', 'thr', 'wl', 0, -24], ['w2', 'yaw', 'wl', 24, 0], ['w3', 'pitch', 'wr', 0, -24], ['w4', 'roll', 'wr', 24, 0], ['w5', 'mid']]; // text key, function, stick, x, y
const startWiz = () => { rc.wiz = {i: 0, lo: null, hi: null, map: {}, cur: null}; showStep(); $('wiz').hidden = false; $('wnext').focus(); };
const endWiz = () => { rc.wiz = null; $('wiz').hidden = true; };
const showStep = () => { const w = rc.wiz, [k, f, st, x, y] = STEP[w.i]; w.from = null; w.t = 0; $('wh').textContent = tr(k); $('wp').textContent = tr(k+'t'); $('wnext').hidden = !!st; $('wnext').textContent = tr(f === 'mid' ? 'finish' : 'next');
  for (const s of ['wl', 'wr']) { $(s).setAttribute('transform', st === s ? `translate(${x} ${y})` : ''); $(s).setAttribute('fill', st === s || !st ? '#d3222a' : '#18232b'); } };
const stepWiz = ax => { const w = rc.wiz, e = STEP[w.i]; w.cur = ax; w.lo = ax.map((v, i) => Math.min(v, w.lo ? w.lo[i] : v)); w.hi = ax.map((v, i) => Math.max(v, w.hi ? w.hi[i] : v));
  if (!e[2]) return; const now = performance.now();
  if (!w.from) { if (!w.s || ax.some((v, i) => Math.abs(v-w.s[i]) > .04)) { w.s = ax; w.t = now; } else if (now - w.t > 350) { w.from = ax; w.t = 0; } return; } // wait until the sticks are still
  const used = Object.values(w.map).map(m => m.a); let a = -1, best = .3;
  ax.forEach((v, i) => { const R = w.hi[i]-w.lo[i]; if (used.includes(i) || R < .5) return; const d = Math.abs(v-w.from[i])/R; if (d > best) { best = d; a = i; } });
  if (a < 0 || a !== w.a) { w.a = a; w.t = now; return; }
  if (now - w.t > 350) { w.map[e[1]] = {a, s: Math.sign(ax[a]-w.from[a])}; w.a = -1; w.i++; showStep(); } };
$('wnext').onclick = () => { const w = rc.wiz; if (!w || !w.cur) return;
  if (w.i === 0) { if (w.lo.filter((v, i) => w.hi[i]-v > .5).length < 4) { $('wp').textContent = tr('w0few'); return; } w.i = 1; showStep(); return; }
  for (const f of FN) { const m = w.map[f]; m.lo = w.lo[m.a]; m.hi = w.hi[m.a]; const c = (m.lo+m.hi)/2, x = w.cur[m.a]; m.mid = f !== 'thr' && Math.abs(x-c) < .2*(m.hi-m.lo) ? x : c; }
  rc.cal = {id: rc.id, map: w.map, act: rc.cal?.act || {}}; rc.prev = {}; rc.save(); endWiz(); rcui(rc.pads()); };
$('wstop').onclick = endWiz; $('rccal').onclick = startWiz;
$('rcsel').onchange = e => { rc.idx = +e.target.value; rc.id = null; };
const rcui = L => {
  $('rccut').hidden = !rc.cuts.n; if (rc.cuts.n) $('rccut').textContent = tr('rcCuts', {n: rc.cuts.n, s: fmt(rc.cuts.s, 1), t: rc.cuts.at.toLocaleTimeString(I18N.lang)});
  $('rcst').textContent = rc.blocked ? tr('rcBlocked') : rc.lost ? tr('rcLost') : rc.id ? tr(rc.cal ? 'rcReady' : 'rcTodo', {n: rc.id.replace(/\s*\(.*\)/, '')}) : tr('rcNone');
  const g = L.find(x => x.index === rc.idx); $('rcax').innerHTML = g ? g.axes.map(() => '<div><i></i></div>').join('') : ''; $('rccal').hidden = !g; $('rccal').textContent = tr(rc.cal ? 'rcAgain' : 'rcCal');
  $('rcsel').hidden = L.length < 2; $('rcsel').replaceChildren(...L.map(x => new Option(x.id, x.index, false, x.index === rc.idx)));
  $('rcact').hidden = !rc.cal; if (rc.cal) $('rcact').innerHTML = Object.entries(ACT).map(([k, [n]]) => { const u = rc.cal.act[k]; return `<button data-k="${k}">${tr(n)}<b>${rc.learn?.k === k ? tr('rcPress') : u ? (u.b != null ? tr('rcBtn', {n: u.b+1}) : tr('rcSw', {n: u.a+1})) : tr('rcAssign')}</b></button>`; }).join('');
};
$('rcact').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; if (rc.learn?.k === k) { rc.learn = null; delete rc.cal.act[k]; rc.save(); } else rc.learn = {k}; rcui(rc.pads()); };

// ---------- interface ----------
const tiltOf = () => C.tilt ?? q.P.cam;
const setMode = m => { if (m === C.mode && m === p.mode) return; ev('mode', m); C.mode = p.mode = m; const s = sticks.sl;
  if (m === 'acro') { const f = q.m*9.80665/(4*q.Tmax); s.y = q.contact ? -1 : Math.min(1, 2*Math.pow(f, 1/1.3)-1); } else { s.y = 0; p.landed = false; p.reset(); } place(s); ui(); };
const ui = () => {
  document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === C.mode));
  $('sll').textContent = tr(C.mode === 'acro' ? 'stickThr' : 'stickAlt');
  $('cam').textContent = tr('cam', {v: tr('cam'+C.cam)});
  for (const i of ['wind', 'from', 'turb', 'load', 'slow', 'model', 'qual', 'tex', 'vol']) $(i).value = C[i]; $('tilt').value = tiltOf(); $('tiltv').textContent = tiltOf() + '°';
  $('windv').textContent = fmt(C.wind, 1) + ' m/s (' + Math.round(C.wind*3.6) + ' km/h)'; $('fromv').textContent = tr('dirs').split(' ')[Math.round(C.from/45)%8] + ' ' + C.from + '°'; $('turbv').textContent = C.turb + '%';
  $('endless').checked = C.endless; $('loadv').textContent = fmt(q.payload*1000, q.P.pay < .03 ? 1 : 0) + ' g'; $('slowv').textContent = C.slow + '%';
  document.querySelectorAll('#fail button').forEach(b => b.setAttribute('aria-pressed', !!q.dead[b.dataset.i]));
};
const lists = () => { // lists that depend on the language
  $('model').innerHTML = [...new Set(Object.values(MODELS).map(m => m.group))].map(g => `<optgroup label="${tr(g)}">` + Object.entries(MODELS).filter(([, m]) => m.group === g).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('') + '</optgroup>').join('');
  $('fx').innerHTML = [['ground', 'fxGround'], ['vortex', 'fxVortex'], ['gyro', 'fxGyro'], ['blade', 'fxBlade'], ['shelter', 'fxShelter'], ['nav', 'fxNav'], ['arrows', 'fxArrows']].map(([k, n]) => `<label class="ck"><input type="checkbox" id="fx-${k}" ${(k === 'arrows' ? C.arrows : C.fx[k]) ? 'checked' : ''}>${tr(n)}</label>`).join(''); $('snd').title = tr('soundTip'); $('lang').value = I18N.lang;
  const cs = $('citysel').value || 'helsinki', rn = new Intl.DisplayNames([I18N.lang], {type: 'region'}); $('citysel').innerHTML = [...new Set(Object.values(CITIES).map(c => c.group))].map(g => `<optgroup label="${rn.of((g || 'fi').toUpperCase())}">` + Object.entries(CITIES).filter(([, c]) => c.group === g).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join('') + '</optgroup>').join(''); $('citysel').value = cs; };
I18N.paint(); lists();
$('lang').onchange = e => { I18N.setLang(e.target.value); lists(); ui(); info(); rcui(rc.pads()); logui(); world(); lastBtn(last); hud = 1; };
$('fx').onchange = e => { const k = e.target.id.slice(3); if (k === 'arrows') C.arrows = e.target.checked; else C.fx[k] = e.target.checked; };
for (const i of ['wind', 'from', 'turb', 'load', 'slow']) $(i).oninput = e => { C[i] = +e.target.value; apply(); ui(); };
$('model').onchange = e => { C.model = e.target.value; C.tilt = null; q.setModel(C.model); apply(); build(); reset(true); };
$('tilt').oninput = e => { C.tilt = +e.target.value; ui(); };
// ---------- flight log ----------
const DG = 180/Math.PI, F2 = {gps: 0, angle: 1, acro: 2}; let recT = 0, wasCrash = false;
const record = paused => {
  const now = performance.now(), dt = recT ? now-recT : 0; recT = now; const s = q.s, y = q.yaw(), c = Math.cos(y), n = Math.sin(y), R = q.R(), S = p.stick, g = rc.raw, w = p.landed ? null : p.wantV, W = p.wantW || [], pad = !!rc.id, t = tiltOf2();
  if (!!q.crash !== wasCrash) { wasCrash = !!q.crash; if (q.crash) ev('CRASH', q.crash.v.toFixed(1) + ' m/s, height ' + (s[2]-q.groundZ).toFixed(1) + ' m'); }
  const o = {dt_ms: dt, source: pad && sticks.sl.id === null && sticks.sr.id === null ? rc.src : 0, mode: F2[p.mode], paused, landed: !!p.landed, contact: !!q.contact, crashed: !!q.crash, focus: document.hasFocus(), loading: SC && SC.city ? SC.city.loading : 0, raw_still_ms: g ? now-rc.moved : null, pad_age_ms: g ? now-g.timestamp : null, buttons: g ? g.buttons.reduce((a, b, i) => a + (i < 24 && b.pressed ? 2**i : 0), 0) : null,
    cmd_roll: S.roll, cmd_pitch: S.pitch, cmd_yaw: S.yaw, cmd_thr: S.thr, want_fwd: w && F2[p.mode] === 0 ? w[0]*c+w[1]*n : null, want_right: w && F2[p.mode] === 0 ? w[0]*n-w[1]*c : null, want_up: w ? w[2] : null, v_fwd: s[3]*c+s[4]*n, v_right: s[3]*n-s[4]*c, v_up: s[5], want_tilt_fwd: p.mode === 'angle' ? S.pitch*t : null, want_tilt_right: p.mode === 'angle' ? S.roll*t : null, tilt_fwd: Math.asin(Math.max(-1, Math.min(1, R[2]*c+R[5]*n)))*DG, tilt_right: Math.asin(Math.max(-1, Math.min(1, R[2]*n-R[5]*c)))*DG,
    want_p: W[0]*DG, want_q: W[1]*DG, want_r: W[2]*DG, p: s[10]*DG, q: s[11]*DG, r: s[12]*DG, x: s[0], y: s[1], z: s[2], height: s[2]-q.groundZ-q.P.h, yaw: y*DG, rpm1: s[13]*9.5493, rpm2: s[14]*9.5493, rpm3: s[15]*9.5493, rpm4: s[16]*9.5493, volt: q.V, soc: q.soc*100, wind: Math.hypot(...q.windAt(s[2])), sim_t: q.t, motors_at_limit: !!p.sat};
  if (g) for (let i = 0; i < Math.min(8, g.axes.length); i++) o['raw'+i] = g.axes[i]; flog.add(now/1000, o, dt > 60 || o.source > 1);
};
const tiltOf2 = () => q.P.tilt;
const logui = () => { const A = flog.analyse(), k = {}; for (const a of A) { const o = k[a.kind] ||= {n: 0, s: 0}; o.n++; o.s = Math.max(o.s, a.s); } $('logst').textContent = tr('logSt', {m: fmt(flog.seconds/60, 1)}); $('logls').replaceChildren(...(A.length ? Object.entries(k).map(([a, o]) => tr('lg_'+a, {n: o.n, s: fmt(o.s, 1)})) : [tr('logOk')]).map(t => { const l = document.createElement('li'); l.textContent = t; return l; })); };
$('logsave').onclick = () => { const d = new Date(), z = x => String(x).padStart(2, '0'), n = `flight-log-${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.csv`;
  const txt = flog.csv({version: '1.4.1', saved: d.toISOString(), browser: navigator.userAgent, page: location.protocol === 'file:' ? 'file' : location.host, framed: top !== self, drone: C.model, mass: q.m.toFixed(3), scene: SC ? SC.name : 'Gallura', endless: C.endless, speed: C.slow, graphics: C.qual, fps: Math.round(pf.fps), controller: rc.id || 'none', calibration: JSON.stringify(rc.cal)}), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type: 'text/csv'})); a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); $('logst').textContent = tr('logSaved', {n}); };
$('logmark').onclick = mark;
for (const [t, k] of [['gamepadconnected', 'gamepad connected'], ['gamepaddisconnected', 'gamepad disconnected']]) addEventListener(t, e => ev(k, e.gamepad.id)); addEventListener('focus', () => ev('page focus')); addEventListener('blur', () => ev('page lost focus')); document.addEventListener('visibilitychange', () => ev(document.hidden ? 'page hidden' : 'page visible'));
$('endless').onchange = e => { C.endless = e.target.checked; apply(); hud = 1; };
$('modes').onclick = e => { const m = e.target.dataset.m; if (m) setMode(m); };
$('fail').onclick = e => { const i = e.target.dataset.i; if (i == null) return; q.dead[i] = q.dead[i] ? 0 : 1; if (q.dead[i]) show(false); ui(); };
$('cam').onclick = () => { C.cam = (C.cam+1)%4; camP = null; ui(); };
$('res').onclick = $('again').onclick = () => reset(false);
const show = v => { $('panel').hidden = !v; if (v) logui(); $('open').setAttribute('aria-expanded', v); if (v) $('close').focus(); };
$('open').onclick = () => show($('panel').hidden); $('close').onclick = () => { show(false); $('open').focus(); };
$('mot').innerHTML = [[0, 30, 32], [1, 82, 32], [3, 30, 92], [2, 82, 92]].map(([i, x, y]) => `<circle cx="${x}" cy="${y}" r="21" fill="none" stroke="#fff5" stroke-width="5"/><circle id="m${i}" cx="${x}" cy="${y}" r="21" fill="none" stroke="#fff" stroke-width="5" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 ${x} ${y})"/><text id="n${i}" x="${x}" y="${y+5}"></text>`).join('');

// ---------- survey scene ----------
let placing = false, job = null; const orb = {t: new T3.Vector3(), r: 50, a: -2, e: .8}, pts = new Map();
const note2 = t => { $('note').textContent = t; $('note').hidden = !t; clearTimeout(note2.t); note2.t = setTimeout(() => $('note').hidden = true, 9000); }; $('note').onclick = () => $('note').hidden = true;
const busy = (t, x) => { $('busy').hidden = t == null; if (t != null) { $('bt').textContent = t; $('bp').style.width = x*100 + '%'; } };
const worker = () => new Worker(URL.createObjectURL(new Blob(['(' + MeshKitFactory + ')(self)'], {type: 'text/javascript'})));
// ground shadow and take-off marker
const shadow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({map: new T3.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4})); m.visible = false; sc.add(m); return m; })();
const shade = () => { const h = q.s[2]-q.groundZ; shadow.visible = !!SC && h < 25; if (!shadow.visible) return; const n = q.groundN || [0, 0, 1]; shadow.position.set(q.s[0]+n[0]*.02, q.s[1]+n[1]*.02, q.groundZ+n[2]*.02); shadow.quaternion.setFromUnitVectors(ZZ, V.set(n[0], n[1], n[2])); shadow.scale.setScalar(q.P.arm*3.2*(1+h*.12)); shadow.material.opacity = .75*Math.pow(1-h/25, 2); };
const pin = new T3.Group(); { const m = new T3.MeshBasicMaterial({color: 0xd3222a, depthTest: false, transparent: true}), c = new T3.Mesh(new T3.RingGeometry(.7, 1, 40), m), g = new T3.ConeGeometry(.45, 1.6, 20); g.rotateX(-Math.PI/2); g.translate(0, 0, 1.1); pin.add(c, new T3.Mesh(g, m)); pin.children.forEach(o => o.renderOrder = 20); pin.visible = false; sc.add(pin); }
const base2 = new T3.Mesh(new T3.CircleGeometry(3000, 48), new T3.MeshBasicMaterial({color: 0x9aa08f})); base2.visible = false; sc.add(base2);

// with many textures, share out the video memory
const share = n => Math.min(C.tex, Math.max(256, 2**Math.floor(Math.log2(Math.sqrt((PHONE ? 6e7 : 5e8)/Math.max(1, n))))));
const texOf = async (blob, max) => { // decodes off the main thread and shrinks to the chosen maximum side
  const o = {premultiplyAlpha: 'none', colorSpaceConversion: 'none'}, lim = Math.min(max, ren.capabilities.maxTextureSize); let b = await createImageBitmap(blob, o); const k = Math.min(1, lim/Math.max(b.width, b.height));
  if (k < 1) { const w = Math.round(b.width*k), h = Math.round(b.height*k); let n; try { n = await createImageBitmap(b, {resizeWidth: w, resizeHeight: h, resizeQuality: 'high', ...o}); } catch (e) {} if (!n || n.width !== w) { n = document.createElement('canvas'); n.width = w; n.height = h; n.getContext('2d').drawImage(b, 0, 0, w, h); } b.close(); b = n; }
  const t = new T3.Texture(b); t.flipY = false; t.colorSpace = T3.SRGBColorSpace; t.anisotropy = PHONE ? 4 : ren.capabilities.getMaxAnisotropy(); t.generateMipmaps = true; t.minFilter = T3.LinearMipmapLinearFilter; t.wrapS = t.wrapT = T3.RepeatWrapping; t.needsUpdate = true; t.px = b.width*b.height; return t; };
const drop = () => { if (!SC) return; sc.remove(SC.g); if (SC.city) { SC.city.dispose(); SC = null; return; } const ts = new Set(); SC.g.traverse(o => { if (o.geometry) { o.geometry.dispose(); if (o.material.map) ts.add(o.material.map); o.material.dispose(); } }); ts.forEach(t => t.dispose()); SC = null; };
const world = () => { const on = !SC; land.visible = on; base2.visible = !on; sun.castShadow = on; q.obstacles = on ? obs : []; q.collider = SC ? SC.col : null; q.floor = 0; if (on) { q.z0 = q.groundZ = 0; } sc.fog.color.set(on ? 0xc3dbe6 : 0xcfdde2); const d = SC ? Math.hypot(SC.dim[0], SC.dim[1]) : 0; sc.fog.near = on ? 90 : 250+d; sc.fog.far = on ? 900 : 1400+3*d; const ct = SC && SC.city; q.alt = ct ? Math.max(0, ct.cfg.h-45) : 0; if (ct) { q.floor = ct.cfg.sea ? -30 : -400; base2.visible = !!ct.cfg.sea; sc.fog.near = 1500; sc.fog.far = 7000; } base2.position.z = ct ? 2-ct.cfg.h : 0; base2.scale.setScalar(ct ? 8 : 1); base2.material.color.set(ct ? 0x6f8a93 : 0x9aa08f); cam.far = ct ? 14000 : 3000; $('credit2').hidden = !ct; $('credit2').textContent = ct ? ct.cfg.credit : ''; $('placesel').hidden = !ct; $('up').hidden = !!ct;
  $('move').hidden = $('home').hidden = on; $('scopt').hidden = on || !!ct; $('scst').textContent = on ? tr('demoScene') : ct ? tr('cityInfo', {n: SC.name}) : tr('sceneInfo', {n: SC.name, d: dims(SC.dim), t: fmt(SC.tris/1e6, 2)}); };
const dims = d => d.map(x => fmt(x, x < 10 ? 1 : 0)).join(' × ');
const openFiles = async (files, opt = {}, again = false) => {
  files = [...files]; if (!files.length || job) return; show(false); busy(tr('s_read'), 0); job = true; let w; const o = {up: opt.up || 'auto', scale: opt.scale || 1, cells: PHONE ? 2.5e6 : 1e7, budget: PHONE ? 9e7 : 7e8};
  try {
    w = worker(); const R = await new Promise((ok, no) => { w.onmessage = e => e.data.ok ? ok(e.data.ok) : e.data.err ? no(Error(tr('er_'+e.data.err[0], {x: e.data.err[1]}))) : busy(tr('s_'+e.data.m), e.data.x); w.onerror = e => { e.preventDefault(); no(Error(tr('er_memory'))); }; w.postMessage({files, opt: o}); });
    drop(); const g = new T3.Group(), T = new Map(); let px = 0, bad = 0; const im = R.mats.filter(m => m.img && R.geoms.some(k => R.mats[k.m] === m));
    const side = share(new Set(im.map(m => m.key || m)).size);
    for (const m of im) { const k = m.key || m; if (!T.has(k)) { busy(tr('s_tex'), .97+.03*T.size/im.length); try { const t = await texOf(m.img, side); ren.initTexture(t); px += t.px; t.image.close?.(); T.set(k, t); } catch (e) { console.warn(m.name, e); bad++; T.set(k, null); } await new Promise(r => setTimeout(r)); } m.t = T.get(k); }
    const M = new Map(), hasC = R.geoms[0].c;
    for (const e of R.geoms) { const m = R.mats[e.m], b = new T3.BufferGeometry(); b.setAttribute('position', new T3.BufferAttribute(e.p, 3)); if (e.u && m.t) b.setAttribute('uv', new T3.BufferAttribute(e.u, 2)); if (e.c && !m.t) b.setAttribute('color', new T3.BufferAttribute(e.c, 3, true)); b.setIndex(new T3.BufferAttribute(e.i, 1));
      b.boundingBox = new T3.Box3(Z(e.lo), Z(e.hi)); b.boundingSphere = b.boundingBox.getBoundingSphere(new T3.Sphere());
      if (!M.has(m)) { let x; if (m.t) x = new T3.MeshBasicMaterial({map: m.t, side: T3.DoubleSide}); else if (hasC) { x = new T3.MeshBasicMaterial({vertexColors: true, side: T3.DoubleSide}); x.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= pow(vColor.rgb, vec3(2.2));'); }; } else { x = new T3.MeshLambertMaterial({color: 0xc9c4b8, flatShading: true, side: T3.DoubleSide}); if (m.color && !m.color.some(isNaN)) x.color.setRGB(...m.color, m.lin ? T3.LinearSRGBColorSpace : T3.SRGBColorSpace); } M.set(m, x); }
      const o = new T3.Mesh(b, M.get(m)); o.matrixAutoUpdate = false; g.add(o); }
    if (R.col.V) { SC = {g, dim: R.dim, name: R.name, tris: R.tris, col: Object.assign(new MeshKit.Collider(R.col), {r: touchR()}), files, opt: o, px, up: R.up, start: [0, 0, 0], yaw: Math.PI/2}; }
    sc.add(g); world(); const c = SC.col.ray([0, 0, R.dim[2]+5], [0, 0, -1], 1e5); setStart(c ? c.p : [0, 0, 0]); if (!again) { C.wind = 0; } apply(); place2(true); ui(); $('axis').value = opt.up || 'auto'; $('unit').value = String(opt.scale || 1);
    const D = Math.max(...R.dim), wr = R.warn.map(([k, v]) => tr('wa_'+k, v)); if (bad) wr.push(tr('wa_badTex')); if (D > 5000) wr.push(tr('wa_big', {d: fmt(D, 0)})); else if (D < 2) wr.push(tr('wa_small', {d: fmt(D, 2)})); else if (PHONE && R.tris > 1.5e6) wr.push(tr('wa_heavy')); note2(wr.join(' ')); keep(files, o, R.name);
  } catch (e) { note2(e.message); if (!SC) world(); } finally { w?.terminate(); job = null; busy(null); }
};
// remembers the last scene on this device
const idb = f => new Promise((ok, no) => { const r = indexedDB.open('quad-scene', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('s', 'readwrite'), q = f(t.objectStore('s')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = t.onabort = () => no(t.error); }; });
const keep = (files, o, name) => { idb(s => s.put({files, opt: {up: o.up, scale: o.scale}, name}, 'last')).then(() => lastBtn({files, opt: o, name})).catch(() => {}); };
let last = null; const lastBtn = x => { last = x; $('last').hidden = !x; if (x) { $('last').textContent = tr('reopen', {n: x.name}); $('last').onclick = () => openFiles(x.files, x.opt); } };
try { idb(s => s.get('last')).then(x => x && lastBtn(x)).catch(() => {}); } catch (e) {}
$('pick').onclick = $('pick2').onclick = () => { $('file').value = ''; $('file').click(); }; $('file').onchange = e => openFiles(e.target.files);
$('axis').onchange = $('unit').onchange = () => openFiles(SC.files, {up: $('axis').value, scale: +$('unit').value}, true);
$('up').onclick = () => { const k = ['z', 'y', '-z', '-y']; openFiles(SC.files, {up: k[(k.indexOf(SC.up)+1)%4], scale: SC.opt.scale}, true); };
$('home').onclick = () => { place2(false); drop(); world(); C.wind = DEF.wind; apply(); show(false); reset(true); };
$('move').onclick = () => { show(false); place2(true); };
$('qual').onchange = e => { C.qual = e.target.value; dpr = C.qual === 'low' ? 1 : Math.min(devicePixelRatio, 2); size(); }; $('tex').onchange = e => { C.tex = +e.target.value; if (SC) openFiles(SC.files, {up: SC.opt.up, scale: SC.opt.scale}, true); };
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drag'); });
addEventListener('drop', async e => { e.preventDefault(); document.body.classList.remove('drag'); const out = [], walk = async n => { if (!n) return; if (n.isFile) out.push(await new Promise((a, b) => n.file(a, b))); else { const r = n.createReader(); for (;;) { const l = await new Promise((a, b) => r.readEntries(a, b)); if (!l.length) break; for (const x of l) await walk(x); } } }; const L = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry?.()), F = [...e.dataTransfer.files]; try { for (const x of L) await walk(x); } catch (x) {} openFiles(out.length ? out : F); });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); note2(tr('wa_gpu')); });

// choosing the take-off point: rotate, move, zoom
const setStart = p => { SC.start = [p[0], p[1], p[2]]; let z = p[2]; for (const r of q.rot) { const h = SC.col.ray([p[0]+r[0], p[1]+r[1], p[2]+.5], [0, 0, -1], 1); if (h && h.n[2] > .5) z = Math.max(z, h.p[2]); } SC.start[2] = z; };
const openCity = async key => { // a whole city, streamed while flying
  if (job) return; show(false); job = true; busy(tr('s_city'), .3); const c = await City.open(T3, ren, key, PHONE, worker); job = null; busy(null); if (!c) { note2(tr('er_city', {n: CITIES[key].name})); return; }
  drop(); SC = {city: c, g: c.group, dim: [900, 900, 60], name: c.cfg.name, tris: 0, px: 0, col: Object.assign(c.col, {r: touchR()}), start: [0, 0, 5], yaw: Math.PI/2, seek: 1}; sc.add(c.group); C.wind = 0; world(); apply();
  $('placesel').replaceChildren(...c.cfg.places.map(([n], i) => new Option(n, i))); place2(true); ui(); };
$('city').onclick = () => openCity($('citysel').value);
// at the chosen place, follow the height of the ground while the pieces arrive
const seek = () => { if (!SC.city || !SC.seek || SC.seek++ % 15) return; const z = SC.city.coarse(SC.start[0], SC.start[1]); if (z == null) return; orb.t.z += z-SC.start[2]; SC.start[2] = z; if (!SC.city.loading && SC.seek > 90) SC.seek = 0; };
$('placesel').onchange = e => { const [, lat, lon] = SC.city.cfg.places[e.target.value], p = SC.city.local(lat, lon); SC.start = [p[0], p[1], 5]; orb.t.set(p[0], p[1], 20); orb.r = 600; SC.seek = 1; };
let wait = 0, still = 0; // the flight pauses while the ground under the drone is still arriving
// while the piece of ground under the drone is arriving the flight goes on: the last known height, or that of the lighter mesh in view, acts as ground
let sup = 0; const support = () => { const s = q.s, c = SC.city; if (wait) return; const base = c.cfg.sea ? -30 : -400, h = SC.col.ray([s[0], s[1], s[2]+.5], [0, 0, -1], 1e3);
  if (h || !c.loading) { if (h) SC.gz = h.p[2]; if (q.floor !== base) { q.floor = base; ev('ground arrived'); } sup = 0; return; } if (q.floor === base) ev('ground piece missing, flying on the light mesh'); if (sup++ % 10 === 0) { const z = c.coarse(s[0], s[1]) ?? SC.gz ?? base; q.floor = Math.min(z, s[2]-q.P.h-.3); } };
const land2 = () => { // the final ground height is known only once the finest pieces are in
  const c = SC.city; if (!wait) return; still = c.loading ? 0 : still+1; wait++; const h = c.col.ray([SC.start[0], SC.start[1], 600], [0, 0, -1], 1200); if ((still > 12 && h) || (wait > 1200 && h)) { wait = 0; setStart(h.p); reset(false); busy(null); } else if (wait > 1800 || still > 90) { wait = 0; busy(null); note2(tr('er_cityHere')); place2(true); } };
const place2 = on => { placing = on; document.body.classList.toggle('placing', on); $('place').hidden = !on; pin.visible = on; ship.visible = !on; shadow.visible = windArrow.visible = false; if (on) { $('msg').hidden = true; $('pn').textContent = SC.city ? SC.name : SC.name + ', ' + dims(SC.dim) + ' m'; const D = Math.hypot(...SC.dim); if (SC.city) orb.t.set(SC.start[0], SC.start[1], SC.start[2]+15); else orb.t.set(0, 0, SC.dim[2]*.3); orb.r = D*.75/Math.min(1, cam.aspect*1.1); orb.a = -2; orb.e = .8; } };
const fly = () => { SC.yaw = orb.a+Math.PI; place2(false); reset(false); if (SC.city) { SC.start[2] = SC.city.coarse(SC.start[0], SC.start[1]) ?? SC.start[2]; wait = 1; still = 0; busy(tr('s_near'), .6); } awake(); }; $('go').onclick = fly;
// a radio controller does not count as activity for the computer: ask it to stay awake
const awake = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch (e) {} }; addEventListener('pointerup', awake, {once: true}); document.addEventListener('visibilitychange', () => { if (!document.hidden) awake(); });
const orbit = () => { orb.e = Math.max(.03, Math.min(1.55, orb.e)); orb.r = Math.max(.5, Math.min(4000, orb.r)); cam.up.set(0, 0, 1); cam.fov = 50; cam.position.set(orb.t.x+orb.r*Math.cos(orb.e)*Math.cos(orb.a), orb.t.y+orb.r*Math.cos(orb.e)*Math.sin(orb.a), orb.t.z+orb.r*Math.sin(orb.e)); cam.near = Math.max(.03, orb.r*.004); cam.lookAt(orb.t); cam.updateProjectionMatrix(); cam.near = .03; pin.position.set(...SC.start); pin.scale.setScalar(orb.r*.022); };
const slide = (dx, dy) => { const k = orb.r*.93/innerHeight, c = Math.cos(orb.a), n = Math.sin(orb.a), u = Math.sin(orb.e); orb.t.x += (n*dx - c*dy*u)*k; orb.t.y += (-c*dx - n*dy*u)*k; orb.t.z += dy*k*Math.cos(orb.e); };
let tap = null, pinch = 0;
cv.addEventListener('pointerdown', e => { if (!placing) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); tap = pts.size === 1 && e.button === 0 ? [e.clientX, e.clientY] : null; pinch = 0; });
cv.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!placing || !o) return; const dx = e.clientX-o[0], dy = e.clientY-o[1]; if (tap && Math.hypot(e.clientX-tap[0], e.clientY-tap[1]) > 7) tap = null; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 1) { if (tap) return; if (e.buttons & 6 || e.shiftKey) slide(dx, dy); else { orb.a -= dx*.006; orb.e += dy*.006; } } else if (pts.size === 2) { slide(dx/2, dy/2); const [a, b] = [...pts.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]); if (pinch) orb.r *= pinch/d; pinch = d; } });
const lift = e => { pts.delete(e.pointerId); pinch = 0; if (!placing || !tap || e.type !== 'pointerup') return; tap = null; orbit(); cam.updateMatrixWorld(); const v = new T3.Vector3(e.clientX/innerWidth*2-1, 1-e.clientY/innerHeight*2, .5).unproject(cam).sub(cam.position).normalize(), h = SC.city ? SC.city.pick(cam, e.clientX/innerWidth*2-1, 1-e.clientY/innerHeight*2) : SC.col.ray(cam.position.toArray(), v.toArray(), 1e5); if (h) { if (h.n[2] < .6 && !SC.city) note2(tr('wa_steep')); else { SC.seek = 0; setStart(h.p); $('note').hidden = true; } } };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { if (placing) { e.preventDefault(); orb.r *= Math.exp(e.deltaY*.0012); } }, {passive: false});

// ---------- audio: starts at the first tap, as browsers require ----------
let au = null, wasHit = 0; const sound = () => { if (!C.snd) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (!au) au = new RotorAudio(new A({latencyHint: 'interactive'})); if (au.c.state !== 'running') au.c.resume(); } catch (e) { console.warn(e); } };
for (const k of ['pointerup', 'keydown', 'click']) addEventListener(k, sound, true);
const sndUi = () => { $('snd').setAttribute('aria-pressed', C.snd); $('volv').textContent = C.vol + '%'; }; const mute = () => { C.snd = !C.snd; if (C.snd) sound(); sndUi(); };
$('snd').onclick = mute; $('vol').oninput = e => { C.vol = +e.target.value; if (!C.snd && C.vol) { C.snd = true; sound(); } sndUi(); }; sndUi();
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'l' && !placing && !/INPUT|SELECT/.test(e.target.tagName)) mark(); if (e.key.toLowerCase() === 'm' && !/INPUT|SELECT/.test(e.target.tagName)) mute(); }); document.addEventListener('visibilitychange', () => { if (au) document.hidden ? au.c.suspend() : C.snd && au.c.resume(); });
const sndState = off => { const s = q.s, a = q.P.arm, in1 = C.cam === 1, dx = s[0]-cam.position.x, dy = s[1]-cam.position.y, dz = s[2]-cam.position.z, D = Math.max(.01, Math.hypot(dx, dy, dz)), w = q.windAt(s[2]-q.z0), air = Math.hypot(s[3]-w[0], s[4]-w[1], s[5]-w[2]); V.setFromMatrixColumn(cam.matrixWorld, 0);
  // chase views use a scaled distance; from the ground the true distance counts
  const d = in1 ? .3 : C.cam !== 2 ? D/a*.18 : D, occ = SC && C.cam === 2 && D > 1 ? !!SC.col.ray([s[0], s[1], s[2]], [-dx/D, -dy/D, -dz/D], D-.3) : false;
  return {w: s.slice(13, 17), wh: Math.sqrt(q.P.m*9.80665/(4*1.225*q.kT)), I: q.out.tm, R: q.Rr, B: q.P.B, size: Math.max(.45, Math.min(1.7, Math.pow(q.P.m/.9, .28))), d, vr: C.cam === 2 ? (s[3]*dx+s[4]*dy+s[5]*dz)/D : 0, pan: in1 ? 0 : (V.x*dx+V.y*dy+V.z*dz)/D*(C.cam === 2 ? 1 : .5), occ, air: in1 ? air : 0, slow: C.slow/100, vol: off || !C.snd ? 0 : Math.pow(C.vol/100, 1.6)*1.5}; };
const hear = off => { if (!au || au.c.state !== 'running') return; au.update(sndState(off)); if (hitMax > .8 && !wasHit && !off) au.hit(hitMax); wasHit = hitMax > .8 || (wasHit && q.contact) ? 1 : 0; hitMax = 0; }; let hitMax = 0;

// performance: the resolution adapts to the graphics card
const gpuName = (() => { const g = ren.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1').replace(/^[^,]*, /, '').replace(/ Direct3D.*| \(0x.*|, D3D.*|, OpenGL.*/g, ''); })();
const pf = {n: 0, t: 0, fps: 0, top: 9, wait: 0};
const perf = () => { const now = performance.now(); pf.n++; if (!pf.t || now-pf.t > 4000) { pf.t = now; pf.n = 0; return; } if (now-pf.t < 1000) return; const f = pf.fps = pf.n*1000/(now-pf.t); pf.n = 0; pf.t = now; $('tf').textContent = Math.round(f) + ' fps'; pf.wait--; const full = Math.min(devicePixelRatio, 2);
  if (C.qual === 'auto' && !window.HOLD) { if (f < 42 && dpr > .6 && pf.wait <= 0) { pf.top = dpr*.99; dpr = Math.max(.6, dpr*.85); pf.wait = 2; size(); } else if (f > 57 && dpr < Math.min(full, pf.top) && pf.wait < -6) { dpr = Math.min(full, pf.top, dpr*1.1); pf.wait = 2; size(); } else if (pf.wait < -60) { pf.top = 9; pf.wait = 0; } }
  if (!$('panel').hidden) $('gpu').textContent = tr('gpu', {g: gpuName, f: Math.round(f), t: fmt(ren.info.render.triangles/1e6, 2), r: Math.round(dpr/devicePixelRatio*100)}) + (SC && !SC.city ? tr('gpuTex', {m: Math.round(SC.px*5.33/1048576)}) : '.'); };

// ---------- drawing ----------
let then = 0, hud = 0, spin = 0;
const frame = (dt) => {
  if (placing) { recT = 0; seek(); orbit(); sky.position.copy(cam.position); if (SC.city) SC.city.update(cam, ren, null, undefined, true); ren.render(sc, cam); perf(dt); hear(true); return; }
  const sl = C.slow/100; read(dt); acc += dt*sl; let n = 0;
  if (SC && SC.city) support(); const paused = !!(SC && SC.city && wait); if (paused) acc = 0;
  else if (SC && SC.city && p.landed && !q.crash && q.t > .1 && Math.abs(q.s[2]-q.P.h-q.groundZ) > .2) { const h = SC.col.ray([q.s[0], q.s[1], q.s[2]+40], [0, 0, -1], 300); if (h) { const y = SC.yaw; setStart(h.p); SC.yaw = q.yaw(); reset(false); SC.yaw = y; } } // finer ground arrived under the resting drone
  while (acc >= .001 && n++ < 60) { q.step(p.step(.001)); if (q.out.hit > hitMax) hitMax = q.out.hit; acc -= .001; } if (n >= 60) acc = 0;
  record(paused);
  const s = q.s, a = q.P.arm; ship.position.set(s[0], s[1], s[2]); ship.quaternion.set(s[7], s[8], s[9], s[6]);
  props.forEach((r, i) => { const w = s[13+i]; r.a += r.dir*Math.min(w*dt*sl, 1.1); r.bl.rotation.z = r.a; r.disc.material.opacity = Math.min(.3, w/1500); r.bl.visible = w*sl < 500; });
  const ho = q.m*9.80665/4; arrows.forEach((g, i) => { setArrow(g, C.arrows && C.cam !== 1 && C.cam !== 3 ? q.out.T[i]/ho*.55 : 0, a*2.2); });
  const w = q.windAt(s[2]), W = Math.hypot(...w); if (W > .05) windArrow.quaternion.setFromUnitVectors(ZZ, V.set(w[0]/W, w[1]/W, w[2]/W)); windArrow.position.set(s[0], s[1], s[2]+a*3.6); setArrow(windArrow, C.arrows && C.cam !== 1 && C.cam !== 3 ? W*.12 : 0, a*2.2); if (W < .3) windArrow.visible = false;
  // camera
  const y = q.yaw(), c = Math.cos(y), n2 = Math.sin(y), tall = cam.aspect < 1;
  if (C.cam === 1) { ship.visible = false; const R = q.R(), t = tiltOf()/57.3, ct = Math.cos(t), st = Math.sin(t); cam.up.set(R[2], R[5], R[8]); cam.position.set(s[0]+R[0]*a*.6, s[1]+R[3]*a*.6, s[2]+R[6]*a*.6+a*.1); cam.lookAt(V.set(cam.position.x+R[0]*ct+R[2]*st, cam.position.y+R[3]*ct+R[5]*st, cam.position.z+R[6]*ct+R[8]*st)); cam.fov = tall ? 95 : 75; }
  else { ship.visible = true; cam.up.set(0, 0, 1);
    if (C.cam === 3) { const t = y+Math.PI*.82+(spin += dt*.25), D = a*(tall ? 6.4 : 4.4); cam.position.set(s[0]+Math.cos(t)*D, s[1]+Math.sin(t)*D, Math.max(s[2]+D*.42, q.groundZ+.02)); cam.lookAt(look.set(s[0], s[1], s[2])); cam.fov = 40; }
    else if (C.cam === 0) { const D = a*(tall ? 11 : 7.5), g = [s[0]-c*D, s[1]-n2*D, Math.max(s[2]+D*.38, .25)]; if (!camP) camP = Z(g); const k = 1 - Math.exp(-dt*5), kz = V.set(g[0], g[1], g[2]); camP.lerp(kz, k); const e = camP.distanceTo(kz); if (e > D*.9) camP.lerp(kz, 1-D*.9/e); cam.position.copy(camP);
      if (SC) { const v = [camP.x-s[0], camP.y-s[1], camP.z-s[2]], L = Math.hypot(...v), h = SC.col.ray([s[0], s[1], s[2]], v.map(x => x/L), L+.15); if (h) cam.position.set(s[0], s[1], s[2]).addScaledVector(V.set(v[0]/L, v[1]/L, v[2]/L), Math.max(a*1.6, h.t-.15)); } cam.lookAt(look.set(s[0]+c*a, s[1]+n2*a, s[2]+a*.2)); cam.fov = 58; }
    else { if (SC) cam.position.set(SC.start[0]-Math.cos(SC.yaw)*6-Math.sin(SC.yaw)*2, SC.start[1]-Math.sin(SC.yaw)*6+Math.cos(SC.yaw)*2, SC.start[2]+1.7); else cam.position.set(2.5, -7, 1.7); cam.lookAt(look.set(s[0], s[1], s[2])); cam.fov = Math.max(8, Math.min(55, 2*Math.atan(a*11/cam.position.distanceTo(look))*57.3)); } }
  cam.near = Math.max(.006, Math.min(.03, a*.25)); cam.updateProjectionMatrix();
  const e = Math.max(6, Math.min(s[2]*1.2+6, 40)), sc2 = sun.shadow.camera; if (Math.abs(sc2.right-e) > 1.5) { sc2.left = sc2.bottom = -e; sc2.right = sc2.top = e; sc2.near = 1; sc2.far = 220; sc2.updateProjectionMatrix(); }
  sun.target.position.set(s[0], s[1], Math.max(s[2]*.5, 0)); sun.position.copy(sun.target.position).add(SD);
  sky.position.copy(cam.position); if (SC && SC.city) { SC.city.update(cam, ren, wait ? [SC.start[0], SC.start[1], SC.start[2]+4] : q.s, wait ? undefined : [s[3], s[4], s[5]], !!wait); land2(); } shade(); ren.render(sc, cam); perf(dt); hear(false);
  if ((hud += dt) > .1) { hud = 0;
    $('tz').textContent = fmt(Math.max(0, s[2]-q.groundZ-q.P.h), 1) + ' m'; $('tv').textContent = fmt(Math.hypot(s[3], s[4]), 1) + ' m/s'; $('tw').textContent = fmt(Math.abs(s[5]) < .05 ? 0 : s[5], 1) + ' m/s'; $('ta').textContent = Math.round(Math.acos(Math.max(-1, Math.min(1, q.up())))*57.3) + '°'; $('tp').textContent = Math.round(Math.max(0, q.V*q.Ib)) + ' W'; $('tb').textContent = (C.endless ? '∞ ' : Math.round(q.soc*100) + '% ') + fmt(q.V, 1) + ' V';
    const wm = Math.sqrt(q.Tmax/(1.225*q.kT)); for (let i = 0; i < 4; i++) { $('m'+i).setAttribute('stroke-dasharray', Math.min(100, s[13+i]/wm*100) + ' 100'); $('m'+i).setAttribute('stroke', q.dead[i] ? '#ff6b6b' : '#fff'); $('n'+i).textContent = q.dead[i] ? tr('stopped') : fmt(s[13+i]*.00954930, 1) + 'k'; }
    const g = q.crash ? tr('crash', {v: fmt(q.crash.v, 1)}) : q.soc <= 0 ? tr('flat') : ''; if (g && $('msg').hidden) { $('msgt').textContent = g; $('msg').hidden = false; } }
};
const size = () => { ren.setPixelRatio(dpr); const w = innerWidth, h = innerHeight; ren.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
for (const [k, v] of [['tex', PHONE ? 2048 : 8192]]) if (!C[k]) C[k] = v;
apply(); build(); reset(true); ui();
window.SIM = {openCity, get waiting() { return wait; }, sndState, get au() { return au; }, openFiles, fly, get SC() { return SC; }, get dpr() { return dpr; }, rc, q, p, frame, C, setMode, reset, ui};
const loop = now => { requestAnimationFrame(loop); if (window.HOLD) return; const dt = Math.min(.05, (now-then)/1000 || .016); then = now; frame(dt); };
requestAnimationFrame(loop);
};
try { const h = window.claude?.hot; h?.ready ? h.ready(start) : start(h?.data ?? {}); }
catch (e) { $('msgt').textContent = tr('no3d'); $('again').hidden = true; $('msg').hidden = false; }
}
