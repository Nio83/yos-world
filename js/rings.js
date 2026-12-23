// Wind pads: a big fan throws Yo into the sky, then he glides through a loop of rings. It can't be failed.
'use strict';
const RINGN = 8, RINGR = 3, COURSES = [
  { name: 'Beach Loop', x: -48, z: 60, r: 36, c: '#ffc21f' }, { name: 'Canyon Loop', x: 78, z: 4, r: 34, c: '#ff8a2a' }, { name: 'Meadow Loop', x: 22, z: -62, r: 38, c: '#8b4dff' },
];

// Throw Yo upward and open the glider at the top.
G.flyUp = (v = 19) => {
  const P = G.P; if (G.lock || P.car) return false; if (!G.save.glider) { G.say('Blip', 'You need a glider for this. Finish your first quest and it is yours!', { quick: true }); return false; }
  if (P.sitting) G.stand(); G.walkTo = null; P.vy = v; P.ground = P.glide = false; P.jumpT = G.t; G.sfx('boing'); G.puff(P.pos.x, P.pos.y + .3, P.pos.z, 0xffffff, 16);
  G.later(v / 21, () => { if (!P.ground && !P.swim && !P.car && !P.glide && G.mode === 'play') { P.glide = true; P.vy = Math.max(P.vy, 0); G.sfx('glide'); } }); return true;
};

// Ring spots: a circle that starts and ends at the pad and stays clear of the ground.
function ringPath(c, pad) {
  const d = Math.hypot(pad.x, pad.z) || 1, mx = pad.x - pad.x / d * c.r, mz = pad.z - pad.z / d * c.r, a0 = Math.atan2(pad.x - mx, pad.z - mz), L = [];
  for (let i = 0; i < RINGN; i++) { const a = a0 + (i + 1) / (RINGN + .4) * Math.PI * 2, x = mx + Math.sin(a) * c.r, z = mz + Math.cos(a) * c.r; let h = 0; for (let k = -12; k <= 12; k += 3) { const b = a + k / c.r; for (const q of [-4, 0, 4]) h = Math.max(h, heightAt(mx + Math.sin(b) * (c.r + q), mz + Math.cos(b) * (c.r + q))); } L.push({ x, z, a, y: Math.max(pad.y + 7, h + 6) }); }
  for (let n = 0; n < 3; n++) for (let i = 0; i < RINGN; i++) L[i].y = Math.max(L[i].y, (L[i - 1]?.y ?? 0) - 6, (L[i + 1]?.y ?? 0) - 7);
  return L;
}

G.initRings = () => {
  const S = G.save; S.rings = S.rings || []; const geo = new THREE.TorusGeometry(RINGR, .24, 8, 30);
  G.courses = COURSES.map((c, i) => {
    let s; for (let R = 20; R < 60 && !s; R += 12) s = openSpots(40 + i, 1, 1, (x, z) => Math.hypot(x - c.x, z - c.z) < R)[0]; if (!s) return null;
    const g = new THREE.Group(), b = new Build(); b.cyl(2, 2.2, .3, 20, '#4a5068', 0, .15, 0).cyl(1.7, 1.7, .06, 20, '#23262f', 0, .32, 0); for (const [x, z] of [[-2, -2], [2, -2]]) b.cyl(.06, .06, 4.4, 6, '#ffffff', x, 2.2, z).box(.95, .5, .05, c.c, x + .5, 4.05, z); g.add(b.mesh());
    const f = new Build(); for (let k = 0; k < 4; k++) f.box(.5, .05, 1.4, c.c, Math.sin(k * 1.571) * .85, 0, Math.cos(k * 1.571) * .85, { ry: k * 1.571 }); f.cyl(.25, .25, .12, 10, '#ffffff', 0, .02, 0); const fan = f.mesh(); fan.position.y = .42; g.add(fan);
    const o = { ...c, i, g, fan, pad: s, L: ringPath(c, s), n: -1 }; g.position.set(s.x, s.y, s.z); g.rotation.y = Math.atan2(s.x, s.z) + Math.PI; G.island.add(g); for (const x of [-2, 2]) { const a = g.rotation.y, wx = s.x + x * Math.cos(a) - 2 * Math.sin(a), wz = s.z - x * Math.sin(a) - 2 * Math.cos(a); G.addCol({ x: wx, z: wz, r: .2, y0: s.y - 1, y1: s.y + 4, nostand: true }); }
    o.rings = o.L.map(p => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c.c, transparent: true })); m.position.set(p.x, p.y, p.z); m.rotation.y = p.a + Math.PI / 2; m.visible = false; G.island.add(m); return m; });
    G.things.push({ x: s.x, z: s.z, r: 2.8, label: 'Fly', icon: 'up', act: () => startRings(o) }); return o;
  }).filter(Boolean);
  G.ticks.push(tickRings);
};
function startRings(o) { if (!G.flyUp()) return; if (G.course) G.course.n = -1; G.course = o; o.n = 0; o.t = 0; if (!G.save.rings.length && !o.said) { o.said = true; G.say('Blip', 'Steer through the rings. The wind will hold you up!', { quick: true, face: 'joy' }); } }
// While a loop is on, the wind lifts Yo to the height of the next ring. He only has to steer.
G.lift = p => { const o = G.course; if (!o) return null; const q = o.L[o.n]; return clamp((q.y - 1.3 - p.y) * 1.3, -5, 7); };
function tickRings(dt) {
  const p = G.P.pos; for (const o of G.courses) { const d = Math.hypot(o.pad.x - p.x, o.pad.z - p.z), on = G.course === o; o.g.visible = d < 170; if (d < 80) o.fan.rotation.y += dt * (on ? 16 : 5); o.rings.forEach((m, i) => { m.visible = on ? i >= o.n && i < o.n + 3 : !G.course && i === 0 && d < 45; if (!m.visible) return; const nx = i === Math.max(0, o.n); m.material.opacity = nx ? 1 : .4; m.scale.setScalar(on && nx ? 1 + Math.sin(G.t * 5) * .06 : 1); }); }
  const o = G.course; if (!o) return; o.t += dt; const P = G.P, q = o.L[o.n], d = Math.hypot(q.x - p.x, q.z - p.z);
  if (G.lookT < 0) G.camYaw += angDiff(G.camYaw, Math.atan2(q.x - p.x, q.z - p.z) + Math.PI) * (1 - Math.exp((o.t < 1.6 ? -3 : -1.5) * dt)); // turn the view to the next ring
  if (d < RINGR + .6 && Math.abs(p.y + 1.3 - q.y) < RINGR + 1) {
    o.n++; G.sfx('bar', o.n); G.puff(q.x, q.y, q.z, [0xffffff, 0xffc21f], 18, { s: 4 }); G.ui.toast(`${o.n} of ${RINGN} rings`, 1.2);
    if (o.n >= RINGN) { G.course = null; o.n = -1; const S = G.save, first = !S.rings.includes(o.i); if (first) S.rings.push(o.i); const all = S.rings.length === G.courses.length, fresh = Object.keys(GIFTS).filter(k => GIFTS[k].tier > 0 && !S.got[k]), id = !first ? null : all ? 'balloon' : pick(fresh.length ? fresh : ['flag', 'tree']); if (id) G.giveGift(id); G.sfx('win'); G.confetti(p.x, p.y + 2, p.z, 60); G.blipFace('joy', 3); G.say('Blip', id ? `You finished the ${o.name}! You got a gift: ${GIFTS[id].name}!` : `You finished the ${o.name} again! Nice flying.`, { quick: true, face: 'joy' }); G.persist(); G.ui.refresh(); }
    return;
  }
  if (o.t > 2 && (P.ground || P.swim || P.car || G.inZone || G.mode !== 'play' || d > 95)) { G.course = null; o.n = -1; if (G.mode === 'play' && !G.inZone) G.ui.toast('Fly again any time from the wind pad.', 2.5); }
}
