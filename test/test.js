// Physics, collisions, file reading and translations. Run with: npm test
const assert = require('assert'), E = require('../js/engine.js'), K = require('../js/mesh.js'), I = require('../js/i18n.js'), G = E.G;
const run = (q, p, T, cb) => { for (let i = 0; i < T*1000; i++) { q.step(p ? p.step(.001) : [0, 0, 0, 0]); cb && cb(); } };
let n = 0; const ok = (name, c, v = '') => { assert(c, name + ' ' + v); n++; console.log('ok  ' + name, v); };

{ // free fall without air: exact position, conserved angular momentum
  const q = new E.Quad('naz5'); q.fx = {}; q.P.CdA = [0, 0, 0]; q.reset([0, 0, 500]); q.dead = [1, 1, 1, 1]; q.s[10] = 8; q.s[11] = 1; q.s[12] = 5;
  const L = () => E.mul(q.R(), q.s.slice(10, 13).map((x, i) => x*q.I[i])), a = L(); run(q, null, 5); const b = L();
  ok('free fall', Math.abs(500-.5*G*25-q.s[2]) < 1e-6); ok('angular momentum', Math.hypot(...a.map((x, i) => x-b[i]))/Math.hypot(...a) < 1e-9);
}
for (const k in E.MODELS) {
  const P = E.MODELS[k], q = new E.Quad(k); q.reset([0, 0, 20], 0, true); const p = new E.Pilot(q); run(q, p, 8);
  const T = q.out.T.reduce((a, b) => a+b)/(q.m*G), min = P.Ah*60/q.Ib;
  ok(P.name + ': hover', Math.abs(T-1) < 2e-3 && Math.abs(q.s[2]-20) < .02); ok('  endurance', Math.abs(min/P.hover-1) < .12, `${min.toFixed(1)} min, published or estimated ${P.hover}`);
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
  const las = new Blob(['x']); las.name = 'a.las'; await assert.rejects(K.load([las], {}, () => {}), e => e.key === 'cloud'); n++;
  const [a, b] = [I.TXT.en, I.TXT.it].map(x => Object.keys(x).sort().join()); ok('English and Italian have the same texts', a === b);
  const html = require('fs').readFileSync(__dirname + '/../index.html', 'utf8'); for (const m of html.matchAll(/data-ta?="(\w+)"/g)) assert(I.TXT.en[m[1]], 'missing text ' + m[1]);
  const app = require('fs').readFileSync(__dirname + '/../js/app.js', 'utf8'); for (const m of app.matchAll(/\btr\('(\w+)'[,)]/g)) assert(I.TXT.en[m[1]], 'missing text ' + m[1]);
  for (const m of require('fs').readFileSync(__dirname + '/../js/mesh.js', 'utf8').matchAll(/fail\('(\w+)'/g)) assert(I.TXT.en['er_' + m[1]], 'missing text er_' + m[1]);
  console.log('\n' + n + ' checks passed');
})().catch(e => { console.error(e); process.exit(1); });
