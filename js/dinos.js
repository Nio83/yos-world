// Hidden Dino Valley: a vine-draped stone arch on the island opens into a prehistoric crater.
// The valley sits far from Home Isle, like the world under the pond. Saves stay on yo-signal-v1.
'use strict';
(() => {
  const VX = 9000, ARCH = { x: -68, z: -68 }, TAU = Math.PI * 2; // south of Treetop Village, still in Brick Woods
  const EGGS = [[-16, 8], [18, -6], [-8, -18], [12, 16], [-22, -4]];
  const DIGS = [[-6, 4], [10, -12], [-18, -10], [6, 18], [20, 8], [-12, 14]];
  const CHESTS = [[-4, -22], [16, -16]];
  const POTS = [[-10, 2], [8, 6], [2, -10], [-20, 10], [14, -2]];
  const FINDS = EGGS.length + DIGS.length + CHESTS.length + 3;

  const data = () => {
    const S = G.save, D = S.dinos || (S.dinos = {});
    D.eggs = D.eggs || {}; D.dug = D.dug || {}; D.chests = D.chests || {}; D.met = D.met || {};
    return D;
  };
  const foundN = () => { const D = data(); return Object.keys(D.eggs).length + Object.keys(D.dug).length + Object.keys(D.chests).length + Object.keys(D.met).length; };

  // Crater floor, then jungle cliffs around the rim.
  const dinoH = (x, z) => {
    const d = Math.hypot(x, z), n = fbm(x * .045 + 20, z * .045 + 11, 3), n2 = fbm(x * .09, z * .09, 2);
    let h = 3.15 + n * 1.35;
    const rim = sstep(26, 46, d); h += rim * (9.5 + n2 * 7);
    if (d > 50) h = lerp(h, 16 + n2 * 3, sstep(50, 60, d));
    return h;
  };

  const roar = (lo = 90) => { tone(lo, .55, 'sawtooth', 0, .07, lo * .55); hiss(.4, .08, 280, 0, 'lowpass'); };
  const chirp = () => { tone(880, .09, 'triangle', 0, .1, 1320); tone(1180, .12, 'sine', .08, .08, 760); };
  const cricket = () => { const f = 4200 + Math.random() * 900; tone(f, .04, 'square', 0, .018); tone(f, .04, 'square', .07, .016); tone(f, .04, 'square', .14, .014); };
  const bubbleSnd = () => { hiss(.18, .07, 180 + Math.random() * 80, 0, 'lowpass'); tone(90 + Math.random() * 40, .12, 'sine', 0, .04, 50); };

  function stoneArch(glow) {
    const g = new THREE.Group(), b = new Build(), vine = new Build(), lamp = new Build();
    const rock = glow ? '#9a8468' : '#8a7358', rock2 = glow ? '#b08968' : '#6e5a44', dark = '#5a4634';
    for (const s of [-1, 1]) {
      b.rbox(1.55, 5.8, 1.55, .16, rock, s * 2.55, 2.9, 0);
      b.rbox(1.85, .5, 1.85, .12, rock2, s * 2.55, .28, 0);
      b.rbox(1.75, .42, 1.75, .1, rock2, s * 2.55, 5.85, 0);
      b.ball(.7, 0, rock2, s * 2.7, .4, .55, { jitter: .18, sy: .5 });
      b.ball(.55, 0, rock, s * 2.4, .32, -.6, { jitter: .2, sy: .45 });
    }
    b.rbox(6.9, 1.35, 1.7, .18, rock, 0, 6.55, 0);
    b.rbox(5.6, .42, 1.35, .1, rock2, 0, 7.35, 0);
    b.rbox(1.3, .7, 1.5, .12, rock2, 0, 7.85, 0);
    for (const s of [-1.6, 0, 1.6]) { b.ball(.2, 0, dark, s, 6.55, .9, { sy: .32, sz: 1.35 }); b.ball(.09, 0, dark, s - .2, 6.55, 1.16, { sy: .28 }); b.ball(.09, 0, dark, s + .2, 6.55, 1.16, { sy: .28 }); b.ball(.08, 0, dark, s, 6.55, 1.22, { sy: .28 }); }
    g.add(b.mesh());
    for (let i = 0; i < 13; i++) {
      const x = -2.9 + i * .48, h = 1.8 + (i % 4) * .45;
      vine.cyl(.07, .09, h, 5, i % 2 ? '#2f8a3a' : '#43b04e', x, 6.5 - h / 2, .78);
      vine.ball(.22, 1, '#5ad15a', x + .1, 6.5 - h, .86, { sy: .65 });
      vine.ball(.16, 1, '#2f9a40', x - .12, 6.2 - h * .45, .9, { sy: .7 });
    }
    vine.cyl(.1, .12, 2.8, 5, '#2a7a38', -2.7, 4.6, .85, { rz: .45 });
    vine.cyl(.1, .12, 3, 5, '#348a40', 2.7, 4.4, .85, { rz: -.4 });
    vine.ball(.35, 1, '#3cb34a', -2.2, 6.7, .7, { sy: .6 }); vine.ball(.32, 1, '#49c454', 2.3, 6.8, .65, { sy: .6 });
    g.add(vine.mesh(G.mats.leaf));
    for (const s of [-1, 1]) {
      lamp.cyl(.1, .12, .85, 6, '#6a4a28', s * 2.55, 4.85, 1.05);
      lamp.ball(.34, 1, glow ? '#ffe9a0' : '#ffc44a', s * 2.55, 4.3, 1.05);
      lamp.ball(.5, 1, glow ? '#fff3c0' : '#ffd878', s * 2.55, 4.3, 1.05);
    }
    const lm = lamp.mesh(G.mats.glow, false); g.add(lm); g.lamp = lm;
    if (glow) {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(2.05, 24), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false }));
      disc.position.set(0, 3.3, 0); g.add(disc); g.disc = disc;
      const lite = new THREE.PointLight(0xffc56a, 22, 18, 1.4); lite.position.set(0, 4.4, 1.4); g.add(lite); g.lite = lite;
    }
    return g;
  }

  function fernMesh() {
    const b = new Build();
    b.cyl(.1, .16, 1.5, 6, '#2f6e2c', 0, .75, 0);
    for (let layer = 0; layer < 3; layer++) {
      const y = .85 + layer * .42, reach = 1.35 - layer * .18, n = 6;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + layer * .5, c = Math.cos(a), s = Math.sin(a), col = (i + layer) % 2 ? '#3fbf4a' : '#62d85c';
        b.box(.2, .07, reach, col, c * reach * .42, y + .18, s * reach * .42, { ry: -a, rz: .95 - layer * .18, order: 'YXZ' });
        b.box(.14, .06, reach * .72, '#2f9a40', c * reach * .78, y - .08, s * reach * .78, { ry: -a, rz: .35, order: 'YXZ' });
      }
    }
    b.ball(.18, 1, '#7ae06a', 0, 2.05, 0);
    return b.geo();
  }
  function palmMesh() {
    const b = new Build(); let x = 0, y = 0;
    for (let i = 0; i < 7; i++) { b.cyl(.22 - i * .012, .28 - i * .012, 1.05, 6, i % 2 ? '#b98a57' : '#a87a4b', x, y + .5, 0, { rz: -.04 * i }); x += .045 * i; y += .98; }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, c = Math.cos(a), s = Math.sin(a); b.box(1.7, .08, .58, '#2f9a48', x + c * .85, y + .2, s * .85, { ry: -a, rz: .1, order: 'YXZ' }); b.box(1.45, .06, .44, '#48b85a', x + c * 2.15, y - .05, s * 2.15, { ry: -a, rz: -.4, order: 'YXZ' }); }
    return b.geo();
  }

  function makeBronto() {
    const g = new THREE.Group(), body = new Build(), neck = new THREE.Group(), head = new THREE.Group(), nb = new Build(), hb = new Build();
    const c = '#6aaa4a', d = '#4e8a38', l = '#d4ee9a';
    body.rbox(2.3, 1.7, 3.6, .45, c, 0, 2.55, 0).rbox(1.7, .7, 2.8, .28, l, 0, 1.85, .1);
    body.rbox(.7, .7, 1.5, .22, d, 0, 2.45, -2.35, { rx: .18 }).rbox(.42, .42, 1.4, .16, d, 0, 2.2, -3.55, { rx: .12 }).rbox(.26, .26, 1.1, .1, d, 0, 2.05, -4.55);
    g.add(body.mesh());
    nb.rbox(.85, 4.6, .85, .28, c, 0, 2.3, 0).rbox(.7, .7, .7, .22, c, 0, 4.65, .1);
    neck.add(nb.mesh()); neck.position.set(0, 3.15, 1.55); neck.rotation.x = -.85; g.add(neck);
    hb.rbox(.95, .7, 1.25, .22, c, 0, .1, .45).rbox(.7, .28, .7, .1, l, 0, -.12, .7);
    hb.ball(.16, 1, '#ffffff', -.28, .22, .85).ball(.16, 1, '#ffffff', .28, .22, .85).ball(.08, 1, '#1a1626', -.3, .22, .96).ball(.08, 1, '#1a1626', .3, .22, .96);
    head.add(hb.mesh()); head.position.set(0, 4.7, .15); neck.add(head);
    g.legs = [[-1.05, .95], [1.05, .95], [-1, -1.05], [1, -1.05]].map(([x, z]) => { const h = new THREE.Group(), q = new Build(); q.rbox(.7, 2.05, .75, .2, d, 0, -1.02, 0).rbox(.78, .28, .95, .1, d, 0, -2.05, .12); h.add(q.mesh()); h.position.set(x, 2.05, z); g.add(h); return h; });
    g.neck = neck; g.head = head; g.st = 0; return g;
  }
  function makeTrike() {
    const g = new THREE.Group(), b = new Build();
    const c = '#e0a24a', d = '#b87428', l = '#f6e2b0';
    b.rbox(1.7, 1.25, 2.5, .35, c, 0, 1.5, 0).rbox(1.25, .5, 1.9, .2, l, 0, 1.05, .08);
    b.rbox(1.15, .95, 1.15, .28, c, 0, 1.75, 1.45).rbox(2.1, 1.55, .28, .12, '#f0c878', 0, 2.15, .95);
    b.cone(.14, 1.35, 6, '#fff6e0', -.5, 2.05, 2.15, { rx: 1.2 }).cone(.14, 1.35, 6, '#fff6e0', .5, 2.05, 2.15, { rx: 1.2 }).cone(.12, .85, 6, '#fff6e0', 0, 1.7, 2.35, { rx: 1.4 });
    b.ball(.16, 1, '#ffffff', -.38, 1.9, 1.9).ball(.16, 1, '#ffffff', .38, 1.9, 1.9).ball(.08, 1, '#1a1626', -.4, 1.9, 2.02).ball(.08, 1, '#1a1626', .4, 1.9, 2.02);
    b.rbox(.4, .4, 1.1, .14, d, 0, 1.4, -1.65);
    g.add(b.mesh());
    g.legs = [[-.7, .7], [.7, .7], [-.62, -.7], [.62, -.7]].map(([x, z]) => { const h = new THREE.Group(), q = new Build(); q.rbox(.48, 1.15, .5, .14, d, 0, -.58, 0).rbox(.52, .22, .62, .08, d, 0, -1.15, .08); h.add(q.mesh()); h.position.set(x, 1.15, z); g.add(h); return h; });
    g.st = 0; return g;
  }
  function makeBaby() {
    const g = new THREE.Group(), b = new Build();
    const c = '#7ed36a', d = '#4eae48', l = '#e8f8b8';
    b.rbox(.95, .75, 1.25, .24, c, 0, .95, 0).rbox(.7, .32, .95, .12, l, 0, .68, .06);
    b.rbox(.7, .58, .7, .18, c, 0, 1.38, .62).ball(.12, 1, '#ffffff', -.2, 1.48, .9).ball(.12, 1, '#ffffff', .2, 1.48, .9).ball(.06, 1, '#1a1626', -.22, 1.48, .98).ball(.06, 1, '#1a1626', .22, 1.48, .98);
    b.rbox(.28, .28, .7, .1, d, 0, .9, -.85);
    g.add(b.mesh());
    g.legs = [[-.3, .3], [.3, .3], [-.26, -.28], [.26, -.28]].map(([x, z]) => { const h = new THREE.Group(), q = new Build(); q.rbox(.26, .58, .28, .08, d, 0, -.29, 0); h.add(q.mesh()); h.position.set(x, .58, z); g.add(h); return h; });
    g.st = 0; return g;
  }

  function walkLegs(g, dt, spd) {
    g.st = (g.st || 0) + spd * dt * 2.2; const s = Math.sin(g.st), k = Math.min(1, spd / 2.2);
    g.legs.forEach((h, i) => { h.rotation.x = s * (i % 2 ? -1 : 1) * .55 * k; });
  }

  function buildValley() {
    const W = G.dinoW = { g: new THREE.Group(), things: [], pals: [], ticks: [], pots: POTS, eggs: [], digs: [], chests: [] };
    const g = W.g, r = rng(404), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    g.position.x = VX; g.visible = false; G.scene.add(g);
    const mesh = (fn, x = 0, y = 0, z = 0, ry = 0, mat) => { const b = new Build(); fn(b); const m = b.mesh(mat); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };

    // land
    {
      const x0 = -62, z0 = -62, nx = 63, nz = 63, st = 2, P = [], C = [], I = [], c = new THREE.Color();
      const grass = new THREE.Color('#5cb84a'), moss = new THREE.Color('#3d8f42'), dirt = new THREE.Color('#c4a06a'), rock = new THREE.Color('#8a7a62'), cliff = new THREE.Color('#6e5e4a');
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = x0 + i * st, z = z0 + j * st, y = dinoH(x, z), d = Math.hypot(x, z);
        P.push(x, y, z);
        const sl = clamp((Math.abs(dinoH(x + 1, z) - y) + Math.abs(dinoH(x, z + 1) - y)) - .45, 0, 1);
        c.copy(grass).lerp(moss, fbm(x * .08, z * .08, 2)).lerp(dirt, sstep(8, 0, y - 2.6) * .35).lerp(rock, sl).lerp(cliff, sstep(30, 48, d) * .7);
        c.multiplyScalar(.92 + hash2(i, j) * .14); C.push(c.r, c.g, c.b);
        if (i && j) { const a = j * nx + i; I.push(a - nx - 1, a - 1, a - nx, a - nx, a - 1, a); }
      }
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); f.setIndex(I); f.computeVertexNormals();
      const m = new THREE.Mesh(f, G.mats.own); m.receiveShadow = true; g.add(m);
    }

    const many = (geo, n, place, mat, shadow = true) => {
      const m = new THREE.InstancedMesh(geo, mat, n); let k = 0;
      for (let t = 0; t < n * 24 && k < n; t++) { const p = place(t); if (!p) continue; const [x, z, s, dy = 0] = p; m.setMatrixAt(k++, M.compose(v.set(x, dinoH(x, z) - .08 + dy, z), q.setFromEuler(e.set(0, r() * TAU, 0)), s3.setScalar(s))); }
      m.count = k; m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); return m;
    };
    many(fernMesh(), G.lowGfx ? 20 : 30, () => { const a = r() * TAU, d = 10 + r() * 28, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x, z - 22) < 8 || Math.hypot(x + 10, z + 8) < 6 || Math.hypot(x - 12, z - 2) < 5) return null; return [x, z, .95 + r() * .45]; }, G.mats.leaf);
    many(palmMesh(), G.lowGfx ? 12 : 18, () => { const a = r() * TAU, d = 12 + r() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x, z - 22) < 8) return null; return [x, z, .95 + r() * .4]; }, G.mats.leaf);
    many((() => { const b = new Build(); b.ball(1.1, 0, '#8a7a62', 0, .4, 0, { sy: .7, jitter: .2 }).ball(.6, 0, '#9a8a70', .8, .22, .3, { jitter: .2 }); return b.geo(); })(), 16, () => { const a = r() * TAU, d = 18 + r() * 26; return [Math.cos(a) * d, Math.sin(a) * d, .7 + r() * .8]; }, G.mats.see);

    // jungle cliffs as chunky rocks around the rim
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * TAU, d = 47 + (i % 3), x = Math.cos(a) * d, z = Math.sin(a) * d;
      mesh(b => { b.ball(3.2 + (i % 3), 0, i % 2 ? '#6e5e4a' : '#7a6a55', 0, 1.4, 0, { sy: 1.3, jitter: .22 }).ball(2.1, 0, '#5a7a40', .6, 3.4, .2, { jitter: .18 }); }, x, dinoH(x, z) - 1.2, z, a);
    }

    // distant volcano
    mesh(b => { b.cone(16, 22, 10, '#5a4038', 0, 11, 0, { jitter: .08 }).cone(5.5, 4, 8, '#3a2824', 0, 21.2, 0).cyl(4.2, 5.2, 1.2, 8, '#ff6a2a', 0, 22.4, 0); }, 6, 8, -78, 0, G.mats.own);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff7a30, transparent: true, opacity: .45 })); glow.position.set(6, 31, -78); g.add(glow); W.volcano = glow;

    // mud pots
    POTS.forEach(([x, z], i) => {
      const y = dinoH(x, z);
      mesh(b => { b.cyl(1.7, 1.95, .38, 16, '#5a4030', 0, .14, 0).cyl(1.28, 1.4, .16, 14, '#8a4e28', 0, .3, 0).cyl(1.02, 1.08, .1, 12, '#e09038', 0, .38, 0).ball(.22, 1, '#ffd27a', .2, .48, .1).ball(.16, 1, '#ffb050', -.28, .46, -.12); }, x, y, z);
      W.pots[i] = { x, z, y };
    });

    // amber crystals
    [[-14, -2], [11, 11], [-3, -14], [19, 2]].forEach(([x, z], i) => {
      const y = dinoH(x, z), cry = new Build();
      cry.cyl(.28, .18, 1.4 + i * .15, 6, '#ffbf4a', 0, .7, 0).cone(.28, .5, 6, '#ffe08a', 0, 1.6, 0).cyl(.16, .12, .9, 5, '#ff9a2a', .4, .45, .15, { rz: .3 });
      const m = new THREE.Mesh(cry.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#a85a10', flatShading: true })); m.position.set(x, y, z); g.add(m);
    });

    // return arch
    const back = stoneArch(true); back.position.set(0, dinoH(0, 24), 24); back.rotation.y = Math.PI; g.add(back); W.back = back;
    W.things.push({ x: VX, z: 24, get y() { return dinoH(0, 24); }, r: 4.2, big: true, label: 'Go home', icon: 'door', act: () => G.leaveDinos() });

    // eggs in nests
    EGGS.forEach(([x, z], i) => {
      const y = dinoH(x, z), nest = new THREE.Group(); nest.position.set(x, y, z); g.add(nest);
      const nb = new Build(); nb.cyl(1.05, 1.2, .22, 12, '#7a5a32', 0, .1, 0); for (let k = 0; k < 10; k++) nb.ball(.32, 0, k % 2 ? '#8a6a3a' : '#6a4e2c', Math.cos(k * .63) * .85, .16, Math.sin(k * .63) * .85, { sy: .42, jitter: .18 }); nest.add(nb.mesh());
      const egg = new THREE.Group(), eb = new Build();
      eb.ball(.62, 2, '#f6ead0', 0, .78, 0, { sy: 1.28 }).ball(.16, 1, '#d4b07a', .26, .95, .28).ball(.14, 1, '#c49a62', -.24, .7, .3).ball(.12, 1, '#e0c090', .14, .55, -.32).ball(.11, 1, '#c9a06a', -.18, 1.05, -.16).ball(.1, 1, '#b88850', .28, .62, -.1);
      egg.add(eb.mesh()); nest.add(egg);
      const peek = new THREE.Group(), pb = new Build(); pb.ball(.28, 1, '#7ed36a', 0, 0, 0).ball(.09, 1, '#ffffff', -.1, .06, .18).ball(.09, 1, '#ffffff', .1, .06, .18).ball(.045, 1, '#1a1626', -.11, .06, .24).ball(.045, 1, '#1a1626', .11, .06, .24); peek.add(pb.mesh()); peek.position.set(0, 1.2, 0); peek.visible = false; nest.add(peek);
      const o = { i, x, z, y, nest, egg, peek, wob: 0 }; W.eggs.push(o);
      W.things.push({
        x: VX + x, z, get y() { return dinoH(x, z); }, r: 3.2, get label() { return data().eggs[i] ? (i === 0 ? 'Peek' : 'Look') : 'Look'; }, icon: 'star',
        act() { inspectEgg(o); },
      });
    });

    // fossil dig mounds
    DIGS.forEach(([x, z], i) => {
      const y = dinoH(x, z), mound = new THREE.Group(); mound.position.set(x, y, z); g.add(mound);
      const mb = new Build(); mb.ball(1.45, 1, '#c4a06a', 0, .32, 0, { sy: .4, jitter: .12 }).ball(.85, 1, '#b08958', .5, .26, .22, { sy: .38, jitter: .1 }).ball(.55, 1, '#d4b888', -.4, .22, -.2, { sy: .35 }); mound.add(mb.mesh());
      const bone = new THREE.Group(), bb = new Build(); bb.cyl(.14, .16, 1.7, 6, '#fff8ea', 0, .42, 0, { rz: 1.15 }).ball(.26, 1, '#fff8ea', -.8, .42, 0).ball(.26, 1, '#fff8ea', .8, .42, 0).ball(.2, 1, '#ffe08a', .2, .58, .22).cyl(.08, .1, .7, 5, '#fff8ea', -.2, .55, .35, { rx: 1.1 }); bone.add(bb.mesh()); bone.visible = !!data().dug[i]; bone.position.y = .18; mound.add(bone);
      const o = { i, x, z, y, mound, bone, n: data().dug[i] ? 3 : 0 }; W.digs.push(o);
      W.things.push({
        x: VX + x, z, get y() { return dinoH(x, z); }, r: 3.3, get label() { return data().dug[i] ? 'Look' : 'Dig'; }, icon: 'hand',
        act() { digSpot(o); },
      });
    });

    // prehistoric chests
    CHESTS.forEach(([x, z], i) => {
      const y = dinoH(x, z), c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = i ? -.6 : .8; g.add(c);
      const b = new Build(); b.rbox(1.5, .7, 1, .06, '#6a4a28', 0, .35, 0).box(1.54, .1, 1.04, '#c4a06a', 0, .18, 0).box(.28, .32, .08, '#ffbf4a', 0, .52, .5); c.add(b.mesh());
      const lid = new THREE.Group(); lid.position.set(0, .7, -.5); c.add(lid);
      const lb = new Build(); lb.cyl(.5, .5, 1.5, 10, '#7a5430', 0, 0, .5, { rz: Math.PI / 2, sx: .7 }); lid.add(lb.mesh());
      const o = { i, x, z, y, c, lid, open: !!data().chests[i] }; if (o.open) lid.rotation.x = -1.6; W.chests.push(o);
      W.things.push({
        x: VX + x, z, get y() { return dinoH(x, z); }, r: 3.4, get label() { return data().chests[i] ? 'Look' : 'Open'; }, icon: 'gift',
        act() { openChest(o); },
      });
    });

    // dinosaurs
    const bron = makeBronto(); g.add(bron); W.pals.push({ id: 'bronto', n: 'Brontosaurus', o: bron, kind: 'bron', t: 0, cx: -10, cz: -8, r: 9, spd: .18 });
    const tri = makeTrike(); g.add(tri); W.pals.push({ id: 'trike', n: 'Triceratops', o: tri, kind: 'tri', t: 1.2, cx: 12, cz: 2, r: 7.5, spd: .28 });
    const baby = makeBaby(); g.add(baby); W.pals.push({ id: 'baby', n: 'Baby Dino', o: baby, kind: 'baby', t: 0, cx: 3, cz: 12, r: 4.2, spd: .55, hop: 0 });
    W.pals.forEach(p => {
      W.things.push({
        get x() { return VX + p.o.position.x; }, get z() { return p.o.position.z; }, get y() { return p.o.position.y; },
        r: p.kind === 'bron' ? 7.4 : p.kind === 'tri' ? 5.2 : 3.8, big: p.kind !== 'baby',
        get label() { return p.kind === 'baby' ? (data().met.baby ? 'Pet' : 'Wave') : (data().met[p.id] ? 'Say hi' : 'Say hi'); },
        icon: p.kind === 'baby' ? 'heart' : 'talk',
        act: () => meetDino(p),
      });
    });
  }

  function inspectEgg(o) {
    const D = data(), first = !D.eggs[o.i];
    G.act1('crouch', .7); o.wob = 1;
    if (o.i === 0) { o.peek.visible = true; chirp(); G.later(1.8, () => { o.peek.visible = false; }); }
    else G.sfx('pop');
    G.puff(VX + o.x, o.y + .8, o.z, [0xffe08a, 0xffffff, 0xf3e6c4], 12, { s: 2.4 });
    if (first) {
      D.eggs[o.i] = 1; G.addBucks(o.i === 0 ? 12 : 8); G.sfx('spark');
      G.ui.toast(o.i === 0 ? 'The egg wobbles... a baby peekaboo! +12 Yo Bucks' : `A giant speckled egg! +8 Yo Bucks`, 3);
      if (o.i === 0) G.say('Blip', 'It wobbled! A tiny dino peeked out and said hello!', { quick: true, face: 'wow' });
    } else G.ui.toast(o.i === 0 ? 'Peekaboo!' : 'Still a beautiful speckled egg.');
    G.persist(); G.setGoal(); G.ui.refresh();
  }
  function digSpot(o) {
    const D = data();
    if (D.dug[o.i]) { G.ui.toast('You already found this fossil.'); G.sfx('soft'); return; }
    o.n++; G.act1('crouch', .55); G.sfx('place'); G.puff(VX + o.x, o.y + .5, o.z, [0xc4a06a, 0xe8d4a8, 0x8a6a3a], 10, { s: 2 });
    G.ui.toast(['', 'Brush, brush...', 'Something hard!', 'A fossil!'][o.n]);
    if (o.n < 3) return;
    D.dug[o.i] = 1; o.bone.visible = true; const bucks = 6 + (o.i % 3) * 2; G.addBucks(bucks); G.sfx('win'); G.confetti(VX + o.x, o.y + 1.4, o.z, 22);
    const what = o.i % 2 ? 'amber' : 'a dinosaur bone';
    G.ui.toast(`You dug up ${what}! +${bucks} Yo Bucks`, 3); G.say('Blip', `You found ${what}! The valley is full of treasures.`, { quick: true, face: 'joy' });
    G.persist(); G.setGoal(); G.ui.refresh();
  }
  function openChest(o) {
    const D = data();
    if (D.chests[o.i]) { G.ui.toast('The chest is empty now. Still sparkly!'); return; }
    D.chests[o.i] = 1; G.sfx('door'); G.tween(.7, k => o.lid.rotation.x = -1.6 * k, easeOutBack);
    G.later(.5, () => { G.puff(VX + o.x, o.y + 1.1, o.z, [0xffd23f, 0xffe08a, 0xff9a2a], 18, { s: 3 }); G.addBucks(15); G.sfx('win'); G.ui.toast('Prehistoric treasure! +15 Yo Bucks', 3); });
    G.persist(); G.setGoal(); G.ui.refresh();
  }
  async function meetDino(p) {
    const D = data(), first = !D.met[p.id];
    G.P.yaw = Math.atan2(p.o.position.x + VX - G.P.pos.x, p.o.position.z - G.P.pos.z);
    if (p.kind === 'baby') {
      p.hop = 1; chirp(); G.act1(first ? 'wave' : 'hold', 1.1);
      G.puff(VX + p.o.position.x, p.o.position.y + 1.1, p.o.position.z, [0xff8fc0, 0xffffff], 10, { s: 2, up: 3 });
      G.ui.bubble(first ? 'Chirp chirp!' : 'Yay!', () => G.screenPos(VX + p.o.position.x, p.o.position.y + 1.5, p.o.position.z));
      G.later(2.2, () => G.ui.bubble(null));
    } else {
      roar(p.kind === 'bron' ? 70 : 110); G.act1('wave', 1);
      G.ui.bubble(p.kind === 'bron' ? 'Mmm, leaves!' : 'Hello, Yo!', () => G.screenPos(VX + p.o.position.x, p.o.position.y + (p.kind === 'bron' ? 6 : 2.4), p.o.position.z));
      G.later(2.4, () => G.ui.bubble(null));
    }
    if (first) {
      D.met[p.id] = 1; G.addBucks(5); G.sfx('spark');
      const line = p.kind === 'bron' ? 'A gentle Brontosaurus! He is munching the treetops.' : p.kind === 'tri' ? 'A friendly Triceratops! Look at those three horns.' : 'The baby dino chirped a happy hello!';
      G.say('Blip', line, { quick: true, face: 'joy' }); G.ui.toast(`${p.n}! +5 Yo Bucks`, 2.6);
    }
    G.persist(); G.setGoal(); G.ui.refresh();
  }

  G.dinoGoal = () => { const n = foundN(); G.goal = null; G.ui.goal(`Dino finds: ${n} of ${FINDS}`, '🦕', 'Explore Hidden Dino Valley. Find eggs, fossils, and friendly dinosaurs.'); };

  G.enterDinos = async () => {
    if (G.lock || G.dinos) return; const P = G.P; if (P.car) G.exitCar(); G.dropCarry?.(); G.walkTo = null; G.lock = true; G.ui.refresh(); G.hush();
    G.sfx('door'); await G.ui.fade(true); await new Promise(r => setTimeout(r, 30)); if (!G.dinoW) buildValley();
    const W = G.dinoW, D = data(); G.ui.hush?.(); G.mode = 'play';
    W.zb = G.zoneBounds; W.zf = G.zoneFloor; G.zoneBounds = p => { const lx = p.x - VX, d = Math.hypot(lx, p.z); if (d > 44) { const k = 44 / d; p.x = VX + lx * k; p.z *= k; } };
    G.zoneFloor = (x, z) => dinoH(x - VX, z);
    G.zoneLook = { stars: 0, fog: [22, 110], top: '#7ec8ff', hor: '#f3d7a0', sun: '#ffe2b0', power: 2.8, amb: 1.9 };
    G.dinos = { t: 0 }; G.inZone = true; G.island.visible = false; G.zoneHub.visible = false; W.g.visible = true;
    const y = dinoH(0, 14.5); G.teleport(VX, 14.5, Math.PI, y); G.camPitch = .28; G.camFollow(true);
    G.lock = false; G.setGoal(); G.ui.refresh(); roar(80); await G.ui.fade(false);
    if (!D.seen) { D.seen = 1; G.persist(); G.lock = true; G.ui.refresh(); await G.say('Blip', 'WOW! Hidden Dino Valley! Giant ferns, bubbling mud, and real dinosaurs!', { face: 'wow' }); await G.say('Blip', 'Say hi to the dinosaurs, find the speckled eggs, and dig for fossils. The glowing arch takes you home.', { face: 'joy', btn: 'Let us go' }); G.lock = false; G.ui.refresh(); }
    else G.ui.toast('Hidden Dino Valley', 2.4);
  };

  G.leaveDinos = async quick => {
    const W = G.dinoW; if (!G.dinos) return;
    if (!quick) { G.lock = true; G.ui.refresh(); G.sfx('door'); await G.ui.fade(true); }
    G.ui.bubble(null); G.dinos = null; G.inZone = false; if (W) { G.zoneBounds = W.zb; G.zoneFloor = W.zf; W.g.visible = false; }
    G.island.visible = true; G.zoneHub.visible = false;
    const yaw = Math.atan2(-ARCH.x, -ARCH.z); G.teleport(ARCH.x + Math.sin(yaw) * 5.2, ARCH.z + Math.cos(yaw) * 5.2, yaw);
    G.persist(); G.setGoal(); if (quick) { G.lock = false; G.ui.refresh(); return; }
    G.lock = false; G.ui.refresh(); await G.ui.fade(false); G.ui.toast('Back on Home Isle', 2.2);
  };

  G.dinoThings = () => G.dinoW ? G.dinoW.things : [];

  G.updateDinos = dt => {
    const W = G.dinoW; if (!W || !G.dinos) return; G.dinos.t += dt;
    if (W.back) { W.back.lamp.material.opacity = 1; if (W.back.disc) W.back.disc.material.opacity = .22 + Math.sin(G.t * 3) * .1; if (W.back.lite) W.back.lite.intensity = 16 + Math.sin(G.t * 4) * 4; }
    if (W.volcano) W.volcano.material.opacity = .35 + Math.sin(G.t * 2.2) * .12;
    for (const p of W.pals) {
      p.t += dt * p.spd; const x = p.cx + Math.cos(p.t) * p.r, z = p.cz + Math.sin(p.t) * p.r, y = dinoH(x, z);
      const hop = p.kind === 'baby' ? Math.abs(Math.sin(G.t * 7)) * .28 + (p.hop > 0 ? Math.abs(Math.sin(G.t * 14)) * .35 : 0) : 0;
      if (p.hop > 0) p.hop = Math.max(0, p.hop - dt);
      p.o.position.set(x, y + hop, z); p.o.rotation.y = p.t + Math.PI / 2;
      walkLegs(p.o, dt, p.kind === 'baby' ? 3.2 : 1.6);
      if (p.kind === 'bron') { p.o.neck.rotation.x = -.55 + Math.sin(G.t * 1.3) * .08; p.o.head.rotation.x = Math.sin(G.t * 2.4) * .18; }
    }
    for (const e of W.eggs) { if (e.wob > 0) { e.wob = Math.max(0, e.wob - dt * 1.4); e.egg.rotation.z = Math.sin(G.t * 18) * .18 * e.wob; e.egg.position.y = Math.abs(Math.sin(G.t * 16)) * .08 * e.wob; } else { e.egg.rotation.z = 0; e.egg.position.y = 0; } }
    const P = G.P.pos;
    for (const pot of W.pots) if (Math.hypot(VX + pot.x - P.x, pot.z - P.z) < 36 && Math.random() < dt * 7) G.puff(VX + pot.x + (Math.random() - .5) * .6, pot.y + .4, pot.z + (Math.random() - .5) * .6, [0xc47838, 0x8a5a32, 0xffe08a], 1, { s: .35, up: 2.2, g: -1.1, l: 1.4, k: 1.4 });
    if (Math.random() < dt * .35) cricket();
    if (Math.random() < dt * .22) bubbleSnd();
    if (Math.random() < dt * .045) roar(60 + Math.random() * 40);
    W.gt = (W.gt || 0) - dt; if (W.gt < 0) { W.gt = 1.4; if (!G.lock) G.dinoGoal(); }
  };

  G.initDinos = () => {
    data();
    const yaw = Math.atan2(-ARCH.x, -ARCH.z), y = heightAt(ARCH.x, ARCH.z);
    const arch = stoneArch(false); arch.position.set(ARCH.x, y, ARCH.z); arch.rotation.y = yaw; G.island.add(arch); G.dinoArch = arch;
    G.ticks.push(() => { if (arch.lamp) arch.lamp.scale.setScalar(1 + Math.sin(G.t * 3) * .06); });
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (const side of [-1, 1]) G.addCol({ x: ARCH.x + side * 2.55 * c, z: ARCH.z - side * 2.55 * s, r: .95, y0: y - 1, y1: y + 7.2, nostand: true });
    // footprints leading up to the arch
    const prints = new Build(); for (let i = 0; i < 6; i++) { const d = 2.2 + i * 1.15, px = Math.sin(yaw) * d, pz = Math.cos(yaw) * d; prints.ball(.22, 0, '#6a5a40', px + (i % 2 ? .28 : -.28), .04, pz, { sy: .18, sz: 1.35 }); }
    const pm = prints.mesh(G.mats.own, false); pm.position.set(ARCH.x, y, ARCH.z); pm.rotation.y = yaw; G.island.add(pm);
    // ferns and rocks to tuck the arch into the woods edge
    const deco = new Build(); deco.ball(1.1, 0, '#8a7a62', -3.4, .4, 1.2, { sy: .7, jitter: .2 }).ball(.8, 0, '#7a6a55', 3.6, .3, .8, { sy: .65, jitter: .2 });
    for (let i = 0; i < 5; i++) { const a = yaw + 1.2 + i * .35; deco.cyl(.1, .14, 1.4, 5, '#3d7a32', Math.sin(a) * 4.2, .7, Math.cos(a) * 4.2); }
    const dm = deco.mesh(); dm.position.set(ARCH.x, y, ARCH.z); G.island.add(dm);
    G.dinoAt = { x: ARCH.x + Math.sin(yaw) * 3.4, z: ARCH.z + Math.cos(yaw) * 3.4, y };
    G.things.push({ x: ARCH.x, z: ARCH.z, y, r: 4.6, big: true, first: true, label: 'Enter Valley!', icon: 'door', act: () => G.enterDinos() });

    const live = G.liveThings; G.liveThings = () => G.dinos ? G.dinoThings() : live();
    const leave = G.leaveZone; G.leaveZone = async quick => { if (G.dinos) { await G.leaveDinos(quick); return; } return leave(quick); };
    const goal = G.setGoal; G.setGoal = () => { if (G.dinos) { G.dinoGoal(); return; } goal(); };
  };
})();
