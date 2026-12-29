/* A whole city streamed while flying (3D Tiles). Pieces near the drone arrive in full detail, far ones stay light.
   The city is placed in a local frame: x east, y north, z up, metres, with the origin at the chosen landmark. */
(function (root) {
'use strict';
// Every entry: group, licence credit, addresses of the 3D Tiles, place names with latitude and longitude, ground height h above the ellipsoid (table below).
// v1: tiles hold the old glTF 1.0. tools/check-cities.html verifies every server from a browser.
const IGN = 'https://servicios3d.idee.es/pnoa-ma/', LGB = 'https://isk.geobasis-bb.de/geodienste/lgb/3d_sentinel/3dmeshes/';
const CITIES = root.CITY_CONFIG || (() => {
  const C = {helsinki: {name: 'Helsinki', group: 'fi', credit: '© City of Helsinki, 3D mesh 2024, CC BY 4.0', sea: true,
    urls: ['https://kartta.hel.fi/3d/mesh/Helsinki_2024/2/tileset.json', 'https://kartta.hel.fi/3d/mesh/Helsinki_2024/tileset.json'],
    places: [['Senate Square', 60.1695, 24.9522], ['Market Square', 60.1675, 24.9535], ['Central Station', 60.1712, 24.9440], ['Olympic Stadium', 60.1870, 24.9272], ['Suomenlinna', 60.1454, 24.9881]]}};
  const es = (k, dir, name, ...places) => C[k] = {name, group: 'es', credit: 'PNOA 3D 2025, CC BY 4.0 ign.es', urls: [IGN + dir + '/tileset.json'], places: places.length ? places : null};
  es('sevilla', 'AND_2025_41091_SEV', 'Sevilla', ['Giralda', 37.3861, -5.9926], ['Plaza de España', 37.3772, -5.9869], ['Setas de Sevilla', 37.3933, -5.9917]);
  es('granada', 'AND_2025_18087_GRA', 'Granada', ['Alhambra', 37.1770, -3.5895], ['Catedral', 37.1764, -3.5990], ['Mirador de San Nicolás', 37.1811, -3.5927]);
  es('cordoba', 'AND_2025_14021_COR', 'Córdoba', ['Mezquita', 37.8789, -4.7794], ['Puente Romano', 37.8768, -4.7782]);
  es('malaga', 'AND_2025_29067_MAL', 'Málaga', ['Alcazaba', 36.7213, -4.4156], ['Catedral', 36.7202, -4.4196], ['La Malagueta', 36.7193, -4.4113]);
  es('cadiz', 'AND_2025_11012_CAD', 'Cádiz', ['Catedral', 36.5290, -6.2950], ['Plaza de España', 36.5349, -6.2934]);
  es('caceres', 'EXT_2025_10037_CAC', 'Cáceres', ['Plaza Mayor', 39.4745, -6.3716]);
  es('murcia', 'MUR_2025_30030_MUR', 'Murcia', ['Catedral', 37.9838, -1.1283]);
  es('cartagena', 'MUR_2025_30016_CAR', 'Cartagena', ['Teatro Romano', 37.5994, -0.9841]);
  for (const [k, d, n, a, o] of [['almeria', 'AND_2025_04013_ALM', 'Almería', 36.8410, -2.4713], ['badajoz', 'EXT_2025_06015_BAD', 'Badajoz', 38.8786, -6.9700], ['jaen', 'AND_2025_23050_JAE', 'Jaén', 37.7649, -3.7899], ['huelva', 'AND_2025_21041_HUE', 'Huelva', 37.2583, -6.9508], ['jerez', 'AND_2025_11020_JER', 'Jerez de la Frontera', 36.6816, -6.1378], ['algeciras', 'AND_2025_11004_ALG', 'Algeciras', 36.1290, -5.4500], ['marbella', 'AND_2025_29069_MAR', 'Marbella', 36.5101, -4.8826], ['ubeda', 'AND_2025_23091_UBE', 'Úbeda', 38.0080, -3.3680], ['baeza', 'AND_2025_23009_BAE', 'Baeza', 37.9930, -3.4700], ['linares', 'AND_2025_23055_LIN', 'Linares', 38.0952, -3.6360], ['andujar', 'AND_2025_23005_AND', 'Andújar', 38.0392, -4.0503], ['loja', 'AND_2025_18122_LOJ', 'Loja', 37.1687, -4.1514], ['motril', 'AND_2025_18140_MOT', 'Motril', 36.7507, -3.5179], ['almunecar', 'AND_2025_18017_ALMU', 'Almuñécar', 36.7339, -3.6910], ['sanfernando', 'AND_2025_11031_SANF', 'San Fernando', 36.4668, -6.1970], ['roquetas', 'AND_2025_04079_ROQ', 'Roquetas de Mar', 36.7642, -2.6148], ['elejido', 'AND_2025_04902_ELE', 'El Ejido', 36.7763, -2.8146], ['adra', 'AND_2025_04003_ADR', 'Adra', 36.7496, -3.0206], ['estepona', 'AND_2025_29051_EST', 'Estepona', 36.4256, -5.1459], ['fuengirola', 'AND_2025_29054_FUE', 'Fuengirola', 36.5396, -4.6250], ['torremolinos', 'AND_2025_29901_TORRE', 'Torremolinos', 36.6218, -4.4998], ['velez', 'AND_2025_29094_VMAL', 'Vélez-Málaga', 36.7815, -4.1005], ['torredelmar', 'AND_2025_29094_TMAR', 'Torre del Mar', 36.7440, -4.0940]]) es(k, d, n, [n, a, o]);
  C.hamburg = {name: 'Hamburg', group: 'de', credit: 'Freie und Hansestadt Hamburg, LGV, 3D-Mesh 2022, dl-de/by-2-0', urls: ['https://www.daten-hamburg.de/gdi3d/datasource-data/3D_Mesh_Cesium_2022/3Dtiles_reduziert-aufgeloest/tileset.json'], places: [['Rathaus', 53.5503, 9.9927], ['Elbphilharmonie', 53.5413, 9.9841], ['Landungsbrücken', 53.5459, 9.9668]]};
  const bb = (k, dir, name, ...places) => C[k] = {name, group: 'de', credit: '© GeoBasis-DE/LGB, dl-de/by-2-0', urls: [LGB + (dir ? dir + '/3d_tiles/' : '') + 'tileset.json'], places};
  bb('potsdam', 'potsdam10d', 'Potsdam', ['Alter Markt', 52.3959, 13.0610], ['Sanssouci', 52.4042, 13.0385]);
  for (const [k, d, n, a, o] of [['cottbus', 'cottbus20d', 'Cottbus', 51.7606, 14.3342], ['brandenburg', '', 'Brandenburg an der Havel', 52.4125, 12.5316], ['oranienburg', 'oranienburg20d', 'Oranienburg', 52.7546, 13.2369], ['eberswalde', 'eberswalde20d', 'Eberswalde', 52.8335, 13.8190], ['neuruppin', 'neuruppin20d', 'Neuruppin', 52.9245, 12.8090], ['luckenwalde', 'luckenwalde20d', 'Luckenwalde', 52.0903, 13.1672], ['blankenfelde', 'blankenfeldemahlow10d', 'Blankenfelde-Mahlow', 52.3334, 13.4271], ['eisenhuettenstadt', '', 'Eisenhüttenstadt', 52.1450, 14.6400], ['schwedt', '', 'Schwedt/Oder', 53.0597, 14.2829], ['rathenow', 'rathenow20d', 'Rathenow', 52.6043, 12.3370], ['templin', 'templin20d', 'Templin', 53.1186, 13.5022], ['wittenberge', 'wittenberge20d', 'Wittenberge', 52.9990, 11.7500], ['belzig', 'belzig20d', 'Bad Belzig', 52.1426, 12.5955], ['fuerstenberg', 'fuerstenberg20d', 'Fürstenberg/Havel', 53.1853, 13.1453], ['herzberg', 'herzberg20d', 'Herzberg (Elster)', 51.6926, 13.2331], ['elsterwerda', 'elsterwerda20d', 'Elsterwerda', 51.4604, 13.5200], ['lauchhammer', 'lauchhammer20d', 'Lauchhammer', 51.4881, 13.7662], ['seelow', 'seelow20d', 'Seelow', 52.5344, 14.3810], ['pritzwalk', 'pritzwalk20d', 'Pritzwalk', 53.1497, 12.1740], ['baruth', 'baruth20d', 'Baruth/Mark', 52.0467, 13.5028], ['loewenberg', 'loewenberg20d', 'Löwenberg', 52.8950, 13.1500]]) bb(k, d, n, [n, a, o]);
  C.lyon = {name: 'Lyon', group: 'fr', v1: true, credit: 'Métropole de Lyon, photomaillage 2023, Licence Ouverte 2.0', urls: ['https://data.grandlyon.com/files/grandlyon/2023/mesh/tileset.json'], places: [['Place Bellecour', 45.7578, 4.8320], ['Fourvière', 45.7623, 4.8226], ['Parc de la Tête d’Or', 45.7772, 4.8525]]};
  C.strasbourg = {name: 'Strasbourg', group: 'fr', credit: 'Ville et Eurométropole de Strasbourg, Licence Ouverte 2.0. Données produites avec le soutien du FEDER et de DataGrandEst', urls: ['https://s3.eu-west-2.wasabisys.com/ems-sgct-photomaillage/ODACIT/EMS_PM2022/tileset.json'], places: [['Cathédrale', 48.5818, 7.7509], ['Petite France', 48.5800, 7.7400]]};
  C.lille = {name: 'Lille', group: 'fr', credit: 'Métropole Européenne de Lille 2020, Licence Ouverte 2.0', urls: ['https://webimaging.lillemetropole.fr/externe/maillage/2020_mel_5cm/tileset.json'], places: [['Grand-Place', 50.6372, 3.0633], ['Citadelle', 50.6410, 3.0445]]};
  C.clermont = {name: 'Clermont-Ferrand', group: 'fr', credit: 'CRAIG, Licence Ouverte 2.0', urls: ['https://3d.craig.fr/datasets/Clermont/3dtiles/tileset.json'], places: [['Cathédrale', 45.7787, 3.0857]]};
  C.luxembourg = {name: 'Luxembourg', group: 'lu', v1: true, credit: 'Administration du cadastre et de la topographie, 2020, CC0', urls: ['https://acts3.geoportail.lu/3d-data/3d-tiles/mesh3D/mesh3D_2020_v2/Cesium/tileset.json'], places: [['Place Guillaume II', 49.6116, 6.1319], ['Pont Adolphe', 49.6085, 6.1270]]};
  return C;
})();
// approximate height of the ground above the ellipsoid
const GROUND = {helsinki: 18, cordoba: 129, granada: 770, cadiz: 55, malaga: 60, sevilla: 52, caceres: 490, cartagena: 60, murcia: 95, almeria: 70, badajoz: 230, jaen: 620, huelva: 55, jerez: 100, algeciras: 55, marbella: 60, baeza: 810, ubeda: 800, linares: 470, andujar: 260, motril: 90, loja: 520, almunecar: 60, sanfernando: 60, roquetas: 55, estepona: 60, adra: 60, elejido: 130, fuengirola: 50, torremolinos: 90, torredelmar: 50, velez: 100, hamburg: 48, cottbus: 110, potsdam: 72, brandenburg: 70, eberswalde: 60, oranienburg: 72, neuruppin: 80, luckenwalde: 90, blankenfelde: 85, eisenhuettenstadt: 80, rathenow: 66, schwedt: 50, templin: 95, wittenberge: 63, belzig: 130, fuerstenberg: 93, herzberg: 122, lauchhammer: 135, elsterwerda: 135, seelow: 65, pritzwalk: 105, baruth: 95, loewenberg: 95, clermont: 440, lyon: 218, strasbourg: 190, lille: 65, luxembourg: 350};
for (const [k, c] of Object.entries(CITIES)) { c.h ??= GROUND[k] || 0; c.lat ??= c.places[0][1]; c.lon ??= c.places[0][2]; }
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

// Tiles written years ago hold glTF 1.0, which today's loaders refuse: rewrite them as glTF 2.0
function upgradeB3dm(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), txt = (o, n) => new TextDecoder().decode(u8.subarray(o, o+n)), L = [12, 16, 20, 24].map(i => dv.getUint32(i, true)), g = 28+L[0]+L[1]+L[2]+L[3];
  if (txt(0, 4) !== 'b3dm' || txt(g, 4) !== 'glTF' || dv.getUint32(g+4, true) !== 1) return buf;
  const jl = dv.getUint32(g+12, true), J = JSON.parse(txt(g+20, jl)), body = u8.subarray(g+20+jl, g+dv.getUint32(g+8, true));
  const ids = o => Object.fromEntries(Object.keys(o || {}).map((k, i) => [k, i])), bv = ids(J.bufferViews), ac = ids(J.accessors), im = ids(J.images), tx = ids(J.textures), ma = ids(J.materials), no = ids(J.nodes), all = o => Object.values(o || {});
  const O = {asset: {version: '2.0'}, extensionsUsed: ['KHR_materials_unlit'], buffers: [{byteLength: body.length}]}, meshes = [];
  const used = new Set(); for (const m of all(J.meshes)) for (const p of m.primitives) used.add(p.indices);
  O.bufferViews = all(J.bufferViews).map(b => ({buffer: 0, byteOffset: b.byteOffset || 0, byteLength: b.byteLength}));
  O.accessors = Object.entries(J.accessors).map(([k, a]) => { const o = {bufferView: bv[a.bufferView], byteOffset: a.byteOffset || 0, componentType: a.componentType, count: a.count, type: a.type}; if (a.min) o.min = a.min; if (a.max) o.max = a.max; if (a.byteStride && !used.has(k) && a.byteStride % 4 === 0) O.bufferViews[bv[a.bufferView]].byteStride = a.byteStride; return o; });
  O.images = all(J.images).map(x => { const e = x.extensions && x.extensions.KHR_binary_glTF; return e ? {bufferView: bv[e.bufferView], mimeType: e.mimeType} : {uri: x.uri}; });
  O.textures = all(J.textures).map(t => ({source: im[t.source]}));
  O.materials = all(J.materials).map(m => { const v = Object.values(m.values || m.extensions?.KHR_materials_common?.values || {}).find(x => (typeof x === 'string' ? x : Array.isArray(x) && x[0]) in tx), t = Array.isArray(v) ? v[0] : v; return {extensions: {KHR_materials_unlit: {}}, pbrMetallicRoughness: t != null ? {baseColorTexture: {index: tx[t]}} : {}}; });
  for (const m of all(J.meshes)) meshes.push({primitives: m.primitives.map(p => { const a = {POSITION: ac[p.attributes.POSITION]}, t = p.attributes.TEXCOORD_0 ?? p.attributes.TEXCOORD; if (t != null) a.TEXCOORD_0 = ac[t]; const o = {attributes: a, mode: p.mode ?? 4}; if (p.indices != null) o.indices = ac[p.indices]; if (p.material in ma) o.material = ma[p.material]; return o; })});
  O.meshes = meshes; const mi = ids(J.meshes); // a glTF 1.0 node may hold several meshes
  O.nodes = all(J.nodes).map(n => { const o = {}; if (n.matrix) o.matrix = n.matrix; for (const k of ['translation', 'rotation', 'scale']) if (n[k]) o[k] = n[k]; if (n.children?.length) o.children = n.children.map(k => no[k]); return o; });
  all(J.nodes).forEach((n, i) => { for (const m of n.meshes || []) { O.nodes.push({mesh: mi[m]}); (O.nodes[i].children ||= []).push(O.nodes.length-1); } });
  O.scenes = [{nodes: J.scenes[J.scene || Object.keys(J.scenes)[0]].nodes.map(k => no[k])}]; O.scene = 0;
  const F = Object.assign({BATCH_LENGTH: 0}, J.extensions?.CESIUM_RTC ? {RTC_CENTER: J.extensions.CESIUM_RTC.center} : null), old = L[0] ? JSON.parse(txt(28, L[0])) : {}; if (Array.isArray(old.RTC_CENTER)) F.RTC_CENTER = old.RTC_CENTER;
  const pad = (s, n, off) => { const b = new TextEncoder().encode(s), r = new Uint8Array(b.length + (n-(b.length+off)%n)%n).fill(32); r.set(b); return r; }, fj = pad(JSON.stringify(F), 8, 28), gj = pad(JSON.stringify(O), 4, 0), bl = body.length + (4-body.length%4)%4, gl = 12+8+gj.length+8+bl, out = new Uint8Array(28+fj.length+gl), w = new DataView(out.buffer);
  out.set(u8.subarray(0, 4)); w.setUint32(4, 1, true); w.setUint32(8, out.length, true); w.setUint32(12, fj.length, true); out.set(fj, 28); let o = 28+fj.length;
  out.set([103, 108, 84, 70], o); w.setUint32(o+4, 2, true); w.setUint32(o+8, gl, true); w.setUint32(o+12, gj.length, true); w.setUint32(o+16, 0x4E4F534A, true); out.set(gj, o+20); o += 20+gj.length; w.setUint32(o, bl, true); w.setUint32(o+4, 0x004E4942, true); out.set(body, o+8); return out.buffer;
}

class City {
  constructor(T3, ren, cfg, url, phone, worker) {
    this.T3 = T3; this.cfg = cfg; this.phone = phone; this.col = new CityCollider(); this.info = new Map(); this.failed = 0; this.queue = []; this.grids = new Map(); this.ask = new Map(); this.id = 0; this.pending = 0;
    this.w = worker(); this.w.onmessage = e => { const s = this.ask.get(e.data.grid); if (!s) return; this.ask.delete(e.data.grid); if (this.info.has(s.scene)) this.grids.set(s.scene, Object.assign(s.g, {col: new MeshKit.Collider(e.data.col)})); };
    const t = this.tiles = new Tiles3D.TilesRenderer(url), draco = this.draco = new Tiles3D.DRACOLoader(); draco.setDecoderPath('').setDecoderConfig({type: 'wasm'}); draco.setWorkerLimit(phone ? 2 : 4);
    const g = new Tiles3D.GLTFLoader(t.manager); g.setDRACOLoader(draco); t.manager.addHandler(/\.gltf$/, g);
    t.errorTarget = phone ? 14 : 8; const c = t.lruCache; c.maxBytesSize = (phone ? .35 : 1.6)*2**30; c.minBytesSize = c.maxBytesSize*.7; t.downloadQueue.maxJobs = phone ? 6 : 14; t.parseQueue.maxJobs = phone ? 2 : 6;
    const aniso = phone ? 4 : ren.capabilities.getMaxAnisotropy();
    this.bytes = new WeakMap(); c.computeMemoryUsageCallback = x => this.bytes.get(x) || 0; // the library does not count video memory by itself
    t.registerPlugin({name: 'FLIGHT',
      fetchData: cfg.v1 ? (u, o) => /\.b3dm/.test(u) ? fetch(u, o).then(async r => r.ok ? new Response(upgradeB3dm(await r.arrayBuffer())) : r) : null : undefined,
      // a piece is shown only after its images are on the graphics card: they go up a few per frame, so the flight does not stutter
      processTileModel: async (scene, tile) => { let mem = 0; const maps = []; scene.traverse(o => { if (!o.isMesh) return; const m = o.material, map = m.map; for (const k in o.geometry.attributes) mem += o.geometry.attributes[k].array.byteLength*2; if (map && map.image) { mem += map.image.width*map.image.height*5.34; map.anisotropy = aniso; maps.push(map); } o.material = new T3.MeshBasicMaterial({map, color: map ? 0xffffff : 0xc9c4b8, side: T3.DoubleSide}); m.dispose(); }); this.bytes.set(tile, mem);
        for (const m of maps) await new Promise(ok => this.queue.push(() => { ren.initTexture(m); ok(); })); }});
    // some published parents have bounds that do not contain their children: look at the children too, or a whole district flickers away
    const inView = t.tileInView.bind(t); t.tileInView = x => inView(x) || (x.__depth < 6 && x.children.some(c => c.cached && c.cached.boundingVolume && t.tileInView(c)));
    t.addEventListener('load-model', ({tile}) => c.updateMemoryUsage(tile));
    t.addEventListener('dispose-model', ({scene}) => { this.info.delete(scene); this.grids.delete(scene); if (this.col.parts.delete(scene)) this.col.at = null; });
    t.addEventListener('load-error', () => this.failed++);
    // earth-centred coordinates → local frame
    const o = ecef(cfg.lat, cfg.lon, cfg.h), [e, n, u] = axes(cfg.lat, cfg.lon), dot = v => -(v[0]*o[0]+v[1]*o[1]+v[2]*o[2]); this.o = o; this.ax = [e, n, u];
    t.group.matrixAutoUpdate = false; t.group.matrix.set(e[0], e[1], e[2], dot(e), n[0], n[1], n[2], dot(n), u[0], u[1], u[2], dot(u), 0, 0, 0, 1); t.group.matrixWorldNeedsUpdate = true; this.group = t.group;
    // two invisible cameras keep full detail around the drone, wherever the pilot looks, and where it will be in a few seconds
    this.eyes = [0, 1].map(() => { const c = new T3.PerspectiveCamera(100, 1, .5, 700); c.up.set(0, 1, 0); c.on = false; return c; });
  }
  local(lat, lon) { const p = ecef(lat, lon, this.cfg.h), d = p.map((v, i) => v-this.o[i]); return this.ax.map(a => a[0]*d[0]+a[1]*d[1]+a[2]*d[2]); }
  update(cam, ren, p, v = [0, 0, 0], calm = false) { // p: drone position, or null while choosing the take-off point; v: velocity; calm: nobody is flying, so work faster
    const t = this.tiles, t0 = performance.now(), lead = this.phone ? 1.5 : 3; while (this.queue.length) { this.queue.shift()(); if (performance.now()-t0 > (calm ? 12 : 1.5)) break; }
    if (this.cam !== cam) { this.cam = cam; t.setCamera(cam); } t.setResolutionFromRenderer(cam, ren);
    const next = p && [p[0]+v[0]*lead, p[1]+v[1]*lead, p[2]+v[2]*lead*.5], at = [p, p && Math.hypot(v[0], v[1]) > 3 ? next : null];
    this.eyes.forEach((e, i) => { const q = at[i]; if (q) { if (!e.on) { t.setCamera(e); e.on = true; } const k = i ? 750 : 1000; t.setResolution(e, k, k); e.position.set(q[0], q[1], q[2]+22); e.lookAt(q[0], q[1], q[2]-10); e.updateMatrixWorld(); } else if (e.on) { t.deleteCamera(e); e.on = false; } });
    cam.updateMatrixWorld(); t.group.updateMatrixWorld(true); t.update(); if (p) this.collect(p, next);
  }
  box(scene) { let b = this.info.get(scene); if (!b) { b = new this.T3.Box3().setFromObject(scene); this.info.set(scene, b); } return b; }
  collect(p, next) { // collision grids for the visible pieces near the drone and along its path, built by a worker
    const seen = new Set(), late = [], t0 = performance.now(), asked = new Set([...this.ask.values()].map(x => x.scene)), near = (b, q, R) => q[0] > b.min.x-R && q[0] < b.max.x+R && q[1] > b.min.y-R && q[1] < b.max.y+R; let ch = false; this.pending = 0;
    for (const tile of this.tiles.visibleTiles) { const s = tile.cached && tile.cached.scene; if (!s) continue; const b = this.box(s), here = near(b, p, 45); if (b.isEmpty() || !here && !near(b, next, 30)) continue;
      if (here) seen.add(s); if (this.col.parts.has(s)) continue; const g = this.grids.get(s); if (g) { seen.add(s); this.col.parts.set(s, g); ch = true; continue; }
      if (here) { this.pending++; late.push(b); } if (!asked.has(s) && performance.now()-t0 < 2.5) this.request(s, b); }
    for (const s of [...this.col.parts.keys()]) if (!seen.has(s)) { const b = this.info.get(s); if (b && late.some(x => x.intersectsBox(b))) continue; this.col.parts.delete(s); ch = true; } // old pieces stay until the new ones are ready
    if (ch) this.col.at = null;
  }
  request(scene, b) {
    const off = [(b.min.x+b.max.x)/2, (b.min.y+b.max.y)/2, b.min.z], L = []; let nv = 0, nf = 0; scene.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position, ix = o.geometry.index; L.push([o, a, ix]); nv += a.count; const m = ix ? ix.count : a.count; nf += m-m%3; });
    const V = new Float32Array(nv*3), F = new Uint32Array(nf); let v = 0, f = 0;
    for (const [o, a, ix] of L) { const e = o.matrixWorld.elements, x = a.isInterleavedBufferAttribute || a.normalized ? null : a.array, m = ix ? ix.count : a.count, base = v/3; for (let i = 0; i < a.count; i++) { const X = x ? x[i*3] : a.getX(i), Y = x ? x[i*3+1] : a.getY(i), Z = x ? x[i*3+2] : a.getZ(i); V[v++] = e[0]*X+e[4]*Y+e[8]*Z+e[12]-off[0]; V[v++] = e[1]*X+e[5]*Y+e[9]*Z+e[13]-off[1]; V[v++] = e[2]*X+e[6]*Y+e[10]*Z+e[14]-off[2]; } for (let i = 0; i < m-m%3; i++) F[f++] = base+(ix ? ix.array[i] : i); }
    const s = b.getSize(new this.T3.Vector3()), g = {off, lo: [b.min.x, b.min.y, b.min.z], hi: [b.max.x, b.max.y, b.max.z]}; if (!nf) { this.grids.set(scene, Object.assign(g, {col: {ray: () => null, gather() {}, near: []}})); return; }
    this.ask.set(++this.id, {scene, g}); this.w.postMessage({grid: this.id, V, F, D: [s.x, s.y, s.z], max: 6e4}, [V.buffer, F.buffer]);
  }
  get loading() { const s = this.tiles.stats; return s.downloading + s.parsing + this.queue.length + (this.pending || 0); }
  pick(cam, x, y) { const r = new this.T3.Raycaster(); r.setFromCamera(new this.T3.Vector2(x, y), cam); r.far = 1e5; const h = r.intersectObject(this.group, true)[0]; if (!h) return null; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); return {p: h.point.toArray(), n: [n.x, n.y, Math.abs(n.z)]}; }
  coarse(x, y) { const r = new this.T3.Raycaster(new this.T3.Vector3(x, y, 2000), new this.T3.Vector3(0, 0, -1)), h = r.intersectObject(this.group, true)[0]; return h ? h.point.z : null; } // ground height from the pieces already loaded
  dispose() { this.queue = []; this.w.terminate(); this.tiles.dispose(); this.draco.dispose(); this.col.parts.clear(); }
  static async open(T3, ren, key, phone, worker) { const cfg = CITIES[key]; for (const u of cfg.urls) { try { const r = await fetch(u, {signal: AbortSignal.timeout(20000)}); if (r.ok && (await r.json()).root) return new City(T3, ren, cfg, u, phone, worker); } catch (e) {} } return null; }
}
root.City = City; root.CITIES = CITIES; root.ecefOf = ecef; root.upgradeB3dm = upgradeB3dm;
})(typeof self !== 'undefined' ? self : this);
