// Peak Ski: a downhill ski run from the top of Signal Peak. Yo carves left and right, jumps the kickers, and weaves the flags.
// Gold coins are Yo Bucks. A bump is a tumble, not a stop: he always skis all the way to the lodge at the bottom.
'use strict';
(() => {
  const V3 = THREE.Vector3, X0 = 8000, TAU = Math.PI * 2, LEN = 720, WIDE = 15.5, TOP = 82, BOT = 9, DROP = (TOP - BOT) / LEN;
  const data = () => G.save.ski || (G.save.ski = { best: 0, time: 0, runs: 0, medal: 0, taught: 0 });
  let S, cam, root, T, R, ui$, popT, keys = { l: 0, r: 0 }, drag = { id: null, x0: 0, steer: 0 }, btn = { l: 0, r: 0 };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new V3(), SC = new V3(), C = new THREE.Color(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  const el$ = id => ui$.querySelector('#' + id), calm = () => G.save.set.calm, buzz = ms => { try { navigator.vibrate?.(ms); } catch (e) { } };
  const slopeY = z => lerp(TOP, BOT, clamp(z / LEN, 0, 1.08)) + Math.sin(z * .031) * .42 + Math.sin(z * .011 + 1.2) * .28;
  const slopeP = z => -DROP + Math.cos(z * .031) * .013 + Math.cos(z * .011 + 1.2) * .003;
  const NOTES = [0, 2, 4, 7, 9], note = n => 261.6 * Math.pow(2, (NOTES[n % 5] + 12 * Math.min(2, Math.floor(n / 5))) / 12);

  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, HIDE); root.add(m); return m; };
  function slopeMesh() {
    const nx = 28, nz = 90, pos = [], nor = [], col = [], idx = [], snow = new THREE.Color('#eef5ff'), pack = new THREE.Color('#d5e4f6'), ice = new THREE.Color('#c5d6ee'), side = new THREE.Color('#9aadc4');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, z = -18 + j / nz * (LEN + 70), x = (u - .5) * 78, edge = Math.abs(x) / 39, y = slopeY(z) - edge * edge * 7.5 - Math.max(0, Math.abs(x) - WIDE) * .08;
      pos.push(x, y, z); const dx = 1.4, dz = 1.4, yx = (slopeY(z) - (Math.abs(x + dx) / 39) ** 2 * 7.5) - (slopeY(z) - (Math.abs(x - dx) / 39) ** 2 * 7.5), yz = slopeY(z + dz) - slopeY(z - dz);
      const n = new V3(-yx, 2 * dx, -yz).normalize(); nor.push(n.x, n.y, n.z);
      const c = snow.clone().lerp(pack, clamp(edge * .7, 0, 1)).lerp(ice, hash2(i, j) * .08); if (Math.abs(x) < 7) c.lerp(new THREE.Color('#f7fbff'), .35); if (Math.abs(x) > WIDE + 2) c.lerp(side, .28); col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, fog: true })); m.receiveShadow = true; return m;
  }
  function pineMesh() { const b = new Build(); b.cyl(.22, .34, 1.5, 6, '#7a4f35', 0, .75, 0).cone(1.7, 2.3, 7, '#3d8a72', 0, 2.4, 0).cone(1.35, 1.1, 7, '#ffffff', 0, 3.15, 0).cone(1.25, 1.9, 7, '#4a9a80', 0, 4.05, 0).cone(.95, 1.3, 7, '#ffffff', 0, 4.85, 0); return b.geo(); }
  function rockMesh() { const b = new Build(); b.ball(1, 0, '#9aa6b8', 0, .45, 0, { sy: .72, jitter: .18 }).ball(.55, 0, '#c5d0de', .7, .28, .3, { sy: .7, jitter: .12 }); return b.geo(); }
  function snowmanMesh() { const b = new Build(); b.ball(.85, 2, '#ffffff', 0, .7, 0).ball(.6, 2, '#f4f8ff', 0, 1.7, 0).ball(.42, 2, '#ffffff', 0, 2.5, 0).ball(.06, 1, '#1a1626', -.14, 2.58, .38).ball(.06, 1, '#1a1626', .14, 2.58, .38).cone(.07, .38, 7, '#ff8a2a', 0, 2.46, .52, { rx: Math.PI / 2 }).cyl(.4, .4, .08, 12, '#23262f', 0, 2.88, 0).cyl(.26, .26, .38, 12, '#23262f', 0, 3.08, 0); return b.geo(); }
  function coinMesh() { const b = new Build(); b.cyl(.95, .95, .18, 18, '#ffc21f', 0, 0, 0, { rx: Math.PI / 2 }).cyl(.72, .72, .22, 18, '#ffe27a', 0, 0, 0, { rx: Math.PI / 2 }).box(.14, .4, .06, '#d98a10', 0, 0, .14); return b.geo(); }
  function starMesh() { const g = new THREE.OctahedronGeometry(.55, 0); const b = new Build(); b.add(g, '#ffe27a', 0, 0, 0, { sy: 1.15 }); b.add(new THREE.OctahedronGeometry(.28, 0), '#fff6c8', 0, 0, 0); return b.geo(); }
  function skiModel() {
    const g = new THREE.Group(), L = G.save.look, w = G.makePerson({ mat: G.mats.own, skin: SKINS[L.skin], hair: HAIRC[L.hair], shirt: SHIRTS[L.shirt], style: L.style, cap: SHIRTS[(L.shirt + 1) % 6] });
    w.pose = 'run'; w.sp = 8; g.add(w.g); g.yo = w;
    const sk = new Build(); for (const x of [-.2, .2]) sk.rbox(.2, .07, 1.85, .03, '#2f6bff', x, .05, .12).rbox(.22, .05, .28, .02, '#ffd23f', x, .08, .92).rbox(.22, .05, .18, .02, '#e8313a', x, .08, -.72); g.add(sk.mesh(G.mats.own, false));
    const poles = new Build(); poles.cyl(.03, .03, 1.2, 6, '#eef3fb', -.48, .72, .02, { rz: .22, rx: .2 }).cyl(.03, .03, 1.2, 6, '#eef3fb', .48, .72, .02, { rz: -.22, rx: .2 }); g.add(poles.mesh(G.mats.own, false));
    return g;
  }
  function lodgeModel() {
    const g = new THREE.Group(), b = new Build(); b.rbox(10, 4.2, 6.2, .18, '#c98d5b', 0, 2.1, 0).rbox(11.2, .4, 7.2, .08, '#8a5a3a', 0, 4.4, 0).cone(7.4, 2.6, 4, '#eef5ff', 0, 5.7, 0, { ry: Math.PI / 4 }).rbox(1.6, 2.2, .2, .06, '#6b3e24', 0, 1.2, 3.15);
    for (const x of [-3.1, 3.1]) b.rbox(1.5, 1.3, .12, .04, '#ffe9a0', x, 2.5, 3.12); g.add(b.mesh(G.mats.own));
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#e8313a'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#fff'; c.font = FONT(64, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FINISH', 256, 68);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.85), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, 4.55, 3.2); g.add(m); return g;
  }
  function gateModel(col) {
    const g = new THREE.Group(), b = new Build(); for (const x of [-2.35, 2.35]) b.cyl(.09, .11, 3.6, 7, '#ffffff', x, 1.8, 0).box(1.15, .72, .05, col, x + (x < 0 ? .58 : -.58), 3.15, 0).box(1.15, .18, .05, '#ffffff', x + (x < 0 ? .58 : -.58), 2.72, 0); g.add(b.mesh(G.mats.own, false)); return g;
  }
  function rampModel() { const b = new Build(); b.rbox(4.4, .28, 5.2, .08, '#dbe7f6', 0, .2, 0).rbox(4.4, .9, 1.4, .08, '#c5d6ee', 0, .55, 1.7, { rx: -.42 }); const m = b.mesh(G.mats.own); return m; }

  function build() {
    S = new THREE.Scene(); root = new THREE.Group(); root.position.x = X0; S.add(root); cam = new THREE.PerspectiveCamera(62, 1, .2, 900); root.add(cam); T = {};
    S.fog = new THREE.Fog(0xcfe8ff, 70, 280); S.background = new THREE.Color('#8fd0ff');
    S.add(new THREE.HemisphereLight(0xeaf6ff, 0xb9c8a4, 2.15)); const sun = new THREE.DirectionalLight(0xfff4e0, 2.5); sun.position.set(X0 - 30, 70, -40); sun.target.position.set(X0, 20, 80); S.add(sun, sun.target);
    T.flat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color('#4aa4ef') }, b: { value: new THREE.Color('#e7f6ff') } }, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; uniform vec3 a; uniform vec3 b; void main(){ float k=smoothstep(-.2,.7,p.y); gl_FragColor=vec4(mix(b,a,k),1.); #include <colorspace_fragment>\n }' });
    sky.fragmentShader = sky.fragmentShader.replace(' #include', '\n#include'); T.sky = new THREE.Mesh(new THREE.SphereGeometry(520, 24, 16), sky); T.sky.renderOrder = -2; root.add(T.sky);
    T.slope = slopeMesh(); root.add(T.slope);
    T.pine = inst(pineMesh(), T.flat, 160); T.rock = inst(rockMesh(), T.flat, 40); T.man = inst(snowmanMesh(), T.flat, 16); T.coin = inst(coinMesh(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#8a5a00' }), 80); T.star = inst(starMesh(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7a5a00' }), 24);
    const bit = new Build(); bit.ball(.18, 0, '#ffffff', 0, 0, 0); T.bits = inst(bit.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 160); T.b = Array.from({ length: 160 }, () => ({ l: 0 })); T.bi = 0; for (let i = 0; i < 160; i++) T.bits.setColorAt(i, C.set('#fff'));
    T.gates = Array.from({ length: 18 }, (_, i) => { const g = gateModel(i % 2 ? '#2f6bff' : '#e8313a'); g.visible = false; root.add(g); return g; });
    T.ramps = Array.from({ length: 6 }, () => { const g = rampModel(); g.visible = false; root.add(g); return g; });
    T.lodge = lodgeModel(); root.add(T.lodge);
    T.ride = skiModel(); root.add(T.ride);
    const far = new Build(); far.cone(18, 28, 6, '#d5e4f4', 0, 8, 0).cone(12, 16, 6, '#eef5ff', 8, 6, 6); T.peak = far.mesh(T.flat, false); T.peak.position.set(-40, 10, LEN + 40); root.add(T.peak);
  }

  function layout() {
    const O = [], put = (k, x, z, more) => { const o = { k, x, z, y: slopeY(z), ...more }; O.push(o); return o; };
    let gx = 0;
    for (let i = 0, z = 48; z < LEN - 50; i++, z += 42) {
      gx = clamp(gx + (i % 2 ? 5.2 : -5.2) + (hash2(i, 3) - .5) * 1.4, -8.5, 8.5);
      put('gate', gx, z, { i, main: 1, w: 2.15 });
      for (let j = 1; j < 4; j++) put(j === 2 && i % 3 === 0 ? 'star' : 'coin', lerp(O.filter(o => o.k === 'gate').at(-2)?.x || 0, gx, j / 4), z - 42 + j * 10.5, { y: slopeY(z - 42 + j * 10.5) + 1.35 });
    }
    for (const z of [118, 246, 378, 512, 628]) { const x = (hash2(z, 9) - .5) * 8; put('ramp', x, z, { main: 1 }); for (let j = 0; j < 5; j++) put('coin', x, z + 8 + j * 3.2, { y: slopeY(z + 8 + j * 3.2) + 2.4 + Math.sin(j / 4 * Math.PI) * 2.2 }); }
    const side = n => (n % 2 ? 1 : -1);
    for (let i = 0, z = 36; z < LEN - 20; i++, z += 11 + hash2(i, 2) * 7) {
      put('pine', side(i) * (WIDE + 3.2 + hash2(i, 4) * 8), z, { s: .85 + hash2(i, 5) * .5, deco: 1 });
      put('pine', -side(i) * (WIDE + 4 + hash2(i, 6) * 9), z + 5, { s: .8 + hash2(i, 7) * .55, deco: 1 });
    }
    for (let i = 0; i < 11; i++) { const z = 70 + i * 58, lane = [-7.5, 7.2, -4.2, 5.4, 0][i % 5]; put(i % 3 === 2 ? 'man' : i % 3 === 1 ? 'rock' : 'pine', lane + (hash2(i, 8) - .5) * 1.4, z, { s: i % 3 === 1 ? 1.15 : 1, hit: 1 }); }
    O.sort((a, b) => a.z - b.z); return O;
  }

  function spray(x, y, z, n, pw = 1) { for (let i = 0; i < n; i++) { const d = T.b[T.bi], a = Math.random() * TAU; d.l = d.L = .35 + Math.random() * .4; d.x = x; d.y = y; d.z = z; d.vx = Math.cos(a) * (2 + Math.random() * 5) * pw; d.vy = 1.4 + Math.random() * 3.2 * pw; d.vz = -2 - Math.random() * 4; d.s = .7 + Math.random() * .8; T.bits.setColorAt(T.bi, C.set(Math.random() < .3 ? '#d7ecff' : '#ffffff')); T.bi = (T.bi + 1) % 160; } T.bits.instanceColor.needsUpdate = true; }
  function pop(t) { const p = el$('skipop'); p.textContent = t; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); clearTimeout(popT); popT = setTimeout(() => p.classList.remove('on'), 1000); }
  function hud() { if (!ui$) return; el$('skin').textContent = R.coins; el$('skigate').textContent = R.gates; el$('skitime').textContent = R.t.toFixed(1); el$('skicombo').textContent = R.combo > 1 ? 'x' + R.combo : ''; const k = clamp(R.z / LEN, 0, 1); el$('skibar').style.setProperty('--k', k.toFixed(3)); }
  const chime = () => { const n = R.combo % 15; tone(note(n), .2, 'triangle', 0, .14); tone(note(n) * 2, .1, 'sine', .03, .05); buzz(8); };
  function carveSnd() { if (R.carveT > 0) return; R.carveT = .16; hiss(.12, .07 + Math.min(.08, Math.abs(R.vx) * .01), 2100 + Math.abs(R.vx) * 40, 0, 'bandpass', .7); }

  function reset() {
    R = { st: 'go', t: 0, x: 0, z: 0, y: slopeY(0), vx: 0, vy: 0, v: 16, air: 0, spin: 0, lean: 0, coins: 0, stars: 0, gates: 0, miss: 0, tricks: 0, bumps: 0, combo: 0, bestCombo: 0, score: 0, tumble: 0, safe: 1.2, boost: 0, carveT: 0, jumpBuf: 0, grounded: 1, O: layout(), taught: 0 };
    R.all = R.O.filter(o => o.main).length; T.b.forEach(d => d.l = 0); T.gates.forEach(g => g.visible = false); T.ramps.forEach(g => g.visible = false);
    T.lodge.position.set(0, slopeY(LEN) - .2, LEN + 10); ui$?.classList.add('run'); for (const k of ['skiend', 'skipop', 'skihint']) el$(k)?.classList.remove('on');
    if (ui$ && !data().taught) el$('skihint').classList.add('on'); hud(); view(true); if (ui$) { pop('PEAK SKI'); G.sfx('glide'); laters.push({ s: 1, f: () => { if (R.st === 'go') { pop('SKI!'); G.speak('Ski down the mountain!'); } } }); }
  }

  function jump() {
    if (!R || R.st !== 'go') return; if (R.tumble > 0) return;
    if (R.grounded) { R.vy = 8.4 + R.v * .04; R.grounded = 0; R.air = 0; R.spin = 0; hiss(.28, .1, 1400); tone(420, .18, 'sine', 0, .08, 780); buzz(10); }
    else if (R.air < 1.4) { R.spin += (R.vx >= 0 ? 1 : -1) * 7.2; }
    R.jumpBuf = 0;
  }
  function bump(o) {
    if (R.safe > 0 || R.tumble > 0) return; R.tumble = .95; R.bumps++; R.combo = 0; R.v *= .48; R.safe = 1.4; R.vx += (R.x < o.x ? -1 : 1) * 6; spray(R.x, R.y + .4, R.z, 18, 1.3); hiss(.22, .18, 420, 0, 'lowpass'); tone(180, .22, 'triangle', 0, .1, 90); buzz(28); pop('WHOOPS!');
  }
  function take(o) {
    o.dead = 1; if (o.k === 'star') { R.stars++; R.coins += 3; R.score += 30 * Math.max(1, R.combo); } else { R.coins++; R.score += 10 * Math.max(1, R.combo); }
    chime(); spray(o.x, o.y, o.z, 6, .6); hud();
  }
  function gateHit(o) {
    o.done = 1; const ok = Math.abs(R.x - o.x) < o.w + .35; if (ok) { R.gates++; R.combo++; R.bestCombo = Math.max(R.bestCombo, R.combo); R.boost = 1; R.score += 25 * R.combo; R.v += 2.2; chime(); pop(R.combo > 2 ? 'COMBO x' + R.combo : 'GATE!'); } else { R.miss++; R.combo = 0; } hud();
  }

  function sim(dt) {
    if (R.st === 'end') return; R.t += dt; R.safe = Math.max(0, R.safe - dt); R.boost = Math.max(0, R.boost - dt * .85); R.carveT = Math.max(0, R.carveT - dt); R.tumble = Math.max(0, R.tumble - dt); R.jumpBuf = Math.max(0, R.jumpBuf - dt);
    const steer = clamp((keys.l || btn.l ? -1 : 0) + (keys.r || btn.r ? 1 : 0) + drag.steer, -1, 1);
    if (Math.abs(steer) > .08 || R.t > 2) { data().taught = 1; el$('skihint')?.classList.remove('on'); }
    const want = steer * (R.grounded ? 18 : 11); R.vx = damp(R.vx, want, R.grounded ? 7.5 : 3.2, dt); R.x = clamp(R.x + R.vx * dt, -WIDE + .6, WIDE - .6); if (Math.abs(R.x) > WIDE - .7) R.vx *= .4;
    const slope = 22 + DROP * 38, target = (R.tumble ? 11 : 26 + R.boost * 8 + Math.min(8, R.combo * .45)) + (R.grounded ? 0 : 2);
    R.v = damp(R.v, Math.min(42, slope * .55 + target * .5), 1.8, dt); R.z += R.v * dt;
    const gy = slopeY(R.z);
    if (!R.grounded) { R.vy -= 22 * dt; R.y += R.vy * dt; R.air += dt; if (steer) R.spin += steer * 5.4 * dt; if (R.y <= gy) { const spun = Math.abs(R.spin) > 2.4; R.y = gy; R.vy = 0; R.grounded = 1; if (spun) { R.tricks++; R.combo++; R.bestCombo = Math.max(R.bestCombo, R.combo); R.score += 40 + Math.floor(Math.abs(R.spin) * 8); R.boost = 1; pop(Math.abs(R.spin) > 5.5 ? 'SUPER SPIN!' : 'NICE SPIN!'); chime(); G.speak(Math.abs(R.spin) > 5.5 ? 'Super spin!' : 'Nice spin!'); } R.spin = 0; spray(R.x, R.y + .2, R.z, 12, 1); G.sfx('land'); } }
    else { R.y = damp(R.y, gy, 18, dt); if (R.jumpBuf > 0) jump(); }
    if (R.grounded && (Math.abs(R.vx) > 4 || R.v > 20) && Math.random() < dt * 18) { spray(R.x - Math.sign(R.vx || 1) * .4, R.y + .1, R.z - .6, 2, .7 + Math.abs(R.vx) * .04); carveSnd(); }
    for (const o of R.O) {
      if (o.dead || o.done) continue; const dz = o.z - R.z; if (dz > 70) break; if (dz < -8) { if (o.k === 'gate' && !o.done) { o.done = 1; R.miss++; R.combo = 0; } else if (!o.hit && o.k !== 'pine' || o.deco) o.dead = o.deco ? 0 : 1; continue; }
      if (o.deco) continue; const dx = o.x - R.x, nearZ = Math.abs(dz) < 1.6 + R.v * dt;
      if ((o.k === 'coin' || o.k === 'star') && dz < 18 && Math.hypot(dx, (o.y - R.y - 1)) < 5.2) { o.x -= dx * Math.min(1, 7 * dt); }
      if (!nearZ) continue;
      if (o.k === 'gate') gateHit(o);
      else if (o.k === 'ramp' && R.grounded && Math.abs(dx) < 2.4) { o.done = 1; R.vy = 11.5 + R.v * .06; R.grounded = 0; R.air = 0; R.spin = 0; hiss(.35, .12, 1600); tone(380, .22, 'sine', 0, .09, 920); pop('BIG AIR!'); }
      else if ((o.k === 'coin' || o.k === 'star') && Math.hypot(dx, o.y - R.y - 1.1) < 2.3) take(o);
      else if (o.hit && Math.abs(dx) < (o.k === 'rock' ? 1.5 : o.k === 'man' ? 1.35 : 1.2) && R.y < o.y + 2.4) bump(o);
    }
    if (R.O.length > 40 && R.O[0].z < R.z - 20) R.O = R.O.filter(o => o.z > R.z - 24);
    if (R.z >= LEN) finish();
  }

  function view(snap, dt = .016) {
    const t = performance.now() / 1000, tall = innerHeight > innerWidth; let np = 0, nr = 0, nm = 0, nc = 0, ns = 0, gi = 0, ri = 0;
    T.gates.forEach(g => g.visible = false); T.ramps.forEach(g => g.visible = false);
    for (const o of R.O) {
      const dz = o.z - R.z; if (dz > 160) break; if (dz < -18) continue; const y = o.y ?? slopeY(o.z);
      if (o.k === 'pine' && np < 160) T.pine.setMatrixAt(np++, M.compose(P3.set(o.x, y, o.z), Q.setFromEuler(E.set(0, o.z, 0)), SC.setScalar(o.s || 1)));
      else if (o.k === 'rock' && !o.dead && nr < 40) T.rock.setMatrixAt(nr++, M.compose(P3.set(o.x, y, o.z), Q.identity(), SC.setScalar(o.s || 1)));
      else if (o.k === 'man' && !o.dead && nm < 16) T.man.setMatrixAt(nm++, M.compose(P3.set(o.x, y, o.z), Q.setFromEuler(E.set(0, Math.PI, 0)), SC.setScalar(1)));
      else if (o.k === 'coin' && !o.dead && nc < 80) T.coin.setMatrixAt(nc++, M.compose(P3.set(o.x, (o.y || y) + Math.sin(t * 3 + o.z) * .18, o.z), Q.setFromEuler(E.set(.35, t * 2.4, 0)), SC.setScalar(1.25)));
      else if (o.k === 'star' && !o.dead && ns < 24) T.star.setMatrixAt(ns++, M.compose(P3.set(o.x, (o.y || y) + Math.sin(t * 3.2) * .2, o.z), Q.setFromEuler(E.set(0, t * 2, t)), SC.setScalar(1.05)));
      else if (o.k === 'gate' && gi < T.gates.length) { const g = T.gates[gi++]; g.visible = true; g.position.set(o.x, y, o.z); g.rotation.y = 0; g.scale.setScalar(o.done ? .92 : 1); }
      else if (o.k === 'ramp' && ri < T.ramps.length) { const g = T.ramps[ri++]; g.visible = true; g.position.set(o.x, y, o.z); }
    }
    T.pine.count = np; T.rock.count = nr; T.man.count = nm; T.coin.count = nc; T.star.count = ns; T.pine.instanceMatrix.needsUpdate = T.rock.instanceMatrix.needsUpdate = T.man.instanceMatrix.needsUpdate = T.coin.instanceMatrix.needsUpdate = T.star.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 160; i++) { const d = T.b[i]; if (d.l <= 0) { if (!d.off) { T.bits.setMatrixAt(i, HIDE); d.off = 1; } continue; } d.off = 0; d.l -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vy -= 6 * dt; T.bits.setMatrixAt(i, M.compose(P3.set(d.x, d.y, d.z), Q.identity(), SC.setScalar(Math.max(.001, d.s * d.l / d.L)))); } T.bits.instanceMatrix.needsUpdate = true;
    const g = T.ride, tumble = R.tumble > 0, yo = g.yo; R.lean = damp(R.lean, clamp(-R.vx * .05, -.62, .62), 8, dt);
    g.position.set(R.x, R.y + (tumble ? Math.abs(Math.sin(t * 18)) * .25 : 0), R.z); g.rotation.set(slopeP(R.z) * .9, tumble ? t * 10 : R.vx * .035, tumble ? Math.sin(t * 16) * .8 : R.lean + (R.grounded ? 0 : R.spin), 'YXZ');
    if (!R.grounded) g.rotation.x = -.18 + R.vy * .015; yo.pose = tumble || !R.grounded ? 'air' : 'idle'; yo.sp = 0; G.animPerson(yo, dt);
    if (!tumble && R.grounded) { yo.r.body.rotation.x = .38; yo.r.body.position.y = -.08; yo.r.legL.rotation.x = -.55; yo.r.legR.rotation.x = -.5; yo.r.armL.rotation.x = -.95; yo.r.armR.rotation.x = -.9; yo.r.armL.rotation.z = .35; yo.r.armR.rotation.z = -.35; yo.r.head.rotation.x = -.12; }
    T.sky.position.set(0, R.y, R.z); T.slope.position.z = 0;
    const back = tall ? 9.4 : 10.6, up = tall ? 4.3 : 3.7, look = 12; let cx = R.x * .78, cy = R.y + up + (R.grounded ? 0 : 1.2), cz = R.z - back - R.v * .03;
    const ck = snap ? 1 : 1 - Math.exp(-6.5 * dt), c = T.cam || (T.cam = { p: new V3(), l: new V3() });
    c.p.x = lerp(c.p.x, cx, ck); c.p.y = lerp(c.p.y, cy, ck); c.p.z = R.z + lerp(c.off ?? -back, cz - R.z, ck); c.off = c.p.z - R.z; c.l.set(lerp(c.l.x, R.x * .45, ck), lerp(c.l.y, R.y + 1.35, ck), R.z + look);
    cam.position.copy(c.p); P3.copy(c.l); P3.x += X0; cam.lookAt(P3); const f = (tall ? 68 : 56) + R.boost * 4 + Math.min(8, R.v * .12); cam.fov = snap || !R.fov ? f : damp(R.fov, f, 4, dt); R.fov = cam.fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  }

  let evenT = 1 / 60; const laters = [];
  function frame(dt) {
    evenT = lerp(evenT, dt, .2); dt = evenT; for (const l of laters.slice()) if ((l.s -= dt) <= 0) { laters.splice(laters.indexOf(l), 1); l.f(); }
    if (R.st === 'go') sim(dt); view(false, dt); music(dt); G.R.render(S, cam); if (R.st === 'go') hud();
  }
  let beatT = 0, beat = 0;
  function music(dt) { if (!ac || ac.state !== 'running' || !G.save.set.music) return; beatT -= dt; if (beatT > 0) return; beatT += R.st === 'go' ? .22 : .34; const n = beat++ % 16, f = 146.8 * Math.pow(2, [0, 3, 5, 7][Math.floor(n / 4) % 4] / 12); if (n % 2 === 0) tone(f, .16, 'triangle', 0, .1, 0, musicG); if (n % 4 === 0) tone(73, .12, 'sine', 0, .18, 40, musicG); }

  const MEDAL = ['', 'Bronze', 'Silver', 'Gold'], medalOf = () => R.score >= 900 && R.gates >= 10 ? 3 : R.score >= 480 ? 2 : 1;
  function finish() {
    if (R.st === 'end') return; R.st = 'end'; ui$?.classList.remove('run'); const D = data(), medal = R.medal = medalOf(), time = R.time = R.t, first = !D.runs, bonus = medal * 6 + (first ? 12 : 0) + (D.best && R.score > D.best ? 8 : 0), bucks = R.coins + bonus;
    const bestS = !D.best || R.score > D.best, bestT = !D.time || time < D.time; D.best = Math.max(D.best || 0, R.score); if (bestT) D.time = +time.toFixed(2); D.medal = Math.max(D.medal || 0, medal); D.runs = (D.runs || 0) + 1; D.taught = 1;
    G.addBucks(bucks, true); G.persist(); G.sfx('win'); hiss(.6, .08, 900); G.speak(medal === 3 ? 'Gold medal! Wow!' : 'You made it to the lodge!');
    if (!ui$) return; const e = el$('skiend'); e.innerHTML = `<h2>You made it!</h2><div class="skim medal m${medal}">${MEDAL[medal]} medal</div><p class="skistats"><b>${R.score}</b> points · ${time.toFixed(1)}s<br>${R.gates} gates · ${R.tricks} tricks · combo x${R.bestCombo || 1}</p><p class="ybwin">${G.coinPic}+${bucks}<small>${G.coinPic}${G.save.bucks} to spend</small></p>${bestS ? '<p>Your new best score!</p>' : D.best ? `<p>Best score ${D.best}</p>` : ''}${bestT && D.runs > 1 ? '<p>Your new best time!</p>' : ''}<button id="skiagain">Ski again</button><button id="skiback" class="two">Back to mountain</button>`;
    e.classList.add('on'); tapOn(e.querySelector('#skiagain'), () => { G.sfx('click'); reset(); }); tapOn(e.querySelector('#skiback'), () => { G.sfx('click'); leave(); });
  }

  function makeUI() {
    ui$ = document.createElement('div'); ui$.id = 'ski'; ui$.innerHTML = `<button id="skix" aria-label="Back">${svg('x')}</button><div id="skihead"><div class="ybn">${G.coinPic}<b id="skin">0</b></div><div id="skihud"><span>Flags <b id="skigate">0</b></span><span><b id="skitime">0.0</b>s</span><em id="skicombo"></em></div><div id="skibar"><u></u></div></div><div id="skipop"></div><div id="skihint"><b>Steer left and right. Tap Jump to fly!</b></div><button id="skil" aria-label="Left">◀</button><button id="skir" aria-label="Right">▶</button><button id="skijump" aria-label="Jump">${svg('up')}<span>Jump</span></button><div id="skiend"></div>`;
    document.body.append(ui$);
    const hold = (id, k) => { const b = el$(id); const on = e => { e.preventDefault(); btn[k] = 1; G.audioOn(); }; const off = () => btn[k] = 0; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); };
    hold('skil', 'l'); hold('skir', 'r'); tapOn(el$('skijump'), () => { G.audioOn(); jump(); }, true);
    tapOn(el$('skix'), () => { G.sfx('click'); G.hush(); if (R.st === 'go' && R.coins) G.addBucks(R.coins, true); leave(); });
    ui$.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag.id = e.pointerId; drag.x0 = e.clientX; drag.steer = 0; G.audioOn(); });
    ui$.addEventListener('pointermove', e => { if (e.pointerId !== drag.id) return; drag.steer = clamp((e.clientX - drag.x0) / 70, -1, 1); });
    const up = e => { if (e.pointerId === drag.id) { drag.id = null; drag.steer = 0; } }; ui$.addEventListener('pointerup', up); ui$.addEventListener('pointercancel', up);
    const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j' };
    addEventListener('keydown', e => { if (!G.skiOn || !R || R.st !== 'go') return; const k = KEY[e.code]; if (!k) return; e.preventDefault(); e.stopPropagation(); if (k === 'j') { if (!e.repeat) jump(); } else keys[k] = 1; }, true);
    addEventListener('keyup', e => { const k = KEY[e.code]; if (k && k !== 'j') keys[k] = 0; }, true);
  }

  const enter = G.skiPlay = async () => {
    G.lock = true; G.ui.refresh(); G.ui.hush(); await G.ui.fade(true); G.hush(); G.audioOn(); if (!S) { build(); makeUI(); }
    amb?.gain.setTargetAtTime(0, ac?.currentTime || 0, .2); ui$.classList.add('on'); G.skiOn = true; reset(); G.arcade = frame; await G.ui.fade(false);
  };
  const leave = G.skiLeave = async () => {
    G.persist(); await G.ui.fade(true); G.arcade = null; G.skiOn = false; ui$?.classList.remove('on', 'run'); el$('skiend')?.classList.remove('on'); G.lock = false; G.resize(); G.snapCam = true; G.ui.refresh();
    if (G.skiAt) G.fromPortal('ski', 4.5, -Math.PI / 2); await G.ui.fade(false); G.bucksChip?.();
  };

  G.initSki = () => {
    const spots = [[19.2, -90.4], [5.2, -91.2], [18.4, -93.6], [-0.5, -90]]; let s = null;
    for (const [x, z] of spots) { const y = heightAt(x, z); if (y < 40) continue; const p = { x, z }; if (G.collide(p, 1.8, y)) continue; if (Math.hypot(x - 16, z + 101) < 5 || Math.hypot(x - 9, z + 99) < 4.2 || Math.hypot(x - 9, z + 93) < 3.4 || Math.hypot(x - 14, z + 92) < 3.6) continue; s = { x, z, y }; break; }
    if (!s) s = { x: 19.2, z: -90.4, y: heightAt(19.2, -90.4) }; G.skiAt = s;
    const g = new THREE.Group(), b = new Build();
    b.cyl(3.4, 3.7, .22, 22, '#eef5ff', 0, .06, 0).cyl(2.9, 2.9, .07, 22, '#ffffff', 0, .2, 0);
    for (const x of [-2.5, 2.5]) b.cyl(.12, .14, 5.4, 8, '#ffffff', x, 2.7, 1.6).ball(.22, 1, x < 0 ? '#e8313a' : '#2f6bff', x, 5.5, 1.6);
    b.box(5.2, .18, .18, '#e8313a', 0, 4.55, 1.6);
    for (let i = 0; i < 4; i++) { const x = -1.3 + i * .85; b.rbox(.1, 1.7, .08, .03, ['#2f6bff', '#e8313a', '#ffd23f', '#1fb873'][i], x, 1.15, -1.55, { rx: -.18 }).rbox(.1, 1.7, .08, .03, ['#2f6bff', '#e8313a', '#ffd23f', '#1fb873'][i], x + .16, 1.15, -1.55, { rx: -.18 }); }
    b.rbox(3.6, .12, .42, .04, '#8a5a3a', 0, .38, -1.55);
    g.add(b.mesh(G.mats.own));
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const c = cv.getContext('2d'); c.fillStyle = '#1d4f9a'; c.fillRect(0, 0, 512, 160); c.fillStyle = '#ffffff'; c.font = FONT(78, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PEAK SKI', 256, 86);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.PlaneGeometry(5.4, 1.7); for (const r of [0, Math.PI]) { const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, 3.55, 1.6 + (r ? -.05 : .05)); m.rotation.y = r; g.add(m); }
    g.position.set(s.x, s.y, s.z); g.rotation.y = Math.PI; /* the gate faces the top, where the ground is level with it */ G.island.add(g);
    G.ticks.push(() => { if (Math.random() < .05 && G.P.pos.distanceToSquared(g.position) < 1400) G.puff(s.x + (Math.random() - .5) * 4, s.y + .5, s.z + (Math.random() - .5) * 4, [0xffffff, 0xd7ecff], 1, { s: .35, up: 1.6, g: -.2, l: 1.4 }); });
    G.addCol({ x: s.x, z: s.z, r: 3.3, y0: s.y - 1, y1: s.y + .3 }); G.addPortal({ id: 'ski', parent: g, at: [0, .2, 1.6], w: 4.75, h: 2.5, x: s.x, z: s.z - 1.6, y: s.y + .2, a: Math.PI, col: ['#5cc8ff', '#2f6bff', '#ffffff'], go: enter });
  };

  const ready = () => { if (!S) { build(); makeUI(); } };
  G.skiState = () => R; G.skiStart = () => { ready(); reset(); }; G.skiStep = sim; G.skiJump = jump; G.skiSteer = v => { drag.steer = clamp(v, -1, 1); }; G.skiFinish = () => { if (R) { R.z = LEN; finish(); } };
  G.skiBot = skill => { ready(); reset(); const dt = 1 / 60; let n = 0; while (R.st !== 'end' && n++ < 60 * 180) { const o = R.O.find(o => !o.dead && !o.done && o.z > R.z + 1 && o.z < R.z + 36 && (o.k === 'gate' || o.k === 'coin' || o.k === 'star' || o.k === 'ramp')); const bad = R.O.find(o => o.hit && !o.dead && o.z > R.z && o.z < R.z + 14 && Math.abs(o.x - R.x) < 2.2); let want = 0; if (o) want = clamp((o.x - R.x) * .35, -1, 1); if (bad && Math.random() < .4 + skill * .5) want = R.x < bad.x ? -1 : 1; drag.steer = want * skill + (Math.random() - .5) * (1 - skill); if (R.O.find(o => o.k === 'ramp' && !o.done && o.z - R.z < 6 && o.z > R.z) && R.grounded) jump(); sim(dt); } return { score: R.score, coins: R.coins, gates: R.gates, time: +R.t.toFixed(2), medal: R.medal, bumps: R.bumps }; };
})();
