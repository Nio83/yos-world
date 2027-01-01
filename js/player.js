// Touch controls, the camera, and how Yo walks, swims, glides and drives.
'use strict';

// ---------- Touch ----------
const IN = G.input = { x: 0, y: 0, run: 0, look: 0 };
const keys = {}, touches = new Map();
let stick = null;
G.initInput = () => {
  const cv = G.cv, base = el('stick'), knob = el('knob');
  const isLeft = x => x < innerWidth * .5;
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); G.audioOn?.(); try { cv.setPointerCapture(e.pointerId); } catch (_) { }
    const t = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, at: performance.now(), kind: null }; touches.set(e.pointerId, t); G.idle = 0;
  });
  cv.addEventListener('pointermove', e => {
    const t = touches.get(e.pointerId); if (!t) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; t.x = e.clientX; t.y = e.clientY;
    if (!t.kind && Math.hypot(t.x - t.x0, t.y - t.y0) > 9) { t.kind = (isLeft(t.x0) && e.pointerType !== 'mouse' && !stick && G.canMove()) ? 'stick' : 'look'; if (t.kind === 'stick') { stick = t; G.walkTo = null; base.style.transform = `translate(${t.x0}px,${t.y0}px)`; base.classList.add('on'); } }
    if (t.kind === 'stick') { const R = 52; let sx = t.x - t.x0, sy = t.y - t.y0; const d = Math.hypot(sx, sy); if (d > R) { const over = d - R; t.x0 += sx / d * over; t.y0 += sy / d * over; sx = sx / d * R; sy = sy / d * R; base.style.transform = `translate(${t.x0}px,${t.y0}px)`; } knob.style.transform = `translate(${sx}px,${sy}px)`; const k = Math.min(1, d / R); IN.x = sx / R; IN.y = sy / R; IN.run = k; }
    else if (t.kind === 'look' && G.camMode === 'follow') { G.camYaw -= dx * .0062; G.camPitch = clamp(G.camPitch + dy * .0045, -.12, 1.25); G.lookT = 1.8; }
  });
  const up = e => {
    const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId);
    if (t === stick) { stick = null; IN.x = IN.y = IN.run = 0; base.classList.remove('on'); knob.style.transform = ''; }
    else if (!t.kind && e.type === 'pointerup' && performance.now() - t.at < 450) G.tap(e.clientX, e.clientY);
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { G.zoom = clamp((G.zoom || 1) * (1 + Math.sign(e.deltaY) * .08), .6, 1.7); }, { passive: true });
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; keys[e.code] = 1; if (e.code === 'Space' && !e.repeat) { if (G.camMode === 'follow') { e.preventDefault(); G.jump(); } } if ((e.code === 'KeyE' || e.code === 'Enter') && document.activeElement?.tagName !== 'BUTTON' && !e.repeat) G.act?.(); });
  addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
};
// Forget the thumb that is on the stick, so it does not carry him on into the next place. He starts again with a new touch.
G.dropStick = () => { if (stick) stick.kind = 'done'; stick = null; IN.x = IN.y = IN.run = 0; for (const k in keys) keys[k] = 0; el('stick').classList.remove('on'); el('knob').style.transform = ''; };
const canMoveModes = { play: 1 };
G.canMove = () => canMoveModes[G.mode] && !G.lock;
function readInput() {
  if (!G.canMove()) return [0, 0, 0]; let x = IN.x, y = IN.y; const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (kx || ky) { const m = Math.hypot(kx, ky); x = kx / m; y = ky / m; } const m = Math.min(1, Math.hypot(x, y)); return m < .12 ? [0, 0, 0] : [x, y, m];
}

// A quick tap: use the thing you tapped, or walk to that spot.
const ray = () => G._ray || (G._ray = new THREE.Raycaster());
G.screenPos = (x, y, z) => { const v = (G._sp || (G._sp = new THREE.Vector3())).set(x, y, z).project(G.cam); return v.z > 1 ? null : [(v.x * .5 + .5) * innerWidth, (-v.y * .5 + .5) * innerHeight]; };
G.tap = (x, y) => {
  if (G.onStageTap && G.onStageTap(x, y)) return; if (!G.canMove()) { G.ui.tapDialog?.(); return; }
  if (G.build) { G.buildTap(x, y); return; }
  if (G.placing) { const p = G.groundAt(x, y); if (p) G.placing.aim = p; return; }
  let best = null, bd = 62; for (const t of G.liveThings()) { if (t.noTap) continue; const s = G.screenPos(t.x, (t.y ?? G.floorAt(t.x, t.z, 99)) + 1, t.z); if (!s) continue; const d = Math.hypot(s[0] - x, s[1] - y); if (d < bd) { bd = d; best = t; } }
  const p = G.P.pos; if (best && Math.hypot(best.x - p.x, best.z - p.z) < 40) { if (best.auto) { if (!G.P.car) { G.walkTo = { x: best.x, z: best.z, t: 0 }; G.marker(best.x, best.z); return; } } else if (Math.hypot(best.x - p.x, best.z - p.z) < best.r) { best.act(); return; } if (!G.P.car) { G.walkTo = { x: best.x, z: best.z, thing: best, t: 0 }; G.marker(best.x, best.z); return; } }
  const q = G.groundAt(x, y); if (q && !G.P.car) { G.walkTo = { x: q.x, z: q.z, t: 0 }; G.marker(q.x, q.z); }
};
G.groundAt = (x, y) => { // step along the view ray until it goes below the floor
  const r = ray(); r.setFromCamera({ x: x / innerWidth * 2 - 1, y: -y / innerHeight * 2 + 1 }, G.cam); const o = r.ray.origin, d = r.ray.direction; for (let t = 2; t < 70; t += .4) { const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; const f = G.floorAt(px, pz, py + 1); if (f > -20 && py < f) return new THREE.Vector3(px, f, pz); } return null;
};
G.marker = (x, z) => { if (!G.mk) { G.mk = new THREE.Mesh(new THREE.RingGeometry(.35, .5, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false })); G.mk.rotation.x = -Math.PI / 2; G.mk.renderOrder = 5; G.scene.add(G.mk); } G.mk.position.set(x, G.floorAt(x, z, 99) + .1, z); G.mkT = 1; };

// ---------- Yo ----------
G.initPlayer = () => {
  const P = G.P = { pos: new THREE.Vector3(PLACES.spawn.x, 0, PLACES.spawn.z), vy: 0, yaw: Math.PI, sp: 0, ground: true, car: null, glide: false, swim: false, jumps: 0 };
  G.dressYo(); P.glider = G.gliderMesh(); P.glider.visible = false; G.scene.add(P.glider);
  // soft round shadow, so he always looks planted on the ground
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(10,15,45,.55)'); g.addColorStop(1, 'rgba(10,15,45,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); P.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); P.blob.rotation.x = -Math.PI / 2; G.scene.add(P.blob);
  G.camYaw = 0; G.camPitch = .32; G.camDist = 7; G.lookT = 0; G.camMode = 'follow'; G.focus = new THREE.Vector3().copy(P.pos);
};
G.dressYo = () => { const L = G.save.look, old = G.P.who; if (old) G.scene.remove(old.g); const w = G.P.who = G.makePerson({ mat: G.mats.own, skin: SKINS[L.skin], hair: HAIRC[L.hair], shirt: SHIRTS[L.shirt], style: L.style, cap: SHIRTS[(L.shirt + 1) % 6] }); w.pose = old ? old.pose : 'idle'; G.scene.add(w.g); w.g.position.copy(G.P.pos); G.gearYo?.(); };
G.teleport = (x, z, yaw, y) => { const P = G.P; P.pos.set(x, y ?? G.floorAt(x, z, 999), z); if (y == null) P.pos.y = G.floorAt(x, z, 999); P.vy = 0; P.sp = 0; P.glide = P.sitting = false; if (yaw != null) { P.yaw = yaw; G.camYaw = yaw + Math.PI; } G.walkTo = null; G.snapCam = true; };
G.jump = () => {
  const P = G.P; if (G.deep || G.reef) return; if (!G.canMove() || P.car) { if (P.car) (P.car.g.userData.car.honkFn || (() => G.sfx('honk')))(); return; } G.idle = 0; if (P.sitting) { G.stand(); return; }
  // A tap just after stepping off an edge still jumps, and a tap just before landing jumps on landing.
  if (P.ground || P.swim || (!P.glide && P.vy <= 0 && G.t - (P.groundT ?? -9) < .16)) { P.groundT = P.wantJump = -9; P.vy = P.swim ? 7 : 8.6; P.ground = false; P.jumpT = G.t; G.sfx('jump'); }
  else if (!P.glide && G.save.glider) { P.glide = true; P.vy = Math.max(P.vy, -1); G.sfx('glide'); } else if (P.glide) P.glide = false; else P.wantJump = G.t;
};
G.sit = (x, y, z, yaw) => { const P = G.P; P.sitting = { x, y, z, back: P.pos.clone() }; P.pos.set(x, y, z); P.yaw = yaw; P.sp = 0; G.walkTo = null; G.sfx('soft'); };
G.stand = () => { const P = G.P; if (!P.sitting) return; P.pos.copy(P.sitting.back); P.sitting = null; };

function updatePlayer(dt) {
  const P = G.P, w = P.who, p = P.pos; let [ix, iy, m] = readInput(); let dirx = 0, dirz = 0;
  if (m) { G.walkTo = null; G.idle = 0; const s = Math.sin(G.camYaw), c = Math.cos(G.camYaw); dirx = ix * c + iy * s; dirz = -ix * s + iy * c; const d = Math.hypot(dirx, dirz); dirx /= d; dirz /= d; }
  else if (G.walkTo && G.canMove()) { const W = G.walkTo, dx = W.x - p.x, dz = W.z - p.z, d = Math.hypot(dx, dz), stop = W.thing ? Math.max(.6, W.thing.r * .75) : .3; W.t += dt; if (W.last && W.t > .5) { if (Math.hypot(p.x - W.last[0], p.z - W.last[1]) < .5) W.stuck = 1; W.t = 0; W.last = [p.x, p.z]; } else if (!W.last) W.last = [p.x, p.z]; if (d < stop || W.stuck) { G.walkTo = null; if (W.thing && d < W.thing.r && W.thing.tapGo !== false) W.thing.act(); } else { dirx = dx / d; dirz = dz / d; m = clamp(d / 1.5, .45, 1); } }
  if (P.car) { driveCar(dt, dirx, dirz, m); return; }
  if (G.deep) { G.swimDeep(dt, dirx, dirz, m); return; }
  if (G.reef) { G.swimReef(dt, dirx, dirz, m); return; }
  if (m && G.doing?.only) G.doing.act();
  if (P.sitting) { w.pose = P.sitting.pose || 'sit'; if (m) G.stand(); else P.sitting.ride?.(dt); if (!P.sitting) G.ui.refresh(); w.g.position.copy(p); w.g.position.y -= .28; w.g.rotation.y = P.yaw; w.sp = 0; G.animPerson(w, dt); P.blob.visible = false; return; }
  const water = G.inZone ? null : waterAt(p.x, p.z); P.swim = water != null && p.y < water - .55;
  const top = P.swim ? 4.6 : P.glide ? 11 : 8.6 * (P.ground ? G.tiredK() : Math.max(.8, G.tiredK())); // tired legs are slower, but he can still jump over things
  P.sp = damp(P.sp, m * top, m ? 9 : 13, dt); if (P.sp < .05) P.sp = 0;
  if (m) { P.yaw += angDiff(P.yaw, Math.atan2(dirx, dirz)) * (1 - Math.exp(-13 * dt)); P.dx = dirx; P.dz = dirz; }
  const ox = p.x, oz = p.z; p.x += (P.dx || 0) * P.sp * dt; p.z += (P.dz || 0) * P.sp * dt;
  if (!G.inZone) { const f0 = heightAt(ox, oz), f1 = heightAt(p.x, p.z), run = Math.hypot(p.x - ox, p.z - oz); if (P.ground && run > .001 && (f1 - f0) / run > 1.7 && f1 > p.y + .05) { p.x = ox; p.z = oz; const nx = heightAt(ox + .5, oz) - heightAt(ox - .5, oz), nz = heightAt(ox, oz + .5) - heightAt(ox, oz - .5), nl = Math.hypot(nx, nz) || 1, dot = ((P.dx || 0) * nx + (P.dz || 0) * nz) / nl; p.x += ((P.dx || 0) - nx / nl * dot) * P.sp * dt * .8; p.z += ((P.dz || 0) - nz / nl * dot) * P.sp * dt * .8; }
    const R = Math.hypot(p.x, p.z); if (P.swim && R > 150) { const k = (R - 150) / 14 * 4.6 * dt / R; p.x -= p.x * k; p.z -= p.z * k; if (R > 160 && G.t > (G.seaT || 0)) { G.seaT = G.t + 40; G.ui.toast('The waves carry you back to the island.', 3); } } // a gentle current
    if (R > 178) { p.x *= 178 / R; p.z *= 178 / R; } }
  const bump = G.collide(p, .38, p.y); if (bump) G.onBump?.(bump, p); if (G.inZone) G.zoneBounds(p);
  const fl = G.floorAt(p.x, p.z, p.y + (P.ground ? .25 : 0));
  if (P.swim && P.vy <= 0.01) { p.y = damp(p.y, water - .95, 6, dt); if (fl > p.y) p.y = fl; P.vy = 0; P.ground = false; P.glide = false; if (P.sp > 1 && Math.random() < dt * 5) G.puff(p.x, water + .05, p.z, 0xffffff, 2); }
  else {
    P.vy -= (P.glide ? 0 : P.vy > 0 ? 21 : 27) * dt; if (P.glide) P.vy = damp(P.vy, G.lift(p) ?? -1.9, 3, dt); const wasAir = !P.ground; p.y += P.vy * dt;
    if (P.ground && P.vy <= 0 && p.y > fl && p.y - fl < .55) p.y = fl; // stick to slopes
    if (p.y <= fl) { if (wasAir && P.vy < -5) { G.sfx('land'); G.puff(p.x, fl + .1, p.z, 0xffffff, 6); } p.y = fl; P.vy = 0; P.ground = true; P.glide = false; P.groundT = G.t; if (G.t - (P.wantJump ?? -9) < .18) G.jump(); } else P.ground = false;
    if (water != null && p.y < water - .9 && P.vy < 0) { if (wasAir && P.vy < -3) { G.sfx('splash'); G.puff(p.x, water + .1, p.z, 0xffffff, 16); } }
  }
  w.pose = G.pose || (P.swim ? 'swim' : P.glide ? 'glide' : !P.ground && G.t - (P.jumpT || 0) < 3 && p.y - fl > .25 ? 'air' : P.sp > .3 ? 'run' : 'idle'); w.sp = P.sp;
  if (w.pose === 'run') { const st = Math.floor(w.ph / Math.PI); if (st !== P.step) { P.step = st; G.sfx('step', G.groundKind(p, fl)); G.onStep?.(p, fl, st & 1); } }
  // Swimming: float high enough that his whole face stays out of the water.
  P.float = damp(P.float || 0, P.swim ? .78 : 0, P.swim ? 7 : 12, dt); w.g.position.copy(p); w.g.position.y += P.float; w.g.rotation.set(0, P.yaw, 0); G.animPerson(w, dt); G.afterPose?.(P, w); P.glider.visible = P.glide; if (P.glide) { P.glider.position.set(p.x, p.y + 2.35, p.z); P.glider.rotation.set(.1, P.yaw, Math.sin(G.t * 2) * .05, 'YXZ'); }
  P.blob.visible = !P.swim; P.blob.position.set(p.x, fl + .06, p.z); const bs = clamp(1 - (p.y - fl) * .06, .3, 1); P.blob.scale.set(bs, bs, 1);
}

// ---------- Driving: push the way you want to go ----------
G.enterCar = c => { const P = G.P; G.dropCarry?.(); P.car = c; P.sp = 0; G.walkTo = null; const D = c.g.userData.car; P.who.pose = 'drive'; P.who.g.scale.setScalar(D.fit || 1); c.vel = 0; P.yaw = c.g.rotation.y; G.sfx('door'); D.sound && G.engine?.(D.sound); G.ui.refresh(); };
G.exitCar = () => { const P = G.P, c = P.car; if (!c) return; P.car = null; P.who.g.scale.setScalar(1); G.engine?.(null); c.gift.x = c.g.position.x; c.gift.z = c.g.position.z; c.gift.a = c.yaw ?? c.g.rotation.y; G.moveGiftCol?.(c); G.persist(); const a = c.gift.a, D = c.g.userData.car; const near = inTower(c.g.position.x, c.g.position.z) && Math.cos(a) < 0 ? -1 : 1; /* in the car tower he gets out on the coin machine's side */ for (const s of [near, -near, 1.8 * near, -1.8 * near]) { const x = c.g.position.x + Math.cos(a) * (D.wid + .8) * s, z = c.g.position.z - Math.sin(a) * (D.wid + .8) * s; if (waterAt(x, z) == null) { P.pos.set(x, G.floorAt(x, z, 99), z); break; } } P.vy = 0; P.sp = 0; P.yaw = a; G.sfx('door'); G.ui.refresh(); };
function driveCar(dt, dx, dz, m) {
  const P = G.P, c = P.car, g = c.g, D = g.userData.car, q = g.position; if (c.yaw == null) c.yaw = g.rotation.y;
  if (m) { const want = Math.atan2(dx, dz), diff = angDiff(c.yaw, want), sharp = Math.abs(diff), tr = (2.7 - clamp(c.vel / D.speed, 0, 1) * .9); c.yaw += clamp(diff, -tr * dt, tr * dt); c.steer = damp(c.steer || 0, clamp(diff * 1.4, -.5, .5), 10, dt); const tgt = D.speed * m * (sharp > 1.9 ? .28 : sharp > .8 ? .6 : 1); c.vel = damp(c.vel, tgt, tgt > c.vel ? (D.sound === 'v8' ? 1.5 : 1.25) : 3, dt); } else { c.vel = damp(c.vel, 0, 2.2, dt); c.steer = damp(c.steer || 0, 0, 10, dt); }
  if (c.vel < .05) c.vel = 0; const nx = q.x + Math.sin(c.yaw) * c.vel * dt, nz = q.z + Math.cos(c.yaw) * c.vel * dt, t = { x: nx, z: nz }, fx = nx + Math.sin(c.yaw) * D.len, fz = nz + Math.cos(c.yaw) * D.len;
  const steep = (heightAt(fx, fz) - heightAt(nx, nz)) / D.len > 1.0, wet = !D.hover && (heightAt(fx, fz) < .15 || waterAt(fx, fz) != null) || Math.hypot(nx, nz) > 170;
  if (steep || wet) { c.vel *= Math.exp(-14 * dt); if (c.vel > 3) G.sfx('bump'); } else { const f = { x: fx - Math.sin(c.yaw) * .9, z: fz - Math.cos(c.yaw) * .9 }, f0x = f.x, f0z = f.z; const h1 = G.collide(f, 1.05, q.y + .3, 1.4, c), h2 = G.collide(t, 1.15, q.y + .3, 1.4, c); if (h1 || h2) { t.x += f.x - f0x; t.z += f.z - f0z; if (c.vel > 7) { G.sfx('bump'); G.puff(f.x, q.y + .8, f.z, 0xffffff, 8); } c.vel *= Math.exp(-9 * dt); } q.x = t.x; q.z = t.z; }
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw), L = D.len * .65, hf = heightAt(q.x + s * L, q.z + k * L), hb = heightAt(q.x - s * L, q.z - k * L), hl = heightAt(q.x + k, q.z - s), hr = heightAt(q.x - k, q.z + s), fl = G.floorAt(q.x, q.z, q.y + .4), y = Math.max((hf + hb) / 2, fl, D.hover ? waterAt(q.x, q.z) ?? 0 : -99);
  q.y = damp(q.y, y, 16, dt); g.rotation.order = 'YXZ'; g.rotation.y = c.yaw; g.rotation.x = damp(g.rotation.x, -Math.atan2(hf - hb, 2 * L), 9, dt); g.rotation.z = damp(g.rotation.z, Math.atan2(hl - hr, 2) - (c.steer || 0) * clamp(c.vel / D.speed, 0, 1) * .09, 9, dt);
  (g.wheels || []).forEach((w, i) => { w.rotation.order = 'YXZ'; w.rotation.x += c.vel * dt / .42; if (i < 2) w.rotation.y = c.steer || 0; }); if (c.vel > 8 && roadDist(q.x, q.z) > ROADW && Math.random() < dt * 22) G.puff(q.x - s * D.len, q.y + .2, q.z - k * D.len, 0xe8dcae, 1);
  P.pos.copy(q); P.yaw = c.yaw; P.sp = c.vel; const w = P.who; w.pose = 'drive'; g.updateMatrixWorld(); w.g.position.set(...D.seat).applyMatrix4(g.matrixWorld); w.g.rotation.set(g.rotation.x, c.yaw, g.rotation.z, 'YXZ'); w.g.visible = !D.low || true; G.animPerson(w, dt); P.blob.visible = false; P.glider.visible = false; G.engineSet?.(c.vel / D.speed, m);
}

// ---------- Camera ----------
const cT = { p: null, l: null };
G.cutTo = (pos, look, s = 0) => { G.camMode = 'cut'; const a = G.cam.position.clone(), b = G.camLook.clone(), p = new THREE.Vector3(...pos), l = new THREE.Vector3(...look); if (!s) { G.cam.position.copy(p); G.camLook.copy(l); return Promise.resolve(); } return G.tween(s, k => { G.cam.position.lerpVectors(a, p, k); G.camLook.lerpVectors(b, l, k); }); };
G.camFollow = snap => { G.camMode = 'follow'; if (snap) G.snapCam = true; else G.camBlend = 0; };
// Show a box of this size, whatever the screen shape. low = pixels covered by cards at the bottom, [phone upright, phone sideways].
G.frameStage = (cx, cy, cz, w, h, { tilt = .28, turn = 0, low = [120, 60], s = 0 } = {}) => { const f = G.cam.fov * Math.PI / 360, asp = innerWidth / innerHeight, side = innerWidth > innerHeight, Hh = innerHeight, tall = Hh > 560, top = side && !tall ? 66 : 150, bot = side && !tall ? low[1] : low[0], vis = Math.max(.3, 1 - (top + bot) / Hh), up = (bot - top) / Hh; if (!side) w *= .9; const d = Math.max(h / 2 / Math.tan(f) / vis, w / 2 / Math.tan(f) / asp) * 1.08; G.viewUp = up; const p = [cx + Math.sin(turn) * Math.cos(tilt) * d, cy + Math.sin(tilt) * d, cz + Math.cos(turn) * Math.cos(tilt) * d]; G.stageCam = [cx, cy, cz, w, h, { tilt, turn, low }]; return G.cutTo(p, [cx, cy, cz], s); };
// How much to tip the view for the hill ahead: up on a climb, down on the way down. Measured over 11 meters, so small bumps do nothing.
function hillTilt() {
  const P = G.P, p = P.pos; if (G.inZone || G.placing || G.build || P.sitting || P.swim || P.glide || G.insideHouse?.(p)) return 0;
  const x = -Math.sin(G.camYaw), z = -Math.cos(G.camYaw), h = d => Math.max(0, heightAt(p.x + x * d, p.z + z * d)), a = Math.atan(((h(9) + h(6)) / 2 - h(-2)) / 9.5);
  return Math.abs(a) < .05 ? 0 : a > 0 ? Math.min(.95, a * 1.15) : Math.max(-.3, a * .45);
}
function updateCam(dt) {
  const P = G.P, c = G.cam; G.lookT -= dt;
  if (G.camMode === 'follow') {
    const car = P.car, inside = G.insideHouse?.(P.pos) || !!G.hall, [ix] = readInput(), mv = P.sp > .5; G.viewUp = damp(G.viewUp || 0, 0, 5, dt); if (Math.abs(G.viewUp) < .002) G.viewUp = 0;
    // The camera swings behind him on its own, so one thumb is enough.
    if (mv && G.lookT < 0) { if (stick || keys.KeyA || keys.KeyD || keys.ArrowLeft || keys.ArrowRight) G.camYaw -= ix * (car ? 1.9 : 1.55) * dt * Math.min(1, P.sp / 5); else if (G.walkTo) G.camYaw += angDiff(G.camYaw, P.yaw + Math.PI) * (1 - Math.exp(-1.1 * dt)); G.camPitch = damp(G.camPitch, P.glide ? .48 : G.placing ? .6 : car ? .3 : .34, .9, dt); }
    const wide = innerWidth > innerHeight ? 1 : 1.12, dist = (G.cave ? 4.15 : G.hall ? 6.1 : inside ? (car ? 10 : 7.4) : car ? 11 + P.sp * .12 : P.glide ? 9 : P.sitting ? 6 : 7) * wide * (G.zoom || 1); G.camDist = damp(G.camDist, dist, 4, dt); G.insideK = damp(G.insideK || 0, inside && !G.hall ? 1 : 0, 5, dt); if (G.snapCam) G.camHill = hillTilt(); else if (P.ground || P.car || P.glide || P.swim) G.camHill = damp(G.camHill || 0, hillTilt(), 2.4, dt);
    const tilt = Math.max(Math.min(G.camPitch, -.12), G.camPitch - (G.camHill || 0)), pitch = G.hall ? clamp(G.camPitch, .26, .52) : lerp(tilt, Math.max(G.camPitch, .72), G.insideK);
    const ty = P.pos.y + (car ? 1.6 : P.sitting ? .9 : 1.45), want = G._w1 || (G._w1 = new THREE.Vector3()), look = G._w2 || (G._w2 = new THREE.Vector3()); if (G.snapCam) { G.camTy = ty; G.camDist = dist; } G.camTy = damp(G.camTy ?? ty, ty, P.ground || P.car ? 12 : 8, dt); look.set(P.pos.x, G.camTy, P.pos.z);
    want.set(look.x + Math.sin(G.camYaw) * Math.cos(pitch) * G.camDist, look.y + Math.sin(pitch) * G.camDist, look.z + Math.cos(G.camYaw) * Math.cos(pitch) * G.camDist);
    if (G.deep) G.camDeep(want, look); if (G.cave) G.camCave(want, look); if (G.inClouds) G.camClouds(want, look); if (G.reef) G.camReef(want, look); if (G.workshop) G.camWorkshop(want, look); if (G.store) G.camStore(want, look);
    if (!G.inZone) { let lift = 0; for (let k = .35; k <= 1; k += .13) { const x = lerp(look.x, want.x, k), z = lerp(look.z, want.z, k), y = lerp(look.y, want.y, k); lift = Math.max(lift, (Math.max(heightAt(x, z), -.3) + .7 - y) / k); } G.camLift = damp(G.camLift || 0, lift, lift > (G.camLift || 0) ? 14 : 4, dt); want.y += G.camLift; }
    if (G.snapCam) { c.position.copy(want); G.camLook.copy(look); G.snapCam = false; G.camBlend = 1; } else { G.camBlend = Math.min(1, (G.camBlend ?? 1) + dt / 1.1); const k = G.camBlend < 1 ? 1 - Math.exp(-(3 + 14 * G.camBlend) * dt) : 1; c.position.lerp(want, k); G.camLook.lerp(look, k); }
  }
  c.lookAt(G.camLook); if (G.shake > 0 && !G.save.set.calm) { G.shake -= dt; c.position.y += Math.sin(G.t * 60) * G.shake * .25; }
  // While he dances, the picture slides over a little to make room for the dance buttons.
  const land = innerWidth > innerHeight; G.danceK = damp(G.danceK || 0, G.dance ? 1 : 0, 5, dt); if (G.danceK < .002) G.danceK = 0;
  const vx = land ? -G.danceK * 46 : 0, vy = ((G.viewUp || 0) / 2 + (land ? 0 : G.danceK * .08)) * innerHeight; if (vx || vy) c.setViewOffset(innerWidth, innerHeight, vx, vy, innerWidth, innerHeight); else if (c.view) c.clearViewOffset();
}
G.updatePlayer = updatePlayer; G.updateCam = updateCam;

// Little puffs and sparkles: one reused pool.
G.initPuffs = () => { const n = 160, m = G.puffs = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.13, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), n); m.frustumCulled = false; G.pf = Array.from({ length: n }, () => ({ l: 0 })); G.pfi = 0; const c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c); G.scene.add(m); };
G.puff = (x, y, z, color = 0xffffff, n = 8, o = {}) => { const c = G._pc || (G._pc = new THREE.Color()); for (let i = 0; i < n; i++) { const k = G.pfi = (G.pfi + 1) % 160, f = G.pf[k], a = Math.random() * 6.28, s = (o.s || 2.2) * (.4 + Math.random() * .8); Object.assign(f, { x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: (o.up || 2.5) * (.4 + Math.random()), l: o.l || .7, L: o.l || .7, g: o.g ?? 6, k: o.k || 1 }); G.puffs.setColorAt(k, c.set(Array.isArray(color) ? color[i % color.length] : color)); } G.puffs.instanceColor.needsUpdate = true; };
G.updatePuffs = dt => { const M = G._pm || (G._pm = new THREE.Matrix4()); G.pf.forEach((f, i) => { if (f.l > 0) { f.l -= dt; f.vy -= f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; const near = Math.abs(f.x - G.cam.position.x) + Math.abs(f.y - G.cam.position.y) + Math.abs(f.z - G.cam.position.z), s = Math.max(0, f.l / f.L) * f.k * clamp((near - 1.2) / 2, 0, 1); M.makeScale(s, s, s).setPosition(f.x, f.y, f.z); } else M.makeScale(0, 0, 0); G.puffs.setMatrixAt(i, M); }); G.puffs.instanceMatrix.needsUpdate = true; if (G.mkT > 0) { G.mkT -= dt * 1.6; G.mk.visible = true; G.mk.material.opacity = Math.max(0, G.mkT); G.mk.scale.setScalar(1.6 - G.mkT * .6); } else if (G.mk) G.mk.visible = false; };
G.confetti = (x, y, z, n = 40) => G.puff(x, y, z, [0xff5a6a, 0xffc21f, 0x2f6bff, 0x1fb873, 0xffffff, 0x8b4dff], n, { s: 5, up: 6, l: 1.7, k: 1.3 });
