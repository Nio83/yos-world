// Digger the mole's jobs in the cave: a mine cart ride, a wall to dig, and a beam of light to steer.
'use strict';
G.JOBS.cave = (() => {
  const { mk, tag, JX } = Jobs, rock = ['#6b5e52', '#7a6c5e', '#5c5148', '#857565'], GEM = ['#7ff5ff', '#ff8be0', '#9dff7a', '#ffe27a', '#b9a0ff'], DARK = { stars: 0, fog: [20, 74], top: '#2a1f3a', hor: '#4a3850', sun: '#ffe2b8', power: 2.4, amb: 2.6 };
  const gem = (c, to, x, y, z, s = 1) => { const m = mk(b => b.cone(.3, .42, 6, c, 0, .21, 0).cone(.3, .3, 6, c, 0, -.15, 0, { rx: Math.PI }), x, y, z, 0, to, G.mats.glow, false); m.scale.setScalar(s); return m; };
  const makeCart = to => mk(b => { b.rbox(1.5, .75, 1.9, .12, '#8a5a3a', 0, .72, 0).rbox(1.6, .14, 2, .05, '#c9a24a', 0, 1.08, 0).box(1.2, .1, 1.6, '#3a2a20', 0, 1.06, 0); for (const x of [-.72, .72]) for (const z of [-.6, .6]) b.cyl(.26, .26, .14, 12, '#4a5068', x, .26, z, { rz: Math.PI / 2 }); }, 0, 0, 0, 0, to);

  // ---------- 1. Mine cart: change tracks, jump the logs, grab the gems ----------
  const cart = {
    id: 'cart', n: 'Mine Cart Ride', icon: '🛤️', how: ['Hop in the cart! Tap the arrows to change tracks, and grab the gems. Jump over the logs!', 'This track is longer. Look ahead, and pick your track early!', 'This is the fast track! Watch for two rocks side by side.'],
    start(J, lv) {
      const P = G.P, cx = s => Math.sin(s * .028) * 7 + Math.sin(s * .011) * 5, cy = s => Math.sin(s * .02) * 2.2, rows = [16, 21, 26][lv - 1], gap = 13, len = 40 + rows * gap + 26, g = J.g, LANE = 2, r = Math.random;
      J.rail(DARK);
      // the tunnel: floor, walls and roof as one long tube of flat pieces
      { const pr = [[-7, 0], [-8.2, 3.4], [-5.6, 7], [0, 8.2], [5.6, 7], [8.2, 3.4], [7, 0]], V = [], C = [], c = new THREE.Color(), n = Math.ceil((len + 60) / 5); const at = (i, k) => { const s = i * 5 - 20, q = pr[k % 7], j = 1 + (hash2(i, k % 7) - .5) * .22; return [cx(s) + q[0] * j, cy(s) + q[1] * (q[1] ? j : 1) - .06, -s]; };
        for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) { const a = at(i, k), b = at(i, k + 1), d = at(i + 1, k), e = at(i + 1, k + 1); V.push(...a, ...b, ...d, ...b, ...e, ...d); c.set(k === 6 ? '#6f5c48' : rock[(i + k) % 4]).multiplyScalar(.75 + hash2(i, k + 9) * .35); for (let q = 0; q < 6; q++) C.push(c.r, c.g, c.b); }
        const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); f.computeVertexNormals(); g.add(new THREE.Mesh(f, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); }
      const inst = (fn, L, mat) => { const b = new Build(); fn(b); const m = new THREE.InstancedMesh(b.geo(), mat || G.mats.own, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(); L.forEach((p, i) => { m.setMatrixAt(i, M.compose(v.set(p[0], p[1], p[2]), q.setFromEuler(e.set(p[5] || 0, p[3] || 0, 0)), sc.setScalar(p[4] || 1))); if (p[6]) m.setColorAt(i, col.set(p[6])); }); m.frustumCulled = false; g.add(m); return m; };
      const yaw = s => -Math.atan(cx(s + 1) - cx(s)), tilt = s => Math.atan(cy(s + 1) - cy(s)), T = [], F = [], K = [];
      for (let s = -18; s < len + 30; s += 2) for (const l of [-1, 0, 1]) T.push([cx(s) + l * LANE, cy(s), -s, yaw(s), 1, tilt(s)]);
      inst(b => { b.box(1.5, .09, .34, '#6a4a32', 0, .05, 0); for (const x of [-.55, .55]) b.box(.1, .12, 2.06, '#b9c4d6', x, .14, 0); }, T);
      for (let s = 0; s < len + 30; s += 16) F.push([cx(s), cy(s), -s, yaw(s)]);
      inst(b => { for (const x of [-5.4, 5.4]) b.cyl(.24, .28, 6.2, 7, '#7a5638', x, 3, 0).ball(.26, 1, '#ffc56a', x * .93, 3.6, .3); b.rbox(11.6, .42, .42, .05, '#6a4a32', 0, 6.1, 0); }, F);
      for (let s = 4; s < len + 30; s += 3.2) { const z = Math.floor(s / 90) % 5; for (const x of [-1, 1]) K.push([cx(s) + x * (5 + r() * 1.5), cy(s) + .1, -s - r(), r() * 6, .7 + r() * 1.2, 0, r() < .75 ? GEM[z] : GEM[(z + 2) % 5]]); }
      inst(b => { for (let i = 0; i < 3; i++) b.cone(.17, .9 + i * .25, 5, '#ffffff', (i - 1) * .24, .45, i * .1, { rz: (1 - i) * .3 }); }, K, new THREE.MeshBasicMaterial());
      // what is on the track
      const items = [], put = (k, l, s) => { const o = k === 'gem' ? gem(GEM[Math.floor(s / 90) % 5], g, cx(s) + l * LANE, cy(s) + 1, -s, 1.25) : k === 'rock' ? mk(b => b.ball(.85, 0, '#8d7c6a', 0, .6, 0, { jitter: .25 }).ball(.5, 0, '#a08d78', .4, .3, .3, { jitter: .2 }), cx(s) + l * LANE, cy(s), -s, r() * 6, g) : mk(b => { b.cyl(.34, .34, 7, 9, '#a0673c', 0, .5, 0, { rz: Math.PI / 2 }); for (const x of [-3.5, 3.5]) b.cyl(.3, .3, .05, 9, '#e8c48a', x, .5, 0, { rz: Math.PI / 2 }); }, cx(s), cy(s), -s, yaw(s), g); items.push({ k, l, s, o }); };
      let lane = 0, all = 0; const rnd = n => Math.floor(r() * n) - 1;
      for (let i = 0; i < rows; i++) {
        const s = 40 + i * gap, l = clamp(lane + rnd(3), -1, 1), log = i > 2 && i % [6, 5, 4][lv - 1] === 3; for (let k = 0; k < 2; k++) { put('gem', log ? lane : l, s + (log ? 5 : 0) + k * 2.4); all++; } if (log) { put('log', 0, s); continue; } lane = l;
        const free = [-1, 0, 1].filter(q => q !== l); if (i > 1 && (lv > 1 || i % 2)) put('rock', free[Math.floor(r() * 2)], s + 1); if (lv === 3 && i % 3 === 2) free.forEach(q => { if (!items.some(o => o.k === 'rock' && o.l === q && o.s === s + 1)) put('rock', q, s + 1); });
      }
      const need = Math.round(all * [.45, .5, .55][lv - 1]), c = makeCart(g); mk(b => { for (const x of [-4, 4]) b.cyl(.2, .2, 5, 8, '#ffd23f', x, 2.5, 0); b.rbox(8.6, 1.1, .3, .08, '#ff5a6a', 0, 5, 0); for (let i = 0; i < 8; i++) b.box(.5, .5, .06, i % 2 ? '#ffffff' : '#2b2e38', -2 + i * .57, 5, .18); }, cx(len - 14), cy(len - 14), -(len - 14), yaw(len - 14), g);
      const speed = [8.5, 10, 11.5][lv - 1]; let s = 0, l = 0, x = 0, y = 0, vy = 0, slow = 0, got = 0, clack = 0, told = false; P.who.g.visible = true;
      J.pad({ left() { l = Math.max(-1, l - 1); tone(500, .06, 'square', 0, .03); }, right() { l = Math.min(1, l + 1); tone(560, .06, 'square', 0, .03); }, jump() { if (y <= 0) { vy = 7.4; G.sfx('jump'); } } });
      J.solve = () => { const o = items.find(o => o.k === 'gem' && o.s > s + .6), q = items.find(o => o.k === 'log' && !o.done); if (o && o.s - s < 11) l = o.l; if (q && q.s - s < speed * .42 && y <= 0) J.padOn.jump(); }; J.text(`Grab ${need} gems`); J.prog(0, need);
      const draw = dt => {
        const px = cx(s) + x, py = cy(s) + y, w = P.who; c.position.set(px, py, -s); c.rotation.set(tilt(s) + clamp(vy * .03, -.2, .2), yaw(s) - (l * LANE - x) * .22, 0, 'YXZ'); w.pose = J.over ? 'cheer' : y > .1 ? 'cheer' : 'drive'; w.g.position.set(JX + px, py + .75, -s); w.g.rotation.set(0, yaw(s) + Math.PI, 0); G.animPerson(w, dt);
        P.blob.visible = false; G.focus.set(JX + px, py, -s); const b = s - 7.2, f = s + 9; G.cam.position.set(JX + cx(b) * .6 + px * .4, cy(b) + 4.3, -b); G.camLook.set(JX + cx(f) * .75 + px * .25, cy(f) + 1, -f);
      };
      J.vis.push(draw); J.ticks.push(dt => {
        slow = Math.max(0, slow - dt); s += speed * (slow > 0 ? .45 : 1) * Math.min(1, .4 + J.t * .2) * dt; x = damp(x, l * LANE, 9, dt); if (y > 0 || vy > 0) { vy -= 17 * dt; y += vy * dt; if (y <= 0) { y = vy = 0; G.sfx('land'); } } clack += dt * speed; if (clack > 4 && !y) { clack = 0; tone(240, .04, 'square', 0, .025); hiss(.05, .04, 2600); }
        for (const o of items) {
          if (o.k === 'gem') o.o.rotation.y += dt * 3; if (o.done) continue; const d = o.s - s;
          if (o.k === 'log' && !told && d < 20 && d > 0) { told = true; J.text('Jump over the log!'); J.later(3, () => J.text(`Grab ${need} gems`)); }
          if (d < -1) { o.done = 1; continue; } if (Math.abs(d) > .95) continue;
          if (o.k === 'gem') { if (Math.abs(x - o.l * LANE) < 1.15) { o.done = 1; o.o.visible = false; got++; J.prog(got, need); tone(KEYN[got % 8] * 2, .2, 'triangle', 0, .1); J.puff(cx(o.s) + x, cy(o.s) + 1, -o.s, [0xffffff, 0x7ff5ff], 8, { s: 3 }); if (got === need) { G.sfx('spark'); J.text('You have enough gems! Keep going!'); } } }
          else if (y < .75 && (o.k === 'log' || Math.abs(x - o.l * LANE) < 1.2)) { o.done = 1; o.o.visible = false; slow = 1; J.misses++; G.sfx('bump'); G.shake = .3; J.puff(cx(o.s) + o.l * LANE, cy(o.s) + .8, -o.s, [0x8d7c6a, 0xa0673c, 0xc9b49a], 22, { s: 5, up: 5 }); }
        }
        if (s > len - 12) got >= need ? J.win(Math.floor((got - need) / 3)) : J.lose(`You got ${got} gems. You need ${need}.`);
      }); draw(0);
    },
  };

  // ---------- 2. Dig: every block he breaks tells him how close the gem is ----------
  const dig = {
    id: 'dig', n: 'Gem Digger', icon: '⛏️', how: ['Tap a block to break it. Fire means a gem is very close. Snow means it is far away!', 'There are two gems now. Use the fire and the snow to find them.', 'There are three gems in a big wall. Think before you dig!'],
    start(J, lv) {
      const cols = [5, 6, 7][lv - 1], rows = [4, 5, 5][lv - 1], n = lv, all = [], gems = [], M = ['#8d6e4f', '#7a5f45', '#9a7a58', '#6f5a48']; let left = [11, 15, 17][lv - 1], found = 0;
      J.stage({ w: cols * 1.1 + 1.6, h: rows * 1.1 + 1.2, cy: rows * .55 + .2, tilt: .1, low: [90, 40], look: DARK }); const g = J.g;
      mk(b => { b.box(40, .3, 16, '#4e4034', 0, -.2, 2); for (let i = 0; i < 26; i++) b.ball(1.3 + hash2(i, 2), 0, rock[i % 4], (i % 13 - 6) * 1.9, (i < 13 ? 0 : rows * 1.1 + 1.6) + hash2(i, 5), -1.9 + hash2(i, 1) * .5, { jitter: .22 }); b.box(cols * 1.1 + 3, rows * 1.1 + 4, .3, '#2c231e', 0, rows * .55, -.9); }, 0, 0, 0, 0, g);
      while (gems.length < n) { const c = Math.floor(Math.random() * cols), r = Math.floor(Math.random() * rows); if (gems.every(q => Math.max(Math.abs(q.c - c), Math.abs(q.r - r)) > 1)) gems.push({ c, r }); }
      const near = o => Math.min(...gems.filter(q => !q.got).map(q => Math.max(Math.abs(q.c - o.c), Math.abs(q.r - o.r)))), show = o => { const d = near(o); o.s.visible = d < 90; o.s.set(d <= 1 ? '🔥' : d === 2 ? '☀️' : '❄️', d <= 1 ? '#ff8a5a' : d === 2 ? '#ffe08a' : '#9fd8ff'); };
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const o = { c, r, g: new THREE.Group() }; o.g.position.set((c - (cols - 1) / 2) * 1.1, r * 1.1 + .65, 0); g.add(o.g); o.m = mk(b => { b.rbox(1.04, 1.04, .9, .1, M[(c * 3 + r * 5) % 4], 0, 0, 0); for (let k = 0; k < 3; k++) b.ball(.1, 0, M[(k + c) % 4], (hash2(c, r + k) - .5) * .7, (hash2(c + k, r) - .5) * .7, .45, { sz: .4 }); }, 0, 0, 0, 0, o.g); o.s = tag('', { s: .78 }); o.s.visible = false; o.g.add(o.s); all.push(o);
        J.tap(o.g, t => {
          if (o.open) return; o.open = 1; t.off = true; left--; G.sfx('place'); G.sfx('lego'); J.puff(o.g.position.x, o.g.position.y, .6, [0x8d6e4f, 0xc9a878, 0x6f5a48], 16, { s: 4, up: 3 }); o.m.visible = false; const q = gems.find(k => k.c === c && k.r === r);
          if (q) { q.got = 1; found++; const m = gem(GEM[found], o.g, 0, 0, .1, 1.5); J.vis.push(dt => m.rotation.y += dt * 2); o.gem = 1; J.yay(o.g.position.x, o.g.position.y, 1); all.forEach(k => k.open && !k.gem && show(k)); J.prog(found, n); if (found === n) { J.win(Math.min(6, left)); return; } } else { show(o); tone([700, 520, 330][Math.min(2, Math.max(0, near(o) - 1))], .16, 'triangle', 0, .1); }
          J.text(`Swings left: ${left}`); if (left <= 0) { all.forEach(k => { if (!k.open && gems.some(q => !q.got && q.c === k.c && q.r === k.r)) { k.m.visible = false; gem('#ffffff', k.g, 0, 0, .1, 1.4); } }); J.lose('The gem was right there! Follow the fire next time.'); }
        }, 60);
      }
      J.solve = () => { J.pace = .8; const i = all.findIndex(k => !k.open && gems.some(q => q.c === k.c && q.r === k.r)); if (i >= 0) J.taps[i].act(J.taps[i]); }; J.text(`Swings left: ${left}`); J.prog(0, n);
    },
  };

  // ---------- 3. Light beam: turn the mirrors so the light wakes the crystal ----------
  const hop = (d, m) => m ? [d[1], d[0]] : [-d[1], -d[0]]; // 0 = /, 1 = \
  function plan(cols, rows, k, extra) {
    for (let t = 0; t < 900; t++) {
      const r0 = Math.floor(Math.random() * rows), used = new Set(), mir = []; let x = -1, y = r0, d = [1, 0], ok = true; const go = n => { for (let i = 0; i < n; i++) { x += d[0]; y += d[1]; if (x < 0 || y < 0 || x >= cols || y >= rows || used.has(x + ',' + y)) return false; used.add(x + ',' + y); } return true; };
      for (let i = 0; i < k && ok; i++) { ok = go(1 + Math.floor(Math.random() * 3)); const m = Math.random() < .5 ? 0 : 1; mir.push({ x, y, m, want: m }); d = hop(d, m); } if (!ok || !go(1 + Math.floor(Math.random() * 2))) continue; const end = { x, y };
      for (let e = 0, q = 0; e < extra && q < 60; q++) { const a = Math.floor(Math.random() * cols), b = Math.floor(Math.random() * rows); if (used.has(a + ',' + b)) continue; used.add(a + ',' + b); mir.push({ x: a, y: b, m: 0 }); e++; }
      const S = { r0, mir, end, cols, rows }; for (let q = 0; q < 20; q++) { mir.forEach(m => m.m = Math.random() < .5 ? 0 : 1); if (!trace(S).hit) return S; }
    } return null;
  }
  function trace(S) { let x = -1, y = S.r0, d = [1, 0], pts = [[x, y]], hit = false; for (let i = 0; i < 60; i++) { x += d[0]; y += d[1]; if (x === S.end.x && y === S.end.y) { hit = true; break; } if (x < 0 || y < 0 || x >= S.cols || y >= S.rows) break; const m = S.mir.find(q => q.x === x && q.y === y); if (m) { pts.push([x, y]); d = hop(d, m.m); } } pts.push([x, y]); return { pts, hit }; }
  const light = {
    id: 'light', n: 'Light Beam', icon: '🔦', how: ['Tap a mirror to turn it. Bounce the light into the sleeping crystal!', 'More mirrors! Follow the light with your eyes. Where does it need to go next?', 'Some mirrors are tricks. You do not need all of them.'],
    start(J, lv) {
      const cols = [5, 6, 6][lv - 1], rows = 4, N = 3, U = 1.5, g = J.g, px = x => (x - (cols - 1) / 2) * U, pz = y => (y - (rows - 1) / 2) * U; let n = 0, set = null, S, beams = [], busy = false;
      J.stage({ w: cols * U + 3.4, h: rows * U * 1.02, tilt: .95, low: [70, 30], look: { ...DARK, amb: 1.5 } });
      mk(b => { b.rbox(cols * U + 3.6, .5, rows * U + 1.6, .1, '#4e4034', 0, -.32, 0); for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) b.rbox(U - .1, .1, U - .1, .04, (x + y) % 2 ? '#7a6858' : '#6b5b4d', px(x), -.04, pz(y)); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; b.ball(1.2, 0, rock[i % 4], Math.cos(a) * (cols * U / 2 + 4), -.4, Math.sin(a) * (rows * U / 2 + 2.6), { jitter: .25 }); } }, 0, 0, 0, 0, g);
      const mat = new THREE.MeshBasicMaterial({ color: 0xfff2a0 }), draw = () => { beams.forEach(b => { set.remove(b); b.geometry.dispose(); }); const T = trace(S); beams = T.pts.slice(1).map((p, i) => { const a = T.pts[i], L = Math.hypot(px(p[0]) - px(a[0]), pz(p[1]) - pz(a[1])), m = new THREE.Mesh(new THREE.BoxGeometry(p[0] !== a[0] ? L : .16, .16, p[1] !== a[1] ? L : .16), mat); m.position.set((px(p[0]) + px(a[0])) / 2, .55, (pz(p[1]) + pz(a[1])) / 2); set.add(m); return m; }); return T.hit; };
      const next = () => {
        if (set) { g.remove(set); } set = new THREE.Group(); g.add(set); beams = []; J.taps.length = 0; busy = false; S = plan(cols, rows, [[1, 2, 2], [2, 3, 3], [3, 4, 4]][lv - 1][n], [0, 1, 2][lv - 1]) || plan(cols, rows, 2, 0);
        mk(b => b.cyl(.34, .42, .5, 12, '#c9a24a', 0, .3, 0).cyl(.24, .3, .5, 12, '#fff2a0', .3, .55, 0, { rz: -Math.PI / 2 }), px(-1), 0, pz(S.r0), 0, set); const cr = mk(b => { for (let i = 0; i < 4; i++) b.cone(.22, 1.1 - i * .16, 6, '#ffffff', Math.cos(i * 1.6) * .2, .5 - i * .06, Math.sin(i * 1.6) * .2); }, px(S.end.x), 0, pz(S.end.y), 0, set, new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x6a6a8a }));
        S.mir.forEach(m => { const o = new THREE.Group(); o.position.set(px(m.x), 0, pz(m.y)); set.add(o); mk(b => b.cyl(.5, .56, .14, 18, '#3f4a78', 0, .07, 0), 0, 0, 0, 0, o); const f = mk(b => b.rbox(1.3, .8, .14, .04, '#e8f4ff', 0, .55, 0).rbox(1.36, .12, .2, .04, '#ffd23f', 0, .98, 0), 0, 0, 0, 0, o, G.mats.metal), ang = () => m.m ? -Math.PI / 4 : Math.PI / 4; f.rotation.y = ang(); J.tap(o, () => { if (busy) return; m.m ^= 1; const a = f.rotation.y, b = ang(); G.sfx('chime', m.m); G.tween(.18, k => f.rotation.y = lerp(a, b, k)); J.turns = (J.turns || 0) + 1; if (draw()) { busy = true; const c = GEM[n]; cr.material.color.set(c); cr.material.emissive = new THREE.Color(c); cr.material.emissiveIntensity = .6; J.yay(px(S.end.x), 1.4, pz(S.end.y)); G.sfx('wake'); G.tween(.6, k => cr.scale.setScalar(1 + k * .5), easeOutBack); n++; J.prog(n, N); J.later(1.5, () => n === N ? J.win() : next()); } }, 64); }); draw();
      };
      J.solve = () => { J.pace = .3; const i = S.mir.findIndex(m => m.want != null && m.m !== m.want); if (i >= 0 && !busy) J.taps[i].act(J.taps[i]); }; J.text('Bounce the light into the crystal'); J.prog(0, N); next(); J.vis.push(() => mat.color.setHSL(.14, 1, .74 + Math.sin(G.t * 9) * .05));
    },
  };

  return {
    ox: CX, floor: (x, z) => caveH(x, z), gift: 'crystal', jobs: [cart, dig, light],
    pal: { n: 'Digger', icon: '⛏️', at: [-3.4, 1.8], ry: .5, top: 2.2, goal: 'Go and talk to Digger the mole.', hello: ['Hi! I am Digger. I am a mole, and this cave is my home.', 'I have three big jobs down here. Can you help me?'],
      make() { const g = new THREE.Group(); mk(b => { b.ball(.62, 2, '#5a4a62', 0, .72, 0, { sy: 1.15 }).ball(.44, 2, '#d8bfae', 0, .68, .28, { sy: 1.1 }).ball(.46, 2, '#5a4a62', 0, 1.42, .04).cone(.2, .42, 10, '#ff9fb0', 0, 1.36, .56, { rx: Math.PI / 2 }).ball(.1, 1, '#ff6f91', 0, 1.36, .78).ball(.07, 1, '#14101c', -.2, 1.54, .4).ball(.07, 1, '#14101c', .2, 1.54, .4).cyl(.42, .5, .26, 14, '#ffc21f', 0, 1.78, 0).cyl(.56, .56, .06, 14, '#ffc21f', 0, 1.67, .06).cyl(.14, .14, .12, 10, '#fff7c8', 0, 1.8, .46, { rx: Math.PI / 2 }); for (const x of [-1, 1]) b.rbox(.3, .2, .4, .08, '#ff9fb0', x * .66, .8, .3).rbox(.34, .16, .5, .06, '#ff9fb0', x * .28, .08, .12); b.cyl(.05, .05, 1.5, 7, '#a87a4b', .84, .8, .42).rbox(.9, .12, .12, .04, '#b9c4d6', .84, 1.5, .42); }, 0, 0, 0, 0, g); return { g, tick() { g.rotation.z = Math.sin(G.t * 2) * .03; } }; } },
    // The cart stays by the entrance once he has ridden it, and every wakened crystal keeps glowing.
    decor(D) { if (!G.caveW) return; const g = G.caveW.g; if (Jobs.stars('cave', 'cart') && !D.cart) { D.cart = makeCart(g); D.cart.position.set(4.6, caveH(4.6, 6.6), 6.6); D.cart.rotation.y = -.5; D.extra = [{ x: CX + 4.6, z: 6.6, y: 0, r: 2.6, label: 'Ride', icon: 'play', act: () => Jobs.start('cave', 'cart') }]; } if (Jobs.stars('cave', 'light') && !D.cry) { D.cry = 1;[[-5.4, 8.4], [-8.6, -31], [6.6, -21], [2.8, -12.6]].forEach(([x, z], i) => mk(b => { for (let k = 0; k < 5; k++) b.cone(.26, 1.8 - k * .2, 6, GEM[(i + k) % 5], Math.cos(k * 1.3) * .4, .8 - k * .1, Math.sin(k * 1.3) * .4, { rz: Math.cos(k * 1.3) * -.3 }); }, x, caveH(x, z), z, i, g, G.mats.glow, false)); } },
  };
})();
