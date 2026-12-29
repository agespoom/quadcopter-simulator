/* A whole city streamed while flying (3D Tiles). Pieces near the drone arrive in full detail, far ones stay light.
   The city is placed in a local frame: x east, y north, z up, metres, with the origin at the chosen landmark. */
(function (root) {
'use strict';
const CITIES = root.CITY_CONFIG || {helsinki: {name: 'Helsinki', credit: '© City of Helsinki, 3D mesh 2024, CC BY 4.0', lat: 60.1695, lon: 24.9522,
  urls: ['https://kartta.hel.fi/3d/mesh/Helsinki_2024/2/tileset.json', 'https://kartta.hel.fi/3d/mesh/Helsinki_2024/tileset.json'],
  places: [['Senate Square', 60.1695, 24.9522], ['Market Square', 60.1675, 24.9535], ['Central Station', 60.1712, 24.9440], ['Olympic Stadium', 60.1870, 24.9272], ['Suomenlinna', 60.1454, 24.9881]]}};
const RAD = Math.PI/180, A = 6378137, E2 = 0.00669437999014;
const ecef = (lat, lon, h = 0) => { const s = Math.sin(lat*RAD), c = Math.cos(lat*RAD), n = A/Math.sqrt(1-E2*s*s); return [(n+h)*c*Math.cos(lon*RAD), (n+h)*c*Math.sin(lon*RAD), (n*(1-E2)+h)*s]; };
const axes = (lat, lon) => { const s = Math.sin(lat*RAD), c = Math.cos(lat*RAD), a = Math.sin(lon*RAD), b = Math.cos(lon*RAD); return [[-a, b, 0], [-s*b, -s*a, c], [c*b, c*a, s]]; };

// Joins the collision grids of the pieces around the drone, so the engine sees a single mesh
class CityCollider extends MeshKit.Collider {
  constructor() { super({V: new Float32Array(0), F: new Uint32Array(0), D: [0, 0, 0], lo: [0, 0, 0], n: [1, 1, 1], c: 1, start: new Uint32Array(2), list: new Uint32Array(0)}); this.parts = new Map(); }
  ray(o, d, max) {
    let best = null, t = max;
    for (const p of this.parts.values()) {
      let a = 0, b = t; for (let i = 0; i < 3 && a <= b; i++) { if (Math.abs(d[i]) < 1e-12) { if (o[i] < p.lo[i] || o[i] > p.hi[i]) b = -1; continue; } const u = (p.lo[i]-o[i])/d[i], v = (p.hi[i]-o[i])/d[i]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
      if (a > b) continue; const h = p.col.ray([o[0]-p.off[0], o[1]-p.off[1], o[2]-p.off[2]], d, t); if (h && h.t < t) { t = h.t; best = h; best.p = [o[0]+d[0]*t, o[1]+d[1]*t, o[2]+d[2]*t]; }
    }
    return best;
  }
  gather(c, r) {
    const out = []; for (const p of this.parts.values()) { let ok = true; for (let i = 0; i < 3; i++) if (c[i]+r < p.lo[i] || c[i]-r > p.hi[i]) ok = false; if (!ok) continue;
      p.col.gather([c[0]-p.off[0], c[1]-p.off[1], c[2]-p.off[2]], r); for (const t of p.col.near) { for (let k = 0; k < 9; k++) t[k] += p.off[k%3]; out.push(t); } }
    this.near = out; this.at = c.slice(0, 3);
  }
}

class City {
  constructor(T3, ren, cfg, url, phone) {
    this.T3 = T3; this.cfg = cfg; this.phone = phone; this.col = new CityCollider(); this.info = new Map(); this.failed = 0;
    const t = this.tiles = new Tiles3D.TilesRenderer(url), draco = this.draco = new Tiles3D.DRACOLoader(); draco.setDecoderPath('').setDecoderConfig({type: 'wasm'}); draco.setWorkerLimit(phone ? 2 : 4);
    const g = new Tiles3D.GLTFLoader(t.manager); g.setDRACOLoader(draco); t.manager.addHandler(/\.gltf$/, g);
    t.errorTarget = phone ? 14 : 8; const c = t.lruCache; c.maxBytesSize = (phone ? .35 : 1.6)*2**30; c.minBytesSize = c.maxBytesSize*.7; t.downloadQueue.maxJobs = phone ? 6 : 12; t.parseQueue.maxJobs = phone ? 2 : 6;
    const aniso = phone ? 4 : ren.capabilities.getMaxAnisotropy();
    this.bytes = new WeakMap(); c.computeMemoryUsageCallback = x => this.bytes.get(x) || 0; // the library does not count video memory by itself
    t.addEventListener('load-model', ({scene, tile}) => { let mem = 0; scene.traverse(o => { if (!o.isMesh) return; const m = o.material, map = m.map; for (const k in o.geometry.attributes) mem += o.geometry.attributes[k].array.byteLength*2; if (map && map.image) mem += map.image.width*map.image.height*5.34; if (map) map.anisotropy = aniso; o.material = new T3.MeshBasicMaterial({map, color: map ? 0xffffff : 0xc9c4b8, side: T3.DoubleSide}); m.dispose(); }); this.bytes.set(tile, mem); c.updateMemoryUsage(tile); });
    t.addEventListener('dispose-model', ({scene}) => { this.info.delete(scene); if (this.col.parts.delete(scene)) this.col.at = null; });
    t.addEventListener('load-error', () => this.failed++);
    // earth-centred coordinates → local frame
    const o = ecef(cfg.lat, cfg.lon), [e, n, u] = axes(cfg.lat, cfg.lon), dot = v => -(v[0]*o[0]+v[1]*o[1]+v[2]*o[2]); this.o = o; this.ax = [e, n, u];
    t.group.matrixAutoUpdate = false; t.group.matrix.set(e[0], e[1], e[2], dot(e), n[0], n[1], n[2], dot(n), u[0], u[1], u[2], dot(u), 0, 0, 0, 1); t.group.matrixWorldNeedsUpdate = true; this.group = t.group;
    // a second, invisible camera above the drone keeps the ground around it in full detail, wherever the pilot looks
    this.eye = new T3.PerspectiveCamera(100, 1, .5, 700); this.eye.up.set(0, 1, 0); this.eyeOn = false;
  }
  local(lat, lon) { const p = ecef(lat, lon), d = p.map((v, i) => v-this.o[i]); return this.ax.map(a => a[0]*d[0]+a[1]*d[1]+a[2]*d[2]); }
  update(cam, ren, p) { // p: drone position, or null while choosing the take-off point
    const t = this.tiles; if (this.cam !== cam) { this.cam = cam; t.setCamera(cam); } t.setResolutionFromRenderer(cam, ren);
    if (p) { if (!this.eyeOn) { t.setCamera(this.eye); this.eyeOn = true; } t.setResolution(this.eye, 700, 700); this.eye.position.set(p[0], p[1], p[2]+28); this.eye.lookAt(p[0], p[1], p[2]-10); this.eye.updateMatrixWorld(); }
    else if (this.eyeOn) { t.deleteCamera(this.eye); this.eyeOn = false; }
    cam.updateMatrixWorld(); t.group.updateMatrixWorld(true); t.update(); if (p) this.collect(p);
  }
  box(scene) { let b = this.info.get(scene); if (!b) { b = new this.T3.Box3().setFromObject(scene); this.info.set(scene, b); } return b; }
  collect(p) { // collision grids for the visible pieces near the drone, a few per frame
    const R = 45, seen = new Set(), t0 = performance.now(); let ch = false; this.pending = 0;
    for (const tile of this.tiles.visibleTiles) { const s = tile.cached && tile.cached.scene; if (!s) continue; const b = this.box(s); if (b.isEmpty() || p[0] < b.min.x-R || p[0] > b.max.x+R || p[1] < b.min.y-R || p[1] > b.max.y+R) continue;
      seen.add(s); if (this.col.parts.has(s)) continue; if (performance.now()-t0 > 7) { this.pending++; continue; } const g = this.grid(s, b); if (g) { this.col.parts.set(s, g); ch = true; } }
    if (!this.pending) for (const s of [...this.col.parts.keys()]) if (!seen.has(s)) { this.col.parts.delete(s); ch = true; } // old pieces stay until the new ones are ready
    if (ch) this.col.at = null;
  }
  grid(scene, b) {
    const V = [], F = [], off = [(b.min.x+b.max.x)/2, (b.min.y+b.max.y)/2, b.min.z], v = new this.T3.Vector3(); let n = 0;
    scene.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position, ix = o.geometry.index; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); V.push(v.x-off[0], v.y-off[1], v.z-off[2]); } const m = ix ? ix.count : a.count; for (let i = 0; i < m - m%3; i++) F.push(n+(ix ? ix.getX(i) : i)); n += a.count; });
    if (!F.length) return null; const s = b.getSize(v);
    return {col: new MeshKit.Collider(MeshKit.makeGrid(new Float32Array(V), new Uint32Array(F), [s.x, s.y, s.z], 6e4)), off, lo: [b.min.x, b.min.y, b.min.z], hi: [b.max.x, b.max.y, b.max.z]};
  }
  get loading() { const s = this.tiles.stats; return s.downloading + s.parsing + (this.pending || 0); }
  pick(cam, x, y) { const r = new this.T3.Raycaster(); r.setFromCamera(new this.T3.Vector2(x, y), cam); r.far = 1e5; const h = r.intersectObject(this.group, true)[0]; if (!h) return null; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); return {p: h.point.toArray(), n: [n.x, n.y, Math.abs(n.z)]}; }
  coarse(x, y) { const r = new this.T3.Raycaster(new this.T3.Vector3(x, y, 2000), new this.T3.Vector3(0, 0, -1)), h = r.intersectObject(this.group, true)[0]; return h ? h.point.z : null; } // ground height from the pieces already loaded
  dispose() { this.tiles.dispose(); this.draco.dispose(); this.col.parts.clear(); }
  static async open(T3, ren, key, phone) { const cfg = CITIES[key]; for (const u of cfg.urls) { try { const r = await fetch(u); if (r.ok && (await r.json()).root) return new City(T3, ren, cfg, u, phone); } catch (e) {} } return null; }
}
root.City = City; root.CITIES = CITIES;
})(typeof self !== 'undefined' ? self : this);
