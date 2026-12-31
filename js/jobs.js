// Jobs: every world has somebody who lives there and three jobs to do with them. Each job has three levels, one star for each.
// Do all three jobs once and he gets a gift that only that world has. The worlds' own jobs are in jobs-cave.js, jobs-tree.js and so on.
'use strict';
G.JOBS = {};
const Jobs = (() => {
  const JX = -14000; // puzzles and rides happen here, far from every world
  const mk = (fn, x = 0, y = 0, z = 0, ry = 0, to, mat, shadow = true) => { const b = new Build(); fn(b); const m = b.mesh(mat || G.mats.own, shadow); m.position.set(x, y, z); m.rotation.y = ry; to?.add(m); return m; };
  const save = w => { const J = G.save.jobs || (G.save.jobs = {}); return J[w] || (J[w] = {}); };
  const stars = (w, id) => save(w)[id] || 0, total = w => G.JOBS[w].jobs.reduce((n, j) => n + stars(w, j.id), 0), did = w => G.JOBS[w].jobs.filter(j => stars(w, j.id)).length;
  const world = () => G.cave ? 'cave' : G.dinos ? 'dino' : G.inClouds ? 'sky' : G.reef ? 'reef' : G.workshop ? 'shop' : G.inCanopy ? 'tree' : null;
  const row = n => `<span class="jst">${[1, 2, 3].map(i => `<b class="${i <= n ? 'on' : ''}">★</b>`).join('')}</span>`;

  // A little sign that floats over something. set('3') changes it.
  const tag = (text, { s = 1, bg = '#ffffff', ink = '#12224a', wide = 1 } = {}) => {
    const cv = document.createElement('canvas'); cv.width = 128 * wide; cv.height = 128; const c = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false })); o.scale.set(s * wide, s, 1);
    o.set = (v, b = bg) => { const k = v + b; if (o.k === k) return; o.k = k; c.clearRect(0, 0, cv.width, 128); c.fillStyle = b; pill(c, 6, 6, cv.width - 12, 116, 34); c.fill(); c.fillStyle = ink; const n = [...String(v)].length; c.font = FONT(n > 2 * wide ? 200 * wide / n : 74, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v, cv.width / 2, 69); t.needsUpdate = true; };
    o.set(text); return o;
  };
  const glowDisc = (r, color, to, x, y, z) => { const m = new THREE.Mesh(new THREE.RingGeometry(r * .72, r, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); to?.add(m); return m; };

  // ---------- The bar at the top, and the fixed buttons for rides ----------
  let bar, pad, said = '';
  const initUI = () => {
    bar = document.createElement('div'); bar.id = 'jobbar'; bar.innerHTML = `<button id="jobtxt"><i></i><span></span><b></b></button><button id="jobx" aria-label="Stop">${svg('x')}</button>`; document.body.append(bar);
    pad = document.createElement('div'); pad.id = 'jobpad'; pad.innerHTML = `<button data-k="left" aria-label="Left"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button data-k="right" aria-label="Right"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><button data-k="jump">${svg('up')}<span></span></button>`; document.body.append(pad);
    const low = document.createElement('div'); low.id = 'joblow'; document.body.append(low);
    tapOn(el('jobx'), () => quit()); tapOn(el('jobtxt'), () => said && G.speak(said));
    pad.querySelectorAll('button').forEach(b => tapOn(b, () => G.job?.go && !G.job.over && G.job.padOn?.[b.dataset.k]?.(), true));
    const held = { left: 0, right: 0, jump: 0 }; Jobs.held = held; pad.querySelectorAll('button').forEach(b => { let id = null; b.addEventListener('pointerdown', e => { id = e.pointerId; held[b.dataset.k] = 1; }); const off = e => { if (e.pointerId === id) { id = null; held[b.dataset.k] = 0; } }; addEventListener('pointerup', off); addEventListener('pointercancel', off); }); addEventListener('blur', () => { held.left = held.right = held.jump = 0; });
    const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump' }; for (const [ev, v] of [['keydown', 1], ['keyup', 0]]) addEventListener(ev, e => { if (KEY[e.code]) held[KEY[e.code]] = v; });
    addEventListener('keydown', e => { const k = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump' }[e.code]; if (k && !e.repeat && G.job?.go && !G.job.over) G.job.padOn?.[k]?.(); });
    addEventListener('resize', () => { const a = G.job?.frame; if (a) G.frameStage(...a()); });
  };
  const text = (t, say) => { bar.querySelector('span').textContent = t; if (say) { said = say === true ? t : say; G.speak(said); } };
  const prog = (a, n) => { bar.querySelector('b').textContent = n ? `${a}/${n}` : a ?? ''; };

  // ---------- Playing a job ----------
  async function start(w, id, lv) {
    const D = G.JOBS[w], j = D.jobs.find(k => k.id === id), P = G.P; if (G.job || !j) return; lv = lv || Math.min(3, stars(w, id) + 1);
    G.dropCarry?.(); if (P.sitting) G.stand(); G.walkTo = null; G.lock = true; G.ui.refresh(); await G.ui.fade(true); G.ui.hush?.();
    const J = G.job = { w, D, j, lv, id, ox: D.ox, things: [], ticks: [], vis: [], taps: [], t: 0, misses: 0, go: false, over: false, back: [P.pos.clone(), P.yaw], look: G.zoneLook, zoom: G.zoom, g: new THREE.Group() }; J.g.position.x = D.ox; G.scene.add(J.g);
    Object.assign(J, {
      text, prog, add: (fn, x, y, z, ry, mat, shadow) => mk(fn, x, y, z, ry, J.g, mat, shadow),
      later: (s, f) => G.later(s, () => { if (G.job === J) f(); }),
      thing: t => { const o = { r: 2.6, icon: 'hand', ...Object.getOwnPropertyDescriptors({}), label: '' }; Object.defineProperties(o, Object.getOwnPropertyDescriptors(t)); const lx = Object.getOwnPropertyDescriptor(t, 'x'); Object.defineProperty(o, 'x', { get: () => J.ox + (lx.get ? lx.get.call(o) : lx.value) }); J.things.push(o); return o; },
      // Puzzles: the camera holds still and he taps things. low = room for buttons at the bottom.
      stage({ w: W = 9, h = 6, cy = 0, cx = 0, cz = 0, tilt = .3, low = [150, 70], look = {}, yo } = {}) { if (w === 'tree') G.forceHour = G.showHour = 10;
        J.ox = JX; J.g.position.x = JX; J.away = true; G.mode = 'job'; G.zoneLook = { stars: 0, fog: [30, 90], top: '#3a2c60', hor: '#8f7fd0', sun: '#fff2d8', power: 2.2, amb: 1.9, ...look }; J.frame = () => [JX + cx, cy, cz, innerWidth < innerHeight ? W * 1.2 : W, h, { tilt, low }]; G.frameStage(...J.frame()); G.stageYo = yo ? { x: JX + yo[0], y: yo[1], z: yo[2], ry: yo[3] || 0, pose: 'idle' } : null; P.who.g.visible = !!yo; P.blob.visible = false; G.blip.g.visible = !!yo; G.focus.set(JX, 0, 0); G.camHold = true;
      },
      // Rides: he moves the camera himself every frame.
      rail(look) { if (w === 'tree') G.forceHour = G.showHour = 10; G.viewUp = 0; J.ox = JX; J.g.position.x = JX; J.away = true; G.mode = 'job'; G.camMode = 'cut'; G.camHold = true; G.blip.g.visible = false; P.blob.visible = false; G.zoneLook = look; },
      pad(on, jump) { J.padOn = on; pad.classList.add('on'); pad.lastElementChild.style.display = on.jump ? '' : 'none'; pad.lastElementChild.lastElementChild.textContent = jump || 'Jump'; },
      // Sit on something that walks or swims. It goes where he goes.
      ride(o, seat, { boost = 1.25, pose = 'sit', step } = {}) {
        J.mount = o; J.boost = boost; G.pose = pose; G.zoom = 1.45; J.ticks.push(dt => { const p = P.pos, k = P.sp * (J.boost - 1) * dt; p.x += (P.dx || 0) * k; p.z += (P.dz || 0) * k; if (!G.reef) G.zoneBounds(p); }); J.vis.push(dt => { const p = P.pos; o.position.set(p.x - J.ox, p.y, p.z); o.rotation.y = P.yaw; P.who.g.position.y += seat; P.blob.visible = false; step?.(o, dt, P.sp * J.boost); });
      },
      tap: (o, act, r = 58) => { const t = { o, act, r }; J.taps.push(t); return t; },
      low: html => { const e = el('joblow'); e.innerHTML = html || ''; e.classList.toggle('on', !!html); return e; },
      yay: (x, y, z, n = 26) => { G.sfx('right'); G.confetti(J.ox + x, y, z, n); }, puff: (x, y, z, c, n, o) => G.puff(J.ox + x, y, z, c, n, o),
      win: extra => finish(J, true, extra), lose: t => finish(J, false, t),
    });
    G.onStageTap = (x, y) => {
      if (G.mode !== 'job') return false; if (!J.go || J.over) return true; let best = null, bd = 1e9;
      for (const t of J.taps) { if (t.off || !t.o.parent) continue; const v = t.o.getWorldPosition(new THREE.Vector3()), s = G.screenPos(v.x, v.y, v.z); if (!s) continue; const d = Math.hypot(s[0] - x, s[1] - y); if (d < t.r && d < bd) { bd = d; best = t; } } best?.act(best); return true;
    };
    document.body.classList.add('job'); bar.classList.add('on'); bar.querySelector('i').textContent = j.icon; text(j.n); prog(); said = j.how[lv - 1] || j.how[0];
    if (!J.away) { G.mode = 'play'; G.camFollow(true); }
    try { j.start(J, lv); } catch (e) { console.error(e); clean(J); G.lock = false; G.ui.refresh(); await G.ui.fade(false); return; }
    G.lock = true; G.ui.refresh(); await G.ui.fade(false); await G.say(D.pal.n, said, { btn: 'Ready!' }); if (G.job !== J) return; G.lock = false; J.go = true; G.ui.refresh(); J.began?.();
  }
  function clean(J) {
    const P = G.P; if (G.job !== J) return; G.job = null; J.end?.(); J.low(''); G.ui.cards(null); G.onStageTap = null; document.body.classList.remove('job'); bar.classList.remove('on'); pad.classList.remove('on'); G.scene.remove(J.g); J.g.traverse(o => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } else if (o.geometry) o.geometry.dispose(); o.isInstancedMesh && o.dispose(); });
    G.doing = null; G.pose = null; if (J.w === 'tree') G.forceHour = null; Jobs.held.left = Jobs.held.right = Jobs.held.jump = 0; G.stageYo = null; G.camHold = false; G.zoom = J.zoom; if (J.look) G.zoneLook = J.look; G.mode = 'play'; P.who.g.visible = G.blip.g.visible = true; P.who.g.rotation.set(0, P.yaw, 0); P.vy = 0; P.sp = 0;
    if (J.away) { P.pos.copy(J.back[0]); P.yaw = J.back[1]; } G.camFollow(true); D_refresh(J.w);
  }
  async function quit() { const J = G.job; if (!J || J.over) return; J.over = true; G.sfx('click'); G.hush(); G.lock = true; await G.ui.fade(true); if (el('dialog').classList.contains('on')) el('dnext').click(); clean(J); G.lock = false; G.setGoal(); G.ui.refresh(); await G.ui.fade(false); }
  // Left the world in the middle of a job.
  const drop = () => { const J = G.job; if (!J) return; J.over = true; const p = G.P.pos.clone(); J.away = false; clean(J); G.P.pos.copy(p); };
  const D_refresh = w => { const D = G.JOBS[w]; try { D.decor?.(D); } catch (e) { console.error(e); } };

  async function finish(J, won, extra) {
    if (J.over) return; J.over = true; const { w, id, lv, D, j } = J, S = save(w), had = S[id] || 0, first = won && lv > had, P = G.P; let pay = 0;
    if (won) { pay = first ? 10 + lv * 5 : 8; S[id] = Math.max(had, lv); G.sfx('win'); if (!J.away) { G.act1('cheer', 1.6); G.confetti(P.pos.x, P.pos.y + 2, P.pos.z, 40); } else if (G.stageYo) G.stageYo.pose = 'cheer'; if (extra > 0) pay += extra; G.addBucks(pay, true); } else G.sfx('soft');
    const gift = won && did(w) === 3 && !S.gift, all = won && total(w) === 9 && !S.all; if (gift) S.gift = 1; if (all) { S.all = 1; G.addBucks(50, true); } G.persist();
    await wait(won ? 1.5 : .5); if (G.job !== J) return; G.lock = true; G.ui.refresh(); await G.ui.fade(true); clean(J); G.setGoal(); G.lock = true; G.ui.refresh(); await G.ui.fade(false);
    if (gift) { const g = G.giveGift(D.gift); await G.say(D.pal.n, 'You did all three of my jobs! I made something for your world.', { btn: 'Wow!' }); G.sfx('win'); const put = await new Promise(r => { const s = G.ui.sheet(`<div class="buy"><div class="pic">${G.giftPic(D.gift)}</div><h2>${GIFTS[D.gift].name}</h2><p>${GIFTS[D.gift].say}</p><button class="main" data-a="put">Put it in my world</button><button class="quiet" data-a="later">Save for later</button></div>`, { solid: true }); G.speak(GIFTS[D.gift].say); s.querySelectorAll('[data-a]').forEach(b => tapOn(b, () => { G.sfx('click'); G.ui.close(); r(b.dataset.a); })); }); if (put === 'put') { if (G.inZone) await G.leaveZone(); else if (G.inCanopy) G.teleport(G.treeAt.lx, G.treeAt.lz); G.startPlacing(g, true); return; } }
    if (all) { await G.say(D.pal.n, 'You got every star in this world! Here are 50 more Yo Bucks.', { btn: 'Hooray!' }); }
    const s = G.ui.sheet(`<div class="buy jobend"><div class="jbig">${j.icon}</div><h2>${won ? 'You did it!' : 'So close!'}</h2>${won ? row(lv) + `<b class="ybn">${G.coinPic}+${pay}</b>` : `<p>${extra || 'Try it one more time.'}</p>`}<button class="main" data-a="next">${won ? lv < 3 ? 'Next level' : 'Play again' : 'Try again'}</button><button class="quiet" data-a="board">Back to ${D.pal.n}</button></div>`);
    if (!won) G.speak('So close! Try it one more time.'); else G.speak(lv < 3 ? 'You did it! Are you ready for the next level?' : 'You did it! That was the hardest level.');
    const on = (a, f) => tapOn(s.querySelector(`[data-a=${a}]`), () => { G.sfx('click'); G.hush(); G.ui.close(); f(); }); on('next', () => start(w, id, won ? Math.min(3, lv + 1) : lv)); on('board', () => board(w));
  }

  // ---------- Who gives the jobs ----------
  function board(w) {
    const D = G.JOBS[w], n = did(w), S = save(w), got = S.gift; G.voicePre('jobs', 'q-shop');
    const s = G.ui.sheet(`<h2>${D.pal.n}'s jobs</h2><div class="jobs">${D.jobs.map(j => `<button data-j="${j.id}"><i>${j.icon}</i><span>${j.n}</span>${row(stars(w, j.id))}</button>`).join('')}</div><div class="jobgift"><div class="pic">${G.giftPic(D.gift)}</div><p>${got ? `You earned the ${GIFTS[D.gift].name}. ${total(w)} of 9 stars.` : `Do all three jobs to get the ${GIFTS[D.gift].name}.<br><b>${n} of 3 done</b>`}</p></div>`);
    s.querySelectorAll('[data-j]').forEach(b => tapOn(b, () => { G.sfx('click'); G.ui.close(); start(w, b.dataset.j); }));
  }
  async function talk(w) {
    const D = G.JOBS[w], S = save(w), p = D.body.g.position; if (G.lock) return; G.P.yaw = Math.atan2(p.x - G.P.pos.x, p.z - G.P.pos.z); G.sfx('pop'); D.body.hop = 1;
    if (!S.met) { S.met = 1; G.persist(); G.lock = true; G.ui.refresh(); for (const t of D.pal.hello) await G.say(D.pal.n, t); G.lock = false; G.ui.refresh(); } board(w);
  }
  function build(w) {
    const D = G.JOBS[w], b = D.body = D.pal.make(), [x, z] = D.pal.at; b.g.position.set(D.ox + x, w === 'tree' ? D.floor(x, z) : G.zoneFloor(D.ox + x, z), z); b.g.rotation.y = D.pal.ry || 0; (D.home?.() || G.scene).add(b.g); if (D.home?.() && D.home().position.x) b.g.position.x = x;
    b.mark = tag('!', { s: .8, bg: '#ffd23f' }); b.g.add(b.mark); b.top = D.pal.top || 2.3; b.y0 = b.g.position.y;
    D.talk = { x: D.ox + x, z, get y() { return b.y0; }, r: 3.6, first: true, label: 'Talk', icon: 'talk', act: () => talk(w) }; D_refresh(w);
  }
  // G.jobBot = true plays a job by itself, for testing: each job's J.solve makes the next right move.
  let lastW = null;
  G.jobTick = dt => {
    const w = world(), J = G.job; if (lastW !== w) { G.JOBS[lastW]?.leave?.(); lastW = w; } if (J && w !== J.w && !(J.w === 'tree' && !G.inZone && Math.hypot(G.P.pos.x - G.treeAt.x, G.P.pos.z - G.treeAt.z) < 40)) drop();
    if (w && G.JOBS[w]) {
      const D = G.JOBS[w]; if (!D.body) build(w); const b = D.body; b.hop = Math.max(0, (b.hop || 0) - dt); b.tick?.(dt); b.g.position.y = b.y0 + Math.abs(Math.sin(b.hop * 9)) * .4 * b.hop; b.mark.visible = !G.job && did(w) < 3; b.mark.position.y = b.top + Math.sin(G.t * 3) * .1;
      if (!G.job) D.live?.(dt);
    }
    if (G.job === J && J) { J.t += dt; if (J.go && !J.over && (G.mode === 'job' || !G.lock)) { if (G.jobBot && G.t > (J.bt_ || 0)) { J.bt_ = G.t + (J.pace || 0); J.solve?.(); } for (const f of J.ticks.slice()) f(dt); } if (G.job === J) for (const f of J.vis.slice()) f(dt); }
  };
  G.initJobs = () => {
    initUI(); const live = G.liveThings; G.liveThings = () => { if (G.job) return G.job.things; const w = world(), D = w && G.JOBS[w], L = live(); return D?.talk ? [D.talk, ...(D.extra || []), ...L] : L; };
    const goal = w => { const D = G.JOBS[w]; if (G.job || !D || did(w) >= 3) return !!G.job; G.goal = { x: D.ox + D.pal.at[0], z: D.pal.at[1] }; G.ui.goal(`${D.pal.n} has jobs for you: ${did(w)} of 3 done`, D.pal.icon, D.pal.goal); return true; };
    for (const [k, w] of [['caveGoal', 'cave'], ['dinoGoal', 'dino'], ['cloudGoal', 'sky'], ['reefGoal', 'reef'], ['workshopGoal', 'shop']]) { const f = G[k]; G[k] = () => { f(); goal(w); }; }
    const sg = G.setGoal; G.setGoal = () => { sg(); if (G.inCanopy) goal('tree'); };
  };
  G.jobTag = tag;
  return { JX, box: () => bar, mk, tag, glowDisc, stars, start, board, world, save, did, total };
})();

// ---------- The six gifts, one from each world ----------
Object.assign(GIFTS, {
  crystal: { name: 'Singing Crystal', pic: '💎', r: 1.2, tier: 0, say: 'Tap it. It sings a new note and changes color!', make() { const g = new THREE.Group(), b = new Build(), q = new Build(); b.ball(.9, 0, '#6b5e52', 0, .1, 0, { sy: .4, jitter: .2 }); g.add(b.mesh()); for (let i = 0; i < 6; i++) { const a = i * 1.047, h = 1.1 + (i % 3) * .5, l = i ? .28 : 0; q.cyl(.2, .24, h, 6, '#ffffff', Math.cos(a) * l, h / 2 + .2, Math.sin(a) * l, { rz: -Math.cos(a) * l, rx: Math.sin(a) * l }).cone(.2, .4, 6, '#ffffff', Math.cos(a) * l * (1 + h * .55), h + .36, Math.sin(a) * l * (1 + h * .55), { rz: -Math.cos(a) * l, rx: Math.sin(a) * l }); } g.cm = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x7ff5ff, emissiveIntensity: .5, color: 0x7ff5ff }); g.add(new THREE.Mesh(q.geo(), g.cm)); g.n = 0; g.k = 0; g.userData.tick = dt => { g.k = Math.max(0, g.k - dt); g.cm.emissiveIntensity = .45 + g.k * .6 + Math.sin(G.t * 2) * .08; }; return g; }, col: { r: .7, h: 1.6 }, use: { label: 'Sing', icon: 'star', act(o) { const g = o.g; g.n = (g.n + 1) % 8; g.k = 1; const c = new THREE.Color(KEYC[g.n]); g.cm.color.copy(c); g.cm.emissive.copy(c); tone(KEYN[g.n], 1.4, 'sine', 0, .16); tone(KEYN[g.n] * 2, 1, 'triangle', .04, .05); G.puff(g.position.x, g.position.y + 1.6, g.position.z, [KEYC[g.n], 0xffffff], 14, { s: 3 }); } } },
  birdhouse: { name: 'Bird House', pic: '🐦', r: 1.1, tier: 0, say: 'Knock on it, and the birds you fed come out to sing!', make() { const g = new THREE.Group(), b = new Build(); b.cyl(.1, .13, 2.2, 8, '#8a5a3a', 0, 1.1, 0).rbox(1.3, 1.2, 1, .08, '#ff8a4a', 0, 2.7, 0).cone(1.15, .8, 4, '#3f6bb5', 0, 3.65, 0, { ry: Math.PI / 4 }).cyl(.24, .24, .06, 16, '#2b2e38', 0, 2.8, .5, { rx: Math.PI / 2 }).cyl(.05, .05, .4, 6, '#ffd23f', 0, 2.42, .65, { rx: Math.PI / 2 }); g.add(b.mesh()); g.k = 0; g.birds = ['#3f8bff', '#ffd23f', '#ff5a6a'].map(c => { const m = Jobs.mk(q => q.ball(.17, 1, c, 0, 0, 0, { sz: 1.3 }).ball(.12, 1, c, 0, .14, .14).cone(.04, .12, 5, '#ff8a2a', 0, .13, .3, { rx: Math.PI / 2 }).ball(.025, 0, '#1a1626', -.06, .19, .23).ball(.025, 0, '#1a1626', .06, .19, .23), 0, 2.8, .4, 0, g); m.visible = false; return m; }); g.userData.tick = dt => { if (g.k <= 0) return; g.k -= dt; const t = 6 - g.k; g.birds.forEach((m, i) => { const u = t - i * .4, out = Math.min(1, Math.max(0, u), Math.max(0, g.k)); m.visible = out > 0; const a = u * 2.2 + i * 2.1; m.position.set(Math.cos(a) * 1.7 * out, 2.8 + (.7 + Math.sin(u * 5) * .2) * out, .4 + (Math.sin(a) * 1.7 - .4) * out); m.rotation.y = -a; }); if (Math.random() < dt * 4) { tone(1500 + Math.random() * 900, .09, 'sine', 0, .05, 2400); } }; return g; }, col: { r: .3, h: 3 }, use: { label: 'Knock', icon: 'hand', act(o) { if (o.g.k > 0) return; o.g.k = 6; tone(420, .05, 'square', 0, .08); tone(420, .05, 'square', .16, .08); } } },
  longneck: { name: 'Long Neck Slide', pic: '🦕', r: 3.2, tier: 0, say: 'Climb up his tail, and slide down his neck!', make() { const g = new THREE.Group(), b = new Build(), c = '#58b868', d = '#3f9a50', l = '#d9f2a8'; b.rbox(1.7, 1.5, 2.6, .5, c, 0, 2, -.5); for (const x of [-.6, .6]) for (const z of [-1.3, .4]) b.rbox(.5, 1.5, .55, .16, d, x, .75, z); for (let i = 0; i < 6; i++) b.rbox(1 - i * .08, .3, .5, .08, i % 2 ? c : d, 0, 2.5 - i * .42, -1.9 - i * .42); b.rbox(1.05, .16, 3.8, .06, l, 0, 1.75, 2.1, { rx: .62 }); for (const x of [-.55, .55]) b.rbox(.14, .42, 3.8, .06, c, x, 1.9, 2.1, { rx: .62 }); b.rbox(1.15, .5, 1.1, .18, c, 0, .32, 4.05).ball(.13, 1, '#ffffff', -.4, .62, 4.2).ball(.13, 1, '#ffffff', .4, .62, 4.2).ball(.07, 1, '#1a1626', -.43, .65, 4.3).ball(.07, 1, '#1a1626', .43, .65, 4.3); g.add(b.mesh()); return g; }, cols: [{ x: 0, z: -.5, hx: .85, hz: 1.4, h: 2.7 }, { x: 0, z: 2.1, hx: .6, hz: 1.7, h: 1.4 }], use: { label: 'Slide', icon: 'up', act(o) { let w = 0; G.rideOn(o, t => { if (t < 1.3) return [0, .3 + t / 1.3 * 2.5, -4.2 + t / 1.3 * 2.4, 0]; if (t < 1.8) return [0, 2.95, -1.8 + (t - 1.3) / .5 * 2, 0]; if (!w) { w = 1; G.sfx('glide'); } const k = Math.min(1, (t - 1.8) / 1.1); if (k >= 1) { G.sfx('land'); return null; } return [0, lerp(3, .9, k * k), lerp(.4, 3.9, k * k), 0]; }, { end: [0, 5.2], turn: 1.2 }); } } },
  raincloud: { name: 'Pet Rain Cloud', pic: '🌧️', r: 1.6, tier: 0, say: 'He rains when you ask. Then he makes a rainbow!', make() { const g = new THREE.Group(), s = new THREE.Group(), b = new Build(); b.ball(.8, 2, '#ffffff', 0, 0, 0, { sy: .8 }).ball(.6, 2, '#eef4ff', .8, -.1, 0, { sy: .8 }).ball(.6, 2, '#eef4ff', -.8, -.1, 0, { sy: .8 }).ball(.09, 1, '#1a1626', -.25, .08, .74).ball(.09, 1, '#1a1626', .25, .08, .74).ball(.1, 1, '#ff9fc0', -.48, -.12, .68, { sz: .4 }).ball(.1, 1, '#ff9fc0', .48, -.12, .68, { sz: .4 }).box(.18, .05, .04, '#1a1626', 0, -.14, .78); s.add(b.mesh(G.mats.own)); g.add(s); g.bow = new THREE.Group(); ['#ff5a6a', '#ff9f43', '#ffd84a', '#4fcf6a', '#3f9bff', '#9b6bff'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(2.3 - i * .15, .08, 6, 28, Math.PI), new THREE.MeshBasicMaterial({ color: c })); g.bow.add(m); }); g.bow.position.z = -.6; g.bow.scale.setScalar(.01); g.bow.visible = false; g.add(g.bow); g.k = 0; g.userData.tick = dt => { s.position.set(0, 3.1 + Math.sin(G.t * 1.4) * .15, 0); g.k = Math.max(0, g.k - dt); if (g.k > 5 && Math.random() < dt * 40) G.puff(g.position.x + (Math.random() - .5) * 2, g.position.y + 2.7, g.position.z + (Math.random() - .5), [0x7fd4ff, 0x3f9bff], 1, { s: .1, up: -3, g: 9, l: .7 }); const v = clamp(Math.min(5 - g.k, g.k), 0, 1); g.bow.visible = v > .01; g.bow.scale.setScalar(Math.max(.01, v)); }; return g; }, use: { label: 'Rain', icon: 'star', act(o) { if (o.g.k > 0) return; o.g.k = 8; hiss(2.6, .1, 2400); G.later(3, () => G.sfx('spark')); } } },
  dolphin: { name: 'Dolphin Fountain', pic: '🐬', r: 2.2, tier: 0, say: 'Whistle, and the dolphin jumps out of the water!', make() { const g = new THREE.Group(), b = new Build(); b.cyl(2.1, 2.2, .6, 24, '#fff6e6', 0, .3, 0).cyl(1.85, 1.85, .06, 24, '#43c8e8', 0, .6, 0); for (let i = 0; i < 8; i++) b.ball(.2, 1, i % 2 ? '#ff8fc0' : '#ffd23f', Math.cos(i * .785) * 2, .68, Math.sin(i * .785) * 2); g.add(b.mesh()); g.d = G.jobDolphin(); g.d.scale.setScalar(.62); g.add(g.d); g.d.visible = false; g.k = 0; g.userData.tick = dt => { if (g.k <= 0) { g.d.visible = false; return; } g.k -= dt; const t = (2.7 - g.k) % 1.35 / 1.35, x = (t - .5) * 2.6; g.d.visible = true; g.d.position.set(0, .3 + Math.sin(t * Math.PI) * 2.6, x); g.d.rotation.x = -Math.cos(t * Math.PI) * 1.1; if (t < .06 || t > .94) { G.puff(g.position.x, g.position.y + .8, g.position.z, [0xffffff, 0xaeeeff], 5, { s: 2.4, up: 5 }); if (g.k > .1 && G.t > (g.s || 0)) { g.s = G.t + .4; G.sfx('splash'); } } }; return g; }, col: { r: 2.1, h: .62 }, use: { label: 'Whistle', icon: 'ear', act(o) { if (o.g.k > 0) return; o.g.k = 2.7; tone(1400, .16, 'sine', 0, .08, 2200); tone(1700, .2, 'sine', .2, .08, 2500); } } },
  robopal: { name: 'Robot Pal', pic: '🤖', r: 1.5, tier: 0, say: 'It is the robot you built. He follows you when you ask!', make() { const g = new THREE.Group(), c = G.save.workshop?.bot || { head: 0, body: 0, color: 2 }, b = G.makeBot(c, 1.25); g.add(b); g.b = b; g.userData.tick = dt => { const k = g.on ? 1 : 0; b.position.y = Math.abs(Math.sin(G.t * (k ? 9 : 2))) * (k ? .16 : .03); if (!k) { b.rotation.y = Math.sin(G.t * .8) * .4; return; } const p = G.P.pos, dx = p.x - g.position.x, dz = p.z - g.position.z, d = Math.hypot(dx, dz); if (G.P.car || G.placing || d > 60 || waterAt(g.position.x, g.position.z) != null) { g.on = false; g.stop?.(); return; } b.rotation.y += angDiff(b.rotation.y, Math.atan2(dx, dz) - g.rotation.y) * Math.min(1, dt * 8); if (d > 2.4) { const v = Math.min(9, (d - 2) * 3) * dt / d; g.position.x += dx * v; g.position.z += dz * v; g.position.y = G.floorAt(g.position.x, g.position.z, g.position.y + .8); } }; return g; }, use: { label: o => o.g.on ? 'Stay' : 'Follow me', icon: 'heart', act(o) { const g = o.g; if (g.on) { g.stop(); return; } g.on = true; g.stop = () => { g.on = false; o.gift.x = +g.position.x.toFixed(2); o.gift.z = +g.position.z.toFixed(2); G.persist(); G.ui.refresh(); }; tone(700, .1, 'square', 0, .04, 1100); tone(1100, .14, 'square', .12, .04, 800); G.ui.refresh(); } } },
});
