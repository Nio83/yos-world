// Signal Smash: a mini game inside the world. Yo surfs a Cybertruck off a giant ramp, smashes flying "No Signal" TVs,
// and spends the bolts he earns on upgrades that send him farther next time. Nothing is lost when a jump ends.
'use strict';
(() => {
  const V3 = THREE.Vector3, X0 = 6000, TAU = Math.PI * 2;
  const RAMP_TOP = 64, RAMP_LEN = 92, LIP = 15, TOP = 30; // the ramp drops from RAMP_TOP to the ground, then kicks up at the lip
  const WALLS = [300, 800, 1500, 2400, 3600, 5000];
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
  const UPS = [['fuel', 'Battery', 'Charge lasts longer', 'charge'], ['speed', 'Engine', 'Fly faster', 'bolt'], ['magnet', 'Magnet', 'Grab from farther away', 'magnet'], ['bounce', 'Bounce', 'Bounce farther when empty', 'spring']];
  Object.assign(ICON, { charge: '<rect x="3" y="7" width="15" height="10" rx="2"/><path d="M21 10v4M11 8.500 8 12h4l-3 3.500"/>', spring: '<path d="M5 20h14M6 16l12-3M6 12l12-3M6 8l12-3"/>', magnet: '<path d="M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0ZM5 8h4M15 8h4"/>', smash: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M12 5l-2 4 4 3-3 5M8 21h8"/>' });
  const MAXUP = 12, cost = l => Math.round(20 * Math.pow(1.46, l) / 5) * 5;
  const MISSIONS = [
    n => ({ k: 'cells', goal: 2 + Math.floor(n / 3), t: g => `Grab ${g} green batteries in one jump` }), n => ({ k: 'gold', goal: 1 + Math.floor(n / 4), t: g => g > 1 ? `Smash ${g} gold TVs in one jump` : 'Smash a gold TV' }), () => ({ k: 'perfect', goal: 1, t: () => 'Hit the green for a perfect launch' }),
    n => ({ k: 'best', goal: 5 + n, t: g => `Grab something ${g} stops in a row` }), n => ({ k: 'used', goal: 1 + Math.floor(n / 6), t: g => g > 1 ? `Use ${g} Zevo turbos in one jump` : 'Save a Zevo, then use its turbo' }), n => ({ k: 'tvs', goal: 8 + n * 2, t: g => `Smash ${g} TVs in one jump` }),
  ];
  // What each thing does. The game slows down and says it the first time he meets one.
  const INFO = { c: ['Green battery: fills your charge', '#1fb873'], g: ['Gold TV: worth 10 bolts', '#ffc21f'], z: ['Zevo: saves a turbo. Tap Turbo to use it!', '#4f7bff'], x: ['Bug: it steals your charge. Steer away!', '#e8313a'] };
  const data = () => G.save.smash || (G.save.smash = { bolts: 0, best: 0, walls: 0, ride: 0, up: { speed: 0, fuel: 0, bounce: 0, magnet: 0 }, mission: 0, runs: 0 });
  const seen = () => data().seen || (data().seen = {});
  const mission = () => { const n = data().mission, m = MISSIONS[n % MISSIONS.length](n); m.text = m.t(m.goal); m.pay = 40 + n * 12; return m; };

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
    T.bolt = inst(new THREE.OctahedronGeometry(.62, 0), new THREE.MeshBasicMaterial({ color: '#ffd23f' }), 130);
    const pg = new Build(); pg.cyl(4.6, 4.9, 1, 22, '#23262f', 0, .5, 0).cyl(4.1, 4.1, .3, 22, '#ff8a2a', 0, 1.05, 0).cyl(2.4, 2.4, .32, 22, '#ffffff', 0, 1.07, 0).cyl(1.2, 1.2, .34, 22, '#ff8a2a', 0, 1.09, 0); T.pad = inst(pg.geo(), G.mats.own, 12);
    const tg = new Build(), cs = ['#e8313a', '#ffc21f', '#2f6bff', '#1fb873', '#8b4dff']; for (let i = 0; i < 6; i++) brickAt(tg, 0, i * 1.44, 0, 3, 3, cs[i % 5]); const t2 = new Build(); for (let i = 0; i < 6; i++) t2.box(3, 1.4, 3, cs[i % 5], 0, i * 1.44 + .7, 0); for (const x of [-.75, .75]) for (const z of [-.75, .75]) t2.cyl(.42, .42, .4, 10, cs[0], x, 8.8, z); T.tow = inst(t2.geo(), G.mats.own, 16);
    // Scenery on both sides: tall block hills
    const hg = new Build(); hg.box(1, 1, 1, '#ffffff', 0, .5, 0).box(.62, .3, .62, '#ffffff', 0, 1.15, 0); T.hill = inst(hg.geo(), new THREE.MeshLambertMaterial({ vertexColors: true }), 60); T.hz = Array.from({ length: 60 }, (_, i) => ({ s: i % 2 ? 1 : -1, z: i * 17, x: 46 + hash2(i, 3) * 90, w: 14 + hash2(i, 5) * 20, h: 8 + hash2(i, 9) * 44 }));
    const cg = new Build(); cg.box(12, 3.4, 7, '#ffffff', 0, 0, 0).box(7, 3, 5, '#ffffff', 1, 2.6, 0); T.cl = inst(cg.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .85 }), 26); T.cz = Array.from({ length: 26 }, (_, i) => ({ x: (hash2(i, 1) - .5) * 200, y: 52 + hash2(i, 2) * 40, z: i * 40 }));
    // Things to grab or dodge. Each has a glow in its own color and a word above it.
    const word = (t, col) => { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 96; const c = cv.getContext('2d'); c.fillStyle = col; pill(c, 4, 4, 376, 88, 30); c.fill(); c.fillStyle = col === '#ffc21f' ? '#12224a' : '#fff'; c.font = FONT(52, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 192, 51); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: x, fog: false, toneMapped: false })); m.scale.set(8, 2, 1); m.position.y = 4.9; return m; };
    const item = (n, t, col, make, r = 3.6) => { const w = word(t, col); return Array.from({ length: n }, () => { const g = new THREE.Group(), h = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .28, depthWrite: false })); g.add(make(g), h, w.clone()); g.visible = false; root.add(g); return g; }); };
    T.pool = { z: item(4, 'TURBO', '#4f7bff', () => { const z = G.makeZevo(4.2); z.position.y = -2.6; z.rotation.y = Math.PI; return z; }),
      c: item(5, 'CHARGE', '#1fb873', () => new Build().cyl(1.45, 1.45, 3.4, 18, '#2fe07a', 0, -.2, 0).cyl(1.5, 1.5, .7, 18, '#14161d', 0, -1.9, 0).cyl(1.5, 1.5, .5, 18, '#14161d', 0, 1.55, 0).cyl(.6, .6, .6, 12, '#f2f4f8', 0, 2.05, 0).box(.9, 1.5, .2, '#ffffff', .2, .35, -1.42, { rz: -.45 }).box(.9, 1.5, .2, '#ffffff', -.2, -.75, -1.42, { rz: -.45 }).mesh(G.mats.own, false)),
      g: item(5, '+10', '#ffc21f', () => { const g = new THREE.Group(), t = tvMesh(); g.add(new Build().rbox(6.3, 4.2, .3, .1, '#ffc21f', 0, 0, .05).mesh(G.mats.own, false), t); return g; }, 4),
      x: item(5, 'BUG', '#e8313a', g => { const b = G.makeBug('#7a2f9c'); b.scale.setScalar(15); b.rotation.y = Math.PI; g.bug = b; return b; }, 3.2) };
    // A small charge bar that rides along with Yo
    const bm = c => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: c, fog: false, depthTest: false, transparent: true, side: THREE.DoubleSide, toneMapped: false })); T.bar = new THREE.Group(); T.barB = bm('#12224a'); T.barF = bm('#3ddc84'); T.barB.scale.set(3.5, .62, 1); T.barB.renderOrder = 10; T.barF.renderOrder = 11; T.bar.add(T.barB, T.barF); T.bar.rotation.y = Math.PI; root.add(T.bar);
    T.sh = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), new THREE.MeshBasicMaterial({ color: '#0b1440', transparent: true, opacity: .35, depthWrite: false })); T.sh.rotation.x = -Math.PI / 2; root.add(T.sh);
    // Words on the wall: how far it is
    const wc = document.createElement('canvas'); wc.width = 512; wc.height = 128; T.wc = wc.getContext('2d'); T.wt = new THREE.CanvasTexture(wc); T.wt.colorSpace = THREE.SRGBColorSpace; T.ws = new THREE.Mesh(new THREE.PlaneGeometry(36, 9), new THREE.MeshBasicMaterial({ map: T.wt, fog: false })); T.ws.rotation.y = Math.PI; root.add(T.ws);
    // Helpers: a ring on the next TV, and an arrow beside the truck that points to it
    const hm = c => new THREE.MeshBasicMaterial({ color: c, fog: false, depthTest: false, transparent: true, toneMapped: false }); T.ring = new THREE.Mesh(new THREE.TorusGeometry(4, .28, 8, 36), hm('#ffd23f')); T.ring.renderOrder = 8; root.add(T.ring);
    const as = new THREE.Shape(); as.moveTo(0, 1.5); as.lineTo(1.25, -.1); as.lineTo(.5, -.1); as.lineTo(.5, -1.3); as.lineTo(-.5, -1.3); as.lineTo(-.5, -.1); as.lineTo(-1.25, -.1); as.closePath(); const am = hm('#ffd23f'); am.side = THREE.DoubleSide; T.arrow = new THREE.Mesh(new THREE.ShapeGeometry(as), am); T.arrow.renderOrder = 9; root.add(T.arrow);
    // Boost flames
    T.fl = [-.6, .6].map(x => { const m = new THREE.Mesh(new THREE.ConeGeometry(.5, 3.6, 10), new THREE.MeshBasicMaterial({ color: '#7ff5ff', transparent: true, opacity: .9 })); m.rotation.x = -Math.PI / 2; m.position.set(x, .9, -4.4); return m; });
    T.ride = new THREE.Group(); root.add(T.ride);
  }
  function setRide() { const r = RIDES[data().ride], g = T.ride; g.clear(); const car = r.make(); g.add(car, ...T.fl); g.wheels = car.wheels; const L = G.save.look, w = T.yo = G.makePerson({ mat: G.mats.own, skin: SKINS[L.skin], hair: HAIRC[L.hair], shirt: SHIRTS[L.shirt], style: L.style, cap: SHIRTS[(L.shirt + 1) % 6] }); w.pose = 'cheer'; w.g.position.set(0, r.top ?? 2, -.1); w.sp = 0; g.add(w.g); }

  // The finger. Wherever it lands is "here"; every drag after that moves the truck the same way by the same amount.
  const finger = { x: 0, y: 0, sx: 0, sy: 0, x0: 0, y0: 0 }, SIDE = 20, LOW = 1.2, GAIN = () => 36 / Math.min(innerWidth, 430);
  function anchor() { const F = finger; F.sx = F.x; F.sy = F.y; F.x0 = R.tx; F.y0 = R.ty = clamp(R.y, LOW, TOP - 1); }

  // ---------- One jump ----------
  function reset() {
    const D = data(); R = { st: 'aim', t: 0, x: 0, y: rampY(-RAMP_LEN) + .1, z: -RAMP_LEN - 3, vy: 0, v: 0, tx: 0, ty: 16, kick: 0, hold: false, fuel: 1, turbo: 0, tvs: 0, combo: 0, best: 0, zev: 0, used: 0, cells: 0, gold: 0, empty: 0, sc: 0, ST: [], slowT: 0, pads: 0, bolts: 0, perfect: 0, wall: zoneOf(0), newWalls: [], shake: 0, stop: 0, pitch: 0, roll: 0, spin: 0, spinV: 0, sm: 0, gz: 14, seg: 0, O: [], B: [], ph: Math.random() * TAU, m: mission(), fov: 0, airT: 0, moved: 0, slow: 0 };
    T.d.forEach(d => d.l = 0); for (const k in T.pool) T.pool[k].forEach(g => { g.visible = false; g.o = null; }); for (let i = 0; i < T.tv.n; i++) T.tv.set(i, 0, 0, 0, 0, 0, 0, 0); T.free = Array.from({ length: T.tv.n }, (_, i) => i); T.bf = Array.from({ length: 130 }, (_, i) => i); T.pf = [...Array(12).keys()]; T.tf = [...Array(16).keys()];
    for (const [m, n] of [[T.bolt, 130], [T.pad, 12], [T.tow, 16]]) { for (let i = 0; i < n; i++) m.setMatrixAt(i, HIDE); m.instanceMatrix.needsUpdate = true; }
    makeWall(0); gen(); view(true); hud(); el$('mjaim').classList.add('on'); el$('mjend').classList.remove('on'); el$('mjhint').classList.remove('on'); el$('mjd').textContent = '0 m'; el$('mjprog').style.width = '0'; el$('mjpop').classList.remove('on'); el$('mjtip').classList.remove('on'); el$('mjmis').textContent = R.m.text; T.yo.pose = 'wave';
  }
  function makeWall(i) { const z = WALLS[i]; R.W = { i, z: z ?? 1e9, hit: false, p: [] }; T.ws.visible = T.giant.visible = z != null; if (z == null) { for (let k = 0; k < 100; k++) T.wall.set(k, 0, 0, 0, 0, 0, 0, 0); T.wall.done(); return; } for (let k = 0; k < 100; k++) { const c = k % 10, r = Math.floor(k / 10); R.W.p.push({ x: (c - 4.5) * 5.5, y: 2 + r * 3.3, z, rx: 0, ry: 0, rz: 0, vx: 0, vy: 0, vz: 0 }); } const c = T.wc; c.fillStyle = '#e8313a'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#fff'; c.font = FONT(66, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(data().walls > i ? `${z} m` : 'SMASH ME!', 256, 68); T.giant.visible = true; T.giant.position.set(0, 18, z); T.wt.needsUpdate = true; T.ws.position.set(0, 40, z - .6); wallDraw(0); }
  function wallDraw(dt) { const W = R.W; if (!W.p.length) return; if (!W.hit) { if (!dt) { for (let k = 0; k < 100; k++) T.wall.set(k, 0, 0, 0, 0, 0, 0, 0); T.wall.done(); } return; } let live = false; W.p.forEach((p, k) => { if (W.hit) { p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.vx * .1 * dt; p.rz += p.vz * .04 * dt; } if (p.y > -6) live = true; T.wall.set(k, p.x, p.y, p.z, p.rx, p.ry, p.rz, p.y > -6 ? 1 : 0); }); T.wall.done(); if (W.hit && (!live || W.z < R.z - 90)) makeWall(W.i + 1); }

  // Every stop is a choice between two or three things, too far apart to grab them all.
  function gen() {
    while (R.gz < R.z + 200) {
      R.gz += 50 + zoneOf(R.gz) * 2; const n = R.seg++, z = R.gz, zone = zoneOf(z), s = Math.random() < .5 ? -1 : 1, r = Math.random(), X = 12, lo = 5, mid = 14, hi = 24; if (WALLS.some(w => Math.abs(w - z) < 26)) continue;
      const st = { z, hit: false }; R.ST.push(st); cur = st; R.sc++; const need = n > 0 && (R.sc > 2 || R.fuel < .35);
      const tvs = (x, y, k) => { for (let i = 0; i < k; i++) put('tv', x, y, z + i * 9); trail(x, y, z); };
      if (n === 0) tvs(0, mid, 2);
      else if (need) { R.sc = 0; const y = pick([lo, mid, hi]); put('c', s * X, y, z); if (zone >= 1 && r < .55) put('x', s * 1, y, z - 6); if (r < .5) { put('g', -s * X, y > 20 ? lo : hi, z); } else tvs(-s * X, pick([lo, mid, hi]), 2); }
      else if (r < .3) { tvs(s * X, pick([lo, mid]), 3); put('g', -s * X, hi, z); }
      else if (r < .52) { put('z', s * X, hi, z); tvs(-s * X, lo, 3); }
      else if (r < .76) { put('p', s * X, 0, z); put('t', s * X, 0, z + 24); put('g', s * -4, hi, z); trail(s * -4, hi, z); }
      else { tvs(-X, mid, 2); tvs(X, mid, 2); put(zone >= 1 ? 'x' : 'g', 0, zone >= 1 ? mid : hi, z); }
    } cur = null;
  }
  let cur = null; const trail = (x, y, z) => { for (let k = 1; k < 4; k++) put('b', x, y, z - 4 - k * 4); };
  function put(k, x, y, z) {
    const f = k === 'tv' ? T.free : k === 'b' ? T.bf : k === 'p' ? T.pf : k === 't' ? T.tf : null; let i; if (f) { if (!f.length) return; i = f.pop(); } else { i = T.pool[k].find(g => !g.o); if (!i) return; }
    const o = { k, i, x, y, z, st: cur, ph: Math.random() * 9 }; if (!f) { i.o = o; i.visible = true; i.position.set(x, y, z); } if (k === 'p') { T.pad.setMatrixAt(i, M.makeTranslation(x, 0, z)); T.pad.instanceMatrix.needsUpdate = true; } if (k === 't') { T.tow.setMatrixAt(i, M.makeTranslation(x, 0, z)); T.tow.instanceMatrix.needsUpdate = true; } R.O.push(o); return o;
  }
  function drop(o) {
    o.dead = true; if (o.k === 'tv') { T.tv.set(o.i, 0, 0, 0, 0, 0, 0, 0); T.free.push(o.i); } else if (o.k === 'b') { T.bolt.setMatrixAt(o.i, HIDE); T.bf.push(o.i); } else if (INFO[o.k]) { o.i.visible = false; o.i.o = null; } else { const m = o.k === 'p' ? T.pad : T.tow; m.setMatrixAt(o.i, HIDE); m.instanceMatrix.needsUpdate = true; (o.k === 'p' ? T.pf : T.tf).push(o.i); }
  }
  const COLS = ['#e8313a', '#ffc21f', '#2f6bff', '#1fb873', '#8b4dff', '#ffffff'];
  function burst(x, y, z, n, pw = 1, cols = COLS, sz = 1) { for (let i = 0; i < n; i++) { const d = T.d[T.di], a = Math.random() * TAU, s = (4 + Math.random() * 11) * pw; d.l = d.L = .8 + Math.random() * .6; d.x = x; d.y = y; d.z = z; d.vx = Math.cos(a) * s; d.vy = (Math.random() - .2) * s; d.vz = R.v * (.55 + Math.random() * .6); d.r = Math.random() * 9; d.s = (.6 + Math.random() * .6) * sz; T.deb.setColorAt(T.di, C.set(pick(cols))); T.di = (T.di + 1) % 260; } T.deb.instanceColor.needsUpdate = true; }

  const SCALE = [0, 2, 4, 7, 9]; const note = n => 261.6 * Math.pow(2, (SCALE[n % 5] + 12 * Math.min(2, Math.floor(n / 5))) / 12);
  const calm = () => G.save.set.calm;
  const mult = () => Math.min(5, 1 + Math.floor(R.combo / 4));
  // He grabbed something at this stop, so his row keeps going.
  function good(o) { if (o.st && !o.st.hit) { o.st.hit = true; const m = mult(); R.combo++; R.best = Math.max(R.best, R.combo); if (mult() > m) { pop(`BOLTS x${mult()}!`); R.spinV = TAU; tone(note(R.combo + 4), .4, 'triangle', .06, .12); } } hud(); }
  function charge(a) { R.fuel = Math.min(1, R.fuel + a); R.empty = 0; const b = el$('mjbat'); b.classList.remove('fill'); void b.offsetWidth; b.classList.add('fill'); }
  function grab(o) {
    drop(o); const k = o.k; if (k === 'x') { if (R.turbo > 0) { R.bolts += 8; pop('ZAP! +8'); G.sfx('zap'); burst(o.x, o.y, o.z, 14, 1, ['#7a2f9c', '#8ab4ff', '#ffffff']); hud(); } else { R.fuel = Math.max(0, R.fuel - .25); R.combo = 0; if (o.st) o.st.hit = true; pop('BUG! LOST CHARGE'); R.shake = .6; tone(220, .4, 'sawtooth', 0, .07, 90); buzz(40); hud(); } return; }
    if (k === 'c') { R.cells++; charge(.4); pop('+ CHARGE'); [0, 2, 4].forEach((n, i) => tone(note(n + 2), .2, 'triangle', i * .07, .14)); burst(o.x, o.y, o.z, 16, 1, ['#2fe07a', '#ffffff']); buzz(20); }
    else if (k === 'z') { R.zaps++; R.zev = Math.min(3, R.zev + 1); pop('TURBO SAVED'); G.sfx('spark'); burst(o.x, o.y, o.z, 14, 1, ['#8ab4ff', '#ffffff']); buzz(20); }
    else { const g = k === 'g'; R.tvs++; if (g) { R.gold++; pop('+' + 10 * mult()); tone(1319, .3, 'triangle', .05, .12); } R.bolts += (g ? 10 : 2) * mult(); burst(o.x, o.y, o.z, g ? 26 : 14, 1, g ? ['#ffc21f', '#fff0a8', '#ffffff'] : COLS); if (!R.wasHeld) R.vy = Math.max(R.vy, 3); R.shake = Math.min(.5, R.shake + .25); if (!R.auto) R.stop = .035; hiss(.12, .16, 2600); tone(note(R.tvs % 12), .22, 'triangle', 0, .15); buzz(8); }
    good(o);
  }
  function useTurbo() { if (R.st !== 'fly' || !R.zev || R.turbo > 0) return; R.zev--; R.used++; R.turbo = 3; R.shake = .6; pop('ZEVO TURBO!'); burst(R.x, R.y + 1, R.z - 3, 24, 1.4, ['#8ab4ff', '#ffffff', '#7ff5ff']); hiss(.5, .25, 4200); tone(200, .7, 'sawtooth', 0, .06, 1500); buzz(35); if (!R.hold) R.ty = Math.max(12, R.y); hud(); }
  const buzz = ms => { try { navigator.vibrate?.(ms); } catch (e) { } };
  function smashWall() {
    const W = R.W, D = data(), i = W.i; W.hit = true; T.ws.visible = false; for (const p of W.p) { const dx = p.x - R.x, dy = p.y - R.y, d = Math.hypot(dx, dy) + 1; p.vx = dx / d * (18 + Math.random() * 16); p.vy = dy / d * 16 + Math.random() * 14; p.vz = R.v * .6 + Math.random() * 46 * Math.max(.2, 1 - d / 40); } burst(R.x, R.y, W.z, 60, 2); R.shake = 1.2; R.stop = R.auto ? 0 : .12; T.giant.visible = false; R.v += 8; if (!R.wasHeld) R.vy = Math.max(R.vy, 5); charge(1); R.bolts += 25 * (i + 1); hiss(.9, .4, 700, 0, 'lowpass'); hiss(.5, .2, 3600); [0, 2, 4, 5, 7].forEach((k, n) => tone(note(k), .5, 'triangle', .08 * n, .13)); buzz(60); R.zone = i + 1;
    if (R.auto) return; if (D.walls <= i) { D.walls = i + 1; R.newWalls.push(i); pop('FULL CHARGE!'); G.speak(`Giant TV smashed! You won the ${RIDES[i + 1].n}! And your charge is full.`); } else pop('FULL CHARGE!');
  }
  function launch() {
    if (R.st !== 'aim' || R.t < .25) return; const p = needle(), off = Math.abs(p - .5), q = off < .085 ? 1 : 1 - (off - .085) * .75; R.perfect = off < .085 ? 1 : 0; R.q = q; R.st = 'run'; R.t = 0; R.v = 6; el$('mjaim').classList.remove('on'); if (R.perfect) { pop('PERFECT! + TURBO'); R.zev = 1; hud(); tone(784, .2, 'triangle', 0, .15); tone(1047, .4, 'triangle', .1, .15); } else if (q > .85) pop('GREAT!'); else pop('GO!'); hiss(1.5, .12, 500, 0, 'lowpass'); T.yo.pose = 'glide'; if (data().runs < 3 || !data().learned) el$('mjhint').classList.add('on');
  }
  const needle = () => .5 + .5 * Math.sin(R.t * (calm() ? 1.7 : 2.7) - 1.2);

  function sim(dt) {
    const D = data(), U$ = D.up, zone = zoneOf(R.z), full = (5.6 + U$.fuel * .5) / (1 + zone * .25 + Math.max(0, R.z) * .001); R.t += dt; // full: seconds of flying on a full charge
    if (R.st === 'aim') { el$('mjn').style.left = needle() * 100 + '%'; return; }
    if (R.st === 'run') { const top = (36 + U$.speed * 1.6) * (.72 + .28 * R.q) * (R.perfect ? 1.08 : 1); R.v = Math.min(top * 1.25, R.v + (30 + top) * dt); R.z += R.v * dt; R.y = rampY(R.z); R.pitch = Math.atan2(rampY(R.z + 1) - rampY(R.z - 1), 2); if (R.z >= 0) { R.st = 'fly'; R.t = 0; R.v = top; R.vy = Math.min(17, 9 + top * .2); R.kick = .6; R.wasKick = true; R.shake = .5; tone(160, .6, 'sine', 0, .22, 760); hiss(.6, .16, 1100); buzz(20); } return; }
    if (R.st === 'end') { R.v = damp(R.v, 0, 3, dt); R.z += R.v * dt; return; }
    // Flying
    const mag = 1 + U$.magnet * .13 + (R.turbo > 0 ? .8 : 0); let push = 0;
    if (R.turbo > 0) { R.turbo -= dt; push = 1; R.v = Math.max(R.v, 52 + U$.speed * 1.6); if (R.turbo <= 0) hud(); }
    R.kick = Math.max(0, R.kick - dt); if (R.kick <= 0 && R.wasKick) { R.wasKick = false; anchor(); }
    const boosting = R.turbo > 0 || (R.hold && R.fuel > 0), held = boosting && R.kick <= 0;
    if (held) { const want = clamp((R.ty - R.y) * 9, -34, 24); R.vy = damp(R.vy, want, 16, dt); if (R.turbo <= 0) R.fuel = Math.max(0, R.fuel - dt * (R.vy > 4 ? 1.5 : R.vy < -3 ? 0 : 1) / full); push = R.vy > -3 ? 1 : 0; if (R.fuel <= 0 && R.turbo <= 0) { pop('OUT OF CHARGE'); tone(330, .5, 'triangle', 0, .12, 110); if (!R.empty++ && !R.resc) { R.resc = 1; put('c', clamp(-R.x * .4, -9, 9), 3.4, R.z + 62); } } }
    else { if (R.wasHeld) R.vy = Math.min(R.vy, 3); const dive = R.hold && R.kick <= 0 && R.ty < R.y - 2; R.vy = clamp(R.vy - (dive ? 44 : 19) * dt, -32, 17); }
    R.wasHeld = held; R.push = push; R.y += R.vy * dt; if (R.y > TOP) { R.y = TOP; R.vy = Math.min(R.vy, 0); } R.x = damp(R.x, R.tx, 15, dt); R.v += R.fuel > 0 && (held || R.y > .2) ? (30 + U$.speed * 1.4 + zone * 1.5 - R.v) * .6 * dt : -R.v * .06 * dt; R.z += R.v * dt; R.airT += dt;
    while (R.ST[0] && R.ST[0].z + 26 < R.z) { if (!R.ST.shift().hit && R.combo) { R.combo = 0; hud(); } }
    if (R.y <= .1) {
      R.y = .1; const b = U$.bounce; if (R.vy < -5) { burst(R.x, .3, R.z, 10, .7, ['#ffffff', ZONES[zoneOf(R.z)][2]]); R.vy = Math.min(17, -R.vy * (.5 + b * .025)); R.v *= .8 + b * .012; R.shake = .35; tone(120, .2, 'sine', 0, .2, 60); hiss(.12, .14, 300, 0, 'lowpass'); buzz(12); } else { R.vy = 0; if (!boosting) R.v -= 15 * dt; } }
    for (const o of R.O) {
      if (o.dead) continue; const dz = o.z - R.z, k = o.k; if (dz < -14) { drop(o); continue; } if (dz > 60) continue; const dx = o.x - R.x, dy = o.y - R.y - 1, b = k === 'b', x = k === 'x';
      if (k === 'p' || k === 't') {
        if (R.y >= (k === 'p' ? 1.6 : 9) || Math.abs(dz) >= (k === 'p' ? 5 : 2.6) + R.v * dt * .5 || Math.abs(dx) >= (k === 'p' ? 5.6 : 3)) continue;
        if (k === 'p') { if (!o.used) { o.used = 1; R.pads++; R.vy = 17; R.kick = .55; R.wasKick = true; R.y = 1.6; R.v += 8; charge(.1); R.spinV = TAU; R.shake = .4; pop('BOING!'); G.sfx('boing'); buzz(20); good(o); } } else { drop(o); R.bolts += 5 * mult(); burst(o.x, 4, o.z, 34, 1.3); hiss(.35, .3, 900, 0, 'lowpass'); G.sfx('lego'); R.shake = .6; if (!R.wasHeld) R.vy = Math.max(R.vy, 4); good(o); } continue;
      }
      if (!x && dz < 26 && dz > -3 && Math.hypot(dx, dy) < 5 * mag) { const f = Math.min(1, (b ? 9 : 4.5) * dt); o.x -= dx * f; o.y -= dy * f; }
      if (Math.abs(dz) < 2.6 + R.v * dt && Math.abs(dx) < (b ? 2.6 : x ? 3.4 : 4.2) && Math.abs(dy) < (b ? 2.6 : x ? 3 : 3.8)) { if (b) { drop(o); R.bolts++; tone(1319, .07, 'sine', 0, .06); tone(1760, .1, 'sine', .04, .05); hud(); } else grab(o); }
    }
    if (R.O.length > 60) R.O = R.O.filter(o => !o.dead); if (!R.W.hit && R.z > R.W.z - 3) smashWall(); gen();
    if (R.y <= .11 && R.vy <= 0 && R.v < 8 && R.zev) useTurbo(); if (R.y <= .11 && R.vy <= 0 && R.v < 5) finish();
  }

  // ---------- Drawing ----------
  let flip = 0;
  function view(snap, dt = .016) {
    const t = performance.now() / 1000; for (const o of R.O) { if (o.dead) continue; if (o.k === 'tv') T.tv.set(o.i, o.x, o.y + Math.sin(t * 2 + o.ph) * .3, o.z, 0, Math.sin(t + o.ph) * .3, Math.sin(t * 1.3 + o.ph) * .1, 1); else if (o.k === 'b') T.bolt.setMatrixAt(o.i, M.compose(P3.set(o.x, o.y, o.z), Q.setFromEuler(E.set(0, t * 3 + o.ph, 0)), SC.set(1, 1.4, 1))); else if (INFO[o.k]) { const g = o.i, far = clamp((210 - (o.z - R.z)) / 30, .01, 1); g.position.set(o.x, o.y + Math.sin(t * 3 + o.ph) * .4, o.z); g.scale.setScalar(far); if (g.bug) { g.bug.wl.rotation.y = -Math.sin(t * 40) * .9; g.bug.wr.rotation.y = Math.sin(t * 40) * .9; g.bug.rotation.z = Math.sin(t * 5) * .2; } else g.children[0].rotation.y = (o.k === 'z' ? Math.PI : 0) + Math.sin(t * 1.4) * .35; } } T.tv.done(); T.bolt.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 260; i++) { const d = T.d[i]; if (d.l <= 0) { if (!d.off) { T.deb.setMatrixAt(i, HIDE); d.off = 1; } continue; } d.off = 0; d.l -= dt; d.vy -= 24 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < .2) { d.y = .2; d.vy *= -.4; } d.r += dt * 9; T.deb.setMatrixAt(i, M.compose(P3.set(d.x, d.y, d.z), Q.setFromEuler(E.set(d.r, d.r * .7, 0)), SC.setScalar(d.s * Math.min(1, d.l / d.L * 2)))); } T.deb.instanceMatrix.needsUpdate = true; wallDraw(dt);
    const zc = ZONES[zoneOf(R.z)], k = snap ? 1 : 1 - Math.exp(-2.5 * dt), u = sky.material.uniforms; u.a.value.lerp(C.set(zc[0]), k); u.b.value.lerp(C.set(zc[1]), k); S.fog.color.copy(u.b.value); ground.material.color.lerp(C.set(zc[2]), k); T.hill.material.color.copy(ground.material.color).lerp(u.b.value, .25);
    ground.position.z = R.z; gtex.offset.y = -(R.z / 5) % 1; sky.position.z = R.z;
    T.hz.forEach((h, i) => { while (h.z < R.z - 60) h.z += 60 * 17; while (h.z > R.z + 960) h.z -= 60 * 17; T.hill.setMatrixAt(i, M.compose(P3.set(h.s * h.x, 0, h.z), Q.identity(), SC.set(h.w, h.h, h.w))); }); T.cz.forEach((h, i) => { while (h.z < R.z - 40) h.z += 26 * 40; while (h.z > R.z + 1000) h.z -= 26 * 40; T.cl.setMatrixAt(i, M.makeTranslation(h.x, h.y, h.z)); }); T.hill.instanceMatrix.needsUpdate = T.cl.instanceMatrix.needsUpdate = true;
    const g = T.ride, fly = R.st === 'fly'; if (fly) R.pitch = damp(R.pitch, clamp(R.vy * .035, -.5, .5), 8, dt); if (R.st === 'end') R.pitch = damp(R.pitch, 0, 8, dt); R.roll = damp(R.roll, clamp((R.tx - R.x) * .12, -.6, .6), 10, dt); if (R.spinV > 0) { const s = Math.min(R.spinV, dt * 13); R.spinV -= s; flip += s; } else flip = 0;
    g.position.set(R.x, R.y, R.z); g.rotation.set(-R.pitch, 0, R.roll + flip, 'YXZ'); g.wheels?.forEach(w => w.rotation.x += R.v * dt * 1.5); T.fl.forEach((f, i) => { f.visible = !!R.push && fly; f.scale.set(1, .7 + Math.random() * .7 + (R.turbo > 0 ? .8 : 0), 1); f.material.color.set(R.turbo > 0 ? ['#ff6fae', '#ffd23f', '#7ff5ff'][Math.floor(t * 14 + i) % 3] : '#7ff5ff'); }); if (R.push && fly && Math.random() < dt * 14) burst(R.x, R.y + .8, R.z - 5, 1, .2, ['#ffffff', '#7ff5ff'], .45);
    G.animPerson(T.yo, dt); T.sh.visible = R.z > 1; T.sh.position.set(R.x, .06, R.z); const sk = 1 + R.y * .03; T.sh.scale.set(sk, sk * 1.5, 1); T.sh.material.opacity = .42 / sk;
    // The ring shows what the truck is lined up with. The arrow only comes out for a battery when charge is low, or on the very first jumps.
    let nx = null, bt = null; const low = R.fuel < .35 && R.turbo <= 0; if (R.st === 'fly') for (const o of R.O) { if (o.dead || o.k === 'b' || o.k === 'p' || o.k === 't' || o.z < R.z + 5) continue; if (o.k === 'c' && (!bt || o.z < bt.z)) bt = o; if (o.z < R.z + 75 && Math.abs(o.x - R.x) < 4 && Math.abs(o.y - R.y - 1) < 3.6 && (!nx || o.z < nx.z)) nx = o; }
    T.ring.visible = !!nx; if (nx) { T.ring.position.set(nx.x, nx.y, nx.z - .5); T.ring.scale.setScalar(1.1 + Math.sin(t * 9) * .06); T.ring.material.color.set(nx.k === 'x' ? '#ff3a3a' : '#ffffff'); }
    const go = low ? bt : null; T.arrow.visible = false; if (go) { const dx = go.x - R.x, dy = go.y - R.y - 1, l = Math.hypot(dx, dy); if (l > 3.5) { T.arrow.visible = true; T.arrow.material.color.set('#3dff8a'); T.arrow.position.set(R.x + dx / l * 5, R.y + 1.6 + dy / l * 5, R.z); T.arrow.rotation.z = Math.atan2(-dx, dy); T.arrow.scale.setScalar(1 + Math.sin(t * 12) * .1); } }
    const cf = R.turbo > 0 ? R.turbo / 3 : R.fuel; T.bar.visible = fly; T.bar.position.set(R.x, R.y - .5, R.z - 3.4); T.barF.scale.set(Math.max(.01, 3.2 * cf), .36, 1); T.barF.position.set(-(3.2 - 3.2 * cf) / 2, 0, 0); T.barF.material.color.set(R.turbo > 0 ? '#7ff5ff' : R.fuel < .35 ? (Math.sin(t * 14) > 0 ? '#ff5a5a' : '#ffd23f') : '#3ddc84');
    // Camera
    R.shake = Math.max(0, R.shake - dt * 1.8); const sh = calm() ? 0 : R.shake * .5; const tall = innerHeight > innerWidth; let cx = R.x * (tall ? .86 : .7), cy = R.y * .82 + 8.4, cz = R.z - (tall ? 15 : 12) - R.v * .04, lx = R.x * (tall ? .86 : .7), ly = R.y * .62 + 6.2, lz = R.z + 16; if (R.st === 'aim') { cx = 3.4; cy = R.y + 6.5; cz = R.z - 13; lx = -2.6; ly = R.y - (tall ? 7 : 5); lz = R.z + 12; } if (R.st === 'end') { const a = R.t * .35 + 2.6; cx = R.x + Math.sin(a) * 11; cz = R.z + Math.cos(a) * 11; cy = R.y + 4.5; lx = R.x; ly = R.y + (tall ? -2.6 : 0); lz = R.z; } if (cz < 0 && (R.st === 'run' || R.st === 'fly')) cy = Math.max(cy, (cz < -RAMP_LEN ? RAMP_TOP : rampY(cz)) + 5.5); cy = Math.max(cy, 3.2);
    const c = T.cam || (T.cam = { p: new V3(), l: new V3() }), ck = snap ? 1 : 1 - Math.exp(-(R.st === 'fly' || R.st === 'run' ? 11 : 4) * dt); c.p.x = lerp(c.p.x, cx, ck); c.p.y = lerp(c.p.y, cy, ck); c.p.z = R.st === 'fly' || R.st === 'run' ? (c.off = lerp(c.off ?? -14, cz - R.z, ck), R.z + c.off) : (c.p.z = lerp(c.p.z, cz, ck), c.off = c.p.z - R.z, c.p.z); c.l.set(lerp(c.l.x, lx, ck), lerp(c.l.y, ly, ck), lz);
    cam.position.set(c.p.x + (Math.random() - .5) * sh, c.p.y + (Math.random() - .5) * sh, c.p.z); P3.copy(c.l); P3.x += X0; cam.lookAt(P3); const f = (tall ? 70 : 54) + (R.st === 'fly' || R.st === 'run' ? clamp((R.v - 25) * .35, 0, 16) + (R.turbo > 0 ? 7 : 0) : 0); R.fov = snap || !R.fov ? f : damp(R.fov, f, 5, dt); cam.fov = R.fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  }
  let tvt = 0; function frame(dt) {
    const real = dt; if (R.stop > 0) { R.stop -= dt; dt *= .12; } const lesson = R.st === 'fly' && R.airT > .45 && !data().learned; if (lesson) { R.slow += real; dt *= .16; if (R.moved > 90 || R.slow > 9) { data().learned = true; pop(R.moved > 90 ? 'THAT IS IT!' : 'GO!'); } } if (R.st === 'fly' && !lesson) { const N = seen(), o = R.slowT <= 0 && R.O.find(o => !o.dead && INFO[o.k] && !N[o.k] && o.z - R.z < 62 && o.z > R.z + 20); if (o) { N[o.k] = 1; R.slowT = 2.6; const p = el$('mjtip'); p.textContent = INFO[o.k][0]; p.style.background = INFO[o.k][1]; p.style.color = o.k === 'g' ? '#12224a' : '#fff'; p.classList.add('on'); G.speak(INFO[o.k][0]); } if (R.slowT > 0) { R.slowT -= real; dt *= R.slowT > 0 ? .22 : 1; } } el$('mjtip').classList.toggle('on', R.st === 'fly' && R.slowT > 0);
    if (!paused) sim(dt); view(false, dt); tvt += real; if (tvt > .066) { tvt = 0; const ch = G.chan(0); ch.draw(ch.cx, performance.now() / 1000); ch.tex.needsUpdate = true; }
    if (R.st === 'fly' || R.st === 'run') { el$('mjd').textContent = Math.max(0, Math.floor(R.z)) + ' m'; const w = R.W.hit ? WALLS[R.W.i + 1] : R.W.z; const a = R.W.hit ? R.W.z : WALLS[R.W.i - 1] || 0; el$('mjprog').style.width = w && w < 1e8 ? clamp((R.z - a) / (w - a), 0, 1) * 100 + '%' : '100%'; el$('mjfuel').style.width = (R.turbo > 0 ? R.turbo / 3 : R.fuel) * 100 + '%'; el$('mjbat').classList.toggle('turbo', R.turbo > 0); const lw = R.fuel < .35 && R.turbo <= 0; el$('mjbat').classList.toggle('low', lw); const w1 = R.turbo > 0 ? 'Turbo! No charge used' : R.fuel <= 0 ? 'Empty! Get a green battery' : lw ? 'Low! Get a green battery' : 'Charge'; if (w1 !== R.w1) { if (w1[0] === 'L') { tone(620, .12, 'triangle', 0, .1); tone(465, .2, 'triangle', .14, .1); } R.w1 = w1; el$('mjbt').textContent = w1; } if (R.st === 'fly' && (R.airT > 5 || R.moved > 160)) el$('mjhint').classList.remove('on'); }
    music(real); G.R.render(S, cam);
  }
  function music(dt) { if (!ac || ac.state !== 'running' || !G.save.set.music) return; beatT -= dt; if (beatT > 0) return; const fast = R.st === 'fly' || R.st === 'run'; beatT += fast ? .19 : .3; if (beatT < 0) beatT = .1; const n = beat++ % 32, key = [0, -4, 3, -2][Math.floor(n / 8)], f = 110 * Math.pow(2, (key + (zoneOf(R.z) % 3) * 2) / 12); if (n % 2 === 0 || fast) tone(f * (n % 4 === 2 ? 2 : 1), .16, 'triangle', 0, .16, 0, musicG); if (fast && n % 4 === 0) tone(90, .13, 'sine', 0, .3, 45, musicG); if (n % 4 === 2) tone(f * [4, 6, 5, 8][(n >> 2) % 4], .25, 'triangle', 0, .05, 0, musicG); }

  // ---------- Buttons and words ----------
  const el$ = id => ui$.querySelector('#' + id); let popT;
  function pop(t) { const p = el$('mjpop'); p.textContent = t; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); clearTimeout(popT); popT = setTimeout(() => p.classList.remove('on'), 1000); }
  const TASK = { cells: 'Green batteries', gold: 'Gold TVs', best: 'In a row', used: 'Turbos used', tvs: 'TVs' };
  function hud() { const q = R.m, task = TASK[q.k], tk = el$('mjtask'), dn = R[q.k] >= q.goal; tk.textContent = task && R.st !== 'aim' && R.st !== 'end' ? dn ? 'Challenge done!' : `${task}: ${R[q.k]} of ${q.goal}` : ''; tk.classList.toggle('done', dn); el$('mjbolts').textContent = data().bolts + R.bolts; const c = el$('mjcombo'); c.textContent = R.combo > 1 ? `${R.combo} in a row${mult() > 1 ? `, bolts x${mult()}` : ''}` : ''; const b = el$('mjturbo'); b.classList.toggle('on', R.zev > 0 && (R.st === 'fly' || R.st === 'run')); b.classList.toggle('busy', R.turbo > 0); el$('mjtn').textContent = R.zev; }
  let paused = false;
  function finish() {
    if (R.st === 'end') return; R.st = 'end'; hud(); R.t = 0; if (R.auto) return; const D = data(), d = Math.floor(R.z), rec = d > D.best, old = D.best; D.runs++; D.best = Math.max(D.best, d); const dist = Math.floor(d / 6), did = R[R.m.k] >= R.m.goal, pay = did ? R.m.pay : 0, sum = R.bolts + dist + pay; D.bolts += sum; if (did) D.mission++; const gift = [], home = [];
    for (const i of R.newWalls) { D.ride = i + 1; gift.push(RIDES[i + 1].n); const p = PRIZES[i]; if (GIFTS[p]) { G.giveGift(p); home.push(GIFTS[p].name); } } G.persist(); T.yo.pose = 'cheer'; burst(R.x, R.y + 4, R.z, 50, 1); G.sfx('win'); if (gift.length) { setRide(); T.yo.pose = 'cheer'; }
    const next = WALLS[D.walls], left = next ? next - d : 0; const tips = ['Grab green batteries to fly longer.', 'Drop down to rest your battery. Dropping is free.', 'A Battery upgrade makes charge last longer.', 'Save a Zevo turbo for when charge is low.'], why = R.fuel > 0 ? 'You still had charge! Keep your finger on the screen to fly.' : 'You ran out of charge. ' + tips[D.runs % 4]; R.end = { why, d, rec: rec && old > 0, sum, dist, pay, gift, tvs: R.tvs, line: gift.length ? `You won the ${gift.join(' and the ')}!${home.length ? ` For your world: ${home.join(' and ')}.` : ''}` : next && left < 150 ? `So close! Only ${left} m to the giant TV!` : rec ? 'That is your farthest jump ever!' : did ? 'Challenge done!' : next ? `The next giant TV is at ${next} m.` : 'Every giant TV is smashed. How far can you go?' }; el$('mjhint').classList.remove('on');
    const run = R; setTimeout(() => { if (R === run && G.arcade) endCard(); }, 900);
  }
  function endCard() {
    const D = data(), e = R.end, m = mission(); el$('mjbolts').textContent = D.bolts; const box = el$('mjend');
    box.innerHTML = `<div class="mjtop"><b>${e.d} m</b>${e.rec ? '<em>New record!</em>' : `<small>Best ${D.best} m</small>`}</div><p>${e.line}</p><p class="mjwhy">${e.why}</p><div class="mjgot">${svg('smash')}<span>${e.tvs} TVs</span>${svg('bolt')}<span>+${e.sum}${e.pay ? ` (challenge +${e.pay})` : ''}</span></div>
      <div class="mjups">${UPS.map(([k, n, s, ic]) => { const l = D.up[k], c = cost(l), max = l >= MAXUP; return `<button data-u="${k}" class="${!max && D.bolts >= c ? 'can' : ''}" ${max ? 'disabled' : ''} aria-label="${n}. ${s}">${svg(ic)}<span><b>${n}</b><em>${s}</em><i>${max ? 'Full' : c + ' bolts'}</i></span><u><s style="width:${l / MAXUP * 100}%"></s></u></button>`; }).join('')}</div>
      <div class="mjch">Next challenge: <b>${m.text}</b></div>${D.walls ? `<div class="mjrides">${RIDES.map((r, i) => i <= D.walls ? `<button data-r="${i}" class="${i === D.ride ? 'sel' : ''}">${r.n}</button>` : '').join('')}</div>` : ''}<button id="mjagain">Jump again</button>`;
    box.classList.add('on'); box.querySelectorAll('[data-u]').forEach(b => tapOn(b, () => { const k = b.dataset.u, c = cost(D.up[k]); if (D.bolts < c) { G.sfx('soft'); pop(`${c - D.bolts} more bolts`); return; } D.bolts -= c; D.up[k]++; G.persist(); G.sfx('right'); buzz(15); pop('UPGRADE!'); endCard(); })); box.querySelectorAll('[data-r]').forEach(b => tapOn(b, () => { D.ride = +b.dataset.r; G.persist(); G.sfx('pop'); setRide(); T.yo.pose = 'cheer'; endCard(); })); tapOn(el$('mjagain'), () => { G.sfx('click'); reset(); });
  }
  function makeUI() {
    ui$ = document.createElement('div'); ui$.id = 'mj'; ui$.innerHTML = `<div id="mjpad"></div><button id="mjx" aria-label="Back to the island">${svg('x')}</button><div id="mjhead"><b id="mjd">0 m</b><div id="mjbar"><s id="mjprog"></s></div></div><div id="mjcoin">${svg('bolt')}<b id="mjbolts">0</b></div><div id="mjcombo"></div><div id="mjpop"></div><div id="mjhint"><div class="mjcross"><i></i>${svg('hand')}</div><b>Drag any way to fly there</b><small>Let go to drop</small></div><div id="mjbat">${svg('charge')}<div><s id="mjfuel"></s><span id="mjbt">Charge</span></div></div><div id="mjtip"></div><div id="mjtask"></div><button id="mjturbo">${svg('bolt')}<span>Turbo</span><b id="mjtn">1</b></button><div id="mjaim"><h2>SIGNAL SMASH</h2><p>Challenge: <b id="mjmis"></b></p><p class="mjhow">Flying uses charge. Dropping is free. Grab green batteries!</p><div id="mjm"><s id="mjn"></s></div><button id="mjgo">GO!</button></div><div id="mjend"></div>`; document.body.append(ui$);
    const pad = el$('mjpad'); let id = null; const F = finger; const move = () => { const g = GAIN(), x = F.x0 - (F.x - F.sx) * g, y = F.y0 - (F.y - F.sy) * g; R.tx = clamp(x, -SIDE, SIDE); R.ty = clamp(y, LOW, TOP - 1); if (R.tx !== x) { F.x0 = R.tx; F.sx = F.x; } if (R.ty !== y) { F.y0 = R.ty; F.sy = F.y; } }; // at an edge, turning back works right away
    pad.addEventListener('pointerdown', e => { G.audioOn(); if (R.st === 'aim') launch(); id = e.pointerId; F.x = e.clientX; F.y = e.clientY; R.hold = true; anchor(); try { pad.setPointerCapture(id); } catch (x) { } }); pad.addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (R.st === 'fly') R.moved += Math.hypot(e.clientX - F.x, e.clientY - F.y); if (R.st === 'fly' && R.kick > 0 && R.kick < .35) { R.kick = 0; R.wasKick = false; anchor(); } F.x = e.clientX; F.y = e.clientY; move(); }); const up = e => { if (e.pointerId === id) { id = null; R.hold = false; } }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    tapOn(el$('mjgo'), launch, true); tapOn(el$('mjturbo'), useTurbo, true); tapOn(el$('mjx'), leave); const K = {}, KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 's' }; const key = (e, d) => { const k = KEY[e.code]; if (!G.arcade || !k) return; e.preventDefault(); e.stopPropagation(); if (d && !e.repeat && R.st === 'aim') { if (k === 's') launch(); return; } K[k] = d; const on = K.u || K.d || K.l || K.r || K.s; if (on && !R.hold) { R.hold = true; anchor(); } else if (!on && id === null) R.hold = false; }; addEventListener('keydown', e => key(e, true), true); addEventListener('keyup', e => key(e, false), true); setInterval(() => { if (!G.arcade || R.st !== 'fly') return; const x = (K.l ? 1 : 0) - (K.r ? 1 : 0), y = (K.u ? 1 : 0) - (K.d ? 1 : 0); if (x || y) { R.moved += 5; R.tx = clamp(R.tx + x * .45, -SIDE, SIDE); R.ty = clamp(R.ty + y * .4, LOW, TOP - 1); } }, 16);
  }

  // ---------- Going in and out ----------
  const enter = async () => { G.lock = true; G.ui.refresh(); G.ui.hush(); G.sfx('up'); await G.ui.fade(true); G.hush(); if (!S) { build(); makeUI(); } amb?.gain.setTargetAtTime(0, ac.currentTime, .2); setRide(); ui$.classList.add('on'); reset(); G.arcade = frame; await G.ui.fade(false); if (!data().runs) G.speak('Tap go when the line is on green! Then drag your finger to fly.'); };
  const leave = async () => { G.sfx('click'); if (R.st === 'fly' && R.z > 0) finish(); G.persist(); await G.ui.fade(true); G.arcade = null; ui$.classList.remove('on'); el$('mjend').classList.remove('on'); G.lock = false; G.resize(); G.snapCam = true; G.ui.refresh(); await G.ui.fade(false); };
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
  G.smashBot = (skill, up, runs = 1) => { const D = data(), keep = JSON.stringify(D), out = []; for (let r = 0; r < runs; r++) { Object.assign(D.up, up); reset(); R.auto = true; R.t = .3 + Math.random() * 3; launch(); let n = 0; while (R.st !== 'end' && n++ < 60 * 240) { const nz = R.O.filter(o => !o.dead && 'tvczg'.includes(o.k) && o.k !== 'b' && o.k !== 't' && o.z > R.z + 2).sort((a, b) => a.z - b.z)[0]?.z, at = R.O.filter(o => !o.dead && ['tv', 'c', 'z', 'g'].includes(o.k) && o.z > R.z + 2 && o.z < nz + 4), w = { c: R.fuel < .75 ? 9 : 1, z: 5, g: R.fuel > .5 ? 4 : 2, tv: 3 }, o = at.sort((a, b) => w[b.k] - w[a.k])[0]; R.hold = R.fuel > 0; if (skill > .4 && R.fuel < .06) useTurbo(); if (o && Math.random() < .03 + skill * .3) { R.tx = clamp(lerp(0, o.x, skill) + (Math.random() - .5) * (1 - skill) * 14, -SIDE, SIDE); R.ty = clamp(lerp(12, o.y - 1, skill) + (Math.random() - .5) * (1 - skill) * 14, LOW, TOP - 1); } sim(1 / 60); if (R.W.hit) wallDraw(1 / 60); } out.push([Math.floor(R.z), Math.round(R.airT), R.tvs, R.best, R.cells + 'c', R.used + 'z', R.bolts]); } G.save.smash = JSON.parse(keep); return out; };
  G.smashState = () => R; G.smashNew = reset;
})();
