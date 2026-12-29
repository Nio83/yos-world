// The Tesla Model 3 (white) and Model Y (blue): one smooth body shape, two sets of numbers, and a light show.
'use strict';
// Sizes are the real cars' sizes in meters. Front is +z.
const TESLAS = {
  model3: { name: 'Tesla Model 3', paint: '#eceff3', W: .925, L: 2.36, y0: .19, nose: .6, cowl: [.98, .93], roof: [-.12, 1.44], back: [-1.72, 1.06], tail: [-2.3, 1.05], belt: .93, wheel: .345, fit: .78, speed: 27 },
  modely: { name: 'Tesla Model Y', paint: '#1f55c9', W: .96, L: 2.38, y0: .24, nose: .7, cowl: [1.02, 1.05], roof: [-.2, 1.62], back: [-2.02, 1.24], tail: [-2.32, 1.18], belt: 1.05, wheel: .37, fit: .84, speed: 25, clad: true },
};
const teslaGeo = {};
function teslaBody(T) {
  const AX = 1.44, NS = 9, NT = 7, out = { paint: [], dark: [], glass: [], roof: [], lamp: [], tail: [] }, sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  // How wide the car is at z, seen from above, with round corners at both ends.
  const wide = z => { const e = clamp((Math.abs(z) - (z > 0 ? 1.62 : 1.78)) / (T.L - (z > 0 ? 1.62 : 1.78)), 0, 1); return T.W * ((z > 0 ? .74 : .82) + (z > 0 ? .26 : .18) * Math.sqrt(Math.max(0, 1 - e * e))); };
  const under = z => { let y = T.y0 + .1 * sm((Math.abs(z) - 2) / .36); for (const a of [AX, -AX]) { const d = Math.abs(z - a), r = T.wheel + .065; if (d < r) y = Math.max(y, T.wheel + Math.sqrt(r * r - d * d)); } return y; };
  const deck = z => z > T.cowl[0] ? lerp(T.cowl[1], T.nose, ((z - T.cowl[0]) / (T.L - T.cowl[0])) ** 1.9) : z > T.back[0] ? lerp(T.back[1], T.cowl[1], sm((z - T.back[0]) / (T.cowl[0] - T.back[0]))) : lerp(T.tail[1], T.back[1], clamp((z - T.tail[0]) / (T.back[0] - T.tail[0]), 0, 1));
  const belt = z => deck(z) - .035 - .05 * sm((z - 1) / 1.2);
  // The glass house: windshield, roof and back window in one curve.
  const top = z => { const [zc, yc] = T.cowl, [zr, yr] = T.roof, [zb, yb] = T.back; if (z >= zr) { const k = (z - zr) / (zc - zr); return lerp(yr, yc, k ** 1.75); } const k = (zr - z) / (zr - zb); return lerp(yr, yb, k ** 2.1); };
  const side = (z, y) => { const a = T.y0, k = clamp((y - a) / (belt(z) - a), 0, 1); return wide(z) * (1 - .05 * (1 - Math.min(1, k * 3)) - .045 * sm((k - .62) / .38)); };
  const grid = (rows, pick) => { // rows of points for one half (x > 0), mirrored to the other half; pick says what each patch is made of
    const n = rows[0].length, P = rows.flat(2), I = [], K = []; for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; I.push(a, c, b, b, c, d); K.push(pick(i, j)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal.array;
    for (let v = 0; v < P.length; v += 3) if (P[v] < 1e-4) { const l = Math.hypot(N[v + 1], N[v + 2]) || 1; N[v] = 0; N[v + 1] /= l; N[v + 2] /= l; }
    K.forEach((k, q) => { if (!k) return; for (const m of [1, -1]) for (let t = 0; t < 6; t++) { const s = m > 0 ? t : [0, 2, 1, 3, 5, 4][t], v = I[q * 6 + s] * 3; out[k].push([P[v] * m, P[v + 1], P[v + 2], N[v] * m, N[v + 1], N[v + 2]]); } });
  };
  // Lower body. Stations along the car, closer together at the ends, and a thin gap at each door line.
  const seams = [.78, -.2, -1.12], Z = []; for (let i = 0; i <= 96; i++) Z.push(T.L * Math.cos(Math.PI * i / 96) * .55 + T.L * (1 - 2 * i / 96) * .45); for (const s of seams) Z.push(s + .007, s - .007); Z.sort((a, b) => b - a);
  const half = z => { const y0 = under(z), yb = Math.max(belt(z), y0 + .02), yd = Math.max(deck(z), yb + .01), w = side(z, yb), r = []; for (let j = 0; j <= 11; j++) { const y = lerp(y0, yb, j / 11); r.push([side(z, y), y, z]); } for (let j = 1; j <= NT; j++) { const x = w * (1 - j / NT); r.push([x, yb + (yd - yb) * (1 - (x / w) ** 3), z]); } return r; };
  const rows = Z.map(half), seal = (row, s) => [[.93, .035], [.78, .06], [.5, .085], [.22, .098], [0, .1]].map(([k, o]) => row.map(p => [p[0] * k, p[1], p[2] + s * o])); // rounds off the nose and the tail
  const front = seal(rows[0], 1).reverse(), back = seal(rows[rows.length - 1], -1), all = [...front, ...rows, ...back];
  grid(all, (i, j) => {
    const z = (all[i][j][2] + all[i + 1][j][2]) / 2, end = Math.min(i, all.length - 2 - i), nose = z > 0; // end: 0 to 4 on the nose and tail
    if (j > 1 && j < 11 && z < .8 && z > -1.13 && seams.some(s => Math.abs(z - s) < .006)) return 'dark';
    if (nose ? z > 2 && j === 9 && end > 1 : z < -2.06 && (j === 8 && end > 2 || j === 9)) return nose ? 'lamp' : 'tail';
    if (nose && z > 2 && j === 8 && end > 2) return 'dark';
    if (j < (end < 5 ? nose ? 3 : 4 : Math.abs(z) > 2.05 ? 2 : T.clad ? 2 : 1)) return 'dark'; if (j > 11 && z < T.cowl[0] - .04 && z > T.back[0] + .04) return null; return 'paint';
  });
  // Glass house.
  const G2 = [], z0 = T.cowl[0], z1 = T.back[0]; for (let i = 0; i <= 60; i++) G2.push(lerp(z0, z1, i / 60)); for (const s of [-.19]) G2.push(s + .035, s - .035); G2.sort((a, b) => b - a);
  const house = G2.map(z => { const yb = belt(z) - .01, yt = Math.max(top(z), yb + .02), H = yt - yb, w0 = side(z, belt(z)) - .015, lean = clamp(H / (T.roof[1] - T.belt), 0, 1), ye = yb + H * .9, we = w0 - .27 * lean, r = []; for (let j = 0; j <= NS; j++) { const k = j / NS; r.push([w0 + (we - w0) * k ** 1.15, lerp(yb, ye, k), z]); } for (let j = 1; j <= 8; j++) { const x = we * (1 - j / 8); r.push([x, ye + (yt - ye) * (1 - (x / we) ** 2.6), z]); } return r; });
  grid(house, (i, j) => { const z = (G2[i] + G2[i + 1]) / 2; if (j >= NS) return j === NS && z < .5 && z > -1.45 ? 'paint' : z > .18 ? 'glass' : 'roof'; if (j === NS - 1) return 'paint'; if (Math.abs(z + .19) < .034) return 'dark'; if (z > z0 - .16) return 'paint'; if (z < T.back[0] + (T.clad ? .5 : .62)) return 'paint'; return j === 0 ? 'dark' : 'glass'; });
  const geo = {}; for (const k in out) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out[k].flatMap(v => v.slice(0, 3)), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out[k].flatMap(v => v.slice(3)), 3)); geo[k] = g; }
  return { geo, side, belt, deck, AX };
}
let teslaMat;
G.makeTesla = kind => {
  const T = TESLAS[kind], B = teslaGeo[kind] || (teslaGeo[kind] = teslaBody(T)), g = new THREE.Group(), P = (color, shininess, specular, o = {}) => patchMat(new THREE.MeshPhongMaterial({ color, shininess, specular, side: THREE.DoubleSide, ...o }), {});
  if (!teslaMat) teslaMat = { dark: P(0x15181e, 40, 0x445566), glass: P(0x0f1620, 140, 0xc8dcff, { transparent: true, opacity: .5, depthWrite: false, side: THREE.FrontSide }), roof: P(0x0b0f16, 140, 0xc8dcff), tire: P(0x17181c, 8, 0x111111) }; const M = teslaMat;
  const paint = T.mat || (T.mat = P(T.paint, 120, kind === 'modely' ? 0x7fa8f0 : 0x777d88)), lamp = new THREE.MeshBasicMaterial({ color: 0xf4faff }), tail = new THREE.MeshBasicMaterial({ color: 0xe0202c }); g.lamps = { lamp, tail };
  for (const [k, m] of Object.entries({ paint, dark: M.dark, roof: M.roof, lamp, tail, glass: M.glass })) { const q = new THREE.Mesh(B.geo[k], m); q.castShadow = k === 'paint' || k === 'roof'; q.receiveShadow = k === 'paint'; if (k === 'glass') q.renderOrder = 2; g.add(q); }
  // Floor, wheel wells, seats, dash and the big screen in the middle. White seats, like the real ones can have.
  const b = new Build(), W = T.W, by = T.belt, seat = by - .42; b.box(W * 2 - .5, .3, 4.2, '#101318', 0, T.y0 + .2, 0).box(W * 2 - .16, .1, 1.75, '#1a1d24', 0, T.y0 + .1, 0);
  for (const x of [-.4, .4]) b.rbox(.52, .14, .52, .05, '#f1f3f6', x, seat, -.12).rbox(.52, .62, .14, .05, '#f1f3f6', x, seat + .33, -.42, { rx: -.16 }).rbox(.28, .16, .1, .04, '#f1f3f6', x, seat + .7, -.5);
  b.rbox(1.3, .14, .5, .05, '#f1f3f6', 0, seat, -1.02).rbox(1.3, .56, .14, .05, '#f1f3f6', 0, seat + .3, -1.32, { rx: -.2 }).rbox(W * 2 - .3, .1, .4, .04, '#20242d', 0, by - .1, .62).rbox(W * 2 - .34, .03, .06, .01, '#c9a27a', 0, by - .07, .41);
  b.cyl(.17, .17, .03, 18, '#20242d', .4, by - .08, .32, { rx: 1.15 });
  // Mirrors, door handles, and a black edge around the wheels of the Model Y.
  for (const s of [-1, 1]) { b.rbox(.2, .13, .11, .045, T.paint, s * (W + .1), by + .09, .66).box(.12, .03, .05, '#15181e', s * (W - .01), by + .03, .66); for (const z of [-.02, -.96]) b.box(.012, .022, .2, kind === 'modely' ? '#173f97' : '#c3c9d2', s * (B.side(z, by - .16) + .004), by - .16, z); if (T.clad) for (const z of [B.AX, -B.AX]) for (let i = 0; i < 11; i++) { const a = -.12 + i * (Math.PI + .24) / 10, y = T.wheel + Math.sin(a) * (T.wheel + .085), zz = z + Math.cos(a) * (T.wheel + .085); b.box(.05, .15, .055, '#1b1e25', s * (B.side(zz, y) - .012), y, zz, { rx: -a }); } }
  g.add(b.mesh(G.mats.metal)); const sc = new Build(); sc.rbox(.36, .23, .02, .008, '#7fc4ff', 0, by + .06, .44, { rx: -.15 }); g.add(sc.mesh(G.mats.glow, false));
  const wb = new Build(), r = T.wheel, rim = kind === 'modely' ? '#5a616e' : '#aab1bd'; wb.cyl(r * .74, r * .74, .235, 28, rim, 0, 0, 0, { rz: HP }).cyl(r * .17, r * .17, .25, 14, '#e6e9ee', 0, 0, 0, { rz: HP }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; for (const o of [-.2, .2]) wb.box(.245, r * .36, r * .1, '#1b1e25', 0, Math.cos(a + o) * r * .46, Math.sin(a + o) * r * .46, { rx: a + o }); } const wg = wb.geo(), tg = new THREE.CylinderGeometry(r, r, .225, 32); tg.rotateZ(HP);
  g.wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => { const w = new THREE.Group(), t = new THREE.Mesh(tg, M.tire); t.castShadow = true; w.add(t, new THREE.Mesh(wg, G.mats.metal)); w.position.set(x * (W - .125), r, z * B.AX); g.add(w); return w; });
  g.userData.car = { speed: T.speed, seat: [.4, seat - .5, -.1], len: T.L + .05, wid: W + .1, sound: 'ev', name: T.name, fit: T.fit }; g.userData.tick = dt => showTick(g, dt); return g;
};

// ---------- The light show: the car flashes its lights and hops to a little song ----------
const SHOWTUNE = [0, 4, 7, 12, 11, 7, 4, 7, 5, 9, 12, 17, 16, 12, 9, 12, 7, 11, 14, 19, 17, 14, 11, 14, 12, 16, 19, 24, 24, null, 24, null];
G.lightShow = o => { const g = o.g; if (g.show != null) { g.show = null; showEnd(g); return; } g.show = 0; g.beat = -1; G.sfx('spark'); };
const showEnd = g => { g.lamps.lamp.color.set(0xf4faff); g.lamps.tail.color.set(0xe0202c); g.children.forEach(m => { if (m.y0 != null) { m.position.y = m.y0; } }); };
function showTick(g, dt) {
  if (g.show == null) return; g.show += dt; const S = .2, n = Math.floor(g.show / S), k = 1 - (g.show / S) % 1; if (n >= SHOWTUNE.length) { g.show = null; showEnd(g); return; }
  if (n !== g.beat) { g.beat = n; const t = SHOWTUNE[n]; if (t != null) { tone(523 * 2 ** (t / 12), .22, 'triangle', 0, .13); if (n % 4 === 0) tone(1046 * 2 ** (t / 12), .1, 'sine', 0, .05); } if (n % 2 === 0) hiss(.05, .06, 3200); if (n % 8 === 4) G.puff(g.position.x, g.position.y + 2, g.position.z, [0xffffff, 0x7fc4ff, 0xff5a6a, 0xffd23f], 10, { s: 3, up: 3 }); }
  const on = SHOWTUNE[n] != null, L = on && n % 2 === 0, R = on && n % 2 === 1; g.lamps.lamp.color.setHSL(.55 + (n % 8) * .11, L ? .25 : 0, L ? .5 + k * .5 : .22); g.lamps.tail.color.setRGB(R ? 1 : .22, R ? .12 * k : .01, .03);
  const hop = on ? Math.sin(Math.min(1, k) * Math.PI) * (n % 4 === 0 ? .09 : .035) : 0; g.children.forEach(m => { if (g.wheels.includes(m)) return; if (m.y0 == null) m.y0 = m.position.y; m.position.y = m.y0 + hop; });
}

Object.assign(GIFTS, {
  model3: { name: 'Tesla Model 3', pic: '🚗', r: 2.6, tier: 0, shop: 300, say: 'Bright white, and it makes almost no noise. Get in and drive!', make: () => G.makeTesla('model3'), car: true, show: true },
  modely: { name: 'Tesla Model Y', pic: '🚙', r: 2.7, tier: 0, shop: 350, say: 'Deep blue, with a glass roof. Get in and drive!', make: () => G.makeTesla('modely'), car: true, show: true },
});
