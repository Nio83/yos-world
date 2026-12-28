// Cloud Kingdom: a sky world of cloud islands, reached by the hot-air balloon on the meadow.
'use strict';
(() => {
const SX = 12000, SKYN = 15; // 3 chests, 8 stars, 4 sunbeams. Far from Dino Valley, which also sits off the island.
const ISLES = [
  { x: 0, z: 6, r: 12.2, y: 0, c: '#fff7fb', c2: '#ffe4f0' },
  { x: 0, z: -18, r: 10.4, y: .55, c: '#ffffff', c2: '#eef6ff' },
  { x: 20.5, z: -28, r: 8.6, y: 1.45, c: '#ffeaf4', c2: '#ffd0e6' },
  { x: -20.5, z: -28, r: 8.6, y: 1.15, c: '#e8f6ff', c2: '#cfe8ff' },
  { x: 24.5, z: -46.5, r: 7.8, y: 9.1, c: '#fff4cc', c2: '#ffe08a' },
  { x: -23, z: -47.5, r: 7.6, y: 7.5, c: '#f3e9ff', c2: '#dcc8ff' },
  { x: 0, z: -54, r: 11.2, y: 2.7, c: '#ffffff', c2: '#e4f0ff' },
];
const BRIDGES = [[0, 1], [1, 2], [1, 3], [2, 6], [3, 6], [3, 5]];
const PADS = [
  { x: 20.5, z: -28, to: 4, vy: 20.5 },
  { x: -20.5, z: -28, to: 5, vy: 19.2 },
  { x: 4.2, z: 8.4, to: 1, vy: 14.5 },
];
const CHIMES = [
  { x: -18.2, z: -25.2, n: 0 }, { x: -23.4, z: -27.6, n: 1 }, { x: -20.6, z: -31.4, n: 2 },
  { x: -24.8, z: -46.2, n: 3 }, { x: -20.4, z: -49.6, n: 4 },
];
const SONG = [0, 1, 2, 3, 4];
const CHESTS = [
  { i: 0, x: 21.4, z: -29.2, y: 1.45, bucks: 12, name: 'Sky chest' },
  { i: 1, x: 24.2, z: -46.2, y: 9.1, bucks: 18, name: 'Sun chest' },
  { i: 2, x: 0.4, z: -54.8, y: 2.7, bucks: 30, name: 'Secret sky chest', secret: 1 },
];
const STARS = [[-3.2, 1.4, 4.2], [3.6, 1.5, -16.4], [18.4, 2.6, -26.2], [-17.2, 2.3, -30.6], [23.2, 10.4, -44.2], [-21.4, 8.8, -45.4], [4.4, 4.1, -52.2], [-5.2, 4.0, -55.4]];
const SUNS = [[1.2, 2.2, -8.4], [12.4, 3.1, -24.6], [-12.8, 3.0, -24.2], [24.8, 10.6, -47.8]];
const RAIN = ['#ff5a6a', '#ff9f43', '#ffd84a', '#4fcf6a', '#3f9bff', '#9b6bff'];
const CHIME_F = [523.3, 587.3, 659.3, 784, 880];

const skySave = () => G.save.clouds || (G.save.clouds = { seen: 0, chests: [], stars: [], suns: [], chimes: [], seq: [], secret: 0 });
const skyFinds = () => { const C = skySave(); return C.chests.length + C.stars.length + C.suns.length; };
const isleAt = (x, z) => { let b = ISLES[0], bd = 1e9; for (const s of ISLES) { const d = Math.hypot(x - s.x, z - s.z) - s.r; if (d < bd) { bd = d; b = s; } } return b; };
const distSeg = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = clamp(((px - ax) * dx + (pz - az) * dz) / l, 0, 1); return { t, d: Math.hypot(px - ax - dx * t, pz - az - dz * t) }; };

function skyH(x, z) {
  let h = -80;
  for (const s of ISLES) { const d = Math.hypot(x - s.x, z - s.z); if (d < s.r) { const k = 1 - d / s.r; h = Math.max(h, s.y + k * k * .62); } }
  for (const [ia, ib] of BRIDGES) {
    const A = ISLES[ia], B = ISLES[ib], q = distSeg(x, z, A.x, A.z, B.x, B.z);
    if (q.d < 1.85 && q.t > .02 && q.t < .98) h = Math.max(h, lerp(A.y, B.y, q.t) + Math.sin(q.t * Math.PI) * 1.55 + .08);
  }
  return h;
}
const onSky = (x, z) => skyH(x, z) > -20;

function puffCloud(b, x, y, z, s, c, c2) {
  b.ball(s, 1, c, x, y, z, { sy: .62, jitter: .08 });
  b.ball(s * .72, 1, c2, x + s * .62, y - s * .12, z + s * .18, { sy: .58, jitter: .08 });
  b.ball(s * .66, 1, c, x - s * .58, y - s * .16, z - s * .12, { sy: .55, jitter: .08 });
  b.ball(s * .48, 1, c2, x + s * .12, y + s * .28, z - s * .28, { sy: .7, jitter: .06 });
}

function makeBalloon(cols, s = 1) {
  const g = new THREE.Group(), env = new THREE.Group(), b = new Build();
  cols.forEach((c, i) => b.ball(2.15 - Math.abs(i - 1.6) * .18, 1, c, 0, 4.55 + i * .72, 0, { sy: .92 }));
  b.cyl(.18, .55, .7, 10, cols[0], 0, 3.55, 0); env.add(b.mesh(G.mats.own, false));
  const k = new Build(); k.rbox(1.55, .85, 1.55, .1, '#c98d5b', 0, .55, 0).rbox(1.7, .12, 1.7, .04, '#a9713f', 0, 1.02, 0);
  for (const x of [-.62, .62]) for (const z of [-.62, .62]) k.cyl(.035, .035, 2.15, 5, '#fff6df', x, 2.15, z);
  g.add(env, k.mesh()); g.env = env; g.scale.setScalar(s); return g;
}

function signMesh(text, w = 2.6, h = .72) {
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 108; const c = cv.getContext('2d');
  c.fillStyle = '#fff6df'; c.fillRect(0, 0, 384, 108); c.fillStyle = '#2f6bff'; c.fillRect(8, 8, 368, 92);
  c.fillStyle = '#fff'; c.font = FONT(text.length > 10 ? 42 : 52, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 192, 56);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); back.rotation.y = Math.PI; back.position.z = -.04;
  g.add(m, back); return g;
}

function rainbowBridge(A, B) {
  const g = new THREE.Group(), dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), n = Math.max(8, Math.round(len / 1.15));
  g.position.set((A.x + B.x) / 2, 0, (A.z + B.z) / 2); g.rotation.y = yaw;
  for (let band = 0; band < 6; band++) {
    const b = new Build();
    for (let i = 0; i <= n; i++) {
      const t = i / n, y = lerp(A.y, B.y, t) + Math.sin(t * Math.PI) * 1.55, z = (t - .5) * len;
      b.rbox(1.55, .16, len / n + .08, .04, RAIN[band], (band - 2.5) * .28, y + .08, z);
    }
    const m = b.mesh(G.mats.glow, false); g.add(m);
  }
  const rail = new Build();
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(A.y, B.y, t) + Math.sin(t * Math.PI) * 1.55, z = (t - .5) * len; rail.cyl(.05, .05, .7, 5, '#fff6df', s * 1.05, y + .42, z); }
  g.add(rail.mesh(G.mats.own, false)); return g;
}

function buildSkyWorld() {
  const W = G.cloudW = { g: new THREE.Group(), things: [], ticks: [], chests: [], chimes: [], stars: [], suns: [], pads: [], wisps: [] };
  const g = W.g, mat = G.mats.own, glow = G.mats.glow; g.position.set(SX, 0, 0); G.scene.add(g);
  const mesh = (fn, x = 0, y = 0, z = 0, ry = 0, to = g, mtl = mat) => { const b = new Build(); fn(b); const m = b.mesh(mtl, false); m.position.set(x, y, z); m.rotation.y = ry; to.add(m); return m; };

  for (const s of ISLES) {
    mesh(b => { puffCloud(b, 0, s.y - 1.55, 0, s.r * .58, s.c, s.c2); puffCloud(b, s.r * .28, s.y - 1.85, -s.r * .18, s.r * .34, s.c2, s.c); puffCloud(b, -s.r * .3, s.y - 1.8, s.r * .16, s.r * .32, s.c, '#ffffff'); }, s.x, 0, s.z);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(s.r * .9, s.r * .96, .34, 22), new THREE.MeshLambertMaterial({ color: s.c }));
    top.position.set(s.x, s.y - .04, s.z); top.receiveShadow = true; g.add(top);
  }
  for (const [ia, ib] of BRIDGES) g.add(rainbowBridge(ISLES[ia], ISLES[ib]));

  // Return balloon dock
  const dock = makeBalloon(['#ff5a6a', '#ffc21f', '#2f6bff', '#ffffff', '#ff8fc0'], .62); dock.position.set(0, 0, 10.2); g.add(dock); W.dock = dock;
  mesh(b => b.rbox(4.4, .22, 3.4, .06, '#d9b98a', 0, .12, 0).rbox(4.1, .08, 3.1, .03, '#c9a36a', 0, .26, 0), 0, 0, 10.2);
  const homeSign = signMesh('HOME', 1.8, .55); homeSign.position.set(0, 1.55, 12); g.add(homeSign);
  W.things.push({ x: SX, z: 10.2, y: 0, r: 3.4, label: 'Float down!', icon: 'down', act: () => G.leaveClouds() });

  // Trampolines
  W.pads = PADS.map((p, i) => {
    const o = new THREE.Group(); mesh(b => { b.cyl(1.55, 1.7, .22, 18, '#ff8fc0', 0, .2, 0).cyl(1.2, 1.2, .1, 18, '#fff6df', 0, .34, 0); for (let k = 0; k < 8; k++) b.ball(.16, 1, RAIN[k % 6], Math.cos(k * .785) * 1.45, .28, Math.sin(k * .785) * 1.45); }, 0, 0, 0, 0, o);
    const y = skyH(p.x, p.z); o.position.set(p.x, y, p.z); g.add(o);
    W.ticks.push(() => { o.scale.y = 1 + Math.sin(G.t * 3 + i) * .04; });
    W.things.push({ x: SX + p.x, z: p.z, get y() { return skyH(p.x, p.z); }, r: 2.3, label: 'Bounce', icon: 'up', act: () => bouncePad(p) });
    return { ...p, o, cool: 0 };
  });

  // Wind chimes
  W.chimes = CHIMES.map((c, i) => {
    const o = new THREE.Group(), col = RAIN[i % 6];
    mesh(b => { b.cyl(.05, .06, 1.8, 6, '#fff6df', 0, 1.7, 0); for (let k = 0; k < 4; k++) b.cyl(.05, .08, .42 + k * .1, 6, k % 2 ? col : '#ffffff', (k - 1.5) * .16, 1.15 - k * .12, 0); b.ball(.12, 1, '#ffd23f', 0, 2.55, 0); }, 0, 0, 0, 0, o, glow);
    const y = skyH(c.x, c.z); o.position.set(c.x, y, c.z); g.add(o);
    W.ticks.push(() => { o.rotation.z = Math.sin(G.t * 1.7 + i) * .1; o.rotation.x = Math.cos(G.t * 1.3 + i) * .06; });
    W.things.push({ x: SX + c.x, z: c.z, get y() { return skyH(c.x, c.z); }, r: 2.4, label: 'Ring', icon: 'star', act: () => ringSkyChime(i, o) });
    return { ...c, o };
  });

  // Chests
  W.chests = CHESTS.map(def => {
    const c = new THREE.Group(); c.position.set(def.x, skyH(def.x, def.z), def.z); c.rotation.y = def.i * .8; g.add(c);
    mesh(b => b.rbox(1.55, .72, 1.05, .06, '#f0c14a', 0, .36, 0).box(1.6, .1, 1.1, '#fff1a8', 0, .18, 0).box(.28, .32, .1, '#fff6df', 0, .52, .54).box(1.28, .08, .76, '#ffe27a', 0, .72, 0), 0, 0, 0, 0, c);
    const lid = new THREE.Group(); lid.position.set(0, .72, -.52); c.add(lid);
    mesh(b => b.cyl(.5, .5, 1.55, 10, '#ffd86a', 0, 0, .52, { rz: Math.PI / 2, sx: .72 }).box(.18, .08, 1.1, '#fff1a8', -.52, .32, .52).box(.18, .08, 1.1, '#fff1a8', .52, .32, .52), 0, 0, 0, 0, lid);
    if (skySave().chests.includes(def.i)) lid.rotation.x = -1.55;
    const spark = new THREE.Mesh(new THREE.SphereGeometry(.55, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: .22, depthWrite: false })); spark.position.y = .7; c.add(spark);
    W.ticks.push(() => { spark.scale.setScalar(1 + Math.sin(G.t * 3 + def.i) * .12); spark.visible = !skySave().chests.includes(def.i) && (!def.secret || skySave().secret); c.visible = !def.secret || skySave().secret || skySave().chests.includes(def.i); });
    W.things.push({
      get x() { return SX + def.x; }, z: def.z, get y() { return skyH(def.x, def.z); },
      get r() { return def.secret && !skySave().secret ? 0 : 3.1; },
      get label() { return skySave().chests.includes(def.i) ? 'Open chest' : 'Open'; }, icon: 'gift',
      act() { openSkyChest(def, lid); },
    });
    return { ...def, lid, g: c };
  });

  const token = (list, store, picColor, haloColor) => list.map((p, i) => {
    const o = new THREE.Group();
    o.add(new THREE.Mesh(new THREE.OctahedronGeometry(.34, 0), new THREE.MeshBasicMaterial({ color: picColor })), new THREE.Mesh(new THREE.SphereGeometry(.62, 12, 8), new THREE.MeshBasicMaterial({ color: haloColor, transparent: true, opacity: .22, depthWrite: false })));
    o.position.set(p[0], p[1], p[2]); g.add(o); return { i, x: p[0], y: p[1], z: p[2], o, store };
  });
  W.stars = token(STARS, 'stars', 0xfff1a8, 0xffe27a);
  W.suns = token(SUNS, 'suns', 0xffd23f, 0xfff6c8);

  // Sun, beams, drifting wisps
  const sun = new THREE.Mesh(new THREE.SphereGeometry(7.5, 18, 14), new THREE.MeshBasicMaterial({ color: 0xfff1b0, fog: false })); sun.position.set(38, 34, -70); g.add(sun);
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(11, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .18, depthWrite: false, fog: false })); sunHalo.position.copy(sun.position); g.add(sunHalo);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2 + i * .15, 28), beamMat); m.position.set(-8 + i * 5.4, 16, -30 - (i % 3) * 6); m.rotation.set(.18, i * .4, .12); g.add(m); W.ticks.push(() => { m.material.opacity = .1 + Math.sin(G.t * .7 + i) * .04; }); }
  const wb = new Build(); puffCloud(wb, 0, 0, 0, 1.4, '#ffffff', '#f4f8ff'); const wgeo = wb.geo();
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(wgeo, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: .55, fog: false })); m.userData.p = [(-28 + (i * 9) % 56), 4 + (i % 5) * 2.4, -8 - (i * 7) % 52, .7 + (i % 4) * .25, i]; g.add(m); W.wisps.push(m); }

  g.visible = false;
}

function bouncePad(p) {
  const P = G.P; if (!G.inClouds || G.lock || P.car) return;
  const dest = ISLES[p.to], a = P.pos.clone(), y1 = skyH(dest.x, dest.z), top = Math.max(a.y, y1) + 7.5;
  G.lock = true; G.ui.refresh(); G.sfx('boing'); G.inClouds.spark = 1.2; G.inClouds.hop = 1;
  G.puff(a.x, a.y + .2, a.z, [0xffffff, 0xffe27a, 0xff8fc0, 0x7ff5ff], 18, { s: 3.4, up: 5 });
  P.yaw = Math.atan2(dest.x - (a.x - SX), dest.z - a.z); G.mode = 'cut'; G.camMode = 'follow';
  G.tween(1.55, k => {
    P.pos.set(lerp(a.x, SX + dest.x, k), lerp(a.y, y1, k) + Math.sin(k * Math.PI) * (top - Math.max(a.y, y1)), lerp(a.z, dest.z, k));
    const w = P.who; w.pose = 'air'; w.g.position.copy(P.pos); w.g.rotation.y = P.yaw; G.animPerson(w, G.dt); P.blob.visible = false;
    if (Math.random() < .55) G.puff(P.pos.x, P.pos.y + .2, P.pos.z, [0xffffff, 0xffe27a, 0x7ff5ff], 2, { s: 1.5, up: 1, l: .45 });
  }, k => k).then(() => { G.mode = 'play'; G.lock = false; G.inClouds && (G.inClouds.hop = 0); P.vy = 0; P.ground = true; P.pos.y = skyH(dest.x, dest.z); G.sfx('land'); G.puff(P.pos.x, P.pos.y, P.pos.z, 0xffffff, 12); G.ui.refresh(); });
}

function ringSkyChime(i, o) {
  const C = skySave(); G.audioOn();
  tone(CHIME_F[i], .85, 'sine', 0, .12); tone(CHIME_F[i] * 2, .5, 'triangle', .03, .04); hiss(.25, .03, 2200, .06);
  G.tween(.5, k => o.rotation.z = Math.sin(k * Math.PI * 5) * .28 * (1 - k));
  G.puff(SX + CHIMES[i].x, skyH(CHIMES[i].x, CHIMES[i].z) + 1.8, CHIMES[i].z, [0xffffff, 0xffe27a, 0x7ff5ff], 10, { s: 2.2 });
  if (!C.chimes.includes(i)) C.chimes.push(i);
  const next = SONG[C.seq.length];
  if (i === next) { C.seq.push(i); G.ui.toast(C.seq.length < SONG.length ? `The chime sings! ${C.seq.length} of ${SONG.length}` : 'The sky song is complete!'); }
  else { C.seq = i === SONG[0] ? [0] : []; G.ui.toast(C.seq.length ? 'Start from the first chime. This one is next!' : 'Try the song from the first chime!'); }
  if (C.seq.length === SONG.length && !C.secret) {
    C.secret = 1; G.sfx('win'); G.confetti(G.P.pos.x, G.P.pos.y + 1.6, G.P.pos.z, 36);
    G.say('Blip', 'The chimes opened a secret sky chest on the far cloud!', { quick: true, face: 'wow' });
  }
  G.persist(); G.setGoal();
}

function openSkyChest(def, lid) {
  const C = skySave(); if (C.chests.includes(def.i)) { G.sfx('soft'); G.ui.toast('This chest is already open.'); return; }
  if (def.secret && !C.secret) return;
  C.chests.push(def.i); G.sfx('door'); G.tween(.75, k => lid.rotation.x = -1.6 * k, easeOutBack);
  const y = skyH(def.x, def.z) + 1;
  for (let i = 0; i < 5; i++) G.later(.25 + i * .12, () => { G.puff(SX + def.x, y, def.z, [0xffd23f, 0xfff0a8, 0xff8fc0], 12, { s: 3, up: 5, g: 3, l: 1.3 }); G.sfx('note', 3 + i); });
  G.later(1.05, () => { G.addBucks(def.bucks); G.sfx('win'); G.ui.toast(`${def.name}! ${def.bucks} Yo Bucks`); if (skyFinds() === SKYN) allSkyFound(); G.persist(); G.setGoal(); G.ui.refresh(); });
}

function collectSky() {
  const C = skySave(), W = G.cloudW, p = G.P.pos, lx = p.x - SX;
  const grab = (list, key, label, cols) => {
    for (const s of list) if (s.o.visible && Math.hypot(s.x - lx, s.z - p.z) < 1.6 && Math.abs(s.y - p.y - .7) < 2.4) {
      s.o.visible = false; C[key].push(s.i); G.sfx('spark'); G.puff(SX + s.x, s.y, s.z, cols, 14, { s: 2.8 });
      const n = skyFinds(); G.ui.toast(`${label} Sky finds: ${n} of ${SKYN}`); if (n === SKYN) allSkyFound(); G.persist(); G.setGoal();
    }
  };
  grab(W.stars, 'stars', 'A star!', [0xfff1a8, 0xffffff, 0xffe27a]);
  grab(W.suns, 'suns', 'A sunbeam!', [0xffd23f, 0xffffff, 0xfff6c8]);
}
function allSkyFound() { G.sfx('win'); G.confetti(G.P.pos.x, G.P.pos.y + 1.6, G.P.pos.z, 40); G.addBucks(25); G.say('Blip', 'You found every Cloud Kingdom treasure! Here are 25 more Yo Bucks.', { quick: true, face: 'joy' }); }

G.cloudGoal = () => {
  const n = skyFinds(); G.goal = null;
  G.ui.goal(n >= SKYN ? 'You found every sky treasure!' : `Sky finds: ${n} of ${SKYN}`, '☁️', 'Explore the Cloud Kingdom. Bounce on cloud trampolines, ring the chimes, and open sky chests.');
};
G.cloudThings = () => G.cloudW ? G.cloudW.things : [];

G.camClouds = (want, look) => {
  const fl = skyH(want.x - SX, want.z);
  if (fl > -20 && want.y < fl + .55) want.y = fl + .55;
  if (want.y < look.y - 1) want.y = look.y - 1;
};

function rescueSky(dt) {
  const P = G.P, p = P.pos, lx = p.x - SX, fl = skyH(lx, p.z);
  if (G.inClouds.rescue) {
    const s = G.inClouds.rescue, k = 1 - Math.exp(-3.2 * dt);
    p.x = lerp(p.x, SX + s.x, k); p.z = lerp(p.z, s.z, k); p.y = lerp(p.y, s.y + .05, k);
    P.vy = 0; P.ground = Math.hypot(p.x - SX - s.x, p.z - s.z) < .35 && Math.abs(p.y - s.y) < .2;
    if (P.ground) { G.inClouds.rescue = null; G.sfx('land'); G.puff(p.x, p.y + .1, p.z, 0xffffff, 12); G.ui.toast('The clouds caught you!', 2); }
    return;
  }
  if (fl > -20 && p.y > fl - 1.4) { G.inClouds.safe = { x: lx, z: p.z, y: fl }; return; }
  if (p.y < (G.inClouds.safe?.y ?? 0) - 2.4 || fl < -20 && p.y < -3) {
    const s = isleAt(lx, p.z); G.inClouds.rescue = { x: s.x, z: s.z, y: skyH(s.x, s.z) };
    G.sfx('glide'); G.puff(p.x, p.y + .4, p.z, [0xffffff, 0xd8f0ff], 16, { s: 2.4, up: 2 });
  }
}

G.enterClouds = async () => {
  if (G.lock || G.inClouds) return; const P = G.P, C = skySave(); G.dropCarry?.(); if (P.car) G.exitCar(); G.walkTo = null;
  G.lock = true; G.ui.refresh(); G.hush(); G.audioOn(); G.sfx('glide');
  const B = G.balloon, y0 = B.position.y, wp = B.getWorldPosition(new THREE.Vector3());
  P.sitting = { x: wp.x, y: wp.y + 1.15, z: wp.z, back: P.pos.clone() }; P.pos.set(wp.x, wp.y + 1.15, wp.z); P.yaw = B.rotation.y; P.sp = 0;
  G.mode = 'cut'; G.camMode = 'follow';
  await G.tween(2.2, k => { B.position.y = y0 + k * 16; P.pos.set(wp.x, wp.y + 1.15 + k * 16, wp.z); P.who.pose = 'sit'; P.who.g.position.copy(P.pos); P.who.g.position.y -= .28; G.animPerson(P.who, G.dt); P.blob.visible = false; G.camPitch = .18; }, k => k);
  await G.ui.fade(true); await new Promise(r => setTimeout(r, 30)); if (!G.cloudW) buildSkyWorld();
  B.position.y = y0; P.sitting = null; const W = G.cloudW;
  G.ui.hush?.(); G.mode = 'play'; G.inClouds = { t: 0, rescue: null, spark: 0, chimeT: 1.2 }; G.inZone = true;
  G.island.visible = false; G.zoneHub.visible = false; W.g.visible = true; document.body.classList.add('clouds');
  W.zb = G.zoneBounds; W.zf = G.zoneFloor;
  G.zoneBounds = p => { const x = p.x - SX, z = p.z; if (onSky(x, z) || G.inClouds?.rescue) return; const s = isleAt(x, z), dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz) || 1; if (d > s.r + 10) { p.x = SX + s.x + dx / d * (s.r + 10); p.z = s.z + dz / d * (s.r + 10); } };
  G.zoneFloor = (x, z) => skyH(x - SX, z);
  G.zoneLook = W.look = { stars: 0, fog: [48, 210], top: '#4eb6ff', hor: '#d7f3ff', sun: '#fff4c8', power: 2.9, amb: 2.35 };
  P.pos.set(SX, skyH(0, 2.4), 2.4); P.vy = 0; P.sp = 0; P.yaw = Math.PI; G.camYaw = 0; G.camPitch = .32; G.snapCam = true; P.blob.visible = true; P.ground = true;
  G.lock = false; G.setGoal(); G.ui.refresh(); G.persist(); await G.ui.fade(false);
  G.puff(P.pos.x, P.pos.y + .4, P.pos.z, [0xffffff, 0xffe27a], 18);
  if (!C.seen) { C.seen = 1; G.persist(); G.lock = true; G.ui.refresh(); await G.say('Blip', 'WOW! The Cloud Kingdom! Look at the rainbow bridges!', { face: 'wow' }); await G.say('Blip', 'Bounce on the puffy trampolines, ring the wind chimes, and find the sky chests!', { face: 'joy', btn: 'Let us go' }); G.lock = false; G.ui.refresh(); }
};

G.leaveClouds = async quick => {
  const W = G.cloudW, P = G.P, B = G.balloon; if (!G.inClouds) return;
  if (!quick) { G.lock = true; G.ui.refresh(); G.sfx('glide'); await G.ui.fade(true); }
  G.ui.bubble(null); G.inClouds = null; G.inZone = false;
  if (W) { G.zoneBounds = W.zb; G.zoneFloor = W.zf; W.g.visible = false; }
  G.island.visible = true; document.body.classList.remove('clouds');
  const a = G.cloudAt; G.teleport(a.x + 1.6, a.z + 3.4, Math.PI); G.persist(); G.setGoal();
  if (quick) return; G.lock = false; G.ui.refresh(); await G.ui.fade(false); G.puff(P.pos.x, P.pos.y + .4, P.pos.z, 0xffffff, 14);
};

G.updateClouds = dt => {
  const W = G.cloudW, C = skySave(), P = G.P, p = P.pos; if (!W || !G.inClouds) return; G.inClouds.t += dt;
  if (!G.inClouds.hop) rescueSky(dt);
  if (W.dock) { W.dock.position.y = Math.sin(G.t * 1.15) * .12; W.dock.rotation.z = Math.sin(G.t * .8) * .03; }
  for (const s of W.stars) { s.o.visible = !C.stars.includes(s.i); if (s.o.visible) { s.o.rotation.y = G.t * 1.5 + s.i; s.o.position.y = s.y + Math.sin(G.t * 2 + s.i) * .16; } }
  for (const s of W.suns) { s.o.visible = !C.suns.includes(s.i); if (s.o.visible) { s.o.rotation.y = G.t * 1.2 + s.i; s.o.position.y = s.y + Math.sin(G.t * 2.2 + s.i) * .14; } }
  collectSky();
  for (const pad of W.pads) {
    pad.cool = Math.max(0, pad.cool - dt);
    if (!pad.cool && P.ground && !G.lock && Math.hypot(p.x - SX - pad.x, p.z - pad.z) < 1.45 && Math.abs(p.y - skyH(pad.x, pad.z)) < .35) { pad.cool = .8; bouncePad(pad); }
  }
  W.wisps.forEach(m => { const q = m.userData.p; m.position.set(q[0] + Math.sin(G.t * .18 + q[4]) * 6, q[1] + Math.sin(G.t * .4 + q[4]) * .5, q[2] + Math.cos(G.t * .15 + q[4]) * 4); m.scale.setScalar(q[3]); m.rotation.y = G.t * .08 + q[4]; });
  W.ticks.forEach(f => f(dt));
  if (G.inClouds.spark > 0) { G.inClouds.spark -= dt; if (Math.random() < .7) G.puff(p.x, p.y + .3, p.z, [0xffffff, 0xffe27a, 0xff8fc0], 2, { s: 1.6, up: 1.2, l: .5 }); }
  G.inClouds.chimeT -= dt; if (G.inClouds.chimeT < 0 && G.save.set.sound) { G.inClouds.chimeT = 2.4 + Math.random() * 2.2; const f = CHIME_F[Math.floor(Math.random() * 5)]; tone(f, 1.1, 'sine', 0, .035); tone(f * 1.5, .7, 'triangle', .08, .015); hiss(.8, .018, 1400, 0, 'bandpass', .5); }
};

G.initClouds = () => {
  const a = G.cloudAt = { x: -28, z: 18, y: heightAt(-28, 18) }, I = G.island, y = a.y;
  const plat = new THREE.Group(); plat.position.set(a.x, y, a.z); I.add(plat);
  const b = new Build();
  b.rbox(5.2, .28, 4.4, .08, '#d9b98a', 0, .16, 0).rbox(4.8, .1, 4, .04, '#c9a36a', 0, .34, 0);
  for (const x of [-2.2, 2.2]) for (const z of [-1.8, 1.8]) b.cyl(.12, .14, .7, 6, '#8a5a3a', x, -.1, z);
  plat.add(b.mesh());
  const balloon = G.balloon = makeBalloon(['#ff5a6a', '#ffc21f', '#2f6bff', '#7dffb0', '#ff8fc0'], .68); balloon.position.set(0, .34, -.35); plat.add(balloon);
  const sign = signMesh('CLOUD KINGDOM', 3.1, .72); sign.position.set(2.85, 1.85, 1.55); plat.add(sign);
  const post = new Build(); post.cyl(.08, .1, 1.7, 6, '#8a5a3a', 2.6, .85, 1.5); plat.add(post.mesh());
  G.addCol({ x: a.x, z: a.z, hx: 2.5, hz: 2.1, y0: y - 1, y1: y + .36 });
  G.addCol({ x: a.x, z: a.z - .2, r: .9, y0: y, y1: y + 1.3, nostand: true });
  G.things.push({ x: a.x, z: a.z + .6, y: y + .3, r: 3.8, label: 'Fly up!', icon: 'up', act: () => G.enterClouds() });
  G.ticks.push(() => { if (G.inClouds) return; balloon.position.y = .34 + Math.sin(G.t * 1.2) * .1; balloon.rotation.z = Math.sin(G.t * .7) * .03; balloon.rotation.y = Math.sin(G.t * .25) * .08; });

  const live = G.liveThings; G.liveThings = () => G.inClouds ? G.cloudThings() : live();
  const leave = G.leaveZone; G.leaveZone = async quick => { if (G.inClouds) { await G.leaveClouds(quick); return; } return leave(quick); };
  const goal = G.setGoal; G.setGoal = () => { if (G.inClouds) { G.cloudGoal(); return; } goal(); };
};
})();
