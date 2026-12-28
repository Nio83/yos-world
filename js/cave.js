// The cave under Signal Peak. Walk into the mouth at the foot of the mountain, then explore the chambers.
'use strict';
const CX = 3000, CAVEN = 19; // 8 crystals, 4 fossils, 3 paintings, 4 chests
const CAVEGEMS = [[-2.2, -6.4], [3.4, -18.2], [-4.6, -27.5], [5.2, -31.4], [-14.8, -20.6], [16.4, -28.8], [-22.6, -31.4], [1.8, -49.2]];
const CAVEFOSSILS = [[4.8, -8.6], [-6.2, -26.2], [18.6, -33.2], [-2.4, -51.6]];
const CAVEPAINTS = [[-7.4, -11.2, 1.2], [8.2, -26.8, -1.4], [-17.2, -24.8, .4]];
const CAVECHESTS = [
  { i: 0, x: 3.6, z: 2.4, bucks: 15, name: 'Old chest' },
  { i: 1, x: -5.4, z: -30.2, bucks: 20, name: 'Crystal chest' },
  { i: 2, x: -23.4, z: -32.6, bucks: 25, name: 'Hidden chest' },
  { i: 3, x: 0.4, z: -52.4, bucks: 40, name: 'Grand chest', secret: 1 },
];
const BRAZIERS = [[-6.2, -25.4], [6.4, -25.8], [0.2, -34.6]];
const CHIMES = [[-3.2, -29.2], [3.6, -29.6], [0.2, -32.8]];
const PAINTSAY = ['A drawing of the mountain, with a little cave at the bottom.', 'Look! Someone painted glowing crystals, just like these.', 'This one shows a treasure chest. Maybe it is still here!'];

const caveSave = () => G.save.cave || (G.save.cave = { chests: [], gems: [], fossils: [], paints: [], braziers: [], chimes: [], secret: 0, seen: 0 });
const caveFinds = () => { const C = caveSave(); return C.gems.length + C.fossils.length + C.paints.length + C.chests.length; };

// Chambers and tunnels. Negative caveDist means inside the cave.
const CHAMBERS = [
  { x: 0, z: 6.2, r: 8.4, h: 6.4 },
  { x: 0, z: -10, r: 6.6, h: 5.8 },
  { x: 0, z: -28, r: 11.2, h: 7.4 },
  { x: -16.2, z: -22.4, r: 8.1, h: 6.2 },
  { x: 17.2, z: -30.2, r: 8.6, h: 6.6 },
  { x: -23.2, z: -32.2, r: 5.4, h: 5.4 },
  { x: 0, z: -50.4, r: 9.2, h: 7.2, secret: 1 },
];
const TUNNELS = [
  [0, 6.2, 0, -10, 3.5],
  [0, -10, 0, -28, 3.7],
  [-4.2, -22.2, -16.2, -22.4, 3.3],
  [4.4, -27.6, 17.2, -30.2, 3.3],
  [-16.2, -24.8, -23.2, -32.2, 2.7],
  [0, -36.4, 0, -46.2, 3.1, 1],
];
const distSeg = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = clamp(((px - ax) * dx + (pz - az) * dz) / l, 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
function caveDist(x, z, open = caveSave().secret) {
  let d = 1e9;
  for (const c of CHAMBERS) if (!c.secret || open) d = Math.min(d, Math.hypot(x - c.x, z - c.z) - c.r);
  for (const t of TUNNELS) if (!t[5] || open) d = Math.min(d, distSeg(x, z, t[0], t[1], t[2], t[3]) - t[4]);
  return d;
}
const caveInside = (x, z, pad = 0) => caveDist(x, z) < -pad;
function caveCeil(x, z) {
  let h = 5.3; for (const c of CHAMBERS) { const k = 1 - clamp(Math.hypot(x - c.x, z - c.z) / (c.r + 1.2), 0, 1); h = Math.max(h, lerp(5.3, c.h, k * k)); }
  return h;
}
function caveH(x, z) {
  let y = .12 + (fbm(x * .11 + 8, z * .11 + 3, 3) - .5) * .28;
  const pool = Math.hypot(x - 17.2, z + 30.2); if (pool < 4.4) y -= (1 - pool / 4.4) * .55;
  const mouth = sstep(10.5, 4.2, z); y = lerp(y, .08, mouth);
  return y;
}

const caveMat = () => new THREE.MeshLambertMaterial({ vertexColors: true });

function caveMesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = true; return m; }

// ---------- Underground world, built the first time he walks in ----------
function buildCaveWorld() {
  const W = G.caveW = { g: new THREE.Group(), things: [], chests: [], gems: [], fossils: [], paints: [], braziers: [], chimes: [], bats: [], ticks: [] };
  const g = W.g, r = rng(404), mat = caveMat(), glow = new THREE.MeshBasicMaterial({ vertexColors: true }); g.position.x = CX; G.scene.add(g);
  const mesh = (fn, x = 0, y = 0, z = 0, ry = 0, to = g, mtl = mat) => { const b = new Build(); fn(b); const m = b.mesh(mtl, false); m.position.set(x, y, z); m.rotation.y = ry; to.add(m); return m; };

  // Floor, ceiling and walls from one cave grid.
  {
    const x0 = -32, z0 = -62, nx = 46, nz = 56, st = 1.45, P = [], C = [], I = [], Pc = [], Cc = [], Ic = [], Pw = [], Cw = [], Iw = [];
    const rock = new THREE.Color('#6a5a4c'), rock2 = new THREE.Color('#4e433a'), wet = new THREE.Color('#3d4a48'), moss = new THREE.Color('#3f6a48'), ceil = new THREE.Color('#3a322c'), wall = new THREE.Color('#5a4c42');
    const col = new THREE.Color(), inside = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * st, z = z0 + j * st, inn = caveDist(x, z, 1) < .15; inside.push(inn);
      const y = caveH(x, z), yc = caveCeil(x, z), n = .86 + hash2(i, j) * .22;
      col.copy(rock).lerp(rock2, hash2(i + 3, j)).lerp(wet, sstep(3.8, 1.2, Math.hypot(x - 17.2, z + 30.2))).lerp(moss, sstep(6.4, 2.2, Math.hypot(x + 16.2, z + 22.4)) * .55).multiplyScalar(n);
      P.push(x, y, z); C.push(col.r, col.g, col.b);
      col.copy(ceil).multiplyScalar(.9 + hash2(i, j + 9) * .18); Pc.push(x, yc, z); Cc.push(col.r, col.g, col.b);
    }
    const id = (i, j) => j * nx + i;
    for (let j = 1; j < nz; j++) for (let i = 1; i < nx; i++) {
      const a = id(i - 1, j - 1), b = id(i, j - 1), c = id(i - 1, j), d = id(i, j);
      const mid = caveDist(x0 + (i - .5) * st, z0 + (j - .5) * st, 1) < .55;
      if (mid || (inside[a] && inside[b] && inside[c] && inside[d])) { I.push(a, c, b, b, c, d); Ic.push(a, b, c, b, d, c); }
    }
    const addWall = (x1, z1, x2, z2) => {
      const y1 = caveH(x1, z1) - .18, y2 = caveH(x2, z2) - .18, c1 = caveCeil(x1, z1) + .2, c2 = caveCeil(x2, z2) + .2, k = Pw.length / 3, n = .88 + hash2(Math.round(x1 * 3), Math.round(z1 * 3)) * .2;
      col.copy(wall).multiplyScalar(n); Pw.push(x1, y1, z1, x2, y2, z2, x2, c2, z2, x1, c1, z1); for (let q = 0; q < 4; q++) Cw.push(col.r, col.g, col.b); Iw.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (!inside[id(i, j)]) continue; const x = x0 + i * st, z = z0 + j * st;
      if (i + 1 < nx && !inside[id(i + 1, j)]) addWall(x + st * .5, z - st * .5, x + st * .5, z + st * .5);
      if (i && !inside[id(i - 1, j)]) addWall(x - st * .5, z + st * .5, x - st * .5, z - st * .5);
      if (j + 1 < nz && !inside[id(i, j + 1)]) addWall(x + st * .5, z + st * .5, x - st * .5, z + st * .5);
      if (j && !inside[id(i, j - 1)]) addWall(x - st * .5, z - st * .5, x + st * .5, z - st * .5);
    }
    const mk = (Pp, Cc2, Ii, side) => { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(Cc2, 3)); f.setIndex(Ii); f.computeVertexNormals(); const m = caveMesh(f, mat); if (side) m.material = mat; g.add(m); return m; };
    mk(P, C, I); mk(Pc, Cc, Ic); const wallMat = mat.clone(); wallMat.side = THREE.DoubleSide; const wm = mk(Pw, Cw, Iw); wm.material = wallMat;
    const under = new THREE.Mesh(new THREE.PlaneGeometry(84, 92), new THREE.MeshLambertMaterial({ color: 0x5a4a3c })); under.rotation.x = -Math.PI / 2; under.position.set(0, -.08, -22); under.receiveShadow = true; g.add(under);
  }

  // Dark cave sky, and daylight in the mouth so the way out is easy to see.
  {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(80, 16, 12), new THREE.MeshBasicMaterial({ color: 0x1a1410, side: THREE.BackSide, fog: false })); g.add(dome);
    const sky = new THREE.Mesh(new THREE.CircleGeometry(3.4, 18), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, fog: false })); sky.position.set(0, 3.1, 13.4); g.add(sky);
    mesh(b => { for (let i = 0; i < 9; i++) b.ball(1.15 - i * .04, 0, i % 2 ? '#6d6258' : '#7a6d60', Math.cos(i * .7) * 3.6, 1.4 + (i % 3) * .7, 12.6, { jitter: .18 }); b.ball(1.6, 0, '#5c534a', -3.4, 2.2, 12.2, { jitter: .16 }).ball(1.6, 0, '#65584c', 3.4, 2.2, 12.2, { jitter: .16 }).ball(1.8, 0, '#6a5d52', 0, 5.4, 12.4, { jitter: .14 }); }, 0, 0, 0);
  }

  // Stalactites, stalagmites, rocks. Instanced so phones stay smooth.
  const many = (fn, n, place, mtl = mat) => {
    const b = new Build(); fn(b); const m = new THREE.InstancedMesh(b.geo(), mtl, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(); let k = 0;
    for (let t = 0; t < n * 24 && k < n; t++) { const p = place(t); if (!p) continue; const [x, z, s, y, rx = 0] = p; m.setMatrixAt(k++, M.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, r() * 6.28, 0)), s3.set(s, s, s))); }
    m.count = k; m.castShadow = false; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); return m;
  };
  const spot = (pad = 1.4) => { const x = (r() - .5) * 58, z = -58 + r() * 70; return caveInside(x, z, pad) ? [x, z] : null; };
  many(b => b.cone(.18, 1.15, 5, '#8a7b6c', 0, -.55, 0).cone(.1, .45, 5, '#9a8b7a', 0, -1.25, 0), 70, () => { const p = spot(1.6); if (!p) return null; const [x, z] = p; return [x, z, .7 + r() * .8, caveCeil(x, z) - .05, Math.PI]; });
  many(b => b.cone(.22, 1.05, 5, '#7a6b5c', 0, .5, 0).cone(.12, .4, 5, '#8b7b6a', 0, 1.15, 0), 48, () => { const p = spot(1.5); if (!p) return null; const [x, z] = p; if (Math.hypot(x, z - 6) < 3.2 || Math.hypot(x - 17.2, z + 30.2) < 4.2) return null; return [x, z, .7 + r() * .7, caveH(x, z)]; });
  many(b => b.ball(.55, 0, '#6b5e52', 0, .22, 0, { sy: .7, jitter: .2 }).ball(.32, 0, '#7a6c5e', .4, .12, .2, { jitter: .18 }), 28, () => { const p = spot(1.8); if (!p) return null; return [p[0], p[1], .7 + r() * .8, caveH(p[0], p[1])]; });
  many(b => b.ball(.7, 0, '#5c5148', 0, .4, 0, { jitter: .22, sy: 1.1 }).ball(.45, 0, '#6a5c50', .4, .7, .1, { jitter: .18 }), 36, () => { const x = (r() - .5) * 58, z = -58 + r() * 70, d = caveDist(x, z, 1); return d < .2 && d > -1.3 ? [x, z, .8 + r() * .7, caveH(x, z)] : null; });

  // Glowing crystals
  const cryCols = ['#7ff5ff', '#ff8be0', '#9dff7a', '#ffe27a', '#b9a0ff'];
  W.gems = CAVEGEMS.map(([x, z], i) => {
    const o = new THREE.Group(), b = new Build(), c = cryCols[i % 5];
    for (let k = 0; k < 4; k++) { const a = k * 1.4, h = .55 + k * .22; b.cyl(.07, .11, h, 5, c, Math.cos(a) * .18, h / 2, Math.sin(a) * .18, { rz: (k - 1.5) * .18 }).cone(.1, .22, 5, '#ffffff', Math.cos(a) * .18, h + .08, Math.sin(a) * .18); }
    o.add(b.mesh(glow, false)); const halo = new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 8), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .18, depthWrite: false })); halo.position.y = .5; o.add(halo);
    o.position.set(x, caveH(x, z), z); g.add(o); return { i, x, z, o, halo };
  });

  // Fossils in the rock
  W.fossils = CAVEFOSSILS.map(([x, z], i) => {
    const o = new THREE.Group(); mesh(b => { b.ball(.42, 0, '#cbb892', 0, .18, 0, { sy: .35, jitter: .12 }); if (i % 2) { b.cyl(.05, .07, .7, 5, '#efe2c4', 0, .28, 0, { rz: 1.2 }).ball(.1, 0, '#efe2c4', .32, .28, 0).ball(.1, 0, '#efe2c4', -.32, .28, 0); } else { for (let k = 0; k < 5; k++) b.ball(.08, 0, '#efe2c4', Math.cos(k * 1.2) * .16, .3, Math.sin(k * 1.2) * .16); } }, 0, 0, 0, 0, o);
    o.position.set(x, caveH(x, z), z); g.add(o); return { i, x, z, o };
  });

  // Cave paintings
  W.paints = CAVEPAINTS.map(([x, z, ry], i) => {
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 120; const c = cv.getContext('2d'); c.fillStyle = '#5a4638'; c.fillRect(0, 0, 160, 120); c.strokeStyle = ['#e8c27a', '#7fe0ff', '#ffb36a'][i]; c.lineWidth = 5; c.lineCap = 'round';
    if (i === 0) { c.beginPath(); c.moveTo(20, 90); c.lineTo(70, 28); c.lineTo(120, 90); c.stroke(); c.beginPath(); c.arc(70, 78, 14, 0, 6.3); c.stroke(); }
    else if (i === 1) { for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(30 + k * 28, 90); c.lineTo(40 + k * 28, 40); c.lineTo(50 + k * 28, 90); c.stroke(); } }
    else { c.strokeRect(48, 48, 64, 40); c.beginPath(); c.moveTo(48, 48); c.quadraticCurveTo(80, 22, 112, 48); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, caveH(x, z) + 2.1, z); m.rotation.y = ry; g.add(m);
    return { i, x, z, m };
  });

  // Mushrooms in the side grotto
  many(b => { b.cyl(.08, .12, .55, 6, '#efe6c8', 0, .28, 0).ball(.32, 1, '#7dffb0', 0, .62, 0, { sy: .45 }).ball(.12, 1, '#d8ffe8', 0, .7, 0, { sy: .4 }); }, 22, () => { const a = r() * 6.28, d = 1.4 + r() * 5.4, x = -16.2 + Math.cos(a) * d, z = -22.4 + Math.sin(a) * d; return caveInside(x, z, 1.1) ? [x, z, .7 + r() * .6, caveH(x, z)] : null; }, glow);

  // Crystal pool
  {
    const water = new THREE.Mesh(new THREE.CircleGeometry(4.1, 22), new THREE.MeshPhongMaterial({ color: 0x3ad4e0, transparent: true, opacity: .72, shininess: 110, emissive: 0x146878 }));
    water.rotation.x = -Math.PI / 2; water.position.set(17.2, caveH(17.2, -30.2) + .08, -30.2); g.add(water); W.pool = water;
    W.things.push({ x: CX + 17.2, z: -30.2, get y() { return caveH(17.2, -30.2); }, r: 4.4, label: 'Splash', icon: 'hand', act() { G.sfx('splash'); G.puff(CX + 17.2, caveH(17.2, -30.2) + .3, -30.2, [0x9ff7ff, 0xffffff, 0x7dffb0], 22, { s: 2.4, up: 4 }); G.ui.toast('The pool sparkles!'); } });
  }

  // Torches and lanterns
  const torch = (x, z, tall = 1.6) => {
    mesh(b => b.cyl(.07, .09, tall, 6, '#6a4a32', 0, tall / 2, 0).cyl(.16, .12, .18, 8, '#3a2a22', 0, tall + .05, 0), x, caveH(x, z), z);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(.16, .42, 6), new THREE.MeshBasicMaterial({ color: 0xffb24a })); flame.position.set(x, caveH(x, z) + tall + .28, z); g.add(flame);
    W.ticks.push(() => { flame.scale.set(1 + Math.sin(G.t * 11 + x) * .12, 1 + Math.sin(G.t * 13 + z) * .18, 1); flame.material.color.setHSL(.08, 1, .55 + Math.sin(G.t * 9 + x) * .08); });
    return flame;
  };
  [[-3.4, 8.4], [3.4, 8.4], [-4.6, -9.2], [4.6, -9.2], [-8.4, -26.4], [8.6, -27.2], [-18.4, -19.6], [14.2, -26.4]].forEach(([x, z]) => torch(x, z));

  // Braziers: light all three to help open the secret.
  W.braziers = BRAZIERS.map(([x, z], i) => {
    const o = new THREE.Group(); mesh(b => b.cyl(.42, .5, .28, 10, '#5a534c', 0, .14, 0).cyl(.28, .34, .55, 10, '#6a6258', 0, .5, 0).cyl(.36, .22, .16, 10, '#4a433c', 0, .82, 0), 0, 0, 0, 0, o);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(.22, .55, 7), new THREE.MeshBasicMaterial({ color: 0xff9a3a })); fire.position.y = 1.12; fire.visible = caveSave().braziers.includes(i); o.add(fire); o.position.set(x, caveH(x, z), z); g.add(o);
    W.ticks.push(() => { if (!fire.visible) return; fire.scale.setScalar(1 + Math.sin(G.t * 10 + i) * .12); });
    W.things.push({ x: CX + x, z, get y() { return caveH(x, z); }, r: 2.6, get label() { return caveSave().braziers.includes(i) ? 'Warm fire' : 'Light'; }, icon: 'bolt', act() { lightBrazier(i, fire); } });
    return { i, x, z, fire };
  });

  // Crystal chimes
  W.chimes = CHIMES.map(([x, z], i) => {
    const o = new THREE.Group(), cols = ['#7ff5ff', '#ff9be8', '#ffe27a'];
    mesh(b => { b.cyl(.04, .05, 1.6, 5, '#d8f6ff', 0, 1.5, 0); for (let k = 0; k < 3; k++) b.cyl(.05, .08, .55 + k * .12, 5, cols[k], (k - 1) * .18, 1.15 - k * .08, 0); }, 0, 0, 0, 0, o, glow);
    o.position.set(x, caveH(x, z), z); g.add(o);
    W.ticks.push(() => { o.rotation.z = Math.sin(G.t * 1.6 + i) * .08; });
    W.things.push({ x: CX + x, z, get y() { return caveH(x, z); }, r: 2.4, label: 'Ring', icon: 'star', act() { ringChime(i, o); } });
    return { i, x, z, o };
  });

  // Secret door of stacked rocks
  W.door = mesh(b => { for (let i = 0; i < 8; i++) b.ball(.85, 0, i % 2 ? '#5a4e44' : '#6a5c50', (i % 3 - 1) * 1.15, .7 + Math.floor(i / 3) * 1.15, 0, { jitter: .18 }); }, 0, caveH(0, -38.6), -38.6);
  if (caveSave().secret) W.door.visible = false;

  // Treasure chests
  W.chests = CAVECHESTS.map(def => {
    const c = new THREE.Group(); c.position.set(def.x, caveH(def.x, def.z), def.z); c.rotation.y = def.i * .7; g.add(c);
    mesh(b => b.rbox(1.55, .72, 1.02, .06, '#6a4a32', 0, .36, 0).box(1.6, .1, 1.06, '#c9a24a', 0, .18, 0).box(.26, .3, .1, '#e0c060', 0, .52, .52).box(1.28, .08, .74, '#d4b056', 0, .72, 0), 0, 0, 0, 0, c);
    const lid = new THREE.Group(); lid.position.set(0, .72, -.5); c.add(lid);
    mesh(b => b.cyl(.5, .5, 1.55, 10, '#7a5638', 0, 0, .5, { rz: Math.PI / 2, sx: .72 }).box(.18, .08, 1.06, '#c9a24a', -.52, .32, .5).box(.18, .08, 1.06, '#c9a24a', .52, .32, .5), 0, 0, 0, 0, lid);
    if (caveSave().chests.includes(def.i)) lid.rotation.x = -1.55;
    W.things.push({
      get x() { return CX + def.x; }, z: def.z, get y() { return caveH(def.x, def.z); }, get r() { return def.secret && !caveSave().secret ? 0 : 3.2; },
      get label() { return caveSave().chests.includes(def.i) ? 'Open chest' : 'Open'; }, icon: 'gift',
      act() { openChest(def, lid); },
    });
    return { ...def, lid, g: c };
  });

  // Friendly cave bats
  const batMesh = () => { const o = new THREE.Group(), b = new Build(); b.ball(.16, 1, '#3a3148', 0, 0, 0, { sz: 1.2 }).ball(.1, 1, '#4a3f5c', 0, .08, .12); o.add(b.mesh(mat, false)); o.w = [-1, 1].map(s => { const w = new THREE.Mesh(new THREE.PlaneGeometry(.42, .18).translate(s * .22, 0, 0), new THREE.MeshLambertMaterial({ color: 0x2c2438, side: THREE.DoubleSide })); o.add(w); return w; }); return o; };
  for (let i = 0; i < 7; i++) { const o = batMesh(); o.ph = i * 1.1; o.home = [Math.cos(i) * 5, -26 + Math.sin(i * 1.7) * 4]; g.add(o); W.bats.push(o); }
  W.things.push({ get x() { return CX + (W.bats[0]?.position.x || 0); }, get z() { return W.bats[0]?.position.z || -26; }, get y() { return W.bats[0]?.position.y || 3; }, r: 3.4, label: 'Say hi', icon: 'heart', act() { G.sfx('bat'); G.ui.toast('The bats flutter and squeak hello!'); W.bats.forEach(b => b.scare = G.t + 1.4); } });

  // Glow bugs / cave fireflies
  const nFly = 28, fly = W.flies = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 5), new THREE.MeshBasicMaterial({ color: 0xb8ff7a }), nFly); fly.frustumCulled = false; g.add(fly);
  W.flyL = Array.from({ length: nFly }, (_, i) => [(-16 + (i % 7) * 1.4), 1.4 + (i % 4) * .35, -22 + Math.floor(i / 7) * 1.3, i]);

  // Drips from the ceiling
  W.drips = [[2.2, -14], [-3.4, -24], [16.4, -28], [-15.2, -21], [0.6, -47]];

  // Headlamp around Yo
  W.lamp = new THREE.PointLight(0xffe2b0, 0, 16, 1.35); W.lamp.visible = false; G.scene.add(W.lamp);
  W.lamp2 = new THREE.PointLight(0x7fe0ff, 0, 14, 1.5); W.lamp2.position.set(CX, 3.2, -28); G.scene.add(W.lamp2);
  W.lamp3 = new THREE.PointLight(0xffb060, 0, 12, 1.4); W.lamp3.position.set(CX, 2.4, 7); G.scene.add(W.lamp3);

  g.visible = false;
}

function lightBrazier(i, fire) {
  const C = caveSave(); if (C.braziers.includes(i)) { G.sfx('soft'); G.ui.toast('The fire is already lit.'); return; }
  C.braziers.push(i); fire.visible = true; G.sfx('brazier'); G.puff(CX + BRAZIERS[i][0], caveH(...BRAZIERS[i]) + 1.2, BRAZIERS[i][1], [0xffb24a, 0xffe27a, 0xff6a2a], 16, { s: 2.4, up: 3 }); G.persist();
  G.ui.toast(`Brazier ${C.braziers.length} of 3 lit!`); trySecret();
}
function ringChime(i, o) {
  const C = caveSave(); G.sfx('chime', i); G.tween(.45, k => o.rotation.z = Math.sin(k * Math.PI * 4) * .25 * (1 - k));
  if (!C.chimes.includes(i)) { C.chimes.push(i); G.persist(); }
  G.ui.toast(C.chimes.length < 3 ? `The crystal sings! ${C.chimes.length} of 3` : 'All the chimes are singing!');
  trySecret();
}
function trySecret() {
  const C = caveSave(); if (C.secret || C.braziers.length < 3 || C.chimes.length < 3) return;
  C.secret = 1; G.persist(); const W = G.caveW; if (W?.door) { G.sfx('wake'); G.shake = .35; G.tween(1.1, k => { W.door.position.y = caveH(0, -38.6) - k * 3.4; W.door.rotation.z = k * .2; }).then(() => { W.door.visible = false; }); }
  G.say('Blip', 'The old door rumbled open! A hidden chamber is behind it.', { quick: true, face: 'wow' }); G.setGoal();
}
function openChest(def, lid) {
  const C = caveSave(); if (C.chests.includes(def.i)) { G.sfx('soft'); G.ui.toast('This chest is already open.'); return; }
  if (def.secret && !C.secret) return;
  C.chests.push(def.i); G.sfx('chest'); G.tween(.75, k => lid.rotation.x = -1.6 * k, easeOutBack);
  const y = caveH(def.x, def.z) + 1;
  for (let i = 0; i < 5; i++) G.later(.28 + i * .12, () => { G.puff(CX + def.x, y, def.z, [0xffd23f, 0xfff0a8, 0xff8a2a], 12, { s: 3, up: 5, g: 3, l: 1.3 }); G.sfx('note', 3 + i); });
  G.later(1.1, () => { G.addBucks(def.bucks); G.sfx('win'); G.ui.toast(`${def.name}! ${def.bucks} Yo Bucks`); G.persist(); G.setGoal(); G.ui.refresh(); });
}

function collectNear() {
  const C = caveSave(), W = G.caveW, p = G.P.pos, lx = p.x - CX, lz = p.z;
  for (const g of W.gems) if (g.o.visible && Math.hypot(g.x - lx, g.z - lz) < 1.55) {
    g.o.visible = false; C.gems.push(g.i); G.sfx('spark'); G.puff(CX + g.x, caveH(g.x, g.z) + .7, g.z, [0x7ff5ff, 0xffffff, 0xff8be0], 16, { s: 2.6 });
    const n = caveFinds(); G.ui.toast(`Crystal! Cave finds: ${n} of ${CAVEN}`); if (n === CAVEN) allFound(); G.persist(); G.setGoal();
  }
  for (const g of W.fossils) if (g.o.visible && Math.hypot(g.x - lx, g.z - lz) < 1.6) {
    g.o.visible = false; C.fossils.push(g.i); G.sfx('right'); G.puff(CX + g.x, caveH(g.x, g.z) + .4, g.z, [0xefe2c4, 0xffffff], 12);
    const n = caveFinds(); G.ui.toast(`A fossil! Cave finds: ${n} of ${CAVEN}`); if (n === CAVEN) allFound(); G.persist(); G.setGoal();
  }
}
function allFound() { G.sfx('win'); G.confetti(G.P.pos.x, G.P.pos.y + 1.6, G.P.pos.z, 40); G.addBucks(30); G.say('Blip', 'You found every cave treasure! Here are 30 more Yo Bucks.', { quick: true, face: 'joy' }); }

G.caveGoal = () => {
  const n = caveFinds(); G.goal = null; G.ui.goal(n >= CAVEN ? 'You found every cave treasure!' : `Cave finds: ${n} of ${CAVEN}`, '🪨', 'Explore the cave. Find crystals, fossils, paintings and old chests.');
};
G.caveThings = () => {
  const W = G.caveW; if (!W) return [];
  return [...W.things, ...W.paints.map(p => ({ x: CX + p.x, z: p.z, y: caveH(p.x, p.z) + 1.6, r: 2.8, label: caveSave().paints.includes(p.i) ? 'Look again' : 'Look', icon: 'camera', act() { lookPaint(p); } })), { get x() { return G.P.pos.z > 9.2 ? G.P.pos.x : 1e6; }, get z() { return G.P.pos.z; }, get y() { return G.P.pos.y; }, r: 2.2, noTap: true, label: 'Go out', icon: 'out', act: () => G.leaveCave() }];
};
function lookPaint(p) {
  const C = caveSave(); if (!C.paints.includes(p.i)) { C.paints.push(p.i); G.persist(); G.setGoal(); }
  G.sfx('spark'); G.say('Blip', PAINTSAY[p.i], { quick: true, face: 'wow' }); if (caveFinds() === CAVEN) allFound();
}

G.camCave = (want, look) => {
  const pull = (v) => {
    let x = v.x - CX, z = v.z; if (caveInside(x, z, .35)) return;
    for (let i = 0; i < 8; i++) { const gx = caveDist(x + .25, z) - caveDist(x - .25, z), gz = caveDist(x, z + .25) - caveDist(x, z - .25), n = Math.hypot(gx, gz) || 1, e = caveDist(x, z) + .4; if (e <= 0) break; x -= gx / n * e; z -= gz / n * e; }
    v.x = CX + x; v.z = z;
  };
  pull(want);
  const fl = caveH(want.x - CX, want.z) + .45, ceil = caveCeil(want.x - CX, want.z) - .35;
  if (want.y < fl) want.y = fl; if (want.y > ceil) want.y = ceil;
  if (look.y > caveCeil(look.x - CX, look.z) - .5) look.y = caveCeil(look.x - CX, look.z) - .5;
};

G.enterCave = async () => {
  if (G.lock || G.cave) return; const P = G.P, S = G.save, C = caveSave(); G.dropCarry?.(); if (P.car) G.exitCar(); G.walkTo = null; G.lock = true; G.ui.refresh(); G.hush();
  G.sfx('door'); G.persist(); await G.ui.fade(true); await new Promise(r => setTimeout(r, 30)); if (!G.caveW) buildCaveWorld(); const W = G.caveW;
  G.ui.hush?.(); G.mode = 'play'; G.cave = { t: 0, cool: 1.2 }; G.inZone = true; G.island.visible = false; G.zoneHub.visible = false; W.g.visible = true; document.body.classList.add('cave');
  W.zb = G.zoneBounds; W.zf = G.zoneFloor; G.zoneBounds = p => {
    let x = p.x - CX, z = p.z; if (caveInside(x, z, .42)) return;
    for (let i = 0; i < 6; i++) { const gx = caveDist(x + .2, z) - caveDist(x - .2, z), gz = caveDist(x, z + .2) - caveDist(x, z - .2), n = Math.hypot(gx, gz) || 1, e = caveDist(x, z) + .45; if (e <= 0) break; x -= gx / n * e; z -= gz / n * e; }
    p.x = CX + x; p.z = z;
  };
  G.zoneFloor = (x, z) => caveH(x - CX, z);
  G.zoneLook = W.look = { stars: 0, fog: [14, 54], top: '#241c16', hor: '#3a2c22', sun: '#ffd2a0', power: 1.15, amb: 1.35 };
  P.pos.set(CX, caveH(0, 7.1), 7.1); P.vy = 0; P.sp = 0; P.yaw = Math.PI; G.camYaw = 0; G.camPitch = .26; G.snapCam = true; P.blob.visible = true;
  W.lamp.visible = W.lamp2.visible = W.lamp3.visible = true; G.persist();
  G.lock = false; G.setGoal(); G.ui.refresh(); await G.ui.fade(false);
  if (!C.seen) { C.seen = 1; G.persist(); G.lock = true; G.ui.refresh(); await G.say('Blip', 'A cave under the mountain! It is dark, but the crystals glow.', { face: 'wow' }); await G.say('Blip', 'Find old chests, fossils and paintings. Light the braziers and ring the chimes for a secret!', { face: 'joy', btn: 'Let us go' }); G.lock = false; G.ui.refresh(); }
};
G.leaveCave = async quick => {
  const W = G.caveW, P = G.P; if (!G.cave) return; if (!quick) { G.lock = true; G.ui.refresh(); G.sfx('door'); await G.ui.fade(true); }
  G.ui.bubble(null); G.cave = null; G.inZone = false; if (W) { G.zoneBounds = W.zb; G.zoneFloor = W.zf; W.g.visible = false; W.lamp.visible = W.lamp2.visible = W.lamp3.visible = false; }
  G.island.visible = true; document.body.classList.remove('cave');
  const m = PLACES.cave; G.teleport(m.x, m.z + 9.2, Math.PI); G.caveCool = G.t + 1.6; G.persist(); G.setGoal();
  if (quick) return; G.lock = false; G.ui.refresh(); await G.ui.fade(false);
};

G.updateCave = dt => {
  const W = G.caveW, C = caveSave(), p = G.P.pos, lx = p.x - CX; if (!W) return; G.cave.t += dt; G.cave.cool = Math.max(0, (G.cave.cool || 0) - dt);
  W.lamp.position.set(p.x + Math.sin(G.P.yaw) * 1.4, p.y + 1.7, p.z + Math.cos(G.P.yaw) * 1.4); W.lamp.intensity = 26 + Math.sin(G.t * 7) * 1.6;
  W.lamp2.intensity = 16 + Math.sin(G.t * 2.2) * 2.4; W.lamp3.intensity = 18 + Math.sin(G.t * 8) * 2.4;
  if (W.pool) W.pool.material.opacity = .66 + Math.sin(G.t * 1.6) * .06;
  for (const g of W.gems) { g.o.visible = !C.gems.includes(g.i); if (g.o.visible) { g.o.rotation.y = G.t * .6 + g.i; g.halo.scale.setScalar(1 + Math.sin(G.t * 3 + g.i) * .12); } }
  for (const g of W.fossils) g.o.visible = !C.fossils.includes(g.i);
  collectNear();
  const M = G._cm || (G._cm = new THREE.Matrix4()), v = G._cv || (G._cv = new THREE.Vector3());
  W.flyL.forEach((f, i) => { const x = -16.2 + Math.sin(G.t * .7 + f[3]) * 4.2, y = 1.5 + Math.sin(G.t * 1.8 + f[3]) * .45, z = -22.4 + Math.cos(G.t * .6 + f[3] * 1.3) * 3.6; W.flies.setMatrixAt(i, M.makeTranslation(x, y, z)); }); W.flies.instanceMatrix.needsUpdate = true;
  W.bats.forEach((b, i) => {
    const scare = b.scare > G.t, t = G.t * (scare ? 2.4 : 1) + b.ph, x = Math.cos(t * .55) * (5.5 + i * .3), z = -27 + Math.sin(t * .48) * 4.4, y = 3.4 + Math.sin(t * 1.6) * .5;
    b.position.set(x, y, z); b.rotation.y = t; const f = Math.sin(G.t * (scare ? 22 : 14) + i) * .9; b.w[0].rotation.z = -f; b.w[1].rotation.z = f;
  });
  W.ticks.forEach(f => f(dt));
  if (Math.random() < dt * .55) { const d = pick(W.drips); G.sfx('drip'); G.puff(CX + d[0], caveH(d[0], d[1]) + .1, d[1], [0x9fd8e8, 0xffffff], 2, { s: .35, up: .2, g: 8, l: .45, k: .7 }); }
  if (Math.random() < dt * .08) G.sfx('bat');
  if (G.cave.cool <= 0 && p.z > 11.4) G.leaveCave();
};

// ---------- Cave mouth at the foot of the mountain ----------
G.initCave = () => {
  const m = G.caveAt = { ...PLACES.cave, y: heightAt(PLACES.cave.x, PLACES.cave.z) }, I = G.island, y = m.y;
  const g = new THREE.Group(); g.position.set(m.x, y, m.z); I.add(g);
  const b = new Build();
  // Rocky arch and mine timbers, facing the meadow so the mouth is easy to spot.
  for (const s of [-1, 1]) {
    b.ball(1.7, 0, '#7a6d60', s * 2.7, 1.2, -.15, { jitter: .16, sy: 1.2 }).ball(1.25, 0, '#6a5e52', s * 2.85, 2.65, -.2, { jitter: .14 });
    b.cyl(.18, .22, 3.5, 6, '#6a4a32', s * 1.95, 1.75, 1.05).box(.42, .18, .42, '#5a4030', s * 1.95, 3.45, 1.05);
  }
  b.ball(1.9, 0, '#75685c', 0, 3.7, -.2, { jitter: .14, sy: .72 }).box(4.5, .32, .32, '#6a4a32', 0, 3.42, 1.05);
  b.box(3.6, 3.4, .22, '#120e0c', 0, 1.7, .28);
  g.add(b.mesh(G.mats.see));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), new THREE.MeshBasicMaterial({ color: 0x070605 })); hole.position.set(0, 1.7, .5); hole.scale.set(1.05, 1.22, 1); g.add(hole);
  for (const s of [-1, 1]) {
    const lb = new Build(); lb.cyl(.06, .07, 1.7, 6, '#5a4030', 0, .85, 0).box(.32, .38, .32, '#3a2a20', 0, 1.82, 0); const lamp = lb.mesh(); lamp.position.set(s * 2.55, 0, 1.85); g.add(lamp);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc56a })); glow.position.set(s * 2.55, 1.82, 1.85); g.add(glow);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(.42, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb24a, transparent: true, opacity: .28, depthWrite: false })); halo.position.copy(glow.position); g.add(halo);
    G.ticks.push(() => { const k = 1 + Math.sin(G.t * 8 + s) * .1; glow.scale.setScalar(k); halo.scale.setScalar(k); });
  }
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 80; const c = cv.getContext('2d'); c.fillStyle = '#6a4a32'; c.fillRect(0, 0, 192, 80); c.fillStyle = '#ffe9b0'; c.font = FONT(42, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CAVE', 96, 44);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.85, .76), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, 4.15, 1.24); g.add(sign);
  const sb = new Build(); sb.box(2.02, .9, .1, '#5a4030', 0, 4.15, 1.18); g.add(sb.mesh());
  const trail = new Build(); for (let i = 0; i < 8; i++) trail.ball(.3, 0, i % 2 ? '#8a7d70' : '#9a8c7c', (i % 2 ? .38 : -.32), .08, 2.2 + i * .9, { sy: .35, jitter: .2 }); g.add(trail.mesh(G.mats.see));
  G.addCol({ x: m.x - 2.6, z: m.z, r: 1.2, y0: y - 1, y1: y + 3.5, nostand: true });
  G.addCol({ x: m.x + 2.6, z: m.z, r: 1.2, y0: y - 1, y1: y + 3.5, nostand: true });
  G.addCol({ x: m.x, z: m.z - .2, hx: 2.4, hz: .4, a: 0, y0: y + 2.7, y1: y + 4.6, nostand: true });
  G.things.push({ x: m.x, z: m.z + 1.8, y, r: 3.4, label: 'Enter', icon: 'door', act: () => G.enterCave() });
  G.ticks.push(() => {
    if (G.inZone || G.lock || G.mode !== 'play' || G.P.car || G.t < (G.caveCool || 0)) return;
    if (Math.hypot(G.P.pos.x - m.x, G.P.pos.z - (m.z + .4)) < 1.7) G.enterCave();
  });
};
