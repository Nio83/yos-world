// The little things. Every gift does something, Zevo catches bugs, and the ground remembers his feet.
'use strict';

// ---------- Bugs for the Zevo to catch ----------
// at = area number (0 meadow, 1 beach, 2 canyon, 3 woods, 4 peak), night = only after dark. where = the hint in My finds.
const BUGS = [
  { id: 'buzz', n: 'Buzz Fly', c: '#3a2f55', where: 'All over the island' },
  { id: 'fruit', n: 'Fruit Fly', c: '#d9622b', at: 0, where: 'Home Meadow' },
  { id: 'gnat', n: 'Tiny Gnat', c: '#59708a', s: .65, at: 0, where: 'Home Meadow' },
  { id: 'sand', n: 'Sand Fly', c: '#c79a45', at: 1, where: 'Static Beach' },
  { id: 'salt', n: 'Salty Skeeter', c: '#2b8fb0', at: 1, stripe: '#ffffff', where: 'Static Beach' },
  { id: 'dust', n: 'Dust Beetle', c: '#b0482b', s: 1.25, at: 2, where: 'Bolt Canyon' },
  { id: 'moss', n: 'Moss Moth', c: '#3f8a4a', s: 1.2, at: 3, wing: 0xbff0b0, where: 'Brick Woods' },
  { id: 'snow', n: 'Snow Gnat', c: '#eef4ff', at: 4, where: 'Signal Peak' },
  { id: 'moon', n: 'Moon Moth', c: '#6f63c7', s: 1.35, night: 1, wing: 0xd8ccff, where: 'Anywhere at night' },
  { id: 'glow', n: 'Glow Bug', c: '#baff3d', night: 1, glow: 1, where: 'Anywhere at night' },
  { id: 'cyber', n: 'Cyber Beetle', c: '#c9d0da', s: 1.3, rare: 1, stripe: '#5b6473', where: 'Anywhere, but it is rare' },
  { id: 'static', n: 'No Signal Fly', c: '#2f6bff', s: 1.2, rare: 1, stripe: '#7ff5ff', glow: 1, where: 'Anywhere, but it is rare' },
];
const BUGS_SCALE = 3.1; // big enough to see on a phone
const wildBug = k => { const g = G.makeBug(k.c); if (k.stripe || k.glow) { const b = new Build(); if (k.stripe) for (const z of [-.08, .02]) b.rbox(.2, .2, .035, .01, k.stripe, 0, 0, z); if (k.glow) b.ball(.085, 1, k.c, 0, 0, -.14); g.add(b.mesh(k.glow ? G.mats.glow : G.mats.solid, false)); } if (k.wing) g.wl.material.color.set(k.wing); g.scale.setScalar(BUGS_SCALE * (k.s || 1)); return g; };
const bugCount = () => BUGS.filter(b => G.save.bugs[b.id]).length;

G.holdZevo = o => {
  o.cols?.forEach(G.delCol); o.cols = []; o.held = true; o.big0 = o.g.scale.x; G.carry = { o, wild: [], gold: o.gift.id === 'goldzevo', cool: 0 }; o.g.scale.setScalar(o.big0 * .56); o.g.bugs?.forEach(b => b.visible = false);
  G.doing = { label: 'Zap', icon: 'bolt', act: zapNow }; G.sfx('pop'); G.ui.refresh(); if (!G.save.zapped) { G.save.zapped = true; G.say('Blip', 'Walk close to the bugs. Zevo pulls them in! Tap Zap to pull them from far away.', { quick: true, face: 'joy' }); G.ui.toast('Walk close to bugs. Tap Zap to pull them in!', 5); } else G.ui.toast(`Bug kinds: ${bugCount()} of ${BUGS.length}`);
};
// Puts Zevo on the ground, right where Yo is.
G.dropCarry = () => {
  const C = G.carry; if (!C) return; const o = C.o, P = G.P, p = P.pos; G.carry = null; G.doing = null; o.held = false; C.wild.forEach(b => G.island.remove(b)); o.g.scale.setScalar(o.big0); o.g.bugs?.forEach(b => b.visible = true);
  let x = p.x + Math.sin(P.yaw) * 1.2, z = p.z + Math.cos(P.yaw) * 1.2; if (waterAt(x, z) != null || G.inZone) { x = o.gift.x; z = o.gift.z; } o.g.position.set(x, G.floorAt(x, z, p.y + .6), z); o.g.rotation.set(0, P.yaw, 0); o.gift.x = +x.toFixed(2); o.gift.z = +z.toFixed(2); o.gift.a = +P.yaw.toFixed(3); G.moveGiftCol(o); G.persist(); G.sfx('place'); G.ui.refresh();
};
const zapNow = () => { const C = G.carry; if (!C || C.cool > 0) return; C.cool = 1.1; const p = C.o.g.position; G.sfx('zap'); G.shake = .1; G.puff(p.x, p.y + .5, p.z, [0x5b8cff, 0xffffff, C.gold ? 0xffd23f : 0x9ff7ff], 26, { s: 7, up: 2, l: .5, g: 0 }); C.wild.forEach(b => { if (b.position.distanceTo(p) < (C.gold ? 26 : 15)) b.pull = Math.max(b.pull || 0, .01); }); };
function pickBug() {
  const P = G.P.pos, r = G.regionAt(P.x, P.z), L = BUGS.filter(b => b.rare ? Math.random() < .09 : (b.at == null || b.at === r) && (!b.night || G.night > .5)); const w = L.flatMap(b => Array(b.at != null || b.night ? 3 : 1).fill(b)); return pick(w);
}
const bugShadow = new THREE.Vector3();
function tickCarry(dt) {
  const C = G.carry; if (!C) return; const o = C.o, P = G.P, p = P.pos; if (P.car || G.inZone || G.placing || G.mode !== 'play' || !G.placed.includes(o)) { G.dropCarry(); return; } C.cool -= dt;
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw), y = p.y + (P.float || 0) + .72 + Math.sin(P.who.ph) * .03; o.g.position.set(p.x + s * .62 - c * .34, y, p.z + c * .62 + s * .34); o.g.rotation.y = P.yaw;
  const z = bugShadow.copy(o.g.position); z.y += .4; const want = 8;
  if (C.wild.length < want && Math.random() < dt * 3) { const k = pickBug(), a = P.yaw + (Math.random() - .5) * 4, d = 9 + Math.random() * 12, x = p.x + Math.sin(a) * d, zz = p.z + Math.cos(a) * d, h = Math.max(heightAt(x, zz), waterAt(x, zz) ?? -9); const b = wildBug(k); b.k = k; b.home = [x, zz]; b.position.set(x, h + 1.4, zz); G.island.add(b); C.wild.push(b); }
  for (const b of C.wild.slice()) {
    G.animBug(b); const d = b.position.distanceTo(z); if (!b.pull && d < (C.gold ? 6 : 3.6)) b.pull = .01;
    if (b.pull) {
      b.pull += dt; const sp = 3 + b.pull * 12, dx = z.x - b.position.x, dy = z.y - b.position.y, dz = z.z - b.position.z, k = Math.min(1, sp * dt / Math.max(.01, d)); b.position.x += dx * k + Math.cos(b.pull * 14) * .05; b.position.y += dy * k; b.position.z += dz * k + Math.sin(b.pull * 14) * .05; if (d < 1) b.scale.setScalar(Math.max(.2, BUGS_SCALE * (b.k.s || 1) * d));
      if (d < .3 || b.pull > 3) { C.wild.splice(C.wild.indexOf(b), 1); G.island.remove(b); caught(b.k); } continue;
    }
    if (d > 30) { C.wild.splice(C.wild.indexOf(b), 1); G.island.remove(b); continue; }
    const t = G.t * .8 + b.ph, x = b.home[0] + Math.sin(t) * 1.8 + Math.sin(t * 2.7) * .5, zz = b.home[1] + Math.cos(t * .8) * 1.8; b.rotation.y = Math.atan2(x - b.position.x, zz - b.position.z); b.position.set(x, Math.max(heightAt(x, zz), waterAt(x, zz) ?? -9) + 1.3 + Math.sin(t * 2.2) * .35, zz);
  }
}
function caught(k) {
  const S = G.save, p = G.carry.o.g.position, first = !S.bugs[k.id]; S.bugs[k.id] = (S.bugs[k.id] || 0) + 1; G.sfx('zap'); G.puff(p.x, p.y + .5, p.z, [k.c, 0x9ff7ff], 9, { s: 2.5 }); const n = bugCount(), all = Object.values(S.bugs).reduce((a, b) => a + b, 0);
  if (first) { G.sfx('spark'); G.act1('cheer', 1); G.blipFace('wow', 3); let extra = ''; if (n === 4) { G.giveGift('brickjar'); extra = ' And a gift: a Bug Jar!'; } if (n === BUGS.length) { G.giveGift('goldzevo'); extra = ' You found them all! Here is a Golden Zevo!'; G.confetti(p.x, p.y + 1, p.z, 50); } G.say('Blip', `New bug! ${k.n}. ${n} of ${BUGS.length}.${extra}`, { quick: true, face: 'wow' }); G.ui.toast(`New bug! ${k.n}. ${n} of ${BUGS.length}.${extra}`, extra ? 5 : 3); } else G.ui.toast(`${k.n}! ${all} bugs caught`, 1.4);
  G.persist(); G.ui.refresh();
}

// ---------- My finds: bugs and sea friends ----------
const bugPic = b => `<svg class="bugpic" viewBox="0 0 24 24"><path d="M12 8C8 2 2 5 4 9s6 3 8 1M12 8c4-6 10-3 8 1s-6 3-8 1" fill="#dcefff" stroke="#8fb4d8"/><ellipse cx="12" cy="14" rx="4" ry="6" fill="${b.c}" stroke="#1a1626"/>${b.stripe ? `<path d="M8.500 13h7M8.500 16h7" stroke="${b.stripe}"/>` : ''}<circle cx="12" cy="7.500" r="2.200" fill="#1a1626" stroke="none"/></svg>`;
G.ui.finds = (tab = 'bugs') => {
  const S = G.save, sea = tab === 'sea', cave = tab === 'cave';
  if (cave) {
    const C = S.cave || { gems: [], fossils: [], paints: [], chests: [] }, n = C.gems.length + C.fossils.length + C.paints.length + C.chests.length, all = (typeof CAVEN !== 'undefined' ? CAVEN : 19);
    const row = (pic, name, on, where) => on ? `<div class="got"><i>${pic}</i><b>${name}</b><small>Found</small></div>` : `<div class="no"><i>❔</i><b>???</b><small>${where}</small></div>`;
    const s = G.ui.sheet(`<h2>My finds</h2><div class="tabs"><button data-a="tab" data-v="bugs">Bugs</button><button data-a="tab" data-v="sea">Under water</button><button data-a="tab" data-v="cave" class="sel">Cave</button></div><p style="margin-top:12px">${n} of ${all} cave finds. Walk into the cave at the foot of Signal Peak.</p><div class="finds">${row('💎', 'Glow crystals', C.gems.length >= 8, 'On cave walls')}${row('🦴', 'Fossils', C.fossils.length >= 4, 'Stuck in the rock')}${row('🖼️', 'Cave paintings', C.paints.length >= 3, 'On the old walls')}${row('🎁', 'Old chests', C.chests.length >= 4, 'Hidden in chambers')}</div>`, { cls: 'wide' });
    btns(s, { tab: v => G.ui.finds(v) }); return;
  }
  const L = sea ? SEA : BUGS, got = sea ? S.sea : S.bugs, n = L.filter(b => got[b.id]).length;
  const s = G.ui.sheet(`<h2>My finds</h2><div class="tabs"><button data-a="tab" data-v="bugs" class="${sea ? '' : 'sel'}">Bugs</button><button data-a="tab" data-v="sea" class="${sea ? 'sel' : ''}">Under water</button><button data-a="tab" data-v="cave">Cave</button></div><p style="margin-top:12px">${n} of ${L.length} found.${sea ? ' Dive in the pond to meet them. Tap one to hear about it.' : ' Pick up your Zevo to catch bugs.'}${sea ? ` Pearls: ${S.pearls.length} of ${PEARLN}.` : ''}</p><div class="finds">${L.map(b => { const on = got[b.id], pic = sea ? `<i>${b.pic}</i>` : bugPic(b); return on ? `<button class="got" data-a="hear" data-v="${b.id}">${pic}<b>${b.n}</b><small>${sea ? b.fact : `Caught ${on}`}</small></button>` : `<div class="no"><i>❔</i><b>???</b><small>${b.where}</small></div>`; }).join('')}</div>`, { cls: 'wide' });
  btns(s, { tab: v => G.ui.finds(v), hear: id => { const b = L.find(x => x.id === id); G.speak(sea ? `${b.n}. ${b.fact}` : `${b.n}. You caught ${got[id]}.`); } });
};

// ---------- What each gift does ----------
const near2 = (o, r) => Math.hypot(o.g.position.x - G.P.pos.x, o.g.position.z - G.P.pos.z) < r;
const topOf = (o, y) => [o.g.position.x, o.g.position.y + y, o.g.position.z];
const wrapTick = (id, fn) => { const D = GIFTS[id], mk = D.make; D.make = function (o) { const g = mk.call(this, o), t = g.userData.tick; fn.init?.(g, o || {}); g.userData.tick = dt => { if (!fn.tick(g, dt, o || {}, t)) t?.(dt); }; return g; }; };
const faceIt = o => { const p = G.P.pos; G.P.yaw = Math.atan2(o.g.position.x - p.x, o.g.position.z - p.z); };
const fanfare = () => [[4, 0], [4, .14], [4, .28], [7, .42], [5, .72], [7, .9]].forEach(([k, t]) => { tone(N[k], .3, 'sawtooth', t, .05); tone(N[k] / 2, .3, 'square', t, .03); });
// Hold a marshmallow over a fire until it is golden.
G.toastMallow = (x, y, z) => {
  if (G.mallow) return; const P = G.P, b = new Build(); b.cyl(.02, .025, 1.3, 5, '#8a5a3a', 0, 0, .55, { rx: Math.PI / 2 }); const g = new THREE.Group(); g.add(b.mesh()); const m = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .2, 12), new THREE.MeshLambertMaterial({ color: 0xffffff })); m.position.z = 1.2; m.rotation.x = Math.PI / 2; g.add(m); G.scene.add(g); P.yaw = Math.atan2(x - P.pos.x, z - P.pos.z); G.mallow = g; G.pose = 'hold'; G.lock = true; G.walkTo = null; G.ui.refresh(); G.ui.toast('Toasting...'); const c0 = new THREE.Color('#ffffff'), c1 = new THREE.Color('#d98a35'), a = P.yaw; g.position.set(P.pos.x + Math.sin(a) * .5, P.pos.y + .95, P.pos.z + Math.cos(a) * .5); g.rotation.y = a;
  G.tween(3.2, k => { m.material.color.lerpColors(c0, c1, k); m.rotation.z = k * 9; if (Math.random() < .2) G.puff(g.position.x + Math.sin(a) * 1.2, g.position.y + .2, g.position.z + Math.cos(a) * 1.2, 0xdddddd, 1, { s: .2, up: 1.4, g: -1, k: .5 }); }, k => k).then(() => { G.sfx('spark'); G.ui.toast('Golden! Yum!'); return G.tween(.6, k => { g.position.y = P.pos.y + .95 + k * .5; m.position.z = 1.2 - k * 1.0; m.scale.setScalar(Math.max(.01, 1 - k * .9)); }); }).then(() => { G.scene.remove(g); G.mallow = null; G.pose = null; G.lock = false; G.sfx('pop'); G.speak('Yum!'); P.who.feel('happy'); G.ui.refresh(); });
};
const WISHES = ['I wish for a hundred more bricks!', 'I wish for a flying Cybertruck!', 'I wish my friends come over to play!', 'I wish for pancakes!', 'I wish for a TV as big as the sky!', 'I wish for a sunny day!'];
const LIGHTSETS = [['Rainbow', (i, t) => [(t * .12 + i * .13) % 1, .95, .62]], ['Warm white', (i, t) => [.11, 1, .72 + Math.sin(t * 2 + i) * .06]], ['Red, white and blue', i => [[0, 1, .55], [0, 0, 1], [.62, 1, .6]][i % 3]], ['Chase', (i, t) => [.55, 1, Math.floor(t * 8) % 9 === i ? .8 : .2]], ['Disco', (i, t) => [hash2(i, Math.floor(t * 4)), 1, .6]]];
const STATUES = ['cheer', 'wave', 'star', 'salute', 'shout', 'five'];

G.initDetails = () => { G.ticks.push(tickCarry); G.ticks.push(tickSteps); initSteps(); };
// Set up once, before any gift is built.
(() => {
  const U1 = (id, label, icon, act) => { GIFTS[id].use = { label, icon, act }; };
  // Zevo: pick it up and catch bugs. On the ground it still zaps one now and then.
  GIFTS.zevo.say = 'Pick it up and catch bugs with it!'; U1('zevo', 'Pick it up', 'hand', o => G.holdZevo(o));
  wrapTick('zevo', { tick(g, dt, o, t) { if (G.carry?.o.g === g) return true; t(dt); g.z = (g.z ?? 4) - dt; const b = g.bugs[(g.zi || 0) % g.bugs.length]; if (g.z < 0) { const k = -g.z / .8; b.position.lerp(new THREE.Vector3(0, .8, .25), Math.min(1, k)); if (k >= 1) { const s = g.scale.x, p = g.position; if (G.P && G.P.pos.distanceTo(p) < 12) { G.sfx('zap'); G.puff(p.x, p.y + .8 * s, p.z, [0x5b8cff, 0xffffff], 8, { s: 2 }); } b.ph += 2; b.scale.setScalar(.01); b.grow = 1; g.z = 4 + Math.random() * 6; g.zi = (g.zi || 0) + 1; } } g.bugs.forEach(q => { if (q.grow) { const s = Math.min(.8, q.scale.x + dt * .5); q.scale.setScalar(s); if (s >= .8) q.grow = 0; } }); g.userData.glow.scale.setScalar(1 + Math.sin(G.t * 3) * .015); return true; } });
  GIFTS.goldzevo = { name: 'Golden Zevo', pic: '🏆', r: .8, tier: 0, say: 'It pulls in bugs from far, far away!', make() { const g = GIFTS.zevo.make(); g.traverse(m => { const c = m.geometry?.attributes.color; if (!c || m === g.userData.glow || m.parent !== g) return; for (let i = 0; i < c.count; i++) if (c.getX(i) > .4) c.setXYZ(i, c.getX(i), c.getY(i) * .55, c.getZ(i) * .06); }); return g; }, col: { r: .45, h: 1.6 }, use: GIFTS.zevo.use };
  GIFTS.brickjar = { name: 'Bug Jar', pic: '🫙', r: .8, tier: 0, say: 'See the bugs you caught. Tap it to open your bug book.', make() { const g = new THREE.Group(), b = new Build(); b.cyl(.55, .6, .5, 14, '#8a5a3a', 0, .25, 0).cyl(.36, .36, .14, 14, '#ffc21f', 0, 1.62, 0); g.add(b.mesh()); const m = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, 1.05, 16), new THREE.MeshPhongMaterial({ color: 0xd8f3ff, transparent: true, opacity: .32, shininess: 90 })); m.position.y = 1.03; m.renderOrder = 2; g.add(m); const have = BUGS.filter(k => G.save.bugs[k.id]); g.bs = (have.length ? have : BUGS.slice(0, 3)).slice(0, 8).map((k, i) => { const f = wildBug(k); f.scale.multiplyScalar(.28); f.ph = i * 1.3; g.add(f); return f; }); g.userData.tick = () => g.bs.forEach((f, i) => { const a = G.t * (.8 + i * .1) + f.ph; f.position.set(Math.cos(a) * .25, .72 + (i % 4) * .19 + Math.sin(a * 2) * .04, Math.sin(a * 1.2) * .25); f.rotation.y = -a; G.animBug(f); }); return g; }, col: { r: .6, h: 1.7 }, use: { label: 'Look inside', icon: 'bug', act: () => G.ui.finds('bugs') } };

  // Garage: the door opens by itself, and it washes cars.
  wrapTick('garage', { init(g) { const b = new Build(); for (let i = 0; i < 6; i++) b.rbox(6.3, .49, .12, .03, i % 2 ? '#dfe4ee' : '#ffffff', 0, -.25 - i * .5, 0); g.door = b.mesh(G.mats.see); g.door.position.set(0, 3.05, 3.5); g.add(g.door); g.k = 0; }, tick(g, dt) { const p = G.P?.pos, on = p && Math.hypot(p.x - g.position.x, p.z - g.position.z) < 11 || g.wash > 0; if (on !== g.on) { g.on = on; if (p && Math.hypot(p.x - g.position.x, p.z - g.position.z) < 14) G.sfx('door'); } g.k = damp(g.k, on ? 1 : 0, 4, dt); g.door.scale.y = Math.max(.06, 1 - g.k); if (g.wash > 0) { g.wash -= dt; const c = g.car.g.position; for (let i = 0; i < 2; i++) G.puff(c.x + (Math.random() - .5) * 2.6, c.y + 1 + Math.random(), c.z + (Math.random() - .5) * 4.4, [0xffffff, 0xaeeeff, 0xffd6ee], 1, { s: .6, up: 1, l: 1.1, g: 1, k: 1.6 }); if (Math.random() < dt * 5) G.sfx('soft'); if (g.wash <= 0) { G.sfx('win'); G.confetti(c.x, c.y + 2, c.z, 30); G.say('Blip', `Your ${g.car.d.name} is so shiny!`, { quick: true, face: 'joy' }); } } } });
  U1('garage', 'Wash a car', 'broom', o => { const c = G.placed.find(q => q.d.car && q.g.position.distanceTo(o.g.position) < 5); if (!c) { G.sfx('wrong'); G.ui.toast('Park a car inside first'); return; } if (o.g.wash > 0) return; o.g.car = c; o.g.wash = 3.6; hiss(3.4, .12, 1600); });
  // Castle trumpets
  U1('castle', 'Trumpets', 'ear', o => { G.act1('salute', 1.6); fanfare(); const p = o.g.position, a = o.g.rotation.y; for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) G.confetti(p.x + x * Math.cos(a) + z * Math.sin(a), p.y + 5.4, p.z - x * Math.sin(a) + z * Math.cos(a), 16); });
  // Trampoline tricks
  U1('trampoline', 'Do a flip', 'turn', o => { const P = G.P, [x, y, z] = topOf(o, .45); G.walkTo = null; P.pos.set(x, y, z); P.sp = 0; P.vy = 15.5; P.ground = false; P.jumpT = G.t; P.flip = { t: G.t, n: (P.flip?.n ?? -1) + 1, s: 1.25 }; G.sfx('boing'); });
  U1('fire', 'Marshmallow', 'hand', o => G.toastMallow(o.g.position.x, o.g.position.y, o.g.position.z));
  U1('lights', 'Change colors', 'paint', o => { o.gift.mode = ((o.gift.mode || 0) + 1) % LIGHTSETS.length; G.sfx('click'); G.ui.toast(LIGHTSETS[o.gift.mode][0]); G.persist(); });
  wrapTick('lights', { tick(g, dt, o) { const f = LIGHTSETS[o.mode || 0][1]; g.bulbs.forEach((m, i) => { const c = f(i, G.t); m.material.color.setHSL(c[0], c[1], c[2]); }); return true; } });
  // A coin, a splash, a wish, and sometimes a rainbow
  U1('fountain', 'Make a wish', 'star', o => { if (o.busy) return; o.busy = true; faceIt(o); G.act1('toss', .7); const b = new Build(); b.cyl(.14, .14, .04, 12, '#ffd23f', 0, 0, 0); const c = b.mesh(), P = G.P.pos.clone(), [x, y, z] = topOf(o, .6), s = Math.sin(G.P.yaw) * -1.2, k0 = Math.cos(G.P.yaw) * -1.2; G.scene.add(c); G.sfx('jump'); G.tween(.8, k => { c.position.set(lerp(P.x, x + s, k), lerp(P.y + 1.3, y, k) + Math.sin(k * Math.PI) * 2, lerp(P.z, z + k0, k)); c.rotation.x = k * 16; }, k => k).then(() => { G.scene.remove(c); G.sfx('splash'); G.puff(x + s, y, z + k0, [0xaeeeff, 0xffffff], 20, { up: 5 }); const w = pick(WISHES); G.ui.bubble(w, () => G.screenPos(G.P.pos.x, G.P.pos.y + 2.2, G.P.pos.z)); G.speak(w); G.later(3.6, () => { G.ui.bubble(null); o.busy = false; }); if (G.night < .5 && Math.random() < .5) { G.wx.bow = 40; G.later(3.8, () => G.say('Blip', 'Look up! A rainbow!', { quick: true, face: 'wow' })); } }); });
  U1('bricks', 'Knock down', 'hand', o => { if (o.g.boom) return; faceIt(o); G.act1('toss', .5); o.g.kick = 1; });
  // Rainbow tree drops colors
  U1('tree', 'Shake it', 'hand', o => { faceIt(o); G.act1('reach', .9); G.sfx('step'); hiss(.5, .1, 3000); const g = o.g; G.tween(.9, k => { g.rotation.z = Math.sin(k * 26) * .05 * (1 - k); }, k => k); const [x, y, z] = topOf(o, 3.6); for (const c of [0xff5a6a, 0xff9f43, 0xffd84a, 0x4fcf6a, 0x3f9bff, 0x9b6bff]) G.puff(x + (Math.random() - .5) * 2, y, z + (Math.random() - .5) * 2, c, 7, { s: 2, up: 1.5, g: 2.4, l: 2.2, k: 1.3 }); });
  // The statue copies a new pose each time, and Yo does it too
  U1('statue', 'New pose', 'star', o => { const n = STATUES[(STATUES.indexOf(o.gift.pose || 'cheer') + 1) % STATUES.length]; o.gift.pose = n; const p = o.g.yo; p.pose = n; G.tween(.5, () => { p.ph = .8; G.animPerson(p, G.dt); }); G.P.yaw = G.camYaw; G.act1(n, 1.8); G.sfx('spark'); const [x, y, z] = topOf(o, 2); G.puff(x, y, z, [0xffd23f, 0xffffff], 12, { s: 3 }); G.persist(); });
  U1('flag', 'Raise the flag', 'up', o => { if (o.busy) return; o.busy = true; const m = o.g.children[1]; G.pose = 'salute'; faceIt(o); G.tween(.5, k => m.position.y = 4.2 - k * 2.8).then(() => { [0, 2, 4, 5, 4, 7].forEach((k, i) => tone(N[k], .42, 'triangle', i * .3, .12)); return G.tween(2, k => m.position.y = 1.4 + k * 2.8); }).then(() => { o.busy = false; if (G.pose === 'salute') G.pose = null; const [x, y, z] = topOf(o, 4.6); G.confetti(x, y, z, 18); }); });
  U1('aquarium', 'Feed the fish', 'fish', o => { faceIt(o); G.act1('reach', 1.2); o.g.feed = 5; G.sfx('soft'); });
  wrapTick('aquarium', { tick(g, dt, o, t) { t(dt); if (!(g.feed > 0)) { g.fk = 0; return true; } g.feed -= dt; g.fk = damp(g.fk || 0, g.feed > .6 ? 1 : 0, 3, dt); g.fs.forEach((m, i) => { m.position.lerp(new THREE.Vector3(m.position.x * .5, 1.72 + Math.sin(G.t * 6 + i) * .06, m.position.z), g.fk); }); const p = g.position; if (Math.random() < dt * 14) G.puff(p.x + (Math.random() - .5) * 1.4, p.y + 2.3, p.z, [0xff8a2a, 0xe8313a], 1, { s: .1, up: 0, g: .9, l: .8, k: .5 }); return true; } });
  U1('charger', 'Charge a car', 'bolt', o => { const c = G.placed.find(q => q.d.car && q.g.position.distanceTo(o.g.position) < 7); if (!c) { G.sfx('wrong'); G.ui.toast('Park a car next to it first'); return; } const a = o.g.position, b = c.g.position; for (let i = 0; i < 7; i++) G.later(i * .22, () => { tone(300 + i * 90, .18, 'sine', 0, .09); const k = i / 6; G.puff(lerp(a.x, b.x, k), lerp(a.y + 1.8, b.y + 1.4, k), lerp(a.z, b.z, k), [0xffe23d, 0x9ff7ff], 9, { s: 2 }); }); G.later(1.7, () => { G.sfx('honk'); G.ui.toast(`${c.d.name}: 100%`); c.charged = G.t + 60; }); });
  // The rocket takes him along
  const blast = GIFTS.rocket.use.act; U1('rocket', 'Blast off', 'up', o => { if (o.g.fly) return; G.lock = true; G.walkTo = null; G.ui.refresh(); ['3', '2', '1'].forEach((n, i) => G.later(i * .8, () => { G.ui.toast(n, .7); G.speak(n); tone(440, .2, 'square', 0, .05); })); G.later(2.4, () => { G.ui.toast('Blast off!'); G.speak('Blast off!'); blast(o); G.lock = false; G.ui.refresh(); }); G.later(3.6, () => { if (near2(o, 7) && !G.P.car && G.mode === 'play' && !G.lock) G.flyUp(44); }); });
  // The puppy: pet him, then throw a ball for him
  const pet = GIFTS.puppy.use.act; U1('puppy', o => o.g.turn % 2 ? 'Throw ball' : 'Pet', 'heart', o => { const g = o.g; if (g.fetch) return; g.turn = (g.turn || 0) + 1; if (g.turn % 2) { pet(o); G.later(.1, () => G.ui.refresh()); return; } const P = G.P.pos, a = G.camYaw + Math.PI; let d = 11, x, z; do { x = P.x + Math.sin(a) * d; z = P.z + Math.cos(a) * d; d -= 2; } while (d > 2 && waterAt(x, z) != null); const m = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 8), new THREE.MeshLambertMaterial({ color: 0xc8f03c })); G.island.add(m); g.fetch = { m, a: P.clone(), x, z, t: 0, st: 0 }; G.P.yaw = a; G.act1('toss', .5); G.sfx('jump'); G.ui.refresh(); });
  wrapTick('puppy', { tick(g, dt) {
    const F = g.fetch; if (!F) return false; F.t += dt; const p = g.position, k = Math.min(1, F.t / 1), y = G.floorAt(F.x, F.z, F.a.y + 3); if (F.st < 2) F.m.position.set(lerp(F.a.x, F.x, k), lerp(F.a.y + 1.4, y + .17, k) + Math.sin(k * Math.PI) * 3, lerp(F.a.z, F.z, k)); const tg = F.st < 2 ? [F.x, F.z] : [G.P.pos.x, G.P.pos.z], dx = tg[0] - p.x, dz = tg[1] - p.z, d = Math.hypot(dx, dz);
    if (F.t > 14 || G.inZone) { G.island.remove(F.m); g.fetch = null; return true; } const stop = F.st < 2 ? .5 : 1.6; if (d > stop && F.t > .3) { p.x += dx / d * 9.5 * dt; p.z += dz / d * 9.5 * dt; g.rotation.y += angDiff(g.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 9); g.ph += 9.5 * dt * 2.6; g.legs.forEach((l, i) => l.rotation.x = Math.sin(g.ph + (i % 3 ? Math.PI : 0)) * .7); g.body.position.y = Math.abs(Math.sin(g.ph)) * .09; } else if (F.st < 2 && F.t > 1) { F.st = 2; G.sfx('bark'); } else if (F.st === 2 && d <= stop) { G.island.remove(F.m); g.fetch = null; g.hop = 1.3; G.sfx('right'); G.puff(p.x, p.y + 1.4, p.z, [0xff5a8a, 0xffb3d1], 10, { up: 3 }); G.ui.toast('Good boy!'); G.ui.refresh(); return true; } p.y = damp(p.y, G.floorAt(p.x, p.z, p.y + 1.2), 14, dt); if (F.st === 2) F.m.position.set(p.x + Math.sin(g.rotation.y) * .85, p.y + .8, p.z + Math.cos(g.rotation.y) * .85); g.tail.rotation.z = Math.sin(G.t * 15) * .5; return true; } });
})();

// ---------- Small touches everywhere ----------
// Footprints in sand and snow, splashes in shallow water, and leaves when he bumps a tree.
let steps; const STEPN = 70;
function initSteps() { const g = new THREE.CircleGeometry(.13, 10); g.scale(1, 1.7, 1); g.rotateX(-Math.PI / 2); steps = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x5a4520, transparent: true, opacity: .26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), STEPN); steps.frustumCulled = false; steps.L = []; steps.i = 0; const M = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < STEPN; i++) steps.setMatrixAt(i, M); G.island.add(steps); }
const _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _sp = new THREE.Vector3(), _ss = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0), _sn = new THREE.Vector3(), _sy = new THREE.Quaternion();
G.onStep = (p, fl, left) => {
  if (G.inZone || !steps) return; const h = heightAt(p.x, p.z); if (Math.abs(fl - h) > .05) return; if (h < .35) { G.puff(p.x, .1, p.z, [0xffffff, 0xaeeeff], 4, { s: 1.4, up: 2.4 }); return; } const snow = h > 24, sand = G.regionAt(p.x, p.z) === 1 || h < 1.7; if ((!snow && !sand) || roadDist(p.x, p.z) < ROADW + 1) return;
  const a = G.P.yaw, s = left ? .15 : -.15, x = p.x + Math.cos(a) * s, z = p.z - Math.sin(a) * s; _sn.set(heightAt(x - .5, z) - heightAt(x + .5, z), 1, heightAt(x, z - .5) - heightAt(x, z + .5)).normalize(); _sq.setFromUnitVectors(_up, _sn).multiply(_sy.setFromAxisAngle(_up, a)); const i = steps.i = (steps.i + 1) % STEPN; steps.L[i] = { x, z, y: heightAt(x, z) + .035, q: _sq.clone(), t: G.t }; steps.setMatrixAt(i, _sm.compose(_sp.set(x, steps.L[i].y, z), _sq, _ss)); steps.instanceMatrix.needsUpdate = true;
};
function tickSteps() { if (!steps.L.length || Math.floor(G.t * 4) === steps.q) return; steps.q = Math.floor(G.t * 4); steps.L.forEach((f, i) => { if (!f) return; const k = clamp((26 - (G.t - f.t)) / 6, 0, 1); if (k < 1) { steps.setMatrixAt(i, _sm.compose(_sp.set(f.x, f.y, f.z), f.q, _sn.set(k, 1, k))); steps.instanceMatrix.needsUpdate = true; if (k <= 0) steps.L[i] = null; } }); }
const LEAF = { oak: [0x4fae45, 0x74cc55], pine: [0x2f8a55, 0x46ab66], snowpine: [0xffffff, 0xeaf4ff], palm: [0x3fae5a, 0x55c267], cactus: [0xff7fb0, 0x5aab66] };
G.onBump = (c, p) => { if (!c.tree || !LEAF[c.tree] || G.P.sp < 4 || G.t - (c.bt || -9) < 2) return; c.bt = G.t; hiss(.35, .1, 2600); const h = c.y1 - 1; G.puff(c.x, h, c.z, LEAF[c.tree], 14, { s: 2.6, up: .8, g: 2.2, l: 2, k: 1.2 }); };
// Trampoline flips: front flip, spin, star.
G.afterPose = (P, w) => {
  if (G.carry) w.r.armR.rotation.x = -1.3; const F = P.flip; if (!F) return; const k = (G.t - F.t) / F.s; if (k >= 1 || P.ground && k > .15 || P.glide || P.swim || P.car) { P.flip = null; return; } if (P.vy === 0) return;
  const e = k * k * (3 - 2 * k), n = F.n % 3, a = e * Math.PI * 2, g = w.g; if (n === 1) { g.rotation.y = P.yaw + a * 2; return; } const s = n === 2 ? -1 : 1; g.rotation.order = 'YXZ'; g.rotation.x = a * s; g.position.y += .95 - .95 * Math.cos(a); g.position.x -= .95 * Math.sin(a * s) * Math.sin(P.yaw); g.position.z -= .95 * Math.sin(a * s) * Math.cos(P.yaw);
};
