// The Quest Zone, the quest games, and the part that makes quests easier or harder.
'use strict';
const ZX = 3000; // the Quest Zone sits far away from the island

// ---------- Easier or harder ----------
// Each skill has a level (1-5) and how much Blip helps (3 = shows the answer, 0 = no help).
G.skill = id => G.save.skills[id] || (G.save.skills[id] = { lv: 1, help: 2, run: 0, streak: 0, lock: false, log: [] });
// Called after every turn. ok = right on the first try. helped = Blip had to give a hint.
G.scoreTurn = (id, ok, helped) => {
  const s = G.skill(id); if (ok && (!helped || s.help === 3)) { s.run = Math.max(0, s.run) + 1; s.streak++; } else if (ok) { s.run = Math.min(s.run, 1); s.streak = 0; } else { s.run = Math.min(0, s.run) - 1; s.streak = 0; }
  if (s.lock) { s.run = 0; return; }
  if (s.run >= (s.streak > 4 ? 2 : 3)) { s.run = 0; if (s.help > 0) s.help--; else if (s.lv < 5) { s.lv++; s.help = 1; } }
  else if (s.run <= -2) { s.run = 0; if (s.help < 3) s.help++; else if (s.lv > 1) { s.lv--; s.help = 2; } }
};
const HINT = { 0: [14, 24], 1: [7, 13], 2: [3.5, 6], 3: [.2, .9] }; // seconds until a small hint, then a big hint

class Break extends Error { }
class Quest {
  constructor(def) { this.def = def; this.g = new THREE.Group(); this.g.position.x = ZX; G.scene.add(this.g); this.off = false; this.stop = new Promise((_, rej) => { this.quit = () => { this.off = true; rej(new Break()); }; }); this.stop.catch(() => { }); this.ticks = []; this.tms = []; }
  guard(p) { return Promise.race([p, this.stop]); }
  wait(s) { return this.guard(wait(s)); }
  say(text, who) { return this.guard(G.questSay(text, who)); }
  add(o, x = 0, y = 0, z = 0, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; this.g.add(o); return o; }
  person(o, x, z, ry = 0, y = 0) { const p = G.makePerson(o); this.add(p.g, x, y, z, ry); this.ticks.push(dt => G.animPerson(p, dt)); return p; }
  // Ask something and start the hint clock. hint(1) is a nudge, hint(2) shows the answer.
  async ask(text, hint) { this.hintFn = hint; this.clearHint(); this.lastAsk = text; const said = G.questSay(text); this.guard(said).then(() => { if (this.lastAsk === text && !this.off) this.armHint(); }).catch(() => { }); }
  armHint() { this.clearHint(); if (!this.hintFn) return; const [a, b] = HINT[G.skill(this.kind).help]; const calm = G.save.set.calm ? 1.4 : 1; this.tms = [G.later(a * calm, () => { this.helped = true; this.hintFn?.(1); }), G.later(b * calm, () => { this.helped = true; this.hintFn?.(2); })]; }
  clearHint() { this.tms.forEach(G.cancel); this.tms = []; }
  endAsk() { this.clearHint(); this.hintFn = null; this.lastAsk = null; }
  mistake(text) { this.wrongs++; G.sfx('wrong'); G.blipFace('sad', .8); const f = this.hintFn; G.questSay(text || pick(RETRY)).then(() => { if (!this.off && this.hintFn === f && f) { this.helped = true; f(this.wrongs > 1 ? 2 : 1); this.armHint(); } }); }
  right(x, y, z) { G.sfx('right'); if (y != null) G.confetti(ZX + x, y, z, 14); }
  end() { this.clearHint(); G.scene.remove(this.g); this.g.traverse(o => { if (o.geometry && o.isMesh) o.geometry.dispose(); }); G.tvs = G.tvs.filter(s => !this.owns(s.m)); G.onStageTap = null; }
  owns(o) { while (o) { if (o === this.g) return true; o = o.parent; } return false; }
}

// Runs one quest from start to finish. Returns true if finished, false if he took a break.
G.playQuest = async def => {
  const q = G.quest = new Quest(def), parts = def.mix || Array(def.turns || 5).fill(def.kind || def.id); G.mode = 'quest'; G.lock = true; G.zoneHub.visible = false; G.P.who.g.visible = true; G.pose = null; G.stageYo = null;
  const res = {}; let ok = 0, lastKind = null, K = null; G.ui.questOn(def, parts.length); G.zoneLook = def.look;
  try {
    for (let i = 0; i < parts.length; i++) {
      const kind = parts[i]; q.kind = kind; q.turn = i;
      if (kind !== lastKind) { if (lastKind) { await q.wait(.3); await G.ui.fade(true); q.g.clear(); q.ticks = []; G.ui.cards(null); G.ui.big(null); } K = KINDS[kind]; lastKind = kind; q.data = {}; G.zoneLook = K.look; buildStage(q, K.look); K.setup(q); await G.ui.fade(false); if (i === 0 && def.how) await q.say(def.how); else if (def.mix) await q.say((QUESTS.find(x => x.id === kind) || {}).how || ''); }
      q.wrongs = 0; q.helped = false; const s = G.skill(kind); await K.turn(q, s.lv, s); q.endAsk();
      const good = q.wrongs === 0; res[kind] = res[kind] || { n: 0, ok: 0, solo: 0, lv: s.lv }; res[kind].n++; if (good) { res[kind].ok++; ok++; if (!q.helped) res[kind].solo++; } G.scoreTurn(kind, good, q.helped); res[kind].lv = s.lv; res[kind].help = s.help;
      await q.guard(G.ui.bar(i)); G.blipFace('joy', 1.2); if (i < parts.length - 1) G.questSay(good ? pick(PRAISE) : 'There it is!'); await q.wait(i < parts.length - 1 ? 1.0 : .4); K.reset?.(q);
    }
    await K.finish?.(q); G.sfx('win'); for (let i = 0; i < 4; i++) G.confetti(ZX + (i - 1.5) * 1.6, 2.6, 1, 22);
    const day = new Date(), ds = day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0') + '-' + String(day.getDate()).padStart(2, '0'); for (const k in res) { const L = G.skill(k).log; L.push({ d: ds, ...res[k] }); if (L.length > 40) L.shift(); } G.persist();
    await q.wait(1.6); return true;
  } catch (e) { if (!(e instanceof Break)) { console.error(e); } return false; }
  finally { q.over = true; G.ui.cards(null); G.ui.big(null); G.ui.strip(null); G.ui.questOff(); G.hush(); G.pose = null; await G.ui.fade(true); q.end(); G.quest = null; G.stageYo = null; G.zoneHub.visible = true; G.zoneLook = HUBLOOK; }
};
// Words on the quest card, read out loud.
G.questSay = (text, who) => { G.ui.ask(text, who); return G.speak(text); };

// ---------- Stage scenery ----------
const HUBLOOK = { top: '#1a1f6e', hor: '#4a5be0', stars: 1, amb: 2.2, power: 2.4 };
function buildStage(q, L) {
  const b = new Build(); b.cyl(8.5, 7.6, 1, 32, L.floor, 0, -.5, 0).cyl(7.6, 5, 2, 24, L.side || '#5a4a8c', 0, -2, 0).cyl(5, 1.5, 3, 16, L.side || '#5a4a8c', 0, -4.4, 0); const r = rng(q.kind.length * 77);
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 14 + r() * 16, s = .6 + r() * 2; b.rbox(s, s, s, s * .14, pick([L.floor, L.side || '#5a4a8c', '#7f8cff']), Math.cos(a) * d, -5 + r() * 12, -Math.abs(Math.sin(a) * d) - 4, { rx: r(), ry: r() * 3 }); }
  L.deco?.(b, r); const m = b.mesh(G.mats.solid); q.g.add(m);
}
const trees = (b, r, n, f) => { for (let i = 0; i < n; i++) { const a = Math.PI + (i + .5) / n * Math.PI, d = 6.6 + r() * .8; f(b, Math.cos(a) * d, Math.sin(a) * d, .8 + r() * .5); } };
const pineAt = (b, x, z, s) => b.cyl(.15 * s, .2 * s, 1 * s, 6, '#7a4f35', x, .5 * s, z).cone(1.1 * s, 1.7 * s, 7, '#2f8a55', x, 1.7 * s, z).cone(.8 * s, 1.5 * s, 7, '#46ab66', x, 2.7 * s, z);
const palmAt = (b, x, z, s) => { b.cyl(.12 * s, .18 * s, 2.6 * s, 6, '#b98a57', x, 1.3 * s, z); for (let i = 0; i < 6; i++) b.box(1.3 * s, .06, .4 * s, i % 2 ? '#3fae5a' : '#55c267', x + Math.cos(i * 1.047) * .6 * s, 2.6 * s, z + Math.sin(i * 1.047) * .6 * s, { ry: -i * 1.047, rz: -.25, order: 'YXZ' }); };
const rockAt = (b, x, z, s) => b.ball(1 * s, 0, '#d17a4c', x, .4 * s, z, { sy: 1.4 }).ball(.6 * s, 0, '#e08e5b', x + .8 * s, .2, z + .3);
const snowAt = (b, x, z, s) => { pineAt(b, x, z, s); b.cone(.7 * s, .7 * s, 7, '#fff', x, 3.2 * s, z); };
const yoAt = (q, x, z, ry, pose = 'idle', y = 0) => { G.stageYo = { x: ZX + x, y, z, ry, pose }; };

// ---------- The quest games ----------
const KINDS = {
  // 1. Wait while bugs gather around the Zevo, then catch them.
  watch: {
    look: { top: '#0d1445', hor: '#34489a', stars: 1, floor: '#3f8a55', side: '#6b4d3a', amb: 1.7, power: 1.4, sun: '#a9c0ff', deco: (b, r) => trees(b, r, 6, pineAt) },
    setup(q) { const d = q.data, st = new Build(); st.cyl(1.1, 1.25, .8, 12, '#8b5a3c', 0, .4, 0).cyl(1, 1, .04, 12, '#d9a877', 0, .82, 0); q.g.add(st.mesh()); d.z = q.add(G.makeZevo(2.1), 0, .8, 0); d.halo = new THREE.Mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshBasicMaterial({ color: 0x5b8cff, transparent: true, opacity: .25, depthWrite: false })); d.halo.rotation.x = -Math.PI / 2; q.add(d.halo, 0, .03, .3); d.halo.rotation.x = -Math.PI / 2; d.bugs = []; d.k = 0; q.person({ skin: SKINS[3], hair: HAIRC[0], shirt: '#ff7fb0', style: 2 }, 2.5, .6, -.5).pose = 'idle'; yoAt(q, -2.4, 1, .5);
      q.ticks.push(dt => { d.bugs.forEach((b, i) => { const R = lerp(5.6, 1.15 + (i % 3) * .28, clamp(d.k - (i % 5) * .02, 0, 1)) + (b.scare || 0), a = b.ph + G.t * (.7 + (i % 4) * .16) * (i % 2 ? 1 : -1); if (b.suck) { b.suck += dt * 2.4; b.position.lerp(d.z.position.clone().setY(2.3), Math.min(1, b.suck * .25)); b.scale.setScalar(Math.max(.01, 1.7 * (1 - b.suck))); } else { b.scare = damp(b.scare || 0, 0, 1.6, dt); b.position.set(Math.cos(a) * R, 1.9 + Math.sin(a * 2 + i) * .55, Math.sin(a) * R * .75 + .3); b.rotation.y = -a + (i % 2 ? 0 : Math.PI); } G.animBug(b); }); d.halo.material.color.set(d.light || '#5b8cff'); d.halo.material.opacity = .22 + Math.sin(G.t * 3) * .05 + (d.light ? .25 : 0); d.halo.scale.setScalar(.6 + d.k * .5); });
      G.frameStage(ZX, 1.7, 0, 8, 5.4, { tilt: .2, low: [225, 30] }); },
    async turn(q, lv) {
      const d = q.data; d.bugs.forEach(b => q.g.remove(b)); d.bugs = []; d.k = 0; d.light = null; const n = 6 + q.turn * 2, cs = ['#3a2f55', '#2b5c46', '#7a3b3b', '#c77a1a']; for (let i = 0; i < n; i++) { const b = G.makeBug(cs[i % 4]); b.scale.setScalar(1.7); b.ph = i * 1.9; q.g.add(b); d.bugs.push(b); }
      const T = LEVELS.watch[lv - 1] * (.9 + Math.random() * .25), showRing = lv <= 2; let el0 = 0, open = false, done; const fin = new Promise(r => done = r);
      G.ui.big({ label: 'Wait', color: 'wait', ring: showRing ? 0 : null }, () => { if (done.used) return; if (open) { done.used = 1; done(); } else { q.wrongs++; G.sfx('wrong'); d.bugs.forEach(b => b.scare = 2.2); el0 = Math.max(0, el0 - T * .4); G.questSay(pick(['Too soon. Let the bugs come back.', 'Not yet. Hands still.', 'Wait for green.'])); } });
      G.questSay(q.turn === 0 ? 'Hands still. Wait for green.' : pick(['Wait for it.', 'Hands still.', 'Let them come close.'])); let trick = lv >= 4 ? T * (.35 + Math.random() * .25) : 1e9;
      const tick = dt => { if (open) return; el0 += dt; d.k = clamp(el0 / T, 0, 1); if (showRing) G.ui.bigRing(d.k); if (el0 > trick && el0 < trick + 1.3) { d.light = '#ff9a3d'; G.ui.big({ label: 'Wait', color: 'trick' }); } else if (el0 >= trick + 1.3 && trick < 1e8) { trick = 1e9; d.light = null; G.ui.big({ label: 'Wait', color: 'wait' }); }
        if (el0 >= T) { open = true; d.light = '#3dff8a'; G.ui.big({ label: 'Catch!', color: 'go' }); G.sfx('spark'); q.hintFn = l => { if (l === 2) G.questSay('It is green! Tap Catch.'); G.ui.bigPulse(true); }; q.armHint(); } }; q.ticks.push(tick);
      try { await q.guard(fin); } finally { q.ticks.splice(q.ticks.indexOf(tick), 1); } q.endAsk(); G.ui.big(null); G.ui.bigPulse(false); G.sfx('zap'); d.bugs.forEach(b => b.suck = .01); G.puff(ZX, 2.4, .4, [0x5b8cff, 0xffffff], 20, { s: 3 }); q.right(); await q.wait(.6); d.light = null;
    },
  },

  // 2. Step on the pads in the order he hears.
  signal: {
    look: { top: '#2f7fd8', hor: '#ffe2ae', stars: 0, floor: '#fbe3a4', side: '#c9a86a', amb: 2, power: 2.8, deco: (b, r) => trees(b, r, 5, palmAt) },
    setup(q) { const d = q.data; d.sig = q.add(G.makeSignal(3.6), 0, 0, -4.6); q.person({ skin: SKINS[1], hair: HAIRC[3], shirt: '#1fb8b8', style: 4 }, 3.6, -4.6, -.5); G.frameStage(ZX, .6, -.4, 9.4, 7.4, { tilt: .82, low: [90, 84] }); d.pads = []; yoAt(q, 0, 1.2, Math.PI); },
    async turn(q, lv) {
      const d = q.data, L = LEVELS.signal[lv - 1]; d.pads.forEach(p => q.g.remove(p.g)); const set = shuffle(PADS).slice(0, L.pads); d.pads = set.map((p, i) => { const a = -Math.PI * .5 + (i - (L.pads - 1) / 2) * (Math.PI * 1.35 / Math.max(3, L.pads)), g = makePadShape(p); q.add(g, Math.sin(a + Math.PI / 2) * 3.4, .06, -Math.cos(a + Math.PI / 2) * 2.7 + .2); return { p, g, i }; });
      const seq = shuffle(d.pads).slice(0, L.n), name = p => p.p[1] + ' ' + p.p[0]; let at = 0; yoAt(q, 0, 1.2, Math.PI); d.yo = { x: 0, z: 1.2 };
      let text = seq.length === 1 ? `Tap the ${name(seq[0])}.` : 'Tap the ' + seq.map(name).join(', then the ') + '.'; if (lv >= 5 && Math.random() < .5) { const [a, b, ...r] = seq; text = `Before you tap the ${name(b)}, tap the ${name(a)}. ` + (r.length ? 'Then tap the ' + r.map(name).join(', then the ') + '.' : ''); }
      G.ui.strip(seq.map(s => ({ svg: shapeSVG(s.p) })), 0); if (lv >= 3) G.later(3.5 + lv, () => { if (G.quest === q && !d.showStrip) G.ui.stripHide(true); });
      let busy = true, done; const fin = new Promise(r => done = r), glow = i => d.pads.forEach(p => p.g.glow.visible = p === i);
      const hint = l => { if (l === 1) { G.ui.stripHide(false); if (q.wrongs || at) G.questSay(`Next is the ${name(seq[at])}.`); else G.speak(text); } else { glow(seq[at]); G.blipPoint(ZX + seq[at].g.position.x, 1.6, seq[at].g.position.z); } };
      G.onStageTap = (x, y) => { if (busy) return true; let b = null, bd = 75; for (const p of d.pads) { const s = G.screenPos(ZX + p.g.position.x, .2, p.g.position.z); if (!s) continue; const k = Math.hypot(s[0] - x, s[1] - y); if (k < bd) { bd = k; b = p; } } if (b) step(b); return true; };
      const step = async p => { busy = true; q.clearHint(); G.blipPoint(null); const fx = d.yo.x, fz = d.yo.z, tx = p.g.position.x, tz = p.g.position.z; if (fx !== tx || fz !== tz) { G.sfx('jump'); const ry = Math.atan2(tx - fx, tz - fz); await q.guard(G.tween(.42, k => { G.stageYo = { x: ZX + lerp(fx, tx, k), y: Math.sin(k * Math.PI) * 1.1, z: lerp(fz, tz, k), ry, pose: 'air' }; }, k => k)); } d.yo = { x: tx, z: tz }; yoAt(q, tx, tz, 0);
        if (p === seq[at]) { glow(null); G.sfx('note', at * 2); p.g.lit.visible = true; G.puff(ZX + tx, .3, tz, p.p[2], 10); at++; G.ui.stripAt(at); if (at === seq.length) { q.right(tx, 1.5, tz); d.sig.next(); done(); return; } busy = false; q.armHint(); } else { p.g.scale.setScalar(.85); G.tween(.3, k => p.g.scale.setScalar(.85 + .15 * k)); q.mistake(); busy = false; } };
      q.guard(wait(.2)).then(() => { busy = false; }).catch(() => { }); await q.ask(text, hint); await q.guard(fin); G.onStageTap = null; await q.wait(.4); G.ui.strip(null);
    },
  },

  // 3. Put a daily routine in order to power the truck.
  truck: {
    look: { top: '#4a7fe0', hor: '#ffc79a', stars: 0, floor: '#e8a56a', side: '#c4593a', amb: 1.9, power: 2.7, deco: (b, r) => trees(b, r, 5, rockAt) },
    setup(q) { const d = q.data; d.car = q.add(G.makeTruck(), 0, 0, -.4, .75); const c = new Build(); c.rbox(.7, 2.3, .5, .14, '#ffffff', 0, 1.15, 0).rbox(.44, .7, .06, .025, '#e8313a', 0, 1.5, .25); q.add(c.mesh(), -3.1, 0, -.9, .5); d.gus = q.person({ skin: SKINS[4], hair: HAIRC[0], shirt: '#ff7a59', style: 4 }, 3.3, .4, -.6); d.cells = []; for (let i = 0; i < 6; i++) { const b = new Build(); b.rbox(.62, .5, .3, .08, '#ffffff', 0, 0, 0); const m = b.mesh(new THREE.MeshLambertMaterial({ color: 0x3b4468 }), false); q.add(m, 0, 3.0, -1.6); d.cells.push(m); } yoAt(q, -1.9, 1.9, .4); G.frameStage(ZX, 1.75, 0, 7.6, 4.3, { tilt: .2, low: [265, 170] }); q.ticks.push(dt => { if (d.go) { d.go += dt; d.car.position.y = Math.abs(Math.sin(d.go * 9)) * .06; } }); },
    async turn(q, lv) {
      const d = q.data, n = LEVELS.truck[lv - 1], mine = G.save.custom.routines.filter(r => r.on !== false), pool = mine.length && Math.random() < .6 ? mine : ROUTINES; let R; do R = pick(pool); while (pool.length > 1 && R === d.last); d.last = R;
      const S = R.steps, m = Math.min(n, S.length), idx = (o => Array.from({ length: m }, (_, i) => o + i))(Math.floor(Math.random() * (S.length - m + 1))), order = idx.map((i, k) => ({ id: k, pic: S[i][0], text: S[i][1] })), odd = lv === 5 && R.odd ? [{ id: 99, pic: R.odd[0], text: R.odd[1] }] : [];
      d.cells.forEach((c, i) => { c.visible = i < m; c.position.x = (i - (m - 1) / 2) * .76; c.material.color.set(0x3b4468); }); d.go = 0; let at = 0, done; const fin = new Promise(r => done = r); let mix = shuffle(order); if (mix.every((c, i) => c.id === i)) mix.reverse(); if (odd.length) mix = shuffle(mix.concat(odd));
      const T = i => i === 0 ? `${R.name}. What comes first?` : i === m - 1 ? 'What comes last?' : 'What comes next?', hint = l => { if (l === 1) G.questSay(at === 0 ? 'Think. What do you do first?' : `You did "${order[at - 1].text}". What is next?`); else G.ui.cardState(at, 'glow'); };
      G.ui.slots(m); G.ui.cards(mix, c => { if (c.id === at) { G.ui.cardState(c.id, 'used'); G.ui.slotFill(at, c); G.sfx('note', at + 2); d.cells[at].material.color.set(0x4dff8d); at++; if (at === m) { d.go = .01; G.sfx('honk'); q.right(0, 2.2, 0); done(); } else q.ask(T(at), hint); } else { G.ui.cardState(c.id, c.id === 99 ? 'no' : 'shake'); q.mistake(c.id === 99 ? 'That one does not belong here.' : undefined); } });
      await q.ask(T(0) + (odd.length ? ' One card does not belong.' : ''), hint); await q.guard(fin); await q.wait(1); G.ui.cards(null); G.ui.slots(0);
    },
    async finish(q) { G.ui.cards(null); G.questSay('The truck is awake!'); const c = q.data.car; G.sfx('honk'); await q.guard(G.tween(1.8, k => { c.rotation.y = .75 + k * Math.PI * 2; c.position.y = Math.sin(k * Math.PI) * .8; })); },
  },

  // 4. How do they feel, and what would help?
  rescue: {
    look: { top: '#3b8a6a', hor: '#d8f2b0', stars: 0, floor: '#5cae52', side: '#7a5a3f', amb: 2, power: 2.6, deco: (b, r) => trees(b, r, 7, pineAt) },
    setup(q) { G.frameStage(ZX, 1.9, 0, 6.6, 5, { tilt: .12, low: [250, 112] }); yoAt(q, -2.3, 1.2, .9); q.data.used = []; },
    async turn(q, lv, s) {
      const d = q.data; let pool = RESCUES.filter(r => r.lv <= lv && r.lv >= lv - 2 && !d.used.includes(r)); if (!pool.length) { d.used = []; pool = RESCUES.filter(r => r.lv <= lv); } const R = pick(pool); d.used.push(R); if (d.set) q.g.remove(d.set); const g = d.set = new THREE.Group(); q.g.add(g);
      const girl = /Tilly/.test(R.say), p = G.makePerson(girl ? { skin: SKINS[0], hair: HAIRC[4], shirt: '#ffc21f', style: 2 } : { skin: SKINS[2], hair: HAIRC[1], shirt: '#e8313a', style: 1 }); const B = new Build(), cols = ['#e8313a', '#ffc21f', '#2f6bff', '#1fb873']; let y = 0; const F = { happy: 'cheer', scared: 'help', mad: 'idle', sad: 'sadidle', surprised: 'wave', sick: 'sadidle', worried: 'sadidle', proud: 'idle' };
      if (R.scene === 'tower') { for (let i = 0; i < 6; i++) B.rbox(1.3, .42, 1.3, .05, cols[i % 4], .8 + (i % 2) * .08, .21 + i * .42, 0); y = 2.52; } else if (R.scene === 'tree') { B.cyl(.25, .35, 2.6, 8, '#8a5a3a', .8, 1.3, 0).ball(1.3, 1, '#4fae45', .8, 2.4, -.5).ball(.8, 1, '#63c04c', 1.7, 2.2, -.3); y = 2.3; } else if (R.scene === 'sea') { B.cyl(2.3, 2.3, .06, 28, '#38b8e0', .8, .04, 0).cyl(.75, .9, .25, 14, '#fbe3a4', .8, .12, 0); y = .25; } else if (R.scene === 'box') { B.box(1.7, 1.2, .1, '#c98d5b', .8, .6, .8).box(1.7, 1.2, .1, '#b97d4c', .8, .6, -.8).box(.1, 1.2, 1.6, '#c98d5b', -.05, .6, 0).box(.1, 1.2, 1.6, '#c98d5b', 1.65, .6, 0); y = .05; }
      if (B.p.length) g.add(B.mesh()); p.g.position.set(.8, y, 0); g.add(p.g); p.feel(R.feel); p.pose = F[R.feel] || 'idle'; if (/ice cream/.test(R.say)) { const i = new Build(); i.cone(.16, .4, 8, '#d9a55a', 1.5, .1, .7, { rz: 1.8 }).ball(.2, 1, '#ff9fc4', 1.25, .12, .75, { sy: .5 }); g.add(i.mesh()); } if (R.feel === 'surprised') { const i = new Build(); i.rbox(1, 1, 1, .08, '#8b4dff', 2.3, .5, .2).box(.2, 1.02, 1.02, '#ffd84a', 2.3, .5, .2); g.add(i.mesh()); }
      const wob = dt => { if (d.set !== g) return; G.animPerson(p, dt); if (R.scene === 'tower' && R.feel === 'scared' && !p.safe) g.rotation.z = Math.sin(G.t * 3) * .05; else g.rotation.z = damp(g.rotation.z, 0, 5, dt); }; q.ticks.push(wob);
      if (/scared|mad/.test(R.feel)) G.sfx('help'); G.ui.bubble(R.line, () => G.screenPos(ZX + p.g.position.x + .2, p.g.position.y + 2.05, 0)); await q.say(R.line, girl ? 'Tilly' : 'Finn'); await q.say(R.say);
      const n = LEVELS.rescue[lv - 1], near = { scared: ['happy', 'mad', 'sad'], sad: ['happy', 'mad', 'surprised'], happy: ['sad', 'scared', 'mad'], mad: ['happy', 'scared', 'sad'], surprised: ['sad', 'mad', 'sick'], sick: ['happy', 'surprised', 'mad'], worried: ['happy', 'proud', 'surprised'], proud: ['sad', 'worried', 'mad'] }[R.feel];
      const choose = async (text, right, wrong, nudge) => { let done; const fin = new Promise(r => done = r), opts = shuffle([right, ...wrong.slice(0, n - 1)]); G.ui.cards(opts, c => { if (c.id === right.id) { G.ui.cardState(c.id, 'yes'); G.sfx('right'); done(); } else { G.ui.cardState(c.id, 'no'); q.mistake(); } }); await q.ask(text, l => { if (l === 1) G.questSay(nudge); else G.ui.cardState(right.id, 'glow'); }); await q.guard(fin); q.endAsk(); await q.wait(.7); };
      const fc = f => ({ id: f, pic: FEELINGS[f][0], text: FEELINGS[f][1] }), nm = girl ? 'Tilly' : 'Finn'; await choose(`How does ${nm} feel?`, fc(R.feel), near.map(fc), `Look at ${nm}'s face.`);
      await choose('What could you do?', { id: 'y', pic: R.help[0], text: R.help[1] }, shuffle(R.not).map((x, i) => ({ id: 'n' + i, pic: x[0], text: x[1] })), `What would a good friend do for ${nm}?`);
      G.ui.cards(null); G.ui.bubble(null); p.safe = true; if (y > 1) { const st = new Build(), k = Math.round(y / .42); for (let i = 0; i < k; i++) st.rbox(.5, .42 * (k - i), 1.1, .04, cols[(i + 1) % 4], .8 - .95 - i * .46, .21 * (k - i), 0); const m = st.mesh(); m.position.y = -3; g.add(m); G.sfx('lego'); await q.guard(G.tween(.5, v => m.position.y = -3 + 3 * v, easeOutBack)); const x0 = .8, x1 = .8 - .95 - k * .46; await q.guard(G.tween(1.1, v => { p.pose = 'run'; p.sp = 4; p.g.rotation.y = -Math.PI / 2; p.g.position.set(lerp(x0, x1 + 1.4, v), Math.max(0, y * (1 - v * 1.05)), lerp(0, .6, v)); })); } else if (R.scene === 'sea') { const st = new Build(); for (let i = 0; i < 6; i++) st.rbox(.5, .16, 1, .04, cols[i % 4], -.1 - i * .5 + .2, .3, .3); const m = st.mesh(); m.scale.y = .01; g.add(m); G.sfx('lego'); await q.guard(G.tween(.4, v => m.scale.y = Math.max(.01, v))); await q.guard(G.tween(1, v => { p.pose = 'run'; p.sp = 4; p.g.rotation.y = -Math.PI / 2; p.g.position.set(lerp(.8, -1.3, v), .38, .3); })); } else if (R.scene === 'box') { await q.guard(G.tween(.6, v => p.g.position.set(.8, .05 + Math.sin(v * Math.PI) * 1.7, v * 1.6))); }
      p.g.rotation.y = 0; p.feel(R.feel === 'proud' ? 'proud' : 'happy'); p.pose = 'cheer'; G.pose = 'cheer'; G.stageYo.pose = 'cheer'; q.right(.4, 2.2, .4); await q.say(pick(['Thank you, Yo!', 'You helped me!', 'You are a good friend!']), nm); G.stageYo.pose = 'idle'; G.pose = null; q.ticks.splice(q.ticks.indexOf(wob), 1); q.ticks.push(wob);
    },
  },

  // 5. Build a sentence to ask for something.
  shop: {
    look: { top: '#7ba7e8', hor: '#eaf4ff', stars: 0, floor: '#f6faff', side: '#9fb4d6', amb: 2.1, power: 2.4, deco: (b, r) => trees(b, r, 6, snowAt) },
    setup(q) { const d = q.data, b = new Build(); b.rbox(5, 1.05, 1, .1, '#c9705a', 0, .52, -.6).rbox(5.3, .14, 1.25, .05, '#fff1d6', 0, 1.1, -.6); for (const x of [-2.5, 2.5]) b.box(.16, 3.6, .16, '#fff1d6', x, 1.8, -1); for (let i = 0; i < 9; i++) b.box(.64, .12, 1.9, i % 2 ? '#ffffff' : '#e8313a', -2.56 + i * .64, 3.6, -.7, { rx: .3 }); const cols = ['#2f6bff', '#ffc21f', '#1fb873', '#8b4dff', '#e8313a']; for (let s = 0; s < 2; s++) { b.box(4.8, .1, .6, '#c98d5b', 0, 1.7 + s * .85, -2.3); for (let i = 0; i < 7; i++) b.rbox(.42, .42, .42, .05, cols[(i * 2 + s) % 5], -2 + i * .66, 1.98 + s * .85, -2.3); } q.g.add(b.mesh()); d.o = q.person({ skin: SKINS[2], hair: '#d8dcec', shirt: '#8b4dff', style: 2, apron: '#ffffff' }, 0, -1.6); yoAt(q, -1.2, 1.5, Math.PI * .9); G.frameStage(ZX, 1.85, 0, 6, 4.4, { tilt: .1, low: [330, 200] }); },
    async turn(q, lv) {
      const d = q.data; let it; do it = pick(SHOP); while (it === d.last); d.last = it; const c = pick(COLORS)[0], n = 2 + Math.floor(Math.random() * 3), oc = shuffle(COLORS.map(x => x[0]).filter(x => x !== c)), oi = shuffle(SHOP.filter(x => x !== it)), P = LEVELS.shop[lv - 1];
      const F = { 1: [['I want', 'a ' + it[1]], ['a ' + oi[0][1]]], 2: [['I want', 'a ' + c, it[1]], ['a ' + oc[0]]], 3: [['Can I', 'have', 'a ' + c, it[1]], ['a ' + oc[0], oi[0][1]]], 4: [['Can I', 'please have', NUMBERS[n], c, it[2]], [NUMBERS[n === 4 ? 2 : n + 1], oc[0]]], 5: [['Excuse me.', 'Can I', 'please have', NUMBERS[n], c, it[2] + '?'], [NUMBERS[n === 4 ? 2 : n + 1], oc[0], 'Give me']] }[P], words = F[0], cnt = P >= 4 ? n : 1, col = P >= 2 ? c : null;
      let at = 0, done; const fin = new Promise(r => done = r), tiles = shuffle([...words.map((w, i) => ({ id: i, text: w })), ...F[1].map((w, i) => ({ id: 90 + i, text: w }))]);
      G.ui.want(it[0], cnt, col ? COLORS.find(x => x[0] === col)[1] : null); G.ui.slots(words.length, true);
      const hint = l => { if (l === 1) G.questSay(at === 0 ? 'How do we start asking?' : 'Look at the picture. What word is next?'); else G.ui.cardState(at, 'glow'); };
      G.ui.cards(tiles, t => { const same = t.id !== at && t.id < 90 && words[t.id] === words[at]; if (t.id === at || same) { G.ui.cardState(t.id, 'used'); G.ui.slotFill(at, t); G.sfx('note', at + 2); at++; if (at === words.length) done(); else { q.hintFn = hint; q.armHint(); } } else { G.ui.cardState(t.id, t.id < 90 ? 'shake' : 'no'); q.mistake(); } }, { words: true });
      await q.ask(q.turn === 0 ? 'Yo wants what is in the picture. Build the sentence to ask Olive.' : 'What will you say to Olive?', hint); await q.guard(fin); q.endAsk(); const full = words.join(' '); G.stageYo.pose = 'wave'; await q.say(/[?.]$/.test(full) ? full : full + (P >= 3 ? '?' : '.'), 'Yo'); G.stageYo.pose = 'idle'; G.ui.cards(null); G.ui.slots(0); d.o.pose = 'cheer'; G.ui.want(null);
      const bx = new Build(); bx.rbox(.6, .6, .6, .07, col ? COLORS.find(x => x[0] === col)[1] : '#ffc21f', 0, 0, 0); const m = bx.mesh(); q.g.add(m); q.right(-.6, 2.3, .6); G.questSay('Here you go! Thank you for asking.', 'Olive'); await q.guard(G.tween(.8, k => { m.position.set(lerp(0, -1.2, k), 1.4 + Math.sin(k * Math.PI) * 1.3, lerp(-.6, 1.2, k)); m.rotation.y = k * 6; })); q.g.remove(m); d.o.pose = 'idle'; await q.wait(.9);
    },
  },

  // 6. Build the same brick model.
  copy: {
    look: { top: '#5a3fd0', hor: '#d9b8ff', stars: 0, floor: '#7ac7a0', side: '#5a4a8c', amb: 2, power: 2.6 },
    setup(q) { const b = new Build(); for (const x of [-1.75, 1.75]) { b.rbox(3, .3, 1.7, .06, x < 0 ? '#ffffff' : '#9aa6c8', x, .15, 0); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) b.cyl(.13, .13, .1, 10, x < 0 ? '#e6eaf6' : '#8a97bd', x - 1.2 + i * .48, .34, -.5 + j * .5); } q.g.add(b.mesh()); q.data.bits = []; q.person({ skin: SKINS[2], hair: HAIRC[1], shirt: '#e8313a', style: 1 }, -3.6, -1, .5); yoAt(q, 3.7, .4, -.9); G.frameStage(ZX, 1.6, 0, 8, 4, { tilt: .16, low: [240, 112] }); },
    async turn(q, lv) {
      const d = q.data; d.bits.forEach(m => q.g.remove(m)); d.bits = []; const [W, T] = LEVELS.copy[lv - 1], cs = shuffle(COLORS).slice(0, Math.min(5, 2 + Math.ceil(lv / 2) + (lv > 3 ? 1 : 0))), model = Array.from({ length: W * T }, () => pick(cs)); if (new Set(model).size === 1) model[model.length - 1] = cs.find(c => c !== model[0]);
      const w = Math.min(.95, 2.7 / W), brick = (c, i, side, ghost) => { const b = new Build(); b.rbox(w - .02, .5, .9, .04, ghost ? '#ffffff' : c[1], 0, .25, 0); for (const s of [-w / 4, w / 4]) b.cyl(.13, .13, .1, 10, ghost ? '#ffffff' : c[1], s, .55, 0); const m = b.mesh(ghost ? new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4 }) : undefined, !ghost); m.position.set(side * 1.75 + (i % W - (W - 1) / 2) * w, .3 + Math.floor(i / W) * .5, 0); q.g.add(m); return m; };
      model.forEach((c, i) => d.bits.push(brick(c, i, -1))); let at = 0, done; const fin = new Promise(r => done = r); let gh = brick(cs[0], 0, 1, true); d.bits.push(gh); const pulse = () => { if (gh.parent) gh.material.opacity = .32 + Math.sin(G.t * 5) * .15; }; q.ticks.push(pulse); let ring = null;
      const hint = l => { if (!model[at]) return; if (l === 1) { G.questSay('Look at the same spot on the model.'); if (!ring) { ring = d.bits[at]; const m = ring, y = m.position.y; G.tween(.9, k => m.position.y = y + Math.sin(k * Math.PI * 2) ** 2 * .16, k => k).then(() => { ring = null; }); } } else G.ui.cardState(model[at][0], 'glow'); };
      G.ui.cards(cs.map(c => ({ id: c[0], color: c[1], text: c[0][0].toUpperCase() + c[0].slice(1) })), c => { if (at >= model.length) return; if (c.id === model[at][0]) { const m = brick(model[at], at, 1); d.bits.push(m); const y = m.position.y; G.tween(.22, k => m.position.y = y + (1 - k) * 1.6, k => k * k).then(() => G.sfx('lego')); at++; G.ui.cardState(c.id, ''); q.g.remove(gh); if (at === model.length) done(); else { gh = brick(cs[0], at, 1, true); d.bits.push(gh); q.hintFn = hint; q.armHint(); } } else { G.ui.cardState(c.id, 'shake'); q.mistake(); } });
      await q.ask('Build the same model. Which brick goes here?', hint); await q.guard(fin); q.ticks.splice(q.ticks.indexOf(pulse), 1); await q.wait(.3); q.right(1.75, 2.4, .4); await q.wait(.7); G.ui.cards(null);
    },
  },

  // 7. Questions typed in by a grown-up.
  mine: {
    look: { top: '#1f6fb8', hor: '#b8f0ff', stars: 0, floor: '#ffd36b', side: '#c98d2b', amb: 2, power: 2.6 },
    setup(q) { q.data.sig = q.add(G.makeSignal(4.4), 0, .9, -2); yoAt(q, -2.6, .8, .6); G.frameStage(ZX, 2.1, 0, 6.6, 4.4, { tilt: .12, low: [250, 112] }); },
    async turn(q) { const d = q.data, L = G.save.custom.questions; if (!d.bag?.length) d.bag = shuffle(L); const Q = d.bag.pop(); let done; const fin = new Promise(r => done = r); G.ui.cards(shuffle([{ id: 'y', text: Q.a }, ...Q.w.map((t, i) => ({ id: 'n' + i, text: t }))]), c => { if (c.id === 'y') { G.ui.cardState('y', 'yes'); q.right(0, 2.4, 0); d.sig.next(); done(); } else { G.ui.cardState(c.id, 'no'); q.mistake(); } }); await q.ask(Q.q, l => { if (l === 1) G.speak(Q.q); else G.ui.cardState('y', 'glow'); }); await q.guard(fin); await q.wait(.8); G.ui.cards(null); },
  },
};

// Shapes for the pads, as pictures and as things to stand on.
const SHAPE = { star: 'M50 8 62 38 94 40 69 60 78 92 50 74 22 92 31 60 6 40 38 38Z', circle: 'M50 12A38 38 0 1 1 49.9 12Z', square: 'M16 16H84V84H16Z', triangle: 'M50 12 90 84H10Z', heart: 'M50 88C8 58 8 18 34 18 44 18 50 28 50 32 50 28 56 18 66 18 92 18 92 58 50 88Z', diamond: 'M50 6 88 50 50 94 12 50Z', moon: 'M62 10A42 42 0 1 0 90 66 34 34 0 0 1 62 10Z', cross: 'M36 12H64V36H88V64H64V88H36V64H12V36H36Z' };
const shapeSVG = p => `<svg viewBox="0 0 100 100"><path d="${SHAPE[p[0]]}" fill="${p[2]}" stroke="#12224a" stroke-width="5" stroke-linejoin="round"/></svg>`;
function makePadShape(p) {
  const g = new THREE.Group(), b = new Build(); b.cyl(1.08, 1.18, .18, 28, '#ffffff', 0, .09, 0); g.add(b.mesh()); const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.scale(1.28, 1.28); const path = new Path2D(SHAPE[p[0]]); c.fillStyle = p[2]; c.strokeStyle = '#12224a'; c.lineWidth = 4; c.lineJoin = 'round'; c.fill(path); c.stroke(path); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.rotation.x = -Math.PI / 2; m.position.y = .2; g.add(m);
  const ring = (r1, r2, col, o) => { const r = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o })); r.rotation.x = -Math.PI / 2; r.position.y = .21; r.visible = false; g.add(r); return r; }; g.glow = ring(1.1, 1.55, 0xffe23d, .95); g.lit = ring(1.02, 1.25, 0x3dff8a, .95); return g;
}

// ---------- The hub: one doorway for each quest ----------
G.buildZone = () => {
  const g = G.zoneHub = new THREE.Group(); g.position.x = ZX; g.visible = false; G.scene.add(g); const b = new Build(); b.cyl(16, 15, 1, 40, '#3f4fd0', 0, -.5, 0).cyl(14.6, 14.6, .04, 40, '#5566ee', 0, .01, 0).cyl(5, 5, .06, 32, '#ffffff', 0, .02, 1).cyl(4.6, 4.6, .07, 32, '#8b9bff', 0, .025, 1).cyl(15, 8, 4, 28, '#2a2f86', 0, -3, 0).cyl(8, 2, 5, 18, '#22266e', 0, -7.5, 0);
  const r = rng(4), cols = ['#5b8cff', '#ffb020', '#ff7a59', '#1fb873', '#e8313a', '#8b4dff', '#fff']; for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = 24 + r() * 46, s = .8 + r() * 3.2; b.rbox(s, s, s, s * .12, cols[i % 7], Math.cos(a) * d, -14 + r() * 40, Math.sin(a) * d, { rx: r() * 3, ry: r() * 3 }); } g.add(b.mesh()); G.doors = [];
  // way home
  const home = new Build(); home.cyl(1.9, 2.1, .25, 24, '#ffc21f', 0, .12, 12).cyl(1.5, 1.5, .3, 24, '#fff3cf', 0, .14, 12); g.add(home.mesh());
};
G.zoneFloor = (x, z) => G.zoneHub.visible ? (Math.hypot(x - ZX, z) < 15.6 ? (Math.hypot(x - ZX, z - 12) < 2 ? .28 : .03) : -60) : 0;
G.zoneBounds = p => { const dx = p.x - ZX, d = Math.hypot(dx, p.z); if (d > 14.4) { p.x = ZX + dx / d * 14.4; p.z = p.z / d * 14.4; } for (const o of G.doors) { const ex = p.x - ZX - o.x, ez = p.z - o.z, e = Math.hypot(ex, ez); if (e < 1.5 && e > .01) { p.x = ZX + o.x + ex / e * 1.5; p.z = o.z + ez / e * 1.5; } } };
G.refreshDoors = () => {
  const hub = G.zoneHub; G.doors.forEach(d => { hub.remove(d.g); d.tex.dispose(); }); G.doors = []; const list = G.openQuests(), n = list.length;
  list.forEach((q, i) => {
    const a = (i - (n - 1) / 2) * Math.min(.46, 3.5 / n), x = Math.sin(a) * 11.6, z = -Math.cos(a) * 11.6, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a; const b = new Build(), dk = '#181c3a'; b.rbox(4.1, 5.1, .4, .16, q.open ? q.color : '#50568f', 0, 2.75, 0).rbox(3.7, 4.7, .1, .04, dk, 0, 2.75, .18).rbox(2.4, .3, 1.2, .1, dk, 0, .15, 0); g.add(b.mesh());
    const cv = document.createElement('canvas'); cv.width = 296; cv.height = 376; const c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 376); gr.addColorStop(0, q.open ? q.color : '#2c3164'); gr.addColorStop(1, '#141a46'); c.fillStyle = gr; c.fillRect(0, 0, 296, 376); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (q.open) { c.font = '118px "Apple Color Emoji","Noto Color Emoji",sans-serif'; c.fillText(q.icon, 148, 118); c.fillStyle = '#fff'; c.font = FONT(34, 800); const w = q.title.split(' '), m = Math.ceil(w.length / 2); c.fillText(w.slice(0, m).join(' '), 148, 216); c.fillText(w.slice(m).join(' '), 148, 256); c.fillStyle = q.done ? '#6dff9b' : '#ffe23d'; pill(c, 48, 300, 200, 48, 24); c.fill(); c.fillStyle = '#12224a'; c.font = FONT(24, 700); c.fillText(q.done ? 'Play again' : 'Help needed!', 148, 325); }
    else { c.fillStyle = '#3f6bff'; pill(c, 48, 150, 200, 62, 10); c.fill(); c.fillStyle = '#fff'; c.font = FONT(30); c.fillText('Locked', 148, 183); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 4.5), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(0, 2.75, .24); g.add(m); hub.add(g); G.doors.push({ g, x, z, q, tex });
  });
};
