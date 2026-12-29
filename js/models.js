// Everything you can see that isn't land: people, Blip, TVs, cars, the house, and the gifts.
'use strict';

// ---------- TV pictures ----------
// Each channel is one small moving picture shared by every TV showing it.
const TVW = 320, TVH = 180;
const FONT = (s, w = 700) => `${w} ${s}px Lexend, "Helvetica Neue", Arial, sans-serif`;
function pill(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
const CHANNELS = [
  { name: 'No Signal', draw(c, t) {
    const g = c.createLinearGradient(0, 0, 0, TVH); g.addColorStop(0, '#0b1230'); g.addColorStop(1, '#1b2c78'); c.fillStyle = g; c.fillRect(0, 0, TVW, TVH);
    const w = 150, h = 50, tri = (v, m) => { v %= m * 2; return v < m ? v : m * 2 - v; }, x = tri(t * 34, TVW - w), y = tri(t * 23, TVH - h);
    c.fillStyle = '#3f6bff'; pill(c, x, y, w, h, 9); c.fill(); c.fillStyle = '#fff'; c.font = FONT(24); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('No Signal', x + w / 2, y + h / 2 + 1);
  } },
  { name: 'Snow', draw(c, t) { const im = c._im || (c._im = c.createImageData(TVW, TVH)), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 230; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } c.putImageData(im, 0, 0); c.fillStyle = 'rgba(20,30,70,.75)'; c.fillRect(0, TVH - 34, TVW, 34); c.fillStyle = '#fff'; c.font = FONT(18); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('HDMI 2   No Signal', 12, TVH - 16); } },
  { name: 'Color bars', draw(c, t) { ['#fff', '#ffe23d', '#35d6e6', '#3ecf5a', '#e255d8', '#ee4433', '#2b50e0'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * TVW / 7, 0, TVW / 7 + 1, TVH * .72); }); c.fillStyle = '#10142c'; c.fillRect(0, TVH * .72, TVW, TVH * .28); c.fillStyle = '#fff'; c.font = FONT(26); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NO SIGNAL', TVW / 2, TVH * .865); } },
  { name: 'Bug channel', draw(c, t) { c.fillStyle = '#132054'; c.fillRect(0, 0, TVW, TVH); const g = c.createRadialGradient(TVW / 2, TVH / 2, 5, TVW / 2, TVH / 2, 110); g.addColorStop(0, '#8ab4ff'); g.addColorStop(1, 'rgba(60,90,255,0)'); c.fillStyle = g; c.fillRect(0, 0, TVW, TVH); c.fillStyle = '#fff'; pill(c, TVW / 2 - 24, TVH / 2 - 40, 48, 80, 14); c.fill(); c.fillStyle = '#4f7bff'; pill(c, TVW / 2 - 14, TVH / 2 - 28, 28, 40, 9); c.fill(); for (let i = 0; i < 9; i++) { const a = t * (1 + i * .13) + i * 2, x = TVW / 2 + Math.cos(a) * (50 + i * 9), y = TVH / 2 + Math.sin(a * 1.3) * (30 + i * 5); c.fillStyle = '#0b0f26'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(x - 4, y - 5, 5, 3, Math.sin(t * 40 + i), 0, 7); c.ellipse(x + 4, y - 5, 5, 3, -Math.sin(t * 40 + i), 0, 7); c.fill(); } } },
  { name: 'Race', draw(c, t) { c.fillStyle = '#79c9ff'; c.fillRect(0, 0, TVW, TVH); c.fillStyle = '#6fc24a'; c.fillRect(0, 80, TVW, 100); c.fillStyle = '#3a3f52'; c.beginPath(); c.moveTo(130, 80); c.lineTo(190, 80); c.lineTo(330, TVH); c.lineTo(-10, TVH); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const k = ((i / 6 + t * .6) % 1) ** 2; c.fillRect(160 - 5 * k - 1, 80 + 100 * k, 2 + 10 * k, 3 + 22 * k); } const x = 160 + Math.sin(t) * 40; c.fillStyle = '#e01f26'; pill(c, x - 38, 128, 76, 26, 9); c.fill(); c.fillStyle = '#17203f'; pill(c, x - 24, 114, 48, 20, 8); c.fill(); c.fillStyle = '#ffdf5a'; c.fillRect(x - 32, 138, 12, 6); c.fillRect(x + 20, 138, 12, 6); } },
  { name: 'Fireworks', draw(c, t) { c.fillStyle = '#0a0f33'; c.fillRect(0, 0, TVW, TVH); for (let i = 0; i < 4; i++) { const k = (t * .45 + i * .27) % 1, n = Math.floor(t * .45 + i * .27), x = 40 + hash2(n, i) * (TVW - 80), y = 30 + hash2(i, n) * 70; c.fillStyle = `hsla(${hash2(n + 9, i) * 360},95%,65%,${1 - k})`; for (let a = 0; a < 16; a++) c.fillRect(x + Math.cos(a * .393) * k * 62, y + Math.sin(a * .393) * k * 62 + k * k * 22, 5, 5); } } },
  { name: 'Fish cam', draw(c, t) { const g = c.createLinearGradient(0, 0, 0, TVH); g.addColorStop(0, '#2aa7e8'); g.addColorStop(1, '#0c4a9a'); c.fillStyle = g; c.fillRect(0, 0, TVW, TVH); for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, x = d > 0 ? (t * (18 + i * 6) + i * 70) % (TVW + 60) - 30 : TVW + 30 - (t * (18 + i * 6) + i * 70) % (TVW + 60), y = 24 + i * 23 + Math.sin(t * 2 + i) * 5; c.fillStyle = ['#ffc21f', '#ff5a6a', '#fff', '#8b4dff', '#1fb873', '#ff8a2a'][i]; c.beginPath(); c.ellipse(x, y, 15, 9, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 12 * d, y); c.lineTo(x - 25 * d, y - 9); c.lineTo(x - 25 * d, y + 9); c.fill(); c.fillStyle = '#10142c'; c.fillRect(x + 7 * d - 1, y - 3, 3, 3); } } },
  { name: 'Weather', draw(c, t) { const r = G.wx?.on; c.fillStyle = r ? '#6f86a3' : '#6cc6ff'; c.fillRect(0, 0, TVW, TVH); if (!r) { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(TVW / 2, 72, 30 + Math.sin(t * 2) * 2, 0, 7); c.fill(); } else { c.fillStyle = '#fff'; for (const [x, y, q] of [[-26, 72, 20], [0, 60, 27], [28, 74, 19]]) { c.beginPath(); c.arc(TVW / 2 + x, y, q, 0, 7); c.fill(); } c.fillStyle = '#d9efff'; for (let i = 0; i < 7; i++) c.fillRect(TVW / 2 - 42 + i * 14, 96 + (t * 60 + i * 17) % 34, 3, 9); } c.fillStyle = '#13204a'; c.fillRect(0, TVH - 36, TVW, 36); c.fillStyle = '#fff'; c.font = FONT(20); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(r ? 'Rain today' : 'Sunny today', TVW / 2, TVH - 17); } },
];
G.big = { word: 'NO SIGNAL', win: 0 };
const BIGCH = { draw(c, t) {
  if (G.big.win) { const h = (t * 40) % 360; c.fillStyle = `hsl(${h},75%,42%)`; c.fillRect(0, 0, TVW, TVH); for (let i = 0; i < 30; i++) { c.fillStyle = `hsl(${i * 47},95%,66%)`; c.fillRect((i * 71 + Math.sin(t + i) * 20) % TVW, (i * 37 + t * 60) % TVH, 9, 9); } }
  else { const g = c.createLinearGradient(0, 0, 0, TVH); g.addColorStop(0, '#0d1a5c'); g.addColorStop(1, '#2747d8'); c.fillStyle = g; c.fillRect(0, 0, TVW, TVH); for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(140,180,255,${.05 + .04 * Math.sin(t * 2 + i)})`; c.fillRect(0, (i * 47 + t * 26) % (TVH + 30) - 30, TVW, 22); } }
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(44, 800); c.fillText(G.big.word, TVW / 2, 66 + Math.sin(t * 1.4) * 3);
  const n = Math.min(5, G.save ? G.save.done.length : 0); for (let i = 0; i < 5; i++) { const h = 14 + i * 9; c.fillStyle = i < n ? '#6dff9b' : 'rgba(255,255,255,.22)'; pill(c, 104 + i * 24, 156 - h, 16, h, 4); c.fill(); }
} };
G.tvs = [];
G.chan = i => { const C = i === 'big' ? BIGCH : CHANNELS[i]; if (!C.tex) { const cv = document.createElement('canvas'); cv.width = TVW; cv.height = TVH; C.cx = cv.getContext('2d'); C.tex = new THREE.CanvasTexture(cv); C.tex.colorSpace = THREE.SRGBColorSpace; C.mat = new THREE.MeshBasicMaterial({ map: C.tex, toneMapped: false }); C.draw(C.cx, 0); } return C; };
let tvT = 0;
G.updateTVs = dt => { tvT += dt; if (tvT < 1 / 15) return; tvT = 0; const on = new Set(); for (const s of G.tvs) if (s.m.parent && G.visible(s.m) && G.cam.position.distanceToSquared(s.m.getWorldPosition(G._tv || (G._tv = new THREE.Vector3()))) < (s.far || 60) ** 2) on.add(s.ch); for (const c of on) { const C = G.chan(c); C.draw(C.cx, G.t); C.tex.needsUpdate = true; } };
G.visible = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
// An LG style TV: almost no frame around the picture, a panel as thin as a phone, and one wide metal stand in the middle.
// The picture is on both sides, so No Signal shows from anywhere.
G.makeTV = (w = 2.4, ch = 0, feet = true) => {
  const g = new THREE.Group(), h = w * .5625, k = w / 3, b = new Build(), y = feet ? h / 2 + .26 * k : 0, e = .022 * k; b.rbox(w + e * 2, h + e * 2, .045 * k, .012 * k, '#0b0c10', 0, y, 0).rbox(w + e * 2 + .012 * k, h + e * 2 + .012 * k, .02 * k, .009 * k, '#8b919c', 0, y, 0);
  if (feet) b.rbox(w * .4, .035 * k, .62 * k, .015 * k, '#b4bac5', 0, .018 * k, 0).rbox(w * .3, .3 * k, .05 * k, .02 * k, '#8d94a1', 0, .15 * k, 0).rbox(w * .4, .012 * k, .63 * k, .005 * k, '#5b626f', 0, .004 * k, 0);
  g.add(b.mesh(G.mats.metal)); const s = { ch }, geo = new THREE.PlaneGeometry(w, h), d = .026 * k + .004; s.m = new THREE.Mesh(geo, G.chan(ch).mat); s.m.position.set(0, y, d); s.m2 = new THREE.Mesh(geo, s.m.material); s.m2.position.set(0, y, -d); s.m2.rotation.y = Math.PI; g.add(s.m, s.m2);
  s.set = c => { s.ch = c; s.m.material = s.m2.material = G.chan(c).mat; }; s.next = () => { s.set((s.ch + 1) % CHANNELS.length); return CHANNELS[s.ch].name; }; g.userData.tv = s; G.tvs.push(s); return g;
};

// ---------- People ----------
const SKINS = ['#ffd9b8', '#f2c08f', '#d99a66', '#b0713f', '#7d4a2b'], HAIRC = ['#2a1c17', '#5a3520', '#a8692f', '#e8c25a', '#c1452c', '#3d63ff'], SHIRTS = ['#2f6bff', '#e8313a', '#ffc21f', '#1fb873', '#8b4dff', '#20232e'];
const FEEL = { happy: [0, 'smile'], sad: [.35, 'frown'], scared: [.4, 'open'], mad: [-.45, 'flat'], surprised: [.1, 'open'], calm: [0, 'smile'], sick: [.3, 'wavy'], proud: [.05, 'smile'], worried: [.38, 'flat'] };
G.makePerson = (o = {}) => {
  const skin = o.skin || SKINS[1], hair = o.hair || HAIRC[0], shirt = o.shirt || SHIRTS[0], pants = o.pants || '#2b3352', shoe = o.shoe || '#ffffff', g = new THREE.Group(), r = {};
  const joint = (x, y, z, fn, p) => { const j = new THREE.Group(); j.position.set(x, y, z); const b = new Build(); fn(b); j.add(b.mesh(o.mat)); (p || body).add(j); return j; };
  const body = r.body = new THREE.Group(); g.add(body);
  joint(0, .92, 0, b => { b.rbox(.56, .6, .36, .11, shirt, 0, 0, 0).rbox(.52, .2, .34, .08, pants, 0, -.3, 0); if (o.apron) b.rbox(.46, .52, .05, .02, o.apron, 0, -.08, .18); if (o.badge !== false) b.rbox(.2, .13, .03, .012, o.badge || '#fff', 0, .06, .185); });
  r.legL = joint(-.14, .62, 0, b => b.rbox(.21, .5, .25, .07, pants, 0, -.22, 0).rbox(.23, .16, .36, .07, shoe, 0, -.53, .05));
  r.legR = joint(.14, .62, 0, b => b.rbox(.21, .5, .25, .07, pants, 0, -.22, 0).rbox(.23, .16, .36, .07, shoe, 0, -.53, .05));
  r.armL = joint(-.36, 1.16, 0, b => b.rbox(.18, .42, .21, .07, shirt, 0, -.16, 0).rbox(.17, .17, .19, .07, skin, 0, -.44, 0));
  r.armR = joint(.36, 1.16, 0, b => b.rbox(.18, .42, .21, .07, shirt, 0, -.16, 0).rbox(.17, .17, .19, .07, skin, 0, -.44, 0));
  r.head = joint(0, 1.27, 0, b => {
    b.rbox(.62, .58, .54, .16, skin, 0, .28, 0); const st = o.style || 0;
    if (st < 4) b.rbox(.68, .24, .6, .11, hair, 0, .5, -.02).rbox(.66, .36, .2, .08, hair, 0, .34, -.23);
    if (st === 0) b.rbox(.5, .12, .16, .05, hair, -.05, .47, .26, { rz: .12 });
    if (st === 1) for (let i = 0; i < 5; i++) b.cone(.13, .26, 5, hair, -.24 + i * .12, .66 + (i % 2) * .03, .02 + (i % 2) * .1, { rz: (2 - i) * .22 });
    if (st === 2) b.rbox(.2, .62, .28, .08, hair, -.33, .22, -.08).rbox(.2, .62, .28, .08, hair, .33, .22, -.08).rbox(.56, .12, .14, .05, hair, 0, .5, .25);
    if (st === 3) for (let i = 0; i < 12; i++) b.ball(.15, 1, hair, Math.cos(i * 2.4) * .25, .56 + (i % 3) * .07, Math.sin(i * 2.4) * .2 - .03);
    if (st === 4) b.rbox(.68, .2, .6, .09, o.cap || shirt, 0, .52, -.01).rbox(.5, .06, .3, .03, o.cap || shirt, 0, .46, .38).rbox(.62, .2, .16, .07, hair, 0, .36, -.24);
    b.rbox(.08, .08, .06, .03, skin, 0, .22, .28);
  });
  const dark = '#1a1626', fp = new THREE.Group(); r.head.add(fp); fp.position.z = .272;
  const piece = (fn, x, y) => { const b = new Build(); fn(b); const m = b.mesh(o.mat || G.mats.solid, false); m.position.set(x, y, 0); fp.add(m); return m; };
  r.eyeL = piece(b => b.rbox(.085, .13, .03, .014, dark, 0, 0, 0).rbox(.03, .035, .02, .008, '#fff', .016, .03, .014), -.145, .31); r.eyeR = piece(b => b.rbox(.085, .13, .03, .014, dark, 0, 0, 0).rbox(.03, .035, .02, .008, '#fff', .016, .03, .014), .145, .31);
  r.brL = piece(b => b.box(.13, .035, .03, hair, 0, 0, 0), -.145, .425); r.brR = piece(b => b.box(.13, .035, .03, hair, 0, 0, 0), .145, .425);
  const arc = up => b => { for (let i = 0; i < 6; i++) { const a = (i - 2.5) / 5 * 2.1; b.box(.05, .03, .03, dark, Math.sin(a) * .1, (up ? -1 : 1) * (Math.cos(a) * .055 - .03), 0, { rz: (up ? 1 : -1) * a * .75 }); } };
  r.mouth = { smile: piece(arc(true), 0, .13), frown: piece(arc(false), 0, .11), open: piece(b => b.rbox(.15, .15, .03, .014, dark, 0, 0, 0).box(.08, .035, .035, '#ff6b7d', 0, -.045, 0), 0, .11), flat: piece(b => b.box(.16, .03, .03, dark, 0, 0, 0), 0, .12), wavy: piece(b => b.box(.06, .03, .03, dark, -.05, .01, 0, { rz: .5 }).box(.06, .03, .03, dark, 0, .01, 0, { rz: -.5 }).box(.06, .03, .03, dark, .05, .01, 0, { rz: .5 }), 0, .11) };
  const P = { g, r, feel(f) { const F = FEEL[f] || FEEL.happy; this.mood = f; r.brL.rotation.z = F[0]; r.brR.rotation.z = -F[0]; r.brL.position.y = r.brR.position.y = f === 'surprised' || f === 'scared' ? .455 : .425; for (const k in r.mouth) r.mouth[k].visible = k === F[1]; }, ph: Math.random() * 6, blink: 0, pose: 'idle', sp: 0 };
  P.feel('happy'); G.animPerson(P, 0); return P;
};
// Moves arms and legs. pose: idle, run, air, glide, swim, sit, drive, wave, help, cheer
G.animPerson = (P, dt) => {
  const r = P.r, s = P.sp; P.ph += dt * (P.pose === 'run' ? 5 + s * .95 : 2.2); const p = P.ph, sw = Math.sin(p), k = 1 - Math.exp(-14 * dt || -99);
  let T = { lx: 0, rx: 0, ax: sw * .05, bx: -sw * .05, az: .08, bz: -.08, y: 0, bend: 0, hx: 0, hy: 0, hz: 0, ry: 0, rz: 0, sx: 0, q: k };
  switch (P.pose) {
    case 'run': { const a = Math.min(1.05, .35 + s * .09); T.lx = sw * a; T.rx = -sw * a; T.ax = -sw * a * .95; T.bx = sw * a * .95; T.y = Math.abs(Math.cos(p)) * .07; T.bend = Math.min(.18, s * .018); break; }
    case 'air': T.lx = -.7; T.rx = .45; T.az = 1.1; T.bz = -1.1; T.ax = T.bx = -.4; break;
    case 'glide': T.lx = .35 + sw * .05; T.rx = .5 - sw * .05; T.ax = T.bx = -2.95; T.az = -.12; T.bz = .12; T.bend = .22; break;
    case 'swim': T.lx = sw * .6; T.rx = -sw * .6; T.ax = -1.5 + Math.sin(p) * .9; T.bx = -1.5 - Math.sin(p) * .9; T.bend = 1.05; T.y = -.25 + Math.sin(p * .5) * .04; T.hx = -.8; break;
    case 'sit': T.lx = T.rx = -1.45; T.y = -.36; T.ax = T.bx = -.35; T.hx = sw * .03; break;
    case 'drive': T.lx = T.rx = -1.45; T.y = -.36; T.ax = T.bx = -1.2; break;
    case 'wave': T.bz = -2.6 + Math.sin(p * 4) * .35; break;
    case 'help': T.az = 2.7 + Math.sin(p * 5) * .4; T.bz = -2.7 + Math.sin(p * 5) * .4; T.y = Math.abs(Math.sin(p * 2.5)) * .08; break;
    case 'cheer': T.az = 2.6 + Math.sin(p * 5) * .2; T.bz = -2.6 - Math.sin(p * 5) * .2; T.y = Math.abs(Math.sin(p * 3)) * .35; break;
    case 'sadidle': T.hx = .3; T.az = .02; T.bz = -.02; T.y = 0; break;
    case 'hold': T.ax = T.bx = -1.35; break;
    default: G.MOVES?.[P.pose]?.(T, p, P); // dances and other moves, see js/moves.js
  }
  if (P.pose === 'idle') T.y = Math.sin(p) * .012;
  const q = T.q, to = (o, a, v) => { if (!Number.isFinite(o[a])) o[a] = 0; if (Number.isFinite(v)) o[a] += (v - o[a]) * q; }; // one bad number would hide the whole body for good
  to(r.legL.rotation, 'x', T.lx); to(r.legR.rotation, 'x', T.rx); to(r.armL.rotation, 'x', T.ax); to(r.armR.rotation, 'x', T.bx); to(r.armL.rotation, 'z', -T.az); to(r.armR.rotation, 'z', -T.bz);
  to(r.body.position, 'y', T.y); to(r.body.position, 'x', T.sx); to(r.body.rotation, 'x', T.bend); to(r.body.rotation, 'z', T.rz); to(r.body.rotation, 'y', r.body.rotation.y + angDiff(r.body.rotation.y, T.ry));
  to(r.head.rotation, 'x', T.hx - T.bend * .5); to(r.head.rotation, 'y', T.hy); to(r.head.rotation, 'z', T.hz);
  P.blink -= dt; if (P.blink < 0) P.blink = 2 + Math.random() * 3; const e = P.blink < .12 ? .12 : 1; r.eyeL.scale.y = r.eyeR.scale.y = e;
};

// ---------- Blip: a little TV that flies. His screen is how he helps. ----------
// Five signal bars that light up one by one. Quests use it to show how he is doing.
G.makeSignal = (w = 3) => {
  const g = new THREE.Group(), k = w / 3, b = new Build(), cols = ['#ff5a6a', '#ff9f43', '#ffd84a', '#4fcf6a', '#3f9bff'], L = cols.map((c, i) => { const h = (.5 + i * .34) * k, x = (i - 2) * .56 * k; b.rbox(.5 * k, h + .1 * k, .26 * k, .05 * k, '#2b3352', x, h / 2 + .24 * k, -.06 * k); const m = new THREE.Mesh(new THREE.BoxGeometry(.36 * k, h - .04 * k, .1 * k), new THREE.MeshBasicMaterial()); m.position.set(x, h / 2 + .24 * k, .1 * k); g.add(m); return m; }); b.rbox(3.1 * k, .2 * k, .7 * k, .06 * k, '#ffffff', 0, .1 * k, 0); g.add(b.mesh());
  let n = 0; const show = () => L.forEach((m, i) => m.material.color.set(i < n ? cols[i] : '#454f7a')); show(); g.next = () => { n = n % 5 + 1; show(); }; return g;
};
G.makeBlip = () => {
  const g = new THREE.Group(), b = new Build(); b.rbox(.78, .62, .46, .13, '#ffffff', 0, 0, 0).rbox(.68, .5, .06, .025, '#1a2350', 0, 0, .215).rbox(.3, .14, .3, .06, '#ffc21f', 0, -.36, 0).cyl(.02, .02, .34, 5, '#8d97ab', -.17, .44, 0, { rz: .4 }).cyl(.02, .02, .34, 5, '#8d97ab', .17, .44, 0, { rz: -.4 }).ball(.065, 1, '#ff5a6a', -.24, .6, 0).ball(.065, 1, '#ffc21f', .24, .6, 0).rbox(.13, .26, .2, .05, '#ffc21f', -.44, -.03, 0).rbox(.13, .26, .2, .05, '#ffc21f', .44, -.03, 0);
  g.add(b.mesh(G.mats.own)); const cv = document.createElement('canvas'); cv.width = 160; cv.height = 116; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(.6, .435), new THREE.MeshBasicMaterial({ map: tex })); s.position.z = .247; g.add(s);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(.12, .4, 8), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: .75 })); fl.rotation.x = Math.PI; fl.position.y = -.6; g.add(fl);
  const B = { g, face: 'happy', talk: 0, last: '', t: 0, fl };
  B.draw = () => {
    const bl = (G.t % 3.7) < .13, k = [B.face, bl, B.talk > 0 ? Math.floor(G.t * 9) % 3 : 0, B.face === 'nosignal' || B.face === 'arrow' ? Math.floor(G.t * 8) : 0].join(); if (k === B.last) return; B.last = k;
    c.fillStyle = '#1a2350'; c.fillRect(0, 0, 160, 116); c.fillStyle = c.strokeStyle = '#7ff5e0'; c.lineWidth = 9; c.lineCap = 'round'; const f = B.face;
    if (f === 'nosignal') { const x = 6 + Math.abs(((G.t * 34) % 104) - 52), y = 8 + Math.abs(((G.t * 23) % 120) - 60); c.fillStyle = '#3f6bff'; pill(c, x, y, 96, 34, 7); c.fill(); c.fillStyle = '#fff'; c.font = FONT(17); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('No Signal', x + 48, y + 18); }
    else if (f === 'heart') { c.fillStyle = '#ff6b8a'; c.beginPath(); c.moveTo(80, 96); c.bezierCurveTo(10, 50, 40, 6, 80, 38); c.bezierCurveTo(120, 6, 150, 50, 80, 96); c.fill(); }
    else if (f === 'arrow') { const o = Math.sin(G.t * 8) * 8; c.save(); c.translate(80, 58); c.rotate(B.dir || 0); c.translate(-80, 58); c.scale(1, -1); c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(80, 100 + o * .6); c.lineTo(38, 56 + o * .6); c.lineTo(64, 56 + o * .6); c.lineTo(64, 16 + o * .6); c.lineTo(96, 16 + o * .6); c.lineTo(96, 56 + o * .6); c.lineTo(122, 56 + o * .6); c.fill(); c.restore(); }
    else {
      const ey = 44; if (f === 'joy') { c.beginPath(); c.arc(48, ey + 6, 13, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(112, ey + 6, 13, Math.PI, 0); c.stroke(); } else { const h = bl ? 5 : f === 'wow' ? 34 : 28; pill(c, 40, ey - h / 2, 17, h, 8); c.fill(); pill(c, 103, ey - h / 2, 17, h, 8); c.fill(); }
      if (B.talk > 0) { const h = [8, 20, 14][Math.floor(G.t * 9) % 3]; pill(c, 62, 84 - h / 2, 36, h, 7); c.fill(); } else if (f === 'sad') { c.beginPath(); c.arc(80, 98, 16, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } else if (f === 'wow') { c.beginPath(); c.arc(80, 86, 10, 0, 7); c.fill(); } else { c.beginPath(); c.arc(80, 70, 19, Math.PI * .15, Math.PI * .85); c.stroke(); }
    }
    tex.needsUpdate = true;
  };
  B.draw(); return B;
};

// ---------- Zevo style bug light: white plug-in unit with a glowing blue window ----------
G.makeZevo = (s = 1) => { const g = new THREE.Group(), b = new Build(); b.rbox(.62, 1.02, .34, .13, '#ffffff', 0, .62, 0).rbox(.7, .16, .5, .06, '#e3e8f2', 0, .08, 0).box(.3, .03, .02, '#c5cede', 0, .22, .172); g.add(b.mesh()); const w = new Build(); w.rbox(.4, .56, .08, .035, '#5b8cff', 0, .74, .15).rbox(.26, .4, .05, .02, '#b9d2ff', 0, .74, .185); const m = w.mesh(G.mats.glow, false); g.add(m); g.scale.setScalar(s); g.userData.glow = m; return g; };
G.makeBug = c => { const g = new THREE.Group(), b = new Build(); b.ball(.1, 1, c || '#3a2f55', 0, 0, 0, { sz: 1.5 }).ball(.07, 1, '#1a1626', 0, .01, .15).ball(.02, 0, '#fff', -.035, .04, .2).ball(.02, 0, '#fff', .035, .04, .2); g.add(b.mesh(G.mats.solid, false)); const wm = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: .7, side: THREE.DoubleSide }), wg = new THREE.PlaneGeometry(.2, .12); wg.translate(.1, 0, 0); g.wl = new THREE.Mesh(wg, wm); g.wr = new THREE.Mesh(wg, wm); g.wl.rotation.set(-1.4, 0, 0); g.wr.rotation.set(-1.4, 0, Math.PI); g.wl.position.y = g.wr.position.y = .08; g.add(g.wl, g.wr); g.ph = Math.random() * 9; return g; };
G.animBug = b => { const a = Math.sin(G.t * 45 + b.ph) * .7; b.wl.rotation.y = -a; b.wr.rotation.y = a; };

// ---------- Cars ----------
function panel(b, pts, color, mid = [0, .9, 0]) { // flat panel, always facing out
  const a = new THREE.Vector3(...pts[0]), n = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 1; i < pts.length - 1; i++) n.add(new THREE.Vector3(...pts[i]).sub(a).cross(new THREE.Vector3(...pts[i + 1]).sub(a))); pts.forEach(p => c.add(new THREE.Vector3(...p))); c.divideScalar(pts.length).sub(new THREE.Vector3(...mid)); const q = n.dot(c) < 0 ? pts.slice().reverse() : pts, v = [];
  for (let i = 1; i < q.length - 1; i++) v.push(...q[0], ...q[i], ...q[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, color);
}
const both = (b, pts, c, m) => { panel(b, pts, c, m); panel(b, pts.map(p => [-p[0], p[1], p[2]]), c, m); };
function wheel(r, w, hub) { const b = new Build(); b.cyl(r, r, w, 20, '#1a1c22', 0, 0, 0, { rz: Math.PI / 2 }).cyl(r * .7, r * .7, w + .02, 8, hub, 0, 0, 0, { rz: Math.PI / 2 }); for (let i = 0; i < 4; i++) b.box(w + .04, r * 1.2, .06, '#2a2d38', 0, 0, 0, { rx: i * Math.PI / 4 }); return b.mesh(G.mats.metal); }
G.makeTruck = (color = '#c9d0da') => { // front is +z
  const g = new THREE.Group(), b = new Build(), W = 1.05, T = .76, dk = '#23262f', c2 = '#b4bcc8', M = [0, .95, 0];
  both(b, [[W, .52, 2.72], [W, 1.12, 2.72], [W, 1.36, -2.75], [W, .62, -2.75], [W, .45, -2.0]], color, M);
  panel(b, [[-W, .6, 2.82], [W, .6, 2.82], [W, 1.12, 2.72], [-W, 1.12, 2.72]], c2, M); panel(b, [[-W, .4, 2.6], [W, .4, 2.6], [W, .6, 2.82], [-W, .6, 2.82]], dk, M);
  panel(b, [[-W, 1.12, 2.72], [W, 1.12, 2.72], [.98, 1.42, 1.62], [-.98, 1.42, 1.62]], color, M);
  panel(b, [[-T, 2.0, .18], [T, 2.0, .18], [T, 1.98, -.35], [-T, 1.98, -.35]], '#181b22', M);
  both(b, [[T, 1.98, -.35], [.9, 1.5, -2.75], [W, 1.36, -2.75], [W, 1.12, 2.72], [.98, 1.42, 1.62], [T, 2.0, .18]], c2, M);
  panel(b, [[-T, 1.98, -.35], [T, 1.98, -.35], [.9, 1.5, -2.75], [-.9, 1.5, -2.75]], '#9aa3b0', M);
  panel(b, [[-W, .62, -2.75], [W, .62, -2.75], [W, 1.36, -2.75], [.9, 1.5, -2.75], [-.9, 1.5, -2.75], [-W, 1.36, -2.75]], c2, M);
  b.box(2.0, .16, 5.2, dk, 0, .42, 0); for (const z of [1.78, -1.72]) both(b, [[W + .015, .42, z + .72], [W + .015, .86, z + .52], [W + .015, 1.06, z + .28], [W + .015, 1.06, z - .28], [W + .015, .86, z - .52], [W + .015, .42, z - .72]], dk, M);
  b.box(.01, .02, 1.6, '#7a828f', W + .012, 1.12, 0).box(.01, .02, 1.6, '#7a828f', -W - .012, 1.12, 0);
  g.add(b.mesh(G.mats.metal)); const gl = new Build(); // dark glass, slightly outside the body panels
  panel(gl, [[-.93, 1.46, 1.56], [.93, 1.46, 1.56], [.72, 2.012, .2], [-.72, 2.012, .2]], '#0e131c', M);
  both(gl, [[.985, 1.43, 1.2], [.79, 1.93, .12], [.785, 1.9, -.4], [.93, 1.47, -1.15]], '#0e131c', M); g.add(gl.mesh(G.mats.metal, false));
  const l = new Build(); l.box(1.96, .045, .05, '#ffffff', 0, 1.1, 2.75).box(1.9, .05, .04, '#ff2a35', 0, 1.33, -2.77); g.add(l.mesh(G.mats.glow, false));
  g.wheels = [[1.0, 1.78], [-1.0, 1.78], [1.0, -1.72], [-1.0, -1.72]].map(p => { const w = wheel(.46, .32, '#565c69'); w.position.set(p[0], .46, p[1]); g.add(w); return w; });
  g.userData.car = { speed: 21, seat: [0, .62, .2], len: 2.9, wid: 1.15, sound: 'ev', name: 'Cybertruck' }; return g;
};
G.makeFerrari = () => { // simple shape, replaced by the detailed model when it loads
  const g = new THREE.Group(), body = new THREE.Group(), b = new Build(), R = '#e0121b', R2 = '#c40d16', dk = '#1a1c22', W = .98, M = [0, .6, 0];
  both(b, [[W, .28, 2.2], [W, .58, 2.15], [W, .8, 1.2], [W, .74, .1], [W, .92, -1.2], [W, .86, -2.1], [W, .4, -2.15]], R, M);
  panel(b, [[-W, .28, 2.25], [W, .28, 2.25], [W, .58, 2.15], [-W, .58, 2.15]], R2, M); panel(b, [[-W, .58, 2.15], [W, .58, 2.15], [W, .8, 1.2], [-W, .8, 1.2]], R, M); panel(b, [[-W, .8, 1.2], [W, .8, 1.2], [.9, .86, .75], [-.9, .86, .75]], R, M);
  panel(b, [[-.66, 1.2, .05], [.66, 1.2, .05], [.66, 1.2, -.55], [-.66, 1.2, -.55]], R, M); panel(b, [[-.66, 1.2, -.55], [.66, 1.2, -.55], [.8, .94, -1.7], [-.8, .94, -1.7]], '#2a1216', M); panel(b, [[-W, .92, -1.2], [W, .92, -1.2], [W, .86, -2.1], [-W, .86, -2.1]], R, M); panel(b, [[-W, .4, -2.15], [W, .4, -2.15], [W, .86, -2.1], [-W, .86, -2.1]], dk, M);
  b.box(1.9, .1, 4.2, dk, 0, .26, 0); body.add(b.mesh(G.mats.metal)); const gl = new Build(); panel(gl, [[-.88, .87, .78], [.88, .87, .78], [.65, 1.2, .06], [-.65, 1.2, .06]], '#0e131c', M); both(gl, [[.9, .86, .7], [.67, 1.18, .02], [.67, 1.18, -.52], [.86, .94, -1.2]], '#0e131c', M); body.add(gl.mesh(G.mats.metal, false));
  const l = new Build(); l.box(.34, .07, .1, '#fff7d8', .68, .64, 2.0).box(.34, .07, .1, '#fff7d8', -.68, .64, 2.0).cyl(.1, .1, .06, 14, '#ff2a35', .68, .72, -2.13, { rx: Math.PI / 2 }).cyl(.1, .1, .06, 14, '#ff2a35', -.68, .72, -2.13, { rx: Math.PI / 2 }); body.add(l.mesh(G.mats.glow, false));
  body.wheels = [[.9, 1.35], [-.9, 1.35], [.9, -1.3], [-.9, -1.3]].map(p => { const w = wheel(.36, .28, '#c9ced8'); w.position.set(p[0], .36, p[1]); body.add(w); return w; });
  g.add(body); g.wheels = body.wheels; g.userData.car = { speed: 30, seat: [0, .3, -.1], len: 2.35, wid: 1.05, sound: 'v8', name: 'Ferrari', low: true };
  if (window.FERRARI) G.useFerrari(g, body); return g;
};
// Swap the simple shape for the detailed model in js/ferrari.js.
let ferParts; const ferPart = k => { const [p, n, i] = FERRARI[k].map(t => Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer), P = Float32Array.from(new Int16Array(p), v => v / 1e4), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(n), 3, true)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(i), 1)); return geo; };
G.useFerrari = (g, body) => {
  if (!ferParts) { const M = (color, shininess, spec, o = {}) => patchMat(new THREE.MeshPhongMaterial({ color, shininess, specular: spec, side: THREE.DoubleSide, ...o }), {}), look = { paint: M(0xee0f1a, 110, 0xffc9c0), glass: M(0x10161f, 140, 0xc8dcff), dark: M(0x1b1d23, 30, 0x333333), seat: M(0x8a2a22, 20, 0x331111), chrome: M(0xc4cad4, 90, 0xffffff), red: M(0xff2a2a, 60, 0xffffff, { emissive: 0x9c0808 }), white: M(0xffffff, 60, 0xffffff, { emissive: 0x999999 }), tire: M(0x17181c, 8, 0x111111), rim: M(0xc9ced8, 90, 0xffffff), disc: M(0x7d838e, 40, 0x888888) }; ferParts = Object.keys(FERRARI).map(k => ({ k, geo: ferPart(k), mat: look[k] })); }
  g.remove(body); const car = new THREE.Group(), mesh = (q, to) => { const m = new THREE.Mesh(q.geo, q.mat); m.castShadow = q.k === 'paint' || q.k === 'tire'; m.receiveShadow = q.k === 'paint'; to.add(m); }, W = ['tire', 'rim', 'disc'];
  ferParts.filter(q => !W.includes(q.k)).forEach(q => mesh(q, car)); g.wheels = [[.82, 1.16], [-.82, 1.16], [.82, -1.5], [-.82, -1.5]].map(([x, z]) => { const w = new THREE.Group(), flip = new THREE.Group(); if (x < 0) flip.rotation.y = Math.PI; ferParts.filter(q => W.includes(q.k)).forEach(q => mesh(q, flip)); w.add(flip); w.position.set(x, .36, z); car.add(w); return w; }); g.add(car);
};

// ---------- Yo's house ----------
G.buildHouse = () => {
  const P = PLACES.house, y = 4.2, g = new THREE.Group(); g.position.set(P.x, y, P.z); G.island.add(g); G.houseY = y;
  const W = 6, D = 5, HT = 3.3, wall = '#fff1d6', trim = '#ff7a59', b = new Build();
  const box = (w, h, d, c, x, yy, z) => { b.box(w, h, d, c, x, yy, z); };
  const col = (x, z, hx, hz, y1 = HT, y0 = 0) => G.addCol({ x: P.x + x, z: P.z + z, hx, hz, y0: y + y0, y1: y + y1, nostand: y1 >= HT });
  // floor, porch, walls with window gaps
  box(W * 2 + .5, .3, D * 2 + .5, '#d9b48a', 0, -.1, 0); for (let i = -5; i <= 5; i++) box(1.02, .02, D * 2 - .3, i % 2 ? '#e2b983' : '#d5a96f', i * 1.06, .06, 0); box(4, .25, 2.2, '#c9a27a', 0, -.12, D + 1.1);
  G.addCol({ x: P.x, z: P.z, hx: W + .25, hz: D + .25, y0: y - 1, y1: y + .07 }); G.addCol({ x: P.x, z: P.z + D + 1.1, hx: 2, hz: 1.1, y0: y - 1, y1: y + .01 });
  const seg = (x0, x1, z, alongX, win) => { const L = x1 - x0, mid = (x0 + x1) / 2, w = (l, h, m, yy) => alongX ? box(l, h, .25, wall, m, yy, z) : box(.25, h, l, wall, z, yy, m); if (!win) { w(L, HT, mid, HT / 2); return; } const ww = 1.9; w(L, 1, mid, .5); w(L, .7, mid, HT - .35); w((L - ww) / 2, HT - 1.7, x0 + (L - ww) / 4, 1.8); w((L - ww) / 2, HT - 1.7, x1 - (L - ww) / 4, 1.8); const tr = (l, h, m, yy) => alongX ? box(l, h, .34, trim, m, yy, z) : box(.34, h, l, trim, z, yy, m); tr(ww + .2, .12, mid, 1); tr(ww + .2, .12, mid, HT - .7); tr(.12, 1.6, mid - ww / 2, 1.8); tr(.12, 1.6, mid + ww / 2, 1.8); tr(.07, 1.6, mid, 1.8); };
  seg(-W, W, -D, true, false); seg(-D, D, -W, false, true); seg(-D, D, W, false, true); seg(-W, -1.2, D, true, true); seg(1.2, W, D, true, true); box(2.4, .7, .25, wall, 0, HT - .35, D); box(.16, 2.7, .36, trim, -1.2, 1.3, D); box(.16, 2.7, .36, trim, 1.2, 1.3, D); box(2.56, .16, .36, trim, 0, 2.62, D);
  col(0, -D, W, .16); col(-W, 0, .16, D); col(W, 0, .16, D); col(-(W + 1.2) / 2, D, (W - 1.2) / 2, .16); col((W + 1.2) / 2, D, (W - 1.2) / 2, .16);
  const walls = b.mesh(G.mats.see); g.add(walls);
  // roof
  const rb = new Build(), rw = W + .7, rd = D + .7, rt = 3; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const k0 = i / 6, z = s * (rd - (k0 + .083) * rd), yy = HT + (k0 + .083) * rt; rb.box(rw * 2, .2, rd / 6 / Math.cos(.49) + .12, i % 2 ? '#f0573f' : '#ff6b4f', 0, yy, z, { rx: s * .49 }); }
  panel(rb, [[-W, HT, -D], [-W, HT, D], [-W, HT + rt - .3, 0]], wall, [0, 4, 0]); panel(rb, [[W, HT, -D], [W, HT, D], [W, HT + rt - .3, 0]], wall, [0, 4, 0]); rb.box(rw * 2 + .1, .24, .5, '#d94530', 0, HT + rt + .05, 0).box(.9, 1.8, .9, '#c9705a', -3.6, HT + 2.4, -2).box(1.1, .2, 1.1, '#fff1d6', -3.6, HT + 3.3, -2);
  G.houseRoof = rb.mesh(G.mats.see); g.add(G.houseRoof);
  // inside: bed, rug, shelf, brick table, wardrobe
  const f = new Build(); f.rbox(2.1, .4, 3.4, .1, '#8b5a3c', -4.6, .28, -2.9).rbox(2, .35, 3.2, .14, '#ffffff', -4.6, .6, -2.9).rbox(2.06, .3, 2.1, .13, '#3f7bff', -4.6, .69, -2.3).rbox(1.4, .28, .7, .12, '#dfeaff', -4.6, .84, -4.1).rbox(2.1, 1.1, .2, .08, '#8b5a3c', -4.6, .75, -4.65);
  f.cyl(2.1, 2.1, .05, 24, '#ffcf5a', .6, .1, -1.4).cyl(1.5, 1.5, .06, 24, '#ff8d6b', .6, .11, -1.4).cyl(.85, .85, .07, 24, '#fff1d6', .6, .12, -1.4);
  f.rbox(3.6, .55, .7, .08, '#e9e2d6', .6, .35, -4.4).rbox(1.6, .06, .5, .02, '#c7bba6', .6, .64, -4.4);
  f.rbox(1.9, .16, 1.4, .06, '#ffffff', 4.2, .82, 1.4).box(.14, .8, .14, '#c7bba6', 3.4, .4, .9).box(.14, .8, .14, '#c7bba6', 5, .4, .9).box(.14, .8, .14, '#c7bba6', 3.4, .4, 1.9).box(.14, .8, .14, '#c7bba6', 5, .4, 1.9);
  const lg = (x, yy, z, c, w = .36) => { f.box(w, .2, .3, c, x, yy, z); for (let i = 0; i < Math.round(w / .18); i++) f.cyl(.05, .05, .06, 8, c, x - w / 2 + .09 + i * .18, yy + .13, z); };
  lg(3.8, 1, 1.2, '#e8313a'); lg(4.2, 1, 1.2, '#2f6bff'); lg(4, 1.2, 1.2, '#ffc21f'); lg(4.6, 1, 1.7, '#1fb873'); lg(4.6, 1.2, 1.7, '#fff'); lg(4.6, 1.4, 1.7, '#e8313a'); lg(3.8, 1, 1.8, '#8b4dff', .54);
  f.rbox(1.9, 2.4, .8, .08, '#7fb7ff', 4.6, 1.25, -4.3).box(.03, 2.1, .02, '#4f86d6', 4.6, 1.25, -3.89).ball(.05, 1, '#ffd84a', 4.45, 1.25, -3.87).ball(.05, 1, '#ffd84a', 4.75, 1.25, -3.87);
  f.rbox(2.6, .5, 1, .16, '#ff7a59', .6, .42, 1.1).rbox(2.6, .8, .35, .14, '#ff7a59', .6, .75, 1.6).rbox(.35, .7, 1, .13, '#f0573f', -.75, .55, 1.1).rbox(.35, .7, 1, .13, '#f0573f', 1.95, .55, 1.1);
  const inside = f.mesh(); g.add(inside); G.houseMesh = { walls, roof: G.houseRoof, inside }; col(-4.6, -2.9, 1.05, 1.7, .85); col(.6, -4.4, 1.8, .35, .65); col(4.2, 1.4, .95, .7, .92); col(4.6, -4.3, .95, .4, 2.5); col(.6, 1.35, 1.45, .5, .67);
  const tv = G.makeTV(2.9, 0); tv.position.set(.6, .62, -4.35); g.add(tv); G.homeTV = tv.userData.tv;
  G.things.push({ x: P.x + .6, z: P.z - 3.2, r: 1.9, label: 'Change channel', icon: 'tv', act() { G.sfx('click'); G.say('Blip', CHANNELS[(G.homeTV.ch + 1) % CHANNELS.length].name + '.', { quick: true }); G.homeTV.next(); } },
    { x: P.x + .6, z: P.z + 1.1, r: 1.3, label: 'Sit', icon: 'sit', act: () => G.sit(P.x + .6, y + .62, P.z + 1, Math.PI) },
    { x: P.x - 4.6, z: P.z - 2.4, r: 2, label: 'Sleep', icon: 'moon', act: () => G.sleep() },
    { x: P.x + 4.6, z: P.z - 3.4, r: 1.7, label: 'Change clothes', icon: 'shirt', act: () => G.ui.wardrobe() });
  // The front door: two halves he can open and shut. It stays the way he left it.
  const halves = [-1, 1].map(s => { const d = new Build(); d.rbox(1.1, 2.5, .1, .03, '#3f7bff', -s * .56, 1.3, 0).rbox(.8, .72, .13, .02, '#2f63d8', -s * .56, .62, 0).rbox(.8, .92, .13, .02, '#ffffff', -s * .56, 1.88, 0).rbox(.68, .8, .15, .02, '#bfe6ff', -s * .56, 1.88, 0).box(.05, .8, .16, '#ffffff', -s * .56, 1.88, 0).ball(.07, 1, '#ffd84a', -s * .98, 1.2, .1).ball(.07, 1, '#ffd84a', -s * .98, 1.2, -.1); const m = d.mesh(G.mats.see); m.position.set(s * 1.12, 0, D); m.s = s; g.add(m); return m; });
  const door = G.houseDoor = { shut: !!G.save?.doorShut, k: 0, col: null }, block = () => { if (door.shut && !door.col) door.col = col(0, D, 1.2, .16); else if (!door.shut && door.col) { G.delCol(door.col); door.col = null; } }, swing = () => halves.forEach(m => m.rotation.y = m.s * (1 - door.k) * 1.9); door.k = door.shut ? 1 : 0; block(); swing();
  G.ticks.push(dt => { const to = door.shut ? 1 : 0; if (door.k === to) return; const was = door.k; door.k = clamp(door.k + (to ? 1 : -1) * dt * 2.6, 0, 1); swing(); if (door.k === 1 && was < 1) { G.sfx('door'); G.sfx('land'); } });
  G.setDoor = shut => { if (door.shut === shut) return; door.shut = shut; const p = G.P.pos, dz = p.z - P.z - D; if (shut && Math.abs(dz) < .62 && Math.abs(p.x - P.x) < 1.7) { p.z = P.z + D + (dz < 0 ? -.64 : .64); G.walkTo = null; } block(); G.save.doorShut = shut; G.sfx(shut ? 'click' : 'door'); G.persist(); G.ui.refresh(); };
  G.things.push({ x: P.x, z: P.z + D, y, r: 1.9, icon: 'door', get label() { return door.shut ? 'Open door' : 'Shut door'; }, act: () => G.setDoor(!door.shut) });
  // mailbox and fence outside
  const o = new Build(); o.box(.12, 1.1, .12, '#8b5a3c', 3.4, .3, 7.6).rbox(.44, .36, .7, .1, '#3f7bff', 3.4, 1, 7.6); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (3 + i * 1.1); if (s > 0 && i < 1) continue; o.box(.18, .8, .1, '#fff', x, .2, 9).box(1.1, .1, .06, '#fff', x, .3, 9); } g.add(o.mesh(G.mats.see));
  G.insideHouse = p => Math.abs(p.x - P.x) < W && Math.abs(p.z - P.z) < D + .3 && p.y < y + 4 && !G.inZone;
};

// ---------- The Big Screen: the door to the Quest Zone ----------
G.buildBigScreen = () => {
  const P = PLACES.screen, g = new THREE.Group(); g.position.set(P.x, P.h, P.z - 5); G.island.add(g); const w = 21, h = w * .5625, b = new Build(), y0 = 1.2;
  // the same LG shape as the small ones, just giant: a thin black panel, a hair of metal around it, a wide stand
  const cols = ['#e8313a', '#ffc21f', '#2f6bff', '#1fb873']; b.rbox(w + .36, h + .36, .5, .1, '#0b0c10', 0, y0 + h / 2, -.5).rbox(w + .46, h + .46, .2, .08, '#a4abb8', 0, y0 + h / 2, -.55).rbox(w * .62, h * .5, .5, .16, '#22252e', 0, y0 + h * .3, -1).rbox(9.4, .22, 3.6, .1, '#b4bac5', 0, .22, -1).rbox(7.4, 1.5, .4, .12, '#8d94a1', 0, .8, -.85);
  for (let i = 0; i < 3; i++) b.box(7 - i * .6, .32, 1.1, '#e9d9b0', 0, .1 + i * .3, 3 - i * .9);
  g.add(b.mesh(G.mats.solid)); const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), G.chan('big').mat); s.position.set(0, y0 + h / 2, -.22); g.add(s); G.tvs.push({ m: s, ch: 'big', far: 400 }); const s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.z = -1.27; g.add(s2);
  const pl = new Build(); pl.cyl(11.5, 12, .3, 40, '#f2e3bd', 0, .02, 6).cyl(9, 9, .32, 40, '#fff6df', 0, .03, 6); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pl.box(.9, .34, .9, cols[i % 4], Math.sin(a) * 10.2, .03, 6 + Math.cos(a) * 10.2, { ry: a }); } g.add(pl.mesh(G.mats.solid, false));
  G.addCol({ x: P.x, z: P.z - 5.6, hx: w / 2 + 2.4, hz: .9, y0: 0, y1: P.h + 14, nostand: true }); G.addCol({ x: P.x, z: P.z + 1, r: 12, y0: 0, y1: P.h + .18 }); for (let i = 0; i < 3; i++) G.addCol({ x: P.x, z: P.z - 2 - i * .9, hx: 3.5 - i * .3, hz: .55, y0: P.h - 1, y1: P.h + .26 + i * .3 });
  // light pouring out of the doorway
  const ring = G.portal = new THREE.Mesh(new THREE.RingGeometry(2, 2.35, 40), new THREE.MeshBasicMaterial({ color: 0x9ff7ff, transparent: true, opacity: .9, side: THREE.DoubleSide })); ring.position.set(0, 3.1, .25); g.add(ring); const disc = G.portalDisc = new THREE.Mesh(new THREE.CircleGeometry(2, 40), new THREE.MeshBasicMaterial({ color: 0xcff6ff, transparent: true, opacity: .3 })); disc.position.set(0, 3.1, .2); g.add(disc);
  G.things.push({ x: P.x, z: P.z - 2.4, r: 5, big: true, label: 'Go in', icon: 'door', act: () => G.enterZone() });
};

// ---------- Small things around the island ----------
G.makeFire = () => { const g = new THREE.Group(), b = new Build(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.ball(.25, 0, '#9aa3b3', Math.cos(a) * .8, .1, Math.sin(a) * .8); } for (let i = 0; i < 3; i++) b.cyl(.1, .1, 1.2, 6, '#8b5a3c', 0, .25, 0, { rz: 1.2, ry: i * 2.1, order: 'YXZ' }); g.add(b.mesh()); const f = g.fl = new THREE.Group(); [['#ff7a2a', .38, 1.1], ['#ffc21f', .26, .8], ['#fff2a8', .14, .5]].forEach(([c, r, h]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), new THREE.MeshBasicMaterial({ color: c })); m.position.y = .25 + h / 2; f.add(m); }); g.add(f); g.userData.tick = () => { f.children.forEach((m, i) => { m.scale.set(1 + Math.sin(G.t * 9 + i) * .12, 1 + Math.sin(G.t * 11 + i * 2) * .2, 1); m.rotation.y = G.t * (1 + i); }); }; return g; };
G.makeBench = c => { const b = new Build(); for (let i = 0; i < 3; i++) b.box(2.2, .09, .2, c || '#c98d5b', 0, .5, -.22 + i * .24); for (let i = 0; i < 2; i++) b.box(2.2, .2, .08, c || '#c98d5b', 0, .78 + i * .26, -.38, { rx: -.12 }); for (const x of [-.9, .9]) b.box(.1, .5, .6, '#4a5068', x, .25, 0).box(.1, .7, .08, '#4a5068', x, .75, -.42); const g = new THREE.Group(); g.add(b.mesh()); return g; };
G.makePad = () => { const g = new THREE.Group(), b = new Build(); b.cyl(1.7, 1.9, .3, 20, '#2f6bff', 0, .15, 0).cyl(1.35, 1.35, .1, 20, '#ffc21f', 0, .33, 0).cyl(.8, .8, .06, 20, '#ffffff', 0, .38, 0); g.add(b.mesh()); return g; };
G.gliderMesh = () => { const b = new Build(); const c = ['#ff5a6a', '#ffc21f', '#fff', '#2f6bff', '#1fb873', '#fff', '#8b4dff']; for (let i = 0; i < 7; i++) { const a = (i - 3) * .3, x = Math.sin(a) * 2.3, y = Math.cos(a) * 1.1; b.box(.74, .07, 1.5, c[i], x, y, 0, { rz: -a * .75 }); } b.box(.03, 1.3, .03, '#fff', -.75, .35, 0, { rz: .75 }).box(.03, 1.3, .03, '#fff', .75, .35, 0, { rz: -.75 }).box(.03, 1, .03, '#fff', -.3, .5, 0, { rz: .2 }).box(.03, 1, .03, '#fff', .3, .5, 0, { rz: -.2 }); const m = b.mesh(G.mats.solid); return m; };
