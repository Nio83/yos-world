// Starts everything, keeps the save, and runs the game loop.
'use strict';
const SAVE = 'yo-signal-v1';
const freshSave = () => ({ v: 1, bugs: {}, sea: {}, pearls: [], spots: {}, cave: { chests: [], gems: [], fossils: [], paints: [], braziers: [], chimes: [], secret: 0, seen: 0 }, mail: 0, seen: false, met: false, done: [], win: false, wins: 0, bag: [], world: [], got: {}, sparks: [], fish: {}, tvsOn: [], rings: [], pip: 0, bricks: [], built: false, skills: {}, off: [], custom: { routines: [], questions: [] }, look: { skin: 1, hair: 0, style: 0, shirt: 0 }, glider: false, wraps: false, hour: 9, set: { sound: true, music: true, voice: true, vname: '', calm: false, time: 'auto', gfx: 'high', turns: 5 } });
G.writeSave = d => { try { localStorage.setItem(SAVE, JSON.stringify(d)); } catch (e) { } };
let wiped = false; G.persist = () => { if (wiped) return; const S = G.save; S.hour = G.hour; if (G.P && !G.inZone && S.met) S.at = [+G.P.pos.x.toFixed(1), +G.P.pos.z.toFixed(1)]; G.writeSave(S); };
G.wipe = () => { const keep = { set: G.save.set, custom: G.save.custom }; wiped = true; G.writeSave({ ...freshSave(), ...keep }); location.reload(); };
G.load = () => { const f = freshSave(); let d = null; try { d = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { } if (d) { for (const k in f) if (d[k] === undefined) d[k] = f[k]; d.set = { ...f.set, ...d.set }; d.look = { ...f.look, ...d.look }; d.cave = { ...f.cave, ...d.cave }; for (const k of ['chests', 'gems', 'fossils', 'paints', 'braziers', 'chimes']) if (!Array.isArray(d.cave[k])) d.cave[k] = []; if (!d.set.heart) { d.set.heart = 1; d.set.vname = ''; } d.bag = d.bag.filter(g => GIFTS[g.id]); d.world = d.world.filter(g => GIFTS[g.id]); } G.save = d || f; G.hour = G.save.hour ?? 9; };
G.applySettings = () => { G.lowGfx = G.save.set.gfx === 'low'; const pr = Math.min(devicePixelRatio || 1, G.lowGfx ? 1.25 : 2); G.R.setPixelRatio(pr); G.sun.shadow.mapSize.setScalar(G.lowGfx ? 1024 : 2048); G.sun.shadow.map?.dispose(); G.sun.shadow.map = null; G.resize(); };
G.resize = () => { G.R.setSize(innerWidth, innerHeight, false); G.cam.aspect = innerWidth / innerHeight; G.cam.fov = innerWidth > innerHeight ? 48 : 60; G.cam.updateProjectionMatrix(); if (G.stageCam && G.camMode === 'cut' && (G.mode === 'quest' || G.mode === 'gift')) { const a = G.stageCam; G.frameStage(a[0], a[1], a[2], a[3], a[4], a[5]); } };

// ---------- Blip ----------
G.blipFace = (f, s = 2) => { G.blip.face = f; G.blip.faceT = s; };
G.blipPoint = (x, y, z) => { G.blip.at = x == null ? null : [x, y, z]; };
const _bt = new THREE.Vector3();
function updateBlip(dt) {
  const B = G.blip, g = B.g, P = G.P.pos; B.talk = Math.max(0, B.talk - dt); if (B.faceT > 0) { B.faceT -= dt; if (B.faceT <= 0) B.face = 'happy'; }
  let tx, ty, tz, look = null, beside = false; G.wayT = Math.max(0, (G.wayT || 0) - dt);
  if (B.to) { tx = B.to[0]; tz = B.to[2]; ty = heightAt(tx, tz) + 1.9; look = P; } else if (G.stageYo) { const s = G.stageYo; if (B.at) { [tx, ty, tz] = B.at; ty += .3; if (B.face !== 'sad') { B.dir = Math.PI; B.face = 'arrow'; B.faceT = .3; } } else { tx = s.x - .95; ty = s.y + 1.9; tz = s.z + .2; } }
  else {
    // Exploring: he floats beside Yo and a little ahead, always on the right side of the screen, so he never covers him.
    const c = G.camYaw, rx = Math.cos(c), rz = -Math.sin(c), fx = -Math.sin(c), fz = -Math.cos(c), car = G.P.car, inside = G.insideK > .5, O = B.off || (B.off = { r: 2, f: 2, y: P.y }), ahead = inside ? .6 : car ? 1 : 2.4, half = Math.tan(G.cam.fov * Math.PI / 360) * G.cam.aspect * ((G.camDist || 7) + ahead);
    O.r = damp(O.r, clamp(half * .66, car ? 1.9 : 1.35, car ? 3.4 : 2.5), 4, dt); O.f = damp(O.f, ahead, 4, dt); tx = P.x + rx * O.r + fx * O.f; tz = P.z + rz * O.r + fz * O.f; O.y = damp(O.y, Math.max(P.y + (car ? 2.3 : 1.9), G.inZone ? -99 : heightAt(tx, tz) + 1.3), 6, dt); ty = O.y; beside = true;
    const gl = G.goal; if (gl) { const dx = gl.x - P.x, dz = gl.z - P.z; if (Math.hypot(dx, dz) > 7 && (G.wayT > 0 || G.idle > 14)) { B.dir = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz); if (B.talk <= 0) { B.face = Math.sin(G.t * 2) > -.6 ? 'arrow' : 'happy'; B.faceT = .3; } } else if (B.face !== 'arrow') B.dir = 0; }
  }
  ty += Math.sin(G.t * 2.2) * .09; const far = Math.hypot(g.position.x - tx, g.position.z - tz) > 30; // Coming from somewhere else he flies over smoothly; once beside Yo he keeps his place, even when Yo runs or turns.
  B.join = beside && !far ? Math.min(1, (B.join || 0) + dt / 1.2) : 0; if (far) { g.position.set(tx, ty, tz); B.join = beside ? 1 : 0; } else if (B.join >= 1) g.position.set(tx, ty, tz); else if (B.join > 0) g.position.lerp(_bt.set(tx, ty, tz), 1 - Math.exp(-(4 + 40 * B.join ** 3) * dt)); else { g.position.x = damp(g.position.x, tx, 4.5, dt); g.position.y = damp(g.position.y, ty, 5, dt); g.position.z = damp(g.position.z, tz, 4.5, dt); }
  const l = look || G.cam.position, a = Math.atan2(l.x - g.position.x, l.z - g.position.z); g.rotation.y += angDiff(g.rotation.y, a) * Math.min(1, dt * 6); g.rotation.z = Math.sin(G.t * 1.7) * .06; B.fl.scale.y = .8 + Math.sin(G.t * 30) * .2; B.draw();
}

// ---------- Sparks to find, places to sit, and jump pads ----------
G.buildExtras = () => {
  const r = rng(23), L = []; let tries = 0; while (L.length < 40 && tries++ < 4000) { const x = (r() - .5) * 270, z = (r() - .5) * 270, h = heightAt(x, z); if (h < .9 || Math.hypot(x, z + 16) < 16) continue; if (L.some(s => Math.hypot(s.x - x, s.z - z) < 21)) continue; const p = { x, z }; G.collide(p, .8, h); L.push({ x: p.x, z: p.z, y: heightAt(p.x, p.z) + 1.1 }); }
  const g = new THREE.OctahedronGeometry(.34, 0), m = new THREE.MeshBasicMaterial({ color: 0x7ff5ff }), hm = new THREE.MeshBasicMaterial({ color: 0x9ff7ff, transparent: true, opacity: .22, depthWrite: false }); G.sparks = L.map((s, i) => { const o = new THREE.Group(); o.add(new THREE.Mesh(g, m), new THREE.Mesh(new THREE.SphereGeometry(.62, 12, 8), hm)); o.position.set(s.x, s.y, s.z); G.island.add(o); return { ...s, i, o, on: !G.save.sparks.includes(i) }; });
  const F = G.makeFire(), cp = PLACES.camp; F.position.set(cp.x, heightAt(cp.x, cp.z), cp.z); G.island.add(F); G.ticks.push(F.userData.tick); G.addCol({ x: cp.x, z: cp.z, r: .9, y0: 0, y1: 20, nostand: true });
  const bench = (x, z, a) => { const b = G.makeBench(), y = heightAt(x, z); b.position.set(x, y, z); b.rotation.y = a; G.island.add(b); G.addCol({ x, z, hx: 1.1, hz: .35, a, y0: y - 1, y1: y + .5 }); G.things.push({ x, z, r: 1.9, label: 'Sit', icon: 'sit', act: () => G.sit(x, y + .62, z, a) }); }; bench(cp.x, cp.z + 3.2, Math.PI); bench(cp.x - 3.2, cp.z, Math.PI / 2); bench(cp.x + 3.2, cp.z, -Math.PI / 2); bench(17.5, 41, Math.PI / 2); bench(-62, 80, -2.5); bench(9, -93, .1); bench(8, 1, Math.PI + .3);
  G.pads = []; const pad = (x, z, to, name) => { const o = G.makePad(), y = heightAt(x, z); o.position.set(x, y, z); G.island.add(o); G.pads.push({ x, z, y, to, o }); G.things.push({ x, z, r: 2.6, label: name, icon: 'up', act: () => G.launch(G.pads.find(p => p.o === o)) }); }; pad(31, -58, [14, -92], 'Fly up'); pad(16, -101, [6, -34], 'Fly down');
};
G.launch = p => { const P = G.P; if (P.car || G.lock) return; G.lock = true; G.ui.refresh(); G.sfx('boing'); const a = P.pos.clone(), y1 = heightAt(...p.to), top = Math.max(a.y, y1) + 9; G.mode = 'cut'; G.camMode = 'follow'; P.yaw = Math.atan2(p.to[0] - a.x, p.to[1] - a.z); G.tween(2.4, k => { P.pos.set(lerp(a.x, p.to[0], k), lerp(a.y, y1, k) + Math.sin(k * Math.PI) * (top - Math.max(a.y, y1)) , lerp(a.z, p.to[1], k)); const w = P.who; w.pose = 'glide'; w.g.position.copy(P.pos); w.g.rotation.y = P.yaw; G.animPerson(w, G.dt); P.blob.visible = false; }, k => k).then(() => { G.mode = 'play'; G.lock = false; P.vy = 0; P.ground = true; G.sfx('land'); G.puff(P.pos.x, P.pos.y, P.pos.z, 0xffffff, 12); G.ui.refresh(); }); };
function updateExtras(dt) {
  const p = G.P.pos, n = G.save.sparks; for (const s of G.sparks) { const d = Math.hypot(s.x - p.x, s.z - p.z); s.o.visible = s.on && d < 120; if (!s.o.visible) continue; s.o.rotation.y = G.t * 1.6 + s.i; s.o.position.y = s.y + Math.sin(G.t * 2 + s.i) * .14; if (d < (G.P.car ? 3 : 1.7) && Math.abs(s.y - p.y - .8) < 3.2) { s.on = false; n.push(s.i); G.sfx('spark'); G.puff(s.x, s.y, s.z, [0x7ff5ff, 0xffffff], 14, { s: 3 }); if (n.length % 8 === 0) { const id = pick(['flag', 'bench', 'lights', 'fire', 'trampoline', 'tree'].filter(k => !G.save.got[k]).concat(n.length > 30 ? ['fountain'] : [])) || 'flag'; G.giveGift(id); G.say('Blip', `${n.length} sparks! They turned into a gift: ${GIFTS[id].name}!`, { quick: true, face: 'wow' }); } else G.ui.toast(`${n.length} of 40 sparks`); G.persist(); G.ui.refresh(); } }
  for (const c of nearCols(p.x, p.z)) if (c.bounce && G.P.ground && !G.P.car && Math.hypot(c.x - p.x, c.z - p.z) < 1.5 && Math.abs(p.y - c.y1) < .15) { G.P.vy = c.bounce; G.P.ground = false; G.P.jumpT = G.t; G.P.flip = { t: G.t, n: (G.P.flip?.n ?? -1) + 1, s: 2 * c.bounce / 24 }; G.sfx('boing'); }
  G.portal.rotation.z = G.t * .5; G.portal.scale.setScalar(1 + Math.sin(G.t * 2) * .04); G.portalDisc.material.opacity = .28 + Math.sin(G.t * 3) * .12;
}

// ---------- Game loop ----------
let last = 0, regT = 0, regNow = null, nearT = 0, airWas = 0;
G.step = dt => {
  G.dt = dt; G.t += dt; U.uTime.value = G.t; G.idle = (G.idle || 0) + dt; G.runTimers(); G.runTweens(); const P = G.P;
  if (G.mode === 'play' && !G.camHold) G.updatePlayer(dt); else if (G.stageYo) { const s = G.stageYo, w = P.who; w.g.position.set(s.x, s.y, s.z); w.g.rotation.x = 0; w.g.rotation.y += angDiff(w.g.rotation.y, s.ry) * Math.min(1, dt * 12); w.pose = G.pose || s.pose; w.sp = 5; G.animPerson(w, dt); P.blob.visible = true; P.blob.position.set(s.x, (G.mode === 'quest' || G.mode === 'gift' ? 0 : s.y) + .03, s.z); P.glider.visible = false; } else if (G.mode === 'title') { G.camYaw += dt * .03; }
  if (!G.camHold) G.focus.copy(G.mode === 'title' ? G.titleFocus : G.inZone ? (G.mode === 'quest' || G.mode === 'gift' ? G._zf || (G._zf = new THREE.Vector3(ZX, 0, 0)) : P.pos) : P.pos);
  U.uYo.value.copy(P.pos).y += .9; U.uCut.value = G.mode === 'play' && G.camMode === 'follow' ? 1 : 0;
  G.quest?.ticks.slice().forEach(f => f(dt)); G.giftG && G.giftTick?.(dt); G.introTick?.(dt);
  G.tickTip(dt);
  if (!G.inZone) { G.updateFolk(dt); for (const o of G.placed) if (o.g.userData.tick && o.g.position.distanceToSquared(G.focus) < 4900) o.g.userData.tick(dt); G.ticks.forEach(f => f(dt)); updateExtras(dt); G.updatePatches(); G.updatePlacing(dt); const hin = G.homeView ? G.homeView === 'in' : G.insideHouse(P.pos) && G.camMode === 'follow'; G.houseRoof.visible = !hin; }
  if (G.deep) G.updateDeep(dt); if (G.cave) G.updateCave(dt);
  G.updateCam(dt); updateBlip(dt); G.updateSky(dt); G.updateWeather(dt); G.updateTVs(dt); G.updatePuffs(dt); G.updateAudio(dt); G.ui.tick(); G.ui.drawLook();
  const air = P.glide ? 2 : P.ground || P.swim ? 0 : 1; if (air !== airWas) { airWas = air; G.ui.refresh(); }
  nearT -= dt; if (nearT < 0) { nearT = .08; let b = null, bd = 1e9; if (G.mode === 'play' && !G.lock && !P.car && !P.sitting) for (const t of G.liveThings()) { const d = Math.hypot(t.x - P.pos.x, t.z - P.pos.z) - (t.big ? 1 : 0), w = d - (t.first ? 3 : 0); if (d < t.r && w - (t.o ? 0 : .4) < bd && Math.abs((t.y ?? P.pos.y) - P.pos.y) < 4) { bd = w; b = t; } } G.ui.near(b); const air = !P.ground && !P.swim; if (air !== G._air) { G._air = air; G.ui.refresh(); } G.ui.goalDist(G.goal && (!G.inZone || G.deep || G.cave) ? Math.hypot(G.goal.x - P.pos.x, G.goal.z - P.pos.z) : null); }
  regT -= dt; if (regT < 0 && G.mode === 'play' && !G.inZone && !G.lock) { regT = 1; const r = G.regionAt(P.pos.x, P.pos.z); if (r !== regNow) { regNow = r; if (r != null && r !== G._reg) { G._reg = r; if (!G.course) G.ui.toast(REGIONS[r].name); } } if (Math.floor(G.t) % 12 === 0) G.persist(); }
};
let slow = 0, frames = 0;
function loop(now) {
  if (!G.manual) requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden) return; const dt = clamp(raw, .001, .05); if (G.arcade) { G.arcade(dt); return; } G.step(dt); G.R.render(G.scene, G.cam);
  // If the phone is struggling, quietly lower the sharpness.
  if (G.mode === 'play' && raw < .5) { frames++; slow = lerp(slow, raw, .02); if (frames > 240 && slow > .03 && !G.eased) { G.eased = true; G.R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35)); G.resize(); } }
}

G.start = () => {
  G.load(); G.cv = el('game'); const R = G.R = new THREE.WebGLRenderer({ canvas: G.cv, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; G.scene = new THREE.Scene(); G.cam = new THREE.PerspectiveCamera(55, 1, .15, 1300); G.camLook = new THREE.Vector3(); G.focus = new THREE.Vector3(); G.things = []; G.ticks = [];
  G.initMaterials(); G.buildWorld(); G.buildHouse(); G.buildBigScreen(); G.buildZone(); G.initPlayer(); G.initPuffs(); G.buildFolk(); G.blip = G.makeBlip(); G.scene.add(G.blip.g); G.buildExtras(); G.buildFun(); G.initInput(); G.initUI(); G.initBricks(); G.initLife(); G.initExplore(); G.initRings(); G.initFriends(); G.initWeather(); G.initHome(); G.initMoves(); G.initDetails(); G.initSpots(); G.initDeep(); G.initCave(); G.initHop(); G.initShop(); G.initHints(); G.kept.forEach(G.delCol); G.applySettings();
  const S = G.save; REGIONS.forEach((r, i) => { const q = QUESTS.find(q => q.region === i); G.wake(i, S.done.includes(q.id) ? 1 : 0); }); if (S.win) { G.big.word = 'YO SIGNAL'; G.big.win = 1; } S.world.slice().forEach(G.spawnGift);
  // Title view: slowly circling the island
  G.titleFocus = new THREE.Vector3(0, 8, 0); G.camMode = 'cut'; G.P.who.g.visible = G.blip.g.visible = false; G.P.blob.visible = false; if (!S.seen) REGIONS.forEach((r, i) => G.wake(i, 1)); let ta = .55; G.ticks.push(dt => { if (G.mode !== 'title') return; ta += dt * .035; const wide = innerWidth > innerHeight ? 82 : 118; G.cam.position.set(Math.sin(ta) * wide, 34, Math.cos(ta) * wide + 8); G.camLook.set(0, 13, -4); });
  el('play').textContent = S.met ? 'Keep playing' : 'Play'; el('play').disabled = false; el('title').classList.add('ready'); el('play').addEventListener('click', G.play, { once: true });
  addEventListener('resize', G.resize); document.addEventListener('visibilitychange', () => { if (document.hidden) { G.persist(); G.hush(); ac?.suspend?.(); } else ac?.resume?.(); }); addEventListener('pagehide', G.persist);
  G.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.persist(); location.reload(); }); // iPhones can drop the 3D view when memory is low
  G.ready = true; if (!G.manual) requestAnimationFrame(loop);
};
G.play = async () => {
  G.audioOn(); G.sfx('click'); if ('speechSynthesis' in window) try { speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch (e) { } await G.ui.fade(true); el('title').classList.remove('on'); const S = G.save; REGIONS.forEach((r, i) => { const q = QUESTS.find(q => q.region === i); G.wake(i, S.done.includes(q.id) ? 1 : 0); }); G.P.who.g.visible = true; G.mode = 'play';
  if (!S.seen) { await G.intro(); return; } if (!S.met) { await G.ui.fade(false); await G.arrive(); return; }
  const at = S.at || [6, 48]; G.blip.g.visible = true; G.teleport(at[0], at[1], Math.PI); G.camFollow(true); G.setGoal(); G.ui.refresh(); await G.ui.fade(false); const n = G.nextMain(); G.say('Blip', n ? `Welcome back, Yo! ${n.who} needs your help.` : 'Welcome back, Yo!', { quick: true, face: 'joy' });
};
