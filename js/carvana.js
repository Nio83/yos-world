// The Carvana car tower on the side of Yo's house: eight floors of cars behind glass, a lift, a coin machine and a delivery room.
// He drops in the big coin and picks a car. The lift brings it down, and it rolls out to him. Places are measured from the middle of the house.
'use strict';
const TW = { blue: '#00afd7', gray: '#75787b', halo: '#ffb81c', white: '#f4f7fa', base: 3.5, tier: 2.05, floors: 8, lane: 4.9, out: 3, in: 5 }; // out and in: the floors with the empty spots cars leave from and go back to
TW.top = TW.base + TW.tier * TW.floors;
// The path a car drives: out of the lift, through the glass doors, and onto the grass.
G.inCarLane = (x, z, r = 0) => Math.abs(x - PLACES.house.x - CARTOWER.x) < 2.2 + r && z - PLACES.house.z > 1 - r && z - PLACES.house.z < 13 + r;

// The flat roof over the delivery room. It hides together with the other roofs when he is inside.
G.towerRoof = rb => { rb.box(9.8, .2, 7.5, TW.white, -18.75, TW.base + .05, 4.95).box(9.9, .5, .16, TW.white, -18.75, TW.base + .1, 8.72).box(9.9, .1, .18, TW.blue, -18.75, TW.base - .12, 8.73).box(.16, .5, 7.5, TW.white, -23.7, TW.base + .1, 4.95).box(.16, .5, 3.6, TW.white, -13.8, TW.base + .1, 6.95); };

// Small cars to stand on the floors, drawn from their side outline.
const MINI = {
  sedan: [2.35, [[-2.35, .34], [-2.35, .9], [-1.7, .99], [.95, .95], [2.05, .78], [2.35, .6], [2.35, .34]], [[-1.85, .96], [-.95, 1.43], [.25, 1.43], [1.15, .93]]],
  hatch: [2.25, [[-2.2, .34], [-2.25, .95], [1, .97], [2, .8], [2.25, .6], [2.25, .34]], [[-2.1, .93], [-1.5, 1.42], [.2, 1.45], [1.25, .94]]],
  box: [2.1, [[-2.05, .36], [-2.1, 1.05], [1.05, 1.06], [1.95, .95], [2.1, .7], [2.1, .36]], [[-2.02, 1.03], [-1.8, 1.58], [.35, 1.6], [1.1, 1.04]]],
  coupe: [2.5, [[-2.5, .36], [-2.5, 1.02], [-1.7, 1.04], [.5, .98], [2.35, .88], [2.5, .7], [2.5, .36]], [[-1.95, 1.01], [-.9, 1.42], [-.1, 1.42], [.75, .97]]],
  suv: [2.35, [[-2.3, .36], [-2.35, 1], [1, 1.03], [2.1, .84], [2.35, .64], [2.35, .36]], [[-2.2, .98], [-1.3, 1.55], [.1, 1.6], [1.3, 1]]],
};
const miniCar = (b, kind, color, x, y, z) => {
  const [L, body, cab] = MINI[kind], side = (pts, w, c) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: .05, bevelThickness: .07, bevelOffset: -.05, bevelSegments: 1 }); g.translate(0, 0, -w / 2); g.rotateY(HP); b.add(g, c, x, y, z); };
  side(body, 1.6, color); side(cab, 1.3, '#1c242e'); const r = cab.slice(1, 3); b.box(1.32, .05, r[1][0] - r[0][0] + .1, color, x, y + r[1][1] + .01, z + (r[0][0] + r[1][0]) / 2);
  for (const s of [-1, 1]) { for (const w of [-L * .59, L * .59]) b.cyl(.33, .33, .22, 14, '#15171b', x + s * .78, y + .33, z + w, { rz: HP }).cyl(.2, .2, .24, 10, '#b9bec6', x + s * .78, y + .33, z + w, { rz: HP }); b.box(.4, .13, .06, '#ffffff', x + s * .55, y + .7, z + L - .02).box(.36, .14, .06, '#e0202c', x + s * .58, y + .82, z - L + .02); }
};
const STOCK = [['sedan', '#a9adb3'], ['box', '#b3161f'], ['sedan', '#e8ecef'], ['hatch', '#3d5478'], ['coupe', '#15171b'], ['suv', '#1d3f86'], ['coupe', '#e2e5e8'], ['hatch', '#e8ecef'], ['suv', '#7c828a'], ['sedan', '#0e4f8f'], ['box', '#f2b21c'], ['hatch', '#1e7a52'], ['suv', '#e8ecef'], ['sedan', '#8f1420']];

// Words and the halo on the signs
const towerSign = (w, h, draw) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); draw(c.getContext('2d'), 512, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); };
const signWord = (c, w, h) => { c.fillStyle = TW.white; c.fillRect(0, 0, w, h); c.fillStyle = TW.blue; c.font = FONT(100, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; const k = Math.min(h * .62 / 72, w * .88 / c.measureText('CARVANA').width); c.font = FONT(100 * k, 800); c.fillText('CARVANA', w / 2, h * .55); };
const signHalo = (c, w, h) => { c.fillStyle = TW.white; c.fillRect(0, 0, w, h); c.strokeStyle = TW.halo; c.lineWidth = h * .13; c.beginPath(); c.ellipse(w / 2, h / 2, w * .27, h * .27, -.12, 0, 7); c.stroke(); };

G.initCarTower = () => {
  const P = PLACES.house, y = G.houseY + .07, HX = P.x, HZ = P.z, R = roomSave(), S = G.save, { x: CX0, z: CZ0, r: RAD } = CARTOWER, g = new THREE.Group(), T = {}; g.position.set(HX, y, HZ); G.island.add(g); G.carTower = T;
  const col = (x, z, hx, hz, h = 3.4) => G.addCol({ x: HX + x, z: HZ + z, hx, hz, y0: y - 1, y1: y + h, nostand: true }), b = new Build(), gl = new Build(), lit = new Build(), W = TW.white, B = TW.base;
  // A pane of glass from one corner to another
  const pane = (x0, z0, x1, z1, y0, y1) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0], 3)); q.computeVertexNormals(); gl.add(q, '#c4ecff'); };

  // ---------- The tower: eight sides, a white steel frame, and two cars on every floor ----------
  const side = 2 * RAD * Math.tan(Math.PI / 8), far = RAD / Math.cos(Math.PI / 8), oct = (rr, h, c, yy) => b.cyl(rr, rr, h, 8, c, CX0, yy, CZ0, { ry: Math.PI / 8 });
  oct(far + .1, .3, '#c3cad3', -.13); oct(far + .22, .22, W, TW.top + .05); oct(far + .22, .2, W, TW.top + 1.85); oct(far - .3, 1.7, '#dfe5ec', TW.top + .95);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, s = Math.sin(a), c = Math.cos(a), at = (d, k) => [CX0 + s * d + c * k, CZ0 + c * d - s * k], [x0, z0] = at(RAD, -side / 2), [x1, z1] = at(RAD, side / 2), front = i === 0, lo = front ? B : 0;
    pane(x0, z0, x1, z1, lo, TW.top); b.box(.2, TW.top, .2, W, x0, TW.top / 2, z0, { ry: a });
    for (const k of [-side / 6, side / 6]) { const [x, z] = at(RAD, k); b.box(.07, TW.top - lo, .09, '#dde3ea', x, (TW.top + lo) / 2, z, { ry: a }); }
    for (let f = 0; f <= TW.floors; f++) { const [x, z] = at(RAD, 0); b.box(side, .17, .2, W, x, B + f * TW.tier, z, { ry: a }); if (f < TW.floors) { const [u, v] = at(RAD - .16, 0); lit.box(side - .3, .05, .05, '#8fe6ff', u, B + f * TW.tier + .14, v, { ry: a }); } }
    const m = i % 2 ? towerSign(side + .1, 1.45, signHalo) : towerSign(side + .1, 1.45, signWord), [u, v] = at(RAD + .26, 0), [p, q] = at(RAD + .1, 0); b.box(side + .12, 1.6, .28, W, p, TW.top + .95, q, { ry: a }); m.position.set(u, TW.top + .95, v); m.rotation.y = a; g.add(m);
  }
  const cars = new Build(), spot = (f, s) => [CX0 + s * 2.5, B + f * TW.tier + .16, CZ0]; let n = 0;
  for (let f = 0; f < TW.floors; f++) for (const s of [-1, 1]) { const [x, yy, z] = spot(f, s); for (const k of [-.62, .62]) b.box(.3, .1, 5.2, '#aeb7c2', x + k, yy - .05, z); for (const q of [-1.9, 1.9]) b.box(2, .1, .16, '#aeb7c2', x, yy - .12, z + q); if (f === TW.out && s < 0 || f === TW.in && s > 0) continue; const [k, c] = STOCK[n++ % STOCK.length]; miniCar(cars, k, c, x, yy, z); }
  for (const sx of [-1.42, 1.42]) for (const sz of [-2.75, 2.75]) b.box(.13, TW.top, .13, '#98a2ae', CX0 + sx, TW.top / 2, CZ0 + sz);
  G.addCol({ x: HX + CX0, z: HZ + CZ0, r: far - .1, y0: y - 1, y1: y + TW.top + 2, nostand: true });

  // ---------- The delivery room: glass walls, sliding doors, a turning plate and the coin machine ----------
  const LX = CX0, DW = 2.4; T.lane = [HX + LX, HZ + TW.lane];
  { const [x0, x1, z0, z1] = ROOMS.tower, w = x1 - x0, d = z1 - z0; b.box(w + .25, .5, d + .25, '#c3cad3', (x0 + x1) / 2, -.27, (z0 + z1) / 2).box(w - .1, .02, d - .1, '#cfd6de', (x0 + x1) / 2, .0, (z0 + z1) / 2).box(5, .3, 3.6, '#c3cad3', LX, -.2, z1 + 1.7); G.addCol({ x: HX + (x0 + x1) / 2, z: HZ + (z0 + z1) / 2, hx: w / 2 + .12, hz: d / 2 + .12, y0: 3, y1: y }); G.addCol({ x: HX + LX, z: HZ + z1 + 1.7, hx: 2.5, hz: 1.8, y0: 3, y1: y - .12 });
    const post = (x, z) => b.box(.16, B, .16, W, x, B / 2, z), bar = (xa, za, xb, zb, yy) => b.box(Math.abs(xb - xa) + .1, .1, Math.abs(zb - za) + .1, W, (xa + xb) / 2, yy, (za + zb) / 2), wall = (xa, za, xb, zb, k) => { pane(xa, za, xb, zb, 0, B); for (let i = 0; i <= k; i++) post(lerp(xa, xb, i / k), lerp(za, zb, i / k)); bar(xa, za, xb, zb, .08); bar(xa, za, xb, zb, B - .06); col((xa + xb) / 2, (za + zb) / 2, Math.abs(xb - xa) / 2 + .1, Math.abs(zb - za) / 2 + .1); };
    wall(x0, z0, x0, z1, 3); wall(x1, 5.1, x1, z1, 2); wall(x0, z1, LX - DW, z1, 1); wall(LX + DW, z1, x1, z1, 1); bar(LX - DW, z1, LX + DW, z1, B - .06); bar(LX - DW, z1, LX + DW, z1, 3.02); pane(LX - DW, z1, LX + DW, z1, 3.02, B);
    // The back wall, open in the middle where the lift is
    for (const [xa, xb] of [[x0, LX - side / 2], [LX + side / 2, x1]]) b.box(xb - xa, B, .2, W, (xa + xb) / 2, B / 2, z0).box(xb - xa, .3, .22, TW.blue, (xa + xb) / 2, 1.1, z0 + .01); b.box(side, .35, .24, W, LX, B - .17, z0); col((x0 + x1) / 2, z0, w / 2, .12); }
  for (const k of [-.75, .75]) b.box(.34, .03, 8.4, '#8d97a4', LX + k, .02, .9); b.cyl(2.75, 2.75, .03, 40, '#aeb8c3', LX, .012, TW.lane).cyl(2.5, 2.5, .03, 40, '#e2e7ec', LX, .018, TW.lane); lit.add(new THREE.TorusGeometry(2.62, .035, 6, 48).rotateX(HP), TW.blue, LX, .035, TW.lane);
  const doors = [-1, 1].map(s => { const f = new Build(), q = new Build(), d = new THREE.Group(); for (const x of [0, DW]) f.box(.1, 2.95, .08, W, s * x, 1.5, 0); for (const yy of [.06, 1.1, 2.94]) f.box(DW, .09, .08, yy === 1.1 ? TW.blue : W, s * DW / 2, yy, 0); q.box(DW - .1, 2.85, .02, '#c4ecff', s * DW / 2, 1.5, 0); d.add(f.mesh(G.mats.see)); d.q = q; d.s = s; d.position.set(LX, 0, 8.28); g.add(d); return d; });
  // The coin machine stands by the door to the kitchen side, out of the way of the cars.
  const mx = -14.6, mz = 6.5; b.rbox(.8, 1.75, 1.5, .1, TW.blue, mx, .88, mz).rbox(.1, .62, 1.1, .03, '#12202c', mx - .4, 1.3, mz).rbox(.16, .5, .62, .05, W, mx - .4, .72, mz).box(.05, .42, .1, '#12202c', mx - .47, .72, mz).rbox(.9, .1, 1.6, .04, W, mx, 1.78, mz); col(mx, mz, .5, .8, 1.8);
  const scr = towerSign(1, .5, (c, w, h) => { c.fillStyle = '#0d2a3a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = FONT(74, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PICK', w / 2, h * .32); c.fillText('A CAR', w / 2, h * .7); }); scr.rotation.y = -HP; scr.position.set(mx - .456, 1.3, mz); g.add(scr);
  const coin = (() => { const k = new Build(); k.cyl(.36, .36, .08, 28, '#ffc93d', 0, 0, 0, { rx: HP }).add(new THREE.TorusGeometry(.35, .045, 8, 28), '#f0a81c', 0, 0, 0); for (const s of [-1, 1]) k.box(.07, .2, .03, '#a86f00', -.075, .09, s * .04, { rz: .55 }).box(.07, .2, .03, '#a86f00', .075, .09, s * .04, { rz: -.55 }).box(.07, .22, .03, '#a86f00', 0, -.08, s * .04); return k.mesh(G.mats.metal); })(); g.add(coin); let coinBusy = false;
  const lift = new THREE.Group(), lb = new Build(); lb.box(2.6, .1, 5.5, '#6f7a88', 0, -.03, 0).box(2.7, .08, .2, TW.halo, 0, 0, 2.7).box(2.7, .08, .2, TW.halo, 0, 0, -2.7); lift.add(lb.mesh(G.mats.see)); lift.position.set(CX0, .02, CZ0); g.add(lift);
  const see = new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: .2, shininess: 110, specular: 0xbfe6ff, depthWrite: false, side: THREE.DoubleSide }); patchMat(see, { cut: true }); const add = (q, m, sh) => { const o = q.mesh(m, sh); g.add(o); return o; };
  add(b, G.mats.see); add(cars, G.mats.see); const pan = add(gl, see, false); pan.receiveShadow = false; pan.renderOrder = 3; doors.forEach(d => { const m = d.q.mesh(see, false); m.receiveShadow = false; m.renderOrder = 3; d.add(m); });
  const strips = add(lit, new THREE.MeshBasicMaterial({ vertexColors: true }), false); strips.receiveShadow = false;
  const over = towerSign(6.2, 1.15, signWord); over.position.set(LX, B + 1.08, 8.83); g.add(over); const ob = new Build(); ob.box(6.4, 1.3, .16, W, 0, 0, 0); const obm = ob.mesh(G.mats.see); obm.position.set(LX, B + 1.08, 8.73); g.add(obm);

  // ---------- Every moment: the doors slide, the coin turns ----------
  let open = 0, was = 0, hold = 0;
  G.ticks.push(dt => {
    const p = G.P.pos, want = T.busy ? hold : Math.abs(p.x - HX - LX) < 6 && Math.abs(p.z - HZ - 8.4) < (G.P.car ? 11 : 4.2) ? 1 : 0; if (want !== was) { was = want; if (Math.hypot(p.x - HX - LX, p.z - HZ - 8.4) < 14) G.sfx('glide'); }
    open = damp(open, want, G.P.car ? 9 : 5, dt); doors.forEach(d => { d.position.x = LX + d.s * open * (DW - .25); }); over.visible = obm.visible = G.houseRoof.visible; if (!coinBusy) { coin.position.set(mx, 2.35 + Math.sin(G.t * 2) * .05, mz); coin.rotation.y = G.t * 1.6; coin.scale.setScalar(1); }
  });

  // ---------- Getting a car ----------
  const inBay = o => o.d.car && Math.abs(o.g.position.x - T.lane[0]) < 3.2 && o.g.position.z > HZ + 1 && o.g.position.z < HZ + 9.4, parked = () => G.placed.filter(inBay);
  const unhook = o => { o.cols?.forEach(G.delCol); o.cols = []; }, face = () => { G.P.yaw = -HP; };
  // Move a car and the lift together. Places are measured from the house, like everything else here.
  const ride = (o, s, from, to, withLift = true) => G.tween(s, k => { const q = o.g.position; q.set(HX + lerp(from[0], to[0], k), y + lerp(from[1], to[1], k), HZ + lerp(from[2], to[2], k)); if (withLift) lift.position.y = q.y - y + .02; (o.g.wheels || []).forEach(w => { w.rotation.x += Math.abs(to[2] - from[2]) * G.dt; }); });
  const empty = (f, s) => { const [x, yy, z] = spot(f, s); return [x, yy, z]; }, view = (yy, s) => { const wide = innerWidth > innerHeight; return G.cutTo([HX + LX + (wide ? 7 : 2), y + yy + 3, HZ + (wide ? 15 : 21)], [HX + LX, y + yy + .6, HZ + CZ0], s); };
  const putAway = async o => { // from the delivery room up to its floor
    const q = o.g.position, a0 = o.g.rotation.y, mid = [CX0, 0, CZ0], x0 = q.x, z0 = q.z, a1 = Math.round(a0 / Math.PI) * Math.PI, home = empty(TW.in, 1); unhook(o); G.sfx('glide'); lift.position.y = .02;
    await G.tween(1.3, k => { q.set(lerp(x0, HX + CX0, k), y, lerp(z0, HZ + CZ0, k)); o.g.rotation.set(0, lerp(a0, a1, Math.min(1, k * 1.6)), 0); }); view(home[1], 1.7); hum(1.7, 1); await ride(o, 1.7, mid, [CX0, home[1], CZ0]); await ride(o, .5, [CX0, home[1], CZ0], home, false); G.sfx('land');
  };
  const hum = (s, up) => { tone(up ? 90 : 190, s, 'sawtooth', 0, .035, up ? 190 : 90); tone(up ? 180 : 380, s, 'triangle', 0, .05, up ? 380 : 180); };
  const dropCoin = async () => { coinBusy = true; face(); G.act1('toss', .6); G.sfx('jump'); const p0 = [mx - 1.1, 1.3, mz], p1 = [mx - .5, .72, mz]; coin.rotation.y = 0; await G.tween(.9, k => { coin.position.set(lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k) + Math.sin(k * Math.PI) * .9, mz); coin.scale.setScalar(1 - k * .35); coin.rotation.x = k * 12; }, k => k); coin.rotation.x = 0; coin.scale.setScalar(.001); G.sfx('spark'); tone(880, .12, 'square', 0, .05); tone(1320, .25, 'square', .1, .05); G.puff(HX + mx - .6, y + .9, HZ + mz, [0xffe23d, 0xffffff, 0x00afd7], 14, { s: 2 }); };
  // gift: the car to bring, or null to only put away the one that is standing there
  T.bring = async gift => {
    if (T.busy) return; T.busy = true; hold = 0; G.ui.close(); G.lock = true; G.walkTo = null; G.dropCarry?.(); G.ui.refresh(); R.cars = (R.cars || 0) + 1;
    // Save first. If the game closes in the middle, every car is still his.
    const old = parked(); for (const o of old) { const i = S.world.indexOf(o.gift); if (i >= 0) S.world.splice(i, 1); S.bag.push(o.gift); } let o = null;
    if (gift) { const was = G.placed.find(q => q.gift === gift); if (was) { G.removeGift(was); S.world.splice(S.world.indexOf(gift), 1); } const i = S.bag.indexOf(gift); if (i >= 0) S.bag.splice(i, 1); Object.assign(gift, { x: +T.lane[0].toFixed(2), z: +T.lane[1].toFixed(2), a: 0 }); S.world.push(gift); } G.persist();
    try {
      await dropCoin(); const wide = innerWidth > innerHeight; await G.cutTo([HX + LX + (wide ? 8 : 4), y + 8, HZ + (wide ? 25 : 28)], [HX + LX, y + 9, HZ + CZ0], .9);
      if (gift) { o = G.spawnGift(gift); unhook(o); const [x, yy, z] = empty(TW.out, -1); o.g.position.set(HX + x, y + yy, HZ + z); o.g.rotation.set(0, 0, 0); }
      for (const q of old) { await putAway(q); if (q !== old[old.length - 1]) G.removeGift(q); }
      if (gift) {
        const a = empty(TW.out, -1), mid = [CX0, a[1], CZ0]; view(a[1], .9); const l0 = lift.position.y; hum(.9, 1); await G.tween(.9, k => { lift.position.y = lerp(l0, a[1] + .02, k); }); G.speak('Here comes your car!'); await ride(o, .7, a, mid, false); G.sfx('click'); hum(2.6, 0); view(.6, 2.6); await ride(o, 2.6, mid, [CX0, 0, CZ0]); G.sfx('land'); hold = 1; G.sfx('glide'); G.cutTo([HX + LX + (wide ? 4.5 : .8), y + 2.6, HZ + (wide ? 16 : 20)], [HX + LX, y + 1, HZ + TW.lane], 1.5); await ride(o, 1.6, [CX0, 0, CZ0], [LX, 0, TW.lane], false);
        G.sfx('win'); G.confetti(T.lane[0], y + 2.6, T.lane[1], 50); await wait(1.3);
      } else { await wait(.5); G.speak('Your car is safe in the tower.'); }
    } finally {
      if (o) { o.g.position.set(T.lane[0], y, T.lane[1]); G.moveGiftCol(o); } for (const q of old) if (G.placed.includes(q)) G.removeGift(q); lift.position.y = .02; coinBusy = false; T.busy = false; G.lock = false; G.P.yaw = -HP; G.camYaw = HP * .55; G.camFollow(true); G.persist(); G.ui.refresh();
    }
  };
  const mine = () => [...S.world, ...S.bag].filter(q => GIFTS[q.id]?.car), here = () => parked().map(o => o.gift);
  T.menu = () => {
    if (T.busy) return; G.voicePre('gifts', 'home'); const M = mine(), H = here(), B$ = S.bucks || 0, have = new Set(M.map(q => q.id)), fresh = Object.keys(GIFTS).filter(k => GIFTS[k].car && GIFTS[k].show && priceOf(k) && !have.has(k)).sort((a, c) => priceOf(a) - priceOf(c));
    const s = G.ui.sheet(`<div class="shophead"><h2>Pick a car</h2><span class="ybn">${G.coinPic}${B$}</span></div>${H.length ? '<button class="main" data-a="away">Put my car in the tower</button>' : ''}${M.length > H.length ? `<h3>Your cars</h3><div class="shopgrid">${M.map((q, i) => H.includes(q) ? '' : `<button data-a="mine" data-v="${i}" class="can">${G.giftPic(q.id)}<span>${GIFTS[q.id].name}</span></button>`).join('')}</div>` : ''}${fresh.length ? `<h3>New cars</h3><div class="shopgrid">${fresh.map(k => `<button data-a="see" data-v="${k}" class="${B$ >= priceOf(k) ? 'can' : ''}">${G.giftPic(k)}<span>${GIFTS[k].name}</span><b class="ybn">${G.coinPic}${priceOf(k)}</b></button>`).join('')}</div>` : ''}`, { cls: 'wide' });
    if (!R.carTold) { R.carTold = 1; G.speak('Pick a car. Then watch the tower!'); }
    btns(s, { away: () => T.bring(null), mine: i => T.bring(M[i]), see: T.see });
  };
  T.see = id => {
    const d = GIFTS[id], p = priceOf(id), more = p - (S.bucks || 0), s = G.ui.sheet(`<div class="buy"><div class="pic">${G.giftPic(id)}</div><h2>${d.name}</h2><p>${d.say}</p><b class="ybn">${G.coinPic}${p}</b>${more > 0 ? `<p>You need ${more} more.</p><button class="main" data-a="earn">Earn Yo Bucks</button>` : '<button class="main" data-a="buy">Buy it</button>'}<button class="quiet" data-a="back">Back</button></div>`); G.speak(`${d.name}. ${d.say}${more > 0 ? ' You need more Yo Bucks.' : ''}`);
    let sold = false; btns(s, { back: T.menu, earn: () => { G.ui.close(); G.hopPlay(); }, buy: () => { if (sold || T.busy || (S.bucks || 0) < p) return; sold = true; G.addBucks(-p, true); T.bring(G.giveGift(id)); } });
  };
  G.things.push({ x: HX + mx - 1.2, z: HZ + mz, y, r: 1.9, first: true, label: 'Drop the coin', icon: 'star', act: () => { face(); G.sfx('click'); T.menu(); } });
};
