// Helping friends out in the world (small errands that use the same skills as the quests), and quiet breathing on any seat.
'use strict';
const ERRMAX = 5;
const makeThing = (k, c) => {
  const b = new Build(); if (k === 'ball') b.ball(.42, 2, c, 0, .42, 0).cyl(.43, .43, .12, 16, '#ffffff', 0, .42, 0); else if (k === 'hat') b.cyl(.6, .62, .08, 18, c, 0, .06, 0).cyl(.32, .38, .42, 16, c, 0, .3, 0).cyl(.39, .4, .1, 16, '#ffffff', 0, .15, 0);
  else if (k === 'box') b.rbox(.8, .6, .8, .06, c, 0, .3, 0).box(.84, .1, .2, '#ffffff', 0, .56, 0).box(.2, .1, .84, '#ffffff', 0, .56, 0); else if (k === 'bear') { b.ball(.32, 1, c, 0, .34, 0).ball(.26, 1, c, 0, .8, 0).ball(.1, 1, c, -.2, 1, 0).ball(.1, 1, c, .2, 1, 0).ball(.1, 1, '#ffffff', 0, .76, .2); for (const x of [-1, 1]) b.ball(.12, 1, c, x * .3, .42, .1).ball(.13, 1, c, x * .18, .1, .16); }
  else if (k === 'kite') b.box(.8, .8, .06, c, 0, .75, 0, { rz: Math.PI / 4 }).box(.05, 1.1, .08, '#ffffff', 0, .75, .01).box(.1, .1, .05, '#ffffff', 0, .12, 0); else b.cyl(.3, .24, .6, 14, c, 0, .3, 0).box(.08, .3, .08, c, .36, .32, 0); // cup
  return b.mesh();
};
// The closest flat, dry, open spot to a place.
const spotNear = (x, z, r0 = 5) => { for (let r = r0; r < 26; r += 1.5) for (let k = 0; k < 14; k++) { const a = k * .449 + r, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, h = heightAt(px, pz); if (h < 1 || waterAt(px, pz) != null || roadDist(px, pz) < ROADW + 1) continue; let ok = true; for (let n = 0; n < 6; n++) if (Math.abs(heightAt(px + Math.cos(n) * 1.8, pz + Math.sin(n) * 1.8) - h) > .8) ok = false; const p = { x: px, z: pz }; if (!ok || G.collide(p, 1.3, h)) continue; return { x: px, z: pz, y: h }; } return null; };

G.initFriends = () => {
  G.errandSpots = [['by the pond', PLACES.pond.x, PLACES.pond.z, 9], ['near your house', PLACES.house.x, PLACES.house.z, 11], ['by the campfire', PLACES.camp.x, PLACES.camp.z, 7], ['near the Big Screen', PLACES.screen.x, PLACES.screen.z, 14], ...G.courses.map(o => [`by the ${o.name.split(' ')[0].toLowerCase()} fan`, o.pad.x, o.pad.z, 6])].map(([say, x, z, r]) => ({ say, ...spotNear(x, z, r) })).filter(s => s.y != null);
  const b = new Build(); b.box(.2, .55, .2, '#ffc21f', 0, .62, 0).box(.2, .2, .2, '#ffc21f', 0, .12, 0); G.askMark = b.mesh(); G.askMark.visible = false; G.island.add(G.askMark);
  G.beamM = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 40, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide })); G.beamM.visible = false; G.island.add(G.beamM);
  G.errand = { st: 'rest', t: 25 }; G.ticks.push(tickFriends); G.things.push({ r: 2.6, label: 'Pick up', icon: 'hand', get x() { return errandNear()?.x ?? 1e6; }, get z() { return errandNear()?.z ?? 1e6; }, act: () => takeThing(errandNear()) });
};
const errandNear = () => { const E = G.errand, p = G.P.pos; if (!E || E.st !== 'find' || E.held) return null; let b = null, d = 9; for (const t of E.items) { const k = Math.hypot(t.x - p.x, t.z - p.z); if (k < d) { d = k; b = t; } } return b; };
const errandSkill = () => { const s = G.skill('errand'); return s; };

// Pick a friend, a thing and a place. Harder levels take away the light, add look-alikes, then ask for two things.
function offerErrand() {
  const E = G.errand, L = G.folk.filter(o => { const q = G.folkQuest(o.n); return (!q || G.isDone(q.id)) && o.n !== E.last; }); if (!L.length) { E.t = 20; return; }
  const near = L.slice().sort((a, b) => dist2(a) - dist2(b)); E.who = Math.random() < .6 ? near[0] : pick(L); E.st = 'offer'; E.last = E.who.n;
}
const dist2 = o => Math.hypot(o.p.g.position.x - G.P.pos.x, o.p.g.position.z - G.P.pos.z);
G.wantsHelp = o => G.errand?.st === 'offer' && G.errand.who === o;
G.hasErrand = o => G.errand?.st === 'find' && G.errand.who === o;
G.askErrand = async o => {
  const E = G.errand, s = errandSkill(), lv = s.lv, home = o.p.g.position, S = shuffle(G.errandSpots.filter(q => Math.hypot(q.x - home.x, q.z - home.z) > 24 && Math.hypot(q.x - home.x, q.z - home.z) < (lv < 3 ? 95 : 400))), spots = S.length ? S : shuffle(G.errandSpots), kinds = shuffle(ERRANDS), n = lv >= 5 ? 2 : 1; E.want = []; E.items = []; E.miss = 0; E.helped = false; E.lv = lv; E.ft = 0;
  for (let i = 0; i < n; i++) { const [k, name] = kinds[i], cols = shuffle(COLORS), q = spots[i % spots.length], want = { k, name, c: cols[0], q }; E.want.push(want); const all = [want, ...(lv >= 3 ? cols.slice(1, lv >= 4 ? 3 : 2).map(c => ({ k, name, c, q, no: true })) : [])]; shuffle(all).forEach((t, j) => { const a = j * 2.1 + i, r = all.length > 1 ? 1.9 : 0; t.x = q.x + Math.sin(a) * r; t.z = q.z + Math.cos(a) * r; t.y = heightAt(t.x, t.z); t.m = makeThing(t.k, t.c[1]); t.m.position.set(t.x, t.y, t.z); G.island.add(t.m); E.items.push(t); }); }
  const [a, b] = E.want; await G.say(o.n, `Can you help me, Yo? I lost my ${a.c[0]} ${a.name}.`); await G.say(o.n, b ? `It is ${a.q.say}. I need my ${b.c[0]} ${b.name} too. It is ${b.q.say}.` : `It is ${a.q.say}. Can you bring it to me?`, { btn: 'I will help' }); E.st = 'find'; E.i = 0; G.setGoal(); if (lv === 1) G.showWay();
};
// The card at the top of the screen while helping.
G.errandGoal = () => { const E = G.errand; if (!E || E.st !== 'find') return null; const w = E.want[E.i]; if (E.held) { const h = E.who.p.g.position; return { x: h.x, z: h.z, text: `Bring the ${E.held.c[0]} ${E.held.name} to ${E.who.n}`, say: `Now take it to ${E.who.n}.`, icon: '🎒' }; } return { x: w.q.x, z: w.q.z, text: `Find the ${w.c[0]} ${w.name} ${w.q.say}`, say: `Find the ${w.c[0]} ${w.name}. It is ${w.q.say}.`, icon: '🔎' }; };
function takeThing(t) {
  const E = G.errand; if (!t) return; const w = E.want[E.i]; if (t !== w) { E.miss++; G.sfx('wrong'); G.say('Blip', t.k !== w.k ? `Good find! But first we need the ${w.c[0]} ${w.name}.` : `That one is ${t.c[0]}. ${E.who.n} asked for the ${w.c[0]} one.`, { quick: true, face: 'happy' }); return; }
  E.held = t; t.m.scale.setScalar(.65); E.items.splice(E.items.indexOf(t), 1); G.sfx('place'); G.puff(t.x, t.y + .5, t.z, 0xffffff, 10); G.setGoal(); G.say('Blip', `You found it! Now take it to ${E.who.n}.`, { quick: true, face: 'joy' }); G.ui.refresh();
}
const clearThing = t => { t.m.parent?.remove(t.m); t.m.geometry?.dispose?.(); };
G.giveErrand = async o => {
  const E = G.errand; if (!E.held) { const w = E.want[E.i]; await G.say(o.n, `I need my ${w.c[0]} ${w.name}. It is ${w.q.say}.`); E.helped = true; return; }
  clearThing(E.held); const t = E.held; E.held = null; E.i++; G.sfx('right'); if (E.i < E.want.length) { const w = E.want[E.i]; E.ft = 0; await G.say(o.n, `My ${t.name}! Now I need my ${w.c[0]} ${w.name}. It is ${w.q.say}.`); G.setGoal(); return; }
  E.items.forEach(clearThing); E.items = []; E.st = 'rest'; E.t = 45; const S = G.save, s = errandSkill(), first = E.miss === 0, solo = first && !E.helped; S.helps = (S.helps || 0) + 1; G.addBucks(10); s.log.push({ d: new Date().toLocaleDateString(), n: 1, ok: +first, solo: +solo, lv: E.lv }); if (s.log.length > 60) s.log.shift();
  if (!s.lock) { s.run = solo ? Math.max(0, s.run) + 1 : first ? 0 : Math.min(0, s.run) - 1; if (s.run >= 2 && s.lv < ERRMAX) { s.lv++; s.run = 0; } else if (s.run <= -2 && s.lv > 1) { s.lv--; s.run = 0; } }
  o.p.pose = 'cheer'; G.pose = 'cheer'; G.later(1.6, () => { if (G.pose === 'cheer') G.pose = null; }); G.sfx('win'); const h = o.p.g.position; G.confetti(h.x, h.y + 2, h.z, 40); await G.say(o.n, `My ${t.c[0]} ${t.name}! Thank you, Yo!`, { btn: 'You are welcome' });
  if (S.helps % 2 === 1) { const fresh = Object.keys(GIFTS).filter(k => GIFTS[k].tier > 0 && !S.got[k]), id = pick(fresh.length ? fresh : ['flag', 'bench', 'tree', 'lights']); G.giveGift(id); await G.say(o.n, `I want you to have this. It is a gift: ${GIFTS[id].name}!`, { btn: 'Thank you' }); } else G.ui.toast(`You helped ${S.helps} times!`, 3); G.setGoal(); G.persist(); G.ui.refresh();
};
function tickFriends(dt) {
  G.tickBreath(dt);
  const E = G.errand, P = G.P, p = P.pos, K = G.askMark, B = G.beamM; if (G.inZone || !G.isDone('watch')) { K.visible = B.visible = false; return; }
  if (E.st === 'rest') { E.t -= dt; if (E.t < 0 && G.mode === 'play' && !G.lock) offerErrand(); }
  const o = E.who, mark = E.st === 'offer' || (E.st === 'find' && E.held); K.visible = !!mark && o.p.g.visible; if (K.visible) { const g = o.p.g.position; K.position.set(g.x, g.y + 2.5 + Math.sin(G.t * 3) * .12, g.z); K.rotation.y = G.t * 2; }
  B.visible = false; if (E.st !== 'find') return;
  for (const t of E.items) { t.m.visible = Math.hypot(t.x - p.x, t.z - p.z) < 100; t.m.rotation.y = G.t * .8; t.m.position.y = t.y + .15 + Math.sin(G.t * 2 + t.x) * .1; }
  if (E.held) { const m = E.held.m, a = P.yaw; m.visible = P.who.g.visible; m.position.set(p.x - Math.sin(a) * .55, p.y + (P.car ? 1.9 : .95), p.z - Math.cos(a) * .55); m.rotation.y = a; return; }
  if (G.mode === 'play' && !G.lock) E.ft += dt; const w = E.want[E.i], late = E.ft > (E.lv > 1 ? 75 : 0); if (late && E.lv > 1 && !E.helped) { E.helped = true; G.say('Blip', 'I put a light on it. Follow the light!', { quick: true, face: 'arrow' }); }
  if (late) { B.visible = true; B.position.set(w.q.x, w.q.y + 20, w.q.z); B.material.opacity = .24 + Math.sin(G.t * 3) * .08; }
}

// ---------- Quiet breathing: sit anywhere and breathe with the circle ----------
G.startBreath = () => { G.breath = { t: -1.2, n: 0 }; el('breath').classList.add('on'); G.speak('Let us breathe together.'); G.ui.refresh(); };
G.stopBreath = done => { if (!G.breath) return; G.breath = null; el('breath').classList.remove('on'); if (done) { G.blipFace('heart', 4); G.save.breaths = (G.save.breaths || 0) + 1; G.say('Blip', 'That felt good. You can do that any time you need it.', { quick: true }); G.persist(); } G.ui.refresh(); };
G.tickBreath = dt => {
  const B = G.breath; if (!B) return; if (!G.P.sitting) { G.stopBreath(); return; } B.t += dt; const t = Math.max(0, B.t), c = 10, k = t % c, n = Math.floor(t / c), inn = k < 4; if (n >= 4) { G.stopBreath(true); return; }
  el('bcirc').style.transform = `scale(${(.45 + .55 * (inn ? sstep(0, 4, k) : 1 - sstep(4, 10, k))).toFixed(3)})`; const w = B.t < 0 ? 'Get ready' : inn ? 'Breathe in' : 'Breathe out'; if (w !== B.w) { B.w = w; el('bword').textContent = w; if (B.t >= 0 && n < 2) G.speak(w); el('bdots').textContent = '●'.repeat(n) + '○'.repeat(4 - n); }
};
