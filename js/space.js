// Star Hop: a space trip in twelve short flights. Yo steers a little rocket ship from planet to planet.
// Every planet is a different kind of flight, and each flight has an end: he lands. The speed never climbs during a flight.
// Gold coins are Yo Bucks. He spends them at the Yo Shop (js/shop.js) on things for his island.
'use strict';
(() => {
  const V3 = THREE.Vector3, X0 = 6000, TAU = Math.PI * 2;
  // One line for each planet: what kind of flight, its colors, and how hard (k, 0 to 1).
  const PLANETS = [
    { n: 'Moon', kind: 'trail', c: ['#e9ecf5', '#b9c0d6'], sky: ['#1b1560', '#5a49c8'], k: 0 },
    { n: 'Ringo', kind: 'rings', c: ['#ffd27a', '#e8964a'], sky: ['#2a1266', '#c2559a'], k: 0, ring: '#ffe9b8' },
    { n: 'Rusty', kind: 'rocks', c: ['#ff8a5c', '#c94f34'], sky: ['#3a1046', '#d8604f'], k: 0 },
    { n: 'Bluebell', kind: 'rescue', c: ['#6fc0ff', '#3a78e0'], sky: ['#0d1f66', '#3f8fd8'], k: 0 },
    { n: 'Crystal', kind: 'gates', c: ['#8ff0e0', '#2fb3b0'], sky: ['#062a4e', '#1f9c9c'], k: 0 },
    { n: 'Grumble', kind: 'boss', c: ['#b58cff', '#7547d6'], sky: ['#1f0c4a', '#7a3fc0'], k: 0 },
    { n: 'Numbo', kind: 'count', c: ['#9be86a', '#45a83c'], sky: ['#0b2f4a', '#3f9e6a'], k: 0 },
    { n: 'Saturna', kind: 'rings', c: ['#ffc2e0', '#e06aa8'], sky: ['#2b0f5c', '#e07ab0'], k: .7, ring: '#ffffff' },
    { n: 'Frosty', kind: 'rescue', c: ['#e6fbff', '#8fd3ee'], sky: ['#0c2a5e', '#7cc4e8'], k: .7 },
    { n: 'Goldie', kind: 'trail', c: ['#ffe680', '#f0b429'], sky: ['#3b1a5e', '#f0a04a'], k: .8 },
    { n: 'Emerald', kind: 'gates', c: ['#5fe39a', '#1c9c5c'], sky: ['#052e3a', '#2aa87a'], k: .8 },
    { n: 'Big Grumble', kind: 'boss', c: ['#ff9f6b', '#e0483a'], sky: ['#2a0a3a', '#b03a6a'], k: .9 },
  ];
  // What to do on each kind of flight. blast = the button is needed.
  const KINDS = {
    trail: { say: 'Follow the gold!' }, rings: { say: 'Fly through the rings!' }, rocks: { say: 'Blast the rocks!', blast: true },
    rescue: { say: 'Save the astronauts!', blast: true }, gates: { say: 'Fly through the holes!' }, boss: { say: 'Blast his rocks back!', blast: true }, count: { say: 'Fly to the right number!' },
  };
  const SIDE = 17.5, LOW = 3, HIGH = 25, MIDY = (LOW + HIGH) / 2, BALL = 34, LIVES = 3, RELOAD = .45, RANGE = 105, SEE = 190;
  const COLS = ['#ffd23f', '#ffffff', '#7ff5ff', '#ff8fc0'];
  const data = () => { const D = G.save.hop || (G.save.hop = { stars: {}, ease: .3, met: {}, mul: G.save.smash?.mul }); return D; };

  let S, cam, root, T, R, ui$, beat = 0, beatT = 0, popT, paused = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new V3(), SC = new V3(), C = new THREE.Color(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  const el$ = id => ui$.querySelector('#' + id), calm = () => G.save.set.calm, buzz = ms => { try { navigator.vibrate?.(ms); } catch (e) { } };
  const NOTES = [0, 2, 4, 7, 9], note = n => 261.6 * Math.pow(2, (NOTES[n % 5] + 12 * Math.min(2, Math.floor(n / 5))) / 12);

  // ---------- Building the sky (once) ----------
  function shipModel() {
    const g = new THREE.Group(), b = new Build(), col = SHIRTS[G.save.look.shirt], q = Math.PI / 2;
    b.cyl(1.25, 1.05, 4.2, 18, '#ffffff', 0, .7, 0, { rx: q }).cone(1.25, 2.1, 18, col, 0, .7, 3.15, { rx: q }).cyl(1.29, 1.29, .4, 18, col, 0, .7, 1.7, { rx: q }).cyl(.95, 1.25, .8, 16, '#4a5068', 0, .7, -2.4, { rx: -q });
    for (const s of [-1, 1]) b.box(2.7, .2, 1.7, col, s * 2.1, .5, -.9, { ry: s * .32 }).cyl(.36, .42, 2, 12, '#ffffff', s * 3.25, .55, -1, { rx: q }).cone(.36, .8, 12, '#ffd23f', s * 3.25, .55, .4, { rx: q });
    for (const s of [-1, 1]) b.box(.18, 1.1, 1.2, col, s * 1, 1.75, -1.9, { rx: -.35, rz: -s * .5 }); b.cyl(.95, 1.02, .22, 18, '#ffd23f', 0, 1.78, .25); g.add(b.mesh(G.mats.own, false)); return g;
  }
  function planetModel(p, r = 60) {
    const g = new THREE.Group(), b = new Build(), rnd = rng(p.n.length * 7 + p.n.charCodeAt(0)); b.ball(1, 4, p.c[0], 0, 0, 0, { jitter: .06 });
    for (let i = 0; i < 26; i++) { const y = rnd() * 2 - 1, a = rnd() * TAU, k = Math.sqrt(1 - y * y), s = .1 + rnd() * .2; b.ball(s, 2, p.c[1], Math.cos(a) * k * (1 - s * .55), y * (1 - s * .55), Math.sin(a) * k * (1 - s * .55), { jitter: .08 }); }
    g.add(new THREE.Mesh(b.geo(), T.flat)); if (p.ring) { const m = new THREE.Mesh(new THREE.RingGeometry(1.35, 2, 64), new THREE.MeshBasicMaterial({ color: p.ring, side: THREE.DoubleSide, transparent: true, opacity: .75, fog: false })); m.rotation.set(-1.15, .3, 0); g.add(m); } g.scale.setScalar(r); return g;
  }
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, HIDE); root.add(m); return m; };
  function build() {
    S = new THREE.Scene(); root = new THREE.Group(); root.position.x = X0; S.add(root); cam = new THREE.PerspectiveCamera(66, 1, .3, 2600); root.add(cam); T = {};
    S.add(new THREE.HemisphereLight(0xffffff, 0x8f86d8, 2.2)); const sun = new THREE.DirectionalLight(0xfff4e0, 2.6); sun.position.set(X0 - 40, 70, -60); sun.target.position.set(X0, 0, 0); S.add(sun, sun.target);
    T.flat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false });
    const sm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(PLANETS[0].sky[0]) }, b: { value: new THREE.Color(PLANETS[0].sky[1]) } }, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; uniform vec3 a; uniform vec3 b; void main(){ float k=smoothstep(-.55,.45,p.y+sin(p.x*3.)*.12+sin(p.z*5.+p.x*4.)*.05); gl_FragColor=vec4(mix(b,a,k),1.); #include <colorspace_fragment>\n }' });
    sm.fragmentShader = sm.fragmentShader.replace(' #include', '\n#include'); T.sky = new THREE.Mesh(new THREE.SphereGeometry(2200, 32, 20), sm); T.sky.renderOrder = -2; root.add(T.sky);
    const sp = [], sc = [], tint = ['#ffffff', '#ffe9b0', '#bfe4ff', '#ffc9e6'], rn = rng(5); for (let i = 0; i < 900; i++) { const y = rn() * 2 - 1, a = rn() * TAU, k = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * k * 1900, y * 1900, Math.sin(a) * k * 1900); C.set(tint[i % 4]).multiplyScalar(.5 + rn() * .5); sc.push(C.r, C.g, C.b); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); T.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true })); T.stars.frustumCulled = false; root.add(T.stars);
    // Bits that rush past, so he can feel the speed
    T.dust = inst(new THREE.BoxGeometry(.16, .16, 3.4), new THREE.MeshBasicMaterial({ color: '#dfe6ff', transparent: true, opacity: .55, depthWrite: false }), 60); T.dz = Array.from({ length: 60 }, (_, i) => { const a = hash2(i, 1) * TAU, r = 24 + hash2(i, 2) * 46; return { x: Math.cos(a) * r, y: MIDY + Math.sin(a) * r, z: i * 7 }; });
    const far = new Build(); far.ball(1, 1, '#ffffff', 0, 0, 0, { jitter: .25 }); T.side = inst(far.geo(), T.flat.clone(), 34); T.sz = Array.from({ length: 34 }, (_, i) => { const a = hash2(i, 7) * TAU, r = 48 + hash2(i, 8) * 110; return { x: Math.cos(a) * r * 1.3, y: MIDY + Math.sin(a) * r * .8, z: i * 24, s: 2.5 + hash2(i, 9) * 8 }; });
    // Coins, rocks, crystals and sparks are each drawn in one go
    const cb = new Build(); cb.cyl(1.15, 1.15, .3, 20, '#ffc21f', 0, 0, 0, { rx: Math.PI / 2 }).cyl(.88, .88, .38, 20, '#ffe27a', 0, 0, 0, { rx: Math.PI / 2 }); for (const s of [-1, 1]) cb.box(.17, .5, .06, '#d98a10', 0, -.24, s * .2).box(.17, .56, .06, '#d98a10', -.17, .22, s * .2, { rz: .6 }).box(.17, .56, .06, '#d98a10', .17, .22, s * .2, { rz: -.6 }); T.coin = inst(cb.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#6a4300', fog: false }), 60);
    const rb = new Build(); rb.ball(1, 1, '#a99cc4', 0, 0, 0, { jitter: .3 }); const rp = rnd3(3); for (let i = 0; i < 6; i++) { const d = rp(); rb.ball(.3, 1, '#7d6fa3', d[0] * .82, d[1] * .82, d[2] * .82); } T.rock = inst(rb.geo(), T.flat, 40);
    const gb = new Build(); gb.cone(.62, 1.7, 5, '#ffffff', 0, .85, 0, { jitter: .2 }).cone(.62, 1.7, 5, '#dff6ff', 0, -.85, 0, { rx: Math.PI, jitter: .2 }); T.gem = inst(gb.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#1c5a66' }), 480);
    const bit = new Build(); bit.ball(.5, 0, '#ffffff', 0, 0, 0); T.bits = inst(bit.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 200); T.b = Array.from({ length: 200 }, () => ({ l: 0 })); T.bi = 0; for (let i = 0; i < 200; i++) T.bits.setColorAt(i, C.set('#fff'));
    const pool = (n, make) => Array.from({ length: n }, (_, i) => { const g = make(i); g.visible = false; root.add(g); return g; }), hm = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true, opacity: o, toneMapped: false });
    T.pool = {
      ring: pool(4, () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(5.6, .55, 10, 44), hm('#ffd23f')), new THREE.Mesh(new THREE.TorusGeometry(5.6, 1.3, 8, 44), hm('#ffd23f', .22))); return g; }),
      pal: pool(3, i => { const g = new THREE.Group(), w = G.makePerson({ mat: G.mats.own, skin: SKINS[(i * 2 + 1) % SKINS.length], hair: HAIRC[(i + 2) % HAIRC.length], shirt: '#ffffff', pants: '#e6eaf5', shoe: ['#ff8a2a', '#2f6bff', '#e8313a'][i], style: i % 4 }), h = new THREE.Mesh(new THREE.SphereGeometry(.62, 20, 14), new THREE.MeshPhongMaterial({ color: '#bfeaff', transparent: true, opacity: .32, shininess: 120, depthWrite: false })), b = new Build(); b.rbox(.62, .7, .3, .08, ['#ff8a2a', '#2f6bff', '#e8313a'][i], 0, .95, -.34); w.pose = 'help'; h.position.y = 1.62; w.g.add(h, b.mesh(G.mats.own, false)); w.g.position.y = -2.4; w.g.scale.setScalar(2.4); w.g.rotation.y = Math.PI; const gl = new THREE.Mesh(new THREE.TorusGeometry(4.2, .22, 8, 40), hm('#3dff8a', .9)); g.add(w.g, gl); g.man = w; return g; }),
      num: pool(6, () => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false })); g.cx = cv.getContext('2d'); g.scale.setScalar(9.5); return g; }),
    };
    T.shots = pool(6, () => { const g = new THREE.Group(), b = new Build(); b.ball(.8, 0, '#ffffff', 0, 0, 0).ball(.8, 0, '#fff3b0', 0, 0, 0, { rx: .8, ry: .8 }); g.add(new THREE.Mesh(b.geo(), hm('#fff2a0')), new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), hm('#7ff5ff', .4))); return g; });
    T.boss = bossModel(); T.boss.visible = false; root.add(T.boss);
    const ring = (r, w, c) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 36), hm(c)); m.material.depthTest = false; m.renderOrder = 9; m.visible = false; root.add(m); return m; }; T.mark = ring(3.6, .32, '#ff4d6a'); T.next = ring(3.4, .24, '#ffffff');
    T.shield = new THREE.Mesh(new THREE.SphereGeometry(4.6, 20, 14), hm('#7ff5ff', .3)); T.shield.material.depthWrite = false; root.add(T.shield);
    T.fl = [[-3.25, .55, -2.6, .7], [3.25, .55, -2.6, .7], [0, .7, -3.9, 1.25]].map(([x, y, z, s]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(.5 * s, 2.6 * s, 10), hm('#7ff5ff', .9)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.s = s; return m; }); T.ride = new THREE.Group(); root.add(T.ride);
  }
  const rnd3 = seed => { const r = rng(seed); return () => { const y = r() * 2 - 1, a = r() * TAU, k = Math.sqrt(1 - y * y); return [Math.cos(a) * k, y, Math.sin(a) * k]; }; };
  // Grumble: a big rock who throws rocks. He is grumpy, not scary, and he waves at the end.
  function bossModel() {
    const g = new THREE.Group(), b = new Build(); b.ball(9, 2, '#8f7fc0', 0, 0, 0, { jitter: .22, sy: .92 }); const rp = rnd3(9); for (let i = 0; i < 12; i++) { const d = rp(); if (d[2] < -.45) continue; b.ball(2.2, 1, '#6f5fa3', d[0] * 7.6, d[1] * 7, d[2] * 7.6); } for (const s of [-1, 1]) b.ball(2.3, 2, '#ffffff', s * 3.2, 1.8, -7.6).ball(1.05, 1, '#1a1440', s * 2.9, 1.6, -9.5); g.add(b.mesh(G.mats.own, false));
    const part = (x, y, z, f) => { const h = new THREE.Group(), q = new Build(); f(q); h.add(q.mesh(G.mats.own, false)); h.position.set(x, y, z); g.add(h); return h; };
    g.brow = [-1, 1].map(s => part(s * 3.2, 4.4, -8.2, q => q.rbox(4, .9, 1, .2, '#4b3d7a', 0, 0, 0))); g.mouth = part(0, -3.4, -8.4, q => q.rbox(4.6, 1.5, .8, .5, '#3a1a4a', 0, 0, 0).rbox(.9, .7, .4, .1, '#ffffff', -1.1, .5, -.35).rbox(.9, .7, .4, .1, '#ffffff', 1.1, .5, -.35)); g.arm = [-1, 1].map(s => part(s * 10.5, -1, -1, q => q.ball(2.7, 1, '#8f7fc0', 0, 0, 0, { jitter: .25 }))); return g;
  }
  function setRide() {
    const g = T.ride; g.clear(); const L = G.save.look; g.add(shipModel(), ...T.fl); const w = T.yo = G.makePerson({ mat: G.mats.own, skin: SKINS[L.skin], hair: HAIRC[L.hair], shirt: SHIRTS[L.shirt], style: L.style, cap: SHIRTS[(L.shirt + 1) % 6] }); w.pose = 'sit'; w.g.position.set(0, 1.45, .2); w.g.scale.setScalar(1.25); g.add(w.g);
    const d = new THREE.Mesh(new THREE.SphereGeometry(1.15, 22, 14), new THREE.MeshPhongMaterial({ color: '#bfeaff', transparent: true, opacity: .24, shininess: 130, depthWrite: false })); d.position.set(0, 2.75, .3); d.scale.set(1.12, 1.3, 1.12); g.scale.setScalar(.84); d.renderOrder = 3; g.add(d);
  }

  // ---------- The control pad ----------
  // The ball on the pad and the ship in the sky always match: ball at the top left, ship at the top left.
  const stick = { id: null, fx: 0, fy: 0, ox: 0, oy: 0, x: 0, y: 0, far: false, px: 5 };
  function stickSize() { const land = innerWidth > innerHeight; stick.px = land ? clamp((innerHeight - 190 - 2 * BALL) / (HIGH - LOW), 4.4, 5.4) : clamp((innerWidth * .64 - 2 * BALL) / (2 * SIDE), 4.4, 6.2); const e = el$('hopstick'); e.style.width = 2 * SIDE * stick.px + 2 * BALL + 'px'; e.style.height = (HIGH - LOW) * stick.px + 2 * BALL + 'px'; }
  function stickMove(dt = 0) {
    const K = stick, mx = SIDE * K.px, my = (HIGH - LOW) / 2 * K.px; if (K.id !== null) { if (K.far && dt) { const k = Math.exp(-16 * dt); K.ox *= k; K.oy *= k; } K.x = clamp(K.fx - K.ox, -mx, mx); K.y = clamp(K.fy - K.oy, -my, my); }
    if (R.auto) return; R.tx = -K.x / K.px; R.ty = MIDY - K.y / K.px; el$('hopball').style.transform = `translate(${K.x}px,${K.y}px)`;
  }
  // A soft spring with no bounce and a top speed: the ship glides to the ball. It runs in real time, even in slow motion.
  function steer(dt) { const w = 12, top = 38, e = Math.exp(-w * dt); for (const [p, v, t] of [['x', 'vx', R.tx], ['y', 'vy', R.ty]]) { const d = clamp(R[p] - t, -2 * top / w, 2 * top / w), g = R[p] - d, q = (R[v] + w * d) * dt; R[v] = (R[v] - w * q) * e; R[p] = g + (d + q) * e; } }

  // ---------- Laying out a flight ----------
  // hard: 0 to 1. It comes from the planet and from how he has been doing (ease goes up after great flights and down after hits).
  function layout(p) {
    const D = data(), hard = clamp(p.k * .55 + D.ease * .6, 0, 1), O = [], put = (k, x, y, z, more) => { const o = { k, x, y, z, x0: x, y0: y, ph: Math.random() * 9, ...more }; O.push(o); return o; }, side = () => Math.random() < .5 ? -1 : 1; let z = 100, x = 0, y = MIDY, len;
    const to = (step, wide = 1) => { const s = step; x = clamp(x + (Math.random() - .5) * 2 * s + (Math.abs(x) > 9 ? -Math.sign(x) * s * .5 : 0), -14 * wide, 14 * wide); y = clamp(y + (Math.random() - .5) * 1.5 * s + (y > 20 ? -s * .4 : y < 8 ? s * .4 : 0), 6, 22); };
    if (p.kind === 'trail') { // gold ribbons, each with its own shape
      const shapes = [t => [Math.sin(t * TAU) * 11, MIDY], t => [Math.sin(t * TAU) * 7, MIDY + (1 - Math.cos(t * TAU)) * 4 - 4], t => [(Math.abs((t * 2) % 2 - 1) - .5) * 22, 9 + t * 10], t => [Math.sin(t * Math.PI) * 12, 20 - t * 12], t => [Math.cos(t * TAU * 1.5) * 8 * t, MIDY + Math.sin(t * TAU * 1.5) * 7 * t], t => [0, MIDY - Math.sin(t * TAU) * 8]];
      let last = -1; for (let i = 0; i < 9; i++) { let s; do s = Math.floor(Math.random() * shapes.length); while (s === last); last = s; const m = side(), n = 11; for (let j = 0; j < n; j++) { const [a, b] = shapes[s](j / (n - 1)); put('coin', a * m * (.75 + hard * .25), b, z + j * 9.5, { main: 1 }); } z += n * 9.5 + 34; if (hard > .5 && i % 2) put('rock', side() * (5 + Math.random() * 6), 8 + Math.random() * 12, z - 20, { s: 2.4 }); }
    }
    if (p.kind === 'rings') for (let i = 0; i < 17; i++) { const ox = x, oy = y; to(8 + hard * 6); for (let j = 1; j < 4; j++) put('coin', lerp(ox, x, sstep(0, 1, j / 4)), lerp(oy, y, sstep(0, 1, j / 4)), z - 68 + j * 17); put('ring', x, y, z, { main: 1, sway: p.k && i > 3 ? 2 + hard * 4 : 0, up: i % 2 }); z += 68; }
    if (p.kind === 'rocks') for (let i = 0; i < 24; i++) { to(7 + hard * 4); if (i % 4 === 3) for (let j = 0; j < 4; j++) put('coin', x, y, z - 14 + j * 8); else { put('rock', x, y, z, { s: 2.6 + Math.random() * .8, main: 1, drift: i > 6 ? hard * 3 : 0 }); if (Math.random() < hard * .9) put('rock', clamp(x + side() * (8 + Math.random() * 5), -16, 16), clamp(y + (Math.random() - .5) * 12, 5, 23), z + 10, { s: 2.2 + Math.random() }); } z += 46 - hard * 6; }
    if (p.kind === 'rescue') for (let i = 0; i < 8; i++) { const ox = x, oy = y; to(11, 1.05); for (let j = 1; j < 5; j++) put('coin', lerp(ox, x, sstep(0, 1, j / 5)), lerp(oy, y, sstep(0, 1, j / 5)), z - 118 + j * 23); put('pal', x, y, z, { main: 1, sway: p.k * 3 }); if (i > 1) for (let j = 0; j < 1 + Math.round(hard * 1.4); j++) put('rock', clamp((x + ox) / 2 + side() * (j ? 9 : 2 + (1 - hard) * 6), -16, 16), clamp((y + oy) / 2 + (Math.random() - .5) * 8, 5, 23), z - 62 + j * 9, { s: 2.6 }); z += 122; }
    if (p.kind === 'gates') for (let i = 0; i < 14; i++) { const ox = x, oy = y; to(9 + hard * 5, .85); for (let j = 1; j < 4; j++) put('coin', lerp(ox, x, sstep(0, 1, j / 4)), lerp(oy, y, sstep(0, 1, j / 4)), z - 82 + j * 21); put('gate', x, y, z, { main: 1, r: 9.2 - hard * 2.4 - Math.min(1, i / 8) * .6, sway: p.k && i > 3 ? 2 + hard * 4 : 0 }); z += 84; }
    if (p.kind === 'count') { const used = new Set(); for (let i = 0; i < 8; i++) { const q = ask(used), L = shuffle([q.ok, ...shuffle(q.picks.filter(v => v !== q.ok)).slice(0, 2)]); q.i = i; for (let j = 0; j < 3; j++) put('num', (j - 1) * -11, MIDY + (j === 1 ? 2.5 : -1.5), z + 70, { v: L[j], q, main: L[j] === q.ok ? 1 : 0 }); z += 150; } }
    len = p.kind === 'boss' ? 1e9 : z + 30; O.sort((a, b) => a.z - b.z); return { O, len, hard };
  }

  // ---------- One flight ----------
  function reset(i, auto) {
    const p = PLANETS[i], L = layout(p); R = { i, p, K: KINDS[p.kind], st: 'fly', auto, t: 0, x: 0, y: MIDY, z: 0, vx: 0, vy: 0, tx: 0, ty: MIDY, v: 30, lives: LIVES, coins: 0, hits: 0, got: 0, run: 0, load: 0, safe: 2, shake: 0, roll: 0, pitch: 0, slow: 0, slowT: 0, moved: 0, n: 0, fills: 0, ...L }; R.all = R.O.filter(o => o.main).length; if (stick.id === null) stick.x = stick.y = 0;
    if (p.kind === 'boss') { const hp = p.k ? 12 : 8; R.B = { hp, max: hp, x: 0, y: 16, t: 2.4, hurt: 0, z: 0 }; R.all = hp; }
    T.b.forEach(d => d.l = 0); T.shots.forEach(g => { g.q = null; g.visible = false; }); for (const k in T.pool) T.pool[k].forEach(g => { g.o = null; g.visible = false; }); T.boss.visible = !!R.B; if (T.planet) root.remove(T.planet); T.planet = planetModel(p); T.planet.position.set(0, 10, R.B ? 700 : R.len + 170); root.add(T.planet); T.ride.scale.setScalar(.84); T.yo.pose = 'sit';
    if (auto) return; for (const k of ['hopmap', 'hopend', 'hophint', 'hoppop', 'hoptip', 'hopquiz', 'hopask']) el$(k).classList.remove('on'); ui$.classList.add('fly'); ui$.classList.toggle('blast', !!R.K.blast); stickSize(); stickMove(); hud(); view(true); if (!data().stick) el$('hophint').classList.add('on');
    pop(p.n.toUpperCase()); G.sfx('glide'); G.later2(1.1, () => { if (R.p === p) { pop(R.K.say); G.speak(R.K.say); } });
  }
  function coin(n, o) { R.coins += n; if (R.auto) return; if (o) burst(o.x, o.y, o.z, 5, .6, ['#ffd23f', '#fff3b0']); hud(true); }
  const chime = () => { const n = R.run++ % 15; if (R.auto) return; tone(note(n), .22, 'triangle', 0, .15); tone(note(n) * 2, .12, 'sine', .03, .05); buzz(8); };
  function oops(o) { // bumped into something
    if (R.safe > 0 || R.st !== 'fly') return; R.lives--; R.hits++; R.run = 0; R.safe = 2; R.shake = .7; if (!R.auto) { burst(R.x, R.y + 1, R.z + 2, 16, 1, ['#ff8a5c', '#ffffff']); tone(300, .3, 'triangle', 0, .13, 150); hiss(.2, .16, 500, 0, 'lowpass'); buzz(35); } hud(); if (R.lives <= 0) { if (R.auto) { R.fills++; R.lives = 2; return; } quiz(); }
  }
  const pal$ = { ring: '💫', pal: '👩‍🚀', gate: '💎' };
  function got(o) { R.got += o.main ? 1 : 0; chime(); }
  function hitThing(o) {
    if (o.k === 'coin') { o.dead = true; if (o.main) R.got++; chime(); coin(1, o); return; }
    if (o.k === 'ring') { o.done = 1; got(o); coin(2, o); R.boost = 1; if (!R.auto) hiss(.35, .1, 2400); return; }
    if (o.k === 'pal') { o.dead = true; got(o); coin(5, o); if (!R.auto) { pop('SAVED!'); G.sfx('right'); G.speak(pick(['Thank you!', 'You saved me!', 'Woo hoo!'])); } return; }
    if (o.k === 'num') { const q = o.q; q.done = 1; R.O.forEach(k => { if (k.q === q && k !== o) k.dead = true; }); const ok = o.v === q.ok; o.dead = true; if (ok) { got(o); coin(5, o); if (!R.auto) { G.sfx('right'); G.speak(G.silly()); } } else if (!R.auto) { G.sfx('wrong'); G.speak(`${q.a} times ${q.b} is ${q.ok}.`); } if (!R.auto) { graded(q, ok); q.show = 2; q.right = ok; askShow(); } return; }
    if (o.k === 'rock') { o.dead = true; oops(o); if (!R.auto) burst(o.x, o.y, o.z, 12, 1, ['#a99cc4', '#7d6fa3']); }
  }
  // The button: one tap sends a star to the nearest rock ahead of the ship.
  const target = () => { let b = null, s = 1e9; for (const o of R.O) { if (o.z > R.z + RANGE) break; if (o.k !== 'rock' || o.dead || o.aimed || o.ret || o.z < R.z + 3) continue; const v = o.z - R.z + (Math.abs(o.x - R.x) > 9 ? 45 : 0); if (v < s) { s = v; b = o; } } return b; };
  function shoot() {
    if (R.st !== 'fly' || R.load > 0 || !R.K.blast) return; const g = T.shots.find(g => !g.q); if (!g) return; const o = target(); if (o) { o.aimed = true; if (R.slowT > 0) R.slowT = .1; } R.load = RELOAD; g.q = { o, x: R.x, y: R.y + .8, z: R.z + 4, t: 0 }; g.visible = true; if (R.auto) return; tone(620, .16, 'square', 0, .05, 1400); buzz(12);
  }
  function shotsMove(dt) {
    R.load = Math.max(0, R.load - dt); for (const g of T.shots) { const q = g.q; if (!q) continue; q.t += dt; const step = (R.v + 110) * dt, o = q.o && !q.o.dead ? q.o : null; if (!o) { q.z += step; if (q.t > .9) { g.q = null; g.visible = false; } continue; } const left = o.z - q.z, k = left <= step ? 1 : step / left; q.x += (o.x - q.x) * k; q.y += (o.y - q.y) * k; q.z += left * k; if (k < 1) continue; g.q = null; g.visible = false; if (!R.auto) { burst(o.x, o.y, o.z, 14, 1, ['#a99cc4', '#ffd23f', '#ffffff']); hiss(.14, .18, 1500); } if (o.boss) { o.ret = .001; o.from = [o.x, o.y, o.z - R.z]; chime(); } else { o.dead = true; got(o); coin(2, o); } }
  }
  function bossTick(dt) {
    const B = R.B, k = R.p.k; B.z = R.z + 74; B.hurt = Math.max(0, B.hurt - dt); if (B.hp <= 0) { if (R.len > 1e8) { R.len = R.z + 190; T.planet.position.z = R.z + 700; if (!R.auto) { pop('YOU DID IT!'); G.sfx('win'); G.speak('Okay, okay! You win! Let us be friends!'); } for (let i = 0; i < 25; i++) R.O.push({ k: 'coin', x: Math.sin(i * .7) * 9, y: MIDY + Math.cos(i * .7) * 5, z: R.z + 60 + i * 5, x0: 0, ph: i }); } B.away = Math.min(1, (B.away || 0) + dt / 3); return; }
    B.x = Math.sin(R.t * (.55 + k * .25)) * 11; B.y = 16 + Math.sin(R.t * .9) * 2; B.t -= dt; if (B.t > 0) return; const n = k && B.hp < 8 && Math.random() < .5 ? 2 : 1; B.t = lerp(2.5, 1.5, R.hard) + (n - 1) * .8; B.wind = .4;
    for (let i = 0; i < n; i++) R.O.push({ k: 'rock', boss: 1, x: B.x + (i ? 6 : 0), y: B.y - 1, z: B.z - 8, x0: 0, s: 2.7, ph: Math.random() * 9, tx: clamp(R.x + (i ? 9 * (R.x > 0 ? -1 : 1) : 0), -16, 16), ty: R.y + 1, rv: lerp(20, 30, R.hard) }); R.O.sort((a, b) => a.z - b.z); if (!R.auto) { tone(170, .25, 'triangle', 0, .12, 90); }
  }
  function sim(dt, real = dt) {
    R.t += dt; if (R.st === 'land') { R.v = damp(R.v, 90, 1.5, dt); R.z += R.v * dt; R.x = damp(R.x, 0, 2, dt); R.y = damp(R.y, 10, 2, dt); T.ride.scale.setScalar(.84 * Math.max(.05, 1 - R.t / 2.1)); if (R.t > 2.1) finish(true); return; }
    if (R.st !== 'fly') { R.v = damp(R.v, 0, 3, dt); R.z += R.v * dt; return; }
    steer(real); R.safe = Math.max(0, R.safe - dt); R.boost = Math.max(0, (R.boost || 0) - dt * .9); // a steady speed all the way, with a small push after each ring
    R.v = damp(R.v, lerp(27, 40, R.hard) * (R.p.kind === 'count' ? .85 : 1) + R.boost * 7, 2.5, dt); R.z += R.v * dt; shotsMove(dt); if (R.B) bossTick(dt);
    for (const o of R.O) {
      if (o.dead) continue; const dz = o.z - R.z; if (dz > SEE && !o.boss) break;
      if (o.ret) { o.ret += dt * 1.7; const k = Math.min(1, o.ret), B = R.B; o.x = lerp(o.from[0], B.x, k); o.y = lerp(o.from[1], B.y, k); o.z = R.z + lerp(o.from[2], 70, k); if (k >= 1) { o.dead = true; B.hp--; R.got++; B.hurt = .6; coin(3); if (!R.auto) { burst(B.x, B.y, B.z - 9, 22, 1.4, ['#a99cc4', '#ffd23f', '#ffffff']); hiss(.3, .25, 500, 0, 'lowpass'); tone(190, .3, 'square', 0, .05, 110); R.shake = .3; hud(); } } continue; }
      if (o.boss) { const f = clamp(1 - (o.z - R.z) / 66, 0, 1), k = 1 - Math.exp(-2.2 * dt * (1 + f)); o.z += (R.v - o.rv) * dt; o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; }
      if (o.sway && !o.done) { const a = Math.sin(R.t * 1.1 + o.ph) * o.sway; if (o.up) o.y = clamp(o.y0 + a, 6, 22); else o.x = clamp(o.x0 + a, -14, 14); } if (o.drift) o.x = o.x0 + Math.sin(R.t * .9 + o.ph) * o.drift;
      if (dz < -16) { o.dead = true; continue; } if (o.done || dz > 46 || dz < -3) continue; const dx = o.x - R.x, dy = o.y - R.y - 1, near = Math.abs(dz) < 2 + R.v * dt, d = Math.hypot(dx, dy);
      if ((o.k === 'coin' || o.k === 'pal') && dz < 24 && d < 6.5) { const f = Math.min(1, 6 * dt); o.x -= dx * f; o.y -= dy * f; o.x0 = o.x; }
      if (!near) continue; if (o.k === 'gate') { o.done = 1; if (d < o.r - .6) { got(o); coin(2, o); } else oops(o); } else if (d < { coin: 4.2, pal: 5.4, ring: 6.4, num: 5.4, rock: 2.1 + (o.s || 0) * .75 }[o.k]) hitThing(o);
    }
    if (R.p.kind === 'count') { const n = R.O.find(o => o.k === 'num' && !o.dead && !o.q.done && o.z > R.z - 2); if (n && n.q !== R.q && n.z - R.z < 178) { R.q = n.q; askShow(); if (!R.auto) G.speak(`${n.q.a} times ${n.q.b}`); } }
    if (R.O.length > 30 && R.O[0].dead) R.O = R.O.filter(o => !o.dead); if (R.z > R.len) { R.st = 'land'; R.t = 0; if (!R.auto) { ui$.classList.remove('fly'); el$('hopask').classList.remove('on'); el$('hophint').classList.remove('on'); T.yo.pose = 'sit'; pop('LANDING!'); G.sfx('glide'); } }
  }
  function askShow() { G.voicePre('math'); if (R.auto || !R.q) return; const q = R.q, e = el$('hopask'); e.innerHTML = q.done ? `${q.a} × ${q.b} = <b class="${q.right ? 'ok' : ''}">${q.ok}</b>` : `${q.a} × ${q.b} = <b>?</b>`; e.classList.add('on'); }

  // ---------- Drawing ----------
  function burst(x, y, z, n, pw = 1, cols = COLS) { for (let i = 0; i < n; i++) { const d = T.b[T.bi], a = Math.random() * TAU, s = (4 + Math.random() * 11) * pw; d.l = d.L = .5 + Math.random() * .5; d.x = x; d.y = y; d.z = z; d.vx = Math.cos(a) * s; d.vy = Math.sin(a) * s; d.vz = R.v * (.6 + Math.random() * .5); d.s = .6 + Math.random() * .7; T.bits.setColorAt(T.bi, C.set(pick(cols))); T.bi = (T.bi + 1) % 200; } T.bits.instanceColor.needsUpdate = true; }
  function numDraw(g, o) { const c = g.cx; c.clearRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = '#5b3fd6'; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = FONT(o.v > 99 ? 46 : 60, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.v, 64, 68); g.material.map.needsUpdate = true; }
  function view(snap, dt = .016) {
    const t = performance.now() / 1000, W = M, tall = innerHeight > innerWidth, fly = R.st === 'fly'; let nc = 0, nr = 0, ng = 0; for (const k in T.pool) for (const g of T.pool[k]) if (g.o && g.o.dead) { g.o = null; g.visible = false; }
    for (const o of R.O) {
      if (o.dead) continue; const dz = o.z - R.z; if (dz > SEE + 10) { if (o.boss) continue; break; } const far = clamp((SEE - dz) / 25, .01, 1);
      if (o.k === 'coin') { if (nc < 60) T.coin.setMatrixAt(nc++, W.compose(P3.set(o.x, o.y + Math.sin(t * 3 + o.z * .1) * .25, o.z), Q.setFromEuler(E.set(0, t * 2.6 + o.z * .06, 0)), SC.setScalar(far * 1.12))); continue; }
      if (o.k === 'rock') { if (nr < 40) T.rock.setMatrixAt(nr++, W.compose(P3.set(o.x, o.y, o.z), Q.setFromEuler(E.set(t * .7 + o.ph, t * .5 + o.ph, 0)), SC.setScalar(o.s * far))); continue; }
      if (o.k === 'gate') { if (dz < -4 && !tall) continue; for (let a = 0; a < 3 && ng < 470; a++) { const rad = o.r + 1.6 + a * 3.1, n = Math.round(rad * 1.75); for (let i = 0; i < n && ng < 480; i++) { const b = i / n * TAU + a * .3; T.gem.setMatrixAt(ng++, W.compose(P3.set(o.x + Math.cos(b) * rad, o.y + Math.sin(b) * rad, o.z + a * 1.2), Q.setFromEuler(E.set(0, i, b - Math.PI / 2)), SC.set(1.5 * far, (1.25 + hash2(i, a) * .7) * far, 1.5 * far))); } } continue; }
      let g = T.pool[o.k].find(g => g.o === o); if (!g) { g = T.pool[o.k].find(g => !g.o); if (!g) continue; g.o = o; g.visible = true; if (o.k === 'num') numDraw(g, o); } g.position.set(o.x, o.y, o.z);
      if (o.k === 'num') g.scale.setScalar(9.5 * far); else g.scale.setScalar(far * (o.done ? 1 + (R.z - o.z + 3) * .03 : 1)); if (o.k === 'ring') { const c = o.done ? '#3dff8a' : '#ffd23f'; g.children.forEach(m => m.material.color.set(c)); g.rotation.z = t * .6; } if (g.man) { G.animPerson(g.man, dt); g.man.g.rotation.z = Math.sin(t * 1.4 + o.ph) * .25; }
    }
    T.coin.count = nc; T.rock.count = nr; T.gem.count = ng; T.coin.instanceMatrix.needsUpdate = T.rock.instanceMatrix.needsUpdate = T.gem.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 200; i++) { const d = T.b[i]; if (d.l <= 0) { if (!d.off) { T.bits.setMatrixAt(i, HIDE); d.off = 1; } continue; } d.off = 0; d.l -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; T.bits.setMatrixAt(i, M.compose(P3.set(d.x, d.y, d.z), Q.identity(), SC.setScalar(Math.max(.001, d.s * d.l / d.L)))); } T.bits.instanceMatrix.needsUpdate = true;
    for (const g of T.shots) if (g.q) { g.position.set(g.q.x, g.q.y, g.q.z); g.rotation.set(g.q.t * 9, g.q.t * 12, 0); }
    const b = fly && R.K.blast ? target() : null; T.mark.visible = !!b; if (b) { T.mark.position.set(b.x, b.y, b.z - .5); T.mark.scale.setScalar(1 + Math.sin(t * 9) * .1); } if (ui$) { const z = el$('hopzap'); z.classList.toggle('hot', !!b && R.load <= 0); z.style.setProperty('--c', (1 - Math.min(1, R.load / RELOAD)).toFixed(2)); }
    // The next good thing gets a ring. It turns green when he is lined up.
    let nx = null; if (fly) for (const o of R.O) if (!o.dead && !o.done && (o.k === 'pal' || o.k === 'gate') && o.z > R.z + 5) { nx = o.z < R.z + 110 ? o : null; break; } T.next.visible = !!nx; if (nx) { T.next.position.set(R.x, R.y + 1, nx.z - .8); T.next.scale.setScalar(.55); T.next.material.color.set(Math.hypot(nx.x - R.x, nx.y - R.y - 1) < (nx.r ? nx.r - 1 : 4.5) ? '#3dff8a' : '#ffffff'); }
    const u = T.sky.material.uniforms, k = snap ? 1 : 1 - Math.exp(-2.5 * dt); u.a.value.lerp(C.set(R.p.sky[0]), k); u.b.value.lerp(C.set(R.p.sky[1]), k); T.side.material.color.set(R.p.sky[1]).lerp(C.set('#ffffff'), .25); T.sky.position.z = T.stars.position.z = R.z; if (R.B && R.len > 1e8) T.planet.position.z = R.z + 700; else if (R.st !== 'map') T.planet.position.z = damp(T.planet.position.z, R.len + 170, 1.2, dt); T.planet.rotation.y = t * .05;
    T.dz.forEach((h, i) => { while (h.z < R.z - 30) h.z += 420; while (h.z > R.z + 390) h.z -= 420; T.dust.setMatrixAt(i, M.makeTranslation(h.x, h.y, h.z)); }); T.sz.forEach((h, i) => { while (h.z < R.z - 40) h.z += 816; while (h.z > R.z + 776) h.z -= 816; const s = h.s * clamp((R.z + 776 - h.z) / 120, .01, 1); T.side.setMatrixAt(i, M.compose(P3.set(h.x, h.y, h.z), Q.setFromEuler(E.set(t * .1 + i, i, 0)), SC.setScalar(s))); }); T.dust.instanceMatrix.needsUpdate = T.side.instanceMatrix.needsUpdate = true;
    if (R.B) { const B = R.B, g = T.boss, a = B.away || 0; B.wind = Math.max(0, (B.wind || 0) - dt); g.visible = a < 1; g.position.set(B.x + a * 60, B.y + a * 50 + Math.sin(t * 2) * .5, (B.z || R.z + 74) + a * 90); const hurt = B.hurt > 0; g.rotation.z = hurt ? Math.sin(t * 40) * .1 : a ? Math.sin(t * 6) * .2 : Math.sin(t * 1.3) * .06; g.scale.setScalar(.85 * (1 + (hurt ? Math.sin(t * 30) * .04 : 0))); const calmB = B.hp <= 0; g.brow.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (calmB ? -.25 : hurt ? -.4 : .35); m.position.y = calmB || hurt ? 5.2 : 4.4; }); g.mouth.scale.set(calmB ? 1.2 : 1, hurt ? 2 : 1 + (B.wind || 0) * 2, 1); g.arm.forEach((m, i) => { m.position.y = calmB ? 4 + Math.sin(t * 9 + i) * 3 : -1 + Math.sin(t * 2 + i * 2) + (B.wind || 0) * 12; }); }
    const g = T.ride; R.pitch = damp(R.pitch, fly ? clamp(R.vy * .016, -.38, .38) : 0, 6, dt); R.roll = damp(R.roll, fly ? clamp(R.vx * .017, -.5, .5) : 0, 6, dt); g.position.set(R.x, R.y + (R.st === 'map' ? Math.sin(t * 1.5) * .4 : 0), R.z); g.rotation.set(-R.pitch, 0, R.roll, 'YXZ'); g.visible = !(R.safe > 0 && R.hits && Math.floor(t * 12) % 3 === 0); T.fl.forEach(f => f.scale.set(1, .7 + Math.random() * .6 + (R.boost || 0) * .9, 1)); T.shield.visible = fly && R.safe > 0 && R.hits > 0; if (T.shield.visible) { T.shield.position.set(R.x, R.y + 1.2, R.z); T.shield.material.opacity = .28 * Math.min(1, R.safe); } if (T.yo) G.animPerson(T.yo, dt);
    // Camera
    R.shake = Math.max(0, R.shake - dt * 1.8); const sh = calm() ? 0 : R.shake * .5; let cx = R.x * (tall ? .81 : .7), cy = tall ? R.y * .66 + 12 : R.y * .7 + 9.4, cz = R.z - (tall ? 18.5 : 19.5) - R.v * .03, lx = cx, ly = tall ? R.y * .52 + 7.6 : R.y * .7 + 3.6, lz = R.z + 16; if (R.st === 'map' || R.st === 'end') { const a = t * .25 + 2.6; cx = R.x + Math.sin(a) * 13; cz = R.z + Math.cos(a) * 13; cy = R.y + 4.5; lx = R.x; ly = R.y + 1 - (tall ? 5 : 0); lz = R.z; } if (R.st === 'land') { cz = Math.min(cz, R.len - 20); }
    const c = T.cam || (T.cam = { p: new V3(), l: new V3() }), on = fly || R.st === 'quiz', ck = snap ? 1 : 1 - Math.exp(-(on ? 7 : 3.5) * dt); c.p.x = lerp(c.p.x, cx, ck); c.p.y = lerp(c.p.y, cy, ck); if (on) { c.off = lerp(c.off ?? -20, cz - R.z, ck); c.p.z = R.z + c.off; } else { c.p.z = lerp(c.p.z, cz, ck); c.off = c.p.z - R.z; } c.l.set(lerp(c.l.x, lx, ck), lerp(c.l.y, ly, ck), on ? lz : lerp(c.l.z, lz, ck));
    cam.position.set(c.p.x + (Math.random() - .5) * sh, c.p.y + (Math.random() - .5) * sh, c.p.z); P3.copy(c.l); P3.x += X0; cam.lookAt(P3); const f = (tall ? 70 : 54) + (R.boost || 0) * 5; R.fov = snap || !R.fov ? f : damp(R.fov, f, 5, dt); cam.fov = R.fov; cam.aspect = innerWidth / innerHeight; R.lift = snap ? (tall ? .13 : 0) : damp(R.lift || 0, fly && tall ? .13 : 0, 5, dt); const wide = -(2 * SIDE * stick.px + 2 * BALL + 30) / 2; R.side = snap ? (tall ? 0 : wide) : damp(R.side || 0, fly && !tall ? wide : 0, 5, dt); cam.setViewOffset(innerWidth, innerHeight, R.side, R.lift * innerHeight, innerWidth, innerHeight); // the picture moves over to make room for the pad
  }
  let slowT = 1 / 60, evenT = 1 / 60, frames = 0; const laters = []; G.later2 = (s, f) => laters.push({ s, f, r: R });
  function frame(dt) {
    slowT = lerp(slowT, dt, .02); if (++frames > 200 && slowT > .024 && !G.eased) { G.eased = true; G.R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35)); G.resize(); } evenT = lerp(evenT, dt, .2); dt = evenT; const real = dt, D = data(); for (const l of laters.slice()) if ((l.s -= real) <= 0) { laters.splice(laters.indexOf(l), 1); if (l.r === R) l.f(); }
    // The first flight waits for him to move the ball. The first rock waits for him to tap the button.
    if (R.st === 'fly' && R.t > 1.6 && !D.stick) { R.slow += real; dt *= .16; if (R.moved > 70 || R.slow > 9) { D.stick = true; el$('hophint').classList.remove('on'); pop(R.moved > 70 ? 'THAT IS IT!' : 'GO!'); } }
    else if (R.st === 'fly' && R.K.blast && !D.met.blast) { const o = target(); if (o && o.z - R.z < 62) { D.met.blast = 1; R.slowT = 6; el$('hoptip').textContent = 'Tap the star!'; G.speak('Tap the star button to blast the rock!'); } } if (R.slowT > 0) { R.slowT -= real; dt *= .1; } el$('hoptip').classList.toggle('on', R.slowT > 0);
    stickMove(real); if (!paused && R.st !== 'map') sim(dt, real); view(false, dt); music(real); G.R.render(S, cam);
  }
  function music(dt) { if (!ac || ac.state !== 'running' || !G.save.set.music) return; beatT -= dt; if (beatT > 0) return; const fast = R.st === 'fly'; beatT += fast ? .2 : .32; if (beatT < 0) beatT = .1; const n = beat++ % 32, key = [0, 3, -4, -2][Math.floor(n / 8)], f = 110 * Math.pow(2, (key + R.i % 4 * 2) / 12); if (n % 2 === 0) tone(f, .18, 'triangle', 0, .15, 0, musicG); if (fast && n % 4 === 0) tone(90, .13, 'sine', 0, .26, 45, musicG); if (n % 2 === 1 || n % 8 === 4) tone(f * [4, 5.04, 6, 8, 6, 5.04][(n >> 1) % 6], .3, 'sine', 0, .06, 0, musicG); }

  // ---------- Words and buttons ----------
  function pop(t) { const p = el$('hoppop'); p.textContent = t; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); clearTimeout(popT); popT = setTimeout(() => p.classList.remove('on'), 1000); }
  const COIN = G.coinPic;
  function hud(hit) { if (R.auto) return; const d = el$('hopn'); d.textContent = R.coins; if (hit) { d.classList.remove('hit'); void d.offsetWidth; d.classList.add('hit'); } [...el$('hoplives').children].forEach((c, i) => c.classList.toggle('off', i >= R.lives)); }
  function bar() { const k = R.B ? 1 - R.B.hp / R.B.max : clamp(R.z / R.len, 0, 1); el$('hopbar').style.setProperty('--k', k.toFixed(3)); }
  const orb = p => `background:radial-gradient(circle at 34% 30%, #fff 0, ${p.c[0]} 26%, ${p.c[1]} 78%)`, starRow = n => [0, 1, 2].map(i => `<b class="${i < n ? 'on' : ''}">★</b>`).join('');
  const open = i => i === 0 || data().stars[i - 1] > 0;
  function map() {
    G.voicePre('space');
    const D = data(); let nx = PLANETS.findIndex((p, i) => open(i) && !D.stars[i]); R.st = 'map'; if (nx < 0) nx = 99; ui$.classList.remove('fly'); for (const k of ['hopend', 'hopask', 'hopquiz', 'hoptip', 'hophint', 'hoppop']) el$(k).classList.remove('on'); const e = el$('hopmap');
    e.innerHTML = `<div class="hoptop"><h2>STAR HOP</h2><span class="ybn">${COIN}${G.save.bucks || 0}</span></div><p>${nx === 99 ? 'You did them all! Fly any one again.' : 'Pick a planet'}</p><div class="hopgrid">${PLANETS.map((p, i) => open(i) ? `<button data-i="${i}" class="${i === nx ? 'next' : ''}"><i style="${orb(p)}"></i><span>${p.n}</span><em>${starRow(D.stars[i] || 0)}</em></button>` : `<div class="shut"><i></i><span>?</span><em>&nbsp;</em></div>`).join('')}</div>`;
    e.querySelectorAll('button').forEach(b => tapOn(b, () => { G.sfx('click'); reset(+b.dataset.i); })); e.classList.add('on');
  }
  // Landing: one star for getting there, two for half of the good things, three for nearly all of them.
  function finish(landed) {
    if (R.st === 'end') return; R.st = 'end'; R.t = 0; if (!R.auto) { R.len = R.z - 40; T.planet.position.z = R.z + 130; } const share = R.all ? R.got / R.all : 1, n = R.stars = landed ? share >= .85 ? 3 : share >= .5 ? 2 : 1 : 0; if (R.auto) return; const D = data(), old = D.stars[R.i] || 0, first = landed && !old, bonus = landed ? n * 5 + (first ? 15 : 0) : 0; T.ride.scale.setScalar(.84); R.safe = 0; el$('hopquiz').classList.remove('on'); ui$.classList.remove('fly'); T.yo.pose = 'sit';
    D.stars[R.i] = Math.max(old, n); if (!D.stars[R.i]) delete D.stars[R.i]; D.ease = clamp(D.ease + (!landed ? -.15 : R.fills ? -.12 : R.hits > 1 ? -.03 : n === 3 ? .07 : 0), 0, 1); D.runs = (D.runs || 0) + 1; G.addBucks(R.coins + bonus, true); G.persist(); if (landed) { G.sfx('win'); G.speak(n === 3 ? 'Three stars! Wow!' : 'You landed! Great flying!'); }
    const next = PLANETS[R.i + 1] && open(R.i + 1) ? R.i + 1 : null, e = el$('hopend'); e.innerHTML = `<i class="hoporb" style="${orb(R.p)}"></i><h2>${landed ? `You landed on ${R.p.n}!` : 'Good try, pilot!'}</h2>${landed ? `<div class="hopstars">${starRow(n)}</div>` : '<p>Every coin you found is yours to keep.</p>'}<p class="ybwin">${COIN}+${R.coins + bonus}<small>${COIN}${G.save.bucks} to spend</small></p>${landed && next != null ? `<button id="hopnext">Next: ${PLANETS[next].n}</button>` : ''}<button id="hopagain"${landed && next != null ? ' class="two"' : ''}>Fly again</button><button id="hopback" class="two">All planets</button>`; e.classList.add('on');
    const i = R.i, go = (id, f) => e.querySelector(id) && tapOn(e.querySelector(id), () => { G.sfx('click'); f(); }); go('#hopnext', () => reset(next)); go('#hopagain', () => reset(i)); go('#hopback', map);
  }

  // ---------- Refueling: multiplication ----------
  // The level moves by itself: three right in a row (first try) goes up, two misses in a row goes down. Missed ones come back later.
  const TABLES = [[[2, 10], 5], [[2, 5, 10], 10], [[3, 4], 10], [[6, 9], 10], [[7, 8], 10], [[6, 7, 8, 9, 11, 12], 12]];
  const mul = () => { const D = data(); return D.mul || (D.mul = { lv: 0, run: 0, miss: [] }); };
  function ask(used) {
    const m = mul(), old = m.miss.find(q => !used.has(q)); let a, b, key, n = 0; if (old && Math.random() < .5) [a, b] = old.split('x').map(Number); else do { const [t, top] = TABLES[Math.random() < .25 ? Math.floor(Math.random() * (m.lv + 1)) : m.lv]; a = pick(t); b = 2 + Math.floor(Math.random() * (top - 1)); } while (used.has(Math.min(a, b) + 'x' + Math.max(a, b)) && n++ < 40);
    key = Math.min(a, b) + 'x' + Math.max(a, b); used.add(key); if (Math.random() < .5) [a, b] = [b, a]; const ok = a * b, near = shuffle([a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, ok + 1, ok + 2, ok + 10].filter((v, i, L) => v > 0 && v !== ok && L.indexOf(v) === i)).slice(0, 3); return { a, b, ok, key, picks: [ok, ...near].sort((x, y) => x - y) };
  }
  function graded(q, first) { const m = mul(); m.miss = m.miss.filter(k => k !== q.key); if (first) { m.run = Math.max(0, m.run) + 1; if (m.run >= 3) { m.run = 0; m.lv = Math.min(TABLES.length - 1, m.lv + 1); } } else { m.miss = [...m.miss, q.key].slice(-8); m.run = Math.min(0, m.run) - 1; if (m.run <= -2) { m.run = 0; m.lv = Math.max(0, m.lv - 1); } } G.persist(); }
  G.mulAsk = ask; G.mulGraded = graded;
  function quiz() {
    R.st = 'quiz'; R.fills++; stick.id = null; stick.x = stick.y = 0; el$('hopstick').classList.remove('held'); ui$.classList.remove('fly'); for (const k of ['hophint', 'hoptip', 'hoppop', 'hopask']) el$(k).classList.remove('on'); G.sfx('soft');
    const run = R, box = el$('hopquiz'), used = new Set(), live = () => R === run && R.st === 'quiz' && G.arcade, later = (f, s) => setTimeout(() => { if (live()) f(); }, s * 1000), cells = ['', '', '']; let n = 0, got = 0;
    const next = () => {
      if (n >= 3) { if (got) { box.classList.remove('on'); R.st = 'fly'; R.lives = got; R.safe = 3; ui$.classList.add('fly'); stickMove(); hud(); pop('FULL TANK!'); G.sfx('glide'); } else finish(false); return; } const q = ask(used), at = n++; cells[at] = 'now'; let tries = 0, shut = false; const row = () => cells.map(c => `<i class="${c}"></i>`).join('');
      box.innerHTML = `<div class="hopqc">${row()}</div><p>Fill up your fuel!</p><b class="hopq">${q.a} × ${q.b} = <span>?</span></b><div class="hoprows"></div><div class="hoppicks">${q.picks.map(v => `<button>${v}</button>`).join('')}</div><button class="hopstop">Stop here</button>`; box.classList.add('on'); G.speak(`What is ${q.a} times ${q.b}?`); const B = [...box.querySelectorAll('.hoppicks button')], good = B[q.picks.indexOf(q.ok)];
      const close = ok => { shut = true; good.className = 'yes'; B.forEach(b => { if (b !== good) b.classList.add('off'); }); box.querySelector('span').textContent = q.ok; cells[at] = ok ? 'full' : 'miss'; box.querySelector('.hopqc').innerHTML = row(); };
      B.forEach((b, i) => tapOn(b, () => {
        if (shut || !live() || b.className) return; tries++; if (q.picks[i] === q.ok) { graded(q, tries === 1); got++; close(true); G.sfx('right'); buzz(15); { const s = G.silly(); box.querySelector('p').textContent = s; G.speak(s); } later(next, 2.1); }
        else if (tries === 1) { b.className = 'no'; G.sfx('wrong'); const r = box.querySelector('.hoprows'); r.innerHTML = `<div style="--n:${q.b};--h:${q.a > 7 ? 2.7 : 1.6}">${'<u></u>'.repeat(q.a * q.b)}</div><small>${q.a} rows of ${q.b}. Count and try again.</small>`; r.classList.add('on'); G.speak(`Try again. ${q.a} rows of ${q.b}.`); }
        else { graded(q, false); close(false); G.sfx('wrong'); G.speak(`${q.a} times ${q.b} is ${q.ok}.`); later(next, 2.6); }
      })); tapOn(box.querySelector('.hopstop'), () => { if (live()) { G.sfx('click'); G.hush(); finish(false); } });
    }; next();
  }
  function makeUI() {
    ui$ = document.createElement('div'); ui$.id = 'hop'; ui$.innerHTML = `<button id="hopx" aria-label="Back">${svg('x')}</button><div id="hophead"><div class="ybn">${COIN}<b id="hopn">0</b></div><div id="hoplives"><i></i><i></i><i></i></div><div id="hopbar"><u></u></div></div><div id="hopask"></div><div id="hoppop"></div><div id="hopstick"><div id="hophint"><b>Hold the ball and slide it</b></div><div class="hopline"></div><div id="hopball"></div></div><button id="hopzap" aria-label="Blast">${svg('star')}</button><div id="hoptip"></div><div id="hopmap"></div><div id="hopquiz"></div><div id="hopend"></div>`; document.body.append(ui$); setInterval(() => { if (G.arcade && !G.skiOn && R?.st === 'fly') bar(); }, 120);
    // Only the pad steers. Touching the rest of the screen does nothing.
    const pad = el$('hopstick'), at = e => { const b = pad.getBoundingClientRect(); stick.fx = e.clientX - b.left - b.width / 2; stick.fy = e.clientY - b.top - b.height / 2; };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); if (stick.id !== null) return; G.audioOn(); at(e); stick.id = e.pointerId; stick.ox = stick.fx - stick.x; stick.oy = stick.fy - stick.y; stick.far = Math.hypot(stick.ox, stick.oy) > 58; pad.classList.add('held'); try { pad.setPointerCapture(e.pointerId); } catch (x) { } }); // grabbing the ball never makes it jump; touching elsewhere on the pad slides it over
    pad.addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; const x = stick.x, y = stick.y; at(e); stickMove(); if (R.st === 'fly') R.moved += Math.hypot(stick.x - x, stick.y - y); });
    const up = e => { if (e.pointerId === stick.id) { stick.id = null; pad.classList.remove('held'); } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, up); addEventListener('resize', () => { if (G.arcade && !G.skiOn && ui$?.classList.contains('on')) { stick.x = stick.y = 0; stick.id = null; pad.classList.remove('held'); stickSize(); } });
    tapOn(el$('hopzap'), shoot, true); tapOn(el$('hopx'), () => { G.sfx('click'); G.hush(); if (R.st === 'fly' || R.st === 'quiz' || R.st === 'land') { if (R.coins) G.addBucks(R.coins, true); map(); } else leave(); });
    const K = {}, KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 's' }, key = (e, d) => { const k = KEY[e.code]; if (!G.arcade || G.skiOn || !k || !R || R.st !== 'fly') return; e.preventDefault(); e.stopPropagation(); if (k === 's' && d && !e.repeat) shoot(); K[k] = d; }; addEventListener('keydown', e => key(e, true), true); addEventListener('keyup', e => key(e, false), true); setInterval(() => { if (!G.arcade || G.skiOn || !R || R.st !== 'fly') return; const x = (K.l ? 1 : 0) - (K.r ? 1 : 0), y = (K.u ? 1 : 0) - (K.d ? 1 : 0); if (x || y) { R.moved += 3; stick.x = clamp(stick.x - x * 5, -SIDE * stick.px, SIDE * stick.px); stick.y = clamp(stick.y - y * 5, -(HIGH - LOW) / 2 * stick.px, (HIGH - LOW) / 2 * stick.px); } }, 16);
  }

  // ---------- Going in and out ----------
  const enter = G.hopPlay = async () => { G.lock = true; G.ui.refresh(); G.ui.hush(); await G.ui.fade(true); if (G.P.car) G.exitCar(); G.hush(); if (!S) { build(); makeUI(); } amb?.gain.setTargetAtTime(0, ac.currentTime, .2); setRide(); ui$.classList.add('on'); reset(0, true); R.auto = false; R.O = []; T.boss.visible = false; map(); view(true); G.arcade = frame; await G.ui.fade(false); if (!data().runs) G.speak('Pick a planet!'); };
  const leave = async () => { G.persist(); await G.ui.fade(true); G.arcade = null; ui$.classList.remove('on'); G.lock = false; G.resize(); G.snapCam = true; if (!G.inZone) G.fromPortal('hop', 6); G.ui.refresh(); await G.ui.fade(false); G.bucksChip?.(); };

  // ---------- The launch pad on the island ----------
  G.initHop = () => {
    const s = openSpots(91, 1, 1, (x, z) => { const d = Math.hypot(x - 8, z - 52); return d > 9 && d < 34; })[0] || { x: 16, z: 60, y: heightAt(16, 60) }; G.hopAt = s;
    const g = new THREE.Group(), b = new Build(); b.cyl(5.2, 5.5, .4, 28, '#e6eaf5', 0, .06, 0).cyl(4.2, 4.6, .6, 28, '#c9d0e4', 0, .1, 0).cyl(3.5, 3.5, .1, 28, '#5b3fd6', 0, .44, 0).cyl(2.6, 2.6, .12, 28, '#ffffff', 0, .45, 0).cyl(2.1, 2.1, .14, 28, '#5b3fd6', 0, .46, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.ball(.2, 1, i % 2 ? '#ffd23f' : '#7ff5ff', Math.cos(a) * 3.95, .5, Math.sin(a) * 3.95); } for (const x of [-3.7, 3.7]) b.cyl(.13, .16, 7.6, 8, '#ffffff', x, 3.8, 3.1); b.ball(.5, 2, '#ffd23f', -3.7, 7.9, 3.1).ball(.5, 2, '#ff8fc0', 3.7, 7.9, 3.1); g.add(b.mesh(G.mats.own));
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, '#1b1560'); gr.addColorStop(1, '#5a49c8'); c.fillStyle = gr; c.fillRect(0, 0, 512, 160); c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { c.globalAlpha = .4 + hash2(i, 1) * .6; c.beginPath(); c.arc(hash2(i, 2) * 512, hash2(i, 3) * 160, 1 + hash2(i, 4) * 2.4, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#ffd23f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(86, 800); c.fillText('STAR HOP', 256, 86); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.PlaneGeometry(7.6, 2.4), sm = new THREE.MeshBasicMaterial({ map: t }); for (const r of [0, Math.PI]) { const m = new THREE.Mesh(sg, sm); m.position.set(0, 6.5, 3.1 + (r ? -.06 : .06)); m.rotation.y = r; g.add(m); }
    const ship = shipModel(); ship.scale.setScalar(.72); g.add(ship); g.position.set(s.x, s.y, s.z); const ha = g.rotation.y = Math.atan2(6 - s.x, 48 - s.z); G.island.add(g); G.ticks.push(() => { ship.position.y = 9.6 + Math.sin(G.t * 1.6) * .16; ship.rotation.y = Math.PI * .8 + Math.sin(G.t * .5) * .25; ship.rotation.z = Math.sin(G.t * 1.1) * .05; if (Math.random() < .06 && G.P.pos.distanceToSquared(g.position) < 1600) G.puff(s.x + (Math.random() - .5) * 5, s.y + .8, s.z + (Math.random() - .5) * 5, [0xffd23f, 0x7ff5ff], 1, { s: .3, up: 2, g: -.4, l: 1.6, k: .6 }); });
    G.addCol({ x: s.x, z: s.z, r: 5.3, y0: s.y - 2, y1: s.y + .26 }); G.addCol({ x: s.x, z: s.z, r: 4.4, y0: s.y - 2, y1: s.y + .5 }); for (const k of [-3.7, 3.7]) G.addCol({ x: s.x + k * Math.cos(ha) + 3.1 * Math.sin(ha), z: s.z - k * Math.sin(ha) + 3.1 * Math.cos(ha), r: .3, y0: s.y, y1: s.y + 8, nostand: true });
    G.addPortal({ id: 'hop', parent: g, at: [0, .4, 3.1], w: 7.1, h: 4.8, x: s.x + 3.1 * Math.sin(ha), z: s.z + 3.1 * Math.cos(ha), y: s.y + .4, a: ha, col: ['#6a3fe0', '#1b1560', '#7ff5ff'], keepCar: true, go: enter });
  };

  // For tuning: flies a planet by itself, without drawing. skill 0 to 1. It needs a moment to see each thing, and its thumb has a top speed.
  G.hopBot = (i, skill) => { reset(i, true); const dt = 1 / 60; let n = 0, cur, seen = 0; while (R.st !== 'end' && n++ < 60 * 240) { const L = R.O.filter(o => !o.dead && !o.done && !o.ret && o.z > R.z + 1 && o.z < R.z + 120), bad = L.find(o => o.k === 'rock' && o.z < R.z + 32 && Math.hypot(o.x - R.x, o.y - R.y - 1) < 6), o = L.find(o => o.k !== 'rock' && (o.k !== 'num' || o.v === o.q.ok)); if (o !== cur) { cur = o; if (!o || o.k !== 'coin') seen = 0; } seen += dt; let x = R.tx, y = R.ty; if (o && seen > .5 - skill * .35) { if (o.e == null) { o.e = (Math.random() - .5) * (1 - skill) * 12; o.f = (Math.random() - .5) * (1 - skill) * 9; } x = o.x + o.e; y = o.y - 1 + o.f; } if (bad && Math.random() < .3 + skill) x = bad.x + (R.x < bad.x ? -8 : 8); const m = (16 + skill * 34) * dt; R.tx = clamp(R.tx + clamp(x - R.tx, -m, m), -SIDE, SIDE); R.ty = clamp(R.ty + clamp(y - R.ty, -m, m), LOW, HIGH); if (Math.random() < dt * (1 + skill * 5) && target()) shoot(); sim(dt); } return { n: PLANETS[i].n, s: +(n / 60).toFixed(0), coins: R.coins, got: `${R.got}/${R.all}`, stars: R.stars, hits: R.hits, fills: R.fills }; };
  /* also for testing */ G.hopAim = (x, y) => { stick.x = -x * stick.px; stick.y = (MIDY - y) * stick.px; }; G.hopShoot = shoot; G.hopQuiz = quiz; G.hopState = () => R; G.hopStart = reset; G.hopStep = sim; G.HOPS = PLANETS;
})();
