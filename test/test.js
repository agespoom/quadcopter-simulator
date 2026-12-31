// Physics, collisions, file reading and translations. Run with: npm test
const assert = require('assert'), E = require('../js/engine.js'), K = require('../js/mesh.js'), I = require('../js/i18n.js'), G = E.G;
const run = (q, p, T, cb) => { for (let i = 0; i < T*1000; i++) { q.step(p ? p.step(.001) : [0, 0, 0, 0]); cb && cb(); } };
let n = 0; const ok = (name, c, v = '') => { assert(c, name + ' ' + v); n++; console.log('ok  ' + name, v); };

{ // free fall without air: exact position, conserved angular momentum
  const q = new E.Quad('naz5'); q.fx = {}; q.vi = [0, 0, 0, 0]; q.P.CdA = [0, 0, 0]; q.reset([0, 0, 500]); q.dead = [1, 1, 1, 1]; q.s[10] = 8; q.s[11] = 1; q.s[12] = 5;
  const L = () => E.mul(q.R(), q.s.slice(10, 13).map((x, i) => x*q.I[i])), a = L(); run(q, null, 5); const b = L();
  ok('free fall', Math.abs(500-.5*G*25-q.s[2]) < 1e-6); ok('angular momentum', Math.hypot(...a.map((x, i) => x-b[i]))/Math.hypot(...a) < 1e-9);
}
for (const k in E.MODELS) {
  const P = E.MODELS[k], q = new E.Quad(k); q.reset([0, 0, 20], 0, true); const p = new E.Pilot(q); run(q, p, 8);
  const T = q.out.T.reduce((a, b) => a+b)/(q.m*G), min = P.Ah*60/q.Ib;
  ok(P.name + ': hover', Math.abs(T-1) < 2e-3 && Math.abs(q.s[2]-20) < .2); ok('  endurance', Math.abs(min/P.hover-1) < .12, `${min.toFixed(1)} min, published or estimated ${P.hover}`);
  p.stick.pitch = 1; run(q, p, 10); p.stick.pitch = 0; run(q, p, 8); ok('  flies forward and stops', !q.crash && Math.hypot(q.s[3], q.s[4]) < .5);
  q.reset([0, 0, 0]); p.reset(); p.stick.thr = 1; run(q, p, 1.5); p.stick.thr = -1; run(q, p, 14); ok('  take-off and landing', !q.crash && q.s[2] < P.h+.03);
}
(async () => {
  // a georeferenced floor with a wall, written as OBJ
  const v = [[-20, -20, 0], [20, -20, 0], [20, 20, 0], [-20, 20, 0], [-5, 6, 0], [5, 6, 0], [5, 6, 6], [-5, 6, 6]].map(([x, y, z]) => `v ${508900+x} ${4527750+y} ${540+z}`), f = new Blob([v.join('\n') + '\nf 1 2 3 4\nf 5 6 7 8\n']); f.name = 'a.obj';
  const o = await K.load([f], {}, () => {}); ok('OBJ', o.tris === 4 && o.up === 'z' && Math.abs(o.dim[2]-6) < 1e-3 && o.org[1] === 4527750);
  const c = new K.Collider(o.col); ok('ray', Math.abs(c.ray([0, 0, 2], [0, 1, 0], 99).t-6) < 1e-3);
  for (const v0 of [3, 15, 45]) { const q = new E.Quad('m3e'); q.collider = c; q.reset([0, 0, 2], Math.PI/2, true); q.s[4] = v0; run(q, null, 1.5); ok('wall not crossed at ' + v0 + ' m/s', q.s[1] < 6.01); }
  { // tiles with levels of detail: branches may end early
    const N = ['T_+0_+0_L18_0', 'T_+0_+0_L19_00', 'T_+0_+0_L19_01', 'T_+0_+0_L20_000', 'T_+0_+0_L20_001', 'T_+1_+0_L18_0'].map((x, i) => ({name: x + '.obj', size: [1, 2, 2, 4, 4, 1][i]})), L = b => K.pickLevel(N, b).files.map(f => f.name.slice(8, -4)).sort().join(' ');
    ok('finest level', L(99) === 'L18_0 L19_01 L20_000 L20_001', L(99)); ok('coarser level when it does not fit', L(5) === 'L18_0 L19_00 L19_01', L(5));
    const q = (x, n) => { const f = new Blob([[[x, 0], [x+5, 0], [x+5, 5], [x, 5]].map(p => `v ${p[0]} ${p[1]} 0`).join('\n') + '\nf 1 2 3 4\n']); f.name = n; return f; }, o = await K.load([q(0, 'a.obj'), q(5, 'b.obj')], {}, () => {}); ok('several OBJ files together', o.tris === 4 && o.dim[0] === 10);
  }
  { // old city tiles, glTF 1.0, rewritten as glTF 2.0
    global.self = global; global.MeshKit = K; require('../js/city.js'); const J = {asset: {version: 1}, buffers: {b: {}}, bufferViews: {i: {byteOffset: 0, byteLength: 6}, p: {byteOffset: 8, byteLength: 36}, t: {byteOffset: 44, byteLength: 24}, im: {byteOffset: 68, byteLength: 4}}, accessors: {a: {bufferView: 'i', componentType: 5123, count: 3, type: 'SCALAR', byteStride: 2}, b: {bufferView: 'p', componentType: 5126, count: 3, type: 'VEC3', byteStride: 12}, c: {bufferView: 't', componentType: 5126, count: 3, type: 'VEC2'}}, extensions: {CESIUM_RTC: {center: [1, 2, 3]}}, images: {x: {extensions: {KHR_binary_glTF: {bufferView: 'im', mimeType: 'image/jpeg'}}}}, textures: {tt: {source: 'x'}}, materials: {m: {values: {diffuse: 'tt', shininess: 1}}}, meshes: {g: {primitives: [{indices: 'a', material: 'm', attributes: {POSITION: 'b', TEXCOORD_0: 'c'}}]}}, nodes: {n: {meshes: ['g']}, r: {children: ['n'], matrix: [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1]}}, scene: 's', scenes: {s: {nodes: ['r']}}};
    const j = Buffer.from(JSON.stringify(J)), jp = Buffer.concat([j, Buffer.alloc((4-j.length%4)%4, 32)]), body = Buffer.alloc(72, 7), h = Buffer.alloc(20); h.write('glTF'); h.writeUInt32LE(1, 4); h.writeUInt32LE(20+jp.length+72, 8); h.writeUInt32LE(jp.length, 12); const b = Buffer.alloc(28); b.write('b3dm'); b.writeUInt32LE(1, 4); const all = Buffer.concat([b, h, jp, body]), o = Buffer.from(upgradeB3dm(new Uint8Array(all).buffer)), fl = o.readUInt32LE(12), g = 28+fl, G2 = JSON.parse(o.subarray(g+20, g+20+o.readUInt32LE(g+12)));
    ok('glTF 1.0 city tiles', o.readUInt32LE(g+4) === 2 && g % 8 === 0 && o.length === o.readUInt32LE(8) && JSON.parse(o.subarray(28, g)).RTC_CENTER[2] === 3 && G2.materials[0].pbrMetallicRoughness.baseColorTexture.index === 0 && G2.nodes[1].children[0] === 0 && G2.nodes[2].mesh === 0 && o.subarray(-72).every(x => x === 7));
    ok('every city has a credit, a place and a ground height', Object.values(CITIES).every(c => c.credit && c.places.length && c.h > 0), Object.keys(CITIES).length + ' cities');
  }
  { // flight log: anomalies found in a scripted flight
    const L = new (require('../js/log.js'))(1), q = new E.Quad('m3e'), p = new E.Pilot(q); q.fx.nav = false; q.reset([0, 0, 20], 0, true); p.reset();
    const go = (s, f) => { for (let i = 0; i < s*50; i++) { const st = f(i); for (let k = 0; k < 20; k++) q.step(p.step(.001)); T += .02; L.add(T, {dt_ms: 20, source: 1, mode: 0, paused: 0, landed: 0, crashed: 0, cmd_pitch: p.stick.pitch, raw_still_ms: 5, want_fwd: p.wantV[0], want_right: -p.wantV[1], want_up: p.wantV[2], v_fwd: q.s[3], v_right: -q.s[4], v_up: q.s[5], ...st}); } }; let T = 0;
    p.stick.pitch = .6; go(6, () => ({})); p.stick.pitch = -.6; go(6, () => ({})); p.stick.pitch = 0; p.stick.thr = .7; go(4, () => ({})); p.stick.thr = 0; go(2, () => ({})); ok('log: a normal flight has no anomalies', L.analyse().length === 0, JSON.stringify(L.analyse()));
    go(1, () => ({source: 3})); go(1, () => ({})); go(3.5, () => ({want_fwd: 8, v_fwd: 0})); go(1, () => ({})); L.event(T, 'MARK'); const a = L.analyse(); ok('log: lost signal and missing response found', a.length === 2 && a[0].kind === 'lost' && Math.abs(a[0].s-1) < .05 && a[1].kind === 'noresp', JSON.stringify(a));
    const c2 = L.csv({drone: 'm3e'}).trim().split('\n'), rows = c2.filter(x => x[0] !== '#'); ok('log: CSV', rows.length === L.size+1 && rows.every(r => r.split(',').length === rows[0].split(',').length) && c2.some(x => /EVENT .*MARK/.test(x))); go(70, () => ({})); ok('log: memory is limited', L.size === L.cap);
  }
  { // the drone keeps turning at full throttle with a used battery, and with the throttle closed
    const bad = []; for (const k in E.MODELS) for (const thr of [1, 0]) for (const [j, ax] of ['roll', 'pitch', 'yaw'].entries()) { const q = new E.Quad(k), p = new E.Pilot(q); q.reset([0, 0, 3000], 0, true); q.soc = .5; p.mode = 'acro'; p.reset(); p.stick.thr = .6; run(q, p, .5); p.stick.thr = thr; run(q, p, 3); p.stick[ax] = .3; run(q, p, .5); const r = q.s[10+j]/p.wantW[j]; if (r < .7 || r > 1.2) bad.push([k, thr, ax, r.toFixed(2)].join(' ')); }
    ok('commands work at full and closed throttle', !bad.length, bad.join(', '));
  }
  { // physics: translational lift, endless battery, shelter from the wind, sensor drift
    const W = v => { const q = new E.Quad('m3e'); q.fx.nav = false; q.reset([0, 0, 50], 0, true); const p = new E.Pilot(q); p.stick.pitch = v/q.P.vmax; let w = 0; for (let i = 0; i < 12000; i++) { q.step(p.step(.001)); if (i >= 10000) w += q.V*q.Ib/2000; } return w; }, a = W(0), b1 = W(9), d = W(18); ok('forward flight takes less power, fast flight more', b1 < a*.9 && d > a*1.3, [a, b1, d].map(x => x.toFixed(0) + ' W').join(', '));
    const q = new E.Quad('m3e'), p = new E.Pilot(q); q.endless = true; q.reset([0, 3, 2], 0, true); p.reset(); q.wind = {speed: 8, from: 0, turb: 0}; q.collider = c; let far = 0; run(q, p, 20, () => far = Math.max(far, Math.hypot(q.s[0], q.s[1]-3))); ok('endless battery', q.soc === 1); ok('sheltered by the wall', q.sh > .5 && Math.hypot(...q.windAt(2)) < 5, q.sh.toFixed(2)); ok('hovers in place', far < .8 && !q.crash, far.toFixed(2) + ' m');
  }
  const las = new Blob(['x']); las.name = 'a.las'; await assert.rejects(K.load([las], {}, () => {}), e => e.key === 'cloud'); n++;
  const [a, b] = [I.TXT.en, I.TXT.it].map(x => Object.keys(x).sort().join()); ok('English and Italian have the same texts', a === b);
  const html = require('fs').readFileSync(__dirname + '/../index.html', 'utf8'); for (const m of html.matchAll(/data-ta?="(\w+)"/g)) assert(I.TXT.en[m[1]], 'missing text ' + m[1]);
  const app = require('fs').readFileSync(__dirname + '/../js/app.js', 'utf8'); for (const m of app.matchAll(/\btr\('(\w+)'[,)]/g)) assert(I.TXT.en[m[1]], 'missing text ' + m[1]);
  for (const m of require('fs').readFileSync(__dirname + '/../js/mesh.js', 'utf8').matchAll(/fail\('(\w+)'/g)) assert(I.TXT.en['er_' + m[1]], 'missing text er_' + m[1]);
  console.log('\n' + n + ' checks passed');
})().catch(e => { console.error(e); process.exit(1); });
