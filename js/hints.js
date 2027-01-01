// Animal hints. Each animal tells Yo one true fact, then a hint that fits something he still has left to do, and lights the way to it.
'use strict';

const LANDPALS = {
  bunny: { n: 'Bunny', facts: ['Bunnies jump and twist in the air when they are happy.', 'A bunny\'s teeth never stop growing. Chewing keeps them short.', 'Bunnies thump their feet to warn their friends.'] },
  bird: { n: 'Bird', facts: ['Many of my bones are hollow. That makes me light, so I can fly.', 'Birds are related to dinosaurs!', 'Some birds fly all the way across the ocean.'] },
  crab: { n: 'Crab', facts: ['Crabs have ten legs, if you count the claws.', 'When a crab grows, it climbs out of its old shell.', 'Some crabs wave their claws to say hello.'] },
  penguin: { n: 'Penguin', facts: ['Penguins cannot fly, but they swim very fast.', 'Penguins slide on their bellies to go fast on the ice.', 'Some penguin dads hold the egg on their feet to keep it warm.'] },
};
// Ways to do well in each quest.
const QTIPS = {
  watch: ['Keep your hands still, and count slowly in your head. Only green means catch.', 'If the light turns orange, it is a trick! Keep waiting for green.'],
  signal: ['Say the colors out loud, in order. Then tap them in the same order.', 'Point to each pad with your eyes first. Then tap.'],
  truck: ['Close your eyes and picture doing it. What do you do first?', 'Look at every card before you pick one.'],
  rescue: ['Look at the face, and listen to the words. They tell you how somebody feels.', 'Ask yourself: what would help me if I felt like that?'],
  shop: ['Look at the picture first. Then say the whole sentence out loud.', 'Find the word that starts the sentence. Then find what you want.'],
  copy: ['Look at just one spot on the model. Match that brick, then go to the next one.', 'Say the brick color out loud while you look for it.'],
  talk: ['Listen for the big word. Then pick an answer about the same thing.', 'If they ask a question, find the answer that tells them what they want to know.'],
  road: ['Stop first. Look one way, then the other way. Go when no cars are coming.', 'If somebody says hurry, you can still wait. Safe is better than fast.'],
  dive: ['Think about the job. What do you need to do? Pick the thing that does it.', 'Look at each thing and ask: what is it for?'],
  final: ['It uses everything you learned. Go slow, and do one part at a time.'],
};
const HTIPS = {
  trail: 'Look at the next gold coin, not at your ship.', rings: 'Aim for the middle of the next ring before you get to it.', rocks: 'Shoot the closest rock first. The red ring shows you which one.',
  rescue: 'Fly to the astronauts. Shoot the rocks that are in your way.', gates: 'Look for the hole early, and make small moves.', boss: 'Tap the button when he throws a rock. It flies right back at him!',
  count: 'Work out the answer first. Then steer to that number.',
};

// Everything he could use a hint for right now. w = how much it matters. x and z = where the light goes.
function hintList() {
  const S = G.save, P = G.P.pos, sea = !!G.deep, L = [], add = (id, w, text, o = {}) => L.push({ id, w, text, deep: false, ...o }), near = A => A.slice().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
  // Quests: the next one, and any that have been hard for him.
  const next = G.nextMain(), quest = G.openQuests();
  for (const q of quest) {
    const T = QTIPS[q.id]; if (!T || !q.open) continue; const s = S.skills[q.id], hard = !!s && (s.help === 3 || s.run < 0); if (q.done && !hard) continue;
    const n = (S.tips['q-' + q.id] || 0) % T.length; add('q-' + q.id, hard ? 6 : q.id === next?.id ? 4 : 3, `${q.title} can be tricky. ${T[n]}`, { x: 0, z: -14, goal: `Try ${q.title}`, icon: q.icon, ok: () => true });
  }
  // Star Hop: the next planet, or one with stars left to win.
  if (G.hopAt && G.HOPS) { const st = S.hop?.stars || {}; let i = G.HOPS.findIndex((p, k) => !st[k]); if (i < 0) i = G.HOPS.findIndex((p, k) => st[k] < 3); if (i >= 0) add('hop' + i, i ? 3 : 2, `In Star Hop, fly to ${G.HOPS[i].n}. ${HTIPS[G.HOPS[i].kind]}`, { ...at(G.hopAt), goal: `Fly to ${G.HOPS[i].n}`, icon: '🚀' }); }
  if (G.raceAt) { const won = Object.keys(S.race?.cup || {}).length; if (won < 4) add('race', S.race?.runs ? 1.6 : 2.6, S.race?.runs ? 'Win a race on all four tracks to earn the Racing Cup!' : 'Look for the big red race gate. You can race your own cars there!', { ...at(G.raceAt), goal: 'Race at the Speedway', icon: '🏁' }); }
  if (G.calcAt) add('calc', S.calc?.shifts ? 1.7 : 3.2, S.calc?.shifts ? 'People need a Human Calculator! It pays twice as many Yo Bucks as the other games.' : 'Look for the giant calculator with a face. Walk in, and you turn into a calculator!', { ...at(G.calcAt), goal: 'Be the Human Calculator', icon: '🧮' });
  if (G.shopAt && !Object.keys(REALCARS).some(k => S.got[k])) add('newcars', 2.7, 'There are new cars at the Yo Shop! Look for the Toyota Camry, the Kia Rio, and two Dodge Challengers.', { ...at(G.shopAt), goal: 'See the new cars', icon: '🚗' });
  // His rooms and the stores
  if (S.rooms && G.store == null) { const H = PLACES.house, R = S.rooms, lot = k => ({ x: STORELOTS[k].x, z: STORELOTS[k].z - 9 }); if (!S.stores?.grocery) add('grocery', 3.1, 'There is a big big grocery store past your house. You can push a cart and scan the food yourself!', { ...lot('grocery'), goal: 'Visit the grocery store', icon: '🛒' }); else if (!S.stores.lv) add('slist', 2.2, 'The helper in the grocery store has a shopping list. Find everything on it to earn Yo Bucks!', { ...lot('grocery'), goal: 'Help with the shopping', icon: '📝' }); if (!S.stores?.walmart) add('walmart', 3, 'Walmart is open! It has toys, TVs and watches that show the real time.', { ...lot('walmart'), goal: 'Visit Walmart', icon: '🧸' });
    if (!R.cars) add('cartower', 3.1, 'There is a glass car tower on the side of your house. Drop in the big coin, and a car rides down!', { x: H.x - 15.9, z: H.z + 6.4, goal: 'Try the car tower', icon: '🪙' }); if (!R.glow) add('wires', 2.4, 'Your house has an electrical room. Fix the wires there, and lights turn on along your roof!', { x: H.x + 9, z: H.z - 1.8, goal: 'Fix the wires at home', icon: '💡' }); if (!Object.keys(R.made).length) add('cook', 2.3, 'You can cook in your kitchen! Bread and cheese make a grilled cheese.', { x: H.x - 11.5, z: H.z + 2, goal: 'Cook in your kitchen', icon: '🍳' }); if (!R.art.length) add('paint', 2.2, 'Your work room has a computer. Draw a picture on it, and hang it on your wall!', { x: H.x + 4.2, z: H.z - 9, goal: 'Draw on your computer', icon: '🖥️' }); }
  G.energyHint(add);
  if (G.skiAt) add('ski', S.ski?.runs ? 1.6 : 2.4, 'There is a ski gate on top of the snowy mountain. Ski down, weave the flags, and jump the ramps!', { ...at(G.skiAt), goal: 'Ski down the mountain', icon: '⛷️' });
  // Somebody needs him.
  const E = G.errand; if (E?.st === 'find' && !E.held) { const w = E.want[E.i]; add('errand', 7, `${E.who.n} needs the ${w.c[0]} ${w.name}. Look for two things: the color, and what it is. It is ${w.q.say}.`, { ...at(w.q), goal: `Find the ${w.c[0]} ${w.name}`, icon: '🔎', ok: () => E.st === 'find' && !E.held && E.want[E.i] === w, use: () => { E.helped = true; } }); }
  if (G.pip?.st === 'help') add('pip', 6, 'Pip is stuck up high! Put down one brick, then two, then three. Now you have stairs!', { ...at(G.pip.s), goal: 'Help Pip', icon: '🆘', ok: () => G.pip.st === 'help' });
  // Things to find on the island.
  if (S.glider && S.rings.length < G.courses.length) { const o = near(G.courses.filter(c => !S.rings.includes(c.i)).map(c => ({ ...at(c.pad), i: c.i, name: c.name }))); add('ring' + o.i, 3, `Try the ${o.name}. The wind holds you up, so you only need to steer. Turn early for the next ring!`, { ...at(o), goal: `Fly the ${o.name}`, icon: '🪂' }); }
  const sp = near(G.sparks.filter(s => s.on)); if (sp) add('spark', 2.5, `You need ${8 - S.sparks.length % 8} more ${S.sparks.length % 8 === 7 ? 'spark' : 'sparks'} for a gift. I know where one is hiding!`, { ...at(sp), goal: 'Find the spark', icon: '💠', ok: () => sp.on });
  if (S.got.zevo) { const b = BUGS.filter(b => !S.bugs[b.id]).sort((a, c) => (a.rare || 0) - (c.rare || 0))[0]; if (b) { const r = b.at != null && REGIONS[b.at], H = PLACES.house; add('bug-' + b.id, 2.5, b.night ? `The ${b.n} only comes out at night. Sleep in your bed until it is dark. Then take your Zevo outside.` : b.rare ? `The ${b.n} is very rare. Keep your Zevo with you, and look at every bug you pass.` : `You do not have a ${b.n} yet. Take your Zevo ${r ? `to ${r.name}` : 'for a walk'}.`, b.night ? { x: H.x, z: H.z, goal: 'Sleep until dark', icon: '🌙' } : r ? { x: r.x, z: r.z, goal: `Find a ${b.n}`, icon: '🪰' } : {}); } }
  if (FISH.some(f => !S.fish[f.id])) add('fish', 2, 'You can catch more kinds of fish at the dock. Wait for the big splash. Then pull right away!', { ...at(G.dock), goal: 'Go fishing', icon: '🎣' });
  if ((S.spots.sand || 0) < 5) add('sand', 1.5, `The sand castle on the beach needs ${5 - (S.spots.sand || 0)} more ${S.spots.sand === 4 ? 'scoop' : 'scoops'} of sand. Can you finish it?`, { ...at(G.sandAt), goal: 'Build the sand castle', icon: '🏖️' });
  if ((S.spots.snow || 0) < 4) add('snow', 1.5, 'There is a snowman to build up on the peak. Start with the biggest ball!', { ...at(G.snowAt), goal: 'Build the snowman', icon: '⛄' });
  if (!S.spots.dived && G.diveAt) add('dive', 3, 'There is a whole world under the pond! Go to the diving board, and jump in.', { ...at(G.diveAt), goal: 'Dive in the pond', icon: '🤿' });
  if (G.caveAt && !S.cave?.seen) add('cave', 3.2, 'There is a cave at the bottom of Signal Peak. Follow the lanterns, and walk inside!', { ...at(G.caveAt), goal: 'Find the cave', icon: '🪨' });
  if (G.treeAt && !S.treetop?.seen) add('treetop', 2.9, 'There is a giant tree in Brick Woods with a village in the leaves. Climb the rope ladder!', { x: G.treeAt.lx, z: G.treeAt.lz, goal: 'Climb the treetop village', icon: '🌳' });
  if (G.dinoAt && !S.dinos?.seen) add('dinos', 2.9, 'A stone arch in Brick Woods leads to Hidden Dino Valley. Walk through it!', { ...at(G.dinoAt), goal: 'Find Dino Valley', icon: '🦕' });
  if (G.cloudAt && !S.clouds?.seen) add('clouds', 2.8, 'A hot-air balloon on the meadow can fly you to the Cloud Kingdom!', { ...at(G.cloudAt), goal: 'Ride the balloon', icon: '🎈' });
  if (G.reefAt && !(S.reef && S.reef.seen)) add('reef', 2.8, 'There is a coral reef under the beach! Walk to the little dive dock, and tap Dive!', { ...at(G.reefAt), goal: 'Dive to the coral reef', icon: '🪸' });
  if (G.shopDoor && !S.workshop?.seen) add('workshop', 2.7, 'A secret toy workshop is hidden near the meadow. Look for the colorful door!', { x: G.shopDoor.front?.x ?? G.shopDoor.x, z: G.shopDoor.front?.z ?? G.shopDoor.z, goal: 'Find the workshop', icon: '🧸' });
  // Somebody in every world has jobs for him.
  if (G.JOBS) for (const [w, a, o] of [
    ['cave', G.caveAt, { text: 'Digger the mole lives in the cave. He needs help with three jobs. One is a ride in a mine cart!', goal: 'Help Digger in the cave', icon: '⛏️' }],
    ['tree', G.treeAt && { x: G.treeAt.lx, z: G.treeAt.lz }, { text: 'Hazel the squirrel lives up in the treetop village. Her friends want to play hide and seek!', goal: 'Help Hazel in the treetops', icon: '🐿️' }],
    ['dino', G.dinoAt, { text: 'Ranger Rex has an egg in Dino Valley. You can raise the baby dino, and ride him when he grows up!', goal: 'Help Ranger Rex', icon: '🥚' }],
    ['sky', G.cloudAt, { text: 'Nimbus the little cloud needs help in the Cloud Kingdom. Shh! Can you tiptoe past the storm?', goal: 'Help Nimbus in the clouds', icon: '☁️' }],
    ['reef', G.reefAt, { text: 'Coral the octopus has a dolphin you can ride! Look for her in the reef.', goal: 'Help Coral in the reef', icon: '🐬' }],
    ['shop', G.shopDoor && { x: G.shopDoor.front?.x ?? G.shopDoor.x, z: G.shopDoor.front?.z ?? G.shopDoor.z }, { text: 'Bolt the robot runs the toy workshop. He has three jobs for a clever builder!', goal: 'Help Bolt in the workshop', icon: '🤖' }],
  ]) if (a && Jobs.did(w) < 3) add('jobs-' + w, 2.7, o.text, { x: a.x, z: a.z, goal: o.goal, icon: o.icon });
  if ((S.bucks || 0) >= 100) add('shop', 1.5, 'You have lots of Yo Bucks. The Yo Shop has something for you!', { ...at(G.shopAt), goal: 'Visit the Yo Shop', icon: '🛍️' });
  // Under the pond. The deep part needs scuba gear or the submarine.
  if (S.spots.dived) {
    const far = hasScuba() || !!G.deep?.veh?.sub, can = z => far || z > -24, sadd = (id, w, text, x, z, o) => { if (can(z)) add(id, w, text, { deep: true, x: DX + x, z, ...o }); };
    const left = PEARLS.map((p, i) => ({ i, x: DX + p[0], z: p[2], h: p[1] })).filter(p => !S.pearls.includes(p.i)), pl = near(left.filter(p => can(p.z)));
    if (pl) add('pearl', 3, pl.h > 6 ? 'Some pearls are not on the sand. Look up high! One is floating near here.' : 'Pearls glow pink. One is hiding close to the sand. Swim down low!', { deep: true, x: pl.x, z: pl.z, goal: 'Find the pearl', icon: '🦪', ok: () => !S.pearls.includes(pl.i) });
    if (!far) add('scuba', 4, 'Do you want to go deeper? Marlo has scuba gear. Do his Dive School quest at the Big Screen!', { x: 0, z: -14, goal: 'Do Dive School', icon: '🤿', ok: () => !hasScuba() });
    if (!far && sea) { const v = near(VENTS.map(v => ({ x: DX + v[0], z: v[1] }))); add('air', 3, 'Running out of air? Swim into the bubbles that come out of the sand. They fill you up!', { deep: true, x: v.x, z: v.z, goal: 'Find the bubbles', icon: '🫧' }); }
    if (!S.spots.baby) sadd('baby', 5, 'A baby turtle is caught in a net! Swim close, and pull the net three times.', 15, 15, { goal: 'Help the baby turtle', icon: '🐢', ok: () => !S.spots.baby });
    if (!S.spots.deepOn) sadd('cry', 5, 'There is a giant crystal at the very end of the deep part. It is asleep. Go and wake it up!', 0, -138, { goal: 'Wake the giant crystal', icon: '💎', ok: () => !S.spots.deepOn });
    if (!S.spots.chest) sadd('chest', 5, 'Look next to the sunken ship. There is a treasure chest, and nobody has opened it!', 17, -104, { goal: 'Open the treasure', icon: '🎁', ok: () => !S.spots.chest });
    const f = SEA.find(s => !S.sea[s.id] && (far || !/deep|dark/.test(s.where))); if (f) { const c = sea && G.deepW.pals.find(c => c.id === f.id); add('sea-' + f.id, 3.5, `You have not met the ${f.n} yet. Look here: ${f.where[0].toLowerCase()}${f.where.slice(1)}.`, { deep: true, ...(c ? { get x() { return DX + c.o.position.x; }, get z() { return c.o.position.z; } } : {}), goal: `Meet the ${f.n}`, icon: f.pic, ok: () => !S.sea[f.id] }); }
  }
  // Inside the cave: leftover chests, crystals, fossils, paintings, and the hidden chamber.
  if (G.cave && S.cave) {
    const C = S.cave, W = G.caveW, cadd = (id, w, text, x, z, o) => add(id, w, text, { cave: true, x: CX + x, z, ...o });
    const chest = (W?.chests || []).find(c => !C.chests.includes(c.i) && (!c.secret || C.secret)); if (chest) cadd('cavechest' + chest.i, 5, chest.secret ? 'The hidden chamber is open. A grand old chest is waiting inside!' : 'An old treasure chest is hiding in this cave. Walk close and open it!', chest.x, chest.z, { goal: 'Open the chest', icon: '🎁', ok: () => !C.chests.includes(chest.i) });
    const gem = (W?.gems || []).find(g => !C.gems.includes(g.i)); if (gem) cadd('cavegem', 3.4, 'Glowing crystals grow on the cave walls. Walk into one to collect it!', gem.x, gem.z, { goal: 'Find a crystal', icon: '💎', ok: () => !C.gems.includes(gem.i) });
    const fos = (W?.fossils || []).find(g => !C.fossils.includes(g.i)); if (fos) cadd('cavefos', 3.2, 'Look for fossils in the rock. They look like old bones and shells.', fos.x, fos.z, { goal: 'Find a fossil', icon: '🦴', ok: () => !C.fossils.includes(fos.i) });
    if (!C.secret) cadd('cavesecret', 4.4, C.braziers.length < 3 ? 'Light the three ancient braziers. Then the hidden chamber will open!' : 'Ring the crystal chimes. They help wake the hidden door!', 0, -28, { goal: C.braziers.length < 3 ? 'Light the braziers' : 'Ring the chimes', icon: '🔥', ok: () => !C.secret });
  }
  return L;
}
const at = s => ({ x: s.x, z: s.z });

// The best hint for now: what matters most, close to the kind of place he is in, and not the one he just heard.
function pickHint() {
  const S = G.save, sea = !!G.deep, cave = !!G.cave, L = hintList(), score = h => h.w * ((h.deep === sea && !!h.cave === cave) ? 1.6 : .6) / (1 + 1.5 * (S.tips[h.id] || 0)) * (h.id === G.tipLast ? .2 : 1) * (.85 + Math.random() * .3);
  return L.map(h => [score(h), h]).sort((a, b) => b[0] - a[0])[0]?.[1];
}
G.hintFrom = async who => {
  const S = G.save, h = pickHint(); if (!h) { await G.say(who, 'You found everything I know about. Wow, Yo!', { btn: 'Yay!' }); return; }
  const here = h.x != null && h.deep === !!G.deep && !!h.cave === !!G.cave; await G.say(who, `Here is a hint. ${h.text}`, { btn: here ? 'Show me' : 'Thank you' });
  S.tips[h.id] = (S.tips[h.id] || 0) + 1; G.tipLast = h.id; h.use?.(); G.persist(); if (h.x != null) { G.tip = h; h.t = 120; if (here) { G.setGoal(); G.showWay(); G.sfx('spark'); } }
};

// ---------- The light that shows the way ----------
const tipOn = () => G.tip && G.tip.deep === !!G.deep && !!G.tip.cave === !!G.cave && (!G.inZone || !!G.deep || !!G.cave);
{ const wrap = k => { const f = G[k]; G[k] = () => { if (tipOn()) { G.goal = G.tip; G.ui.goal(G.tip.goal, G.tip.icon); } else f(); }; }; wrap('deepGoal'); const f = G.setGoal; G.setGoal = () => { f(); if (tipOn() && G.save.met) { G.goal = G.tip; G.ui.goal(G.tip.goal, G.tip.icon); } }; }
G.tickTip = dt => {
  const B = G.tipBeam, h = G.tip, on = tipOn(); B.visible = !!on && G.mode === 'play'; if (!on) return; if (!G.lock) h.t -= dt; const d = Math.hypot(h.x - G.P.pos.x, h.z - G.P.pos.z), found = d < 5;
  if (found || h.t <= 0 || h.ok && !h.ok()) { G.tip = null; B.visible = false; G.setGoal(); if (found && h.t > 0 && !G.lock) { G.sfx('spark'); G.ui.toast('This is the place!', 2.5); } return; }
  B.position.set(h.x, (G.cave ? caveH(h.x - CX, h.z) : G.deep ? deepH(h.x - DX, h.z) : heightAt(h.x, h.z)) + (G.cave ? 8 : 20), h.z); B.material.opacity = .26 + Math.sin(G.t * 3) * .08;
};

// ---------- Land animals: one in every group is brave and likes to talk ----------
G.initHints = () => {
  G.save.tips = G.save.tips || {}; G.save.facts = G.save.facts || {};
  G.tipBeam = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 40, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x8dffb0, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, fog: false })); G.tipBeam.visible = false; G.scene.add(G.tipBeam);
  const K = G.crit; for (const k in K.sets) { const g = K.sets[k][0], b = new Build(); g.brave = true; g.said = 0; g.scale.multiplyScalar(1.35); b.rbox(.62, .4, .08, .07, '#ffffff', 0, 0, 0).cone(.09, .18, 4, '#ffffff', 0, -.26, 0, { rx: Math.PI }); for (const x of [-.16, 0, .16]) b.ball(.045, 1, '#2f6bff', x, 0, .05).ball(.045, 1, '#2f6bff', x, 0, -.05); g.mark = b.mesh(G.mats.solid, false); g.add(g.mark); }
  const pal = () => { const g = K.now && K.L[0]; return g && g.visible && !G.inZone ? g : null; };
  G.ticks.push(() => { const g = pal(); if (!g) return; g.mark.position.y = (K.now === 'penguin' ? 1.4 : K.now === 'bunny' ? 1.2 : .9) + Math.sin(G.t * 2.4) * .05; g.mark.rotation.y = G.camYaw - g.rotation.y; g.mark.visible = !G.lock; });
  G.things.push({ get x() { return pal()?.position.x ?? 1e6; }, get z() { return pal()?.position.z ?? 1e6; }, get y() { return pal()?.position.y; }, r: 3.4, get first() { const g = pal(); return !!g && !(g.said && G.t - g.said < 60); }, label: 'Talk', icon: 'talk', act: () => talkPal(pal()) });
};
// A close look from the side, so Yo and the animal are both in view. It picks an open side: no walls, hills or other animals in the way.
function sideView(g) {
  const p = g.position, P = G.P.pos, wide = innerWidth > innerHeight, R = wide ? 6.2 : 7.6, mx = (p.x + P.x) / 2, mz = (p.z + P.z) / 2, my = (p.y + P.y) / 2; let best = null, low = 1e9;
  for (const a of [1.2, -1.2, .8, -.8, 1.7, -1.7]) for (const k of [1, .75]) {
    const dx = Math.sin(G.P.yaw + a) * R * k, dz = Math.cos(G.P.yaw + a) * R * k, cx = mx + dx, cz = mz + dz, cy = Math.max(my + 1.8, heightAt(cx, cz) + 1.2); let bad = Math.abs(cy - my - 1.8) * 2 + (1 - k) * 3 + Math.abs(Math.abs(a) - 1.2);
    for (let i = 2; i <= 6; i++) { const t = i / 6, x = mx + dx * t, z = mz + dz * t, y = lerp(my + .9, cy, t); if (heightAt(x, z) > y - .2) bad += 4; if (G.collide({ x, z }, .4, y - .6)) bad += 6; for (const o of G.crit.L) if (o !== g && o.visible && Math.hypot(o.position.x - x, o.position.z - z) < .9) bad += 2; }
    if (bad < low) { low = bad; best = [cx, cy, cz]; }
  }
  return [best, [mx, my + (wide ? 0 : .1), mz]];
}
async function talkPal(g) {
  if (!g) return; const k = G.crit.now, A = LANDPALS[k], S = G.save, n = S.facts[k] || 0, p = g.position; G.P.yaw = Math.atan2(p.x - G.P.pos.x, p.z - G.P.pos.z); G.P.who.g.rotation.y = G.P.yaw; g.said = G.t; G.lock = true; g.talk = true; G.ui.refresh();
  tone(k === 'bird' ? 2000 : k === 'penguin' ? 420 : 900, .12, 'sine', 0, .08, k === 'bird' ? 2700 : 620); S.facts[k] = n + 1;
  G.blip.g.visible = false; await G.cutTo(...sideView(g), .8); await G.say(A.n, A.facts[n % A.facts.length], { btn: 'Wow!' }); await G.hintFrom(A.n);
  g.said = G.t; g.talk = false; G.blip.g.visible = true; G.camFollow(); G.lock = false; G.ui.refresh();
}
// The Hint button beside a sea friend he already knows.
G.palHint = async c => { if (G.lock || !c) return; c.hold = true; G.lock = true; G.ui.refresh(); G.sfx('soft'); await G.hintFrom(c.n); c.hold = false; G.lock = false; G.ui.refresh(); };
