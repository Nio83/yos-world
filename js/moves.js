// Dances and other things Yo can do with his body. Add a dance by adding one line to DANCES.
'use strict';
const TAU = Math.PI * 2;
// Each dance: id, name, picture, and a move. T = the body parts, b = the beat (goes up by 1 on every beat), s = side to side with the beat.
const DANCES = [
  { id: 'bounce', n: 'Bounce', pic: '🙌', notes: [0, 2, 4, 2], move(T, b, s) { const up = Math.floor(b) % 2; T.y = Math.abs(s) * .26; T.az = up ? 2.7 : .7; T.bz = up ? -.7 : -2.7; T.lx = s * .25; T.rx = -s * .25; T.hz = s * .15; } },
  { id: 'robot', n: 'Robot', pic: '🤖', notes: [0, 0, 7, 5], move(T, b) { const k = Math.floor(b * 2) % 8; T.q = .5; T.ax = [-1.57, -1.57, 0, 0, -1.57, -2.9, -1.57, 0][k]; T.bx = [0, -1.57, -1.57, -1.57, -2.9, -1.57, 0, 0][k]; T.az = k % 2 ? .1 : .5; T.bz = k % 2 ? -.5 : -.1; T.ry = [-.6, -.6, 0, 0, .6, .6, 0, 0][k]; T.hy = [.5, 0, -.5, 0, .5, 0, -.5, 0][k]; T.y = k % 2 ? 0 : -.05; } },
  { id: 'wave', n: 'Wave', pic: '🌊', notes: [0, 2, 4, 5], move(T, b) { const w = b * Math.PI; T.az = 1.57 + Math.sin(w) * .75; T.bz = -1.57 + Math.sin(w + .9) * .75; T.sx = Math.sin(w * .5) * .16; T.rz = Math.sin(w * .5) * .16; T.hz = -Math.sin(w * .5) * .2; T.y = Math.abs(Math.sin(w * .5)) * .05; } },
  { id: 'spin', n: 'Spin', pic: '🌀', notes: [4, 5, 7, 9], move(T, b, s) { T.ry = b * Math.PI; T.q = .6; T.az = 1.5; T.bz = -1.5; T.y = Math.abs(s) * .1; T.lx = -.35; } },
  { id: 'disco', n: 'Disco', pic: '🕺', notes: [0, 4, 2, 5], move(T, b, s) { const up = Math.floor(b) % 2; T.az = .75; T.bz = up ? -2.35 : .55; T.bx = up ? -.35 : -.9; T.rz = up ? .16 : -.12; T.sx = up ? -.1 : .1; T.hy = up ? .5 : -.3; T.hx = up ? -.25 : .2; T.lx = up ? -.25 : 0; T.y = Math.abs(s) * .05; } },
  { id: 'twist', n: 'Twist', pic: '🌪️', notes: [0, 2, 3, 4], move(T, b, s) { T.ry = s * .85; T.hy = -s * .8; T.ax = -1.1 - s * .5; T.bx = -1.1 + s * .5; T.y = -.07 + Math.cos(b * Math.PI / 2) * .06; T.lx = -.22; T.rx = .22; T.bend = .12; } },
  { id: 'swing', n: 'Swing', pic: '💃', notes: [2, 4, 5, 4], move(T, b) { const s = Math.sin(b * TAU); T.q = .55; T.az = s * 1.05; T.bz = s * 1.05; T.ax = T.bx = Math.floor(b * 2) % 2 ? -.45 : .35; T.sx = s * .17; T.rz = s * .12; } },
  { id: 'kick', n: 'Kick', pic: '🦵', notes: [0, 4, 0, 7], move(T, b, s) { const f = Math.floor(b) % 2, k = Math.sin((b % 1) * Math.PI); T.lx = f ? -1.35 * k : 0; T.rx = f ? 0 : -1.35 * k; T.ax = T.bx = -1.45; T.az = -.25; T.bz = .25; T.y = Math.abs(s) * .12; T.bend = -.12; } },
  { id: 'chicken', n: 'Chicken', pic: '🐔', notes: [0, 0, 2, 0], move(T, b) { const s = Math.abs(Math.sin(b * TAU)); T.az = .5 + s * .95; T.bz = -.5 - s * .95; T.ax = T.bx = .5; T.hx = Math.sin(b * TAU) * .4; T.bend = .35; T.y = -.1 + s * .05; T.ry = Math.floor(b / 4) % 2 ? .5 : -.5; } },
];
const MIX = { id: 'mix', n: 'Mix it up', pic: '🎲' };
const danceNow = b => { const D = G.dance; return D?.id === 'mix' ? DANCES[(Math.floor(b / 8) * 4 + 1) % DANCES.length] : DANCES.find(d => d.id === D?.id) || DANCES[0]; };
const BPS = 1.95; // beats in a second

// Poses used outside the dances. p = how far along his step is.
G.MOVES = {
  dance(T, p, P) { const b = Math.max(0, G.beat() + (P.late || 0)), d = P.dance || danceNow(b); T.ax = T.bx = 0; T.q = 1 - Math.exp(-24 * (G.dt || .016)); d.move(T, b, Math.sin(b * Math.PI)); },
  salute(T) { T.bz = -.75; T.bx = -2.45; T.hx = -.12; },
  shout(T) { T.ax = T.bx = -2.25; T.az = -.35; T.bz = .35; T.hx = -.2; T.bend = -.1; },
  toss(T) { T.bx = -2.7; T.bz = -.2; T.bend = -.1; },
  reach(T) { T.ax = T.bx = -1.9; T.bend = .3; },
  crouch(T, p) { T.lx = -1.2; T.rx = .3; T.y = -.28; T.bend = .4; T.ax = -1 + Math.sin(p * 4) * .25; T.bx = -1 - Math.sin(p * 4) * .25; },
  five(T) { T.bx = -2.5; T.bz = -.15; T.bend = .05; },
  star(T) { T.az = 2.1; T.bz = -2.1; T.lx = .5; T.rx = -.5; T.hx = -.2; },
  drum(T, p) { T.ax = -1.1 + Math.sin(p * 6) * .4; T.bx = -1.1 - Math.sin(p * 6) * .4; T.bend = .18; },
  // under water
  hover(T, p) { T.lx = Math.sin(p) * .32 + .12; T.rx = -Math.sin(p) * .32 + .12; T.az = 1 + Math.sin(p) * .3; T.bz = -1 - Math.sin(p) * .3; T.ax = T.bx = -.35; T.y = Math.sin(p * .7) * .06; T.bend = .12; },
  dive(T, p, P) { const f = p * (P.sp > 2 ? 2.1 : 1.4); T.lx = Math.sin(f) * .5; T.rx = -Math.sin(f) * .5; T.bend = 1.42; T.hx = -.7; const st = Math.sin(p * .8); T.ax = T.bx = -1.5 - st * 1.4; T.az = .15 + Math.max(0, -st) * .9; T.bz = -T.az; T.y = -.1; },
  ride(T) { T.bend = 1.1; T.ax = T.bx = -2.5; T.lx = T.rx = .15; T.hx = -.65; },
};
const _yo = { pose(p, s = 1.4) { G.pose = p; G.later(s, () => { if (G.pose === p) G.pose = null; }); } };
G.act1 = _yo.pose; // Yo does one move for a moment

G.initMoves = () => {
  const bar = el('dancebar'); bar.innerHTML = [...DANCES, MIX].map(d => `<button data-d="${d.id}"><i>${d.pic}</i>${d.n}</button>`).join('');
  bar.querySelectorAll('button').forEach(b => tapOn(b, () => { if (!G.dance) return; G.dance.id = b.dataset.d; G.save.dance = b.dataset.d; markDance(); G.sfx('pop'); const p = G.P.pos; G.puff(p.x, p.y + 1, p.z, [0xffe23d, 0xff5fa2, 0x7ff5ff], 10, { s: 3 }); }));
  G.ticks.push(tickDance);
};
const markDance = () => el('dancebar').querySelectorAll('button').forEach(b => { const on = b.dataset.d === G.dance?.id; b.classList.toggle('sel', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
// The beat, never below 0 (the dances count steps from it). It follows the sound clock when there is sound, so the feet and the music stay together.
G.beat = () => { const D = G.dance; if (!D) return G.t * BPS; return Math.max(0, D.a0 != null && ac?.state === 'running' ? (ac.currentTime - D.a0) * BPS : (G.t - D.t0) * BPS); };
G.startDance = o => {
  const P = G.P, q = o.g.position, on = ac?.state === 'running'; G.dropCarry?.(); G.walkTo = null;
  G.dance = { o, id: G.save.dance || 'bounce', t0: G.t, a0: on ? ac.currentTime + .08 : null, n: 0, pals: [] }; G.doing = { label: 'Stop', icon: 'out', only: true, act: G.stopDance };
  // He goes to the middle of the floor and faces the player.
  const a = P.pos.clone(), wide = innerWidth > innerHeight ? 1.75 : 1.35; G.tween(.35, k => { if (!G.dance) return; P.pos.x = lerp(a.x, q.x, k); P.pos.z = lerp(a.z, q.z, k); }); P.sp = 0; P.yaw = G.camYaw; G.pose = 'dance'; G.camPitch = .24;
  // Friends he has helped come and dance too, and so does the puppy.
  const done = G.folk.filter(f => G.isDone(G.folkQuest(f.n)?.id)), errand = G.errand?.who; shuffle(done.filter(f => f !== errand)).slice(0, 2).forEach((f, i) => { const s = i ? 1 : -1, c = G.camYaw, x = q.x + Math.cos(c) * s * wide - Math.sin(c) * .5, z = q.z - Math.sin(c) * s * wide - Math.cos(c) * .5; f.p.g.position.set(x, G.floorAt(x, z, q.y + 1), z); f.p.g.rotation.y = c; f.p.late = i ? .08 : -.06; G.puff(x, q.y + 1, z, [0xffffff, 0xffe23d], 14, { s: 3 }); f.dancing = true; G.dance.pals.push(f); });
  markDance(); G.sfx('pop'); G.blipFace('joy', 6); G.ui.refresh();
  if (!G.save.danced) { G.save.danced = true; G.speak('Pick a dance!'); G.ui.toast('Pick a dance!'); }
};
G.stopDance = () => {
  const D = G.dance; if (!D) return; G.dance = null; G.doing = null; if (G.pose === 'dance') G.pose = null;
  D.pals.forEach(f => { f.dancing = false; const p = f.p.g.position; G.puff(p.x, p.y + 1, p.z, 0xffffff, 10); p.set(f.home[0], heightAt(...f.home), f.home[1]); }); G.ui.refresh();
};
function tickDance() {
  const D = G.dance; if (!D) return; if (G.mode !== 'play' || G.P.car || G.inZone || !G.placed.includes(D.o)) { G.stopDance(); return; } G.idle = 0;
  if (D.a0 == null || ac?.state !== 'running') return; musT = G.t + 2.5; // the quiet music waits
  // Drums, bass and a tune, planned a little ahead so they never stumble.
  while (D.a0 + D.n / BPS / 2 < ac.currentTime + .14) {
    const n = D.n++, t = Math.max(0, D.a0 + n / BPS / 2 - ac.currentTime), d = danceNow(n / 2), beat = n >> 1, root = [130.8, 98, 110, 87.3][(beat >> 2) & 3];
    if (n % 2 === 0) { tone(130, .16, 'sine', t, .3, 45); if (beat % 2) { hiss(.12, .14, 1900, t); } } else hiss(.05, .07, 7000, t, 'highpass');
    if (n % 4 !== 3) tone(root * (n % 4 === 2 ? 2 : 1), .2, 'triangle', t, .13);
    const tune = d.notes[(n >> 1) % 4]; if (n % 2 === 0 || n % 8 === 5) tone(N[(tune + (n % 16 > 11 ? 2 : 0)) % 11] * 2, .16, 'square', t, .022);
  }
}
