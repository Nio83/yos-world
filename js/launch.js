// Cyber Launch: a mini game Yo can play any time. Fire the truck off a giant ramp, smash bricks and No Signal TVs, bounce, upgrade, go again.
// It has its own scene, so the island waits quietly while he plays. Everything he earns is kept in G.save.launch.
'use strict';
const LGATES = [250, 600, 1100, 1800, 2700], LW = 8; // where the Big TVs stand, and half the width of the road
const lGate = i => i < LGATES.length ? LGATES[i] : 2700 + (i - 4) * 1200;
const LZONES = [ // sky top, sky bottom, road, road edge
  { n: 'Home Skyway', top: '#2f93ee', hor: '#c2ecff', road: '#fff0c4', edge: '#2f6bff', isle: '#6fc24a' }, { n: 'Sunset Canyon', top: '#5a4fc0', hor: '#ffb27a', road: '#ffd9b0', edge: '#e8313a', isle: '#e08e5b' },
  { n: 'Neon Night', top: '#0c1040', hor: '#5a2fa8', road: '#6a74c8', edge: '#7ff5e0', isle: '#8b4dff', night: 1 }, { n: 'Ice Sky', top: '#3aa7d8', hor: '#eafaff', road: '#ffffff', edge: '#43d8d2', isle: '#dbe6f6' },
  { n: 'Candy Clouds', top: '#ff7fb0', hor: '#ffe3f0', road: '#fff', edge: '#ff5a8a', isle: '#ffb3d1' }, { n: 'Outer Space', top: '#05061a', hor: '#1c2560', road: '#8d97c8', edge: '#ffc21f', isle: '#9aa3b3', night: 1 },
];
const LCARS = [ // each Big TV he smashes unlocks the next one
  { id: 'cybertruck', n: 'Cybertruck', need: 0, make: () => G.makeTruck() }, { id: 'brickcar', n: 'Brick Car', need: 1, make: () => G.makeBrickCar() }, { id: 'cybertruck', n: 'Red Truck', need: 2, f: 'sepia(1) saturate(9) hue-rotate(-62deg)', make: () => G.makeTruck('#e8313a') },
  { id: 'cybertruck', n: 'Gold Truck', need: 3, f: 'sepia(1) saturate(5)', make: () => G.makeTruck('#ffc21f') }, { id: 'ferrari', n: 'Red Ferrari', need: 4, make: () => G.makeFerrari() }, { id: 'cybertruck', n: 'Rainbow Truck', need: 5, f: 'sepia(1) saturate(8) hue-rotate(220deg)', rainbow: 1, make: () => G.makeTruck('#ffffff') },
];
const LUPS = [['motor', 'Motor', 'Faster start', 'wheel'], ['rocket', 'Rocket', 'More fuel', 'bolt'], ['spring', 'Springs', 'Bigger bounce', 'up'], ['zevo', 'Zevo', 'Longer zap', 'tv']];
const LGOALS = [['tv', 'Smash 4 TVs in one run', 4], ['perfect', 'Slam down 3 times in one run', 3], ['tower', 'Smash 8 brick towers in one run', 8], ['rush', 'Start a Signal Rush', 1], ['zap', 'Zap 5 bugs in one run', 5], ['combo', 'Get a 12 combo', 12], ['perfect', 'Slam down 12 times in one run', 12], ['tv', 'Smash 14 TVs in one run', 14], ['zap', 'Zap 15 bugs in one run', 15], ['rush', 'Start 2 Signal Rushes in one run', 2], ['tower', 'Smash 30 towers in one run', 30], ['combo', 'Get a 40 combo', 40]];
const lCost = lv => Math.round(35 * Math.pow(1.62, lv) / 5) * 5;
const rampY = s => { const u = clamp((s + 64) / 64, 0, 1); return 24 * (1 - u) * (1 - u) + 5 * u * u * u; };

G.launchGame = () => {
  if (G.mini) return G.mini; const D = G.save.launch = { best: 0, bricks: 0, tvs: 0, car: 0, runs: 0, goal: 0, up: {}, ...G.save.launch }; for (const u of LUPS) D.up[u[0]] ??= 0;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .3, 700), M = { scene: S, cam }, mat = new THREE.MeshLambertMaterial({ vertexColors: true }), shiny = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: 0x99a4b5 });
  const hemi = new THREE.HemisphereLight(0xffffff, 0xa8b4d8, 2); const sun = new THREE.DirectionalLight(0xfff3d9, 2.6); sun.position.set(6, 12, 9); S.add(hemi, sun); S.fog = new THREE.Fog(0xc2ecff, 130, 330);
  // Island parts carry the island's own paint; here they get plain paint.
  const own = new Map(), plain = g => { g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; if (o.material === G.mats.metal) o.material = shiny; else if (o.material !== G.mats.glow && o.material !== G.mats.glass && o.material.vertexColors) o.material = mat; else if (o.material.isMeshPhongMaterial && o.material !== G.mats.glass) { if (!own.has(o.material)) own.set(o.material, o.material.clone()); o.material = own.get(o.material); } }); return g; };

  // ---------- Sky, road and scenery ----------
  const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, night: { value: 0 }, t: U.uTime };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.)).xyww;}', fragmentShader: `varying vec3 d;uniform vec3 top,hor;uniform float night,t;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){vec3 n=normalize(d);vec3 c=mix(hor,top,pow(clamp(n.y*1.3+.12,0.,1.),.7));vec3 q=floor(n*110.);c+=step(.996,h(q))*night*(.6+.4*sin(t*2.+h(q+3.)*40.));gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); sky.renderOrder = -10; sky.frustumCulled = false; S.add(sky);
  const CH = 40, NC = 10, rb = new Build(); rb.box(LW * 2 + 2, 1.2, CH, '#ffffff', 0, -.6, 0); for (let i = 0; i < 5; i++) for (const x of [-2.7, 2.7]) rb.box(.35, .04, 4, '#cfd6ea', x, .02, -CH / 2 + 4 + i * 8);
  const eb = new Build(); for (let i = 0; i < 10; i++) for (const x of [-LW - 1, LW + 1]) { eb.rbox(1.4, 1.1, 3.9, .12, i % 2 ? '#ffffff' : '#d5dcf0', x, 0, -CH / 2 + 2 + i * 4); for (const z of [-1, 1]) eb.cyl(.38, .38, .25, 10, i % 2 ? '#ffffff' : '#d5dcf0', x, .65, -CH / 2 + 2 + i * 4 + z); }
  const roadM = new THREE.MeshLambertMaterial({ vertexColors: true }), edgeM = roadM.clone(), isleM = roadM.clone(), road = new THREE.InstancedMesh(rb.geo(), roadM, NC), edge = new THREE.InstancedMesh(eb.geo(), edgeM, NC);
  const ib = new Build(); ib.ball(6, 1, '#ffffff', 0, 0, 0, { sy: .35, jitter: .1 }).cone(5, 8, 7, '#c9b8a0', 0, -4.6, 0, { rx: Math.PI }).box(2.4, 3, 2.4, '#ffe3a0', -1, 3, 0).box(2.4, 2, 2.4, '#ffb0b5', -1, 5.4, 0).box(1.8, 4.6, 1.8, '#a9c4ff', 2, 3.6, 1).cyl(.5, .5, .4, 8, '#ffffff', -1, 6.6, 0).cyl(.5, .5, .4, 8, '#ffffff', 2, 6, 1);
  const isle = new THREE.InstancedMesh(ib.geo(), isleM, 20), cb = new Build(); cb.ball(3, 1, '#fff', 0, 0, 0, { sy: .6 }).ball(2.3, 1, '#fff', 3, -.3, .4, { sy: .6 }).ball(2.1, 1, '#fff', -2.9, -.4, -.3, { sy: .6 }); const cloud = new THREE.InstancedMesh(cb.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: .35 }), 26);
  const rp = new Build(), rc = ['#e8313a', '#ffc21f', '#2f6bff', '#1fb873']; for (let i = 0; i < 32; i++) { const s = -64 + i * 2, y0 = rampY(s), y1 = rampY(s + 2), a = Math.atan2(y1 - y0, 2); rp.box(6, .5, Math.hypot(2, y1 - y0) + .15, i % 2 ? '#ffffff' : '#e6ecfb', 0, (y0 + y1) / 2 - .3, -s - 1, { rx: a }); for (const x of [-3.2, 3.2]) rp.box(.6, 1, Math.hypot(2, y1 - y0) + .15, rc[i % 4], x, (y0 + y1) / 2, -s - 1, { rx: a }); if (i % 4 === 1) for (const x of [-2.6, 2.6]) rp.box(.8, y0 + 40, .8, rc[(i >> 2) % 4], x, y0 / 2 - 20.6, -s - 1); }
  rp.box(9, .8, 12, '#ffffff', 0, 23.4, 69).box(9, 60, 12, '#c9d3ea', 0, -7, 69); const ramp = rp.mesh(mat, false); S.add(road, edge, isle, cloud, ramp);
  const X = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), Co = new THREE.Color();
  const put = (m, i, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => m.setMatrixAt(i, X.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Sc.set(sx, sy, sz)));

  // ---------- Things on the road ----------
  const bg = new Build(); bg.rbox(2, 1.1, 2, .1, '#ffffff', 0, 0, 0); for (const x of [-.5, .5]) for (const z of [-.5, .5]) bg.cyl(.3, .3, .24, 10, '#ffffff', x, .66, z); const NB = 460, blocks = new THREE.InstancedMesh(bg.geo(), mat, NB); for (let i = 0; i < NB; i++) blocks.setColorAt(i, Co.set('#fff'));
  const cg = new Build(); cg.rbox(1.1, .6, .75, .08, '#ffc21f', 0, 0, 0).cyl(.17, .17, .16, 8, '#ffe27a', -.27, .36, 0).cyl(.17, .17, .16, 8, '#ffe27a', .27, .36, 0); const NG = 130, gold = new THREE.InstancedMesh(cg.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x8a5a00, emissiveIntensity: .6 }), NG);
  const NL = 34, lines = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .07, 9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5 }), NL), LN = Array.from({ length: NL }, () => ({ x: 0, y: 0, s: -999 }));
  for (const m of [road, edge, isle, cloud, blocks, gold, lines]) m.frustumCulled = false; S.add(blocks, gold, lines);
  const screenTex = fn => { const c = document.createElement('canvas'); c.width = 512; c.height = 288; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const noSig = screenTex(x => { x.fillStyle = '#1730a8'; x.fillRect(0, 0, 512, 288); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(86, 84, 340, 120, 14); x.fill(); x.fillStyle = '#12224a'; x.font = '700 56px Lexend, Arial'; x.textAlign = 'center'; x.fillText('No Signal', 256, 163); });
  const yesSig = screenTex(x => { ['#e8313a', '#ff8a2a', '#ffc21f', '#1fb873', '#2f6bff', '#8b4dff'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 86, 0, 87, 288); }); x.fillStyle = '#fff'; x.font = '800 130px Lexend, Arial'; x.textAlign = 'center'; x.fillText('YO!', 256, 190); });
  const mNo = new THREE.MeshBasicMaterial({ map: noSig }), mYes = new THREE.MeshBasicMaterial({ map: yesSig }), sg = new THREE.PlaneGeometry(4.3, 2.42); const tvb = new Build(); tvb.rbox(4.6, 2.72, .5, .1, '#14161d', 0, 0, 0).box(1.4, .5, .3, '#4a5068', 0, -1.55, 0); const tvg = tvb.geo();
  const mkTV = () => { const g = new THREE.Group(), s = new THREE.Mesh(sg, mNo); s.position.z = .27; g.add(new THREE.Mesh(tvg, shiny), s); g.scr = s; return g; };
  const mkBug = () => { const g = plain(G.makeBug(pick(['#7a3bd0', '#2b8c56', '#d04a3b']))); g.scale.setScalar(9); return g; };
  const mkZ = () => { const g = plain(G.makeZevo(3.4)), h = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 5, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x5b8cff, transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false })); h.position.y = .7; g.add(h); return g; };
  const mkPad = () => { const b = new Build(); b.cyl(2.7, 2.9, .5, 20, '#23262f', 0, .25, 0).cyl(2.2, 2.2, .12, 20, '#1fd98a', 0, .54, 0).cone(.9, 1.3, 3, '#ffffff', 0, .64, 0, { rx: -Math.PI / 2, sy: 1, sz: .15 }); return b.mesh(mat, false); };
  const pools = { tv: [mkTV, []], bug: [mkBug, []], zevo: [mkZ, []], pad: [mkPad, []] }; const get = k => { const [mk, L] = pools[k]; const g = L.pop() || mk(); g.visible = true; g.rotation.set(0, 0, 0); if (g.scr) g.scr.material = mNo; S.add(g); return g; }, free = o => { if (o.g) { S.remove(o.g); pools[o.k][1].push(o.g); o.g = null; } };
  const gateG = new THREE.Group(), gs = new THREE.Mesh(new THREE.PlaneGeometry(21, 11.8), mNo), gb = new Build(); gb.rbox(22.4, 13.2, 1.2, .3, '#14161d', 0, 7.4, -.7).box(2, 40, 2, '#4a5068', -11, -12, -.7).box(2, 40, 2, '#4a5068', 11, -12, -.7); gs.position.y = 7.4; gateG.add(gb.mesh(shiny, false), gs); S.add(gateG);
  const flagB = new Build(); flagB.cyl(.12, .12, 9, 8, '#ffffff', -LW, 4.5, 0).cyl(.12, .12, 9, 8, '#ffffff', LW, 4.5, 0); for (let i = 0; i < 16; i++) flagB.box(1, 1, .1, i % 2 ? '#ffc21f' : '#e8313a', -LW + .5 + i, 8.4, 0); const flag = flagB.mesh(mat, false); S.add(flag);

  // ---------- The truck ----------
  const T = new THREE.Group(), body = new THREE.Group(); T.add(body); S.add(T); let model; const flameM = new THREE.MeshBasicMaterial({ color: 0xffa62a, transparent: true, opacity: .9 }), flame = new THREE.Group(); for (const x of [-.65, .65]) { const f = new THREE.Mesh(new THREE.ConeGeometry(.45, 3.4, 10), flameM); f.rotation.x = Math.PI / 2; f.position.set(x, 1, 4.2); flame.add(f); } body.add(flame);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(3.4, 20, 14), new THREE.MeshBasicMaterial({ color: 0x5b8cff, transparent: true, opacity: .3, depthWrite: false })); halo.position.y = 1; body.add(halo);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24), new THREE.MeshBasicMaterial({ color: 0x12224a, transparent: true, opacity: .35, depthWrite: false })), ring = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.1, 32), new THREE.MeshBasicMaterial({ color: 0x1fd98a, transparent: true, depthWrite: false })); blob.rotation.x = ring.rotation.x = -Math.PI / 2; const drop = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45, depthWrite: false })), wave = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.1, 36), new THREE.MeshBasicMaterial({ color: 0x8dffc8, transparent: true, depthWrite: false })); wave.rotation.x = -Math.PI / 2; wave.t = 0; S.add(blob, ring, drop, wave);
  const setCar = () => { if (D.tvs < LCARS[D.car]?.need || !LCARS[D.car]) D.car = 0; if (model) body.remove(model); model = LCARS[D.car].make(); plain(model); model.rotation.y = Math.PI; if (LCARS[D.car].rainbow) model.traverse(o => { if (o.isMesh && o.material === shiny) o.material = rainM; }); body.add(model); }; const rainM = shiny.clone();

  // ---------- Screen parts ----------
  let ui = el('cl'); if (!ui) { ui = document.createElement('div'); ui.id = 'cl'; document.body.append(ui); }
  ui.innerHTML = `<button id="clx" aria-label="Back to my world">${svg('x')}</button><div id="cltop"><b id="cldist"></b><div id="clway"><i></i></div><small id="clnext"></small></div><div id="clgold"><i></i><b></b></div><div id="clsig" aria-label="Signal">${'<i></i>'.repeat(5)}</div><div id="clpop" role="status"></div><div id="clcombo"></div><div id="clhint"></div>
  <div id="clsteer" aria-label="Steer">${svg("up")}<b></b>${svg("up")}<span>Steer</span></div><button id="cldown">${svg("up")}<span>Down</span></button><div id="clpow"><div><u></u></div><b>Tap on green!</b></div><button id="clgo"><span></span></button><div id="clend"></div><div id="clflash"></div>`;
  const $ = s => ui.querySelector(s), go = $('#clgo'), dn = $('#cldown'), pad = $('#clsteer'), knob = pad.querySelector('b'), GRAV = 34, SLAM = 46, TOP = 11, pop = $('#clpop'), cb2 = $('#clcombo');
  let popT; const say = (t, c = '#ffd23f') => { pop.textContent = t; pop.style.color = c; pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on'); clearTimeout(popT); popT = setTimeout(() => pop.classList.remove('on'), 900); };

  // ---------- One run ----------
  let R, objs = [], bits = [], st = 'ready', nextS = 0, slow = 0, shake = 0, clock = 0, beat = 0, bt = 0, zone = -1, holding = false;
  const fuelMax = () => 1.1 + D.up.rocket * .3;
  const reset = () => {
    objs.forEach(free); objs = []; bits = []; nextS = 34; zone = -1; R = { s: -64, y: 24, x: 0, tx: 0, v: 0, vy: 0, fuel: fuelMax(), gate: 0, sig: 0, rush: 0, zevo: 0, combo: 0, gold: 0, roll: 0, spin: 0, spinV: 0, cool: 0, max: 0, c: { tv: 0, perfect: 0, tower: 0, rush: 0, zap: 0, combo: 0 }, best: D.best }; st = 'ready'; holding = false; cam.userData.set = false;
    setCar(); flag.visible = D.best > 60; flag.position.z = -D.best; ui.className = 'ready'; go.innerHTML = '<span>Launch</span>'; go.classList.remove('now'); cb2.textContent = ''; $('#clend').innerHTML = ''; $('#clhint').textContent = ''; hud(true); LN.forEach(l => l.s = -999); showGate(); while (nextS < 300) spawn();
  };
  const showGate = () => { gateG.position.z = -lGate(R.gate); gs.material = mNo; gateG.visible = true; R.gone = 0; };
  const add = (k, x, y, s, o = {}) => { const b = { k, x, y, s, ph: Math.random() * 9, ...o }; if (pools[k]) { b.g = get(k); b.g.position.set(x, y, -s); } objs.push(b); return b; };
  const lane = () => pick([-5.2, 0, 5.2]), arc = (x, s, n, h, y0 = 1.4) => { for (let i = 0; i < n; i++) add('gold', x, y0 + Math.sin((i + .5) / n * Math.PI) * h, s + i * 3.4); };
  const tower = (x, s, n) => add('tower', x, 0, s, { n, cs: Array.from({ length: n }, () => pick(['#e8313a', '#ffc21f', '#2f6bff', '#1fb873', '#ff8a2a', '#8b4dff'])) });
  function spawn() {
    const s = nextS, hard = clamp(s / 2500, 0, 1), near = [0, 1].some(i => { const g = lGate(R.gate + i); return s > g - 34 && s < g + 16; }); if (near) { nextS += 12; return; }
    const r = Math.random(), x = lane(); let len = 18;
    if (r < .2) { const ls = shuffle([-5.2, 0, 5.2]).slice(0, 1 + Math.floor(Math.random() * 3)); ls.forEach((q, i) => tower(q, s + i * 3, 2 + Math.floor(Math.random() * 4))); }
    else if (r < .4) { tower(x, s, 2); add('tv', x, 4.1, s); if (Math.random() < .5) arc(x, s + 8, 5, 4, 4); len = 26; }
    else if (r < .54) { const dx = pick([-1, 0, 1]) * 2.6; for (let i = 0; i < 3; i++) add('tv', clamp(x + dx * i, -6, 6), 2.6 + i * 2.4, s + i * 17); len = 52; }
    else if (r < .66) { arc(x, s, 9, 6); len = 32; }
    else if (r < .76) { add('pad', x, 0, s); arc(x, s + 5, 9, 7, 2.5); add('tv', x, 8.5, s + 20); len = 38; }
    else if (r < .85 && s > 90) { add('zevo', x, 0, s); for (let i = 0; i < 6; i++) add('bug', lane(), 1.6 + Math.random() * 5, s + 26 + i * 9); len = 84; }
    else { const n = 1 + Math.floor(Math.random() * (1.4 + hard * 2)), skip = lane(); [-5.2, 0, 5.2].filter(q => q !== skip).slice(0, n).forEach((q, i) => add('bug', q, 1.5 + Math.random() * (3 + hard * 6), s + i * 4)); arc(skip, s - 4, 4, 2); }
    nextS += len + 5 + Math.random() * 9;
  }
  const burst = (x, y, s, cs, n, p = 12) => { for (let i = 0; i < n; i++) { if (bits.length > 230) bits.shift(); bits.push({ x: x + (Math.random() - .5) * 2, y: y + Math.random() * 1.5, s, vx: (Math.random() - .5) * p * 1.6, vy: 4 + Math.random() * p, vs: R.v * (.55 + Math.random() * .75), r: Math.random() * 6, w: (Math.random() - .5) * 14, z: .22 + Math.random() * .42, c: cs[i % cs.length], t: 1.7 }); } };
  // Faster than the truck can hold, extra speed counts for less, so no run lasts forever.
  const speed = d => { const top = 42 + D.up.motor * 4; R.v += d * clamp(1.5 - R.v / top, .12, 1); };
  const earn = n => { R.gold += n; }, hit = n => { R.combo += n; R.cT = 3; R.c.combo = Math.max(R.c.combo, R.combo); if (R.combo > 1) { cb2.textContent = 'x' + R.combo; cb2.classList.remove('on'); void cb2.offsetWidth; cb2.classList.add('on'); } };
  const note = () => G.sfx('note', R.combo);
  const signal = () => { if (R.rush > 0) return; if (++R.sig >= 5) { R.sig = 0; R.rush = 6; R.c.rush++; R.fuel = fuelMax(); say('SIGNAL RUSH!', '#7ff5e0'); G.sfx('win'); flash('#7ff5e0'); slow = .25; if (!G.save.set.calm) G.speak('Signal Rush!'); } };
  const flash = c => { const f = $('#clflash'); f.style.background = c; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); };
  const touch = o => {
    const P = R; o.dead = true;
    if (o.k === 'gold') { earn(1); hit(0); G.sfx('note', (P.gn = ((P.gn || 0) + 1) % 11)); burst(o.x, o.y, o.s, ['#ffe27a'], 2, 5); return; }
    if (o.k === 'tower') { P.c.tower++; earn(o.n); hit(1); speed(1.6); P.vy = P.dive ? P.vy : Math.max(P.vy, 5); burst(o.x, 1, o.s, o.cs, o.n * 4, 15); G.sfx('lego'); G.sfx('land'); shake = Math.max(shake, .35); return; }
    if (o.k === 'tv') { P.c.tv++; earn(3); hit(1); speed(3); P.vy = P.dive ? P.vy : Math.max(P.vy, 9); P.fuel = Math.min(fuelMax(), P.fuel + .25); burst(o.x, o.y, o.s, ['#e8313a', '#ff8a2a', '#ffc21f', '#1fb873', '#2f6bff', '#8b4dff'], 16, 14); o.g.scr.material = mYes; o.fly = 1; o.dead = false; o.off = true; G.sfx('zap'); note(); slow = Math.max(slow, .05); shake = Math.max(shake, .3); signal(); return; }
    if (o.k === 'pad') { o.dead = false; o.off = true; P.dive = 0; P.vy = 23 + D.up.spring * .3; speed(4); hit(1); say('BOING!', '#1fd98a'); G.sfx('boing'); P.spinV = 7; return; }
    if (o.k === 'zevo') { P.zevo = 4 + D.up.zevo * .8; hit(1); say('ZEVO POWER!', '#a9c4ff'); G.sfx('wake'); flash('#5b8cff'); burst(o.x, 2, o.s, ['#5b8cff', '#ffffff'], 14); return; }
    if (o.k === 'bug') { if (P.zevo > 0 || P.rush > 0 || P.dive) { zap(o); return; } P.v *= .8; P.combo = 0; cb2.textContent = ''; say('Splat!', '#ffb3d1'); burst(o.x, o.y, o.s, ['#7a3bd0', '#a7f0cd'], 8); G.sfx('bump'); shake = .5; }
  };
  const zap = o => { o.dead = true; R.c.zap++; earn(4); hit(1); speed(1.5); G.sfx('zap'); note(); burst(o.x, o.y, o.s, ['#5b8cff', '#ffffff', '#ffe27a'], 10); };
  // Down: the truck drops straight to the road, breaks everything around the landing spot, and bounces back up.
  const REACH = { x: 3.6, s: 6.5 }, inSlam = (o, at) => !o.off && !o.dead && o.k !== 'gold' && o.k !== 'pad' && o.k !== 'zevo' && o.y < 9 && Math.abs(o.x - R.x) < REACH.x && Math.abs(o.s - at) < REACH.s;
  const dive = () => { if (st !== 'fly' || R.dive || R.y < .6) return; R.dive = 1; holding = false; D.slams = (D.slams || 0) + 1; G.sfx('glide'); R.spinV = 0; R.spin = 0; };
  const slam = () => { R.dive = 0; R.c.perfect++; const L = objs.filter(o => inSlam(o, R.s)); L.forEach(touch); R.vy = 12.5 + D.up.spring * .5; R.v *= .95; if (L.length) { hit(1); say(L.length > 1 ? 'MEGA SLAM!' : 'SLAM!', '#8dffc8'); G.sfx('right'); R.v *= 1.03; } else if (R.rush > 0) R.v *= 1.03; G.sfx('land'); G.sfx('boing'); shake = Math.max(shake, .55); wave.t = .45; wave.position.set(R.x, .12, -R.s); burst(R.x, 0, R.s, ['#1fd98a', '#ffffff', '#ffe27a'], 14, 10); };

  const press = () => {
    if (st === 'ready') { const k = 1 - Math.abs(Math.sin(clock * 2.6)); R.pow = k; st = 'roll'; ui.className = 'run'; go.innerHTML = `<span>${svg('up')}Up</span>`; G.engine(LCARS[D.car].id === 'ferrari' ? 'v8' : 'ev'); if (k > .8) { say('PERFECT LAUNCH!', '#8dffc8'); G.sfx('right'); } else if (k > .5) { say('GREAT!'); G.sfx('honk'); } else { say('GO!', '#fff'); G.sfx('honk'); } D.runs++; return; }
    if (st === 'fly' && !R.dive) holding = true;
  };
  const finish = () => {
    st = 'over'; G.engine(null); G.sfx('land'); const m = Math.floor(R.max), nb = m > D.best, g = LGOALS[D.goal % LGOALS.length], round = Math.floor(D.goal / LGOALS.length), need = g[2] * (1 + round), got = R.c[g[0]] >= need; const dist = Math.floor(m / 12), reward = got ? 40 + D.goal * 25 : 0, total = R.gold + dist + reward; D.bricks += total; if (nb) D.best = m; const old = D.goal; if (got) D.goal++; G.persist();
    const nx = lGate(R.gate) - m; if (nb) { G.sfx('win'); G.speak(`New best! ${m} meters!`); } setTimeout(() => { if (st === 'over') panel(m, nb, nx, total, got ? LGOALS[old % LGOALS.length] : null, reward); }, 650);
  };
  const goalText = () => { const g = LGOALS[D.goal % LGOALS.length], r = 1 + Math.floor(D.goal / LGOALS.length); return r > 1 ? g[1].replace(g[2], g[2] * r) : g[1]; };
  function panel(m, nb, nx, total, got, reward) {
    ui.className = 'over'; const e = $('#clend'), draw = () => {
      e.innerHTML = `<div><h2>${m} meters${nb ? ' <em>New best!</em>' : ''}</h2><p class="near">${nx < 150 ? `So close! Only ${nx} m to the next Big TV.` : `Next Big TV in ${nx} m.`}</p>${got ? `<p class="got">Challenge done! +${reward} bricks</p>` : ''}<p class="goal"><b>Challenge</b> ${goalText()}</p>
      <div class="ups">${LUPS.map(u => { const lv = D.up[u[0]], c = lCost(lv); return `<button data-u="${u[0]}" ${lv >= 10 || D.bricks < c ? 'class="no"' : ''}>${svg(u[3])}<span><b>${u[1]}</b><small>${u[2]}</small><u>${Array.from({ length: 10 }, (_, i) => `<i${i < lv ? ' class="f"' : ''}></i>`).join('')}</u></span><em>${lv >= 10 ? 'Max' : c}</em></button>`; }).join('')}</div>
      <div class="cars">${LCARS.map((c, i) => `<button data-c="${i}" class="${i === D.car ? 'sel' : ''} ${D.tvs < c.need ? 'lock' : ''}" aria-label="${c.n}"><span style="${c.f ? `filter:${c.f}` : ''}">${G.giftPic(c.id)}</span><small>${D.tvs < c.need ? `Big TV ${c.need}` : c.n}</small></button>`).join('')}</div><button class="main" id="clagain">Go again</button></div>`;
      $('#clgold b').textContent = D.bricks;
      e.querySelectorAll('[data-u]').forEach(b => tapOn(b, () => { const k = b.dataset.u, c = lCost(D.up[k]); if (D.up[k] >= 10) return; if (D.bricks < c) { G.sfx('wrong'); say(`${c - D.bricks} more bricks`, '#fff'); return; } D.bricks -= c; D.up[k]++; G.sfx('right'); G.persist(); draw(); }));
      e.querySelectorAll('[data-c]').forEach(b => tapOn(b, () => { const i = +b.dataset.c, c = LCARS[i]; if (D.tvs < c.need) { G.sfx('wrong'); say(`Smash Big TV ${c.need}!`, '#fff'); return; } D.car = i; setCar(); G.sfx('pop'); G.persist(); draw(); })); tapOn(e.querySelector('#clagain'), () => { G.sfx('click'); reset(); });
    }; draw(); let n = Math.max(0, D.bricks - total); const lab = $('#clgold b'), tick = () => { if (st !== 'over' || !lab.isConnected) return; if (n < D.bricks) { n = Math.min(D.bricks, n + Math.max(1, Math.ceil(total / 24))); lab.textContent = n; G.sfx('spark'); setTimeout(tick, 40); } }; if (total) { lab.textContent = n; tick(); }
  }
  let hudT = 0; const hud = force => { hudT = .08; const m = Math.max(0, Math.floor(R.max)), g = lGate(R.gate), g0 = R.gate ? lGate(R.gate - 1) : 0; $('#cldist').textContent = m + ' m'; $('#clway i').style.width = clamp((m - g0) / (g - g0), 0, 1) * 100 + '%'; $('#clnext').textContent = st === 'ready' ? (D.best ? `Best ${D.best} m` : 'Fly to the Big TV!') : `Big TV in ${Math.max(0, g - m)} m`; if (st !== 'over') $('#clgold b').textContent = st === 'ready' ? D.bricks : R.gold; [...$('#clsig').children].forEach((b, i) => b.classList.toggle('f', R.rush > 0 || i < R.sig)); ui.classList.toggle('rush', R.rush > 0); };

  // ---------- Every frame ----------
  M.step = raw => {
    G.dt = raw; G.t += raw; U.uTime.value = G.t; G.runTimers(); G.runTweens(); let dt = raw; if (slow > 0) { slow -= raw; dt *= .25; } clock += dt; const P = R, calm = G.save.set.calm;
    if (st === 'ready') { const k = Math.sin(clock * 2.6); $('#clpow u').style.left = 50 + k * 48 + '%'; }
    if (st === 'roll') { const top = (30 + D.up.motor * 4.6) * (.72 + P.pow * .4); P.v = Math.min(top, P.v + top * 1.05 * dt + 3 * dt); P.s += P.v * dt; P.y = rampY(P.s); if (P.s >= 0) { st = 'fly'; P.vy = 11 + P.v * .08; P.spinV = 3; G.sfx('glide'); G.sfx('boing'); if (!(D.slams > 3)) $('#clhint').textContent = 'Slide the pad to steer'; } }
    if (st === 'fly') {
      const prev = P.s; if (P.rush > 0) { P.rush -= dt; P.v = Math.max(P.v, 52); if (P.rush <= 0) say('Nice!', '#fff'); } P.zevo = Math.max(0, P.zevo - dt); P.cool -= dt; if ((P.cT = (P.cT || 0) - dt) < 0 && P.combo) { P.combo = 0; cb2.textContent = ''; }
      const burn = holding && P.fuel > 0; if (burn) { P.fuel -= dt; speed(17 * dt); P.vy += 62 * dt; P.vy = Math.min(P.vy, 13); if (Math.random() < .5) bits.push({ x: P.x, y: P.y + .6, s: P.s - 3, vx: (Math.random() - .5) * 4, vy: -2, vs: P.v * .3, r: 0, w: 4, z: .3, c: pick(['#ffa62a', '#ffe27a', '#ffffff']), t: .5 }); }
      P.v -= (3 + P.s / 210) * dt; P.vy = P.dive ? -SLAM : P.vy - GRAV * dt; P.y += P.vy * dt; if (P.y > TOP - 3 && P.vy > 0) P.vy *= Math.exp(-6 * dt); if (P.y > TOP) { P.y = TOP; P.vy = Math.min(P.vy, 0); }
      if (P.y <= 0) { P.y = 0; const fast = P.vy < -5; if (fast) { if (P.dive || P.rush > 0) slam(); else { P.vy *= -(.42 + D.up.spring * .022); P.v *= .8 + D.up.spring * .006; G.sfx('land'); burst(P.x, 0, P.s, ['#ffffff', '#e6ecfb'], 5, 5); shake = Math.max(shake, .15); } } else { P.vy = 0; P.v -= 10 * dt; } }
      P.s += Math.max(0, P.v) * dt; P.max = Math.max(P.max, P.s);
      const kx = (M.keys.ArrowRight ? 1 : 0) - (M.keys.ArrowLeft ? 1 : 0); P.tx = clamp(P.tx + kx * 18 * dt, -6.6, 6.6);
      const px = P.x; const aim = objs.find(o => !o.off && !o.dead && (o.k === 'tv' || o.k === 'tower' || o.k === 'pad') && o.s > P.s && o.s < P.s + 26 && Math.abs(o.x - P.tx) < 1.9); P.aim = damp(P.aim || 0, aim ? (aim.x - P.tx) * .75 : 0, 8, dt); P.x = damp(P.x, P.tx + P.aim, 17, raw); P.lean = damp(P.lean || 0, (P.x - px) / Math.max(raw, .001) * .02, 9, dt);
      // Things he touches. A little extra reach keeps it friendly.
      const pull = P.rush > 0 ? 7 : 2.4;
      for (const o of objs) { if (o.off || o.dead) continue; const ds = o.s - P.s; if (ds > 60) continue; if (o.k === 'gold' && Math.abs(ds) < 9 && Math.abs(o.x - P.x) < pull + 1 && Math.abs(o.y - P.y - 1) < pull + 2) { o.x = damp(o.x, P.x, 14, dt); o.y = damp(o.y, P.y + 1, 14, dt); } if (o.k === 'bug' && P.zevo > 0 && ds < 24 && ds > -4) { zap(o); continue; }
        if (o.s < prev - 2.6 || o.s > P.s + 2.8) continue; const w = { gold: 2, tower: 2.5, tv: 3.6, pad: 3, zevo: 2.8, bug: 1.9 }[o.k] + (P.rush > 0 ? 2.5 : 0); if (Math.abs(o.x - P.x) > w) continue; const lo = o.k === 'tv' ? o.y - 3.2 : o.k === 'bug' || o.k === 'gold' ? o.y - 2.4 : -1, hi = o.k === 'tower' ? o.n * 1.1 + .8 : o.k === 'pad' ? .9 : o.k === 'zevo' ? 5   : o.k === 'tv' ? o.y + 2.6 : o.y + 1.7; if (P.y > hi || P.y < lo) continue; touch(o); }
      const g = lGate(P.gate); if (P.s > g && !P.gone) { P.gone = 1; P.gate++; if (P.gate > D.tvs) { D.tvs = P.gate; const c = LCARS.find(c => c.need === P.gate); if (c) G.later(1.1, () => { say(`${c.n} unlocked!`); G.speak(`You unlocked the ${c.n}!`); }); } P.v = Math.max(P.v + 5, 34); P.dive = 0; P.vy = 15; P.fuel = fuelMax(); earn(25); hit(3); say(`BIG TV ${P.gate} SMASHED!`); flash('#ffffff'); slow = .45; shake = calm ? 0 : 1.1; for (let i = -4; i <= 4; i++) burst(i * 2.2, 3 + Math.random() * 8, g + 2, ['#1730a8', '#ffffff', '#2f6bff', '#14161d', '#ffc21f'], 9, 20); G.sfx('win'); G.sfx('splash'); G.persist(); gateG.visible = false; G.later(1.2, () => { if (R === P) showGate(); }); }
      if (P.best > 60 && P.s > P.best && !P.beat) { P.beat = 1; say('NEW BEST!'); G.sfx('win'); flag.visible = false; burst(P.x, 6, P.best + 4, ['#ffc21f', '#e8313a', '#2f6bff'], 26, 14); }
      while (nextS < P.s + 260) spawn(); if (P.v < 4 && P.y < .1) { P.v = 0; finish(); }
      
    }
    G.engineSet(clamp(P.v / 80, 0, 1), holding ? 1 : 0);
    // Truck
    P.spin += P.spinV * dt; if (P.spinV > 0 && P.spin >= Math.PI * 2) { P.spin = 0; P.spinV = 0; } if (P.y <= .01 && st === 'fly' && P.vy <= 0) { P.spin = 0; P.spinV = 0; }
    const slope = st === 'ready' ? 0 : st === 'roll' ? Math.atan2(rampY(P.s + 1) - rampY(P.s - 1), 2) : clamp(P.vy * .018, -.35, .45); T.position.set(P.x, P.y + .05, -P.s + (st === 'ready' ? 4 : 0)); body.rotation.set(slope - P.spin, -(P.lean || 0) * .8, -(P.lean || 0)); body.position.y = P.spin ? .6 : 0; model.wheels?.forEach(w => w.rotation.x += P.v * dt * 1.6);
    const burning = st === 'fly' && holding && P.fuel > 0; flame.visible = burning || P.rush > 0; flame.scale.set(1, 1, .7 + Math.random() * .6); flameM.color.set(P.rush > 0 ? '#7ff5e0' : '#ffa62a'); halo.visible = P.zevo > 0 && (P.zevo > 1.2 || clock * 8 % 2 < 1) || P.rush > 0; if (P.rush > 0) halo.material.color.setHSL(clock * 1.2 % 1, .9, .6); else halo.material.color.set('#5b8cff'); rainM.emissive.setHSL(clock * .4 % 1, .9, .35);
    const fl = st === 'fly', at = P.s + (P.y / SLAM) * P.v, ok = fl && P.y > 1.6 && !P.dive && objs.some(o => inSlam(o, at)); blob.visible = fl; blob.position.set(P.x, .06, -P.s); blob.scale.setScalar(clamp(1.1 - P.y * .03, .5, 1));
    // The ring shows exactly where Down will land. Green means it will hit something.
    ring.visible = fl && P.y > 1.2; ring.position.set(P.x, .1, -at); ring.scale.setScalar(ok ? 1.25 + Math.sin(clock * 14) * .1 : 1.1); ring.material.color.set(ok ? '#1fd98a' : '#ffffff'); ring.material.opacity = ok ? 1 : .8; drop.visible = ring.visible; drop.position.set(P.x, P.y / 2, -(P.s + at) / 2); drop.scale.set(1, 1, Math.hypot(P.y, at - P.s)); drop.rotation.x = -Math.atan2(P.y, at - P.s); drop.material.color.copy(ring.material.color); wave.t -= dt; wave.visible = wave.t > 0; wave.scale.setScalar(1 + (.45 - wave.t) * 9); wave.material.opacity = clamp(wave.t * 2.2, 0, 1);
    dn.classList.toggle('now', ok); knob.style.left = 50 + P.tx / 6.6 * 36 + '%';
    // The first few times, everything slows down so he can see when to press Down.
    if (fl && !(D.slams > 2)) { if (ok && (M.teach = (M.teach ?? 6) - raw) > 0) { slow = .03; $('#clhint').textContent = 'Green ring! Press Down now!'; } else if (P.s > 45) $('#clhint').textContent = holding ? 'Let go to come down' : 'Hold Up to fly. Press Down to slam!'; } else if (fl && P.s > 30) $('#clhint').textContent = '';
    go.style.setProperty('--f', clamp(P.fuel / fuelMax(), 0, 1));
    // Things
    let nb = 0, ng = 0; for (const o of objs) { if (o.s < P.s - 14 || o.dead) { o.dead = true; free(o); continue; }
      if (o.k === 'tower') for (let i = 0; i < o.n && nb < 200; i++) { put(blocks, nb, o.x, .55 + i * 1.12, -o.s, 1.15, 1, 1.15); blocks.setColorAt(nb++, Co.set(o.cs[i])); } else if (o.k === 'gold') { if (ng < NG) put(gold, ng++, o.x, o.y + Math.sin(clock * 3 + o.ph) * .12, -o.s, 1, 1, 1, 0, clock * 2.4 + o.s * .1); }
      else if (o.k === 'tv') { if (o.fly) { o.fly += dt; o.g.position.y += 13 * dt; o.g.position.z -= P.v * 1.1 * dt; o.g.position.x += (o.x < 0 ? -9 : 9) * dt; o.g.rotation.z += 5 * dt; if (o.fly > 1.8) o.dead = true; } else o.g.position.y = o.y + (o.y > 4.5 || o.y === 2.6 ? Math.sin(clock * 2 + o.ph) * .25 : 0); }
      else if (o.k === 'bug') { o.g.position.set(o.x + Math.sin(clock * 1.7 + o.ph) * .7, o.y + Math.sin(clock * 3 + o.ph) * .4, -o.s); const f = Math.sin(clock * 38 + o.ph) * .7; o.g.wl.rotation.y = f; o.g.wr.rotation.y = -f; } }
    objs = objs.filter(o => !o.dead);
    for (const b of bits) { b.t -= dt; b.vy -= 30 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.s += b.vs * dt; b.r += b.w * dt; if (b.y < .2 && Math.abs(b.x) < LW + 1 && b.vy < 0) { b.y = .2; b.vy *= -.45; b.vs *= .7; } if (nb < NB && b.t > 0) { put(blocks, nb, b.x, b.y, -b.s, b.z * Math.min(1, b.t * 3), undefined, undefined, b.r, b.r * .7, 0); blocks.setColorAt(nb++, Co.set(b.c)); } } bits = bits.filter(b => b.t > 0);
    blocks.count = nb; blocks.instanceMatrix.needsUpdate = blocks.instanceColor.needsUpdate = true; gold.count = ng; gold.instanceMatrix.needsUpdate = true;
    // Road and sky follow him
    const c0 = Math.max(0, Math.floor((P.s - 30) / CH)); for (let i = 0; i < NC; i++) { put(road, i, 0, 0, -(c0 + i + .5) * CH, 1); put(edge, i, 0, 0, -(c0 + i + .5) * CH, 1); } road.instanceMatrix.needsUpdate = edge.instanceMatrix.needsUpdate = true;
    const wrap = (n, i, gap) => { const L = n * gap, k = Math.floor((P.s + 40 - i * gap) / L) + 1; return i * gap + k * L - 60; }; for (let i = 0; i < 20; i++) { const s = wrap(20, i, 17), h = hash2(i, 5), sd = i % 2 ? 1 : -1; put(isle, i, sd * (24 + h * 34), -5 + hash2(i, 9) * 16 + Math.sin(clock * .6 + i) * .6, -s, .6 + h * .7, undefined, undefined, 0, h * 6); } for (let i = 0; i < 26; i++) { const s = wrap(26, i, 13), h = hash2(i, 3); put(cloud, i, (h - .5) * 130, -16 - hash2(i, 4) * 12, -s, 2 + h * 2); } isle.instanceMatrix.needsUpdate = cloud.instanceMatrix.needsUpdate = true;
    const fastK = clamp((P.v - 34) / 40, 0, 1); lines.material.opacity = calm ? 0 : fastK * .5; for (let i = 0; i < NL; i++) { const l = LN[i]; if (l.s < P.s - 12) { const a = Math.random() * 6.28; l.x = P.x + Math.cos(a) * (6 + Math.random() * 9); l.y = P.y + 2 + Math.sin(a) * (4 + Math.random() * 8); l.s = P.s + 30 + Math.random() * 90; } put(lines, i, l.x, l.y, -l.s, 1, 1, .4 + fastK); } lines.instanceMatrix.needsUpdate = true;
    const zi = P.gate % LZONES.length, Z = LZONES[zi]; if (zone < 0) { zone = zi; skyU.top.value.set(Z.top); skyU.hor.value.set(Z.hor); roadM.color.set(Z.road); edgeM.color.set(Z.edge); isleM.color.set(Z.isle); } else if (zone !== zi) { zone = zi; G.later(1.9, () => { if (R === P && st === 'fly') say(Z.n, '#fff'); }); } const zk = 1 - Math.exp(-2.5 * dt); skyU.top.value.lerp(Co.set(Z.top), zk); skyU.hor.value.lerp(Co.set(Z.hor), zk); roadM.color.lerp(Co.set(Z.road), zk); edgeM.color.lerp(Co.set(Z.edge), zk); isleM.color.lerp(Co.set(Z.isle), zk); skyU.night.value = damp(skyU.night.value, Z.night || 0, 2.5, dt); hemi.intensity = damp(hemi.intensity, Z.night ? 1.7 : 2, 2, dt); S.fog.color.copy(skyU.hor.value);
    // Camera
    const wide = innerWidth > innerHeight, tz = -P.s; let cx, cy, cz, lx, ly, lz; if (st === 'ready') { cx = 6.5; cy = P.y + 5.5; cz = tz + 16.5; lx = .6; ly = P.y - (wide ? .5 : 2.2); lz = tz + 2; } else if (st === 'over') { const a = clock * .35 + .6; cx = P.x + Math.sin(a) * 9; cz = tz + Math.cos(a) * 9; cy = P.y + 4.2; lx = P.x; ly = P.y + (wide ? .8 : -2.4); lz = tz; } else { cx = P.x * .92; cy = P.y * .8 + 6.4; cz = tz + (wide ? 10 : 12.5) - fastK * 1.5; lx = P.x * .92; ly = P.y * .55 - (wide ? 1 : 4.6); lz = tz - 14; }
    const L = cam.userData.l || (cam.userData.l = new THREE.Vector3()), kc = cam.userData.set ? 1 - Math.exp(-8 * raw) : 1; cam.position.x += (cx - cam.position.x) * kc; cam.position.y += (cy - cam.position.y) * kc; cam.position.z = st === 'fly' || st === 'roll' ? cz + (cam.position.z - (M.lz ?? cz)) * (1 - kc) : cam.position.z + (cz - cam.position.z) * kc; M.lz = cz; if (st === 'fly' || st === 'roll') { L.x += (lx - L.x) * kc; L.y += (ly - L.y) * kc; L.z = lz; } else L.lerp(V.set(lx, ly, lz), kc); cam.userData.set = true;
    shake = Math.max(0, shake - raw * 1.6); const sh = calm ? 0 : shake * shake * .8; cam.lookAt(L); cam.position.x += (Math.random() - .5) * sh; cam.position.y += (Math.random() - .5) * sh; cam.aspect = innerWidth / innerHeight; cam.fov = damp(cam.fov, (wide ? 50 : 64) + fastK * 16, 5, raw); cam.updateProjectionMatrix(); sky.position.copy(cam.position);
    hudT -= raw; if (hudT < 0) hud();
    // A beat that speeds up when he does
    bt -= raw; if (bt <= 0 && (st === 'roll' || st === 'fly') && G.save.set.music && ac?.state === 'running') { bt = P.rush > 0 ? .115 : .15; const n = beat++, root = [0, 0, 3, 4][(n >> 4) % 4]; if (n % 4 === 0) tone(120, .14, 'sine', 0, .3, 45, musicG); if (n % 2 === 0) tone(N[root] / 2, .14, 'triangle', 0, .16, 0, musicG); if (n % 8 === 4) hiss(.08, .05, 1900); if (P.combo > 3 || P.rush > 0) tone(N[(root + [0, 2, 4, 7][n % 4]) % 11] * 2, .1, 'square', 0, .025, 0, musicG); }
  };

  // ---------- Fingers and keys ----------
  M.keys = {}; const F = new Map(), onPad = e => { const b = pad.getBoundingClientRect(); return e.clientX < b.right + 8 && e.clientY > b.top - 24; }, steerTo = e => { const b = pad.getBoundingClientRect(); R.tx = clamp(((e.clientX - b.left) / b.width - .5) / .36, -1, 1) * 6.6; }; ui.onpointerdown = e => { if (e.target.closest('button,#clend')) return; if (st === 'ready') { press(); return; } if (onPad(e)) { F.set(e.pointerId, 'pad'); steerTo(e); ui.setPointerCapture?.(e.pointerId); return; } F.set(e.pointerId, e.clientX); ui.setPointerCapture?.(e.pointerId); }; ui.onpointermove = e => { if (!F.has(e.pointerId)) return; if (F.get(e.pointerId) === 'pad') { steerTo(e); return; } const dx = e.clientX - F.get(e.pointerId); F.set(e.pointerId, e.clientX); if (st === 'fly') R.tx = clamp(R.tx + dx * 17 / Math.min(innerWidth, 520), -6.6, 6.6); }; ui.onpointerup = ui.onpointercancel = e => F.delete(e.pointerId);
  go.onpointerdown = e => { e.stopPropagation(); G.audioOn(); go.setPointerCapture?.(e.pointerId); press(); }; go.onpointerup = go.onpointercancel = () => { holding = false; }; dn.onpointerdown = e => { e.stopPropagation(); G.audioOn(); dive(); };
  const kd = e => { if (G.mini !== M) return; e.stopPropagation(); if (e.repeat) return; M.keys[e.code] = 1; if (e.code === 'ArrowDown') dive(); if ((e.code === 'Space' || e.code === 'ArrowUp') && st !== 'over') { e.preventDefault(); press(); } }, ku = e => { M.keys[e.code] = 0; if (e.code === 'Space' || e.code === 'ArrowUp') holding = false; }; addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  tapOn($('#clx'), () => G.closeLaunch()); M.close = () => { removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); clearTimeout(popT); G.engine(null); st = 'gone'; ui.innerHTML = ''; ui.className = ''; const keep = new Set([...Object.values(G.mats), ...Object.values(rboxCache)]); S.traverse(o => { if (!o.isMesh) return; if (!keep.has(o.geometry)) o.geometry.dispose(); if (!keep.has(o.material)) o.material.dispose(); o.dispose?.(); }); noSig.dispose(); yesSig.dispose(); };
  M.test = { get st() { return st; }, get R() { return R; }, get objs() { return objs; }, press, release: () => { holding = false; }, reset, D, finish, dive, get ok() { return dn.classList.contains('now'); } };
  reset(); return M;
};

// Open it from the launch pad in the world, or straight from the title.
G.openLaunch = async () => { if (G.mini || G._lo) return; G._lo = 1; G.audioOn(); G.lock = true; G.hush(); G.ui.refresh(); await G.ui.fade(true); document.body.classList.add('launching'); G.mini = G.launchGame(); G._lo = 0; await G.ui.fade(false); };
G.closeLaunch = async () => { if (G._lo) return; G._lo = 1; await G.ui.fade(true); G.mini.close(); G.mini = null; document.body.classList.remove('launching'); G.lock = false; G._lo = 0; G.persist(); G.ui.refresh(); await G.ui.fade(false); };

// ---------- The launch pad on the island ----------
const LPAD = { x: 14.5, z: 46.5, a: Math.PI / 2 };
G.initLaunch = () => {
  const { x, z, a } = LPAD, y = heightAt(x, z), g = new THREE.Group(), b = new Build(), cs = ['#e8313a', '#ffc21f', '#2f6bff', '#1fb873']; b.rbox(5.4, .5, 8.6, .12, '#e6ecfb', 0, .05, 0); for (let i = 0; i < 7; i++) b.box(3.6, .25 + i * .34, .95, cs[i % 4], 0, .3 + (.25 + i * .34) / 2, .4 + i * .55); for (const s of [-2.4, 2.4]) b.rbox(.4, 5.2, .4, .1, '#ffffff', s, 2.6, -3.9); g.add(b.mesh(G.mats.own));
  const t = G.makeTruck(); t.scale.setScalar(.62); t.position.set(0, .35, -1.6); g.add(t); const c = document.createElement('canvas'); c.width = 512; c.height = 220; const q = c.getContext('2d'); q.fillStyle = '#1730a8'; q.fillRect(0, 0, 512, 220); q.textAlign = 'center'; q.fillStyle = '#ffd23f'; q.font = '800 92px Lexend, Arial'; q.fillText('CYBER', 256, 100); q.fillStyle = '#fff'; q.fillText('LAUNCH', 256, 188); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.MeshBasicMaterial({ map: tx }); for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.32), sm); m.position.set(0, 5.1, -3.9 + (s ? -.06 : .06)); m.rotation.y = s; g.add(m); }
  g.position.set(x, y, z); g.rotation.y = a; G.island.add(g); G.addCol({ x, z, hx: 2.6, hz: 4.3, a, y0: y - 2, y1: y + 2.4, nostand: true }); G.things.push({ x, z, r: 7.4, label: 'Play', icon: 'play', act: G.openLaunch });
  const tb = document.createElement('button'); tb.id = 'playcl'; tb.textContent = 'Cyber Launch'; el('title').append(tb); tapOn(tb, G.openLaunch);
};
