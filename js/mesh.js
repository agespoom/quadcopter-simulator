/* MeshKit — reads survey meshes (OBJ, GLB/glTF, PLY, also zipped), prepares them for the graphics card
   and builds the collision grid. No dependencies. The same file runs in the page, as a Web Worker and in Node.
   Intermediate format: P Float64 xyz per vertex, T Float32 uv, C Uint8 rgb per vertex, fv/ft per-corner indices, fm material per triangle. */
function MeshKitFactory(root) {
'use strict';
const NO = 0xFFFFFFFF, base = s => s.split(/[\\/]/).pop().toLowerCase(), ext = s => (s.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase();
const fail = (m, x) => { const e = new Error(m); e.key = m; e.x = x; throw e; }; // m: text key in i18n.js

// ---------- OBJ: two passes over the bytes, double-precision coordinates ----------
function parseOBJ(b, tick) {
  const n = b.length; let nv = 0, nt = 0, nf = 0, p = 0;
  const eol = i => { const j = b.indexOf(10, i); return j < 0 ? n : j; }, ws = c => c === 32 || c === 9;
  let next = 0;
  while (p < n) {
    while (p < n && ws(b[p])) p++;
    const c = b[p], d = b[p+1], e = eol(p);
    if (c === 118) { if (ws(d)) nv++; else if (d === 116) nt++; }
    else if (c === 102 && ws(d)) { let k = 0, i = p+1; while (i < e) { while (i < e && (ws(b[i]) || b[i] === 13)) i++; if (i >= e) break; k++; while (i < e && !ws(b[i]) && b[i] !== 13) i++; } if (k > 2) nf += k-2; }
    p = e+1; if (p > next) { tick && tick(p/n*.3); next = p + n/20; }
  }
  if (!nv) fail('noVerts');
  if (!nf) fail('noFaces');
  const P = new Float64Array(nv*3), T = nt ? new Float32Array(nt*2) : null, fv = new Uint32Array(nf*3), ft = nt ? new Uint32Array(nf*3).fill(NO) : null, fm = new Uint16Array(nf);
  let C = null, v = 0, t = 0, f = 0, m = 0; const mats = [], mi = new Map(), libs = [], txt = new TextDecoder();
  const num = e => { // floating-point number from bytes
    while (p < e && ws(b[p])) p++; if (p >= e || b[p] === 13) return NaN;
    let s = 1, x = 0, k = 0, c = b[p]; if (c === 45) { s = -1; p++; } else if (c === 43) p++;
    while (p < e && (c = b[p]) > 47 && c < 58) { x = x*10 + c - 48; p++; }
    if (c === 46 && p < e) { p++; while (p < e && (c = b[p]) > 47 && c < 58) { if (k < 15) { x = x*10 + c - 48; k++; } p++; } }
    let ex = 0; if (p < e && (b[p] === 101 || b[p] === 69)) { p++; let q = 1; if (b[p] === 45) { q = -1; p++; } else if (b[p] === 43) p++; while (p < e && b[p] > 47 && b[p] < 58) ex = ex*10 + b[p++] - 48; ex *= q; }
    if (p < e && !ws(b[p]) && b[p] !== 13) { while (p < e && !ws(b[p])) p++; return NaN; }
    return s*(k ? x/Math.pow(10, k) : x)*(ex ? Math.pow(10, ex) : 1);
  };
  const int = () => { let s = 1, x = 0; if (b[p] === 45) { s = -1; p++; } while (b[p] > 47 && b[p] < 58) x = x*10 + b[p++] - 48; return s*x; };
  p = 0; next = 0;
  while (p < n) {
    while (p < n && ws(b[p])) p++;
    const c = b[p], d = b[p+1], e = eol(p);
    if (c === 118 && ws(d)) {
      p++; P[v*3] = num(e); P[v*3+1] = num(e); P[v*3+2] = num(e);
      const r = num(e); if (r === r) { const g = num(e), l = num(e); if (l === l) { if (!C) C = new Uint8Array(nv*3).fill(200); const k = r > 1 || g > 1 || l > 1 ? 1 : 255; C[v*3] = r*k; C[v*3+1] = g*k; C[v*3+2] = l*k; } }
      v++;
    } else if (c === 118 && d === 116) { p += 2; T[t*2] = num(e); T[t*2+1] = 1 - num(e); t++; }
    else if (c === 102 && ws(d)) {
      p++; let k = 0, a = 0, at = NO, q = 0, qt = NO;
      while (p < e) {
        while (p < e && (ws(b[p]) || b[p] === 13)) p++; if (p >= e) break;
        let i = int(), j = 0; if (b[p] === 47) { p++; if (b[p] !== 47) j = int(); } while (p < e && !ws(b[p]) && b[p] !== 13) p++;
        i = i < 0 ? v+i : i-1; j = j < 0 ? t+j : j > 0 ? j-1 : NO; if (i < 0 || i >= nv) i = 0; if (j >= nt) j = NO;
        if (k === 0) { a = i; at = j; } else if (k > 1) { const o = f*3; fv[o] = a; fv[o+1] = q; fv[o+2] = i; if (ft) { ft[o] = at; ft[o+1] = qt; ft[o+2] = j; } fm[f++] = m; }
        q = i; qt = j; k++;
      }
    } else if (c === 117 || c === 109) {
      const l = txt.decode(b.subarray(p, e)).trim();
      if (l.startsWith('usemtl')) { const s = l.slice(6).trim(); if (!mi.has(s)) { mi.set(s, mats.length); mats.push({name: s}); } m = mi.get(s); }
      else if (l.startsWith('mtllib')) libs.push(l.slice(6).trim());
    }
    p = e+1; if (p > next) { tick && tick(.3 + p/n*.7); next = p + n/40; }
  }
  if (!mats.length) mats.push({name: ''});
  return {P, T, C, fv, ft, fm, mats, libs, up: 'z'};
}
function parseMTL(s) {
  const o = {}; let c = null;
  for (const l0 of s.split(/\r?\n/)) { const l = l0.trim(), k = l.split(/\s+/)[0].toLowerCase(), r = l.slice(k.length).trim();
    if (k === 'newmtl') c = o[r] = {}; else if (c && k === 'map_kd') c.img = r.replace(/^(-\w+\s+(-?[\d.]+\s+|on\s+|off\s+)+)+/i, ''); else if (c && k === 'kd') c.color = r.split(/\s+/).slice(0, 3).map(Number); }
  return o;
}

// ---------- PLY: ascii and binary ----------
function parsePLY(b, tick) {
  const head = new TextDecoder().decode(b.subarray(0, Math.min(b.length, 65536))), h = head.indexOf('end_header'); if (h < 0) fail('ply');
  const start = head.indexOf('\n', h)+1, L = head.slice(0, h).split(/\r?\n/), els = []; let fmt = '', img = null;
  for (const l of L) { const w = l.trim().split(/\s+/); if (w[0] === 'format') fmt = w[1]; else if (w[0] === 'comment' && /texturefile/i.test(w[1] || '')) img = img || w.slice(2).join(' '); else if (w[0] === 'element') els.push({n: w[1], c: +w[2], p: []}); else if (w[0] === 'property') els[els.length-1].p.push(w[1] === 'list' ? {n: w[4], ct: w[2], t: w[3]} : {n: w[2], t: w[1]}); }
  const LE = fmt !== 'binary_big_endian', asc = fmt === 'ascii', dv = new DataView(b.buffer, b.byteOffset, b.byteLength); let p = start;
  const S = {char: 1, int8: 1, uchar: 1, uint8: 1, short: 2, int16: 2, ushort: 2, uint16: 2, int: 4, int32: 4, uint: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8};
  const G = {char: 'getInt8', int8: 'getInt8', uchar: 'getUint8', uint8: 'getUint8', short: 'getInt16', int16: 'getInt16', ushort: 'getUint16', uint16: 'getUint16', int: 'getInt32', int32: 'getInt32', uint: 'getUint32', uint32: 'getUint32', float: 'getFloat32', float32: 'getFloat32', double: 'getFloat64', float64: 'getFloat64'};
  const td = new TextDecoder(), rd = asc ? () => { while (b[p] <= 32) p++; const s = p; while (p < b.length && b[p] > 32) p++; return +td.decode(b.subarray(s, p)); } : t => { const x = dv[G[t]](p, LE); p += S[t]; return x; };
  let P, C = null, T = null, fv = [], ft = null; const ve = els.find(e => e.n === 'vertex'), fe = els.find(e => e.n === 'face');
  if (!ve) fail('noVerts'); if (!fe || !fe.c) fail('noFaces');
  for (const e of els) {
    if (e === ve) {
      P = new Float64Array(e.c*3); const at = e.p.map(q => ({x: 0, y: 1, z: 2, red: 3, green: 4, blue: 5, r: 3, g: 4, b: 5, s: 6, u: 6, texture_u: 6, t: 7, v: 7, texture_v: 7})[q.n] ?? -1);
      if (at.includes(3)) C = new Uint8Array(e.c*3); if (at.includes(6)) T = new Float32Array(e.c*2); const cs = e.p.some((q, i) => at[i] === 3 && /float|double/.test(q.t)) ? 255 : 1;
      for (let i = 0; i < e.c; i++) { for (let k = 0; k < at.length; k++) { const x = rd(e.p[k].t), a = at[k]; if (a < 0) continue; if (a < 3) P[i*3+a] = x; else if (a < 6) C[i*3+a-3] = x*cs; else T[i*2+a-6] = a === 7 ? 1-x : x; } if (!(i & 262143) && tick) tick(i/e.c*.5); }
    } else if (e === fe) {
      const wedge = e.p.some(q => q.n === 'texcoord'); let cap = e.c*3, F = new Uint32Array(cap), W = wedge ? new Float32Array(cap*2) : null, k = 0;
      for (let i = 0; i < e.c; i++) {
        let id = null, uv = null;
        for (const q of e.p) { if (!q.ct) { rd(q.t); continue; } const c = rd(q.ct), a = new Array(c); for (let j = 0; j < c; j++) a[j] = rd(q.t); if (/vert/.test(q.n)) id = a; else if (q.n === 'texcoord') uv = a; }
        if (!id) continue;
        for (let j = 2; j < id.length; j++) { if (k+3 > cap) { cap *= 2; const N = new Uint32Array(cap); N.set(F); F = N; if (W) { const M = new Float32Array(cap*2); M.set(W); W = M; } }
          for (const a of [0, j-1, j]) { F[k] = id[a]; if (W && uv && uv.length >= id.length*2) { W[k*2] = uv[a*2]; W[k*2+1] = 1-uv[a*2+1]; } k++; } }
        if (!(i & 262143) && tick) tick(.5 + i/e.c*.5);
      }
      fv = F.slice(0, k); if (W) { T = W.slice(0, k*2); ft = new Uint32Array(k); for (let i = 0; i < k; i++) ft[i] = i; }
    } else for (let i = 0; i < e.c; i++) for (const q of e.p) { if (q.ct) { const c = rd(q.ct); for (let j = 0; j < c; j++) rd(q.t); } else rd(q.t); }
  }
  return {P, T, C, fv, ft: ft || (T ? fv : null), fm: new Uint16Array(fv.length/3), mats: [{name: '', img}], libs: [], up: 'z'};
}

// ---------- GLB / glTF ----------
async function parseGLTF(b, find, isGLB) {
  let J, bin = null; const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (isGLB) { if (dv.getUint32(0, true) !== 0x46546C67) fail('glb'); let p = 12; while (p+8 <= b.length) { const l = dv.getUint32(p, true), t = dv.getUint32(p+4, true), d = b.subarray(p+8, p+8+l); if (t === 0x4E4F534A) J = JSON.parse(new TextDecoder().decode(d)); else if (t === 0x004E4942 && !bin) bin = d; p += 8+l; } }
  else J = JSON.parse(new TextDecoder().decode(b));
  const bad = (J.extensionsRequired || []).filter(x => /draco|meshopt|basisu|webp|avif/i.test(x) && !/webp/i.test(x)); if (bad.length) fail('compressed', bad.join(', '));
  const data = async u => { if (/^data:/.test(u)) { const s = atob(u.split(',')[1]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; } const f = find(decodeURIComponent(u)); if (!f) fail('missing', u); return new Uint8Array(await f.arrayBuffer()); };
  const bufs = []; for (const x of J.buffers || []) bufs.push(x.uri ? await data(x.uri) : bin);
  const view = i => { const v = J.bufferViews[i], d = bufs[v.buffer]; return {d, o: d.byteOffset + (v.byteOffset || 0), n: v.byteLength, s: v.byteStride}; };
  const N = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4}, K = {5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1]};
  const acc = (i, A) => { const a = J.accessors[i], n = N[a.type], [g, z, mx] = K[a.componentType], out = new A(a.count*n); if (a.bufferView == null) return out; const v = view(a.bufferView), st = v.s || z*n, o = v.o + (a.byteOffset || 0), D = new DataView(v.d.buffer), k = a.normalized ? 1/mx : 1; for (let q = 0; q < a.count; q++) for (let c = 0; c < n; c++) out[q*n+c] = D[g](o + q*st + c*z, true)*k; return out; };
  const mats = (J.materials || []).map((m, i) => { const r = m.pbrMetallicRoughness || {}, t = r.baseColorTexture || m.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture || m.emissiveTexture; let img = null; if (t) { const x = J.textures[t.index], im = J.images[x.source ?? x.extensions?.EXT_texture_webp?.source]; if (im) { if (im.bufferView != null) { const v = view(im.bufferView); img = new Blob([new Uint8Array(v.d.buffer, v.o, v.n)], {type: im.mimeType || 'image/jpeg'}); } else img = im.uri; } } return {name: m.name || 'm'+i, img, color: r.baseColorFactor ? r.baseColorFactor.slice(0, 3) : null, lin: true}; });
  for (const m of mats) if (typeof m.img === 'string' && /^data:/.test(m.img)) m.img = new Blob([await data(m.img)]);
  mats.push({name: '', color: null}); const parts = [];
  const mm = (a, c) => { const o = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j*4+i] += a[k*4+i]*c[j*4+k]; return o; };
  const walk = (i, M) => {
    const o = J.nodes[i]; let L = o.matrix; if (!L) { const [x, y, z, w] = o.rotation || [0, 0, 0, 1], [a, c, d] = o.scale || [1, 1, 1], t = o.translation || [0, 0, 0]; L = [(1-2*(y*y+z*z))*a, 2*(x*y+w*z)*a, 2*(x*z-w*y)*a, 0, 2*(x*y-w*z)*c, (1-2*(x*x+z*z))*c, 2*(y*z+w*x)*c, 0, 2*(x*z+w*y)*d, 2*(y*z-w*x)*d, (1-2*(x*x+y*y))*d, 0, t[0], t[1], t[2], 1]; } M = mm(M, L);
    if (o.mesh != null) for (const r of J.meshes[o.mesh].primitives) { if ((r.mode ?? 4) !== 4) continue; const V = acc(r.attributes.POSITION, Float64Array); for (let k = 0; k < V.length; k += 3) { const x = V[k], y = V[k+1], z = V[k+2]; V[k] = M[0]*x+M[4]*y+M[8]*z+M[12]; V[k+1] = M[1]*x+M[5]*y+M[9]*z+M[13]; V[k+2] = M[2]*x+M[6]*y+M[10]*z+M[14]; }
      let c = null; if (r.attributes.COLOR_0 != null) { const a = acc(r.attributes.COLOR_0, Float32Array), n = N[J.accessors[r.attributes.COLOR_0].type]; c = new Uint8Array(V.length); for (let k = 0; k < V.length/3; k++) for (let q = 0; q < 3; q++) c[k*3+q] = 255*Math.pow(Math.max(0, Math.min(1, a[k*n+q])), 1/2.2); }
      parts.push({V, U: r.attributes.TEXCOORD_0 != null ? acc(r.attributes.TEXCOORD_0, Float32Array) : null, c, I: r.indices != null ? acc(r.indices, Uint32Array) : null, m: r.material ?? mats.length-1}); }
    for (const k of o.children || []) walk(k, M);
  };
  const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], sc = J.scenes ? J.scenes[J.scene || 0].nodes : (J.nodes || []).map((_, i) => i); for (const i of sc || []) walk(i, id);
  if (!parts.length) fail('noTris');
  let nv = 0, nf = 0; for (const q of parts) { nv += q.V.length/3; nf += (q.I ? q.I.length : q.V.length/3)/3 | 0; }
  const P = new Float64Array(nv*3), T = parts.some(q => q.U) ? new Float32Array(nv*2) : null, C = parts.some(q => q.c) ? new Uint8Array(nv*3).fill(255) : null, fv = new Uint32Array(nf*3), fm = new Uint16Array(nf); let v = 0, f = 0;
  for (const q of parts) { P.set(q.V, v*3); if (q.U) T.set(q.U, v*2); if (q.c) C.set(q.c, v*3); const k = (q.I ? q.I.length : q.V.length/3)/3 | 0; for (let i = 0; i < k*3; i++) fv[f*3+i] = v + (q.I ? q.I[i] : i); fm.fill(q.m, f, f+k); f += k; v += q.V.length/3; }
  return {P, T, C, fv, ft: T ? fv : null, fm, mats, libs: [], up: 'y'};
}

// ---------- ZIP: reads only the files it needs ----------
async function unzip(z) { // also ZIP64, for archives over 4 GB
  const big = (v, o) => Number(v.getBigUint64(o, true)), tail = new DataView(await z.slice(Math.max(0, z.size-65600)).arrayBuffer()); let e = tail.byteLength-22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) fail('zip');
  let n = tail.getUint16(e+10, true), size = tail.getUint32(e+12, true), off = tail.getUint32(e+16, true);
  if (e >= 20 && tail.getUint32(e-20, true) === 0x07064b50) { const o = big(tail, e-12), r = new DataView(await z.slice(o, o+56).arrayBuffer()); n = big(r, 32); size = big(r, 40); off = big(r, 48); }
  const d = new DataView(await z.slice(off, off+size).arrayBuffer()), out = []; let p = 0;
  for (let i = 0; i < n; i++) { const m = d.getUint16(p+10, true), nl = d.getUint16(p+28, true), xl = d.getUint16(p+30, true), cl = d.getUint16(p+32, true), name = new TextDecoder().decode(new Uint8Array(d.buffer, p+46, nl)); let cs = d.getUint32(p+20, true), us = d.getUint32(p+24, true), lo = d.getUint32(p+42, true);
    for (let q = p+46+nl, x = q+xl; q+4 <= x; q += 4+d.getUint16(q+2, true)) if (d.getUint16(q, true) === 1) { let k = q+4; if (us === NO) { us = big(d, k); k += 8; } if (cs === NO) { cs = big(d, k); k += 8; } if (lo === NO) lo = big(d, k); }
    p += 46+nl+xl+cl;
    if (name.endsWith('/') || /__MACOSX|\/\._/.test(name)) continue;
    const get = async () => { const h = new DataView(await z.slice(lo, lo+30).arrayBuffer()), s = lo+30+h.getUint16(26, true)+h.getUint16(28, true), b = z.slice(s, s+cs); return m === 0 ? b : new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob(); };
    out.push({name, size: us, get, arrayBuffer: async () => (await get()).arrayBuffer()}); }
  return out;
}

// ---------- preparation: axes, origin, GPU chunks, collision grid ----------
function build(R, opt, tick) {
  const {P, T, C, fv, ft, fm, mats} = R, nv = P.length/3, nf = fv.length/3, S = opt.scale || 1; let up = opt.up;
  if (!up || up === 'auto') { // surveyed surfaces face upwards: the mean normal tells which axis is vertical
    let y = 0, z = 0, A = 0; const st = Math.max(1, nf/200000 | 0);
    for (let f = 0; f < nf; f += st) { const a = fv[f*3]*3, b = fv[f*3+1]*3, c = fv[f*3+2]*3, ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2], nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx; y += ny; z += nz; A += Math.hypot(nx, ny, nz); }
    y = Math.abs(y)/(A || 1); z = Math.abs(z)/(A || 1); up = Math.max(y, z) > .25 && Math.max(y, z) > 1.3*Math.min(y, z) ? (z > y ? 'z' : 'y') : R.up;
  }
  const lo = [1e300, 1e300, 1e300], hi = [-1e300, -1e300, -1e300], used = new Uint8Array(nv); for (let i = 0; i < fv.length; i++) used[fv[i]] = 1;
  for (let i = 0; i < nv; i++) { const x = P[i*3], y = P[i*3+1], z = P[i*3+2]; let a = x, b = y, c = z; if (up === 'y') { b = -z; c = y; } else if (up === '-y') { b = z; c = -y; } else if (up === '-z') { b = -y; c = -z; }
    P[i*3] = a *= S; P[i*3+1] = b *= S; P[i*3+2] = c *= S; if (!used[i] || !(a-a === 0 && b-b === 0 && c-c === 0)) continue;
    if (a < lo[0]) lo[0] = a; if (a > hi[0]) hi[0] = a; if (b < lo[1]) lo[1] = b; if (b > hi[1]) hi[1] = b; if (c < lo[2]) lo[2] = c; if (c > hi[2]) hi[2] = c; }
  const org = [(lo[0]+hi[0])/2, (lo[1]+hi[1])/2, lo[2]], Q = new Float32Array(nv*3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { const x = P[i*3+k]-org[k]; Q[i*3+k] = x-x === 0 ? x : 0; }
  const D = [hi[0]-lo[0], hi[1]-lo[1], hi[2]-lo[2]]; tick && tick('geo', .1);
  // chunks by material and area, so the GPU skips what is out of view
  const nm = mats.length, g = nm > 40 ? 1 : Math.max(1, Math.min(32, Math.ceil(Math.sqrt(nf/90000)))), // with many materials the tiles already split the area
     key = new Uint32Array(nf), cnt = new Uint32Array(nm*g*g+1);
  for (let f = 0; f < nf; f++) { const a = fv[f*3]*3, b = fv[f*3+1]*3, c = fv[f*3+2]*3, x = Math.min(g-1, ((Q[a]+Q[b]+Q[c])/3/(D[0] || 1)+.5)*g | 0), y = Math.min(g-1, ((Q[a+1]+Q[b+1]+Q[c+1])/3/(D[1] || 1)+.5)*g | 0); cnt[(key[f] = fm[f]*g*g + Math.max(0, y)*g + Math.max(0, x))+1]++; }
  for (let i = 1; i < cnt.length; i++) cnt[i] += cnt[i-1]; const pos = cnt.slice(), ord = new Uint32Array(nf); for (let f = 0; f < nf; f++) ord[pos[key[f]]++] = f;
  const geoms = [], slot = new Int32Array(nv).fill(-1); // chain from a vertex to its copies with different uv
  for (let k = 0; k < cnt.length-1; k++) { const s = cnt[k], e = cnt[k+1]; if (s === e) continue; const n = (e-s)*3, I = new Uint32Array(n), vs = new Uint32Array(n), ts = new Uint32Array(n), nx = new Int32Array(n); let c = 0;
    for (let i = s, o = 0; i < e; i++) for (let q = 0; q < 3; q++) { const w = ord[i]*3+q, v = fv[w], t = ft ? ft[w] : 0; let j = slot[v]; while (j >= 0 && ts[j] !== t) j = nx[j]; if (j < 0) { j = c++; vs[j] = v; ts[j] = t; nx[j] = slot[v]; slot[v] = j; } I[o++] = j; }
    const p = new Float32Array(c*3), u = T ? new Float32Array(c*2) : null, cl = C ? new Uint8Array(c*3) : null; let l = [1e9, 1e9, 1e9], h = [-1e9, -1e9, -1e9];
    for (let j = 0; j < c; j++) { const v = vs[j]; slot[v] = -1; for (let q = 0; q < 3; q++) { const x = p[j*3+q] = Q[v*3+q]; if (x < l[q]) l[q] = x; if (x > h[q]) h[q] = x; if (cl) cl[j*3+q] = C[v*3+q]; } if (u && ts[j] !== NO) { u[j*2] = T[ts[j]*2]; u[j*2+1] = T[ts[j]*2+1]; } }
    geoms.push({p, u, c: cl, i: c < 65536 ? new Uint16Array(I) : I, m: k/(g*g) | 0, lo: l, hi: h}); }
  tick && tick('col', .55);
  return {geoms, col: makeGrid(Q, fv, D, opt.cells || 1e7), dim: D, org, up, tris: nf, mats};
}
function makeGrid(V, F, D, max) {
  const nf = F.length/3, pad = .5, lo = [-D[0]/2-pad, -D[1]/2-pad, -pad], sz = [D[0]+2*pad, D[1]+2*pad, D[2]+2*pad]; let A = 0;
  for (let f = 0; f < nf; f += 1 + (nf/1e5 | 0)) { const a = F[f*3]*3, b = F[f*3+1]*3, c = F[f*3+2]*3; A += Math.hypot((V[b+1]-V[a+1])*(V[c+2]-V[a+2])-(V[b+2]-V[a+2])*(V[c+1]-V[a+1]), (V[b+2]-V[a+2])*(V[c]-V[a])-(V[b]-V[a])*(V[c+2]-V[a+2]), (V[b]-V[a])*(V[c+1]-V[a+1])-(V[b+1]-V[a+1])*(V[c]-V[a])); }
  let c = Math.max(.2, Math.cbrt(sz[0]*sz[1]*sz[2]/max), Math.min(2, 1.2*Math.sqrt(A/(nf/(1 + (nf/1e5 | 0))))));
  for (;;) {
    const n = sz.map(x => Math.max(1, Math.ceil(x/c))), start = new Uint32Array(n[0]*n[1]*n[2]+1), h = c/2*1.001; let list = null, tot = 0, cur = null;
    for (let pass = 0; pass < 2; pass++) {
      for (let f = 0; f < nf; f++) {
        const a = F[f*3]*3, b = F[f*3+1]*3, d = F[f*3+2]*3, ax = V[a]-lo[0], ay = V[a+1]-lo[1], az = V[a+2]-lo[2], bx = V[b]-lo[0], by = V[b+1]-lo[1], bz = V[b+2]-lo[2], cx = V[d]-lo[0], cy = V[d+1]-lo[1], cz = V[d+2]-lo[2];
        const x0 = Math.min(ax, bx, cx)/c | 0, x1 = Math.max(ax, bx, cx)/c | 0, y0 = Math.min(ay, by, cy)/c | 0, y1 = Math.max(ay, by, cy)/c | 0, z0 = Math.min(az, bz, cz)/c | 0, z1 = Math.max(az, bz, cz)/c | 0, big = (x1-x0+1)*(y1-y0+1)*(z1-z0+1) > 4; let nx = 0, ny = 0, nz = 0, r = 0;
        if (big) { const ux = bx-ax, uy = by-ay, uz = bz-az, vx = cx-ax, vy = cy-ay, vz = cz-az; nx = uy*vz-uz*vy; ny = uz*vx-ux*vz; nz = ux*vy-uy*vx; r = h*(Math.abs(nx)+Math.abs(ny)+Math.abs(nz)); }
        for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (big && Math.abs(((x+.5)*c-ax)*nx + ((y+.5)*c-ay)*ny + ((z+.5)*c-az)*nz) > r) continue; const k = x + n[0]*(y + n[1]*z); if (pass) list[cur[k]++] = f; else { start[k+1]++; tot++; } }
        if (!pass && tot > 8e7) break;
      }
      if (tot > 8e7) break; if (!pass) { for (let i = 1; i < start.length; i++) start[i] += start[i-1]; list = new Uint32Array(tot); cur = start.slice(0, -1); }
    }
    if (tot > 8e7) { c *= 1.7; continue; }
    return {V, F, lo, n, c, start, list};
  }
}

// ---------- collisions and rays ----------
class Collider {
  constructor(g) { Object.assign(this, g); this.seen = new Uint32Array(g.F.length/3); this.tag = 0; this.near = []; this.at = null; this.k = 0; this.r = .012; }
  // first triangle hit by o + t·d (d is a unit vector)
  ray(o, d, max) {
    const {V, F, lo, n, c, start, list} = this; let t0 = 0, t1 = max;
    for (let i = 0; i < 3; i++) { const h = lo[i]+n[i]*c; if (Math.abs(d[i]) < 1e-12) { if (o[i] < lo[i] || o[i] > h) return null; } else { let a = (lo[i]-o[i])/d[i], b = (h-o[i])/d[i]; if (a > b) [a, b] = [b, a]; if (a > t0) t0 = a; if (b < t1) t1 = b; } }
    if (t0 > t1) return null;
    const x = [0, 0, 0], st = [0, 0, 0], tm = [0, 0, 0], td = [0, 0, 0]; for (let i = 0; i < 3; i++) { x[i] = Math.max(0, Math.min(n[i]-1, Math.floor((o[i]+d[i]*(t0+1e-9)-lo[i])/c))); st[i] = d[i] > 0 ? 1 : -1; td[i] = Math.abs(d[i]) < 1e-12 ? Infinity : c/Math.abs(d[i]); tm[i] = td[i] === Infinity ? Infinity : (lo[i]+(x[i]+(d[i] > 0 ? 1 : 0))*c-o[i])/d[i]; }
    const tag = ++this.tag; let best = max, hit = -1;
    for (;;) {
      const k = x[0]+n[0]*(x[1]+n[1]*x[2]);
      for (let i = start[k]; i < start[k+1]; i++) { const f = list[i]; if (this.seen[f] === tag) continue; this.seen[f] = tag;
        const a = F[f*3]*3, b = F[f*3+1]*3, e = F[f*3+2]*3, ux = V[b]-V[a], uy = V[b+1]-V[a+1], uz = V[b+2]-V[a+2], vx = V[e]-V[a], vy = V[e+1]-V[a+1], vz = V[e+2]-V[a+2], px = d[1]*vz-d[2]*vy, py = d[2]*vx-d[0]*vz, pz = d[0]*vy-d[1]*vx, det = ux*px+uy*py+uz*pz; if (Math.abs(det) < 1e-14) continue;
        const wx = o[0]-V[a], wy = o[1]-V[a+1], wz = o[2]-V[a+2], u = (wx*px+wy*py+wz*pz)/det; if (u < -1e-6 || u > 1.000001) continue; const qx = wy*uz-wz*uy, qy = wz*ux-wx*uz, qz = wx*uy-wy*ux, v = (d[0]*qx+d[1]*qy+d[2]*qz)/det; if (v < -1e-6 || u+v > 1.000001) continue; const t = (vx*qx+vy*qy+vz*qz)/det; if (t >= 0 && t < best) { best = t; hit = f; } }
      const i = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : (tm[1] < tm[2] ? 1 : 2); if (best <= tm[i] || tm[i] > t1) break; x[i] += st[i]; if (x[i] < 0 || x[i] >= n[i]) break; tm[i] += td[i];
    }
    if (hit < 0) return null; const N = this.normal(hit); if (N[0]*d[0]+N[1]*d[1]+N[2]*d[2] > 0) { N[0] = -N[0]; N[1] = -N[1]; N[2] = -N[2]; } return {t: best, n: N, p: [o[0]+d[0]*best, o[1]+d[1]*best, o[2]+d[2]*best]};
  }
  normal(f) { const {V, F} = this, a = F[f*3]*3, b = F[f*3+1]*3, c = F[f*3+2]*3, ux = V[b]-V[a], uy = V[b+1]-V[a+1], uz = V[b+2]-V[a+2], vx = V[c]-V[a], vy = V[c+1]-V[a+1], vz = V[c+2]-V[a+2], x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx, l = Math.hypot(x, y, z) || 1; return [x/l, y/l, z/l]; }
  gather(p, r) { // triangles whose bounds touch the sphere
    const {V, F, lo, n, c, start, list} = this, a = [0, 0, 0], b = [0, 0, 0], out = this.near = [], tag = ++this.tag; for (let i = 0; i < 3; i++) { a[i] = Math.max(0, Math.floor((p[i]-r-lo[i])/c)); b[i] = Math.min(n[i]-1, Math.floor((p[i]+r-lo[i])/c)); }
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) { const k = x+n[0]*(y+n[1]*z); for (let i = start[k]; i < start[k+1]; i++) { const f = list[i]; if (this.seen[f] === tag) continue; this.seen[f] = tag; const A = F[f*3]*3, B = F[f*3+1]*3, C = F[f*3+2]*3; let ok = true; for (let q = 0; q < 3; q++) if (Math.min(V[A+q], V[B+q], V[C+q]) > p[q]+r || Math.max(V[A+q], V[B+q], V[C+q]) < p[q]-r) { ok = false; break; } if (ok) out.push([V[A], V[A+1], V[A+2], V[B], V[B+1], V[B+2], V[C], V[C+1], V[C+2], ...this.normal(f)]); } }
    this.at = p.slice(0, 3);
  }
  // for each contact point of the drone, find the deepest contact plane (null if free)
  contacts(q) {
    const s = q.s, m = .12;
    if (this.k++ % 10 === 0) { const h = this.ray([s[0], s[1], s[2]+.02], [0, 0, -1], 1e4); q.groundZ = h ? Math.max(h.p[2], q.floor) : q.floor; q.groundN = h ? h.n : [0, 0, 1]; }
    if (!this.at || Math.hypot(s[0]-this.at[0], s[1]-this.at[1], s[2]-this.at[2]) > m) this.gather(s, q.reach+2*m);
    q.planes = null; if (!this.near.length) return; const R = q.R(), r = this.r;
    for (let i = 0; i < q.pts.length; i++) {
      const p = q.pts[i], ex = R[0]*p[0]+R[1]*p[1]+R[2]*p[2], ey = R[3]*p[0]+R[4]*p[1]+R[5]*p[2], ez = R[6]*p[0]+R[7]*p[1]+R[8]*p[2], X = s[0]+ex, Y = s[1]+ey, Z = s[2]+ez; let best = 0, pl = null;
      for (const t of this.near) {
        const nx = t[9], ny = t[10], nz = t[11], dc = (s[0]-t[0])*nx+(s[1]-t[1])*ny+(s[2]-t[2])*nz, dp = (X-t[0])*nx+(Y-t[1])*ny+(Z-t[2])*nz;
        if (dc*dp < 0) { // does the centre→point segment cross the triangle?
          const k = dc/(dc-dp), a = s[0]+ex*k, b = s[1]+ey*k, c = s[2]+ez*k; if (inside(t, a, b, c)) { const pen = r+Math.abs(dp), g = dc > 0 ? 1 : -1; if (pen > best) { best = pen; pl = [X+nx*g*(pen-r), Y+ny*g*(pen-r), Z+nz*g*(pen-r), nx*g, ny*g, nz*g]; } } }
        else if (Math.abs(dp) < r) { const c = closest(t, X, Y, Z), dx = X-c[0], dy = Y-c[1], dz = Z-c[2], L = Math.hypot(dx, dy, dz); if (L < r && r-L > best && L > 1e-9) { best = r-L; pl = [c[0], c[1], c[2], dx/L, dy/L, dz/L]; } }
      }
      if (pl) (q.planes || (q.planes = new Array(q.pts.length).fill(null)))[i] = pl;
    }
  }
  // the centre must never cross a surface, not even at high speed
  sweep(a, s, q) {
    const d = [s[0]-a[0], s[1]-a[1], s[2]-a[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-9 || !this.near.length) return; let k = 2, H = null;
    for (const t of this.near) { const u = (a[0]-t[0])*t[9]+(a[1]-t[1])*t[10]+(a[2]-t[2])*t[11], v = (s[0]-t[0])*t[9]+(s[1]-t[1])*t[10]+(s[2]-t[2])*t[11]; if (u*v > 0) continue; const x = u/(u-v || 1e-12); if (x < k && inside(t, a[0]+d[0]*x, a[1]+d[1]*x, a[2]+d[2]*x)) { k = x; H = [t, u >= 0 ? 1 : -1]; } }
    if (!H) return; const [t, g] = H, n = [t[9]*g, t[10]*g, t[11]*g], vn = s[3]*n[0]+s[4]*n[1]+s[5]*n[2]; for (let i = 0; i < 3; i++) { s[i] = a[i]+d[i]*Math.max(0, k-1e-3)+n[i]*1e-3; if (vn < 0) s[3+i] -= 1.2*vn*n[i]; } q.swept = Math.max(q.swept || 0, -vn);
  }
}
function inside(t, x, y, z) { // point on the plane of the triangle
  const nx = t[9], ny = t[10], nz = t[11], e = (i, j) => { const ax = t[j]-t[i], ay = t[j+1]-t[i+1], az = t[j+2]-t[i+2], bx = x-t[i], by = y-t[i+1], bz = z-t[i+2]; return (ay*bz-az*by)*nx+(az*bx-ax*bz)*ny+(ax*by-ay*bx)*nz >= -1e-9; };
  return e(0, 3) && e(3, 6) && e(6, 0);
}
function closest(t, x, y, z) {
  const d = (x-t[0])*t[9]+(y-t[1])*t[10]+(z-t[2])*t[11], p = [x-d*t[9], y-d*t[10], z-d*t[11]]; if (inside(t, p[0], p[1], p[2])) return p; let b = 1e9, o = p;
  for (const [i, j] of [[0, 3], [3, 6], [6, 0]]) { const ux = t[j]-t[i], uy = t[j+1]-t[i+1], uz = t[j+2]-t[i+2], k = Math.max(0, Math.min(1, ((x-t[i])*ux+(y-t[i+1])*uy+(z-t[i+2])*uz)/(ux*ux+uy*uy+uz*uz || 1))), c = [t[i]+ux*k, t[i+1]+uy*k, t[i+2]+uz*k], L = (x-c[0])**2+(y-c[1])**2+(z-c[2])**2; if (L < b) { b = L; o = c; } }
  return o;
}

// ---------- from a set of files to the scene ----------
// Tiled surveys hold many OBJ files, often one per tile and per level of detail, such as Tile_+003_+001_L20_0231.obj:
// the digits after the level are the path in the tree. Take the finest level that fits the budget, plus the branches that end before it.
function pickLevel(O, budget) {
  const I = O.map(f => { const m = f.name.replace(/\.obj$/i, '').match(/^(.*?)[_-]L(?:OD)?[_-]?(\d+)(?:[_-](.*))?$/i); return {f, tile: m ? m[1] : f.name, l: m ? +m[2] : 0, path: m && m[3] ? m[3].replace(/t\d+$/i, '') : '', part: m ? m[3] || '' : ''}; });
  const levels = [...new Set(I.map(x => x.l))].sort((a, b) => b-a); if (levels.length < 2) return {files: O};
  const T = new Map(); for (const x of I) { let t = T.get(x.tile); if (!t) T.set(x.tile, t = {deep: 0, has: new Set()}); t.deep = Math.max(t.deep, x.l); for (let k = 0; k < x.path.length; k++) t.has.add(x.path.slice(0, k)); }
  const tree = I.some(x => x.path && T.get(x.tile).has.size > 1), leaf = x => tree ? !T.get(x.tile).has.has(x.path) : x.l === T.get(x.tile).deep; let S;
  for (const l of levels) { S = I.filter(x => x.l === l || (x.l < l && leaf(x))).map(x => x.f); if (S.reduce((a, f) => a+f.size, 0) <= budget) return {files: S, level: l, best: levels[0]}; }
  return {files: S, level: levels[levels.length-1], best: levels[0]};
}
function merge(L) { // several meshes into one
  if (L.length === 1) return L[0]; const sum = k => L.reduce((a, r) => a + (r[k] ? r[k].length : 0), 0), P = new Float64Array(sum('P')), fv = new Uint32Array(sum('fv')), fm = new Uint16Array(fv.length/3), hasT = L.some(r => r.T), hasC = L.some(r => r.C), T = hasT ? new Float32Array(sum('T')) : null, ft = hasT ? new Uint32Array(fv.length).fill(NO) : null, C = hasC ? new Uint8Array(P.length).fill(200) : null, mats = []; let p = 0, t = 0, f = 0;
  for (const r of L) { P.set(r.P, p); if (r.C) C.set(r.C, p); if (r.T) T.set(r.T, t); for (let i = 0; i < r.fv.length; i++) { fv[f+i] = r.fv[i]+p/3; if (r.ft && r.ft[i] !== NO) ft[f+i] = r.ft[i]+t/2; } for (let i = 0; i < r.fm.length; i++) fm[f/3+i] = r.fm[i]+mats.length; mats.push(...r.mats); p += r.P.length; t += r.T ? r.T.length : 0; f += r.fv.length; r.P = r.T = r.fv = r.ft = null; }
  return {P, T, C, fv, ft, fm, mats, libs: [], up: L[0].up};
}
async function load(files, opt, tick) {
  tick('read', 0); let L = []; for (const f of files) if (ext(f.name) === 'zip') for (const x of await unzip(f)) { x.name = f.name + '/' + x.name; L.push(x); } // the ZIP name keeps equal names apart
     else L.push(f);
  const dir = s => s.slice(0, Math.max(0, s.lastIndexOf('/')+1)), names = new Map(); for (const f of L) { const b = base(f.name); if (!names.has(b)) names.set(b, []); names.get(b).push(f); }
  const find = (n, d) => { const a = names.get(base(n)); return a && (a.find(f => dir(f.name) === d) || a[0]); }, M = L.filter(f => /^(obj|glb|gltf|ply)$/.test(ext(f.name))).sort((a, b) => b.size-a.size)[0];
  if (!M) { const k = L.map(f => ext(f.name)); fail(k.some(x => /^(las|laz|e57|xyz|pts)$/.test(x)) ? 'cloud' : 'noMesh'); }
  const e = ext(M.name), warn = [], miss = new Set(), imgs = L.filter(f => /^(jpe?g|png|webp|bmp)$/.test(ext(f.name)));
  const pick = e === 'obj' ? pickLevel(L.filter(f => ext(f.name) === 'obj'), opt.budget || 7e8) : {files: [M]}, S = pick.files, total = S.reduce((a, f) => a+f.size, 0) || 1, parts = []; let done = 0;
  if (pick.level < pick.best) warn.push(['lod', {l: pick.level, b: pick.best}]);
  for (const F of S) {
    const b = new Uint8Array(await F.arrayBuffer()), t = x => tick('mesh', .05+(done+x*F.size)/total*.55), d = dir(F.name); let R;
    try { R = e === 'obj' ? parseOBJ(b, t) : e === 'ply' ? parsePLY(b, t) : await parseGLTF(b, n => find(n, d), e === 'glb'); } catch (x) { if (S.length > 1 && x.key) { done += F.size; continue; } throw x; } // an empty tile is not an error
    if (e === 'obj') { const lib = {}; let ls = R.libs.map(n => find(n, d)).filter(Boolean); if (!ls.length && S.length === 1) ls = L.filter(f => ext(f.name) === 'mtl'); for (const f of ls) Object.assign(lib, parseMTL(new TextDecoder().decode(await f.arrayBuffer()))); for (const m of R.mats) Object.assign(m, lib[m.name] || {}); if (R.T && !R.mats.some(m => m.img)) { if (imgs.length === 1) for (const m of R.mats) m.img = imgs[0].name; else if (!warn.some(w => w[0] === 'noTex')) warn.push(['noTex']); } }
    if (e === 'ply' && R.T && !R.mats[0].img && imgs.length === 1) R.mats[0].img = imgs[0].name;
    for (const m of R.mats) if (typeof m.img === 'string') { const f = find(m.img, d); if (!f) { miss.add(m.img.split(/[\\/]/).pop()); m.img = null; } else { m.key = f.name; m.img = f.get ? await f.get() : f; } }
    parts.push(R); done += F.size;
  }
  if (!parts.length) fail('noTris');
  if (miss.size) warn.push(['missTex', {n: miss.size, x: [...miss].slice(0, 2).join(', ') + (miss.size > 2 ? '…' : '')}]);
  const o = build(merge(parts), opt, (m, x) => tick(m, .62+x*.35)); o.name = S.length > 1 ? files[0].name.split(/[\\/]/).pop().replace(/\.(zip|obj)$/i, '') + (files.length > 1 && files.every(f => ext(f.name) === 'zip') ? ' + ' + (files.length-1) : '') : M.name.split(/[\\/]/).pop(); o.warn = warn; o.parts = S.length; return o;
}

const api = {pickLevel, parseOBJ, parsePLY, parseGLTF, parseMTL, unzip, build, makeGrid, Collider, load};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MeshKit = api;
if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) root.onmessage = async e => {
  if (e.data.grid) { const g = e.data, col = makeGrid(g.V, g.F, g.D, g.max); root.postMessage({grid: g.grid, col}, [col.V.buffer, col.F.buffer, col.start.buffer, col.list.buffer]); return; } // collision grid of one city piece
  try { const o = await load(e.data.files, e.data.opt, (m, x) => root.postMessage({m, x})), tr = new Set(); for (const g of o.geoms) for (const k of ['p', 'u', 'c', 'i']) if (g[k]) tr.add(g[k].buffer); for (const k of ['V', 'F', 'start', 'list']) tr.add(o.col[k].buffer); root.postMessage({ok: o}, [...tr]); }
  catch (x) { root.postMessage({err: x.key ? [x.key, x.x] : /memory|allocation|array length|could not be read/i.test(x.message) ? ['memory'] : ['generic', x.message]}); }
};
}
MeshKitFactory(typeof self !== 'undefined' ? self : this); // the page also starts its worker from the source of this function
