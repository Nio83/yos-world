// Reasons to wander: ten lost TVs to switch back on, and Pip, who keeps getting stuck somewhere high.
'use strict';
const LOSTN = 10;
// Flat, dry, open spots, the same every time.
const openSpots = (seed, n, gap, ok) => { const r = rng(seed), L = []; for (let t = 0; t < 6000 && L.length < n; t++) { const x = (r() - .5) * 290, z = (r() - .5) * 290, h = heightAt(x, z); if (h < 1.6 || roadDist(x, z) < ROADW + 3 || waterAt(x, z) != null || Math.hypot(x, z + 18) < 24 || Math.hypot(x - PLACES.house.x, z - PLACES.house.z) < 16) continue; let lo = h, hi = h; for (let a = 0; a < 6; a++) { const k = heightAt(x + Math.cos(a) * 2, z + Math.sin(a) * 2); lo = Math.min(lo, k); hi = Math.max(hi, k); } if (hi - lo > 1.1 || L.some(s => Math.hypot(s.x - x, s.z - z) < gap) || !ok(x, z, h)) continue; const p = { x, z }; if (G.collide(p, 1.6, h)) continue; L.push({ x, z, y: lo }); } return L; };

G.initExplore = () => {
  const S = G.save; S.tvsOn = S.tvsOn || []; S.pip = S.pip || 0;
  // ---- Lost TVs ----
  const spots = openSpots(77, LOSTN, 42, (x, z, h) => h < 30); G.lostTVs = spots.map((s, i) => {
    const g = new THREE.Group(), tv = G.makeTV(1.9, S.tvsOn.includes(i) ? 1 + (i % (CHANNELS.length - 1)) : 0), b = new Build(); b.rbox(2.2, .7, .9, .1, BRICKC[i % 6], 0, .3, 0).cyl(.03, .03, .9, 5, '#4a5068', -.3, 2.1, 0, { rz: .4 }).cyl(.03, .03, .9, 5, '#4a5068', .3, 2.1, 0, { rz: -.4 }).ball(.08, 1, '#e8313a', -.48, 2.52, 0).ball(.08, 1, '#ffc21f', .48, 2.52, 0); g.add(b.mesh()); tv.position.y = .62; tv.userData.tv.far = 45; g.add(tv); g.position.set(s.x, s.y, s.z); g.rotation.y = Math.atan2(-s.x, -s.z) + (i % 3 - 1) * .5; G.island.add(g); G.addCol({ x: s.x, z: s.z, hx: 1.1, hz: .45, a: g.rotation.y, y0: s.y - 1, y1: s.y + 1.7, nostand: true });
    const o = { i, g, tv, x: s.x, z: s.z }; G.things.push({ x: s.x, z: s.z, r: 2.9, get label() { return S.tvsOn.includes(i) ? 'Channel' : 'Turn on'; }, icon: 'tv', act: () => wakeTV(o) }); return o;
  });
  // ---- Pip ----
  const P = G.pip = { spots: openSpots(5, 9, 30, (x, z, h) => h < 14 && Math.hypot(x, z) < 110), p: G.makePerson({ skin: SKINS[1], hair: HAIRC[2], shirt: '#8b4dff', style: 1 }), st: 'off', t: 0 }; P.p.g.scale.setScalar(.82); P.p.g.visible = false; G.island.add(P.p.g);
  const b = new Build(); for (let k = 0; k < 6; k++) for (const x of [-.5, .5]) for (const z of [-.5, .5]) brickAt(b, x, k * .5, z, 1, 1, BRICKC[(k * 2 + (x > 0) + (z > 0) * 3) % 6]); P.tower = b.mesh(); P.tower.scale.y = 1; P.tower.visible = false; G.island.add(P.tower); G.ticks.push(tickPip);
};
function wakeTV(o) {
  const S = G.save, s = o.tv.userData.tv; if (S.tvsOn.includes(o.i)) { G.sfx('click'); G.ui.toast(s.next()); return; } S.tvsOn.push(o.i); const n = S.tvsOn.length; G.sfx('static'); G.later(.5, () => { s.set(1 + (o.i % (CHANNELS.length - 1))); G.sfx('wake'); G.confetti(o.x, o.g.position.y + 2, o.z, 26); G.blipFace('joy', 3); const gift = n === 5 ? 'charger' : n === LOSTN ? 'tvwall' : null; if (gift) G.giveGift(gift); G.say('Blip', gift ? `${n} lost TVs are back on! You got a gift: ${GIFTS[gift].name}!` : `You found a lost TV! ${n} of ${LOSTN}.`, { quick: true, face: 'joy' }); G.persist(); G.ui.refresh(); });
}
// Pip shouts for help from the top of a tower. Build steps, or glide down to him.
function tickPip(dt) {
  const K = G.pip, S = G.save, g = K.p.g, P = G.P.pos; K.t += dt;
  if (K.st === 'off') { if (!G.isDone('rescue') || K.t < (K.n ? 150 : 8) || !K.spots.length) return; const s = K.spots[S.pip % K.spots.length]; if (Math.hypot(s.x - P.x, s.z - P.z) < 14) { K.t -= 10; return; } K.s = s; K.top = s.y + 3; K.tower.position.set(s.x, s.y, s.z); K.col = G.addCol({ x: s.x, z: s.z, hx: 1, hz: 1, y0: s.y - 1, y1: K.top }); K.tower.visible = g.visible = true; g.position.set(s.x, K.top, s.z); K.st = 'help'; K.t = 0; K.p.feel('scared'); K.p.pose = 'help'; return; }
  const d = Math.hypot(g.position.x - P.x, g.position.z - P.z); g.visible = K.tower.visible = d < 120; if (d < 60) G.animPerson(K.p, dt);
  if (K.st === 'help') {
    g.rotation.y = Math.atan2(P.x - g.position.x, P.z - g.position.z); const near = d < 34 && G.mode === 'play' && !G.lock; if (near !== K.near) { K.near = near; G.ui.bubble(near ? 'HELP! I am up too high!' : null, () => G.screenPos(g.position.x, g.position.y + 1.9, g.position.z)); if (near && !K.said) { K.said = true; G.sfx('help'); G.say('Blip', 'Pip is stuck! Build steps with your bricks, or glide down to him.', { quick: true, face: 'wow' }); } }
    if (d < 2.3 && Math.abs(P.y - K.top) < 1 && G.P.ground) { K.st = 'safe'; K.t = 0; K.near = null; S.pip++; K.p.feel('happy'); K.p.pose = 'cheer'; G.pose = 'cheer'; G.later(1.6, () => { if (G.pose === 'cheer') G.pose = null; }); G.sfx('win'); G.confetti(g.position.x, K.top + 1.6, g.position.z, 40); G.ui.bubble('You saved me!', () => G.screenPos(g.position.x, g.position.y + 1.9, g.position.z)); const fresh = Object.keys(GIFTS).filter(k => GIFTS[k].tier > 0 && !S.got[k]), id = S.pip % 2 ? pick(fresh.length ? fresh : ['flag', 'bench', 'tree']) : null; if (id) G.giveGift(id); G.speak('You saved me! Thank you, Yo!').then(() => { G.ui.toast(id ? `Pip gave you a gift: ${GIFTS[id].name}!` : 'Pip is safe. You are a real helper!', 3.5); }); G.persist(); G.ui.refresh(); }
  } else if (K.st === 'safe') { if (K.t > 4.5 && !K.low) { K.low = true; G.ui.bubble(null); } if (K.t > 4.5) { const k = Math.min(1, (K.t - 4.5) / 1.4); K.p.pose = 'run'; K.p.sp = 5; g.rotation.y = .8; g.position.set(K.s.x + Math.sin(.8) * k * 5, Math.max(heightAt(g.position.x, g.position.z), K.top + Math.sin(k * Math.PI) - k * 4), K.s.z + Math.cos(.8) * k * 5); if (k >= 1 && (d > 26 || K.t > 26)) { const on = Math.hypot(K.s.x - P.x, K.s.z - P.z) < 1.8; if (on) return; G.delCol(K.col); G.puff(g.position.x, g.position.y + .5, g.position.z, 0xffffff, 14); K.tower.visible = g.visible = false; K.low = K.said = false; K.st = 'off'; K.t = 0; K.n = 1; } else if (k >= 1) K.p.pose = 'wave'; } }
}
