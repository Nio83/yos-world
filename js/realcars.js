// The cars Yo asked for: a Toyota Camry, a Toyota Prius, a Kia Soul, two Dodge Challengers and a Kia Rio.
// Their shapes (cars/*.bin) and pictures (cars/*.webp) are made by tools/cars/make.py from curves measured on photos of the real cars.
// A shape is fetched the first time its car is needed, so the game does not start any slower.
'use strict';
// Sizes are the real cars' sizes in meters. Front is +z. handles: z, y, how far out. plate: y, z, how far it leans.
const REALCARS = {
  camry: { name: 'Toyota Camry', shape: 'camry', paint: '#a9adb3', metal: .55, rough: .3, ax: 1.388, wheel: .331, track: .735, half: .9, len: 2.42, belt: .96, roof: 1.455, speed: 24, fit: .78, sound: 'gas', rim: 'ten', silver: '#b9bdc3',
    plate: [.755, -2.385, -.5], mirror: [.80, 1.0, .66], cap: 0, handles: [[-1.16, .91, .793], [-.06, .87, .8]], knob: 0, seats: '#8d8f94', pipes: [[-.5, .262, -2.13, 'o']], fin: 0 },
  prius: { name: 'Toyota Prius', shape: 'prius', paint: '#3d5478', metal: .5, rough: .26, ax: 1.375, wheel: .334, track: .728, half: .89, len: 2.35, belt: .95, roof: 1.425, speed: 25, fit: .75, sound: 'ev', rim: 'split', silver: '#c9ccd1',
    plate: [.47, -2.2, 0], mirror: [.84, 1.015, .60], cap: '#15171b', handles: [[-.07, .85, .806]], knob: 0, seats: '#2b2e35', fin: [-.98, 1.40] },
  soul: { name: 'Kia Soul', shape: 'soul', paint: '#b3161f', metal: .3, rough: .24, ax: 1.30, wheel: .334, track: .75, half: .9, len: 2.13, belt: 1.06, roof: 1.588, speed: 23, fit: .82, sound: 'gas', rim: 'star', silver: '#d3d6da',
    plate: [.62, -1.985, -.33], mirror: [.80, 1.125, .69], cap: 0, foot: 1, handles: [[-1.06, .965, .806], [-.07, .94, .801]], knob: 0, seats: '#2b2e35', fin: [-1.36, 1.575] },
  chalb: { name: 'Black Dodge Challenger', shape: 'chal', paint: '#0b0c0f', metal: .2, rough: .16, ax: 1.4755, wheel: .358, track: .78, half: .95, len: 2.6, belt: 1.0, roof: 1.44, speed: 28, fit: .76, sound: 'v8', rim: 'wye', silver: '#26282c',
    plate: [.56, -2.645, .28], mirror: [.86, 1.07, .60], cap: 0, stalk: 1, handles: [[-.42, .885, .859]], knob: 0, seats: '#24262b', pipes: [[.525, .30, -2.42, 'r'], [-.525, .30, -2.42, 'r']], fin: [-1.05, 1.41] },
  chalw: { name: 'White Dodge Challenger', shape: 'chal', paint: '#d3d6d9', metal: 0, rough: .2, ax: 1.4755, wheel: .358, track: .78, half: .95, len: 2.6, belt: 1.0, roof: 1.44, speed: 28, fit: .76, sound: 'v8', rim: 'wye', silver: '#26282c',
    plate: [.56, -2.645, .28], mirror: [.86, 1.07, .60], cap: 0, stalk: 1, handles: [[-.42, .885, .859]], knob: 0, seats: '#24262b', pipes: [[.525, .30, -2.42, 'r'], [-.525, .30, -2.42, 'r']], fin: [-1.05, 1.41] },
  rio: { name: 'Kia Rio', shape: 'rio', paint: '#d3d6d9', metal: 0, rough: .2, ax: 1.29, wheel: .306, track: .71, half: .8625, len: 2.2, belt: .96, roof: 1.44, speed: 23, fit: .77, sound: 'gas', rim: 'eight', silver: '#b4b8be',
    plate: [.45, -2.262, 0], mirror: [.79, 1.0, .68], cap: 0, handles: [[-1.06, .885, .795], [-.09, .865, .787]], knob: '#cfd3d8', seats: '#2b2e35', fin: [-1.05, 1.375] },
};
// One shape and picture for each kind of body, kept once loaded. A failed download is tried again a little later.
const carShapes = {}, carShape = k => carShapes[k] || (carShapes[k] = { k, wait: [], map: null, go(f) { if (this.geo) return f(this); this.wait.push(f); if (!this.busy) this.load(0); }, async load(n) {
  this.busy = true; try {
    const pic = new Image(); pic.src = `cars/${k}.webp`; const [r] = await Promise.all([fetch(`cars/${k}.bin`), pic.decode()]); if (!r.ok) throw new Error(k + ' ' + r.status); this.geo = halfToWhole(await r.arrayBuffer());
    const t = this.map = new THREE.Texture(pic); t.needsUpdate = true; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.wait.splice(0).forEach(f => f(this));
  } catch (e) { if (n < 6) setTimeout(() => this.load(n + 1), 1500 * 2 ** n); else { this.busy = false; console.warn('car shape did not load', e); } }
} });
// The picture's alpha says what each spot is: .86 is body paint, .70 is a light, 0 is window glass, 1 is everything else.
const plainSky = () => skyFor(0x666a66, 0x787b76); // a gray ground, so a black car looks black
const CARPAINT = (T, L) => carMat({ envMap: plainSky(), color: 0xffffff, roughness: T.rough, metalness: T.metal }, s => {
  Object.assign(s.uniforms, L); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLZ=position.z;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLZ; uniform vec3 uLamp,uTail,uCoat; float kP,kL,kC;')
    .replace('#include <map_fragment>', `#include <map_fragment>
if(diffuseColor.a<.35) discard; kP=smoothstep(.76,.80,diffuseColor.a)*clamp((1.-diffuseColor.a)/.14,0.,1.);  kL=1.-smoothstep(.05,.09,abs(diffuseColor.a-.70)); float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
kC=(1.-smoothstep(0.,.25,kP))*(1.-kL)*smoothstep(.22,.5,lo)*(1.-smoothstep(.1,.25,(hi-lo)/max(hi,.01))); diffuseColor.rgb=mix(max(diffuseColor.rgb-kP*.87*(1.-uCoat),min(diffuseColor.rgb,vec3(.012))),diffuseColor.rgb*uCoat*1.14,smoothstep(.85,.97,kP)); if(!gl_FrontFacing) { diffuseColor.rgb=vec3(.012); kP=kL=kC=0.; } diffuseColor.a=1.;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.55,.16,max(kC,kL)),roughnessFactor,kP);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(kC*.75,metalnessFactor,kP);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*kL*(vLZ>0.?uLamp:uTail*1.2);');
}, 'real');
const realGlass = m => carMat({ map: m, roughness: .05, metalness: 1, transparent: true, depthWrite: false }, s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(texture2D(map,vMapUv).a>.35) discard; diffuseColor=vec4(.15,.18,.22,.62+.24*smoothstep(.5,.95,vNY));').replace('#include <common>', '#include <common>\nvarying float vNY;'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNY=normal.y;'); }, 'realg');
G.makeRealCar = kind => {
  const T = REALCARS[kind], g = new THREE.Group(), L = { uLamp: { value: new THREE.Color(.55, .58, .6) }, uTail: { value: new THREE.Color(.5, .02, .03) }, uCoat: { value: new THREE.Color(T.paint) } }, paint = CARPAINT(T, L), shine = [paint]; paint.side = THREE.DoubleSide; g.lamps = { lamp: L.uLamp.value, tail: L.uTail.value };
  const S = carShape(T.shape); S.go(({ geo, map }) => { paint.map = map; paint.needsUpdate = true; const glassMat = S.glass || (S.glass = realGlass(map)); shine.push(glassMat); const body = new THREE.Mesh(geo.body, paint), glass = new THREE.Mesh(geo.glass, glassMat); body.castShadow = body.receiveShadow = true; glass.renderOrder = 2; g.add(body, glass); g.ready = true; });
  const coat = T.coat || (T.coat = carMat({ envMap: plainSky(), color: T.paint, roughness: T.rough, metalness: T.metal }, null, 'c')), trim = realTrim || (realTrim = carMat({ vertexColors: true, roughness: .34, metalness: .35 }, null, 'trim2')); shine.push(coat, trim);
  const P = T.parts || (T.parts = realParts(T)), add = (q, m, cast) => { const o = new THREE.Mesh(q, m); o.castShadow = !!cast; o.receiveShadow = !!cast; g.add(o); return o; };
  add(P.coat, coat, true); add(P.trim, trim, true); add(P.inside, G.mats.metal, true); add(P.screen, G.mats.glow);
  const plate = new THREE.Mesh(plateGeo || (plateGeo = new THREE.PlaneGeometry(.305, .152)), yoPlate()); plate.rotation.set(T.plate[2], Math.PI, 0, 'YXZ'); plate.position.set(0, T.plate[0], T.plate[1] - .012); g.add(plate);
  const wg = T.wheelGeo || (T.wheelGeo = realWheel(T)); g.wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => { const w = new THREE.Group(), t = new THREE.Mesh(wg.tire, tireMat()), f = new THREE.Mesh(wg.face, trim); t.castShadow = true; f.rotation.y = x > 0 ? 0 : Math.PI; w.add(t, f); w.position.set(x * T.track, T.wheel, z * T.ax); g.add(w); return w; });
  g.userData.car = { speed: T.speed, seat: [.36, T.belt - .42 - .5, -.1], len: T.len, wid: T.half + .1, sound: T.sound, name: T.name, fit: T.fit };
  g.userData.tick = dt => { const k = Math.min(1, (G.hemi?.intensity ?? 1.7) / 1.7); for (const m of shine) m.envMapIntensity = k; showTick(g, dt); }; return g;
};
let realTrim, plateGeo;
// Everything that is not the shell: mirrors, door handles, pipes, the roof fin, and the inside.
function realParts(T) {
  const c = new Build(), t = new Build(), b = new Build(), s = new Build(), dk = '#17181b', by = T.belt, seat = by - .42, w = T.half - .16, [mx, my, mz] = T.mirror, shell = new THREE.SphereGeometry(1, 20, 14), q = shell.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); q.setXYZ(i, Math.sign(x) * Math.abs(x) ** .6 * .112, Math.sign(y) * Math.abs(y) ** .68 * (T.stalk ? .06 : .072) * (1 + x * .1), z < 0 ? Math.max(-(Math.abs(z) ** .25), -.5) * .06 : z * .095); } shell.computeVertexNormals(); shell.userData.smooth = 1;
  for (const x of [-1, 1]) {
    const m = shell.clone(); m.userData.smooth = 1; if (x < 0) { m.scale(-1, 1, 1); const a = m.index.array; for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]]; m.computeVertexNormals(); }
    (T.cap ? t : c).add(m, T.cap || '#ffffff', x * (mx + .085), my, mz, { ry: x * .1 }); t.rbox(.16, T.stalk ? .028 : .04, .075, .012, T.stalk ? dk : dk, x * (mx - .01), my - .058, mz + .012, { rz: x * (T.stalk ? .6 : .2) }).rbox(.19, T.stalk ? .1 : .118, .012, .005, '#8496aa', x * (mx + .088), my, mz - .031, { ry: x * .1 });
    if (T.foot) t.rbox(.2, .03, .13, .012, dk, x * (mx + .08), my - .062, mz + .02);
    for (const [z, y, out] of T.handles) { t.add(new THREE.SphereGeometry(1, 14, 8), '#24262a', x * (out - .006), y - .004, z + .01, { sx: .012, sy: .03, sz: .055, flat: false }); (T.knob ? t : c).rbox(.03, .026, .2, .012, T.knob || '#ffffff', x * (out + .022), y + .004, z - .005).box(.03, .024, .024, T.knob || '#ffffff', x * (out + .008), y + .004, z + .085).box(.03, .024, .024, T.knob || '#ffffff', x * (out + .008), y + .004, z - .09); }
  }
  for (const [x, y, z, k] of T.pipes || []) if (k === 'o') t.cyl(.036, .036, .2, 20, '#c3c7cd', x, y, z, { rx: HP }).cyl(.03, .03, .205, 20, '#0b0c0e', x, y, z, { rx: HP }); else t.rbox(.2, .085, .22, .03, '#b8bcc2', x, y, z).rbox(.176, .062, .224, .024, '#0b0c0e', x, y, z);
  if (T.fin) { const f = new THREE.ConeGeometry(.075, .085, 12, 1); f.scale(.26, 1, 1); f.translate(0, .04, 0); const p = f.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .05) p.setZ(i, p.getZ(i) - .055); f.computeVertexNormals(); (T.cap ? t : c).add(f, T.cap || '#ffffff', 0, T.fin[1], T.fin[0], { flat: true }); }
  if (T.shape === 'chal') { const f = new THREE.BoxGeometry(1.5, .024, .36, 24, 1, 8), p = f.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .75, z = p.getZ(i) / .18; p.setXYZ(i, p.getX(i), 1.13 - .045 * x ** 4 + (z < 0 ? .016 * z * z : 0) + p.getY(i) * (z > 0 ? 1 - z * .75 : 1), -2.36 - .07 * x * x + p.getZ(i) * (1 - .25 * x ** 6)); } f.computeVertexNormals(); t.add(f, '#141518'); for (const x of [-.45, .45]) t.rbox(.05, .05, .14, .01, dk, x, 1.1, -2.4); }
  // Floor, seats, dash, wheel and a small screen.
  b.box(1.0, .28, T.ax * 2 - .9, '#101216', 0, .38, 0); for (const x of [-.36, .36]) b.rbox(.48, .14, .5, .06, T.seats, x, seat, -.12).rbox(.48, .58, .14, .06, T.seats, x, seat + .32, -.42, { rx: -.2 }).rbox(.26, .15, .1, .045, T.seats, x, seat + .65, -.52);
  b.rbox(w * 1.6, .14, .46, .06, T.seats, 0, seat, -.98).rbox(w * 1.6, .48, .14, .06, T.seats, 0, seat + .25, -1.24, { rx: -.28 }).rbox(w * 1.9, .12, .4, .04, '#1b1e23', 0, by - .12, .52).rbox(.2, .14, .8, .03, '#1b1e23', 0, seat + .02, .1).cyl(.165, .165, .028, 20, '#1d2026', .36, by - .07, .27, { rx: 1.15 });
  s.rbox(.24, .13, .02, .008, '#7fb8ec', 0, by - .02, .34, { rx: -.12 }); return { coat: c.geo(), trim: t.geo(), inside: b.geo(), screen: s.geo() };
}
// Wheels: a rounded tire, a brake disc, and the real wheel's own spokes cut from flat outlines.
function realWheel(T) {
  const R = T.wheel, r = R * (T.rim === 'wye' ? .75 : T.rim === 'split' ? .73 : T.rim === 'star' ? .7 : .665), prof = [[r, -.1], [R - .024, -.112], [R - .007, -.095], [R, -.066], [R, .066], [R - .007, .095], [R - .024, .112], [r + .008, .108], [r, .095]].map(([a, b]) => new THREE.Vector2(a, b)), tire = new THREE.LatheGeometry(prof, 48); tire.rotateZ(-HP); tire.computeVertexNormals();
  const b = new Build(), at = (a, d) => new THREE.Vector2(Math.sin(a) * d * r, Math.cos(a) * d * r), P = (...l) => l.map(([x, y]) => new THREE.Vector2(x * r, y * r)), turn = (l, a) => l.map(p => p.clone().rotateAround(new THREE.Vector2(), a));
  // Cut an outline (with holes) out of a plate that faces outward, its front at x = front.
  const cut = (pts, color, front, thick = .02, bevel = .005, holes = []) => { const s = new THREE.Shape(pts); holes.forEach(h => s.holes.push(new THREE.Path(h))); const e = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 40 }); e.rotateY(HP); b.add(e, color, front - thick - bevel, 0, 0); };
  const circle = (d, n = 40) => Array.from({ length: n }, (_, i) => at(i * TAU / n, d)), ring = (o, i, color, front, thick = .02, bevel = .003) => cut(circle(o, 48), color, front, thick, bevel, [circle(i, 48).reverse()]), nuts = (n, d, color, a0 = 0) => { for (let i = 0; i < n; i++) { const p = at(a0 + i * TAU / n, d); b.cyl(.0105, .0105, .02, 6, color, .092, p.y, -p.x, { rz: HP }); } };
  const S = T.silver; b.cyl(r, r, .13, 40, '#0c0d0f', -.035, 0, 0, { rz: HP }).cyl(r * .62, r * .62, .012, 32, '#5b5f66', .04, 0, 0, { rz: HP }).cyl(r * .3, r * .3, .03, 20, '#24262a', .045, 0, 0, { rz: HP });
  if (T.rim === 'ten') { // ten spokes that lean together two by two
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10, k = i % 2 ? 1 : -1, m = a - k * .045; cut([at(a - .24, .24), at(m - .10, .55), at(m - .115, .95), at(m + .115, .95), at(m + .10, .55), at(a + .24, .24)], S, .1, .022, .006); } ring(1, .9, S, .102, .03); cut(circle(.27), S, .102, .03, .006); cut(circle(.12), '#8f949b', .108, .01, .003); nuts(5, .2, '#5b5f66', .3);
  } else if (T.rim === 'split') { // five bright pairs over black
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + .1, k = i % 2 ? 1 : -1, m = a + k * .05; cut([at(a - .3, .2), at(m - .085, .5), at(m - .1, .95), at(m + .1, .95), at(m + .085, .5), at(a + .3, .2)], '#17181b', .094, .026, .004); cut([at(a - .1, .2), at(m - .045, .5), at(m - .08, .95), at(m + .08, .95), at(m + .045, .5), at(a + .1, .2)], S, .1, .008, .003); } ring(1, .945, S, .1, .03); ring(.95, .88, '#17181b', .092, .02); cut(circle(.21), '#1a1b1f', .102, .03, .005); cut(circle(.1), '#9da1a8', .107, .01, .003);
  } else if (T.rim === 'star') { // a black pinwheel with five bright edges
    const holes = []; for (let i = 0; i < 5; i++) holes.push(turn(P([-.60, .70], [-.33, .86], [-.11, .55], [-.17, .40], [-.34, .42]), -i * TAU / 5).reverse()); cut(circle(.96, 60), '#1b1c1f', .092, .026, .003, holes); ring(1, .93, S, .102, .03);
    const u = .28, n = [-.73, .683], d = [.683, .73], pt = (s, o) => [n[0] * (u + o) + d[0] * s, n[1] * (u + o) + d[1] * s]; for (let i = 0; i < 5; i++) { const a = -i * TAU / 5; cut(turn(P(pt(-.21, -.018), pt(.90, -.03), pt(.86, .16), pt(.74, .02), pt(-.2, .018)), a), S, .102, .01, .003); } cut(circle(.17), '#0f1012', .098, .02, .004); nuts(5, .235, '#a4a8ae', .1);
  } else if (T.rim === 'wye') { // five spokes that split in two
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; for (const k of [-1, 1]) { cut([at(a - k * .02, .56), at(a - k * .32, .23), at(a + k * .62, .22), at(a + k * .245, .60), at(a + k * .40, .95), at(a + k * .235, .95)], S, .1, .026, .007); } } ring(1, .93, S, .102, .03); cut(circle(.24), S, .098, .03, .006); cut(circle(.12), '#0e0f11', .104, .01, .003); nuts(5, .24, '#6d7178', TAU / 10);
  } else { // eight straight ribbed spokes and a wide center
    for (let i = 0; i < 8; i++) { const a = (i + .5) * TAU / 8, l = turn(P([-.115, .3], [-.13, .93], [.13, .93], [.115, .3]), -a); cut(l, S, .092, .02, .006); for (const k of [-1, 1]) cut(turn(P([k * .07 - .026, .32], [k * .08 - .028, .92], [k * .08 + .028, .92], [k * .07 + .026, .32]), -a), S, .1, .01, .005); } ring(1, .9, S, .1, .03); cut(circle(.37), S, .096, .03, .006); cut(circle(.14), '#c9cdd2', .104, .01, .004); nuts(4, .25, '#3a3d42');
  }
  return { tire, face: b.geo() };
}
Object.assign(GIFTS, {
  camry: { name: 'Toyota Camry', pic: '🚗', r: 2.6, tier: 0, shop: 250, img: 'cars/camry-shop.webp', say: 'Shiny silver, with a big wide grille. Get in and drive!', make: () => G.makeRealCar('camry'), car: true, show: true },
  prius: { name: 'Toyota Prius', pic: '🚙', r: 2.6, tier: 0, shop: 250, img: 'cars/prius-shop.webp', say: 'Low, smooth and very quiet. Get in and drive!', make: () => G.makeRealCar('prius'), car: true, show: true },
  soul: { name: 'Kia Soul', pic: '🚗', r: 2.4, tier: 0, shop: 250, img: 'cars/soul-shop.webp', say: 'Bright red and boxy, with tall lights at the back. Get in and drive!', make: () => G.makeRealCar('soul'), car: true, show: true },
  rio: { name: 'Kia Rio', pic: '🚗', r: 2.5, tier: 0, shop: 200, img: 'cars/rio-shop.webp', say: 'Clean white and easy to park. Get in and drive!', make: () => G.makeRealCar('rio'), car: true, show: true },
  chalb: { name: 'Black Dodge Challenger', pic: '🏎️', r: 2.8, tier: 0, shop: 400, img: 'cars/chalb-shop.webp', say: 'All black, with four round lights and a deep rumble. Get in and drive!', make: () => G.makeRealCar('chalb'), car: true, show: true },
  chalw: { name: 'White Dodge Challenger', pic: '🏎️', r: 2.8, tier: 0, shop: 400, img: 'cars/chalw-shop.webp', say: 'All white, with black wheels and a deep rumble. Get in and drive!', make: () => G.makeRealCar('chalw'), car: true, show: true },
});
