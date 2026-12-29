// The Tesla Model 3 (white) and Model Y (blue), and a light show.
// The body shapes (js/tesla-shape.js) and their pictures (cars/*.webp) are made by tools/cars/make.py from the real cars' measurements.
'use strict';
// Sizes are the real cars' sizes in meters. Front is +z.
const TESLAS = {
  model3: { name: 'Tesla Model 3', paint: '#ced1d6', tone: 0xdcdee2, W: .925, L: 2.35, y0: .15, belt: .93, ax: 1.4375, wheel: .334, fit: .78, speed: 27, mirror: [.905, 1.0, .60], rough: .2, metal: 0 },
  modely: { name: 'Tesla Model Y', paint: '#1448b2', W: .96, L: 2.38, y0: .185, belt: 1.05, ax: 1.445, wheel: .358, fit: .84, speed: 25, mirror: [.94, 1.115, .66], rough: .24, metal: .25 },
};
for (const k in TESLAS) { const t = TESLAS[k].map = new THREE.Texture(), i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = `cars/${k}.webp`; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
// A small picture of the sky and the ground, so the paint and the glass have something to reflect.
let carSky; const skyFor = () => {
  if (carSky) return carSky; const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 24), q = g.attributes.position, k = [], c = new THREE.Color(), hi = new THREE.Color(0x4a90dc), v = new THREE.Vector3(), sun = new THREE.Vector3(.45, .7, .4).normalize();
  for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).normalize(); if (v.y > .03) { c.set(0xd6eaf8).lerp(hi, Math.min(1, v.y * 1.35)); const d = Math.max(0, v.dot(sun)); c.addScalar(2.5 * d ** 24); } else c.set(v.y > -.05 ? 0x5e7a4a : 0x6f8060); k.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const p = new THREE.PMREMGenerator(G.R); carSky = p.fromScene(s, .02).texture; p.dispose(); g.dispose(); return carSky;
};
// The body comes as one half; the other half is its mirror.
const teslaGeo = k => {
  const T = TESLAS[k]; if (T.geo) return T.geo; const B = Uint8Array.from(atob(TESLA_SHAPE[k]), c => c.charCodeAt(0)).buffer, [nv, ni, cut] = new Uint32Array(B, 0, 4); let o = 16; const P = new Int16Array(B, o, nv * 3); o += nv * 6; const N = new Int8Array(B, o, nv * 3); o += nv * 3 + nv * 3 % 2; const U = new Uint16Array(B, o, nv * 2); o += nv * 4; const I = new Uint16Array(B, o, ni);
  const p = new Float32Array(nv * 6), n = new Int8Array(nv * 6), u = new Uint16Array(nv * 4), side = (from, to) => { const r = []; for (let i = from; i < to; i += 3) r.push(I[i], I[i + 1], I[i + 2]); for (let i = from; i < to; i += 3) r.push(I[i] + nv, I[i + 2] + nv, I[i + 1] + nv); return r; };
  for (let i = 0; i < nv * 3; i++) { p[i] = P[i] / 1e4; n[i] = N[i]; p[i + nv * 3] = i % 3 ? p[i] : -p[i]; n[i + nv * 3] = i % 3 ? n[i] : -n[i]; } u.set(U); u.set(U, nv * 2);
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.BufferAttribute(p, 3)); body.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); body.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); const glass = body.clone(); body.setIndex(side(0, ni)); glass.setIndex(side(cut, ni)); return T.geo = { body, glass };
};
// Extra steps for the paint: dark plastic is dull, the back of the paint is black, and the lights can glow in any color.
const carMat = (o, extra, key) => { const m = patchMat(new THREE.MeshStandardMaterial({ envMap: skyFor(), ...o }), {}), first = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { first(s, r); extra?.(s); }; m.customProgramCacheKey = () => 'tesla' + key; return m; };
const teslaPaint = (T, L) => carMat({ map: T.map, color: T.tone || 0xffffff, roughness: T.rough, metalness: T.metal }, s => {
  Object.assign(s.uniforms, L); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLZ=position.z;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLZ; uniform vec3 uLamp,uTail; float inkL;').replace('#include <map_fragment>', '#include <map_fragment>\nif(diffuseColor.a<.5||!gl_FrontFacing) { if(diffuseColor.a<.5) discard; diffuseColor.rgb=vec3(.012); } diffuseColor.a=1.; inkL=dot(diffuseColor.rgb,vec3(.3,.59,.11));')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.62,roughnessFactor,smoothstep(.012,.05,inkL));')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vLZ>1.62&&inkL>.6&&abs(diffuseColor.r-diffuseColor.b)<.35) totalEmissiveRadiance+=uLamp*step(LAMPLOW,inkL); if(vLZ<-1.9) totalEmissiveRadiance+=uTail*smoothstep(.35,.7,diffuseColor.r)*(1.-smoothstep(.03,.2,diffuseColor.g));');
  s.fragmentShader = s.fragmentShader.replaceAll('LAMPLOW', T.tone ? '.69' : '.62');
}, 'p' + T.metal);
let teslaTire, plateTex;
G.makeTesla = kind => {
  const T = TESLAS[kind], geo = teslaGeo(kind), g = new THREE.Group(), W = T.W;
  const tire = teslaTire || (teslaTire = patchMat(new THREE.MeshPhongMaterial({ color: 0x1b1c20, shininess: 10, specular: 0x181818 }), {}));
  const glassMat = T.glass || (T.glass = carMat({ map: T.map, roughness: .05, metalness: 1, transparent: true, depthWrite: false }, s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(texture2D(map,vMapUv).a>.5) discard; diffuseColor=vec4(.17,.21,.27,.55+.28*smoothstep(.5,.95,vNY));').replace('#include <common>', '#include <common>\nvarying float vNY;'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNY=normal.y;'); }, 'g'));
  const L = { uLamp: { value: new THREE.Color(.55, .58, .6) }, uTail: { value: new THREE.Color(.5, .02, .03) } }, paint = teslaPaint(T, L); paint.side = THREE.DoubleSide; g.lamps = { lamp: L.uLamp.value, tail: L.uTail.value };
  const body = new THREE.Mesh(geo.body, paint), glass = new THREE.Mesh(geo.glass, glassMat); body.castShadow = body.receiveShadow = true; glass.renderOrder = 2; g.add(body, glass);
  // Mirrors: a round paint shell, a black foot and a glass face.
  const coat = T.coat || (T.coat = carMat({ color: T.paint, roughness: T.rough, metalness: T.metal }, null, 'c')), [mx, my, mz] = T.mirror;
  if (!T.shell) { const s = T.shell = new THREE.SphereGeometry(1, 20, 14), q = s.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), f = Math.sign(z) * Math.abs(z) ** (z < 0 ? .25 : 1); q.setXYZ(i, Math.sign(x) * Math.abs(x) ** .7 * .118, Math.sign(y) * Math.abs(y) ** .75 * .07 * (1 + x * .12), z < 0 ? Math.max(f, -.5) * .06 : f * .095); } s.computeVertexNormals(); }
  const b = new Build(), by = T.belt, seat = by - .42;
  for (const s of [-1, 1]) { const m = new THREE.Mesh(T.shell, coat); m.castShadow = true; m.position.set(s * (mx + .075), my, mz); m.scale.x = s; m.rotation.y = s * .1; g.add(m); b.rbox(.15, .035, .07, .012, '#15171b', s * (mx - .02), my - .06, mz + .015, { rz: s * .25 }).rbox(.19, .105, .012, .005, '#7f93ab', s * (mx + .078), my, mz - .031); }
  // Floor, seats, dash and the big screen in the middle. White seats, like the real ones can have.
  b.box(1.04, .3, 3.9, '#101318', 0, T.y0 + .2, 0).box(W * 2 - .2, .1, 1.7, '#1a1d24', 0, T.y0 + .12, 0);
  for (const x of [-.38, .38]) b.rbox(.5, .14, .52, .06, '#eceef2', x, seat, -.12).rbox(.5, .6, .14, .06, '#eceef2', x, seat + .33, -.42, { rx: -.2 }).rbox(.27, .16, .1, .045, '#eceef2', x, seat + .68, -.52);
  b.rbox(1.24, .14, .5, .06, '#eceef2', 0, seat, -1.02).rbox(1.24, .5, .14, .06, '#eceef2', 0, seat + .26, -1.32, { rx: -.28 }).rbox(1.5, .1, .4, .04, '#1c2027', 0, by - .1, .56).rbox(1.46, .03, .05, .01, '#b98d64', 0, by - .08, .36).rbox(.2, .12, .8, .03, '#1c2027', 0, seat + .02, .1);
  b.cyl(.165, .165, .028, 20, '#20242d', .38, by - .06, .28, { rx: 1.15 }); g.add(b.mesh(G.mats.metal)); const sc = new Build(); sc.rbox(.36, .22, .02, .008, '#8ecbff', 0, by + .03, .38, { rx: -.12 }); g.add(sc.mesh(G.mats.glow, false));
  if (!plateTex) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 96; x.fillStyle = '#f6f8fb'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#1f55c9'; x.lineWidth = 8; x.strokeRect(6, 6, 244, 84); x.fillStyle = '#1b3f94'; x.font = '900 66px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('YO', 128, 72); plateTex = patchMat(new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }), {}); plateTex.map.colorSpace = THREE.SRGBColorSpace; }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.31, .116), plateTex); plate.rotation.y = Math.PI; plate.position.set(0, by - (kind === 'modely' ? .19 : .185), -T.L - .045); g.add(plate);
  const wg = T.wheelGeo || (T.wheelGeo = teslaWheel(T, kind)); g.wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => { const w = new THREE.Group(), t = new THREE.Mesh(wg.tire, tire), f = new THREE.Mesh(wg.face, G.mats.metal); t.castShadow = true; f.rotation.y = x > 0 ? 0 : Math.PI; w.add(t, f); w.position.set(x * (W - .135), T.wheel, z * T.ax); g.add(w); return w; });
  g.userData.car = { speed: T.speed, seat: [.38, seat - .5, -.1], len: T.L + .05, wid: W + .1, sound: 'ev', name: T.name, fit: T.fit }; g.userData.tick = dt => { paint.envMapIntensity = glassMat.envMapIntensity = coat.envMapIntensity = Math.min(1, (G.hemi?.intensity ?? 1.7) / 1.7); showTick(g, dt); }; return g;
};
// Wheels: a rounded tire, a brake disc, and a face cut from one plate, like the covers on the real cars.
function teslaWheel(T, kind) {
  const R = T.wheel, r = R * .72, Y = kind === 'modely', prof = [[r, -.105], [R - .022, -.118], [R - .006, -.1], [R, -.07], [R, .07], [R - .006, .1], [R - .022, .118], [r, .105]].map(([a, b]) => new THREE.Vector2(a, b)), tire = new THREE.LatheGeometry(prof, 48); tire.rotateZ(-HP); tire.computeVertexNormals();
  const disc = new THREE.Shape().absarc(0, 0, r * .985, 0, TAU), n = Y ? 10 : 5, at = (a, d) => [Math.cos(a) * d * r, Math.sin(a) * d * r];
  for (let i = 0; i < n; i++) {
    const h = new THREE.Path(), a = i * TAU / n; if (Y) { const o = i % 2 ? .1 : -.1, w = i % 2 ? .19 : .13; h.moveTo(...at(a + o - w * .35, .36)); h.lineTo(...at(a + o - w, .86)); h.absarc(0, 0, r * .86, a + o - w, a + o + w, false); h.lineTo(...at(a + o + w * .35, .36)); h.closePath(); }
    else { h.moveTo(...at(a, .45)); h.quadraticCurveTo(...at(a + .02, .7), ...at(a - .1, .88)); h.absarc(0, 0, r * .88, a - .1, a + .36, false); h.quadraticCurveTo(...at(a + .2, .74), ...at(a, .45)); }
    disc.holes.push(h);
  }
  const plate = new THREE.ExtrudeGeometry(disc, { depth: .02, bevelEnabled: true, bevelSize: .004, bevelThickness: .005, bevelSegments: 2, curveSegments: 40 }), q = plate.attributes.position; for (let i = 0; i < q.count; i++) { const d = Math.hypot(q.getX(i), q.getY(i)) / r; q.setZ(i, q.getZ(i) + .072 + .026 * (1 - d * d)); } plate.rotateY(HP); plate.computeVertexNormals();
  const b = new Build(); b.cyl(r, r, .15, 40, '#0c0d10', -.02, 0, 0, { rz: HP }).cyl(r * .7, r * .7, .012, 32, '#8b9098', .062, 0, 0, { rz: HP }).cyl(r * .15, r * .13, .02, 20, '#2a2d33', .118, 0, 0, { rz: -HP }); const back = b.geo(), pl = plate.index ? plate.toNonIndexed() : plate, c = new THREE.Color(Y ? '#7d838d' : '#8d939c'), n2 = pl.attributes.position.count, m = back.attributes.position.count, face = new THREE.BufferGeometry(), join = (k, f) => { const a = new Float32Array((n2 + m) * 3); a.set(back.attributes[k].array); a.set(f, m * 3); face.setAttribute(k, new THREE.BufferAttribute(a, 3)); }, col = new Float32Array(n2 * 3); for (let i = 0; i < n2; i++) col.set([c.r, c.g, c.b], i * 3);
  join('position', pl.attributes.position.array); join('normal', pl.attributes.normal.array); join('color', col); return { tire, face };
}

// ---------- The light show: the car flashes its lights and hops to a little song ----------
const SHOWTUNE = [0, 4, 7, 12, 11, 7, 4, 7, 5, 9, 12, 17, 16, 12, 9, 12, 7, 11, 14, 19, 17, 14, 11, 14, 12, 16, 19, 24, 24, null, 24, null];
G.lightShow = o => { const g = o.g; if (g.show != null) { g.show = null; showEnd(g); return; } g.show = 0; g.beat = -1; G.sfx('spark'); };
const showEnd = g => { g.lamps.lamp.setRGB(.55, .58, .6); g.lamps.tail.setRGB(.5, .02, .03); g.children.forEach(m => { if (m.y0 != null) { m.position.y = m.y0; } }); };
function showTick(g, dt) {
  if (g.show == null) return; g.show += dt; const S = .2, n = Math.floor(g.show / S), k = 1 - (g.show / S) % 1; if (n >= SHOWTUNE.length) { g.show = null; showEnd(g); return; }
  if (n !== g.beat) { g.beat = n; const t = SHOWTUNE[n]; if (t != null) { tone(523 * 2 ** (t / 12), .22, 'triangle', 0, .13); if (n % 4 === 0) tone(1046 * 2 ** (t / 12), .1, 'sine', 0, .05); } if (n % 2 === 0) hiss(.05, .06, 3200); if (n % 8 === 4) G.puff(g.position.x, g.position.y + 2, g.position.z, [0xffffff, 0x7fc4ff, 0xff5a6a, 0xffd23f], 10, { s: 3, up: 3 }); }
  const on = SHOWTUNE[n] != null, L = on && n % 2 === 0, R = on && n % 2 === 1; g.lamps.lamp.setHSL(.55 + (n % 8) * .11, L ? .6 : 0, L ? .5 + k * .4 : 0); g.lamps.tail.setRGB(R ? 1.4 : 0, R ? .2 * k : 0, .02);
  const hop = on ? Math.sin(Math.min(1, k) * Math.PI) * (n % 4 === 0 ? .09 : .035) : 0; g.children.forEach(m => { if (g.wheels.includes(m)) return; if (m.y0 == null) m.y0 = m.position.y; m.position.y = m.y0 + hop; });
}

Object.assign(GIFTS, {
  model3: { name: 'Tesla Model 3', pic: '🚗', r: 2.6, tier: 0, shop: 300, say: 'Bright white, and it makes almost no noise. Get in and drive!', make: () => G.makeTesla('model3'), car: true, show: true },
  modely: { name: 'Tesla Model Y', pic: '🚙', r: 2.7, tier: 0, shop: 350, say: 'Deep blue, with a glass roof. Get in and drive!', make: () => G.makeTesla('modely'), car: true, show: true },
});
