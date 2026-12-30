// Treetop Village: a giant forest tree, rope ladder, canopy treehouses, bridges, zip lines and hidden stashes.
'use strict';
const TREEN = 12; // 3 chests, 6 golden acorns, 3 cozy nooks
const TREE_AT = { x: -86, z: -42 };
const CANOPY = 13.6; // meters above the forest floor

const treeSave = () => {
  const S = G.save; if (!S.treetop) S.treetop = { chests: [], acorns: [], nooks: [], scopes: [], zips: 0, seen: 0 };
  const T = S.treetop; for (const k of ['chests', 'acorns', 'nooks', 'scopes']) if (!Array.isArray(T[k])) T[k] = [];
  return T;
};
const treeFinds = () => { const T = treeSave(); return T.chests.length + T.acorns.length + T.nooks.length; };

const CHESTS = [
  { i: 0, x: -93.6, z: -39.2, bucks: 18, name: 'West treehouse chest' },
  { i: 1, x: -75.2, z: -37.4, bucks: 16, name: 'Lookout chest' },
  { i: 2, x: -83.8, z: -51.6, bucks: 24, name: 'Hidden nook chest' },
];
const ACORNS = [[-90.2, -39.4], [-81.4, -44.6], [-93.2, -42.2], [-76.6, -41.2], [-85.6, -50.4], [-90.4, -33.2]];
const NOOKS = [
  { i: 0, x: -94.6, z: -42.2, say: 'A cozy reading nook, with a blanket and a little lamp.' },
  { i: 1, x: -74.2, z: -40.6, say: 'This balcony nook looks out over the whole woods!' },
  { i: 2, x: -88.6, z: -32.2, say: 'A quiet hideaway under the leaves. Perfect for a rest.' },
];

function signMesh(text, w, h) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c = cv.getContext('2d');
  c.fillStyle = '#6a4328'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#ffe9b0'; c.font = FONT(text.length > 10 ? 28 : 40, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 52);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

G.initTreetop = () => {
  const S = treeSave(), I = G.island, TX = TREE_AT.x, TZ = TREE_AT.z, HY = heightAt(TX, TZ), CY = HY + CANOPY;
  G.treeAt = { x: TX, z: TZ, y: HY, cy: CY, lx: TX + 2.85, lz: TZ + .15 };
  const W = G.treeW = { g: new THREE.Group(), ticks: [], lanterns: [], birds: [], owls: [], sq: [], chests: [], acorns: [], nooks: [], zips: [], nets: [] };
  I.add(W.g);

  const mesh = (fn, x = 0, y = 0, z = 0, ry = 0, mat) => { const b = new Build(); fn(b); const m = b.mesh(mat || G.mats.solid); m.position.set(x, y, z); m.rotation.y = ry; W.g.add(m); return m; };
  const plat = (x, z, hx, hz, y, a = 0) => G.addCol({ x, z, hx, hz, a, y0: y - .28, y1: y });
  const rail = (x, z, hx, hz, y, a = 0) => G.addCol({ x, z, hx, hz, a, y0: y, y1: y + 1.35, nostand: true });
  const glow = G.mats.glow;

  // Giant old tree: thick trunk, roots, huge leafy crown, rope ladder, lanterns, sign.
  mesh(b => {
    b.cyl(1.85, 2.55, 21.5, 10, '#7a4e32', 0, 10.75, 0).cyl(1.55, 1.85, 2.6, 10, '#6a422c', 0, 22.4, 0);
    for (let i = 0; i < 8; i++) { const a = i * .78; b.cyl(.32, .62, 2.8, 6, '#6e4630', Math.cos(a) * 2.05, .8, Math.sin(a) * 2.05, { rz: Math.cos(a) * .75, rx: Math.sin(a) * .75 }); }
    b.cyl(.28, .36, 4.2, 6, '#6a422c', 3.1, 16.6, .5, { rz: -.85 }).cyl(.24, .3, 3.6, 6, '#6a422c', -2.8, 17.4, -1.2, { rz: .8 });
  }, TX, HY, TZ, 0, G.mats.see);
  mesh(b => {
    b.ball(5.2, 1, '#3f9a45', 0, 27.4, 0, { jitter: .12, sy: .7 }).ball(3.6, 1, '#4fb34c', 3.0, 26.2, 1.0, { jitter: .12 }).ball(3.5, 1, '#379445', -2.9, 26.4, -.8, { jitter: .12 });
    b.ball(3.0, 1, '#63c454', .5, 29.4, .3, { jitter: .1 }).ball(2.5, 1, '#2f8a42', -1.4, 25.6, 2.5, { jitter: .12 }).ball(2.4, 1, '#57b84e', 1.8, 25.8, -2.3, { jitter: .12 });
  }, TX, HY, TZ, 0, G.mats.leaf);
  G.addCol({ x: TX, z: TZ, r: 2.15, y0: HY - 1, y1: HY + 22.5, nostand: true, tree: 'giant' });

  // Rope ladder up the east face.
  mesh(b => {
    for (const s of [-.28, .28]) b.cyl(.035, .035, CANOPY + .4, 5, '#c9a36a', 1.72, (CANOPY + .4) / 2, s);
    for (let i = 0; i < 16; i++) b.box(.7, .08, .14, i % 2 ? '#d8b57a' : '#c49a62', 2.05, .55 + i * .82, 0);
  }, TX, HY, TZ);

  const sign = signMesh('TREETOP', 2.3, .86); sign.position.set(TX + 3.3, HY + 2.35, TZ + 1.55); sign.rotation.y = .55; W.g.add(sign);
  mesh(b => b.box(2.5, 1.02, .1, '#5a3a24', 0, 0, -.06).cyl(.08, .1, 2.3, 6, '#6a4328', -1.05, -1.15, 0).cyl(.08, .1, 2.3, 6, '#6a4328', 1.05, -1.15, 0), TX + 3.3, HY + 2.35, TZ + 1.55, .55);

  // String lanterns around the trunk and canopy.
  const lampN = G.lowGfx ? 10 : 18;
  for (let i = 0; i < lampN; i++) {
    const a = i / lampN * 6.283, r = 3.4 + (i % 3) * .4, y = HY + 3.4 + (i % 6) * 1.85;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd27a : 0xfff1b0 }));
    bulb.position.set(TX + Math.cos(a) * r, y, TZ + Math.sin(a) * r); W.g.add(bulb); W.lanterns.push(bulb);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc56a, transparent: true, opacity: .22, depthWrite: false }));
    halo.position.copy(bulb.position); W.g.add(halo); W.lanterns.push(halo);
  }
  W.lamp = new THREE.PointLight(0xffd9a0, 0, 22, 1.4); W.lamp.position.set(TX, CY + 1.4, TZ); G.scene.add(W.lamp);

  // Canopy decks, rails, nets, treehouses.
  const decks = [
    { x: TX, z: TZ, hx: 4.3, hz: 4.3, y: CY },
    { x: -93.6, z: -40.6, hx: 3.2, hz: 3.0, y: CY + .15 },
    { x: -75.4, z: -38.8, hx: 3.1, hz: 2.8, y: CY + .35 },
    { x: -84.6, z: -51.4, hx: 2.8, hz: 2.6, y: CY + .55 },
    { x: -89.2, z: -32.2, hx: 2.8, hz: 2.5, y: CY + .05 },
  ];
  const plank = (x, z, hx, hz, y, col) => { mesh(b => { b.rbox(hx * 2, .18, hz * 2, .04, col || '#c49258', 0, -.09, 0); for (let i = -hx + .35; i < hx; i += .55) b.box(.08, .04, hz * 1.9, '#a87440', i, .02, 0); }, x, y, z); plat(x, z, hx, hz, y); };
  decks.forEach((d, i) => {
    plank(d.x, d.z, d.hx, d.hz, d.y, i ? '#c9965c' : '#d0a066');
    // Guardrails. The hub stays open toward the four bridges; outer decks stay open toward the hub.
    if (i) {
      const ox = Math.sign(TX - d.x) || 0, oz = Math.sign(TZ - d.z) || 0;
      if (oz >= 0) rail(d.x, d.z - d.hz, d.hx, .08, d.y); if (oz <= 0) rail(d.x, d.z + d.hz, d.hx, .08, d.y);
      if (ox >= 0) rail(d.x - d.hx, d.z, .08, d.hz, d.y); if (ox <= 0) rail(d.x + d.hx, d.z, .08, d.hz, d.y);
    }
    // Catch nets just below each deck.
    const ny = d.y - 3.3; mesh(b => { b.rbox(d.hx * 2.3, .08, d.hz * 2.3, .04, '#d8c48a', 0, 0, 0); for (let k = -2; k <= 2; k++) { b.box(d.hx * 2.2, .03, .05, '#efe2b0', 0, .05, k * d.hz * .4); b.box(.05, .03, d.hz * 2.2, '#efe2b0', k * d.hx * .4, .05, 0); } }, d.x, ny, d.z);
    plat(d.x, d.z, d.hx * 1.12, d.hz * 1.12, ny + .06); W.nets.push({ x: d.x, z: d.z, y: ny + .06, hx: d.hx * 1.12, hz: d.hz * 1.12 });
  });

  const house = (x, z, y, ry, wall, roof) => {
    mesh(b => {
      b.rbox(3.3, 2.15, 2.7, .08, wall, 0, 1.15, 0).rbox(3.6, .18, 3, .05, '#8a5a3a', 0, 2.28, 0);
      b.cone(2.35, 1.35, 4, roof, 0, 3.05, 0, { ry: Math.PI / 4 });
      b.rbox(.7, 1.15, .08, .04, '#5a3a24', 0, .7, 1.36).rbox(.55, .5, .06, .03, '#9fe8ff', -.9, 1.35, 1.36).rbox(.55, .5, .06, .03, '#9fe8ff', .9, 1.35, 1.36);
      b.box(.18, .18, .18, '#ffd27a', 1.35, 2.05, 1.2);
    }, x, y, z, ry);
    G.addCol({ x, z, hx: 1.7, hz: 1.4, a: ry, y0: y, y1: y + 2.3, nostand: true });
  };
  house(-94.8, -40.2, CY + .15, .4, '#e8c48a', '#c45a3a');
  house(-84.2, -52.4, CY + .55, -.3, '#d7b07a', '#3f7a48');
  house(-89.8, -31.4, CY + .05, 2.6, '#efd2a0', '#3f6bb5');

  // Extra leafy canopy around the village so it feels nestled in the trees.
  const leafN = G.lowGfx ? 8 : 12;
  for (let i = 0; i < leafN; i++) {
    const a = i / leafN * 6.283 + .3, r = 16.5 + (i % 3) * 1.4, x = TX + Math.cos(a) * r, z = TZ + Math.sin(a) * r;
    mesh(b => b.ball(1.55 + (i % 3) * .2, 1, i % 2 ? '#3f9a45' : '#4fb34c', 0, 0, 0, { jitter: .14, sy: .62 }), x, CY + 5.4 + (i % 3) * .3, z, 0, G.mats.leaf);
  }

  // Rope bridges between the hub and each outer deck.
  const bridges = [
    [TX - 3.6, TZ + .2, -90.5, -40.6],
    [TX + 3.6, TZ + .3, -78.4, -38.9],
    [TX + .2, TZ - 3.6, -84.6, -48.9],
    [TX - 1.1, TZ + 3.6, -88.8, -34.6],
  ];
  const bridge = (ax, az, bx, bz) => {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), n = Math.max(7, Math.round(len / .55));
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = lerp(ax, bx, t), z = lerp(az, bz, t), sag = Math.sin(t * Math.PI) * .22, y = CY - sag;
      mesh(b => b.box(1.55, .12, .7, i % 2 ? '#c49258' : '#b7834c', 0, 0, 0), x, y, z, yaw);
      plat(x, z, .82, .42, y + .06, yaw);
      if (i && i < n) { rail(x + Math.cos(yaw) * .82, z - Math.sin(yaw) * .82, .08, .36, y, yaw); rail(x - Math.cos(yaw) * .82, z + Math.sin(yaw) * .82, .08, .36, y, yaw); }
    }
    mesh(b => { for (const s of [-.78, .78]) b.cyl(.03, .03, len, 5, '#c9a36a', s, .55, 0, { rx: Math.PI / 2 }); }, (ax + bx) / 2, CY + .15, (az + bz) / 2, yaw);
    const ny = CY - 3.15; plat((ax + bx) / 2, (az + bz) / 2, 1.05, len / 2 + .3, ny, yaw); W.nets.push({ x: (ax + bx) / 2, z: (az + bz) / 2, y: ny, hx: 1.3, hz: len / 2 + .3, a: yaw });
  };
  bridges.forEach(b => bridge(...b));

  // Zip lines: hub <-> east lookout, west house <-> north nook.
  const zipLine = (ax, ay, az, bx, by, bz, name) => {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
    mesh(b => b.cyl(.035, .035, len, 6, '#d8dde8', 0, 0, 0, { rx: Math.PI / 2 }), (ax + bx) / 2, (ay + by) / 2 + 1.55, (az + bz) / 2, yaw, G.mats.metal);
    mesh(b => b.cyl(.08, .1, 2.1, 6, '#6a4328', 0, 1.05, 0).box(.5, .12, .12, '#ffd23f', 0, 2.05, 0), ax, ay, az);
    mesh(b => b.cyl(.08, .1, 2.1, 6, '#6a4328', 0, 1.05, 0).box(.5, .12, .12, '#ffd23f', 0, 2.05, 0), bx, by, bz);
    const ride = (fromA) => G.rideZip(fromA ? [ax, ay, az] : [bx, by, bz], fromA ? [bx, by, bz] : [ax, ay, az], name);
    W.zips.push({ ax, az, ay, bx, bz, by, name });
    G.things.push({ x: ax, z: az, y: ay, r: 2.5, label: 'Zip!', icon: 'star', act: () => ride(true) });
    G.things.push({ x: bx, z: bz, y: by, r: 2.5, label: 'Zip!', icon: 'star', act: () => ride(false) });
  };
  zipLine(TX + 2.6, CY, TZ - 1.6, -76.2, CY + .35, -39.8, 'Lookout zip');
  zipLine(-92.2, CY + .15, -42.2, -85.4, CY + .55, -50.2, 'Nook zip');

  // Lookout telescopes.
  const scope = (x, z, y, views) => {
    mesh(b => { for (let i = 0; i < 3; i++) b.cyl(.04, .05, 1.35, 6, '#8a5a3a', Math.sin(i * 2.094) * .32, .62, Math.cos(i * 2.094) * .32, { rx: Math.cos(i * 2.094) * -.26, rz: Math.sin(i * 2.094) * .26 }); b.cyl(.16, .12, 1.15, 12, '#2f6bff', 0, 1.42, .08, { rx: 1.28 }).cyl(.19, .19, .12, 12, '#ffc21f', 0, 1.55, .62, { rx: 1.28 }); }, x, y, z);
    G.addCol({ x, z, r: .45, y0: y - .2, y1: y + 1.5, nostand: true });
    G.things.push({ x, z, y, r: 2.5, label: 'Look', icon: 'camera', act: () => G.treeLook(x, y, z, views) });
  };
  scope(-74.4, -37.6, CY + .35, [['Home Meadow', 2, 8, 30, 16], ['The Big Screen', 0, 16, -16, 14], ['Signal Peak', 12, 42, -96, 13], ['A hidden acorn', -85.6, CY + 1.2, -50.4, 18]]);
  scope(-93.8, -38.8, CY + .15, [['Camp fire', -88, 7, -22, 16], ['The pond', 30, 3, 40, 15], ['A cozy nook', -94.6, CY + 1.4, -42.2, 18]]);

  // Chests, golden acorns, cozy nooks.
  W.chests = CHESTS.map(def => {
    const y = def.i === 2 ? CY + .55 : def.i ? CY + .35 : CY + .15, c = new THREE.Group(); c.position.set(def.x, y, def.z); c.rotation.y = def.i * .8; W.g.add(c);
    const body = new Build(); body.rbox(1.25, .58, .82, .05, '#6a4a32', 0, .29, 0).box(1.3, .08, .86, '#c9a24a', 0, .16, 0).box(.2, .22, .08, '#e0c060', 0, .4, .42); c.add(body.mesh());
    const lid = new THREE.Group(); lid.position.set(0, .58, -.4); c.add(lid);
    const lb = new Build(); lb.cyl(.4, .4, 1.25, 10, '#7a5638', 0, 0, .4, { rz: Math.PI / 2, sx: .7 }); lid.add(lb.mesh());
    if (S.chests.includes(def.i)) lid.rotation.x = -1.5;
    G.things.push({ x: def.x, z: def.z, y, r: 2.6, get label() { return treeSave().chests.includes(def.i) ? 'Open chest' : 'Open'; }, icon: 'gift', act: () => openTreeChest(def, lid, y) });
    return { ...def, lid, y };
  });
  W.acorns = ACORNS.map(([x, z], i) => {
    const o = new THREE.Group(), b = new Build(); b.ball(.16, 1, '#e0b040', 0, .16, 0, { sy: 1.15 }).cyl(.1, .13, .1, 8, '#8a5a32', 0, .32, 0).cyl(.03, .03, .12, 5, '#6a4328', 0, .42, 0);
    o.add(b.mesh(glow, false)); o.position.set(x, CY + .55 + (i % 3) * .12, z); W.g.add(o);
    return { i, x, z, o, y: o.position.y };
  });
  W.nooks = NOOKS.map(n => {
    mesh(b => b.rbox(1.3, .18, .7, .05, '#c45a6a', 0, .2, 0).rbox(1.15, .12, .55, .04, '#ffe9b0', 0, .32, 0).cyl(.08, .08, .7, 6, '#8a5a3a', .5, .5, -.1).ball(.12, 1, '#ffd27a', .5, .9, -.1), n.x, n.i === 2 ? CY + .05 : n.i ? CY + .35 : CY + .15, n.z);
    G.things.push({ x: n.x, z: n.z, y: CY, r: 2.3, get label() { return treeSave().nooks.includes(n.i) ? 'Nook' : 'Look'; }, icon: 'sit', act: () => findNook(n) });
    return n;
  });

  // Friendly woodland critters.
  const owl = (x, y, z) => { const g = new THREE.Group(), b = new Build(); b.ball(.22, 1, '#8a6238', 0, .28, 0, { sy: 1.15 }).ball(.18, 1, '#c4a06a', 0, .3, .08).ball(.07, 1, '#fff6d8', -.08, .4, .14).ball(.07, 1, '#fff6d8', .08, .4, .14).ball(.03, 0, '#1a1626', -.08, .4, .18).ball(.03, 0, '#1a1626', .08, .4, .18).cone(.04, .1, 5, '#e0a040', 0, .34, .2, { rx: Math.PI / 2 }); g.add(b.mesh(G.mats.solid, false)); g.position.set(x, y, z); W.g.add(g); W.owls.push(g); };
  owl(TX - 2.4, CY + 2.3, TZ + 1.6); owl(-74.8, CY + 2.5, -40.4);
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(), b = new Build(); b.ball(.14, 1, '#c4783a', 0, .16, 0, { sz: 1.3 }).ball(.1, 1, '#d4894a', 0, .28, .12).ball(.08, 1, '#c4783a', 0, .18, -.2, { sy: 1.4 }).ball(.02, 0, '#1a1626', -.05, .3, .18).ball(.02, 0, '#1a1626', .05, .3, .18); g.add(b.mesh(G.mats.solid, false)); g.ph = i * 2; W.g.add(g); W.sq.push(g); }
  for (let i = 0; i < (G.lowGfx ? 3 : 5); i++) { const g = new THREE.Group(), b = new Build(); b.ball(.12, 1, i % 2 ? '#3f8bff' : '#e85a4a', 0, 0, 0, { sz: 1.3 }).cone(.03, .1, 5, '#ff9f2a', 0, 0, .14, { rx: Math.PI / 2 }); g.add(b.mesh(G.mats.solid, false)); g.w = [-1, 1].map(s => { const w = new THREE.Mesh(new THREE.PlaneGeometry(.28, .14).translate(s * .14, 0, 0), new THREE.MeshLambertMaterial({ color: 0x2f6bd8, side: THREE.DoubleSide })); g.add(w); return w; }); g.ph = i * 1.3; W.g.add(g); W.birds.push(g); }

  G.things.push({ x: G.treeAt.lx, z: G.treeAt.lz, y: HY, r: 3.4, label: 'Climb!', icon: 'up', act: () => G.climbTree(true) });
  G.things.push({ x: TX + 2.85, z: TZ + .2, y: CY, r: 2.8, label: 'Climb down', icon: 'down', act: () => G.climbTree(false) });
  G.things.push({ get x() { return G.inCanopy ? G.P.pos.x : 1e6; }, get z() { return G.P.pos.z; }, get y() { return G.P.pos.y; }, r: 1.6, noTap: true, get label() { return G.P.pos.y < CY - 1.6 ? 'Climb up' : 'Climb down'; }, icon: 'up', act: () => G.climbTree(G.P.pos.y < CY - 1.6) });

  // Keep reloads from dropping Yo onto a high deck: default teleports land on the forest floor.
  const tel = G.teleport; G.teleport = (x, z, yaw, y) => { tel(x, z, yaw, y); if (y == null && G.P.pos.y > heightAt(x, z) + 3.5) { G.P.pos.y = G.floorAt(x, z, heightAt(x, z) + 1.2); G.inCanopy = false; } };
  const persist = G.persist; G.persist = () => { persist(); if (G.inCanopy && G.save.met) { G.save.at = [+G.treeAt.lx.toFixed(1), +G.treeAt.lz.toFixed(1)]; G.writeSave(G.save); } };
  const setGoal = G.setGoal; G.setGoal = () => { setGoal(); if (G.inCanopy && G.save.met) { const n = treeFinds(); G.ui.goal(n >= TREEN ? 'You found every treetop treasure!' : `Canopy finds: ${n} of ${TREEN}`, '🌳', 'Explore the Treetop Village. Find chests, golden acorns and cozy nooks.'); } };

  G.ticks.push(G.updateTreetop);
};

G.climbTree = async up => {
  if (G.lock || G.P.car) return; const P = G.P, A = G.treeAt; G.dropCarry?.(); G.walkTo = null; G.lock = true; G.ui.refresh();
  const y0 = P.pos.y, y1 = up ? A.cy : A.y, x0 = P.pos.x, z0 = P.pos.z, x1 = up ? A.x + 2.85 : A.lx, z1 = up ? A.z + .2 : A.lz;
  P.yaw = Math.atan2(A.x - P.pos.x, A.z - P.pos.z); G.sfx(up ? 'jump' : 'glide'); G.mode = 'cut'; G.camMode = 'follow';
  await G.tween(up ? 2.1 : 1.7, k => { P.pos.set(lerp(x0, x1, k), lerp(y0, y1, k), lerp(z0, z1, k)); P.who.pose = 'run'; P.who.g.position.copy(P.pos); P.who.g.rotation.y = P.yaw; G.animPerson(P.who, G.dt); P.blob.visible = false; }, k => k);
  P.pos.set(x1, y1, z1); P.vy = 0; P.ground = true; G.mode = 'play'; G.lock = false; G.inCanopy = !!up; G.camPitch = up ? .48 : .28; G.camYaw = up ? .85 : G.camYaw; G.snapCam = true; G.sfx('land');
  const T = treeSave(); if (up && !T.seen) { T.seen = 1; G.persist(); G.say('Blip', 'The Treetop Village! Walk the rope bridges, ride a zip line, and look for hidden stashes.', { quick: true, face: 'wow' }); }
  G.persist(); G.setGoal(); G.ui.refresh(); if (up) G.ui.toast(`Canopy finds: ${treeFinds()} of ${TREEN}`, 2.6);
};

G.rideZip = async (from, to, name) => {
  if (G.lock) return; const P = G.P; G.lock = true; G.ui.refresh(); G.walkTo = null; G.sfx('zip'); G.mode = 'cut'; G.camMode = 'follow';
  const yaw = Math.atan2(to[0] - from[0], to[2] - from[2]); P.yaw = yaw;
  await G.tween(1.55, k => { const sag = Math.sin(k * Math.PI) * 1.15; P.pos.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k) + 1.15 - sag, lerp(from[2], to[2], k)); P.who.pose = 'glide'; P.who.g.position.copy(P.pos); P.who.g.rotation.y = yaw; G.animPerson(P.who, G.dt); P.blob.visible = false; if (Math.random() < .4) G.puff(P.pos.x, P.pos.y + .4, P.pos.z, [0xffffff, 0xffe9a0], 1, { s: 1.4 }); }, k => k);
  P.pos.set(to[0], to[1], to[2]); P.vy = 0; P.ground = true; G.mode = 'play'; G.lock = false; G.inCanopy = true; G.sfx('land'); treeSave().zips++; G.persist(); G.ui.toast(name + '! Whoosh!', 2); G.ui.refresh();
};

G.treeLook = async (x, y, z, views) => {
  if (G.lock) return; G.lock = true; G.ui.refresh(); await G.ui.fade(true); document.body.classList.add('scope');
  G.mode = 'cut'; G.camMode = 'cut'; const c = [x, y + 1.7, z]; G.cam.position.set(...c);
  for (let i = 0; i < views.length; i++) {
    const [n, vx, vy, vz, f] = views[i];
    if (!i) { G.camLook.set(vx, vy, vz); G.cam.fov = f; G.cam.updateProjectionMatrix(); await G.ui.fade(false); }
    else { const f0 = G.cam.fov; G.sfx('soft'); await Promise.all([G.cutTo(c, [vx, vy, vz], 1.15), G.tween(1.15, k => { G.cam.fov = lerp(f0, f, k) + Math.sin(k * Math.PI) * 10; G.cam.updateProjectionMatrix(); })]); }
    G.ui.toast(n, 1.8); G.speak(n); await wait(1.7);
  }
  const T = treeSave(); if (!T.scopes.includes(x | 0)) { T.scopes.push(x | 0); G.addBucks(4); G.ui.toast('Lookout clue! 4 Yo Bucks'); }
  await G.ui.fade(true); document.body.classList.remove('scope'); G.resize(); G.mode = 'play'; G.camFollow(true); G.lock = false; G.persist(); G.ui.refresh(); await G.ui.fade(false);
};

function openTreeChest(def, lid, y) {
  const T = treeSave(); if (T.chests.includes(def.i)) { G.sfx('soft'); G.ui.toast('This chest is already open.'); return; }
  T.chests.push(def.i); G.sfx('chest'); G.tween(.7, k => lid.rotation.x = -1.55 * k, easeOutBack);
  for (let i = 0; i < 5; i++) G.later(.25 + i * .12, () => { G.puff(def.x, y + 1, def.z, [0xffd23f, 0xfff0a8, 0xff8a2a], 12, { s: 3, up: 5, g: 3, l: 1.3 }); G.sfx('note', 3 + i); });
  G.later(1.05, () => { G.addBucks(def.bucks); G.sfx('win'); const n = treeFinds(); G.ui.toast(`${def.name}! ${def.bucks} Yo Bucks · ${n} of ${TREEN}`); if (n === TREEN) allTreeFound(); G.persist(); G.setGoal(); G.ui.refresh(); });
}
function findNook(n) {
  const T = treeSave(); G.sfx('soft');
  if (T.nooks.includes(n.i)) { G.ui.toast(n.say); return; }
  T.nooks.push(n.i); G.addBucks(8); G.puff(n.x, G.treeAt.cy + 1.2, n.z, [0xffe9a0, 0xffffff, 0xffb3d1], 14, { s: 2.4 });
  const c = treeFinds(); G.ui.toast(`${n.say} 8 Yo Bucks · ${c} of ${TREEN}`, 3.2); if (c === TREEN) allTreeFound(); G.persist(); G.setGoal();
}
function allTreeFound() { G.sfx('win'); G.confetti(G.P.pos.x, G.P.pos.y + 1.6, G.P.pos.z, 40); G.addBucks(30); G.say('Blip', 'You found every treetop treasure! Here are 30 more Yo Bucks.', { quick: true, face: 'joy' }); }

G.updateTreetop = dt => {
  const W = G.treeW, T = treeSave(), P = G.P, p = P.pos, A = G.treeAt; if (!W || !A) return;
  const near = Math.hypot(p.x - A.x, p.z - A.z) < 42, high = p.y > A.y + 6;
  G.inCanopy = high && near && !G.inZone;
  W.g.visible = near || G.mode === 'title';
  W.lamp.intensity = near ? (G.night > .45 ? 18 : 7) + Math.sin(G.t * 2.2) * 1.2 : 0;
  W.lanterns.forEach((m, i) => { if (m.material.opacity != null && m.material.transparent) m.material.opacity = .16 + Math.sin(G.t * 3 + i) * .07; else m.scale.setScalar(1 + Math.sin(G.t * 4 + i) * .08); });

  // Catch anyone who slips: land on a net, never fall all the way through the canopy.
  if (G.inCanopy && !G.lock && !P.ground && p.y < A.cy - 1.4) {
    const net = W.nets.find(n => Math.abs(p.x - n.x) < n.hx + .4 && Math.abs(p.z - n.z) < n.hz + .4);
    if (net && p.y < net.y) { p.y = net.y; P.vy = 0; P.ground = true; G.sfx('boing'); G.ui.toast('The catch-net bounced you up!', 1.8); }
    else if (p.y < A.y + 2.2) { p.y = A.cy; p.x = A.x + 2.85; p.z = A.z + .2; P.vy = 0; P.ground = true; G.ui.toast('The rope net lifted you back to the village.', 2.2); }
  }
  if (!high && G.inCanopy) G.inCanopy = false;
  if (G.inCanopy && G.camMode === 'follow') G.camPitch = Math.max(G.camPitch, .4);

  for (const a of W.acorns) {
    a.o.visible = !T.acorns.includes(a.i); if (!a.o.visible) continue;
    a.o.rotation.y = G.t * 1.4 + a.i; a.o.position.y = a.y + Math.sin(G.t * 2.2 + a.i) * .1;
    if (G.inCanopy && Math.hypot(a.x - p.x, a.z - p.z) < 1.45 && Math.abs(a.o.position.y - p.y) < 2.2) {
      T.acorns.push(a.i); a.o.visible = false; G.sfx('spark'); G.puff(a.x, a.o.position.y, a.z, [0xffd23f, 0xffffff, 0xffe9a0], 14, { s: 2.6 });
      G.addBucks(5); const n = treeFinds(); G.ui.toast(`Golden acorn! ${n} of ${TREEN}`); if (n === TREEN) allTreeFound(); G.persist(); G.setGoal();
    }
  }
  W.owls.forEach((g, i) => { g.rotation.y = Math.sin(G.t * .6 + i) * .4; g.position.y += Math.sin(G.t * 2 + i) * .002; });
  W.sq.forEach((g, i) => { const t = G.t * (.7 + i * .1) + g.ph, x = A.x + Math.sin(t) * (5.5 + i), z = A.z + Math.cos(t * 1.3) * (4.2 + i * .4); g.position.set(x, A.cy + .2, z); g.rotation.y = t + 1.5; g.children[0].position.y = Math.abs(Math.sin(G.t * 10 + i)) * .08; });
  W.birds.forEach((g, i) => { const t = G.t * .55 + g.ph, x = A.x + Math.cos(t) * (8 + i), z = A.z + Math.sin(t * 1.1) * (7 + i * .5), y = A.cy + 2.6 + Math.sin(t * 2) * .5; g.position.set(x, y, z); g.rotation.y = t + Math.PI / 2; const f = Math.sin(G.t * 16 + i) * .8; if (g.w) { g.w[0].rotation.z = -f; g.w[1].rotation.z = f; } });
  if (near && Math.random() < dt * .35) G.sfx('bird');
  if (near && Math.random() < dt * .12) G.sfx('wind');
};
