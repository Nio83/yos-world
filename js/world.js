// The island: light, sky, land, water, plants, and the "signal" color that floods back after each quest.
'use strict';

// Where everything is. x = east, z = south, in meters.
const PLACES = {
  spawn: { x: 6, z: 48 }, house: { x: -14, z: 34 }, screen: { x: 0, z: -16, h: 9 }, pond: { x: 30, z: 40 },
  peak: { x: 12, z: -96 }, camp: { x: -88, z: -22 }, cave: { x: 6, z: -56 }, treetop: { x: -86, z: -42 },
};
// Areas that lost their signal. Each wakes up when its quest is finished.
const REGIONS = [
  { id: 'meadow', name: 'Home Meadow', x: 2, z: 30, r: 58 },
  { id: 'beach', name: 'Static Beach', x: -58, z: 78, r: 52 },
  { id: 'canyon', name: 'Bolt Canyon', x: 92, z: 14, r: 58 },
  { id: 'woods', name: 'Brick Woods', x: -86, z: -20, r: 56 },
  { id: 'peak', name: 'Signal Peak', x: 12, z: -94, r: 62 },
];
// The two stores stand side by side. Their doors face the road (toward smaller z).
const STORELOTS = { grocery: { x: 22, z: 77 }, walmart: { x: 45, z: 75 } };
// Yo's rooms, measured from the middle of the house: x from, x to, z from, z to. The first one is the living room.
const ROOMS = { main: [-6, 6, -5, 5], kitchen: [-14, -6, 0, 5], bath: [-14, -6, -5, 0], bed: [-7, .4, -12, -5], work: [.4, 8, -12, -5], elec: [6, 11.5, -5, 1.5], tower: [-23.4, -14, 1.2, 8.4] };
// The glass car tower behind the delivery room (js/carvana.js): its middle, and the ground it covers.
const CARTOWER = { x: -18.8, z: -3.3, r: 4.5 }, inTower = (x, z, m = 0) => { const a = x - PLACES.house.x, b = z - PLACES.house.z; return a > -23.6 - m && a < -14 + m && b > -8 - m && b < 8.4 + m; };
const inRooms = (x, z, m = 0) => Object.values(ROOMS).some(r => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m), inStore = (x, z, m = 0) => Object.values(STORELOTS).some(s => Math.abs(x - s.x) < 8.2 + m && Math.abs(z - s.z) < 6.4 + m), nearHouse = (x, z, m) => inRooms(x - PLACES.house.x, z - PLACES.house.z, m) || inTower(x, z, m) || inStore(x, z, m);
const ROAD = [[2, 58], [42, 58], [72, 42], [92, 14], [84, -22], [52, -44], [20, -48], [-22, -46], [-52, -30], [-60, 0], [-52, 32], [-30, 54]];
const SIZE = 340, CELL = 2, GN = SIZE / CELL + 1, HALF = SIZE / 2, ROADW = 5.2;

// ---------- Shared shader extras ----------
const U = {
  uTime: { value: 0 }, uYo: { value: null }, uCut: { value: 1 },
  uReg: { value: [] }, uRoad: { value: null }, uRoadC: { value: null }, uCurbC: { value: null }, uWind: { value: 1 },
};
function patchMat(mat, { wind = false, cut = false, signal = true, road = false } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uTime,uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp0=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp0=instanceMatrix*wp0;
        #endif
        wp0=modelMatrix*wp0;
        ${wind ? 'float wk=max(0.,position.y-.15)*.05*uWind; transformed.x+=sin(uTime*1.6+wp0.x*.35+wp0.z*.2)*wk; transformed.z+=cos(uTime*1.3+wp0.z*.3)*wk*.7; transformed.y*=smoothstep(2.2,5.5,distance(cameraPosition,wp0.xyz));' : ''}
        vWP=wp0.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP; uniform vec4 uReg[5]; uniform vec3 uYo; uniform float uCut,uTime; ${road ? 'uniform sampler2D uRoad; uniform vec3 uRoadC,uCurbC;' : ''}
        float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${cut ? `if(uCut>.5){vec3 ab=uYo-cameraPosition; float tt=dot(vWP-cameraPosition,ab)/dot(ab,ab);
          if(tt<.9){float rr=length(vWP-(cameraPosition+ab*max(tt,0.))); float kk=.1+.9*smoothstep(1.,2.3,rr); if(kk<ign(gl_FragCoord.xy)) discard;}}` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${road ? `float rd=texture2D(uRoad,((vWP.xz+${HALF}.)/${CELL}.+.5)/${GN}.).r*20.; float rk=(1.-smoothstep(5.,5.12,rd))*step(.9,vWP.y); float ck=(1.-smoothstep(5.75,5.9,rd))*step(.9,vWP.y); diffuseColor.rgb=mix(mix(diffuseColor.rgb,uCurbC,ck),uRoadC*(.97+.03*step(.5,fract(rd*.8))),rk);` : ''}`)
      .replace('#include <opaque_fragment>', `${signal ? `
        float dead=0.,edge=0.;
        for(int i=0;i<5;i++){float d=distance(vWP.xz,uReg[i].xy); float a=1.-smoothstep(uReg[i].z*.72,uReg[i].z,d);
          dead=max(dead,a*smoothstep(uReg[i].w-7.,uReg[i].w,d)); edge+=step(.1,uReg[i].w)*step(d,uReg[i].z*1.05)*max(0.,1.-abs(d-uReg[i].w+3.)/3.);}
        float gy=dot(outgoingLight,vec3(.3,.59,.11));
        outgoingLight=mix(outgoingLight,gy*vec3(.9,.97,1.1)+.01,dead*.62)+edge*vec3(.25,.95,1.1)*.8;` : ''}
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'yo' + wind + cut + signal + road;
  return mat;
}

G.initMaterials = () => {
  U.uYo.value = new THREE.Vector3();
  U.uReg.value = REGIONS.map(r => new THREE.Vector4(r.x, r.z, r.r, 0));
  const L = (o, p) => patchMat(new THREE.MeshLambertMaterial({ vertexColors: true, ...o }), p);
  G.mats = {
    ground: L({}, { road: true }), own: L({}, { signal: false }), solid: L({}, {}), see: L({}, { cut: true }), leaf: L({}, { wind: true, cut: true }),
    grass: L({ side: THREE.DoubleSide }, { wind: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    metal: patchMat(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x99a4b5 }), {}),
    glass: new THREE.MeshPhongMaterial({ color: 0x101820, shininess: 120, specular: 0xcfe6ff, transparent: true, opacity: .82 }),
  };
};

// ---------- Land height ----------
const H = new Float32Array(GN * GN), RD = new Float32Array(GN * GN);
let roadPts = [];
function rawHeight(x, z) {
  const ang = Math.atan2(z, x), R = 134 + noise(Math.cos(ang) * 2.2 + 5, Math.sin(ang) * 2.2 + 5) * 26 - 8, d = Math.hypot(x, z) / R;
  const land = sstep(1.04, .74, d);
  let h = 2.6 + fbm(x * .018 + 40, z * .018 + 40, 3) * 4.2;
  const bd = Math.hypot(x + 62, z - 86), beach = sstep(56, 22, bd); h = lerp(h, 1.5 + fbm(x * .03, z * .03, 2) * 1.3, beach);
  const cd = Math.hypot(x - 96, z - 10), can = sstep(52, 34, cd);
  if (can > 0) { const n = fbm(x * .045 + 9, z * .045 + 3, 3); const step = Math.floor(clamp((n - .47) * 14, 0, 4)); h = lerp(h, 4 + fbm(x * .05, z * .05, 2) + step * 4.6, can); }
  const pd = Math.hypot(x - PLACES.peak.x, z - PLACES.peak.z);
  const pk = Math.pow(sstep(60, 0, pd), 1.25); h += pk * (40 + (fbm(x * .07, z * .07, 3) - .5) * 26 * sstep(4, 22, pd));
  h = lerp(-9, h, land);
  const sd = Math.hypot(x - PLACES.screen.x, z - PLACES.screen.z); h = lerp(h, PLACES.screen.h, sstep(32, 15, sd));
  const hx = x - PLACES.house.x, hz = z - PLACES.house.z, hd = Math.min(Math.max(Math.abs(hx), Math.abs(hz)), Math.max(Math.abs(hx + 1.25) - 4, Math.abs(hz + 3.5))); /* flat ground for the house and its rooms */ h = lerp(h, 4.2, sstep(17, 10, hd)); h = lerp(h, 4.2, sstep(3.5, .5, Math.max(Math.abs(hx + 18.8) - 4.8, Math.abs(hz - .6) - 9))); /* and for the car tower */
  const cp = Math.hypot(x - PLACES.camp.x, z - PLACES.camp.z); h = lerp(h, 5, sstep(18, 9, cp));
  const pn = Math.hypot((x - PLACES.pond.x) * .85, z - PLACES.pond.z) + noise(x * .2, z * .2) * 3; h = lerp(h, .6, sstep(13, 6, pn));
  const tp = Math.hypot(x - PLACES.peak.x, z - PLACES.peak.z); if (tp < 7) h = lerp(h, 45, sstep(7, 4.5, tp));
  return h;
}
const gi = (i, j) => j * GN + i;
function heightAt(x, z) {
  const fx = clamp((x + HALF) / CELL, 0, GN - 1.001), fz = clamp((z + HALF) / CELL, 0, GN - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = H[gi(i, j)], b = H[gi(i + 1, j)], c = H[gi(i, j + 1)], d = H[gi(i + 1, j + 1)];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
function roadDist(x, z) { const i = clamp(Math.round((x + HALF) / CELL), 0, GN - 1), j = clamp(Math.round((z + HALF) / CELL), 0, GN - 1); return RD[gi(i, j)]; }

function buildHeights() {
  const curve = new THREE.CatmullRomCurve3(ROAD.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'catmullrom', .6);
  roadPts = curve.getSpacedPoints(240);
  roadPts.forEach(p => p.y = Math.max(2.6, rawHeight(p.x, p.z)));
  for (let k = 0; k < 40; k++) roadPts.forEach((p, i) => { const a = roadPts[(i + roadPts.length - 1) % roadPts.length], b = roadPts[(i + 1) % roadPts.length]; p.y = clamp((a.y + b.y + p.y) / 3, 2.4, 9); });
  // A path from the meadow road up to the Big Screen, and one to the house.
  G.paths = [[[4, 56], [3, 40], [1, 24], [0, 8], [0, -6]], [[3, 40], [-6, 41], [-10, 40]]];
  const pathPts = []; G.paths.forEach(P => { const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1]))); pathPts.push(...c.getSpacedPoints(40)); });
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF; let h = rawHeight(x, z), best = 1e9, by = 0;
    for (const p of roadPts) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < best) { best = q; by = p.y; } }
    let d = Math.sqrt(best); h = lerp(h, by, sstep(ROADW + 9, ROADW + 1, d)); if (inTower(x, z, 2)) h = Math.min(h, 4.2); // no grass through the car tower's floor
    let pd = 1e9; for (const p of pathPts) pd = Math.min(pd, Math.hypot(p.x - x, p.z - z));
    RD[gi(i, j)] = Math.min(d, pd + ROADW - 1.9); H[gi(i, j)] = h;
  }
}

const C = h => new THREE.Color(h);
let PAL;
function landColor(x, z, h, ny, out, forMap) {
  const n = noise(x * .09, z * .09), n2 = hash2(Math.round(x * 3), Math.round(z * 3));
  out.copy(PAL.grass).lerp(PAL.grass2, n);
  const wd = sstep(56, 36, Math.hypot(x + 86, z + 20)); if (wd) out.lerp(PAL.moss, wd * .75);
  const can = sstep(50, 38, Math.hypot(x - 96, z - 10) + n * 8); if (can) { out.lerp(ny < .7 ? (Math.floor(h * 1.1) % 2 ? PAL.rock1 : PAL.rock2) : PAL.dust, can); }
  const pd = Math.hypot(x - 12, z + 96); if (pd < 62) { if (h > 15 + n * 5) out.copy(PAL.snow); else if (ny < .74) out.copy(PAL.stone); else if (h > 9 + n * 3) out.lerp(PAL.stone, .5); }
  else if (ny < .7 && !can) out.copy(PAL.cliff);
  if (h < 1.75 + n * .5) out.copy(PAL.sand); if (h < -.6) out.copy(PAL.seabed);
  if (forMap && h > 1 && roadDist(x, z) < ROADW) out.copy(PAL.road);
  const k = .94 + n2 * .12; out.multiplyScalar(k);
}
function buildLand() {
  PAL = { grass: C('#6fc24a'), grass2: C('#96d65b'), moss: C('#3f8f4a'), dust: C('#e8a56a'), rock1: C('#d9774a'), rock2: C('#c4593a'), snow: C('#dbe6f6'), stone: C('#8d97ab'), cliff: C('#a98f6e'), sand: C('#fbe3a4'), seabed: C('#d9c78d'), road: C('#e9d9b0'), curb: C('#cfe08a'), line: C('#ffffff') };
  const rt = new Uint8Array(GN * GN * 4); for (let i = 0; i < GN * GN; i++) rt[i * 4] = clamp(RD[i] * 12.75, 0, 255);
  U.uRoad.value = new THREE.DataTexture(rt, GN, GN); U.uRoad.value.magFilter = U.uRoad.value.minFilter = THREE.LinearFilter; U.uRoad.value.needsUpdate = true; U.uRoadC.value = PAL.road; U.uCurbC.value = C('#dfe6a0');
  const col = new THREE.Color(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), nn = new THREE.Vector3();
  const NC = (GN - 1) / 34; // 5 x 5 chunks
  G.land = new THREE.Group();
  for (let cj = 0; cj < NC; cj++) for (let ci = 0; ci < NC; ci++) {
    const pos = [], nor = [], cc = [];
    const tri = (a, b, c) => {
      A.set(...a); B.set(...b); D.set(...c); nn.subVectors(B, A).cross(D.clone().sub(A)).normalize();
      const mx = (a[0] + b[0] + c[0]) / 3, mz = (a[2] + b[2] + c[2]) / 3, my = (a[1] + b[1] + c[1]) / 3; landColor(mx, mz, my, nn.y, col);
      for (const p of [a, b, c]) { pos.push(...p); nor.push(nn.x, nn.y, nn.z); cc.push(col.r, col.g, col.b); }
    };
    for (let j = cj * 34; j < cj * 34 + 34; j++) for (let i = ci * 34; i < ci * 34 + 34; i++) {
      const p = (a, b) => [a * CELL - HALF, H[gi(a, b)], b * CELL - HALF], a = p(i, j), b = p(i + 1, j), c = p(i, j + 1), d = p(i + 1, j + 1);
      if (Math.max(a[1], b[1], c[1], d[1]) < -5) continue;
      tri(a, c, b); tri(b, c, d);
    }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    const m = new THREE.Mesh(g, G.mats.ground); m.receiveShadow = true; m.castShadow = false; G.land.add(m);
  }
  G.island.add(G.land);
}

// ---------- Water ----------
function buildWater() {
  const data = new Uint8Array(GN * GN * 4); for (let i = 0; i < GN * GN; i++) { data[i * 4] = clamp((H[i] + 10) * 12.75, 0, 255); data[i * 4 + 3] = 255; }
  const tex = new THREE.DataTexture(data, GN, GN); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({
    transparent: true, uniforms: { uTime: U.uTime, uH: { value: tex }, uDeep: { value: C('#1477c9') }, uShal: { value: C('#43d8d2') }, uFoam: { value: C('#ffffff') }, uFog: { value: C('#bfe6ff') }, uLight: { value: 1 }, uReg: U.uReg, uFar: { value: 330 } },
    vertexShader: `varying vec3 vP; uniform float uTime; void main(){vec3 p=position; vec4 w=modelMatrix*vec4(p,1.); w.y+=sin(w.x*.18+uTime)*.07+cos(w.z*.21+uTime*.8)*.07; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vP; uniform sampler2D uH; uniform vec3 uDeep,uShal,uFoam,uFog; uniform float uTime,uLight,uFar; uniform vec4 uReg[5];
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 uv=(vP.xz+${HALF}.)/${SIZE}.; float inb=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.); float h=mix(-10.,texture2D(uH,uv*${((GN - 1) / GN).toFixed(5)}+${(.5 / GN).toFixed(6)}).r*20.-10.,inb); float dp=max(0.,-h);
        vec3 c=mix(uShal,uDeep,smoothstep(.3,6.5,dp)); float n=ns(vP.xz*.35+uTime*.25);
        float sp=smoothstep(.74,.78,ns(vP.xz*.9+vec2(uTime*.5,-uTime*.3))*.6+ns(vP.xz*1.7-uTime*.4)*.4); c+=sp*.22;
        float wv=dp+sin(uTime*.9+n*4.)*.18; float f=1.-smoothstep(.16,.3,wv); f=max(f,(1.-smoothstep(.05,.12,abs(wv-.75-n*.3)))*.55*(1.-smoothstep(.6,1.6,dp)));
        c=mix(c,uFoam,f); float dead=0.; for(int i=0;i<5;i++){float d=distance(vP.xz,uReg[i].xy); dead=max(dead,(1.-smoothstep(uReg[i].z*.72,uReg[i].z,d))*smoothstep(uReg[i].w-7.,uReg[i].w,d));}
        float g=dot(c,vec3(.3,.59,.11)); c=mix(c,g*vec3(.86,.95,1.12),dead*.6); c*=uLight;
        float fd=distance(vP,cameraPosition); c=mix(c,uFog,smoothstep(90.,uFar,fd)); gl_FragColor=vec4(c,mix(.72,.97,smoothstep(.2,3.5,dp)+f)); 
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.PlaneGeometry(1400, 1400, 90, 90); g.rotateX(-Math.PI / 2);
  G.water = new THREE.Mesh(g, mat); G.water.position.y = 0; G.water.renderOrder = 1; G.island.add(G.water);
  // The pond sits a little above the sea.
  const pg = new THREE.CircleGeometry(15, 30); pg.rotateX(-Math.PI / 2);
  G.pond = new THREE.Mesh(pg, patchMat(new THREE.MeshPhongMaterial({ color: 0x3cc7dd, transparent: true, opacity: .78, shininess: 90, specular: 0xffffff }))); G.pond.position.set(PLACES.pond.x, 2.1, PLACES.pond.z); G.island.add(G.pond);
}
// How high the water is here (or null on dry land).
function waterAt(x, z) { if (Math.hypot(x - PLACES.pond.x, z - PLACES.pond.z) < 15) { if (heightAt(x, z) < 2.0) return 2.1; } return heightAt(x, z) < -.05 ? 0 : null; }

// ---------- Sky, sun, stars, clouds ----------
const SKY = { // hour: top, horizon, sun color, sun power, sky light power
  0: ['#0c1440', '#2b3f86', '#9db8ff', 1.15, 1.35], 5: ['#1b2560', '#6d6fb8', '#b9b8ff', 1.1, 1.35], 6.5: ['#4f8fe0', '#ffc9a0', '#ffd0a0', 2.1, 1.5], 9: ['#2f93ee', '#c2ecff', '#fff3d9', 3.0, 1.75],
  15: ['#2f93ee', '#c2ecff', '#fff3d9', 3.0, 1.75], 18: ['#5a7bdc', '#ffbf8a', '#ffb877', 2.5, 1.5], 19.5: ['#3b3f93', '#f08fa0', '#ffa58c', 1.6, 1.4], 21: ['#0f1a50', '#34489a', '#a9c0ff', 1.15, 1.35], 24: ['#0c1440', '#2b3f86', '#9db8ff', 1.15, 1.35],
};
const SKK = Object.keys(SKY).map(Number).sort((a, b) => a - b);
function buildSky() {
  G.hemi = new THREE.HemisphereLight(0xcfe8ff, 0x9fb27a, 1.7); G.scene.add(G.hemi);
  const s = G.sun = new THREE.DirectionalLight(0xffffff, 3); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const c = s.shadow.camera; c.left = c.bottom = -48; c.right = c.top = 48; c.near = 10; c.far = 260; s.shadow.bias = -.0006; s.shadow.normalBias = .06; G.scene.add(s, s.target);
  G.scene.fog = new THREE.Fog(0xc2ecff, 90, 330);
  G.skyU = { top: { value: C('#2f93ee') }, hor: { value: C('#c2ecff') }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: C('#fff') }, night: { value: 0 }, uTime: U.uTime, zone: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: G.skyU,
    vertexShader: 'varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD; uniform vec3 top,hor,sun,sunC; uniform float night,uTime,zone; float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      void main(){vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(hor,top,pow(y,.55)); float s=dot(d,sun); c+=sunC*(smoothstep(.9975,.9985,s)*.9+pow(max(s,0.),40.)*.22)*(1.-zone);
        vec3 q=floor(d*130.); float st=step(.9965,h3(q))*smoothstep(.05,.3,d.y+zone); c+=st*night*(.6+.4*sin(uTime*2.+h3(q+3.)*40.)); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  m.renderOrder = -10; m.frustumCulled = false; G.sky = m; G.scene.add(m);
  // Puffy clouds
  const b = new Build(); b.ball(3, 1, '#fff', 0, 0, 0, { sy: .7 }).ball(2.3, 1, '#fff', 3, -.3, .4, { sy: .7 }).ball(2.1, 1, '#fff', -2.9, -.4, -.3, { sy: .7 }).ball(1.6, 1, '#fff', 1, .9, -1, { sy: .8 });
  G.cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: .8, fog: false }); const cl = G.clouds = new THREE.InstancedMesh(b.geo(), G.cloudMat, 26), r = rng(5), M = new THREE.Matrix4();
  G.cloudD = []; for (let i = 0; i < 26; i++) G.cloudD.push({ x: r() * 640 - 320, y: 62 + r() * 38, z: r() * 640 - 320, s: 1.6 + r() * 2.6, a: r() * 6 });
  cl.frustumCulled = false; G.island.add(cl);
}
const _c1 = { a: null };
G.hour = 9;
G.updateSky = dt => {
  const S = G.save.set; let h = G.hour;
  if (G.forceHour != null) h = G.forceHour; else if (S.time === 'day') h = 10; else if (S.time === 'sunset') h = 18.3; else if (S.time === 'night') h = 22.5; else G.hour = (G.hour + dt * (G.hour > 21 || G.hour < 5 ? .075 : .036)) % 24; // a day is about 10 minutes
  G.showHour = G.showHour == null ? h : G.showHour + clamp(((h - G.showHour + 36) % 24) - 12, -6 * dt, 6 * dt); h = G.showHour = (G.showHour + 24) % 24;
  let i = 0; while (i < SKK.length - 2 && SKK[i + 1] <= h) i++; const A = SKY[SKK[i]], B = SKY[SKK[i + 1]], k = clamp((h - SKK[i]) / (SKK[i + 1] - SKK[i]), 0, 1), u = G.skyU;
  const t = _c1.a || (_c1.a = new THREE.Color());
  u.top.value.set(A[0]).lerp(t.set(B[0]), k); u.hor.value.set(A[1]).lerp(t.set(B[1]), k); u.sunC.value.set(A[2]).lerp(t.set(B[2]), k);
  const night = G.night = 1 - sstep(4.5, 6.5, h) + sstep(19, 20.5, h); u.night.value = night;
  const a = (h - 6) / 12 * Math.PI, day = h > 5.6 && h < 19.8, aa = day ? a : ((h + 24 - 19) % 24) / 11 * Math.PI, sy = Math.max(.32, Math.sin(clamp(aa, .12, Math.PI - .12)));
  u.sun.value.set(Math.cos(aa) * .8, sy, .45).normalize();
  if (G.inZone) { const Z = G.zoneLook || {}; u.top.value.set(Z.top || '#141a5e'); u.hor.value.set(Z.hor || '#3f4fd0'); u.night.value = Z.stars ?? 1; u.zone.value = 1; G.sun.color.set(Z.sun || '#ffffff'); G.sun.intensity = Z.power || 2.4; G.hemi.intensity = Z.amb || 2.0; u.sun.value.set(.4, .8, .5).normalize(); }
  else { u.zone.value = 0; G.sun.color.copy(u.sunC.value); G.sun.intensity = lerp(A[3], B[3], k); G.hemi.intensity = lerp(A[4], B[4], k); }
  G.hemi.color.copy(u.top.value).lerp(t.set('#ffffff'), .55); G.scene.fog.color.copy(u.hor.value);
  if (G.inZone) { const F = G.zoneLook?.fog; G.scene.fog.near = F ? F[0] : 60; G.scene.fog.far = F ? F[1] : 200; } else { G.scene.fog.near = 90; G.scene.fog.far = 340; }
  const W = G.water.material.uniforms; W.uFog.value.copy(u.hor.value); W.uLight.value = lerp(1, .5, night);
  G.cloudMat.emissiveIntensity = lerp(.8, .1, night);
  const f = G.focus; G.sun.position.copy(f).addScaledVector(u.sun.value, 120); const sn = 96 / 2048; G.sun.target.position.set(Math.round(f.x / sn) * sn, f.y, Math.round(f.z / sn) * sn); G.sun.position.copy(G.sun.target.position).addScaledVector(u.sun.value, 120);
  G.sky.position.copy(G.cam.position);
  const M = G._m || (G._m = new THREE.Matrix4()), q = G._q || (G._q = new THREE.Quaternion()), v = G._v || (G._v = new THREE.Vector3()), sc = G._s || (G._s = new THREE.Vector3()), up = G._up || (G._up = new THREE.Vector3(0, 1, 0));
  G.cloudD.forEach((c, n) => { c.x += dt * 1.2; if (c.x > 330) c.x = -330; M.compose(v.set(c.x, c.y, c.z), q.setFromAxisAngle(up, c.a), sc.set(c.s, c.s * .8, c.s)); G.clouds.setMatrixAt(n, M); }); G.clouds.instanceMatrix.needsUpdate = true;
};

// ---------- Things you bump into or stand on ----------
// Round ones {x,z,r,y0,y1} and boxes {x,z,hx,hz,a,y0,y1}. A grid keeps lookups quick.
const colGrid = new Map(), CG = 10;
G.addCol = c => { const R = c.r || Math.hypot(c.hx, c.hz); c.cells = []; for (let i = Math.floor((c.x - R) / CG); i <= Math.floor((c.x + R) / CG); i++) for (let j = Math.floor((c.z - R) / CG); j <= Math.floor((c.z + R) / CG); j++) { const k = i + ',' + j; if (!colGrid.has(k)) colGrid.set(k, new Set()); colGrid.get(k).add(c); c.cells.push(k); } return c; };
G.delCol = c => c.cells?.forEach(k => colGrid.get(k)?.delete(c));
const nearCols = (x, z) => colGrid.get(Math.floor(x / CG) + ',' + Math.floor(z / CG)) || [];
const _l = [0, 0];
function toLocal(c, x, z) { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.a || 0), k = Math.cos(c.a || 0); _l[0] = dx * k - dz * s; _l[1] = dx * s + dz * k; return _l; }
// Push a round body out of anything solid at its height. Returns true if it bumped.
G.collide = (p, r, y, top = 1.5, skip) => {
  let hit = false;
  for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) {
    if ((gx || gz) && r < 1) continue;
    for (const c of nearCols(p.x + gx * r, p.z + gz * r)) {
      if (c === skip || c.owner && c.owner === skip || y + .45 > c.y1 || y + top < c.y0) continue;
      if (c.r) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { const k = d || 1; p.x = c.x + dx / k * m; p.z = c.z + dz / k * m; hit = c; } }
      else { const [lx, lz] = toLocal(c, p.x, p.z), ox = c.hx + r - Math.abs(lx), oz = c.hz + r - Math.abs(lz); if (ox > 0 && oz > 0) { let nx = lx, nz = lz; if (ox < oz) nx = Math.sign(lx || 1) * (c.hx + r); else nz = Math.sign(lz || 1) * (c.hz + r); const s = Math.sin(c.a || 0), k = Math.cos(c.a || 0); p.x = c.x + nx * k + nz * s; p.z = c.z - nx * s + nz * k; hit = c; } }
    }
  }
  return hit;
};
// Highest thing to stand on at this spot, not above your feet.
G.floorAt = (x, z, y) => {
  if (G.inZone) return G.zoneFloor(x, z, y);
  let h = heightAt(x, z);
  for (const c of nearCols(x, z)) { if (c.nostand || c.y1 > y + .5 || c.y1 < h) continue; if (c.r ? Math.hypot(x - c.x, z - c.z) < c.r + .1 : (toLocal(c, x, z), Math.abs(_l[0]) < c.hx + .1 && Math.abs(_l[1]) < c.hz + .1)) h = c.y1; }
  return h;
};

// ---------- Plants and rocks ----------
function buildPlants() {
  const r = rng(11), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sv = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
  const kinds = {
    oak: b => b.cyl(.28, .42, 2.6, 7, '#8a5a3a', 0, 1.3, 0).ball(1.75, 1, '#4fae45', 0, 3.7, 0, { jitter: .12 }).ball(1.25, 1, '#63c04c', 1.15, 3.1, .4, { jitter: .12 }).ball(1.2, 1, '#47a341', -1.05, 3.25, -.35, { jitter: .12 }).ball(1.05, 1, '#74cc55', .1, 4.85, .2, { jitter: .12 }),
    pine: b => b.cyl(.22, .36, 1.8, 6, '#7a4f35', 0, .9, 0).cone(2, 2.7, 7, '#2f8a55', 0, 2.7, 0, { jitter: .1 }).cone(1.6, 2.4, 7, '#38995c', 0, 4.2, 0, { jitter: .1, ry: .4 }).cone(1.1, 2.1, 7, '#46ab66', 0, 5.6, 0, { jitter: .1, ry: .9 }),
    snowpine: b => b.cyl(.22, .36, 1.6, 6, '#7a4f35', 0, .8, 0).cone(1.9, 2.4, 7, '#4a8f7c', 0, 2.5, 0).cone(1.5, 1.2, 7, '#ffffff', 0, 3.25, 0).cone(1.45, 2, 7, '#56a08b', 0, 4.2, 0, { ry: .4 }).cone(1.05, 1.5, 7, '#ffffff', 0, 4.95, 0, { ry: .4 }),
    palm: b => { let x = 0, y = 0; for (let i = 0; i < 6; i++) { b.cyl(.2 - i * .012, .25 - i * .012, .95, 6, i % 2 ? '#b98a57' : '#a87a4b', x, y + .45, 0, { rz: -.05 * i }); x += .05 * i * .95; y += .88; } for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, c = Math.cos(a), s = Math.sin(a); b.box(1.5, .07, .55, '#3fae5a', x + c * .75, y + .22, s * .75, { ry: -a, rz: .12, order: 'YXZ', jitter: .1 }); b.box(1.3, .06, .42, '#55c267', x + c * 1.95, y + .02, s * 1.95, { ry: -a, rz: -.42, order: 'YXZ', jitter: .1 }); } b.ball(.2, 1, '#7a4a2a', x + .2, y, .2).ball(.2, 1, '#7a4a2a', x - .15, y, -.2); return b; },
    cactus: b => b.rbox(.7, 3, .7, .3, '#4f9d5b', 0, 1.5, 0).rbox(.45, .45, 1, .2, '#4f9d5b', 0, 1.5, .6).rbox(.45, 1.2, .45, .2, '#5aab66', 0, 2, 1).rbox(.45, .45, .9, .2, '#4f9d5b', 0, 1.1, -.55).rbox(.45, 1, .45, .2, '#5aab66', 0, 1.5, -.9).ball(.18, 0, '#ff7fb0', 0, 3.1, 0),
    rock: b => b.ball(1, 0, '#9aa3b3', 0, .35, 0, { sy: .75, jitter: .15 }).ball(.6, 0, '#aeb6c4', .8, .2, .4, { sy: .8, jitter: .15 }),
    redrock: b => b.ball(1, 0, '#d17a4c', 0, .35, 0, { sy: .75, jitter: .15 }).ball(.6, 0, '#e08e5b', .8, .2, .4, { sy: .8, jitter: .15 }),
    bush: b => b.ball(.7, 1, '#58b34b', 0, .4, 0, { sy: .8, jitter: .15 }).ball(.5, 1, '#6cc556', .6, .3, .2, { jitter: .15 }).ball(.45, 1, '#4ca544', -.5, .3, -.1, { jitter: .15 }),
  };
  const spots = Object.fromEntries(Object.keys(kinds).map(k => [k, []])), used = [];
  const clear = (x, z, m) => {
    if (roadDist(x, z) < ROADW + m || Math.hypot(x, z + 16) < 24 || (Math.abs(x + 14) < 13 && Math.abs(z - 34) < 12) || Math.hypot(x - 6, z - 48) < 8 || Math.hypot(x + 88, z + 22) < 11 || Math.hypot(x - 12, z + 96) < 9 || Math.hypot(x - 30, z - 40) < 15 || Math.hypot(x - PLACES.cave.x, z - PLACES.cave.z) < 10 || Math.hypot(x - PLACES.treetop.x, z - PLACES.treetop.z) < 18) return false;
    return !used.some(u => (u[0] - x) ** 2 + (u[1] - z) ** 2 < u[2] * u[2]);
  };
  const slope = (x, z) => Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2;
  const put = (k, x, z, s, gap) => { const gone = inStore(x, z, 3) || inStore(x, z + 7, 3) || inTower(x, z, 2.5) || inTower(x, z - 4, 1); spots[k].push([x, gone ? -90 : heightAt(x, z) - .08, z, s, r() * 6.28]); used.push([x, z, gap]); if (gone) return; const T = { oak: [.45, 4.5], pine: [.42, 5], snowpine: [.42, 5], palm: [.32, 5], cactus: [.42, 3], rock: [1, 1], redrock: [1, 1] }[k]; if (T) G.addCol({ x, z, r: T[0] * s, y0: -9, y1: heightAt(x, z) + T[1] * s, nostand: k !== 'rock' && k !== 'redrock', tree: k }); };
  for (let n = 0; n < 5200; n++) {
    const x = (r() - .5) * 290, z = (r() - .5) * 290, h = heightAt(x, z); if (h < 1 || slope(x, z) > .62) continue; const s = .8 + r() * .55;
    const wood = Math.hypot(x + 86, z + 20), can = Math.hypot(x - 96, z - 10), beach = Math.hypot(x + 62, z - 86), pk = Math.hypot(x - 12, z + 96), w = r();
    if (wood < 48) { if (clear(x, z, 2.5) && w < .45) put(w < .24 ? 'pine' : 'oak', x, z, s * 1.12, 4.6); }
    else if (can < 46) { if (clear(x, z, 3)) { if (w < .1) put('cactus', x, z, s, 6); else if (w < .2) put('redrock', x, z, s * 1.3, 6); } }
    else if (beach < 50 && h < 3.2) { if (clear(x, z, 2.5) && w < .12) put('palm', x, z, s, 6.5); }
    else if (pk < 56) { if (clear(x, z, 3) && w < .2) put(h > 13 ? 'snowpine' : 'pine', x, z, s, 5); else if (w > .95 && clear(x, z, 3)) put('rock', x, z, s, 5); }
    else if (h > 1.9 && clear(x, z, 3)) { if (w < .035) put('oak', x, z, s, 8.5); else if (w < .07) put('bush', x, z, s, 4); else if (w < .08) put('rock', x, z, s * .8, 6); }
    else if (h < 1.9 && w < .03 && clear(x, z, 3)) put('palm', x, z, s, 8);
  }
  for (const k in kinds) {
    const b = new Build(); kinds[k](b); const L = spots[k]; if (!L.length) continue;
    const m = new THREE.InstancedMesh(b.geo(), /rock/.test(k) ? G.mats.see : G.mats.leaf, L.length); m.castShadow = m.receiveShadow = true;
    L.forEach((p, i) => { m.setMatrixAt(i, M.compose(v.set(p[0], p[1], p[2]), q.setFromAxisAngle(up, p[4]), sv.setScalar(p[3]))); const t = .9 + r() * .2; m.setColorAt(i, col.setRGB(t, t, t * .97)); });
    m.computeBoundingSphere(); G.island.add(m); if (k === 'bush') G.bushes = m;
  }
  // Grass and flowers. Small, so they are drawn in patches that hide when far away.
  const gb = new Build(); const blade = (x, z, a, h, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.06, 0, 0, .06, 0, 0, .05, h, .06], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.userData.smooth = true; gb.add(g, c, x, 0, z, { ry: a }); };
  for (let i = 0; i < 9; i++) blade((r() - .5) * .6, (r() - .5) * .6, r() * 6, .3 + r() * .35, i % 3 ? '#7ccc4e' : '#a2de62');
  const grassG = gb.geo();
  const flower = c => { const f = new Build(); for (let i = 0; i < 3; i++) { const x = (i - 1) * .3, z = (i % 2) * .25, h = .4 + i * .08; f.box(.04, h, .04, '#4d9c45', x, h / 2, z); for (let p = 0; p < 5; p++) f.box(.13, .05, .1, c, x + Math.cos(p * 1.257) * .1, h, z + Math.sin(p * 1.257) * .1, { ry: -p * 1.257 }); f.box(.09, .08, .09, '#ffd84a', x, h + .02, z); } return f.geo(); };
  const flowers = ['#ff6f91', '#ffffff', '#8f7bff', '#ff9f43'].map(flower), patches = new Map();
  G.patches = [];
  const drop = (geo, key, x, z, s) => { if (nearHouse(x, z, .5) || inTower(x, z - 3.6)) { r(); return; } const cx = Math.floor(x / 34), cz = Math.floor(z / 34), k = key + cx + '_' + cz; if (!patches.has(k)) patches.set(k, { geo, cx, cz, L: [] }); patches.get(k).L.push([x, heightAt(x, z) - .02, z, s, r() * 6.28]); };
  for (let n = 0; n < 15000; n++) {
    const x = (r() - .5) * 270, z = (r() - .5) * 270, h = heightAt(x, z); if (h < 2.1 || h > 13 || roadDist(x, z) < ROADW + .6 || slope(x, z) > .5) continue;
    if (Math.hypot(x - 96, z - 10) < 50 || Math.hypot(x, z + 16) < 15 || (Math.abs(x + 14) < 6.5 && Math.abs(z - 34) < 6)) continue;
    const f = noise(x * .06 + 3, z * .06 + 3); drop(grassG, 'g', x, z, .8 + r() * .8); if (f > .56 && r() < .5) { const c = Math.floor(noise(x * .03, z * .03) * 7) % 4; drop(flowers[c], 'f' + c, x + .5, z + .4, .9 + r() * .5); }
  }
  for (const p of patches.values()) { const m = new THREE.InstancedMesh(p.geo, G.mats.grass, p.L.length); p.L.forEach((a, i) => m.setMatrixAt(i, M.compose(v.set(a[0], a[1], a[2]), q.setFromAxisAngle(up, a[4]), sv.setScalar(a[3])))); m.receiveShadow = false; m.computeBoundingSphere(); m.userData.c = [(p.cx + .5) * 34, (p.cz + .5) * 34]; G.island.add(m); G.patches.push(m); }
}
// Takes the bushes, grass and flowers away from a round spot, so something can stand there.
G.mow = (x, z, r) => { const M = new THREE.Matrix4(); for (const m of [G.bushes, ...G.patches]) { let n = 0; for (let i = 0; m && i < m.count; i++) { m.getMatrixAt(i, M); const e = M.elements; if (Math.hypot(e[12] - x, e[14] - z) < r) { e[13] = -90; m.setMatrixAt(i, M); n++; } } if (n) m.instanceMatrix.needsUpdate = true; } };
G.updatePatches = () => { const f = G.focus; for (const m of G.patches) m.visible = Math.hypot(m.userData.c[0] - f.x, m.userData.c[1] - f.z) < (G.lowGfx ? 45 : 85); };

G.buildWorld = () => { G.island = new THREE.Group(); G.scene.add(G.island); buildHeights(); buildSky(); buildLand(); buildWater(); buildPlants(); };
// Color floods back into an area. k 0 = faded, 1 = fully awake.
G.wake = (i, k) => { U.uReg.value[i].w = k >= 1 ? 9999 : k * (REGIONS[i].r + 8); };
G.regionAt = (x, z) => { let b = null, bd = 1e9; REGIONS.forEach((r, i) => { const d = Math.hypot(x - r.x, z - r.z) / r.r; if (d < 1 && d < bd) { bd = d; b = i; } }); return b; };
