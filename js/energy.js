// Yo's energy. It goes down over a long day. Food brings it back: a small snack from his pocket helps a little, a cooked meal at his table fills it all the way.
// When it is low he walks slower and looks tired. He never has to stop, and nothing bad happens. Grown-ups can turn it off (Menu, Grown-ups, Settings).
'use strict';
const ENERGY = {
  walk: .165, rest: .04, // lost each second. A full battery lasts about ten minutes of playing, the length of a day on the island.
  low: 25, half: .5, // below `low` he slows down, little by little, to `half` of his speed at zero
  good: 45, fast: 1.17, // with at least `good` energy he runs this much faster. In between it fades, so the change is never a jump
  snack: 25, snackTop: 70, meal: 100, // a snack never fills more than snackTop. A cooked meal fills everything.
};
// Food small enough for his pocket, and how much each one gives.
const POCKET = { chocolate: 30, cookie: 25, banana: 25, apple: 25, mandarin: 25, gummy: 20, lollipop: 20, candy: 20 };
(() => {
  const S = () => G.save, on = () => S().set.energy !== false, E = () => S().energy ?? 100, low = () => on() && E() < ENERGY.low, playing = () => G.mode === 'play' && !G.job && S().met, atHome = () => !G.inZone && G.insideHouse(G.P.pos);
  let chip, was = null, told = 0, yawn = 5, lean = 0;
  // How fast he can run right now: 1 is his plain speed. Jobs and glide courses always get exactly that.
  G.tiredK = () => G.job || G.course ? 1 : low() ? lerp(ENERGY.half, 1, E() / ENERGY.low) : on() ? lerp(1, ENERGY.fast, sstep(ENERGY.low, ENERGY.good, E())) : ENERGY.fast;
  G.snackReady = () => low() && !!S().pocket && playing() && !G.P.car && !G.carry && !G.deep && !G.reef;
  const set = v => { S().energy = clamp(v, 0, 100); draw(); };

  // ---------- The little battery on the screen ----------
  const bat = () => { const e = E(), n = e < 1 ? 0 : Math.ceil(e / 20); return `<span class="bat ${e < ENERGY.low ? 'lo' : e < 60 ? 'mid' : ''}">${[0, 1, 2, 3, 4].map(i => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</span>`; };
  const draw = () => { const k = [Math.ceil(E() / 20), E() < 1, low(), E() < 60, S().pocket].join(); if (k === draw.k) return; draw.k = k; chip.innerHTML = bat() + (S().pocket ? `<i>${FOODS[S().pocket].pic}</i>` : ''); };
  G.ui.energy = () => {
    const f = FOODS[S().pocket], s = G.ui.sheet(`<div class="energy"><h2>My energy</h2>${bat()}<p>A snack gives you some energy. A hot meal at home fills it all the way up.</p><h3>In my pocket</h3><div class="pock">${f ? `<i>${f.pic}</i>${f.n}` : 'Empty. Get a small snack from your fridge.'}</div>${f ? '<button class="main" data-a="eat">Eat it now</button>' : '<button class="main" data-a="home">Show me the way home</button>'}</div>`);
    btns(s, { eat: () => G.eatPocket(), home: () => { G.ui.close(); if (G.inZone) { G.ui.toast('Go outside first.'); return; } if (atHome()) { G.ui.fridge(); return; } G.goal = kitchen(); G.ui.goal('Go home and eat', '🍽️'); G.showWay(); } });
  };

  // ---------- Eating ----------
  const picOf = (pic, s) => { const m = G.jobTag(pic, { s, bg: 'rgba(0,0,0,0)' }); G.scene.add(m); return m; }, crunch = t => { hiss(.07, .13, 1500, t); tone(210, .06, 'square', t, .03, 150); };
  const full = (gain, top) => { const a = E(), b = Math.max(a, Math.min(top, a + gain)), tired = a < ENERGY.low; if (!on() || b <= a) return false; was = null; G.tween(1.4, k => set(lerp(a, b, k))).then(() => { G.persist(); G.setGoal(); G.ui.refresh(); }); return tired; };
  // A bite to eat, anywhere. pic: its picture.
  G.eat = (pic, name, gain = ENERGY.snack) => {
    G.ui.close(); G.act1('hold', 1.7); const m = picOf(pic, .42), p = G.P.pos, dx = () => p.x + Math.sin(G.P.yaw) * .5, dz = () => p.z + Math.cos(G.P.yaw) * .5; [0, .32, .64, .96].forEach(crunch);
    G.tween(1.5, k => { m.position.set(dx(), p.y + 1.38, dz()); m.scale.setScalar(.46 * (1 - Math.floor(k * 4) * .24)); }, k => k).then(() => { G.scene.remove(m); m.material.map.dispose(); m.material.dispose(); });
    for (let i = 0; i < 4; i++) G.later(i * .32, () => G.puff(dx(), p.y + 1.3, dz(), [0xffd84a, 0xff8f1f, 0xffffff], 4, { s: 1 })); G.ui.toast(`${pic} Yum! ${name}`); const tired = full(gain, ENERGY.snackTop); G.later(1.6, () => { G.sfx('spark'); if (tired) G.speak('That snack helped! A meal at home will fill you all the way up.'); });
  };
  G.eatPocket = () => { const k = S().pocket; if (!k) return; S().pocket = null; draw(); G.persist(); G.eat(FOODS[k].pic, FOODS[k].n, POCKET[k]); };
  // A cooked meal: he sits down at his kitchen table and eats it from a plate.
  G.eatMeal = async (pic, name) => {
    G.ui.close(); const H = PLACES.house, y = G.houseY + .07, x = H.x - 9.85, z = H.z + 3.35, b = new Build(); b.cyl(.36, .27, .05, 24, '#ffffff', 0, .025, 0).cyl(.25, .25, .02, 24, '#dfe9fb', 0, .05, 0).box(.04, .015, .34, '#c0c9d6', 0, .01, .5).box(.04, .015, .34, '#c0c9d6', 0, .01, -.5);
    const plate = b.mesh(), m = picOf(pic, .7); plate.position.set(x, y + .86, z); G.scene.add(plate); m.position.set(x, y + 1.2, z); G.lock = true; G.dropCarry?.(); G.sit(H.x - 8.95, G.houseY + .55, H.z + 3.35, -Math.PI / 2); G.camYaw = -.85; G.camFollow(true); G.ui.refresh();
    full(ENERGY.meal, 100); for (let i = 0; i < 6; i++) G.later(.5 + i * .42, () => { crunch(0); m.scale.setScalar(.7 * (1 - (i + 1) * .15)); G.puff(x, y + 1.15, z, [0xffd84a, 0xff8f1f, 0xffffff], 4, { s: .9, up: 1.6 }); });
    await wait(3.2); G.scene.remove(m, plate); m.material.map.dispose(); m.material.dispose(); plate.geometry.dispose(); G.lock = false; G.sfx('win'); const p = G.P.pos; G.confetti(p.x, p.y + 1.6, p.z, 22); G.ui.toast(`${pic} ${name}! Yum!`); if (on()) G.speak('What a good meal! You are full of energy.'); G.ui.refresh();
  };

  // ---------- The fridge and his pocket ----------
  G.pocketRow = () => `<p class="pocket">${S().pocket ? `In your pocket: ${FOODS[S().pocket].pic} ${FOODS[S().pocket].n}` : 'Your pocket is empty. Pick a small snack to take with you.'}</p>`;
  G.pocketIt = k => { const P = S().pantry, old = S().pocket; if (!(P[k] > 0) || !POCKET[k]) return; P[k]--; if (old) P[old] = (P[old] || 0) + 1; S().pocket = k; draw(); G.persist(); G.ui.close(); G.setGoal(); G.ui.refresh(); G.sfx('pop'); G.act1('reach', .5); G.ui.toast(`${FOODS[k].pic} is in your pocket.`); if (!S().pocketed) { S().pocketed = 1; G.speak('Now you have a snack for later!'); } };
  G.pickFood = k => {
    const F = FOODS[k], P = S().pantry, eat = () => { P[k]--; G.persist(); G.eat(F.pic, F.n, POCKET[k]); }; if (!POCKET[k] || !on()) { eat(); return; }
    const old = FOODS[S().pocket], s = G.ui.sheet(`<div class="buy"><div class="pic meal">${F.pic}</div><h2>${F.n}</h2><button class="main" data-a="eat">Eat it now</button><button class="quiet" data-a="pocket">${old ? `Swap it with the ${old.pic} in my pocket` : 'Put it in my pocket'}</button></div>`); btns(s, { eat, pocket: () => G.pocketIt(k) });
  };

  // ---------- Where to go when he is hungry ----------
  const kitchen = () => ({ x: PLACES.house.x - 11.5, z: PLACES.house.z + 2.2 }), hungry = () => low() && !S().pocket && !G.inZone && !G.errandGoal?.() && !G.tip && S().met;
  G.energyHint = add => { if (on() && !S().pocket) add('snack', 2.6, 'Keep a small snack in your pocket. When you get tired far from home, it gives you energy!', { ...kitchen(), goal: 'Get a snack for your pocket', icon: '🍎' }); };

  // ---------- Every moment ----------
  G.energyTick = dt => {
    const P = G.P, w = P.who, show = on() && playing() && !G.deep && !G.reef; if (chip.on !== show) { chip.on = show; chip.classList.toggle('on', show); }
    lean = damp(lean, low() && playing() ? 1 - E() / ENERGY.low * .7 : 0, 3, dt); w.tired = lean < .01 ? 0 : lean; if (!low() || !playing()) if (w.mood === 'tired' || w.mood === 'yawn') w.feel('happy'); if (!on() || !playing() || G.lock) return;
    const moving = P.sp > .5 && !P.car && !P.sitting; set(E() - (P.sitting ? 0 : moving ? ENERGY.walk : ENERGY.rest) * dt);
    const st = E() < 6 ? 2 : low() ? 1 : 0; if (st !== was) { was = st; G.setGoal(); G.ui.refresh(); if (st > told) G.say('Blip', st === 2 ? 'Your energy is very low, so you walk slowly. Food will help!' : S().pocket ? 'You are getting tired. Eat the snack in your pocket!' : 'You are getting tired. Go home and eat something good.', { quick: true, face: 'sad' }); told = st; }
    // A tired face, and a yawn when he stands still
    if (st && w.mood !== 'tired' && yawn > 0) w.feel('tired');
    if (st && P.sp < .1) { yawn -= dt; if (yawn < 0 && w.mood !== 'yawn') { w.feel('yawn'); tone(620, .9, 'sine', 0, .05, 520); } if (yawn < -1.2) { yawn = 7 + Math.random() * 5; w.feel('tired'); } } else if (yawn < 0) yawn = 4;
  };
  G.initEnergy = () => {
    chip = document.createElement('button'); chip.id = 'energy'; chip.setAttribute('aria-label', 'My energy and my pocket'); el('goal').parentNode.append(chip); tapOn(chip, () => { G.sfx('click'); G.ui.energy(); }); draw(); if (S().pocket && !FOODS[S().pocket]) S().pocket = null;
    const sg = G.setGoal, sleep = G.sleep; G.setGoal = () => { sg(); if (hungry()) { const P = roomSave() && S().pantry, food = Object.keys(FOODS).some(k => P[k] > 0 && !FOODS[k].raw), L = STORELOTS.grocery; G.goal = food ? kitchen() : { x: L.x, z: L.z - 9 }; G.ui.goal(food ? 'Go home and eat' : 'Get food at the store', food ? '🍽️' : '🛒', food ? 'Go home and eat something good.' : 'Get some food at the grocery store.'); } };
    G.sleep = async () => { if (on()) set(Math.max(E(), 40)); await sleep(); }; // a rest helps a little, and then he is ready for breakfast
  };
  // Coming back after a break he is never worn out. Says what is new, once.
  G.energyHello = () => { if (E() < 50) set(50); if (!on() || S().newEnergy) return null; S().newEnergy = 1; return S().pocket !== 'chocolate' ? null : 'Welcome back, Yo! Now you get tired after a long day, and food gives you energy. There is a chocolate bar in your pocket!'; };
})();
