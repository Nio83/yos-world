// Signal Smash: a mini game inside the world, built like the old classics. One rule: smash every TV. Miss three and the battery is empty.
// Then multiplication questions charge it again: each right answer fills one battery cell, and the run goes on.
// Bugs join in after a few TVs (tap the button to shoot a Zevo that catches them) and the turbo Zevo after the second giant TV, so there is only ever one new thing to learn.
'use strict';
(() => {
  const V3 = THREE.Vector3, X0 = 6000, TAU = Math.PI * 2;
  const RAMP_TOP = 64, RAMP_LEN = 92, LIP = 15, TOP = 30; // the ramp drops from RAMP_TOP to the ground, then kicks up at the lip
  const GAP = 46, spot = n => 60 + n * GAP; // TVs come one at a time, evenly spaced
  const GIANTS = [10, 25, 45, 70, 100, 140], WALLS = GIANTS.map(spot); // after this many stops there is a giant TV
  const ZONES = [ // sky top, sky bottom, ground
    ['#2f7df0', '#bfe9ff', '#58c06a'], ['#ff6a4d', '#ffe0a0', '#e6a94f'], ['#5a2bd0', '#ff9fd8', '#8f62ea'], ['#067f96', '#a8fff0', '#1fb8a0'], ['#10164f', '#5a7dff', '#2c3f9e'], ['#b3134f', '#ffb27a', '#d9466f'], ['#0a0d2a', '#8a4dff', '#3a2a7c'],
  ];
  // From behind you mostly see the bed and tailgate, so painted trucks get their color there too.
  const paint = col => { const g = G.makeTruck(col), a = g.children[0].geometry.attributes.color, c = new THREE.Color(col), near = ['#b4bcc8', '#9aa3b0'].map(k => new THREE.Color(k)); for (let i = 0; i < a.count; i++) near.forEach((n, k) => { if (Math.abs(a.getX(i) - n.r) + Math.abs(a.getY(i) - n.g) + Math.abs(a.getZ(i) - n.b) < .01) a.setXYZ(i, c.r * (k ? .72 : .9), c.g * (k ? .72 : .9), c.b * (k ? .72 : .9)); }); return g; };
  const RIDES = [
    { n: 'Cybertruck', make: () => G.makeTruck() }, { n: 'Brick Car', make: () => { const g = G.makeBrickCar(); g.scale.setScalar(1.25); return g; }, top: 1.75 }, { n: 'Purple Cybertruck', make: () => paint('#7a45e0') },
    { n: 'Red Ferrari', make: () => { const g = G.makeFerrari(); g.scale.setScalar(1.2); return g; }, top: 1.45 }, { n: 'Gold Cybertruck', make: () => paint('#e0a92a') },
    { n: 'Flying TV', make: () => { const g = new THREE.Group(), t = tvMesh(); t.rotation.x = -Math.PI / 2; t.scale.setScalar(.95); t.position.y = .9; g.add(t); return g; }, top: 1.15 },
    { n: 'Giant Zevo', make: () => { const g = new THREE.Group(), z = G.makeZevo(4.4); z.rotation.x = Math.PI / 2; z.position.set(0, .8, -2.6); g.add(z); return g; }, top: 1.5 },
  ];
  const PRIZES = ['trampoline', 'lights', 'fire', 'tvwall', 'disco', 'rocket'];
  Object.assign(ICON, { zap: '<rect x="6" y="2" width="12" height="18" rx="4" fill="#fff" stroke="#12224a" stroke-width="1.4"/><rect x="8.6" y="5" width="6.8" height="9.5" rx="2" fill="#3f7bff" stroke="none"/><rect x="10.4" y="6.8" width="3.2" height="5.9" rx="1.2" fill="#c9dcff" stroke="none"/><path d="M8 21.6h8" stroke="#12224a" stroke-width="2"/>', smash: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M12 5l-2 4 4 3-3 5M8 21h8"/>' });
  const RELOAD = .8, RANGE = 105, BUGS = 9; // Zevo shots: seconds between shots, how far they reach, and the TV where bugs start
  const LIVES = 3, TIPS = { x: ['Tap to catch the bug!', '#c2202b', 'shoot'], z: ['Grab the Zevo!', '#3a63e0', 'z'] };
  const data = () => { const D = G.save.smash || (G.save.smash = { walls: 0, ride: 0, runs: 0 }); D.hi = D.hi || 0; D.met = D.met || {}; return D; };

  let S, cam, root, T, sky, ground, gtex, R, ui$, beatT = 0, beat = 0, tex;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new V3(), SC = new V3(), C = new THREE.Color(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  const chanMat = () => G.chan(0).mat;
  function tvGeo() { const b = new Build(); b.rbox(5.2, 3.1, .35, .1, '#14161d', 0, 0, 0); return b.geo(); }
  function tvMesh() { const g = new THREE.Group(), a = new THREE.Mesh(tvGeo(), G.mats.own), s = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 2.76), chanMat()), r = s.clone(); s.position.z = .19; r.position.z = -.19; r.rotation.y = Math.PI; g.add(a, s, r); return g; }
  function sceneTVs(n) { // many TVs in two draw calls
    const back = new THREE.PlaneGeometry(4.9, 2.76); back.rotateY(Math.PI); back.translate(0, 0, -.19);
    const a = new THREE.InstancedMesh(tvGeo(), G.mats.own, n), s = new THREE.InstancedMesh(back, chanMat(), n); for (const m of [a, s]) { m.frustumCulled = false; root.add(m); for (let i = 0; i < n; i++) m.setMatrixAt(i, HIDE); }
    return { n, a, s, set(i, x, y, z, rx, ry, rz, k) { if (k <= 0) { a.setMatrixAt(i, HIDE); s.setMatrixAt(i, HIDE); return; } M.compose(P3.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), SC.setScalar(k)); a.setMatrixAt(i, M); s.setMatrixAt(i, M); }, done() { a.instanceMatrix.needsUpdate = s.instanceMatrix.needsUpdate = true; } };
  }
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, HIDE); root.add(m); return m; };

  // Height of the ramp at z (z runs from -RAMP_LEN to 0; the lip is at 0).
  const rampY = z => { const k = clamp((z + RAMP_LEN) / RAMP_LEN, 0, 1); const down = RAMP_TOP * Math.pow(1 - clamp(k / .78, 0, 1), 1.7); return down + LIP * Math.pow(clamp((k - .62) / .38, 0, 1), 2) + .3; };
  const zoneOf = d => { let i = 0; while (i < WALLS.length && d >= WALLS[i]) i++; return i; };

  function build() {
    S = new THREE.Scene(); root = new THREE.Group(); root.position.x = X0; S.add(root); cam = new THREE.PerspectiveCamera(66, 1, .3, 1400); root.add(cam);
    S.fog = new THREE.Fog('#bfe9ff', 120, 430); S.add(new THREE.HemisphereLight(0xffffff, 0xb9c4e6, 2.3)); const sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.position.set(X0 - 40, 80, -50); sun.target.position.set(X0, 0, 0); S.add(sun, sun.target);
    // Sky: a big ball with two colors that fade as Yo reaches new channels
    const sm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(ZONES[0][0]) }, b: { value: new THREE.Color(ZONES[0][1]) } }, vertexShader: 'varying float h; void main(){ h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform vec3 a; uniform vec3 b; void main(){ gl_FragColor=vec4(mix(b,a,smoothstep(0.,.55,h)),1.);\n#include <colorspace_fragment>\n}' });
    sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), sm); sky.renderOrder = -1; root.add(sky);
    // Ground: a brick plate that slides under the truck
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#d6d6d6'; c.beginPath(); c.arc(66, 70, 40, 0, 7); c.fill(); c.fillStyle = '#f7f7f7'; c.beginPath(); c.arc(64, 64, 38, 0, 7); c.fill(); c.strokeStyle = '#e4e4e4'; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128);
    gtex = new THREE.CanvasTexture(cv); gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(200, 200); gtex.colorSpace = THREE.SRGBColorSpace; gtex.anisotropy = 8; ground = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshLambertMaterial({ map: gtex, color: ZONES[0][2] })); ground.rotation.x = -Math.PI / 2; root.add(ground);
    // The ramp
    const b = new Build(), N = 44; for (let i = 0; i < N; i++) { const z0 = -RAMP_LEN + i / N * RAMP_LEN, z1 = z0 + RAMP_LEN / N, y0 = rampY(z0), y1 = rampY(z1), L = Math.hypot(z1 - z0, y1 - y0), a = -Math.atan2(y1 - y0, z1 - z0); b.box(13, .7, L + .25, i % 4 < 2 ? '#2f6bff' : '#3f7bff', 0, (y0 + y1) / 2 - .4, (z0 + z1) / 2, { rx: a }); for (const s of [-1, 1]) b.box(.7, 1.1, L + .25, i % 2 ? '#ffc21f' : '#ffffff', s * 6.8, (y0 + y1) / 2 + .2, (z0 + z1) / 2, { rx: a }); if (i % 6 === 0 && y0 > 3) for (const s of [-1, 1]) b.box(.9, y0, .9, '#e8313a', s * 5.5, y0 / 2 - .6, z0); }
    b.box(15, .8, 12, '#ffc21f', 0, RAMP_TOP - .1, -RAMP_LEN - 5.9).box(13, .84, 10, '#2f6bff', 0, RAMP_TOP - .08, -RAMP_LEN - 5.4); for (const s of [-1, 1]) b.box(1.2, RAMP_TOP, 1.2, '#e8313a', s * 6.6, RAMP_TOP / 2, -RAMP_LEN - 12); root.add(b.mesh(G.mats.own, false));
    T = { tv: sceneTVs(30) };
    const brick = new Build(); brickAt(brick, 0, -.24, 0, 1, .5, '#ffffff'); T.deb = inst(brick.geo(), G.mats.own, 260); T.d = Array.from({ length: 260 }, () => ({ l: 0 })); T.di = 0; for (let i = 0; i < 260; i++) T.deb.setColorAt(i, C.set('#fff'));
    const sh = inst(brick.geo(), G.mats.own, 100); for (let i = 0; i < 100; i++) sh.setColorAt(i, C.set(COLS[i % 5])); T.wall = { set(i, x, y, z, rx, ry, rz, k) { sh.setMatrixAt(i, k <= 0 ? HIDE : M.compose(P3.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), SC.setScalar(5))); }, done() { sh.instanceMatrix.needsUpdate = true; } };
    T.giant = tvMesh(); T.giant.scale.set(11.6, 11.6, 6); root.add(T.giant);
    // Scenery on both sides: tall block hills
    const hg = new Build(); hg.box(1, 1, 1, '#ffffff', 0, .5, 0).box(.62, .3, .62, '#ffffff', 0, 1.15, 0); T.hill = inst(hg.geo(), new THREE.MeshLambertMaterial({ vertexColors: true }), 60); T.hz = Array.from({ length: 60 }, (_, i) => ({ s: i % 2 ? 1 : -1, z: i * 17, x: 46 + hash2(i, 3) * 90, w: 14 + hash2(i, 5) * 20, h: 8 + hash2(i, 9) * 44 }));
    const cg = new Build(); cg.box(12, 3.4, 7, '#ffffff', 0, 0, 0).box(7, 3, 5, '#ffffff', 1, 2.6, 0); T.cl = inst(cg.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .85 }), 26); T.cz = Array.from({ length: 26 }, (_, i) => ({ x: (hash2(i, 1) - .5) * 200, y: 52 + hash2(i, 2) * 40, z: i * 40 }));
    // The bug to dodge and the Zevo to grab
    const item = (n, col, r, make) => Array.from({ length: n }, () => { const g = new THREE.Group(); g.add(make(g), new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .42, depthWrite: false }))); g.visible = false; root.add(g); return g; });
    T.pool = { z: item(2, '#4f7bff', 3.8, () => { const z = G.makeZevo(4.4); z.position.y = -2.7; z.rotation.y = Math.PI; return z; }), f: Array.from({ length: 4 }, (_, i) => { const g = new THREE.Group(), w = G.makePerson({ mat: G.mats.own, skin: SKINS[i % SKINS.length], hair: HAIRC[(i + 1) % HAIRC.length], shirt: SHIRTS[(i + 2) % 6], style: i % 4 }), b = new THREE.Mesh(new THREE.SphereGeometry(1.9, 18, 14), new THREE.MeshLambertMaterial({ color: ['#ff5fa2', '#ffc21f', '#8b4dff', '#e8313a'][i] })), l = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' })); w.pose = 'cheer'; w.sp = 0; w.g.scale.setScalar(1.7); w.g.position.y = -1.6; w.g.rotation.y = Math.PI; b.position.y = 5.6; l.position.y = 3; g.add(w.g, b, l); g.man = w; g.visible = false; root.add(g); return g; }), x: item(9, '#e8313a', 3, g => { const b = G.makeBug('#7a2f9c'); b.scale.setScalar(15); b.rotation.y = Math.PI; g.bug = b; return b; }) };
    T.shots = Array.from({ length: 6 }, () => { const g = new THREE.Group(), z = G.makeZevo(3); z.position.y = -1.8; g.add(z, new THREE.Mesh(new THREE.SphereGeometry(2.3, 14, 10), new THREE.MeshBasicMaterial({ color: '#7ff5ff', transparent: true, opacity: .3, depthWrite: false }))); g.visible = false; root.add(g); return g; });
    T.sh = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), new THREE.MeshBasicMaterial({ color: '#0b1440', transparent: true, opacity: .35, depthWrite: false })); T.sh.rotation.x = -Math.PI / 2; root.add(T.sh);
    // Words on the wall: how far it is
    const wc = document.createElement('canvas'); wc.width = 512; wc.height = 128; T.wc = wc.getContext('2d'); T.wt = new THREE.CanvasTexture(wc); T.wt.colorSpace = THREE.SRGBColorSpace; T.ws = new THREE.Mesh(new THREE.PlaneGeometry(36, 9), new THREE.MeshBasicMaterial({ map: T.wt, fog: false })); T.ws.rotation.y = Math.PI; root.add(T.ws);
    // A ring marks the next TV. It turns green when the truck is lined up.
    const hm = c => new THREE.MeshBasicMaterial({ color: c, fog: false, depthTest: false, transparent: true, toneMapped: false }); T.ring = new THREE.Mesh(new THREE.TorusGeometry(4, .28, 8, 36), hm('#ffd23f')); T.ring.renderOrder = 8; root.add(T.ring);
    // The aim mark: where the truck will be when it reaches that TV
    T.aim = new THREE.Group(); T.aim.add(new THREE.Mesh(new THREE.TorusGeometry(1.5, .22, 8, 28), hm('#ffd23f')), new THREE.Mesh(new THREE.CircleGeometry(.5, 16), hm('#ffd23f'))); T.aim.children[1].rotation.y = Math.PI; T.aim.children.forEach(m => m.renderOrder = 9); root.add(T.aim);
    // A red ring marks the bug that the Zevo button will catch, even when the truck or a TV is in front of it
    T.bring = new THREE.Mesh(new THREE.TorusGeometry(3.3, .34, 8, 32), hm('#ff3b46')); T.bring.renderOrder = 10; root.add(T.bring);
    T.shield = new THREE.Mesh(new THREE.SphereGeometry(5.4, 20, 14), new THREE.MeshBasicMaterial({ color: '#7ff5ff', transparent: true, opacity: .3, depthWrite: false })); root.add(T.shield);
    // Boost flames
    T.fl = [-.6, .6].map(x => { const m = new THREE.Mesh(new THREE.ConeGeometry(.5, 3.6, 10), new THREE.MeshBasicMaterial({ color: '#7ff5ff', transparent: true, opacity: .9 })); m.rotation.x = -Math.PI / 2; m.position.set(x, .9, -4.4); return m; });
    T.ride = new THREE.Group(); root.add(T.ride);
  }
  function setRide() { const r = RIDES[data().ride], g = T.ride; g.clear(); const car = r.make(); g.add(car, ...T.fl); g.wheels = car.wheels; const L = G.save.look, w = T.yo = G.makePerson({ mat: G.mats.own, skin: SKINS[L.skin], hair: HAIRC[L.hair], shirt: SHIRTS[L.shirt], style: L.style, cap: SHIRTS[(L.shirt + 1) % 6] }); w.pose = 'cheer'; w.g.position.set(0, r.top ?? 2, -.1); w.sp = 0; g.add(w.g); }

  // The flight stick. The ball on the pad and the truck in the sky always match: ball at the top left, truck at the top left.
  // Position control like this is quicker and more exact than a stick that sets speed, and there is nothing to overshoot.
  const SIDE = 17.5, LOW = 3, HIGH = 25, MIDY = (LOW + HIGH) / 2, BALL = 34;
  const stick = { id: null, fx: 0, fy: 0, ox: 0, oy: 0, x: 0, y: 0, far: false, px: 7.5 }; // finger, grab offset, and ball (pixels from the middle of the pad)
  function stickSize() { const land = innerWidth > innerHeight; stick.px = land ? clamp((innerHeight - 190 - 2 * BALL) / (HIGH - LOW), 4.4, 5.4) : clamp((innerWidth * .64 - 2 * BALL) / (2 * SIDE), 4.4, 6.2); const e = el$('mjstick'); e.style.width = 2 * SIDE * stick.px + 2 * BALL + 'px'; e.style.height = (HIGH - LOW) * stick.px + 2 * BALL + 'px'; }
  function stickMove(dt = 0) {
    const K = stick, mx = SIDE * K.px, my = (HIGH - LOW) / 2 * K.px; if (K.id !== null) { if (K.far && dt) { const k = Math.exp(-16 * dt); K.ox *= k; K.oy *= k; } K.x = clamp(K.fx - K.ox, -mx, mx); K.y = clamp(K.fy - K.oy, -my, my); }
    R.tx = -K.x / K.px; R.ty = MIDY - K.y / K.px; el$('mjball').style.transform = `translate(${K.x}px,${K.y}px)`;
  }

  // ---------- One jump ----------
  function reset() {
    R = { st: 'aim', t: 0, x: 0, vx: 0, y: rampY(-RAMP_LEN) + .1, z: -RAMP_LEN - 3, vy: 0, v: 0, tx: 0, ty: MIDY, lives: LIVES, turbo: 0, score: 0, newWalls: [], shake: 0, stop: 0, pitch: 0, roll: 0, spinV: 0, n: 0, last: [0, 15], O: [], fov: 0, airT: 0, moved: 0, slow: 0, slowT: 0, dead: 0, load: 0, safe: 0, ease: 0, pace: (data().pace || 0) * .5, evs: [], ev: null }; if (stick.id === null) stick.x = stick.y = 0;
    T.shots.forEach(g => { g.visible = false; g.q = null; }); T.d.forEach(d => d.l = 0); for (const k in T.pool) T.pool[k].forEach(g => { g.visible = false; g.o = null; }); for (let i = 0; i < T.tv.n; i++) T.tv.set(i, 0, 0, 0, 0, 0, 0, 0); T.free = [...Array(T.tv.n).keys()];
    stickSize(); stickMove(); makeWall(0); gen(); view(true); hud(); for (const k of ['mjend', 'mjhint', 'mjpop', 'mjtip', 'mjquiz']) el$(k).classList.remove('on'); T.yo.pose = 'wave';
  }
  const ready = () => { el$('mjaim').classList.add('on'); el$('mjbest').textContent = data().hi ? `Best: ${data().hi}` : 'Miss three and the battery is empty'; };
  function makeWall(i) { const z = WALLS[i]; R.W = { i, z: z ?? 1e9, hit: false, p: [] }; T.ws.visible = T.giant.visible = z != null; if (z == null) { for (let k = 0; k < 100; k++) T.wall.set(k, 0, 0, 0, 0, 0, 0, 0); T.wall.done(); return; } for (let k = 0; k < 100; k++) { const c = k % 10, r = Math.floor(k / 10); R.W.p.push({ x: (c - 4.5) * 5.5, y: 2 + r * 3.3, z, rx: 0, ry: 0, rz: 0, vx: 0, vy: 0, vz: 0 }); } const c = T.wc; c.fillStyle = '#e8313a'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#fff'; c.font = FONT(66, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SMASH ME!', 256, 68); T.giant.visible = true; T.giant.position.set(0, 18, z); T.wt.needsUpdate = true; T.ws.position.set(0, 40, z - .6); wallDraw(0); }
  function wallDraw(dt) { const W = R.W; if (!W.p.length) return; if (!W.hit) { if (!dt) { for (let k = 0; k < 100; k++) T.wall.set(k, 0, 0, 0, 0, 0, 0, 0); T.wall.done(); } return; } let live = false; W.p.forEach((p, k) => { if (W.hit) { p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.vx * .1 * dt; p.rz += p.vz * .04 * dt; } if (p.y > -6) live = true; T.wall.set(k, p.x, p.y, p.z, p.rx, p.ry, p.rz, p.y > -6 ? 1 : 0); }); T.wall.done(); if (W.hit && (!live || W.z < R.z - 90)) makeWall(W.i + 1); }

  // Surprise stretches between the TVs, so the sky keeps changing. Missing something here never costs a life (only a bug that hits the truck does).
  const EV = { trail: 'TV TRAIL!', save: 'SAVE THEM!', swarm: 'BUG SWARM!' }, EVLEN = 4, FIRST = { 5: 'trail', 13: 'save', 19: 'swarm' };
  const evAt = n => { if (FIRST[n]) return FIRST[n]; const g = GIANTS.filter(k => k < n).pop(); if (n < 25 || (n - g) % 8 !== 4 || GIANTS.some(k => k >= n && k <= n + EVLEN)) return null; const L = Object.keys(EV).filter(k => k !== R.lastEv); return pick(L); };
  function event(k, z) {
    const E = { k, z: z - 24, end: z + (EVLEN - 1) * GAP + 10, got: 0, n: 0 }, len = E.end - z; R.lastEv = k; R.evs.push(E); let [x, y] = R.last;
    if (k === 'trail') { const N = 13, kind = Math.floor(Math.random() * 3), side = Math.random() < .5 ? -1 : 1; for (let i = 0; i < N; i++) { const a = i / (N - 1) * TAU, f = Math.min(1, i / 3), tx = kind === 0 ? Math.sin(a) * 12 * side : kind === 1 ? Math.sin(a) * 10 * side : side * (i / (N - 1) - .5) * 26, ty = kind === 0 ? 15 : kind === 1 ? 15 + (1 - Math.cos(a)) * 4 : 9 + Math.sin(a / 2) * 13; x = lerp(R.last[0], tx, f); y = lerp(R.last[1], ty, f); put('tv', x, y, z + i / (N - 1) * (len - 14), { free: true, size: .62 }); E.n++; } R.last = [x, y]; }
    if (k === 'save') for (let i = 0; i < 3; i++) { x = clamp(x + (i % 2 ? 1 : -1) * (7 + Math.random() * 5) * (x > 0 && i === 0 ? 1 : 1), -14, 14); y = 9 + Math.random() * 11; put('f', x, y, z + 14 + i * 58); E.n++; R.last = [x, y]; }
    if (k === 'swarm') for (let i = 0; i < 6; i++) { put('x', (i % 2 ? 1 : -1) * (5 + Math.random() * 9), 8 + Math.random() * 14, z + 16 + i * 25, { sway: 3 }); E.n++; }
  }
  function eventTick() {
    const E = R.evs[0]; if (!E) return; if (!R.ev && R.z > E.z) { R.ev = E; if (!R.auto) { pop(EV[E.k]); G.speak(E.k === 'save' ? 'Help! Help!' : E.k === 'swarm' ? 'Bug swarm! Tap, tap, tap!' : 'Follow the trail!'); [0, 2, 4].forEach((k, i) => tone(note(k + 5), .18, 'triangle', i * .08, .1)); } }
    if (R.z > E.end + 8) { R.evs.shift(); R.ev = null; if (E.got >= E.n && E.n) { R.score += 5; if (R.lives < LIVES) R.lives++; hud(true); if (!R.auto) { pop('PERFECT!'); G.sfx('win'); } } }
  }
  // One TV after another. They start close together and spread out as he gets farther.
  function gen() {
    while (spot(R.n) < R.z + 150) {
      const n = R.n++, z = spot(n), zone = zoneOf(z); if (GIANTS.includes(n)) { R.last = [0, 15]; continue; } const ev = evAt(n); if (ev) { R.n = n + EVLEN; event(ev, z); continue; }
      const wide = Math.min(1, .4 + n * .006 + R.pace * .5), step = Math.min(23, 9 + n * .04 + R.pace * 12), [lx, ly] = R.last; const x = clamp(clamp((Math.random() - .5) * 34 * wide, lx - step, lx + step), -17, 17), y = clamp(clamp(15 + (Math.random() - .5) * 20 * wide, ly - step, ly + step), 5, 25);
      if (zone >= 2 && n % 12 === 5) put('z', (x + lx) / 2, (y + ly) / 2, z - GAP / 2); else if (n === BUGS || n > BUGS + 1 && !GIANTS.includes(n - 1) && Math.random() < .25 + R.pace * .35) put('x', n === BUGS ? clamp((x + lx) / 2 + ((x + lx) > 0 ? -9 : 9), -17, 17) : (x + lx) / 2, (y + ly) / 2, z - GAP / 2);
      put('tv', x, y, z, R.pace > .4 && n % 4 === 2 ? { sway: 3.5 } : null); R.last = [x, y];
    }
  }
  function put(k, x, y, z, more) {
    const i = k === 'tv' ? T.free.pop() : T.pool[k].find(g => !g.o); if (i == null) return; const o = { k, i, x, y, z, x0: x, ph: Math.random() * 9, ...more }; if (k === 'x' && R.pace > .5) o.sway = 5; if (k !== 'tv') { i.o = o; i.visible = true; } R.O.push(o);
  }
  function drop(o) { o.dead = true; if (o.k === 'tv') { T.tv.set(o.i, 0, 0, 0, 0, 0, 0, 0); T.free.push(o.i); } else { o.i.visible = false; o.i.o = null; } }
  const COLS = ['#e8313a', '#ffc21f', '#2f6bff', '#1fb873', '#8b4dff', '#ffffff'];
  function burst(x, y, z, n, pw = 1, cols = COLS, sz = 1) { for (let i = 0; i < n; i++) { const d = T.d[T.di], a = Math.random() * TAU, s = (4 + Math.random() * 11) * pw; d.l = d.L = .8 + Math.random() * .6; d.x = x; d.y = y; d.z = z; d.vx = Math.cos(a) * s; d.vy = (Math.random() - .2) * s; d.vz = R.v * (.55 + Math.random() * .6); d.r = Math.random() * 9; d.s = (.6 + Math.random() * .6) * sz; T.deb.setColorAt(T.di, C.set(pick(cols))); T.di = (T.di + 1) % 260; } T.deb.instanceColor.needsUpdate = true; }

  const SCALE = [0, 2, 4, 7, 9]; const note = n => 261.6 * Math.pow(2, (SCALE[n % 5] + 12 * Math.min(2, Math.floor(n / 5))) / 12);
  const calm = () => G.save.set.calm;
  function smash(o) { drop(o); R.score++; if (o.free) { if (R.ev) R.ev.got++; } else R.pace = Math.min(1, R.pace + .018); if (!R.auto) data().stickTVs = (data().stickTVs || 0) + 1; burst(o.x, o.y, o.z, 16); hiss(.12, .16, 2600); tone(note((R.score - 1) % 15), .24, 'triangle', 0, .16); tone(note((R.score - 1) % 15) * 2, .12, 'sine', .03, .06); buzz(8); hud(true); }
  function oops() { // missed a TV or hit a bug
    if (R.turbo > 0 || R.dead || R.safe > 0) return; R.lives--; R.pace = Math.max(0, R.pace - .1); R.shake = .6; tone(300, .3, 'triangle', 0, .13, 150); buzz(35); hud(); if (R.lives <= 0) { R.dead = .01; R.vy = 7; T.yo.pose = 'air'; tone(400, 1, 'triangle', .1, .13, 80); }
  }
  function grab(o) {
    drop(o); if (o.k === 'f') { R.score += 3; if (R.ev) R.ev.got++; hud(true); burst(o.x, o.y + 3, o.z, 16, 1, ['#ff5fa2', '#ffd23f', '#ffffff']); if (!R.auto) { pop('SAVED!'); [0, 2, 4].forEach((k, i) => tone(note(k + 5), .3, 'triangle', i * .07, .13)); buzz(20); } return; }
    if (o.k === 'x') { burst(o.x, o.y, o.z, 14, 1, ['#7a2f9c', '#ffffff']); G.sfx('zap'); if (R.turbo > 0) { R.score++; hud(true); } else oops(); return; }
    R.turbo = 4.5; R.lives = LIVES; R.spinV = TAU; pop('TURBO!'); burst(o.x, o.y, o.z, 24, 1.4, ['#8ab4ff', '#ffffff', '#7ff5ff']); hiss(.5, .25, 4200); tone(200, .7, 'sawtooth', 0, .06, 1500); buzz(35); hud();
  }
  // The Zevo button: one tap sends a Zevo to the nearest bug ahead. With no bug around it just flies off.
  const target = () => { let b = null; for (const o of R.O) if (o.k === 'x' && !o.dead && !o.aimed && o.z > R.z + 2 && o.z < R.z + RANGE && (!b || o.z < b.z)) b = o; return b; };
  function shoot() {
    if (R.st !== 'fly' || R.dead || R.load > 0) return; const g = T.shots.find(g => !g.q); if (!g) return; const o = target(); if (o) o.aimed = true;
    R.load = R.ev?.k === 'swarm' ? .28 : RELOAD; g.q = { o, x: R.x - 3.4, y: R.y + 2.6, z: R.z + 2, t: 0, got: 0 }; g.visible = true; if (R.auto) return; if (R.slowT > 0 && o) R.slowT = .15; tone(520, .16, 'square', 0, .05, 1300); hiss(.14, .13, 3200); buzz(12);
  }
  function shotsMove(dt) {
    R.load = Math.max(0, R.load - dt); for (const g of T.shots) {
      const q = g.q; if (!q) continue; q.t += dt; if (q.got) { q.got += dt; q.y += 9 * dt; q.z += R.v * dt; if (q.got > .45) { g.q = null; g.visible = false; } continue; }
      const step = (R.v + 95) * dt, o = q.o && !q.o.dead ? q.o : null; if (!o) { q.z += step; if (q.t > 1) { g.q = null; g.visible = false; } continue; }
      const left = o.z - q.z, k = left <= step ? 1 : step / left; q.x += (o.x - q.x) * k; q.y += (o.y - q.y) * k; q.z += left * k;
      if (k === 1) { q.got = .001; drop(o); R.score++; if (R.ev?.k === 'swarm') R.ev.got++; hud(true); burst(o.x, o.y, o.z, 14, 1, ['#7ff5ff', '#ffffff', '#8ab4ff']); if (!R.auto) { G.sfx('zap'); tone(880, .2, 'triangle', .04, .13, 1320); buzz(18); } }
    }
  }
  const buzz = ms => { try { navigator.vibrate?.(ms); } catch (e) { } };
  function smashWall() {
    const W = R.W, D = data(), i = W.i; W.hit = true; T.ws.visible = false; for (const p of W.p) { const dx = p.x - R.x, dy = p.y - R.y, d = Math.hypot(dx, dy) + 1; p.vx = dx / d * (18 + Math.random() * 16); p.vy = dy / d * 16 + Math.random() * 14; p.vz = R.v * .6 + Math.random() * 46 * Math.max(.2, 1 - d / 40); } burst(R.x, R.y, W.z, 60, 2); R.shake = 1.2; R.stop = R.auto ? 0 : .12; T.giant.visible = false; R.score += 5; R.lives = LIVES; hud(true); hiss(.9, .4, 700, 0, 'lowpass'); hiss(.5, .2, 3600); [0, 2, 4, 5, 7].forEach((k, n) => tone(note(k), .5, 'triangle', .08 * n, .13)); buzz(60); R.zone = i + 1;
    if (R.auto) return; if (D.walls <= i) { D.walls = i + 1; R.newWalls.push(i); pop('NEW RIDE!'); G.speak(`You won the ${RIDES[i + 1].n}!`); } else pop('BOOM!');
  }
  function launch() {
    if (R.st !== 'aim' || R.t < .15) return; R.st = 'run'; R.t = 0; R.v = 22; el$('mjaim').classList.remove('on'); hiss(1.5, .12, 500, 0, 'lowpass'); T.yo.pose = 'glide'; hud(); if (!data().stick) el$('mjhint').classList.add('on');
  }

  // A soft spring with no bounce and a top speed: the truck glides to the ball, so a quick flick of the thumb never throws it across the sky. It runs in real time, even in slow motion.
  function steer(dt) {
    const w = R.airT < .6 ? 5 : 12, top = 36, e = Math.exp(-w * dt); for (const [p, v, t] of [['x', 'vx', R.tx], ['y', 'vy', R.ty]]) { const d = clamp(R[p] - t, -2 * top / w, 2 * top / w), g = R[p] - d, q = (R[v] + w * d) * dt; R[v] = (R[v] - w * q) * e; R[p] = g + (d + q) * e; }
  }
  function sim(dt, real = dt) {
    R.t += dt; if (R.st === 'aim') return;
    if (R.st === 'run') { R.v = Math.min(48, R.v + 46 * dt); R.z += R.v * dt; R.y = rampY(R.z); R.pitch = Math.atan2(rampY(R.z + 1) - rampY(R.z - 1), 2); if (R.z >= 0) { R.st = 'fly'; R.t = 0; R.v = 34; R.vy = 6; R.shake = .5; tone(160, .6, 'sine', 0, .22, 760); hiss(.6, .16, 1100); buzz(20); } return; }
    if (R.st === 'end' || R.st === 'quiz') { R.v = damp(R.v, 0, 3, dt); R.z += R.v * dt; return; }
    R.airT += dt; const turbo = R.turbo > 0; if (turbo) R.turbo -= dt; R.push = !R.dead; R.safe = Math.max(0, R.safe - dt); R.ease = Math.max(0, R.ease - dt / 14);
    if (R.dead) { R.dead += dt; R.vy -= 32 * dt; R.y += R.vy * dt; R.v = damp(R.v, 10, 1, dt); R.z += R.v * dt; if (R.y <= .1) { R.y = .1; if (!R.auto) { R.shake = .7; burst(R.x, .4, R.z, 18, .8); hiss(.2, .2, 260, 0, 'lowpass'); quiz(); return; } if (R.vy < -6) { R.vy *= -.35; R.shake = .7; burst(R.x, .4, R.z, 18, .8); hiss(.2, .2, 260, 0, 'lowpass'); } else { R.vy = 0; finish(); } } return; }
    // The truck follows the ball closely and smoothly, and stays put when the ball does.
    steer(real);
    R.v = damp(R.v, lerp(26 + 38 * R.pace + Math.min(26, R.z * .0026), 26, R.ease * .6) + (turbo ? 16 : 0), 2, dt); R.z += R.v * dt;
    shotsMove(dt);
    for (const o of R.O) {
      if (o.dead) continue; const dz = o.z - R.z, tv = o.k === 'tv', bug = o.k === 'x'; if (tv && !o.passed && dz < -3) { o.passed = true; if (!o.free) oops(); } if (dz < -14) { drop(o); continue; } if (R.dead) break;
      if (o.sway) o.x = clamp(o.x0 + Math.sin(R.airT * 1.3 + o.ph) * o.sway, -18, 18); if (dz > 40 || dz < -3) continue; const dx = o.x - R.x, dy = o.y - R.y - 1;
      if (!bug && dz < 26 && Math.hypot(dx, dy) < (turbo ? 40 : o.free ? 5 : 6.5)) { const f = Math.min(1, (turbo ? 7 : 5) * dt); o.x -= dx * f; o.y -= dy * f; }
      if (Math.abs(dz) < 2.6 + R.v * dt && Math.abs(dx) < (bug ? 3.1 : 4.4) && Math.abs(dy) < (bug ? 2.7 : 4)) { if (tv) smash(o); else grab(o); }
    }
    eventTick(); if (R.O.length > 30) R.O = R.O.filter(o => !o.dead); if (!R.W.hit && R.z > R.W.z - 3) smashWall(); gen();
  }

  // ---------- Drawing ----------
  let flip = 0;
  function view(snap, dt = .016) {
    const t = performance.now() / 1000; for (const o of R.O) { if (o.dead) continue; const far = clamp((152 - (o.z - R.z)) / 25, .01, 1); if (o.k === 'tv') T.tv.set(o.i, o.x, o.y, o.z, 0, Math.sin(t + o.ph) * .15, 0, 1.15 * far * (o.size || 1)); else { const g = o.i; g.position.set(o.x, o.y + Math.sin(t * 3 + o.ph) * .4, o.z); g.scale.setScalar(far); if (g.bug) { g.bug.wl.rotation.y = -Math.sin(t * 40) * .9; g.bug.wr.rotation.y = Math.sin(t * 40) * .9; g.bug.rotation.z = Math.sin(t * 5) * .2; } else if (g.man) { G.animPerson(g.man, dt); g.rotation.z = Math.sin(t * 2.4 + o.ph) * .14; } else g.children[0].rotation.y = Math.PI + Math.sin(t * 1.4) * .35; } } T.tv.done();
    for (let i = 0; i < 260; i++) { const d = T.d[i]; if (d.l <= 0) { if (!d.off) { T.deb.setMatrixAt(i, HIDE); d.off = 1; } continue; } d.off = 0; d.l -= dt; d.vy -= 24 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < .2) { d.y = .2; d.vy *= -.4; } d.r += dt * 9; T.deb.setMatrixAt(i, M.compose(P3.set(d.x, d.y, d.z), Q.setFromEuler(E.set(d.r, d.r * .7, 0)), SC.setScalar(d.s * Math.min(1, d.l / d.L * 2)))); } T.deb.instanceMatrix.needsUpdate = true; wallDraw(dt);
    for (const g of T.shots) if (g.q) { const q = g.q; g.position.set(q.x, q.y, q.z); g.rotation.y = q.t * 9; g.scale.setScalar(q.got ? 1.5 * (1 - q.got / .5) : Math.min(1, .4 + q.t * 6)); }
    { const z = el$('mjzap'), b = R.st === 'fly' && !R.dead ? target() : null; z.classList.toggle('hot', !!b && R.load <= 0); T.bring.visible = !!b; if (b) { T.bring.position.set(b.x, b.y, b.z - .5); T.bring.scale.setScalar(1 + Math.sin(t * 9) * .1); } z.style.setProperty('--c', (1 - Math.min(1, R.load / RELOAD)).toFixed(2)); }
    const zc = ZONES[zoneOf(R.z)], k = snap ? 1 : 1 - Math.exp(-2.5 * dt), u = sky.material.uniforms; u.a.value.lerp(C.set(zc[0]), k); u.b.value.lerp(C.set(zc[1]), k); S.fog.color.copy(u.b.value); ground.material.color.lerp(C.set(zc[2]), k); T.hill.material.color.copy(ground.material.color).lerp(u.b.value, .25);
    ground.position.z = R.z; gtex.offset.y = -(R.z / 5) % 1; sky.position.z = R.z;
    T.hz.forEach((h, i) => { while (h.z < R.z - 60) h.z += 60 * 17; while (h.z > R.z + 960) h.z -= 60 * 17; T.hill.setMatrixAt(i, M.compose(P3.set(h.s * h.x, 0, h.z), Q.identity(), SC.set(h.w, h.h, h.w))); }); T.cz.forEach((h, i) => { while (h.z < R.z - 40) h.z += 26 * 40; while (h.z > R.z + 1000) h.z -= 26 * 40; T.cl.setMatrixAt(i, M.makeTranslation(h.x, h.y, h.z)); }); T.hill.instanceMatrix.needsUpdate = T.cl.instanceMatrix.needsUpdate = true;
    const g = T.ride, fly = R.st === 'fly'; if (fly) R.pitch = damp(R.pitch, clamp(R.vy * .014, -.32, .32), 6, dt); if (R.st === 'end' || R.st === 'quiz') R.pitch = damp(R.pitch, 0, 8, dt); if (!R.dead || !fly) R.roll = damp(R.roll, fly && !R.dead ? clamp(R.vx * .012, -.34, .34) : 0, 6, dt); if (R.dead && fly) R.roll += dt * 5; if (R.spinV > 0) { const s = Math.min(R.spinV, dt * 13); R.spinV -= s; flip += s; } else flip = 0;
    g.position.set(R.x, R.y, R.z); g.rotation.set(-R.pitch, 0, R.roll + flip, 'YXZ'); g.wheels?.forEach(w => w.rotation.x += R.v * dt * 1.5); T.fl.forEach((f, i) => { f.visible = !!R.push && fly; f.scale.set(1, .7 + Math.random() * .7 + (R.turbo > 0 ? .8 : 0), 1); f.material.color.set(R.turbo > 0 ? ['#ff6fae', '#ffd23f', '#7ff5ff'][Math.floor(t * 14 + i) % 3] : '#7ff5ff'); });
    T.shield.visible = fly && R.safe > 0; if (T.shield.visible) { T.shield.position.set(R.x, R.y + 1.4, R.z); T.shield.material.opacity = .3 * Math.min(1, R.safe); }
    G.animPerson(T.yo, dt); T.sh.visible = R.z > 1; T.sh.position.set(R.x, .06, R.z); const sk = 1 + R.y * .03; T.sh.scale.set(sk, sk * 1.5, 1); T.sh.material.opacity = .42 / sk;
    T.ws.visible = T.giant.visible && R.W.z - R.z < 330;
    let nx = null; if (fly && !R.dead) for (const o of R.O) if (!o.dead && (o.k === 'tv' || o.k === 'f') && o.z > R.z + 5 && o.z < R.z + 90 && (!nx || o.z < nx.z)) nx = o;
    T.ring.visible = T.aim.visible = !!nx; if (nx) { T.aim.position.set(R.x, R.y + 1, nx.z - .6); T.ring.position.set(nx.x, nx.y, nx.z - .5); T.ring.scale.setScalar(1.1); T.ring.material.color.set(Math.abs(nx.x - R.x) < 4 && Math.abs(nx.y - R.y - 1) < 3.6 ? '#3dff8a' : '#ffffff'); }
    const tm = el$('mjmark'), help = nx && (data().stickTVs || 0) < 6; tm.classList.toggle('on', !!help); if (help) tm.style.transform = `translate(${-nx.x * stick.px}px,${(MIDY - nx.y + 1) * stick.px}px)`;
    // Camera
    R.shake = Math.max(0, R.shake - dt * 1.8); const sh = calm() ? 0 : R.shake * .5; const tall = innerHeight > innerWidth; const fx = tall ? .81 : .7; let cx = R.x * fx, cy = tall ? R.y * .66 + 10.4 : R.y * .7 + 7.5, cz = R.z - (tall ? 17.5 : 19) - R.v * .03, lx = cx, ly = tall ? R.y * .52 + 7.6 : R.y * .7 + 3.6, lz = R.z + 16; if (R.st === 'aim') { cx = 3.4; cy = R.y + 6.5; cz = R.z - 13; lx = -2.6; ly = R.y - (tall ? 7 : 5); lz = R.z + 12; } if (R.st === 'end') { const a = R.t * .35 + 2.6; cx = R.x + Math.sin(a) * 11; cz = R.z + Math.cos(a) * 11; cy = R.y + 4.5; lx = R.x; ly = R.y + (tall ? -2.6 : 0); lz = R.z; } if (cz < 0 && (R.st === 'run' || R.st === 'fly')) cy = Math.max(cy, (cz < -RAMP_LEN ? RAMP_TOP : rampY(cz)) + 5.5); cy = Math.max(cy, 3.2);
    const c = T.cam || (T.cam = { p: new V3(), l: new V3() }), ck = snap ? 1 : 1 - Math.exp(-(R.st === 'fly' || R.st === 'run' ? 7 : 4) * dt); c.p.x = lerp(c.p.x, cx, ck); c.p.y = lerp(c.p.y, cy, ck); c.p.z = R.st === 'fly' || R.st === 'run' ? (c.off = lerp(c.off ?? -14, cz - R.z, ck), R.z + c.off) : (c.p.z = lerp(c.p.z, cz, ck), c.off = c.p.z - R.z, c.p.z); c.l.set(lerp(c.l.x, lx, ck), lerp(c.l.y, ly, ck), lz);
    cam.position.set(c.p.x + (Math.random() - .5) * sh, c.p.y + (Math.random() - .5) * sh, c.p.z); P3.copy(c.l); P3.x += X0; cam.lookAt(P3); const f = (tall ? 70 : 54) + (R.st === 'fly' || R.st === 'run' ? clamp((R.v - 25) * .35, 0, 16) + (R.turbo > 0 ? 7 : 0) : 0); R.fov = snap || !R.fov ? f : damp(R.fov, f, 5, dt); cam.fov = R.fov; cam.aspect = innerWidth / innerHeight; { const on = R.st === 'fly' || R.st === 'run'; R.lift = snap ? 0 : damp(R.lift || 0, on ? (tall ? .13 : 0) : 0, 5, dt); const side = tall ? 0 : (R.side = snap ? 0 : damp(R.side || 0, on ? -(2 * SIDE * stick.px + 2 * BALL + 30) / 2 : 0, 5, dt)); cam.setViewOffset(innerWidth, innerHeight, side, R.lift * innerHeight, innerWidth, innerHeight); } // room for the pad cam.updateProjectionMatrix();
  }
  let tvt = 0, slowT = 1 / 60, evenT = 1 / 60, frames = 0; function frame(dt) {
    // Even out uneven frames, and draw fewer dots if the phone cannot keep up. Both would look like jumpy steering.
    slowT = lerp(slowT, dt, .02); if (++frames > 200 && slowT > .024 && !G.eased) { G.eased = true; G.R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35)); G.resize(); } evenT = lerp(evenT, dt, .2); dt = evenT;
    const real = dt; if (R.stop > 0) { R.stop -= dt; dt *= .12; } const lesson = R.st === 'fly' && R.airT > .45 && !data().stick; if (lesson) { R.slow += real; dt *= .16; if (R.moved > 70 || R.slow > 9) { data().stick = true; pop(R.moved > 70 ? 'THAT IS IT!' : 'GO!'); } }
    // The first time he meets a bug or a Zevo, the game slows down for a moment and says what to do.
    if (R.st === 'fly' && !lesson) { const N = data().met, o = R.slowT <= 0 && R.O.find(o => !o.dead && TIPS[o.k] && !N[TIPS[o.k][2]] && o.z - R.z < 46); if (o) { N[TIPS[o.k][2]] = 1; R.slowT = o.k === 'x' ? 5 : 2; const p = el$('mjtip'); p.textContent = TIPS[o.k][0]; p.style.background = TIPS[o.k][1]; G.speak(TIPS[o.k][0]); } if (R.slowT > 0) { R.slowT -= real; dt *= R.O.some(o => o.k === 'x' && !o.dead && !o.aimed && o.z > R.z && o.z < R.z + 55) ? .12 : .25; } } el$('mjtip').classList.toggle('on', R.st === 'fly' && R.slowT > 0);
    stickMove(real); if (!paused) sim(dt, real); view(false, dt); tvt += real; if (tvt > .066) { tvt = 0; const ch = G.chan(0); ch.draw(ch.cx, performance.now() / 1000); ch.tex.needsUpdate = true; }
    if (R.st === 'fly' && (R.airT > 6 || R.moved > 160)) el$('mjhint').classList.remove('on');
    music(real); G.R.render(S, cam);
  }
  function music(dt) { if (!ac || ac.state !== 'running' || !G.save.set.music) return; beatT -= dt; if (beatT > 0) return; const fast = R.st === 'fly' || R.st === 'run'; beatT += fast ? .19 : .3; if (beatT < 0) beatT = .1; const n = beat++ % 32, key = [0, -4, 3, -2][Math.floor(n / 8)], f = 110 * Math.pow(2, (key + (zoneOf(R.z) % 3) * 2) / 12); if (n % 2 === 0 || fast) tone(f * (n % 4 === 2 ? 2 : 1), .16, 'triangle', 0, .16, 0, musicG); if (fast && n % 4 === 0) tone(90, .13, 'sine', 0, .3, 45, musicG); if (n % 4 === 2) tone(f * [4, 6, 5, 8][(n >> 2) % 4], .25, 'triangle', 0, .05, 0, musicG); }

  // ---------- Buttons and words ----------
  const el$ = id => ui$.querySelector('#' + id); let popT;
  function pop(t) { const p = el$('mjpop'); p.textContent = t; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); clearTimeout(popT); popT = setTimeout(() => p.classList.remove('on'), 1000); }
  function hud(hit) { const d = el$('mjd'); d.textContent = R.score; if (hit) { d.classList.remove('hit'); void d.offsetWidth; d.classList.add('hit'); } [...el$('mjcells').children].forEach((c, i) => c.classList.toggle('off', i >= R.lives)); el$('mjcells').classList.toggle('low', R.lives === 1); }
  let paused = false;
  function finish() {
    if (R.st === 'end') return; R.st = 'end'; el$('mjquiz').classList.remove('on'); R.roll %= TAU; R.t = 0; el$('mjhint').classList.remove('on'); if (R.auto) return; const D = data(), old = D.hi, rec = R.score > old; D.runs++; D.pace = R.pace; D.hi = Math.max(old, R.score); const rides = [], home = [];
    for (const i of R.newWalls) { D.ride = i + 1; rides.push(RIDES[i + 1].n); const p = PRIZES[i]; if (GIFTS[p]) { G.giveGift(p); home.push(GIFTS[p].name); } } if (rides.length) setRide(); G.persist(); T.yo.pose = 'cheer'; if (rec || rides.length) { burst(R.x, R.y + 4, R.z, 50, 1); G.sfx('win'); }
    const next = GIANTS[D.walls], left = next == null ? 0 : next - R.n + 3; R.end = { rec, line: rides.length ? `You won the ${rides.join(' and the ')}!${home.length ? ` For your world: ${home.join(' and ')}.` : ''}` : left > 0 && left <= 4 ? 'So close to a new ride!' : '' };
    const run = R; setTimeout(() => { if (R === run && G.arcade) endCard(); }, rides.length ? 900 : 450);
  }

  // ---------- Recharging: multiplication ----------
  // The level moves by itself: three right in a row (first try) goes up, two misses in a row goes down. Missed ones come back later.
  const TABLES = [[[2, 10], 5], [[2, 5, 10], 10], [[3, 4], 10], [[6, 9], 10], [[7, 8], 10], [[6, 7, 8, 9, 11, 12], 12]]; // which tables, and up to what number
  const mul = () => { const D = data(); return D.mul || (D.mul = { lv: 0, run: 0, miss: [] }); };
  function ask(used) {
    const m = mul(), old = m.miss.find(q => !used.has(q)); let a, b, key, n = 0;
    if (old && Math.random() < .5) [a, b] = old.split('x').map(Number); else do { const [t, top] = TABLES[Math.random() < .25 ? Math.floor(Math.random() * (m.lv + 1)) : m.lv]; a = pick(t); b = 2 + Math.floor(Math.random() * (top - 1)); } while (used.has(Math.min(a, b) + 'x' + Math.max(a, b)) && n++ < 40);
    key = Math.min(a, b) + 'x' + Math.max(a, b); used.add(key); if (Math.random() < .5) [a, b] = [b, a];
    const ok = a * b, near = shuffle([a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, ok + 1, ok + 2, ok + 10].filter((v, i, L) => v > 0 && v !== ok && L.indexOf(v) === i)).slice(0, 3); return { a, b, ok, key, picks: [ok, ...near].sort((x, y) => x - y) };
  }
  function graded(q, first) { const m = mul(); m.miss = m.miss.filter(k => k !== q.key); if (first) { m.run = Math.max(0, m.run) + 1; if (m.run >= 3) { m.run = 0; m.lv = Math.min(TABLES.length - 1, m.lv + 1); } } else { m.miss = [...m.miss, q.key].slice(-8); m.run = Math.min(0, m.run) - 1; if (m.run <= -2) { m.run = 0; m.lv = Math.max(0, m.lv - 1); } } G.persist(); }
  function quiz() {
    R.st = 'quiz'; R.t = 0; R.stop = 0; R.vy = 0; R.roll %= TAU; stick.id = null; stick.x = stick.y = 0; el$('mjstick').classList.remove('held'); for (const k of ['mjhint', 'mjtip', 'mjpop']) el$(k).classList.remove('on');
    const run = R, box = el$('mjquiz'), used = new Set(), live = () => R === run && R.st === 'quiz' && G.arcade, later = (f, s) => setTimeout(() => { if (live()) f(); }, s * 1000); let n = 0, got = 0; const cells = ['', '', ''];
    const next = () => {
      if (n === LIVES) return got ? recharge(got) : finish(); const q = ask(used); let tries = 0, open = false;
      box.innerHTML = `<div class="mjqc">${cells.map((c, i) => `<i class="${c || (i === n ? 'now' : '')}"></i>`).join('')}</div><p>Recharge!</p><b class="mjq">${q.a} × ${q.b} = <span>?</span></b><div class="mjrows"></div><div class="mjpicks">${q.picks.map(v => `<button>${v}</button>`).join('')}</div><button class="mjstop">Stop here</button>`; box.classList.add('on');
      const B = [...box.querySelectorAll('.mjpicks button')], cell = box.querySelectorAll('.mjqc i')[n], ans = box.querySelector('.mjq span'); G.speak(`What is ${q.a} times ${q.b}?`); later(() => { open = true; }, .45); // the short wait keeps a busy thumb from answering by accident
      const close = ok => { open = false; ans.textContent = q.ok; B.forEach((b, i) => { b.className = q.picks[i] === q.ok ? 'yes' : 'no'; }); cells[n] = ok ? 'full' : 'miss'; cell.className = cells[n]; n++; };
      B.forEach((b, i) => tapOn(b, () => {
        if (!open || !live() || b.className) return; tries++;
        if (q.picks[i] === q.ok) { graded(q, tries === 1); got++; close(true); tone(note(n + 1), .3, 'triangle', 0, .16); tone(note(n + 3), .4, 'triangle', .1, .16); buzz(15); later(next, .9); }
        else if (tries === 1) { b.className = 'no'; tone(240, .2, 'triangle', 0, .1, 190); const r = box.querySelector('.mjrows'); r.innerHTML = `<div style="--n:${q.b};--h:${q.a > 7 ? 2.7 : 1.6}">${'<u></u>'.repeat(q.a * q.b)}</div><small>${q.a} rows of ${q.b}. Count and try again.</small>`; r.classList.add('on'); G.speak(`Try again. ${q.a} rows of ${q.b}.`); }
        else { graded(q, false); close(false); tone(240, .2, 'triangle', 0, .1, 190); G.speak(`${q.a} times ${q.b} is ${q.ok}.`); later(next, 2.6); }
      }));
      tapOn(box.querySelector('.mjstop'), () => { if (!live()) return; G.sfx('click'); G.hush(); finish(); });
    };
    next();
  }
  function recharge(n) { el$('mjquiz').classList.remove('on'); R.st = 'fly'; R.dead = 0; R.lives = n; R.airT = 0; R.vx = R.vy = 0; R.v = 30; R.safe = 3; R.ease = 1; R.turbo = 0; stickMove(); T.yo.pose = 'glide'; hud(); pop('RECHARGED!'); tone(160, .6, 'sine', 0, .22, 760); hiss(.6, .16, 1100); buzz(25); }
  function endCard() {
    const D = data(), e = R.end, box = el$('mjend'); box.innerHTML = `<b class="mjnum">${R.score}</b>${e.rec ? '<em>New best!</em>' : `<small>Best: ${D.hi}</small>`}${e.line ? `<p>${e.line}</p>` : ''}<button id="mjagain">Play again</button>${D.walls ? `<button id="mjride">${svg('wheel')}<span>Ride: ${RIDES[D.ride].n}</span></button>` : ''}`; box.classList.add('on');
    tapOn(el$('mjagain'), () => { G.sfx('click'); reset(); R.t = 1; launch(); }); if (D.walls) tapOn(el$('mjride'), () => { D.ride = (D.ride + 1) % (Math.min(D.walls, RIDES.length - 1) + 1); G.persist(); G.sfx('pop'); setRide(); T.yo.pose = 'cheer'; el$('mjride').querySelector('span').textContent = 'Ride: ' + RIDES[D.ride].n; });
  }
  function makeUI() {
    ui$ = document.createElement('div'); ui$.id = 'mj'; ui$.innerHTML = `<div id="mjpad"></div><button id="mjx" aria-label="Back to the island">${svg('x')}</button><div id="mjhead"><b id="mjd">0</b><div id="mjcells"><i></i><i></i><i></i></div></div><div id="mjpop"></div><div id="mjstick"><div id="mjhint"><b>Hold the ball and slide it</b></div><div class="mjline"></div><div id="mjmark">${svg('tv')}</div><div id="mjball"></div></div><button id="mjzap" aria-label="Shoot a Zevo">${svg('zap')}</button><div id="mjtip"></div><div id="mjaim"><h2>SIGNAL SMASH</h2><p>Smash every TV</p><button id="mjgo">Play</button><small id="mjbest"></small></div><div id="mjquiz"></div><div id="mjend"></div>`; document.body.append(ui$);
    // Only the stick steers. Touching the rest of the screen does nothing.
    const pad = el$('mjstick'), at = e => { const b = pad.getBoundingClientRect(); stick.fx = e.clientX - b.left - b.width / 2; stick.fy = e.clientY - b.top - b.height / 2; };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); if (stick.id !== null) return; G.audioOn(); at(e); stick.id = e.pointerId; stick.ox = stick.fx - stick.x; stick.oy = stick.fy - stick.y; stick.far = Math.hypot(stick.ox, stick.oy) > 58; pad.classList.add('held'); try { pad.setPointerCapture(e.pointerId); } catch (x) { } }); // grabbing the ball never makes it jump; touching elsewhere on the pad slides it over
    pad.addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; const x = stick.x, y = stick.y; at(e); stickMove(); if (R.st === 'fly') R.moved += Math.hypot(stick.x - x, stick.y - y); });
    const up = e => { if (e.pointerId === stick.id) { stick.id = null; pad.classList.remove('held'); } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, up); addEventListener('resize', () => { if (G.arcade) { stick.x = stick.y = 0; stick.id = null; pad.classList.remove('held'); stickSize(); } });
    tapOn(el$('mjgo'), launch, true); tapOn(el$('mjzap'), shoot, true); tapOn(el$('mjx'), leave); const K = {}, KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 's' }; const key = (e, d) => { const k = KEY[e.code]; if (!G.arcade || !k) return; e.preventDefault(); e.stopPropagation(); if (d && !e.repeat && R.st === 'aim') { if (k === 's') launch(); return; } if (k === 's' && d && !e.repeat) shoot(); K[k] = d; }; addEventListener('keydown', e => key(e, true), true); addEventListener('keyup', e => key(e, false), true); setInterval(() => { if (!G.arcade || R.st !== 'fly') return; const x = (K.l ? 1 : 0) - (K.r ? 1 : 0), y = (K.u ? 1 : 0) - (K.d ? 1 : 0); if (x || y) { R.moved += 3; stick.x = clamp(stick.x - x * 5, -SIDE * stick.px, SIDE * stick.px); stick.y = clamp(stick.y - y * 5, -(HIGH - LOW) / 2 * stick.px, (HIGH - LOW) / 2 * stick.px); } }, 16);
  }

  // ---------- Going in and out ----------
  const enter = async () => { G.lock = true; G.ui.refresh(); G.ui.hush(); G.sfx('up'); await G.ui.fade(true); G.hush(); if (!S) { build(); makeUI(); } amb?.gain.setTargetAtTime(0, ac.currentTime, .2); setRide(); ui$.classList.add('on'); reset(); ready(); G.arcade = frame; await G.ui.fade(false); if (!data().runs) G.speak('Hold the yellow ball and slide it to fly. Smash every TV!'); };
  const leave = async () => { G.sfx('click'); G.hush(); if ((R.st === 'fly' && R.z > 0) || R.st === 'quiz') finish(); G.persist(); await G.ui.fade(true); G.arcade = null; ui$.classList.remove('on'); el$('mjend').classList.remove('on'); G.lock = false; G.resize(); G.snapCam = true; G.ui.refresh(); await G.ui.fade(false); };
  G.smashPlay = enter;

  // ---------- The ramp in the world that Yo walks up to ----------
  G.initSmash = () => {
    const s = openSpots(91, 1, 1, (x, z) => { const d = Math.hypot(x - 8, z - 52); return d > 9 && d < 34; })[0] || { x: 16, z: 60, y: heightAt(16, 60) }; G.smashAt = s;
    const g = new THREE.Group(), b = new Build(), n = 9, h = k => 3.6 * Math.pow(k, 1.8); for (let i = 0; i < n; i++) { const z0 = -4 + i / n * 7, y = h((i + .5) / n), a = Math.atan2(h((i + 1) / n) - h(i / n), 7 / n); b.box(3.4, .3, .95, i % 2 ? '#2f6bff' : '#3f7bff', 0, y + .15, z0 + .4, { rx: -a }); for (const x of [-1.8, 1.8]) b.box(.25, y + .7, .8, i % 2 ? '#ffc21f' : '#ffffff', x, y / 2 + .25, z0 + .4); } for (const x of [-2.6, 2.6]) b.cyl(.14, .16, 8, 8, '#ffffff', x, 4, 1.4); g.add(b.mesh(G.mats.own));
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const c = cv.getContext('2d'); c.fillStyle = '#e8313a'; c.fillRect(0, 0, 512, 192); c.fillStyle = '#ffd23f'; for (let i = 0; i < 16; i++) for (const y of [14, 178]) { c.beginPath(); c.arc(16 + i * 32, y, 7, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(72, 800); c.fillText('SIGNAL', 256, 64); c.fillText('SMASH', 256, 134); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.PlaneGeometry(6.4, 2.4), sm = new THREE.MeshBasicMaterial({ map: t }); for (const r of [0, Math.PI]) { const m = new THREE.Mesh(sg, sm); m.position.set(0, 7.6, 1.4 + (r ? -.1 : .1)); m.rotation.y = r; g.add(m); }
    const car = G.makeTruck(); car.scale.setScalar(.8); car.position.set(0, 1.75, .3); car.rotation.x = -.55; g.add(car); const tv = tvMesh(); tv.scale.setScalar(.6); g.add(tv); G.tvs.push({ m: tv.children[1], ch: 0, far: 90 });
    g.position.set(s.x, s.y, s.z); g.rotation.y = Math.atan2(6 - s.x, 48 - s.z) + Math.PI; G.island.add(g); G.ticks.push(() => { car.position.y = 1.75 + Math.sin(G.t * 2) * .08; tv.position.set(0, 5 + Math.sin(G.t * 1.7) * .25, 4.6); tv.rotation.y = Math.sin(G.t * .8) * .5; }); G.addCol({ x: s.x, z: s.z, r: 3, y0: s.y - 2, y1: s.y + 6, nostand: true }); G.things.push({ x: s.x, z: s.z, r: 6.2, label: 'Play!', icon: 'play', act: enter });
    // Fast way in from the first screen
    const q = document.createElement('button'); q.id = 'playsmash'; q.textContent = 'Go to Signal Smash'; el('play').after(q); tapOn(q, async () => { if (G.mode !== 'title') return; G.save.seen = G.save.met = true; const a = Math.atan2(6 - s.x, 48 - s.z); G.save.at = [+(s.x + Math.sin(a) * 7.5).toFixed(1), +(s.z + Math.cos(a) * 7.5).toFixed(1)]; await G.play(); G.P.yaw = a + Math.PI; G.camYaw = a; G.snapCam = true; G.ui.toast('Walk to the ramp and tap Play!', 4); });
  };

  // For tuning: plays by itself, without drawing. skill 0 to 1.
  // It aims like a person: it needs a moment to see each new thing, its finger has a top speed, and it is a little off.
  G.smashBot = (skill, runs = 1) => { const out = [], dt = 1 / 60; for (let r = 0; r < runs; r++) { reset(); R.auto = true; R.t = 1; launch(); let n = 0, cur = null, seen = 0; while (R.st !== 'end' && n++ < 60 * 200) { const L = R.O.filter(o => !o.dead && !o.passed && o.z > R.z + 1), o = L.find(o => o.k !== 'x'), b = L.find(o => o.k === 'x' && o.z < R.z + 30); if (o !== cur) { cur = o; seen = 0; } seen += dt; for (const q of [o, b]) if (q && q.e == null) { q.e = (Math.random() - .5) * (1 - skill) * 14; q.f = (Math.random() - .5) * (1 - skill) * 12; q.see = Math.random() < .4 + skill * .6; } if (o && seen > .5 - skill * .3) { let x = o.x + o.e; if (b && b.see && Math.abs(b.x - R.x) < 6 && Math.abs(b.y - R.y - 1) < 5) x = b.x + (o.x < b.x ? -7 : 7); if (b && b.see && b.z < R.z + 24) shoot(); const m = (18 + skill * 34) * dt; R.tx += clamp(x - R.tx, -m, m); R.ty += clamp(o.y - 1 + o.f - R.ty, -m, m); } sim(dt); if (R.W.hit) wallDraw(dt); } out.push(R.score + '/' + Math.round(R.airT) + 's'); } return out; };
  G.smashAsk = (lv, n) => { const m = mul(), o = m.lv; m.lv = lv; const L = Array.from({ length: n }, () => ask(new Set())); m.lv = o; return L; };
  G.smashState = () => R; G.smashNew = reset;
})();
