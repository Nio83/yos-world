// Free building with toy bricks, anywhere on the island. Also the small living things: butterflies by day, fireflies by night.
'use strict';
const BRICKC = ['#e8313a', '#ff8a2a', '#ffc21f', '#1fb873', '#2f6bff', '#8b4dff', '#ffffff', '#2b2e38'], BH = .6, BMAX = 1500;
const bkey = (i, j, k) => i + ',' + j + ',' + k;

G.initBricks = () => {
  const b = new Build(); b.box(.99, BH - .01, .99, '#ffffff', 0, BH / 2, 0); for (const x of [-.25, .25]) for (const z of [-.25, .25]) b.add(new THREE.CylinderGeometry(.15, .15, .1, 8, 1), '#ffffff', x, BH + .05, z);
  const m = G.brickMesh = new THREE.InstancedMesh(b.geo(), G.mats.solid, BMAX); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); G.island.add(m); G.bricks = []; G.brickAt = new Map(); const S = G.save.bricks || (G.save.bricks = []); for (let n = 0; n + 3 < S.length; n += 4) putBrick(S[n], S[n + 1], S[n + 2], S[n + 3]);
  el('btnbuild').innerHTML = svg('brick'); tapOn(el('btnbuild'), () => { G.build ? G.stopBuild() : G.startBuild(); });
  el('buildbar').innerHTML = BRICKC.map((c, i) => `<button data-c="${i}" aria-label="Brick color ${i + 1}" style="--c:${c}"><b></b></button>`).join('') + `<button data-c="-1" class="txt">${svg('broom')}Take away</button><button data-c="done" class="txt go">${svg('check')}Done</button>`;
  el('buildbar').querySelectorAll('button').forEach(e => tapOn(e, () => { const v = e.dataset.c; G.sfx('click'); if (v === 'done') { G.stopBuild(); return; } G.build.c = +v; if (+v < 0) G.ui.toast('Tap a brick to take it away'); markBuild(); }));
};
const _m4 = new THREE.Matrix4(), _bc = new THREE.Color();
function putBrick(i, j, k, c) {
  const key = bkey(i, j, k); if (G.brickAt.has(key) || G.bricks.length >= BMAX) return null; const o = { i, j, k, c, key, n: G.bricks.length }; G.bricks.push(o); G.brickAt.set(key, o); const m = G.brickMesh; m.setMatrixAt(o.n, _m4.makeTranslation(i + .5, k * BH, j + .5)); m.setColorAt(o.n, _bc.set(BRICKC[c] || '#fff')); m.count = G.bricks.length; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; o.col = G.addCol({ x: i + .5, z: j + .5, hx: .5, hz: .5, y0: k * BH, y1: (k + 1) * BH }); return o;
}
function dropBrick(o) { // the last brick moves into the empty slot
  const m = G.brickMesh, L = G.bricks, z = L.pop(); G.delCol(o.col); G.brickAt.delete(o.key); if (z !== o) { L[o.n] = z; z.n = o.n; m.setMatrixAt(z.n, _m4.makeTranslation(z.i + .5, z.k * BH, z.j + .5)); m.setColorAt(z.n, _bc.set(BRICKC[z.c])); } m.count = L.length; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
}
const saveBricks = () => { G.save.bricks = G.bricks.flatMap(o => [o.i, o.j, o.k, o.c]); G.persist(); };
const markBuild = () => { el('buildbar').querySelectorAll('button').forEach(e => e.classList.toggle('sel', e.dataset.c === String(G.build?.c))); };
G.startBuild = () => { if (G.P.car || G.P.sitting || G.placing) return; G.build = { c: 0 }; G.walkTo = null; G.camPitch = Math.max(G.camPitch, .5); G.sfx('lego'); markBuild(); G.ui.refresh(); G.ui.toast('Tap the ground to put a brick. Tap a brick to stack.', 3.5); if (!G.save.built) { G.save.built = true; G.speak('Tap the ground to put a brick. Tap a brick to stack.'); } };
G.stopBuild = () => { G.build = null; saveBricks(); G.ui.refresh(); };
G.buildTap = (x, y) => {
  const r = ray(), B = G.build; r.setFromCamera({ x: x / innerWidth * 2 - 1, y: -y / innerHeight * 2 + 1 }, G.cam); G.brickMesh.boundingSphere = null; const hit = G.bricks.length ? r.intersectObject(G.brickMesh)[0] : null, g = G.groundAt(x, y), far = hit ? hit.distance : 1e9, gd = g ? g.distanceTo(G.cam.position) : 1e9; let i, j, k;
  if (hit && far < gd + 1.2) {
    const o = G.bricks[hit.instanceId]; if (B.c < 0) { dropBrick(o); G.sfx('pop'); G.puff(o.i + .5, o.k * BH + .3, o.j + .5, new THREE.Color(BRICKC[o.c]).getHex(), 9, { s: 3 }); saveBricks(); return; }
    const n = hit.face.normal; [i, j, k] = [o.i, o.j, o.k]; if (n.y > .5 || hit.point.y > (o.k + 1) * BH - .02) k++; else if (n.y < -.5) k--; else if (Math.abs(n.x) > Math.abs(n.z)) i += Math.sign(n.x); else j += Math.sign(n.z);
  } else if (g) { if (B.c < 0) return; i = Math.floor(g.x); j = Math.floor(g.z); k = Math.round(g.y / BH); while (G.brickAt.has(bkey(i, j, k))) k++; } else return;
  const px = i + .5, pz = j + .5, P = G.P.pos, no = Math.hypot(px - P.x, pz - P.z) > 22 ? 'Walk closer first.' : Math.hypot(px, pz + 19) < 9 ? 'Too close to the Big Screen.' : G.byPortal(px, pz, 0) ? 'Keep the doorway clear.' : nearHouse(px, pz, 1.5) ? inStore(px, pz, 1.5) ? 'Too close to the store.' : 'Too close to the house.' : k * BH > 60 ? 'That is as high as it goes!' : G.bricks.length >= BMAX ? 'Wow! You used every brick. Take some away to build more.' : null;
  if (no) { G.sfx('wrong'); G.ui.toast(no); return; } const o = putBrick(i, j, k, B.c); if (!o) return; if (Math.abs(px - P.x) < .85 && Math.abs(pz - P.z) < .85 && P.y < (k + 1) * BH && P.y + 1.6 > k * BH) { P.y = (k + 1) * BH + .02; G.P.vy = 0; } G.sfx('lego'); G.puff(px, k * BH + .1, pz, 0xffffff, 5, { s: 2 }); saveBricks();
};

// ---------- Butterflies and fireflies ----------
G.initLife = () => {
  const N = 16, cs = ['#ff8a2a', '#5ba8ff', '#ff7fb0', '#ffe23d'], wing = new THREE.CircleGeometry(.15, 6); wing.translate(.13, 0, 0); wing.rotateX(-Math.PI / 2); const flies = Array.from({ length: N }, (_, i) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: cs[i % 4], side: THREE.DoubleSide }); g.a = new THREE.Mesh(wing, m); g.b = new THREE.Mesh(wing, m); g.add(g.a, g.b); g.ph = i * 2.4; g.hx = 0; g.hz = 0; g.set = false; G.island.add(g); return g; });
  const F = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 5), new THREE.MeshBasicMaterial({ color: 0xeaff7a, transparent: true }), 40), M = new THREE.Matrix4(), S = Array.from({ length: 40 }, (_, i) => ({ x: 0, z: 0, ph: i * 1.7, on: false })); F.frustumCulled = false; G.island.add(F);
  const spot = (o, x, z, r) => { const a = Math.random() * 6.28, d = 5 + Math.random() * r, nx = x + Math.cos(a) * d, nz = z + Math.sin(a) * d; if (heightAt(nx, nz) < 1.4 || heightAt(nx, nz) > 16 || waterAt(nx, nz) != null) return false; o.hx = nx; o.hz = nz; return true; };
  G.ticks.push(() => {
    const P = G.focus, day = G.night < .4, t = G.t; for (const g of flies) { if (!g.set || Math.hypot(g.hx - P.x, g.hz - P.z) > 34) g.set = spot(g, P.x, P.z, 24); g.visible = day && g.set && g.position.distanceToSquared(G.cam.position) > 14; if (!day || !g.set) continue; const x = g.hx + Math.sin(t * .5 + g.ph) * 2.6, z = g.hz + Math.cos(t * .37 + g.ph * 2) * 2.6; g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z); g.position.set(x, heightAt(x, z) + 1 + Math.sin(t * 1.9 + g.ph) * .45, z); const f = Math.sin(t * 13 + g.ph) * 1.05; g.a.rotation.z = f; g.b.rotation.z = Math.PI - f; }
    F.visible = !day; if (day) return; F.material.opacity = clamp((G.night - .4) * 3, 0, 1); S.forEach((s, i) => { if (!s.on || Math.hypot(s.hx - P.x, s.hz - P.z) > 32) s.on = spot(s, P.x, P.z, 22); const k = s.on ? Math.max(.001, .5 + Math.sin(t * 1.6 + s.ph * 3) * .9) : .001, x = (s.hx || 0) + Math.sin(t * .3 + s.ph) * 2, z = (s.hz || 0) + Math.cos(t * .24 + s.ph) * 2; F.setMatrixAt(i, M.makeScale(k, k, k).setPosition(x, heightAt(x, z) + .9 + Math.sin(t * .7 + s.ph) * .6, z)); }); F.instanceMatrix.needsUpdate = true;
  });
};
