// Secret Toy & Robot Workshop: a hidden factory near the plaza, with machines, a mini robot builder, and parts to find.
'use strict';
(() => {
  const WX = -4500, HW = 12.2, HD = 10.2, CEIL = 7.6, GEARN = 8, CHESTN = 3;
  const COLS = ['#ff5a6a', '#ff9f43', '#ffd84a', '#4fcf6a', '#38c8c8', '#3f9bff', '#8b4dff', '#ff8fc0'];
  const HEADS = [
    { id: 'round', n: 'Round', pic: '⚪' }, { id: 'box', n: 'Boxy', pic: '⬛' }, { id: 'dome', n: 'Dome', pic: '🔵' }, { id: 'star', n: 'Star', pic: '⭐' },
  ];
  const BODIES = [
    { id: 'box', n: 'Box', pic: '📦' }, { id: 'round', n: 'Round', pic: '🟡' }, { id: 'tank', n: 'Tank', pic: '🛢️' }, { id: 'tall', n: 'Tall', pic: '🧍' },
  ];
  const PAINT = ['#ff5a6a', '#ffd23f', '#3f9bff', '#1fb873', '#8b4dff', '#ff8fc0', '#ffffff', '#2b2e38'];
  const GEARS = [[-8.4, -6.2], [8.6, -5.4], [-9.2, 2.4], [9.4, 3.1], [-4.2, 7.6], [5.6, 7.4], [-1.4, -8.2], [3.8, -7.6]];
  const CHESTS = [[-9.4, -8.4, .4], [9.6, -8.2, -.5], [9.2, 8.1, 3.4]];
  const data = () => {
    const S = G.save, W = S.workshop || (S.workshop = {});
    W.gears = W.gears || []; W.chests = W.chests || []; W.bot = W.bot || { head: 0, body: 0, color: 2, made: false };
    return W;
  };
  const foundN = () => { const W = data(); return W.gears.length + W.chests.length; };
  const foundAll = () => GEARN + CHESTN;

  const mesh = (fn, x = 0, y = 0, z = 0, ry = 0, to, mat) => { const b = new Build(); fn(b); const m = b.mesh(mat); m.position.set(x, y, z); m.rotation.y = ry; to.add(m); return m; };
  const gearMesh = (r, teeth, thick, color, mat) => {
    const b = new Build(); b.cyl(r * .72, r * .72, thick, 16, color, 0, 0, 0, { rx: Math.PI / 2 }); b.cyl(r * .22, r * .22, thick + .04, 10, '#3a3148', 0, 0, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; b.box(r * .28, r * .22, thick * .92, color, Math.cos(a) * r * .86, Math.sin(a) * r * .86, 0, { rz: a }); }
    return b.mesh(mat || G.mats.metal);
  };
  const lamp = (x, y, z, to) => {
    const g = new THREE.Group(); mesh(b => b.cyl(.06, .08, .7, 8, '#4a5068', 0, .35, 0).cyl(.28, .18, .16, 12, '#ffd27a', 0, .74, 0), 0, 0, 0, 0, g);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe7a8 })); glow.position.y = .62; g.add(glow);
    g.position.set(x, y, z); to.add(g); return g;
  };
  const toyBit = (kind, color) => {
    const b = new Build();
    if (kind === 0) b.rbox(.28, .22, .28, .05, color, 0, .11, 0).cyl(.05, .05, .08, 8, '#fff', 0, .26, 0);
    else if (kind === 1) b.ball(.16, 1, color, 0, .16, 0).ball(.07, 1, '#fff', 0, .3, 0);
    else b.rbox(.22, .18, .34, .04, color, 0, .1, 0).cyl(.07, .07, .08, 8, '#2b2e38', -.08, .05, .12, { rz: Math.PI / 2 }).cyl(.07, .07, .08, 8, '#2b2e38', .08, .05, .12, { rz: Math.PI / 2 });
    return b.mesh();
  };
  const makeBot = G.makeBot = (cfg, scale = 1) => {
    const g = new THREE.Group(), c = PAINT[cfg.color] || PAINT[2], dark = '#2b2e38', b = new Build();
    const body = BODIES[cfg.body]?.id || 'box', head = HEADS[cfg.head]?.id || 'round';
    if (body === 'round') b.ball(.42, 2, c, 0, .62, 0, { sy: 1.05 });
    else if (body === 'tank') b.rbox(.86, .5, .7, .12, c, 0, .5, 0).cyl(.16, .16, .9, 10, dark, -.28, .18, 0, { rz: Math.PI / 2 }).cyl(.16, .16, .9, 10, dark, .28, .18, 0, { rz: Math.PI / 2 });
    else if (body === 'tall') b.rbox(.5, 1.05, .42, .1, c, 0, .72, 0);
    else b.rbox(.72, .7, .52, .1, c, 0, .58, 0);
    const hy = body === 'tall' ? 1.42 : body === 'round' ? 1.18 : 1.12;
    if (head === 'box') b.rbox(.5, .42, .46, .08, c, 0, hy, 0);
    else if (head === 'dome') b.ball(.28, 2, c, 0, hy, 0, { sy: .85 }).cyl(.3, .3, .08, 12, '#dfe6f5', 0, hy - .18, 0);
    else if (head === 'star') { b.ball(.26, 1, c, 0, hy, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; b.cone(.08, .22, 4, '#ffd23f', Math.cos(a) * .28, hy + Math.sin(a) * .28, 0, { rz: a - Math.PI / 2 }); } }
    else b.ball(.3, 2, c, 0, hy, 0);
    b.ball(.07, 1, '#ffffff', -.1, hy + .04, .24).ball(.07, 1, '#ffffff', .1, hy + .04, .24).ball(.035, 1, dark, -.1, hy + .04, .3).ball(.035, 1, dark, .1, hy + .04, .3);
    b.rbox(.16, .08, .08, .03, '#ff8fc0', 0, hy - .12, .26);
    if (body !== 'tank') { b.rbox(.16, .42, .16, .05, c, -.28, .28, 0).rbox(.16, .42, .16, .05, c, .28, .28, 0); b.rbox(.2, .12, .28, .04, dark, -.16, .08, .04).rbox(.2, .12, .28, .04, dark, .16, .08, .04); }
    b.cyl(.04, .04, .28, 6, '#c9d0e4', 0, hy + .28, 0).ball(.07, 1, '#ff5a6a', 0, hy + .44, 0);
    g.add(b.mesh(G.mats.own)); g.scale.setScalar(scale); g.userData.hy = hy; return g;
  };

  function whir() { hiss(.18, .07, 420, 0, 'bandpass', 1.4); tone(180, .16, 'sawtooth', 0, .03, 140); }
  function clicky() { tone(920, .04, 'square', 0, .04); hiss(.04, .08, 2400); }
  function chime(i = 0) { const n = [523, 659, 784, 988, 1175][i % 5]; tone(n, .28, 'triangle', 0, .09); tone(n * 2, .16, 'sine', .04, .04); }

  function buildDoor() {
    let at = null;
    for (let t = 0; t < 80 && !at; t++) {
      const a = 2.4 + t * .19, d = 22 + (t % 7) * 1.4, x = Math.cos(a) * d - 4, z = Math.sin(a) * d + 8, h = heightAt(x, z);
      if (h < 2.2 || waterAt(x, z) != null || roadDist(x, z) < ROADW + 2) continue;
      if (Math.hypot(x - PLACES.house.x, z - PLACES.house.z) < 16 || Math.hypot(x, z + 16) < 18) continue;
      if (G.shopAt && Math.hypot(x - G.shopAt.x, z - G.shopAt.z) < 12) continue;
      if (G.hopAt && Math.hypot(x - G.hopAt.x, z - G.hopAt.z) < 12) continue;
      if (G.cloudAt && Math.hypot(x - G.cloudAt.x, z - G.cloudAt.z) < 14) continue;
      if (G.caveAt && Math.hypot(x - G.caveAt.x, z - G.caveAt.z) < 14) continue;
      if (G.treeAt && Math.hypot(x - G.treeAt.x, z - G.treeAt.z) < 16) continue;
      if (G.dinoAt && Math.hypot(x - G.dinoAt.x, z - G.dinoAt.z) < 14) continue;
      if (G.reefAt && Math.hypot(x - G.reefAt.x, z - G.reefAt.z) < 14) continue;
      if (G.skiAt && Math.hypot(x - G.skiAt.x, z - G.skiAt.z) < 12) continue;
      let lo = h, hi = h; for (let k = 0; k < 6; k++) { const q = heightAt(x + Math.cos(k) * 2.2, z + Math.sin(k) * 2.2); lo = Math.min(lo, q); hi = Math.max(hi, q); }
      if (hi - lo > 1.2) continue; const p = { x, z }; if (G.collide(p, 2.2, h)) continue; at = { x, z, y: lo };
    }
    if (!at) at = { x: -26, z: 12, y: heightAt(-26, 12) };
    G.shopDoor = at;
    const g = new THREE.Group(), yaw = Math.atan2(-at.x, 8 - at.z); g.position.set(at.x, at.y, at.z); g.rotation.y = yaw; G.island.add(g);
    const b = new Build();
    b.rbox(4.6, .28, 2.4, .08, '#c9a36a', 0, .08, .2);
    for (const s of [-1, 1]) b.rbox(.42, 3.5, .42, .08, s < 0 ? '#ff8a2a' : '#3f9bff', s * 1.55, 1.85, 0);
    b.rbox(3.6, .42, .46, .08, '#ffd23f', 0, 3.55, 0);
    b.rbox(2.3, 2.7, .18, .08, '#6b3a22', 0, 1.45, .08);
    b.rbox(1.9, 2.3, .08, .06, '#ffcf6a', 0, 1.4, .2);
    b.cyl(.16, .16, .12, 12, '#ffd23f', .7, 1.35, .28, { rx: Math.PI / 2 });
    g.add(b.mesh());
    const spin = gearMesh(.78, 10, .2, '#ffd23f', G.mats.own); spin.position.set(0, 4.42, .18); g.add(spin);
    const spin2 = gearMesh(.42, 8, .16, '#ff8a2a', G.mats.own); spin2.position.set(.95, 4.05, .18); g.add(spin2);
    const lights = [-1.55, 1.55].map((x, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({ color: i ? 0x7dffb0 : 0xff6b7a })); m.position.set(x, 3.55, .28); g.add(m); return m; });
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 72; const c = cv.getContext('2d'); c.fillStyle = '#2b2e38'; c.fillRect(0, 0, 256, 72); c.fillStyle = '#ffd23f'; c.font = FONT(34, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WORKSHOP', 128, 38);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .62), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, 3.05, .32); g.add(sign);
    G.ticks.push(() => { spin.rotation.z = G.t * 1.1; spin2.rotation.z = -G.t * 1.6; lights.forEach((m, i) => { m.material.color.setHSL((G.t * .7 + i * .45) % 1, .85, .55 + Math.sin(G.t * 6 + i) * .12); m.scale.setScalar(.9 + Math.sin(G.t * 7 + i * 2) * .12); }); });
    G.addCol({ x: at.x, z: at.z, r: 1.7, y0: at.y - 1, y1: at.y + 3.4, nostand: true });
    const fx = at.x + Math.sin(yaw) * 2.3, fz = at.z + Math.cos(yaw) * 2.3;
    G.things.push({ x: fx, z: fz, y: at.y, r: 3.2, label: 'Enter Workshop!', icon: 'door', act: () => G.enterWorkshop() });
    G.shopDoor.front = { x: fx, z: fz, yaw };
  }

  function buildRoom() {
    const D = G.shopW = { g: new THREE.Group(), things: [], ticks: [], gears: [], chests: [], toys: [], lamps: [] }, g = D.g;
    g.position.x = WX; g.visible = false; G.scene.add(g);
    const add = (fn, x, y, z, ry, mat) => mesh(fn, x, y, z, ry, g, mat);
    // floor, walls, ceiling beams
    add(b => {
      for (let i = -6; i <= 6; i++) for (let j = -5; j <= 5; j++) b.box(1.96, .12, 1.96, (i + j) & 1 ? '#f0c27a' : '#e2a85a', i * 2, -.06, j * 2);
      b.box(HW * 2 + .4, .2, HD * 2 + .4, '#8a5a32', 0, -.16, 0);
    }, 0, 0, 0, 0, G.mats.solid);
    const wall = (x, z, hx, hz) => { add(b => b.box(hx * 2, CEIL, hz * 2, '#f4d7a8', 0, CEIL / 2, 0).box(hx * 2 + .08, .28, hz * 2 + .08, '#ff8a4a', 0, CEIL - .1, 0), x, 0, z); G._wcols = G._wcols || []; };
    wall(0, -HD, HW, .22); wall(-HW, 0, .22, HD); wall(HW, 0, .22, HD);
    wall(-(HW + 1.3) / 2, HD, (HW - 1.3) / 2, .22); wall((HW + 1.3) / 2, HD, (HW - 1.3) / 2, .22);
    add(b => { for (let i = -4; i <= 4; i++) b.box(.22, .22, HD * 2 - .4, i % 2 ? '#c9844a' : '#a86a38', i * 2.6, CEIL - .2, 0); });
    // glowing exit
    add(b => b.rbox(2.4, 3.1, .2, .08, '#1d6b4a', 0, 1.55, HD - .18).rbox(1.9, 2.6, .08, .06, '#7dffc8', 0, 1.5, HD - .08), 0, 0, 0);
    const exitGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.3), new THREE.MeshBasicMaterial({ color: 0x9dffd8, transparent: true, opacity: .55 })); exitGlow.position.set(0, 1.5, HD - .02); g.add(exitGlow); D.exitGlow = exitGlow;
    // wall gears
    D.wallGears = [];
    [[-HW + .35, 3.2, -3.2, 1.85, 12, '#ffd23f', 1], [HW - .35, 3.8, 1.6, 2.15, 14, '#ff9f43', -1], [-HW + .35, 5.1, 5.2, 1.35, 10, '#ffe08a', 1.3], [HW - .35, 2.5, -6.4, 1.5, 11, '#ffd23f', -1.2], [-3.4, 5.3, -HD + .32, 1.7, 13, '#ffd23f', .8], [3.6, 4.8, -HD + .32, 1.45, 11, '#ff9f43', -1.1]].forEach(([x, y, z, r, n, c, sp], i) => {
      const m = gearMesh(r, n, .18, c, G.mats.own); m.position.set(x, y, z); if (Math.abs(x) > 10) m.rotation.y = Math.PI / 2; g.add(m); D.wallGears.push({ m, sp: sp * (i % 2 ? -1 : 1) });
    });
    // conveyor belts
    D.belts = [];
    [[-6.4, -1.2, 0], [-6.4, 3.4, Math.PI]].forEach(([x, z, ry], bi) => {
      const belt = new THREE.Group(); belt.position.set(x, 0, z); belt.rotation.y = ry; g.add(belt);
      mesh(b => { b.rbox(1.3, .18, 8.4, .06, '#3a4158', 0, .72, 0); b.box(1.1, .08, 8.1, '#2a3144', 0, .84, 0); for (const s of [-1, 1]) b.cyl(.16, .16, 1.2, 10, '#8d97ab', s * .55, .72, 3.9, { rz: Math.PI / 2 }); for (let i = 0; i < 8; i++) b.box(1.05, .04, .18, i % 2 ? '#ffd23f' : '#ff8a4a', 0, .88, -3.6 + i * 1.02); }, 0, 0, 0, 0, belt);
      const toys = []; for (let i = 0; i < 6; i++) { const t = toyBit(i % 3, COLS[(i + bi * 3) % COLS.length]); t.position.set(0, .9, -3.4 + i * 1.3); belt.add(t); toys.push(t); }
      D.belts.push({ toys, dir: bi ? -1 : 1 });
      G.addCol({ x: WX + x, z, hx: .7, hz: 4.3, y0: -1, y1: .95, nostand: true });
    });
    // overhead train loop
    const train = D.train = new THREE.Group(); g.add(train);
    const cars = [];
    for (let i = 0; i < 4; i++) {
      const car = new THREE.Group(); mesh(b => {
        b.rbox(i ? .95 : 1.15, .5, i ? 1.15 : 1.45, .1, COLS[i], 0, 0, 0);
        if (!i) b.cyl(.2, .24, .34, 10, '#2b2e38', 0, .4, .25).cyl(.1, .1, .28, 8, '#ffd23f', 0, .64, .25);
        for (const s of [-1, 1]) b.cyl(.1, .1, .08, 8, '#2b2e38', s * .28, -.2, .28, { rz: Math.PI / 2 }).cyl(.1, .1, .08, 8, '#2b2e38', s * .28, -.2, -.28, { rz: Math.PI / 2 });
      }, 0, 0, 0, 0, car); train.add(car); cars.push(car);
    }
    D.cars = cars; D.trainT = 0;
    add(b => { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; b.box(.12, .08, .5, '#8a5a32', Math.cos(a) * 7.4, CEIL - .55, Math.sin(a) * 5.6, { ry: -a }); } });
    // workbenches and lamps
    [[-9.2, 6.6, .2], [3.2, -8.4, 0], [-2.4, -8.5, 0]].forEach(([x, z, ry], i) => {
      add(b => { b.rbox(2.4, .16, 1.15, .06, '#c9844a', 0, .92, 0); b.rbox(2.2, .82, .18, .05, '#8a5a32', 0, .42, -.42); for (const s of [-1, 1]) b.box(.12, .9, .12, '#6b4424', s * .95, .45, .4); b.rbox(.4, .12, .3, .04, COLS[i + 2], -.6, 1.06, .1).ball(.12, 1, COLS[i + 4], .5, 1.08, -.1); }, x, 0, z, ry);
      lamp(x + .7, .98, z, g); G.addCol({ x: WX + x, z, hx: 1.25, hz: .62, a: ry, y0: -1, y1: 1.05 });
    });
    // contraption buttons
    const btn = (x, z, color, label, icon, act) => {
      const o = new THREE.Group(); mesh(b => b.cyl(.72, .82, .22, 18, '#3a3148', 0, .11, 0).cyl(.58, .58, .28, 18, color, 0, .32, 0).cyl(.42, .42, .08, 16, '#ffffff', 0, .48, 0), 0, 0, 0, 0, o);
      o.position.set(x, 0, z); g.add(o); G.addCol({ x: WX + x, z, r: .85, y0: -1, y1: .55 });
      D.things.push({ x: WX + x, z, y: 0, r: 2.3, label, icon, act: () => act(o) }); return o;
    };
    D.party = 0; D.organ = 0; D.chuteT = 0;
    btn(-1.6, 1.4, '#ff5a6a', 'Party pop!', 'star', o => {
      D.party = 2.4; G.sfx('win'); G.confetti(WX - 1.6, 1.4, 1.4, 50); G.puff(WX - 1.6, 1.6, 1.4, [0xbdf0ff, 0xffd6ee, 0xffffff], 18, { s: 2.4, up: 3, g: -1, l: 2.2 });
      chime(0); chime(2); G.act1?.('cheer', 1.4); G.ui.toast('Confetti and bubbles!');
    });
    btn(1.8, 1.4, '#3f9bff', 'Play organ', 'play', () => {
      D.organ = 2.8; [0, 2, 4, 5, 4, 2, 0].forEach((n, i) => G.later(i * .18, () => { G.sfx('note', n); D.wallGears.forEach(g => g.boost = 4); }));
      G.ui.toast('The gear organ sings!');
    });
    const chute = new THREE.Group(); chute.position.set(5, 0, 4.6); g.add(chute);
    mesh(b => b.rbox(1.6, 1.5, 1.1, .08, '#8b4dff', 0, 1.15, 0).rbox(1.2, .18, .7, .05, '#2b2e38', 0, .55, .55).rbox(.9, .12, .5, .04, '#ffd23f', 0, .42, .85), 0, 0, 0, 0, chute);
    G.addCol({ x: WX + 5, z: 4.6, hx: .85, hz: .6, y0: -1, y1: 1.9, nostand: true });
    D.chuteOut = [];
    btn(5, 2.6, '#ffd23f', 'Toy chute', 'gift', () => {
      if (D.chuteT > G.t) { G.ui.toast('The chute is still spinning!'); return; }
      D.chuteT = G.t + 4; whir(); G.sfx('pop');
      const toy = toyBit(Math.floor(Math.random() * 3), COLS[Math.floor(Math.random() * COLS.length)]); toy.position.set(WX + 5, .7, 5.5); toy.userData.life = 3.2; G.scene.add(toy); D.chuteOut.push(toy);
      const prize = 4 + (data().chuteN || 0) % 3; data().chuteN = (data().chuteN || 0) + 1; G.addBucks(prize); G.persist();
      G.ui.toast(`A wind-up toy popped out, plus ${prize} Yo Bucks!`); G.act1?.('cheer', 1.2);
    });
    // robot builder
    add(b => { b.rbox(2.8, .18, 1.5, .06, '#5b3fd6', 0, .95, 0); b.rbox(2.6, .9, .2, .05, '#3d2a9a', 0, .46, -.6); for (const s of [-1, 1]) b.box(.14, .92, .14, '#2b2e38', s * 1.15, .46, .5); }, 0, 0, -7.4);
    lamp(-.9, 1.02, -7.4, g); lamp(.9, 1.02, -7.4, g);
    G.addCol({ x: WX, z: -7.4, hx: 1.45, hz: .8, y0: -1, y1: 1.1 });
    const pad = new THREE.Group(); pad.position.set(3.4, 0, -7.2); g.add(pad);
    mesh(b => b.cyl(1.15, 1.25, .16, 22, '#2f6bff', 0, .08, 0).cyl(.95, .95, .06, 22, '#ffd23f', 0, .18, 0), 0, 0, 0, 0, pad);
    D.pad = pad; D.bot = null; G.addCol({ x: WX + 3.4, z: -7.2, r: 1.2, y0: -1, y1: .24 });
    D.things.push({ x: WX, z: -6.4, y: 0, r: 2.6, label: 'Build a robot', icon: 'hand', act: () => G.ui.robotShop() });
    D.things.push({ get x() { return WX + 3.4; }, get z() { return -7.2; }, y: 0, r: 2.2, get label() { return data().bot.made ? 'Say hi' : 'Robot pad'; }, icon: 'star', act: () => { if (!data().bot.made) { G.ui.toast('Build a mini robot first!'); return; } D.dance = G.t + 2.6; chime(1); G.sfx('spark'); G.ui.toast('Your mini robot is dancing!'); } });
    G.showBot();
    // chests
    D.chests = CHESTS.map(([x, z, ry], i) => {
      const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
      mesh(b => b.rbox(1.35, .7, .9, .06, '#8a5a3a', 0, .35, 0).box(1.4, .1, .94, '#ffc21f', 0, .18, 0).box(.22, .28, .08, '#ffc21f', 0, .5, .46), 0, 0, 0, 0, c);
      const lid = new THREE.Group(); lid.position.set(0, .7, -.45); c.add(lid);
      mesh(b => b.cyl(.45, .45, 1.35, 10, '#9d6a45', 0, 0, .45, { rz: Math.PI / 2, sx: .7 }).box(.16, .08, .94, '#ffc21f', -.45, .32, .45).box(.16, .08, .94, '#ffc21f', .45, .32, .45), 0, 0, 0, 0, lid);
      if (data().chests.includes(i)) lid.rotation.x = -1.6;
      G.addCol({ x: WX + x, z, r: .85, y0: -1, y1: .8 });
      D.things.push({ x: WX + x, z, y: 0, r: 2.3, get label() { return data().chests.includes(i) ? 'Empty' : 'Open'; }, icon: 'gift', act: () => G.openShopChest(i, lid, x, z) });
      return { i, lid, x, z };
    });
    // collectible gears
    D.gears = GEARS.map(([x, z], i) => {
      const o = gearMesh(.38, 8, .1, COLS[i % COLS.length]); o.position.set(x, 1.05, z); o.rotation.x = Math.PI / 2; g.add(o);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(.55, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe7a8, transparent: true, opacity: .18, depthWrite: false })); halo.position.copy(o.position); g.add(halo);
      o.visible = halo.visible = !data().gears.includes(i); return { i, o, halo, x, z };
    });
    D.things.push({ x: WX, z: HD - 1.5, y: 0, r: 2.8, label: 'Go outside', icon: 'door', act: () => G.leaveWorkshop() });
    D.light = new THREE.PointLight(0xffe2b0, 18, 28, 1.2); D.light.position.set(WX, 5.4, 0); D.light.visible = false; G.scene.add(D.light);
    D.hw = HW; D.hd = HD; D.ceil = CEIL;
  }

  G.showBot = () => {
    const D = G.shopW; if (!D) return; if (D.bot) D.pad.remove(D.bot);
    const cfg = data().bot; D.bot = makeBot(cfg, 1.15); D.bot.position.set(0, .22, 0); D.bot.visible = !!cfg.made; D.pad.add(D.bot);
  };
  G.ui.robotShop = (step = 'head') => {
    const W = data(), cfg = W.bot, pick = step === 'head' ? HEADS : step === 'body' ? BODIES : null;
    const title = step === 'head' ? 'Pick a head' : step === 'body' ? 'Pick a body' : 'Pick a color';
    const body = pick
      ? `<div class="gifts pick">${pick.map((k, i) => `<button data-a="p" data-v="${i}" class="${cfg[step] === i ? 'sel' : ''}"><i>${k.pic}</i>${k.n}</button>`).join('')}</div>`
      : `<div class="sw big">${PAINT.map((c, i) => `<button data-a="p" data-v="${i}" class="${cfg.color === i ? 'sel' : ''}" aria-label="Color ${i + 1}" style="background:${c}"></button>`).join('')}</div>`;
    const next = step === 'head' ? 'body' : step === 'body' ? 'color' : 'done';
    const s = G.ui.sheet(`<h2>Mini robot builder</h2><p>${title}. Mix and match, then watch it dance!</p>${body}<button class="main" data-a="n">${next === 'done' ? 'Make my robot!' : 'Next'}</button>${step !== 'head' ? '<button class="quiet" data-a="b">Back</button>' : ''}`);
    s.querySelectorAll('[data-a=p]').forEach(b => tapOn(b, () => { cfg[step === 'color' ? 'color' : step] = +b.dataset.v; G.sfx('pop'); G.ui.robotShop(step); }));
    const go = (a, f) => { const b = s.querySelector(`[data-a=${a}]`); if (b) tapOn(b, () => { G.sfx('click'); f(); }); };
    go('n', () => { if (next !== 'done') { G.ui.robotShop(next); return; } cfg.made = true; G.persist(); G.showBot(); G.shopW.dance = G.t + 3; G.sfx('win'); G.confetti(WX + 3.4, 1.6, -7.2, 28); G.ui.close(); G.ui.toast('Your mini robot is ready!'); G.speak('Your mini robot is ready!'); G.workshopGoal(); });
    go('b', () => G.ui.robotShop(step === 'color' ? 'body' : 'head'));
  };
  G.openShopChest = (i, lid, x, z) => {
    const W = data(); if (W.chests.includes(i)) { G.ui.toast('This chest is empty now.'); return; }
    W.chests.push(i); G.sfx('door'); G.tween(.7, k => lid.rotation.x = -1.65 * k, easeOutBack);
    const prize = [8, 10, 12][i]; G.later(.45, () => { G.addBucks(prize); G.puff(WX + x, 1.1, z, [0xffd23f, 0xfff0a8, 0xff8a2a], 18, { s: 3, up: 5 }); chime(i); });
    G.later(1.1, () => { G.ui.toast(`Chest ${W.chests.length} of ${CHESTN}! +${prize} Yo Bucks. Finds: ${foundN()} of ${foundAll()}`); if (foundN() === foundAll()) { G.sfx('win'); G.addBucks(20); G.say('Blip', 'You found every workshop treasure! Here are 20 more Yo Bucks.', { quick: true, face: 'wow' }); } G.persist(); G.workshopGoal(); G.ui.refresh(); });
  };

  G.workshopGoal = () => {
    const W = data(), leftG = GEARS.map((p, i) => ({ i, x: WX + p[0], z: p[1] })).filter(p => !W.gears.includes(p.i)), leftC = CHESTS.map((p, i) => ({ i, x: WX + p[0], z: p[1] })).filter(p => !W.chests.includes(p.i));
    const P = G.P.pos, near = L => L.slice().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
    const g = near(leftG), c = near(leftC);
    if (g) { G.goal = g; G.ui.goal(`Finds: ${foundN()} of ${foundAll()}`, '⚙️', 'Find the shiny gears and chests.'); }
    else if (c) { G.goal = c; G.ui.goal(`Finds: ${foundN()} of ${foundAll()}`, '🎁', 'Open the workshop chests.'); }
    else if (!W.bot.made) { G.goal = { x: WX, z: -6.4 }; G.ui.goal('Build a mini robot', '🤖'); }
    else { G.goal = null; G.ui.goal('Toy Workshop', '🛠️'); }
    const hud = el('wfinds'); if (hud) { hud.textContent = `Finds ${foundN()} of ${foundAll()}`; hud.classList.toggle('on', !!G.workshop); }
  };
  G.workshopThings = () => G.shopW.things;
  G.camWorkshop = (want, look) => {
    const m = .55; want.x = clamp(want.x, WX - HW + m, WX + HW - m); want.z = clamp(want.z, -HD + m, HD - m); want.y = clamp(want.y, 1.35, CEIL - .45);
    look.y = Math.min(look.y, CEIL - 1.2);
  };

  G.enterWorkshop = async () => {
    if (G.lock || G.workshop) return; const P = G.P; G.dropCarry?.(); if (P.car) G.exitCar(); G.walkTo = null; G.lock = true; G.ui.refresh(); G.sfx('door'); await G.ui.fade(true);
    if (!G.shopW) buildRoom(); const D = G.shopW, S = data();
    D.zb = G.zoneBounds; D.zf = G.zoneFloor; G.zoneBounds = p => { p.x = clamp(p.x, WX - HW + .55, WX + HW - .55); p.z = clamp(p.z, -HD + .55, HD - .55); };
    G.zoneFloor = () => 0; G.zoneLook = { top: '#3a2a18', hor: '#c9844a', stars: 0, sun: '#ffe2b0', power: 1.6, amb: 1.85, fog: [18, 42] };
    G.workshop = true; G.inZone = true; G.island.visible = false; if (G.zoneHub) G.zoneHub.visible = false; D.g.visible = true; D.light.visible = true;
    G.teleport(WX, 3.2, Math.PI, 0); G.camPitch = .36; G.camFollow(true); G.lock = false; G.workshopGoal(); G.ui.refresh(); await G.ui.fade(false);
    whir(); chime(0); if (!S.seen) { S.seen = 1; G.persist(); G.lock = true; G.ui.refresh(); await G.say('Blip', 'A secret toy workshop! Press the big buttons, build a mini robot, and find the hidden gears.', { face: 'wow', btn: 'Let us look' }); G.lock = false; G.ui.refresh(); }
    else G.ui.toast(`Workshop finds: ${foundN()} of ${foundAll()}`);
  };
  G.leaveWorkshop = async quick => {
    const D = G.shopW, P = G.P, door = G.shopDoor; if (!G.workshop) return;
    if (!quick) { G.lock = true; G.ui.refresh(); G.sfx('door'); await G.ui.fade(true); }
    G.workshop = false; G.inZone = false; G.zoneBounds = D.zb; G.zoneFloor = D.zf; G.island.visible = true; D.g.visible = false; D.light.visible = false; el('wfinds')?.classList.remove('on');
    const f = door.front || door; G.teleport(f.x, f.z, (f.yaw || 0) + Math.PI); G.persist(); G.setGoal();
    if (quick) return; G.lock = false; G.ui.refresh(); await G.ui.fade(false); G.puff(P.pos.x, P.pos.y + 1, P.pos.z, 0xffffff, 12);
  };

  G.updateWorkshop = dt => {
    const D = G.shopW; if (!D || !G.workshop) return;
    D.wallGears.forEach(g => { g.m.rotation.z += dt * g.sp * (g.boost > 0 ? 3.2 : 1); g.boost = Math.max(0, (g.boost || 0) - dt); });
    D.belts.forEach(b => b.toys.forEach(t => { t.position.z += dt * 1.15 * b.dir; if (t.position.z > 4) t.position.z = -4; if (t.position.z < -4) t.position.z = 4; t.rotation.y += dt * .8; }));
    D.trainT += dt * .55; D.cars.forEach((c, i) => { const t = D.trainT - i * .42, a = t, x = Math.cos(a) * 7.4, z = Math.sin(a) * 5.6; c.position.set(x, CEIL - 1.15, z); c.rotation.y = -a + Math.PI / 2; });
    if (D.bot?.visible) { const dance = D.dance > G.t; D.bot.rotation.y = dance ? Math.sin(G.t * 8) * .7 : Math.sin(G.t * 1.4) * .2; D.bot.position.y = .22 + (dance ? Math.abs(Math.sin(G.t * 10)) * .18 : Math.sin(G.t * 2) * .03); }
    D.exitGlow.material.opacity = .42 + Math.sin(G.t * 3) * .14;
    D.party = Math.max(0, D.party - dt); if (D.party > 0 && Math.random() < dt * 14) G.puff(WX + (Math.random() - .5) * 6, 1.2 + Math.random() * 2, (Math.random() - .5) * 5, [0xff5a6a, 0xffd23f, 0x7ff5ff, 0xffffff], 2, { s: 3, up: 3 });
    D.organ = Math.max(0, D.organ - dt);
    for (const t of D.chuteOut.slice()) { t.userData.life -= dt; t.rotation.y += dt * 6; t.position.y = .55 + Math.abs(Math.sin(G.t * 10)) * .2; if (t.userData.life <= 0) { G.scene.remove(t); D.chuteOut.splice(D.chuteOut.indexOf(t), 1); } }
    const p = G.P.pos;
    for (const g of D.gears) {
      if (!g.o.visible) continue; g.o.rotation.z = G.t * 1.6 + g.i; g.o.position.y = 1.05 + Math.sin(G.t * 2 + g.i) * .1; g.halo.position.y = g.o.position.y;
      if (Math.hypot(WX + g.x - p.x, g.z - p.z) < 1.35) {
        g.o.visible = g.halo.visible = false; data().gears.push(g.i); G.addBucks(3); G.sfx('spark'); G.puff(WX + g.x, 1.1, g.z, [0xffd23f, 0xffffff], 12, { s: 3 });
        G.ui.toast(`Gear ${data().gears.length} of ${GEARN}! Finds: ${foundN()} of ${foundAll()}`); G.persist(); G.workshopGoal();
      }
    }
    D.snd = (D.snd || 0) - dt; if (D.snd < 0) { D.snd = 1.1 + Math.random() * .8; if (Math.random() < .55) clicky(); else whir(); if (Math.random() < .25) chime(Math.floor(G.t) % 5); }
    D.gt = (D.gt || 0) - dt; if (D.gt < 0) { D.gt = 1.4; if (!G.lock) G.workshopGoal(); }
  };

  G.initWorkshop = () => {
    data(); buildDoor();
    const live0 = G.liveThings, leave0 = G.leaveZone, goal0 = G.setGoal, cam0 = G.updateCam;
    G.liveThings = () => G.workshop ? G.workshopThings() : live0();
    G.leaveZone = async q => { if (G.workshop) return G.leaveWorkshop(q); return leave0(q); };
    G.setGoal = () => { if (G.workshop) { G.workshopGoal(); return; } goal0(); };
    G.updateCam = dt => { cam0(dt); if (G.workshop && G.camMode === 'follow') { const want = G.cam.position, look = G.camLook; G.camWorkshop(want, look); G.cam.lookAt(look); } };
  };
})();
