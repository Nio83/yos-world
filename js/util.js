// Small helpers used everywhere. G is the one shared object that all files hang their parts on.
'use strict';
const G = window.G = { t: 0, dt: 0, mode: 'title' };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const wait = s => new Promise(r => G.later(s, r));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const el = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Timers that run on game time, so they stop when the game is paused.
G.timers = [];
G.later = (s, fn) => { const o = { at: G.t + s, fn }; G.timers.push(o); return o; };
G.cancel = o => { const i = G.timers.indexOf(o); if (i >= 0) G.timers.splice(i, 1); };
G.runTimers = () => { for (const o of G.timers.slice()) if (o.at <= G.t) { G.cancel(o); o.fn(); } };
// Tween: fn gets 0..1 (eased) over s seconds.
G.tweens = [];
G.tween = (s, fn, ease = k => k * k * (3 - 2 * k)) => new Promise(res => G.tweens.push({ t0: G.t, s, fn, ease, res }));
G.runTweens = () => { for (const w of G.tweens.slice()) { const k = clamp((G.t - w.t0) / w.s, 0, 1); w.fn(w.ease(k)); if (k >= 1) { G.tweens.splice(G.tweens.indexOf(w), 1); w.res(); } } };
const easeOutBack = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);

// Repeatable random numbers, so the island is the same every time.
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v); }
function fbm(x, y, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s / n; }

// Model builder: add colored shapes, then get one merged geometry (one draw call per model).
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (o.flat !== false && !geo.userData.smooth) g.computeVertexNormals();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ')), new THREE.Vector3(o.sx || o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1));
    g.applyMatrix4(m);
    const col = new THREE.Color(color), P = g.attributes.position, N = g.attributes.normal, j = o.jitter || 0;
    for (let i = 0; i < P.count; i += 3) {
      const k = j ? 1 + (hash2(this.p.length + i, 7) - .5) * j : 1;
      for (let q = i; q < i + 3; q++) { this.p.push(P.getX(q), P.getY(q), P.getZ(q)); this.n.push(N.getX(q), N.getY(q), N.getZ(q)); this.c.push(col.r * k, col.g * k, col.b * k); }
    }
    return this;
  }
  box(w, h, d, color, x, y, z, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, o); }
  rbox(w, h, d, r, color, x, y, z, o) { return this.add(rbox(w, h, d, r), color, x, y, z, o); }
  cyl(r1, r2, h, seg, color, x, y, z, o) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, x, y, z, o); }
  ball(r, d, color, x, y, z, o) { return this.add(new THREE.IcosahedronGeometry(r, d), color, x, y, z, o); }
  cone(r, h, seg, color, x, y, z, o) { return this.add(new THREE.ConeGeometry(r, h, seg), color, x, y, z, o); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g; }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geo(), mat || G.mats.solid); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
// Box with soft rounded edges (toy look).
const rboxCache = {};
function rbox(w, h, d, r) {
  const key = [w, h, d, r].join(); if (rboxCache[key]) return rboxCache[key];
  const s = 3, g = new THREE.BoxGeometry(1, 1, 1, s + 2, s + 2, s + 2), P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), H = [w / 2, h / 2, d / 2], n = s + 2;
  const map = (u, hh) => { const i = Math.round((u + .5) * n); if (i === 0) return -hh; if (i === n) return hh; if (i === 1) return -hh + r * .35; if (i === n - 1) return hh - r * .35; return (-hh + r) + (i - 2) / (n - 4 || 1) * (2 * hh - 2 * r); };
  for (let i = 0; i < P.count; i++) {
    v.set(map(P.getX(i), H[0]), map(P.getY(i), H[1]), map(P.getZ(i), H[2]));
    c.set(clamp(v.x, -H[0] + r, H[0] - r), clamp(v.y, -H[1] + r, H[1] - r), clamp(v.z, -H[2] + r, H[2] - r));
    v.sub(c); if (v.lengthSq() < 1e-9) v.set(N.getX(i), N.getY(i), N.getZ(i)); v.normalize();
    N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  g.userData.smooth = true; return rboxCache[key] = g;
}
