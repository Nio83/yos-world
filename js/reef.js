// Underwater Coral Reef: a bright lagoon off Static Beach. Dive from the little dock, swim and walk the sand, and find pearls, clams, relics and a hidden wreck treasure.
'use strict';
(() => {
  const RX = -6000, RY = 18, RAD = 44, TAU = Math.PI * 2;
  const PEARLS = [[-8, 2.2, 10], [12, 1.4, 8], [-16, 3.4, -2], [6, 1.1, -6], [18, 2.8, -10], [-4, 4.2, -14], [10, 1.6, 16], [-20, 2, 6]];
  const CLAMS = [[-11, 4], [14, 2], [-6, -18], [20, -14]];
  const CHESTS = [[-18, -12, .4], [16, 10, -.7]];
  const STARS = [[-3, 12], [9, -2], [-14, -8], [4, -20], [22, 4]];
  const RELICS = [['anchor', -22, 0], ['spyglass', 7, 14], ['compass', -2, -22]];
  const CHIMES = [[-9, -6], [14, 8], [-16, 16]];
  const WRECK = { x: 8, z: -16, a: -.55 };
  const FINDS = PEARLS.length + CLAMS.length + CHESTS.length + STARS.length + RELICS.length + CHIMES.length + 1;
  const freshReef = () => ({ pearls: [], clams: [], chests: [], stars: [], relics: [], chimes: [], secret: 0, seen: 0 });
  const data = () => {
    const S = G.save, R = S.reef && typeof S.reef === 'object' ? S.reef : (S.reef = freshReef());
    for (const k of ['pearls', 'clams', 'chests', 'stars', 'relics', 'chimes']) if (!Array.isArray(R[k])) R[k] = [];
    if (R.secret == null) R.secret = 0; if (R.seen == null) R.seen = 0; return R;
  };
  const foundN = () => { const R = data(); return R.pearls.length + R.clams.length + R.chests.length + R.stars.length + R.relics.length + R.chimes.length + (R.secret ? 1 : 0); };
  const reefH = (x, z) => {
    const d = Math.hypot(x, z), bowl = sstep(RAD - 2, RAD + 8, d) * 10;
    return .35 + fbm(x * .07 + 12, z * .07 + 40, 3) * 1.6 + Math.sin(x * .11) * .25 + bowl + (d < 8 ? .15 : 0);
  };
  const CAUSTIC = `float caus(vec2 q,float t){ vec2 p=mod(q*.55,6.2831)-250., i=p; float c=1.; for(int n=0;n<3;n++){ float tt=t*(1.-(3.5/float(n+1))); i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x)); c+=1./length(vec2(p.x/(sin(i.x+tt)/.005),p.y/(cos(i.y+tt)/.005))); } c=1.17-pow(c/3.,1.4); return pow(abs(c),8.); }`;
  const reefMat = sway => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: sway ? THREE.DoubleSide : THREE.FrontSide });
    m.onBeforeCompile = s => {
      s.uniforms.uTime = U.uTime;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP; uniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
  vec4 rp=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    rp=instanceMatrix*rp;
  #endif
  rp=modelMatrix*rp;
  ${sway ? 'float sk=position.y*.14; transformed.x+=sin(uTime*1.15+rp.x*.4+position.y*.7)*sk; transformed.z+=cos(uTime*.95+rp.z*.5+position.y*.6)*sk*.7;' : ''}
  vRP=rp.xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP; uniform float uTime;\n' + CAUSTIC).replace('#include <opaque_fragment>', 'float ck=smoothstep(1.,16.,vRP.y); if(ck>.01) outgoingLight+=diffuseColor.rgb*caus(vRP.xz+6000.,uTime*.6)*ck*1.15;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'reef' + !!sway; return m;
  };
  const bubble = (x, y, z, n = 6) => G.puff(x, y, z, [0xffffff, 0xbdf0ff, 0x7ff5ff], n, { s: .7, up: 2.6, g: -1.2, l: 1.5, k: .85 });
  const wx = x => RX + x;

  function buildReef() {
    const D = G.reefW = { g: new THREE.Group(), cols: [], things: [], schools: [], ticks: [], turtles: [], clams: [], chests: [], chimes: [] };
    const g = D.g, r = rng(919), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    const solid = reefMat(false), sway = reefMat(true), low = !!G.lowGfx; g.position.x = RX; G.scene.add(g); D.solid = solid;
    const mesh = (fn, x = 0, y = 0, z = 0, ry = 0, to = g, mat = solid) => { const b = new Build(); fn(b); const m = b.mesh(mat); m.position.set(x, y, z); m.rotation.y = ry; to.add(m); return m; };

    { const x0 = -52, z0 = -52, nx = low ? 27 : 41, nz = nx, st = 104 / (nx - 1), P = [], C = [], I = [], c = new THREE.Color(), sa = new THREE.Color('#f6e2a8'), sd = new THREE.Color('#3ec7c0'), ro = new THREE.Color('#7ec8b8');
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = x0 + i * st, z = z0 + j * st, y = reefH(x, z), d = Math.hypot(x, z); P.push(x, y, z);
        c.copy(sa).lerp(sd, sstep(18, 40, d)).lerp(ro, sstep(36, 50, d)).multiplyScalar(.9 + hash2(i, j) * .16); C.push(c.r, c.g, c.b);
        if (i && j) { const a = j * nx + i; I.push(a - nx - 1, a - 1, a - nx, a - nx, a - 1, a); }
      }
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); f.setIndex(I); f.computeVertexNormals();
      const m = new THREE.Mesh(f, solid); m.receiveShadow = true; g.add(m);
    }

    const top = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uFar: { value: new THREE.Color('#2ec4d4') } },
      vertexShader: 'varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `varying vec3 vP; uniform float uTime; uniform vec3 uFar; ${CAUSTIC} void main(){ float c=caus(vP.xz*.55+3300.,uTime*.65), d=distance(vP,cameraPosition); vec3 k=vec3(.42,.88,.92)+c*vec3(.75,.58,.4); gl_FragColor=vec4(mix(k,uFar,smoothstep(14.,72.,d)),1.);
#include <colorspace_fragment>
}`
    }));
    top.rotation.x = -Math.PI / 2; top.position.y = RY; g.add(top); D.top = top;

    const beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: 'varying vec2 vU; varying float vI; uniform float uTime; void main(){ vU=uv; vec3 p=position; vI=modelMatrix[3].x; p.x+=(1.-uv.y)*sin(uTime*.28+vI)*2.2; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: 'varying vec2 vU; varying float vI; uniform float uTime; void main(){ float a=sin(vU.x*3.1416); a*=a*vU.y*(.55+.45*sin(uTime*.7+vI*3.)); gl_FragColor=vec4(.7,.95,1.,a*.2); }' });
    for (let i = 0; i < (low ? 5 : 9); i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4 + r() * 3.2, 16), beam); const a = r() * TAU, d = r() * 20; m.position.set(Math.cos(a) * d, 10, Math.sin(a) * d); m.rotation.set(0, r() * 3, .16); g.add(m); }

    const many = (fn, n, place, mat = solid, shadow = false) => {
      const b = new Build(); fn(b); const m = new THREE.InstancedMesh(b.geo(), mat, n); let k = 0;
      for (let t = 0; t < n * 28 && k < n; t++) { const p = place(t); if (!p) continue; const [x, z, s, dy = 0] = p; m.setMatrixAt(k++, M.compose(v.set(x, reefH(x, z) - .08 + dy, z), q.setFromEuler(e.set(0, r() * TAU, 0)), s3.setScalar(s))); }
      m.count = k; m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); return m;
    };
    const clear = (x, z) => Math.hypot(x, z) < RAD - 3 && Math.hypot(x - WRECK.x, z - WRECK.z) > 8 && Math.hypot(x, z - 18) > 5 && CLAMS.every(c => Math.hypot(c[0] - x, c[1] - z) > 2.4);
    const scatter = (rad, lo = 0) => () => { const a = r() * TAU, d = lo + Math.sqrt(r()) * (rad - lo), x = Math.cos(a) * d, z = Math.sin(a) * d; return clear(x, z) ? [x, z, .7 + r() * .85] : null; };
    const kelp = b => { for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) b.box(.32 - i * .018, .7, .04, i % 2 ? '#2f9e5a' : '#3fbf6c', Math.cos(k * 2.1) * .32, .35 + i * .68, Math.sin(k * 2.1) * .32, { ry: k * 1.1 + i * .25 }); };
    many(kelp, low ? 22 : 38, () => { const c = [[-22, 4], [24, -8], [-12, -24], [-20, -10]][Math.floor(r() * 4)], a = r() * TAU, d = r() * 5.2, x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d; return clear(x, z) && Math.hypot(x, z - 14) > 8 ? [x, z, .75 + r() * .55] : null; }, sway);
    [[-22, 4], [24, -8], [-12, -24], [-20, -10]].forEach(([x, z]) => D.cols.push({ x, z, r: 2.8, y0: -1, y1: 7.2 }));
    const branch = c => b => { const f = (x, y, z, h, a, t, n) => { b.cyl(.07 * n, .1 * n, h, 6, c, x + Math.sin(a) * Math.sin(t) * h / 2, y + Math.cos(t) * h / 2, z + Math.cos(a) * Math.sin(t) * h / 2, { ry: a, rx: t, order: 'YXZ' }); const nx = x + Math.sin(a) * Math.sin(t) * h, ny = y + Math.cos(t) * h, nz = z + Math.cos(a) * Math.sin(t) * h; if (n > 1) for (let i = 0; i < 3; i++) f(nx, ny, nz, h * .7, a + i * 2.1, t * .5 + .55, n - 1); else b.ball(.1, 0, '#ffffff', nx, ny, nz); }; f(0, 0, 0, .72, 0, 0, 3); };
    many(branch('#ff6f91'), low ? 8 : 14, scatter(28, 6), solid, true); many(branch('#ff9a3d'), low ? 7 : 12, scatter(30, 6), solid, true); many(branch('#a66bff'), low ? 6 : 11, scatter(32, 8), solid, true); many(branch('#2fc7b5'), low ? 6 : 10, scatter(26, 5), solid, true);
    many(b => { for (let i = 0; i < 5; i++) b.cyl(.15, .19, .55 + (i % 3) * .32, 8, '#ffd84a', Math.cos(i * 1.26) * .28, .28 + (i % 3) * .16, Math.sin(i * 1.26) * .28); }, low ? 8 : 13, scatter(28, 5), solid, true);
    many(b => b.ball(.7, 2, '#ff8fc0', 0, .32, 0, { sy: .72, jitter: .25 }), low ? 7 : 11, scatter(30, 6), solid, true);
    many(b => b.ball(1.15, 0, '#8aa0b8', 0, .35, 0, { sy: .75, jitter: .2 }).ball(.7, 0, '#9bb0c4', 1, .18, .4, { jitter: .2 }), low ? 10 : 16, () => { const a = r() * TAU, d = 30 + r() * 10; return [Math.cos(a) * d, Math.sin(a) * d, .7 + r() * 1.1]; }, solid, true);
    many(b => { for (let i = 0; i < 5; i++) b.cone(.08, .3, 4, '#ff8a5a', Math.sin(i * 1.257) * .14, .04, Math.cos(i * 1.257) * .14, { rx: Math.PI / 2, ry: i * 1.257, order: 'YXZ' }); }, 10, scatter(26), solid);

    // bubble vents
    const VENTS = [[-5, 6], [13, -8], [-16, 10], [3, -4]];
    VENTS.forEach(([x, z]) => mesh(b => { for (let i = 0; i < 6; i++) b.ball(.28, 0, '#b8d4dd', Math.cos(i * .9) * .7, .08, Math.sin(i * .9) * .7, { jitter: .2 }); }, x, reefH(x, z), z));
    D.vents = VENTS;

    // sunken wooden pirate ship, with a hole in the hull so Yo can swim inside
    {
      const y = reefH(WRECK.x, WRECK.z) - .55, s = new THREE.Group(); s.position.set(WRECK.x, y, WRECK.z); s.rotation.set(.08, WRECK.a, .14); g.add(s); D.ship = s;
      mesh(b => {
        const wood = ['#8a5a3a', '#9d6a45', '#7a4a2a', '#a87a4b'];
        for (let l = 0; l < 5; l++) {
          const w = 1.7 + l * .38, L = 6.4 + l * .5;
          for (let i = 0; i < 10; i++) {
            const x = -L + (i + .5) * L * 2 / 10, tp = Math.abs(i - 4.5) / 4.5, zz = w * (1 - tp ** 3 * .75);
            for (const q of [-1, 1]) {
              if (q > 0 && l > 0 && l < 4 && (i === 4 || i === 5)) continue;
              b.box(L * 2 / 10 - .06, .72, .46, wood[l % 4], x, .38 + l * .74, q * zz, { ry: q * (i - 4.5) * -.05 });
            }
          }
        }
        b.box(12.4, .18, 4.4, '#c98d5b', 0, 2.85, 0).box(11.2, .16, 2.2, '#a9713f', 0, .18, 0);
        b.cyl(.16, .22, 7.4, 8, '#6a4228', .6, 6.2, 0, { rz: .12 }).box(.12, .12, 4.6, '#6a4228', .4, 7.6, 0);
        b.box(.08, 3.1, 4.1, '#f3e6c4', .55, 6.05, 0, { rz: .12 }).box(.1, .7, 1.3, '#e8313a', .5, 6.15, 0, { rz: .12 });
        b.cyl(.12, .16, 3.6, 7, '#6a4228', 7.4, 4.4, 0, { rz: -1.05 });
        b.rbox(2.5, 1.9, 3, .1, '#7a4a2a', -5.1, 3.85, 0).box(.1, .7, .7, '#ffe9a0', -3.82, 4.05, .65).box(.1, .7, .7, '#ffe9a0', -3.82, 4.05, -.65);
        b.cyl(.18, .22, 1.1, 8, '#4a5068', 5.6, 3.4, 1.4, { rz: 1.2 });
      }, 0, 0, 0, 0, s);
      const ca = Math.cos(WRECK.a), sa = Math.sin(WRECK.a), put = (lx, lz, rad, y0, y1) => D.cols.push({ x: WRECK.x + lx * ca + lz * sa, z: WRECK.z - lx * sa + lz * ca, r: rad, y0, y1 });
      put(-5.2, 0, 2.1, y - 1, y + 5.2); put(5.4, 0, 1.8, y - 1, y + 3.4); put(0, -2.5, 2.4, y - 1, y + 3.6); put(-1.6, 2.4, 1.7, y - 1, y + 3.2); put(2.4, 2.3, 1.5, y - 1, y + 3);
      D.deckY = y;
    }

    const chestAt = (x, z, ry, id, secret) => {
      const y = secret ? D.deckY + .2 : reefH(x, z), c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; g.add(c);
      mesh(b => b.rbox(1.7, .8, 1.1, .06, '#8a5a3a', 0, .4, 0).box(1.74, .12, 1.14, '#ffc21f', 0, .2, 0).box(.3, .36, .1, '#ffc21f', 0, .62, .56).box(1.4, .1, .8, '#ffd23f', 0, .8, 0), 0, 0, 0, 0, c);
      const lid = new THREE.Group(); lid.position.set(0, .8, -.55); c.add(lid);
      mesh(b => b.cyl(.55, .55, 1.7, 12, '#9d6a45', 0, 0, .55, { rz: Math.PI / 2, sx: .7 }).box(.2, .1, 1.14, '#ffc21f', -.6, .38, .55).box(.2, .1, 1.14, '#ffc21f', .6, .38, .55), 0, 0, 0, 0, lid);
      const o = { id, x, z, y, lid, open: false, secret }; D.chests.push(o);
      D.things.push({
        x: wx(x), z, get y() { return o.y; }, r: secret ? 3.4 : 4.2, label: secret ? 'Secret' : 'Open', icon: 'gift',
        act() { openChest(o); }
      });
      return o;
    };
    CHESTS.forEach((c, i) => chestAt(c[0], c[1], c[2], i, false));
    { const ca = Math.cos(WRECK.a), sa = Math.sin(WRECK.a), lx = -.4, lz = .15; chestAt(WRECK.x + lx * ca + lz * sa, WRECK.z - lx * sa + lz * ca, WRECK.a, 'secret', true); }

    CLAMS.forEach((c, i) => {
      const y = reefH(c[0], c[1]), g0 = new THREE.Group(); g0.position.set(c[0], y, c[1]); g0.rotation.y = i * 1.1; g.add(g0);
      mesh(b => b.ball(1.15, 2, '#f3d6ea', 0, .28, 0, { sy: .38, sz: 1.15 }).ball(.9, 1, '#ffe9f6', 0, .18, 0, { sy: .22, sz: 1.05 }), 0, 0, 0, 0, g0);
      const lid = new THREE.Group(); lid.position.set(0, .32, -.7); g0.add(lid);
      mesh(b => b.ball(1.12, 2, '#ffd6ee', 0, .22, .7, { sy: .34, sz: 1.12 }).ball(.7, 1, '#fff6fb', 0, .12, .7, { sy: .18 }), 0, 0, 0, 0, lid);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(.28, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff4fb })); pearl.position.set(0, .42, .1); pearl.visible = false; g0.add(pearl);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb8e6, transparent: true, opacity: .18, depthWrite: false })); glow.position.y = .5; g0.add(glow);
      const o = { i, x: c[0], z: c[1], y, lid, pearl, glow, open: false }; D.clams.push(o);
      D.things.push({ x: wx(c[0]), z: c[1], get y() { return o.y; }, r: 3.8, get label() { return data().clams.includes(i) ? 'Look' : 'Open'; }, icon: 'gift', act() { openClam(o); } });
    });

    D.pearls = PEARLS.map(([x, h, z], i) => {
      const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.SphereGeometry(.32, 16, 10), new THREE.MeshBasicMaterial({ color: 0xfff4fb })), new THREE.Mesh(new THREE.SphereGeometry(.7, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb8e6, transparent: true, opacity: .24, depthWrite: false })));
      o.position.set(x, reefH(x, z) + h, z); g.add(o); return { o, i, x, z };
    });

    D.stars = STARS.map(([x, z], i) => {
      const o = new THREE.Group(), b = new Build(); for (let k = 0; k < 5; k++) b.cone(.16, .55, 4, i % 2 ? '#7ff5ff' : '#ffe27a', Math.sin(k * 1.257) * .28, .08, Math.cos(k * 1.257) * .28, { rx: Math.PI / 2, ry: k * 1.257, order: 'YXZ' }); b.ball(.16, 1, '#ffffff', 0, .1, 0);
      o.add(b.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))); o.position.set(x, reefH(x, z) + .12, z); g.add(o);
      D.things.push({ x: wx(x), z, get y() { return reefH(x, z); }, r: 2.8, get label() { return data().stars.includes(i) ? 'Glow' : 'Collect'; }, icon: 'star', act() { takeStar(i, o); } });
      return { o, i, x, z };
    });

    D.relics = RELICS.map(([id, x, z], i) => {
      const o = new THREE.Group();
      if (id === 'anchor') mesh(b => b.cyl(.08, .1, 1.4, 8, '#8a93a8', 0, .7, 0).box(1.1, .12, .18, '#8a93a8', 0, .2, 0).cyl(.22, .22, .12, 10, '#6a7388', 0, 1.4, 0), 0, 0, 0, .4, o);
      else if (id === 'spyglass') mesh(b => b.cyl(.1, .14, 1.1, 10, '#c9a15a', 0, .2, 0, { rz: 1.2 }).cyl(.16, .16, .18, 10, '#ffc21f', .5, .42, 0, { rz: 1.2 }), 0, 0, 0, .2, o);
      else mesh(b => b.cyl(.38, .38, .1, 16, '#d8c48a', 0, .12, 0).cyl(.08, .08, .14, 10, '#8a5a3a', 0, .2, 0).box(.04, .04, .28, '#e8313a', 0, .22, .08), 0, 0, 0, 0, o);
      o.position.set(x, reefH(x, z), z); g.add(o);
      D.things.push({ x: wx(x), z, get y() { return reefH(x, z); }, r: 3.2, get label() { return data().relics.includes(i) ? 'Look' : 'Take'; }, icon: 'hand', act() { takeRelic(i, o, id); } });
      return { o, i, x, z, id };
    });

    CHIMES.forEach(([x, z], i) => {
      const y = reefH(x, z), o = new THREE.Group(); o.position.set(x, y, z); g.add(o);
      mesh(b => b.cyl(.06, .08, 1.6, 7, '#7ad0c8', 0, .8, 0), 0, 0, 0, 0, o);
      const bells = [0, 1, 2].map(k => { const m = mesh(b => b.cyl(.12, .18, .28, 8, ['#ff8fc0', '#ffd84a', '#7ff5ff'][k], 0, 0, 0), Math.cos(k * 2.1) * .28, 1.35 - k * .18, Math.sin(k * 2.1) * .28, 0, o, new THREE.MeshBasicMaterial({ vertexColors: true })); return m; });
      const c = { i, x, z, y, bells, t: 0 }; D.chimes.push(c);
      D.things.push({ x: wx(x), z, get y() { return y; }, r: 3.2, label: 'Ring', icon: 'star', act() { ringChime(c); } });
    });

    const fishN = low ? 10 : 16;
    for (const [f, n, cx, cy, cz, R] of [[0, fishN, 0, 8, 4, 12], [1, fishN - 2, -10, 7, -4, 10], [2, fishN - 3, 12, 9, 2, 11], [3, fishN - 4, -4, 6, -12, 9], [4, fishN - 2, 6, 11, -8, 13]]) {
      const m = new THREE.InstancedMesh(G.makeFish(FISH[f]).children[0].geometry, solid, n); m.frustumCulled = false; g.add(m);
      D.schools.push({ m, n, cx, cy, cz, R, ph: f * 2.3, k: 0, p: Array.from({ length: n }, () => [(r() - .5) * 4, (r() - .5) * 2.2, (r() - .5) * 4, r() * 6]) });
    }

    const turtle = s => {
      const o = new THREE.Group(), b = new Build();
      b.ball(1, 2, '#3f9e5a', 0, .15, 0, { sy: .5, sz: 1.2 }).ball(.95, 1, '#f3e3a5', 0, -.05, 0, { sy: .35, sz: 1.2 }).ball(.36, 1, '#8fd17a', 0, .1, 1.45);
      b.ball(.09, 1, '#ffffff', -.2, .22, 1.66).ball(.055, 1, '#14161d', -.22, .22, 1.7).ball(.09, 1, '#ffffff', .2, .22, 1.66).ball(.055, 1, '#14161d', .22, .22, 1.7);
      o.add(b.mesh(solid)); o.f = [[-.85, .75, 1], [.85, .75, 1], [-.75, -.8, .65], [.75, -.8, .65]].map(([x, z, k]) => { const j = new THREE.Group(), q = new Build(); q.rbox(1.05 * k, .1, .5 * k, .05, '#8fd17a', Math.sign(x) * .45 * k, 0, -.12, { ry: Math.sign(x) * .45 }); j.position.set(x, 0, z); j.add(q.mesh(solid)); o.add(j); return j; });
      o.scale.setScalar(s); g.add(o); return o;
    };
    D.turtles = [turtle(1.35), turtle(1.05)];
    D.helmet = new THREE.Mesh(new THREE.SphereGeometry(.66, 16, 12), new THREE.MeshPhongMaterial({ color: 0xcdf4ff, transparent: true, opacity: .18, shininess: 140, depthWrite: false }));
    D.helmet.position.y = .06; D.helmet.visible = false; G.blip.g.add(D.helmet);
    D.lift = { x: 0, z: 20 };
    mesh(b => { b.cyl(.18, .22, 3.4, 8, '#ffc21f', 0, 1.7, 0); for (let i = 0; i < 8; i++) b.ball(.16, 1, i % 2 ? '#ffffff' : '#7ff5ff', Math.cos(i * .8) * .7, .4 + i * .35, Math.sin(i * .8) * .7); }, 0, reefH(0, 20), 20);
    D.things.push({ get x() { return wx(D.lift.x); }, get z() { return D.lift.z; }, get y() { return G.P.pos.y; }, r: 3.6, label: 'Surface', icon: 'up', act: () => G.leaveReef() });
    g.visible = false;
  }

  const toastFind = (t, n) => { G.ui.toast(`${t}  ·  Reef finds: ${n} of ${FINDS}`, n === FINDS ? 5 : 2.6); G.setGoal(); G.ui.refresh(); };
  const pay = (n, quiet) => { if (G.addBucks) G.addBucks(n, quiet); };
  function openClam(o) {
    const R = data(); if (o.open) { G.ui.toast(R.clams.includes(o.i) ? 'The clam is smiling. The pearl is already yours!' : 'Peekaboo!'); return; }
    o.open = true; G.sfx('door'); G.tween(.7, k => o.lid.rotation.x = -1.35 * k, easeOutBack); o.pearl.visible = true;
    bubble(wx(o.x), o.y + 1, o.z, 16); G.later(.55, () => {
      if (!R.clams.includes(o.i)) { R.clams.push(o.i); pay(10); G.sfx('win'); G.puff(wx(o.x), o.y + 1.1, o.z, [0xffffff, 0xffb8e6, 0xffd23f], 22, { s: 3.2 }); toastFind('A shiny pearl, and 10 Yo Bucks!', foundN()); G.persist(); }
      if (foundN() === FINDS) allFound();
    });
    G.later(6.5, () => { G.tween(.6, k => o.lid.rotation.x = -1.35 * (1 - k)); o.open = false; });
  }
  function openChest(o) {
    const R = data(); if (o.open) return; o.open = true; G.sfx('door'); G.tween(.8, k => o.lid.rotation.x = -1.7 * k, easeOutBack);
    const y = o.y + 1; for (let i = 0; i < 6; i++) G.later(.35 + i * .14, () => { G.puff(wx(o.x), y, o.z, [0xffd23f, 0xfff0a8, 0xff8a2a], 14, { s: 3.2, up: 5, g: 3, l: 1.5 }); G.sfx('note', 3 + i); });
    G.later(.7, () => {
      if (o.secret) {
        if (!R.secret) { R.secret = 1; pay(40); G.sfx('win'); G.confetti(wx(o.x), y + .4, o.z, 40); toastFind('Hidden pirate treasure! 40 Yo Bucks!', foundN()); G.say('Blip', 'You found the secret treasure inside the shipwreck!', { quick: true, face: 'wow' }); }
        else G.ui.toast('The secret chest is empty now. Still sparkly!');
      } else if (!R.chests.includes(o.id)) { R.chests.push(o.id); pay(18); G.sfx('win'); toastFind('Treasure chest! 18 Yo Bucks!', foundN()); }
      else G.ui.toast('Gold coins. So shiny!');
      G.persist(); if (foundN() === FINDS) allFound();
    });
    G.later(7, () => { G.tween(.7, k => o.lid.rotation.x = -1.7 * (1 - k)); o.open = false; });
  }
  function takeStar(i, o) {
    const R = data(); if (R.stars.includes(i)) { G.sfx('spark'); G.ui.toast('The sea star is still glowing.'); return; }
    R.stars.push(i); o.visible = false; pay(4); G.sfx('spark'); G.puff(wx(STARS[i][0]), reefH(...STARS[i]) + .4, STARS[i][1], [0x7ff5ff, 0xffe27a, 0xffffff], 16, { s: 3 }); toastFind('A glowing sea star! 4 Yo Bucks.', foundN()); G.persist(); if (foundN() === FINDS) allFound();
  }
  function takeRelic(i, o, id) {
    const R = data(); if (R.relics.includes(i)) { G.ui.toast('You already found this relic.'); return; }
    R.relics.push(i); o.visible = false; pay(8); G.sfx('right'); const name = { anchor: 'old anchor', spyglass: 'spyglass', compass: 'compass' }[id];
    toastFind(`A sunken ${name}! 8 Yo Bucks.`, foundN()); G.persist(); if (foundN() === FINDS) allFound();
  }
  function ringChime(c) {
    const R = data(); c.t = G.t + 1.6; [0, 2, 4].forEach((k, i) => tone(523 * Math.pow(2, k / 12), .5, 'triangle', i * .12, .12));
    bubble(wx(c.x), c.y + 1.6, c.z, 10); G.sfx('spark');
    if (!R.chimes.includes(c.i)) { R.chimes.push(c.i); pay(5); toastFind('Coral chimes! 5 Yo Bucks.', foundN()); G.persist(); if (foundN() === FINDS) allFound(); }
    else G.ui.toast('Ding, ding, ding!');
  }
  function allFound() { G.sfx('win'); G.say('Blip', 'You found every reef treasure! The lagoon is so proud of you.', { quick: true, face: 'joy' }); }

  G.enterReef = async () => {
    if (G.lock || G.reef) return; const P = G.P, S = G.save, R = data();
    G.dropCarry?.(); G.walkTo = null; G.lock = true; G.ui.refresh(); G.audioOn?.();
    G.mode = 'cut'; G.camMode = 'follow'; G.sfx('jump');
    const a = P.pos.clone(), dock = G.reefAt, yaw = dock ? Math.atan2(dock.wx - a.x, dock.wz - a.z) : P.yaw;
    await G.tween(.9, k => { P.pos.set(lerp(a.x, dock ? dock.wx : a.x, k), lerp(a.y, .35, k * k) + Math.sin(k * Math.PI) * 1.4, lerp(a.z, dock ? dock.wz : a.z, k)); P.who.pose = 'dive'; P.who.g.rotation.order = 'YXZ'; P.who.g.rotation.set(lerp(-.4, 1.05, k), yaw, 0); P.who.g.position.copy(P.pos); G.animPerson(P.who, G.dt); P.blob.visible = false; }, k => k);
    G.sfx('splash'); G.puff(P.pos.x, 1.6, P.pos.z, [0xffffff, 0xaeeeff], 36, { s: 3.2, up: 6 }); P.who.g.visible = false; await wait(.22);
    await G.ui.fade(true); await new Promise(r => setTimeout(r, 30)); if (!G.reefW) buildReef();
    const D = G.reefW; G.ui.hush?.(); G.mode = 'play'; P.who.g.visible = true; P.who.g.rotation.set(0, 0, 0); P.float = 0; P.swim = P.glide = false;
    G.reef = { up: 0, down: 0, vy: 0, t: 0 }; G.inZone = true; G.island.visible = false; if (G.zoneHub) G.zoneHub.visible = false; D.g.visible = true; D.helmet.visible = true; document.body.classList.add('deep', 'reef');
    D.zb = G.zoneBounds; D.zf = G.zoneFloor; G.zoneBounds = () => { }; G.zoneFloor = (x, z) => reefH(x - RX, z);
    G.zoneLook = D.look = { stars: 0, fog: [8, 70], top: new THREE.Color('#3ad0e0'), hor: new THREE.Color('#1aa8c4'), sun: '#e8fbff', amb: 2.35, power: 2.4 };
    P.pos.set(RX, reefH(0, 16) + .05, 16); P.vy = 0; P.sp = 0; P.yaw = Math.PI; G.camYaw = 0; G.camPitch = .22; G.snapCam = true; P.blob.visible = false;
    G._ungear?.(); G._ungear = G.gearUp?.(P.who, { mask: true, tank: false, fins: true });
    D.round = D.round || new THREE.IcosahedronGeometry(.12, 1); D.flat = G.puffs.geometry; G.puffs.geometry = D.round;
    P.dx = 0; P.dz = -1; G.updateReef(.001);
    G.lock = false; G.setGoal(); G.ui.refresh(); await G.ui.fade(false); bubble(RX, RY - 4, 16, 22); G.sfx('splash');
    if (!R.seen) { R.seen = 1; G.persist(); G.lock = true; G.ui.refresh(); await G.say('Blip', 'WOW! A coral reef under the sea!', { face: 'wow' }); await G.say('Blip', 'Walk on the sand, or hold Up and Down to swim. Open the giant clams, and look inside the shipwreck!', { face: 'joy', btn: 'Let us go' }); G.lock = false; G.ui.refresh(); }
    else G.say('Blip', 'Back to the reef!', { quick: true, face: 'joy' });
  };

  G.leaveReef = async quick => {
    const D = G.reefW, P = G.P, dock = G.reefAt; if (!D) return;
    if (!quick) {
      G.lock = true; G.ui.refresh(); G.sfx('splash');
      const p = P.pos.clone(); await G.tween(1.15, k => { P.pos.set(lerp(p.x, RX, k), lerp(p.y, RY - 1.2, k), lerp(p.z, 20, k)); bubble(P.pos.x, P.pos.y + 1.2, P.pos.z, 3); P.who.pose = 'hover'; P.who.g.position.copy(P.pos); }, k => k);
      await G.ui.fade(true);
    }
    G.ui.bubble(null); G.reef = null; if (D.flat) G.puffs.geometry = D.flat; G._ungear?.(); G._ungear = null;
    G.inZone = false; G.zoneBounds = D.zb; G.zoneFloor = D.zf; G.island.visible = true; D.g.visible = false; D.helmet.visible = false; document.body.classList.remove('deep', 'reef');
    P.who.g.rotation.set(0, 0, 0); const hx = dock ? dock.x : -70, hz = dock ? dock.z : 96; G.teleport(hx, hz, dock ? dock.yaw : Math.PI); G.persist(); G.setGoal();
    if (quick) return; G.lock = false; G.ui.refresh(); await G.ui.fade(false); G.puff(P.pos.x, P.pos.y + 1.4, P.pos.z, 0xffffff, 16);
  };

  G.reefGoal = () => { const n = foundN(); G.goal = n < FINDS ? { x: RX, z: 0 } : null; G.ui.goal(n < FINDS ? `Reef finds: ${n} of ${FINDS}` : 'Explore the coral reef', n < FINDS ? '🪸' : '🐢', 'Find pearls, clams, relics and the secret wreck treasure.'); };
  G.reefThings = () => G.reefT || (G.reefT = [...G.reefW.things, { get x() { return G.P.pos.y > RY - 2.4 ? G.P.pos.x + .4 : 1e6; }, get z() { return G.P.pos.z; }, get y() { return G.P.pos.y; }, r: 2.2, noTap: true, label: 'Surface', icon: 'up', act: () => G.leaveReef() }]);
  G.reefUI = free => { const on = !!G.reef; if (on) { el('down').classList.toggle('on', free); el('air').classList.remove('on'); } };

  G.swimReef = (dt, dx, dz, m) => {
    const P = G.P, D = G.reef, W = G.reefW, p = P.pos, w = P.who, can = G.canMove();
    const up = can ? (D.up || keys.Space ? 1 : 0) - (D.down || keys.KeyC || keys.ShiftLeft ? 1 : 0) : 0; if (up) G.idle = 0; D.t += dt;
    const max = 6.4; let ty = up * 5.1; if (!up && G.walkTo?.thing && m) ty = clamp((G.walkTo.thing.y ?? p.y) - p.y, -4, 4);
    P.sp = damp(P.sp, m * max, m ? 3.6 : 2.2, dt); if (P.sp < .05) P.sp = 0;
    if (m) { P.yaw += angDiff(P.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-7.2 * dt)); P.dx = damp(P.dx || 0, dx, 8, dt); P.dz = damp(P.dz || 0, dz, 8, dt); }
    D.vy = damp(D.vy, ty, 3.1, dt); p.x += (P.dx || 0) * P.sp * dt; p.z += (P.dz || 0) * P.sp * dt; p.y += D.vy * dt;
    let lx = p.x - RX, lz = p.z; const dist = Math.hypot(lx, lz); if (dist > RAD - 1.4) { const k = (RAD - 1.4) / dist; lx *= k; lz *= k; }
    for (const c of W.cols) if (p.y + 1.4 > c.y0 && p.y < c.y1) { const ax = lx - c.x, az = lz - c.z, d = Math.hypot(ax, az), k = c.r + .5; if (d < k) { lx = c.x + ax / (d || 1) * k; lz = c.z + az / (d || 1) * k; } }
    p.x = RX + lx; p.z = lz;
    const fl = reefH(lx, lz) + .08, ceil = RY - 1.9; if (p.y < fl) { p.y = fl; D.vy = Math.max(0, D.vy); } if (p.y > ceil) { p.y = ceil; D.vy = Math.min(0, D.vy); }
    const onFloor = p.y <= fl + .12 && Math.abs(D.vy) < 1.2 && !up, moving = P.sp > .7 || Math.abs(D.vy) > 1.4;
    const pitch = clamp(-D.vy / Math.max(4, P.sp + 2), -.9, .9); D.pitch = damp(D.pitch || 0, moving && !onFloor ? pitch : 0, 5, dt);
    w.g.rotation.order = 'YXZ'; P.swim = !onFloor; P.glide = false; P.ground = onFloor;
    if (onFloor) { w.pose = G.pose || (P.sp > .3 ? 'run' : 'idle'); w.g.position.set(p.x, p.y, p.z); w.g.rotation.set(0, P.yaw, 0); }
    else { const k = D.lie = damp(D.lie || 0, moving && !G.pose ? 1 : 0, 6, dt); w.pose = G.pose || (moving ? 'dive' : 'hover'); w.g.position.set(p.x - Math.sin(P.yaw) * .7 * k, p.y + .5 * k, p.z - Math.cos(P.yaw) * .7 * k); w.g.rotation.set(D.pitch * k, P.yaw, 0); }
    w.sp = P.sp; G.animPerson(w, dt); P.blob.visible = onFloor; if (onFloor) { P.blob.position.set(p.x, fl + .04, p.z); P.blob.scale.set(1, 1, 1); } P.glider.visible = false;
    if (Math.random() < dt * (moving ? 1.5 : .6)) bubble(p.x + Math.sin(P.yaw) * .35, p.y + 1.65, p.z + Math.cos(P.yaw) * .35, 2);
    const R = data();
    for (const q of W.pearls) { if (!q.o.visible) continue; if (Math.hypot(RX + q.x - p.x, q.z - p.z) < 1.7 && Math.abs(q.o.position.y - p.y - .9) < 2.3) { R.pearls.push(q.i); q.o.visible = false; pay(2); G.sfx('right'); G.puff(RX + q.x, q.o.position.y, q.z, [0xffffff, 0xffb8e6], 18, { s: 3 }); toastFind('A shiny pearl! 2 Yo Bucks.', foundN()); G.persist(); if (foundN() === FINDS) allFound(); } }
    for (const c of W.clams) if (!R.clams.includes(c.i) && Math.hypot(RX + c.x - p.x, c.z - p.z) < 2.6 && Math.abs(c.y - p.y) < 2.4) openClam(c);
    for (const s of W.stars) if (s.o.visible && Math.hypot(RX + s.x - p.x, s.z - p.z) < 1.6 && Math.abs(s.o.position.y - p.y) < 2) takeStar(s.i, s.o);
  };

  G.camReef = (want, look) => {
    const f = reefH(want.x - RX, want.z) + 1.15; if (want.y < f) want.y = f; if (want.y < look.y + 1.05) want.y = look.y + 1.05; if (want.y > RY - .45) want.y = RY - .45;
    const W = G.reefW; if (!W) return;
    for (let n = 0; n < 3; n++) for (const c of W.cols) { const ax = want.x - RX - c.x, az = want.z - c.z, d = Math.hypot(ax, az), m = c.r + 1.15; if (d < m && want.y > c.y0 && want.y < c.y1 + .4) { const k = m / (d || 1); want.x = RX + c.x + ax * k; want.z = c.z + az * k; } }
    const f2 = reefH(want.x - RX, want.z) + 1.15; if (want.y < f2) want.y = f2;
  };

  const _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _dv = new THREE.Vector3(), _de = new THREE.Euler(), _ds = new THREE.Vector3();
  G.updateReef = dt => {
    const D = G.reefW, p = G.P.pos; if (!D) return;
    D.look.fog[1] = 68; D.top.material.uniforms.uFar.value.set('#1aa8c4');
    for (const f of D.ticks) f(dt);
    D.turtles.forEach((o, i) => {
      const t = G.t * (.12 + i * .03) + i * 2, rad = 16 + i * 6; o.position.set(Math.cos(t) * rad, 13.4 + Math.sin(t * 1.4) * 1.1, Math.sin(t) * rad * .85);
      const t2 = t + .05; o.rotation.y = Math.atan2(Math.cos(t2) * rad - o.position.x, Math.sin(t2) * rad * .85 - o.position.z); o.f.forEach((f, k) => f.rotation.z = Math.sin(G.t * 2.5 + k) * .45 * (k % 2 ? 1 : -1));
    });
    for (const [x, z] of D.vents) if (Math.random() < dt * 8 && Math.hypot(RX + x - p.x, z - p.z) < 32) G.puff(RX + x + Math.random() - .5, reefH(x, z) + .3, z + Math.random() - .5, [0xffffff, 0xd8f6ff], 1, { s: .25, up: 4.4, g: -1.6, l: 2.3, k: 1.6 });
    const R = data();
    for (const q of D.pearls) { q.o.visible = !R.pearls.includes(q.i); q.o.children[1].scale.setScalar(1 + Math.sin(G.t * 3 + q.i) * .15); q.o.position.y = reefH(q.x, q.z) + PEARLS[q.i][1] + Math.sin(G.t * 1.6 + q.i) * .12; }
    for (const c of D.clams) { c.glow.material.opacity = .14 + Math.sin(G.t * 2.2 + c.i) * .08; c.pearl.visible = c.open || R.clams.includes(c.i); }
    for (const s of D.stars) { s.o.visible = !R.stars.includes(s.i); s.o.rotation.y = G.t * .6 + s.i; s.o.position.y = reefH(s.x, s.z) + .12 + Math.sin(G.t * 2 + s.i) * .05; }
    for (const r of D.relics) r.o.visible = !R.relics.includes(r.i);
    for (const c of D.chimes) c.bells.forEach((b, i) => { b.rotation.z = Math.sin(G.t * 2 + i + c.i) * .18 + (c.t > G.t ? Math.sin(G.t * 14 + i) * .3 : 0); });
    D.gt = (D.gt || 0) - dt; if (D.gt < 0) { D.gt = 1.5; if (!G.lock) G.reefGoal(); }
    for (const S of D.schools) {
      if (Math.hypot(S.cx + RX - p.x, S.cz - p.z) > 70) { S.m.visible = false; continue; } S.m.visible = true;
      const at = t => [S.cx + Math.cos(t) * S.R + Math.cos(t * 2.3) * 2.4, S.cy + Math.sin(t * 1.7) * 1.4, S.cz + Math.sin(t) * S.R * .8], t = G.t * .3 + S.ph, a = at(t), b = at(t + .05), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), d = Math.hypot(RX + a[0] - p.x, a[1] - p.y - .8, a[2] - p.z), sc = S.k = damp(S.k, d < 5 ? 1 : 0, d < 5 ? 5 : 1.2, dt), w = 1 + sc * 1.5;
      for (let i = 0; i < S.n; i++) { const o = S.p[i], wob = Math.sin(G.t * 9 + o[3]); const x = a[0] + o[0] * w, y = Math.max(reefH(a[0], a[2]) + 1, a[1] + o[1] * w + Math.sin(G.t + o[3]) * .22), z = a[2] + o[2] * w; S.m.setMatrixAt(i, _dm.compose(_dv.set(x, y, z), _dq.setFromEuler(_de.set(0, yaw + wob * .16, 0)), _ds.setScalar(.9 + (i % 3) * .2))); }
      S.m.instanceMatrix.needsUpdate = true;
    }
    if (Math.random() < dt * .45) tone(480 + Math.random() * 420, .12, 'sine', 0, .018, 1300);
  };

  const findDock = () => {
    let best = null, score = 1e9;
    for (let i = 0; i < 56; i++) for (let rad = 90; rad <= 128; rad += 1.4) {
      const a = 2.02 + i * .028, x = Math.cos(a) * rad, z = Math.sin(a) * rad, h = heightAt(x, z);
      if (h < .78 || h > 2.05) continue;
      const sx = Math.cos(a), sz = Math.sin(a); let out = 0;
      for (let k = 5; k <= 16; k += 1.5) if (heightAt(x + sx * k, z + sz * k) < -.02) { out = k; break; }
      if (!out) continue; if (G.sandAt && Math.hypot(x - G.sandAt.x, z - G.sandAt.z) < 12) continue; if (roadDist(x, z) < ROADW + 1) continue;
      const p = { x, z }; if (G.collide(p, 1.8, h)) continue;
      const s = Math.hypot(x + 50, z - 96) + Math.abs(h - 1.25) * 4; if (s < score) { score = s; best = { x, z, h, a, out, sx, sz }; }
    }
    return best;
  };

  G.initReef = () => {
    data();
    const hold = (id, k) => {
      const e = el(id); let pid = null;
      e.addEventListener('pointerdown', ev => { if (!G.reef) return; pid = ev.pointerId; G.reef[k] = 1; G.audioOn(); });
      const off = ev => { if (ev.pointerId === pid) { pid = null; if (G.reef) G.reef[k] = 0; } };
      addEventListener('pointerup', off); addEventListener('pointercancel', off);
    };
    hold('jump', 'up'); hold('down', 'down');

    const at = findDock() || { x: -48, z: 98, h: Math.max(.9, heightAt(-48, 98)), a: Math.atan2(98, -48), out: 8, sx: Math.cos(Math.atan2(98, -48)), sz: Math.sin(Math.atan2(98, -48)) };
    const y = Math.max(at.h, .7), yaw = Math.atan2(at.sx, at.sz), g = new THREE.Group(), b = new Build();
    b.rbox(2.7, .22, 7.2, .04, '#c48a52', 0, .28, 3.3);
    for (let i = 0; i < 11; i++) b.box(.62, .16, 2.45, i % 2 ? '#d4a066' : '#b97d4c', 0, .42, .7 + i * .58);
    for (const z of [1.1, 3.3, 5.5, 6.6]) for (const s of [-1.15, 1.15]) b.cyl(.12, .14, 2.3, 7, '#8a5a3a', s, -.7, z);
    b.box(.14, 2.7, .14, '#ffffff', 1.45, 1.4, .15).rbox(2.15, .92, .12, .06, '#148fb8', 1.45, 2.7, .15);
    b.cyl(.05, .05, 2.4, 6, '#ffffff', -1.45, 1.25, .2).box(.7, .42, .04, '#e8313a', -1.12, 2.15, .2);
    b.rbox(.72, .16, .3, .04, '#ff7a1f', -.9, .28, -.35).rbox(.58, .24, .08, .03, '#23262f', -.9, .44, -.22).ball(.16, 1, '#9fe8ff', -.9, .5, -.18);
    g.add(b.mesh());
    const sub = G.makeSub ? G.makeSub() : new THREE.Group(); sub.scale.setScalar(.78); sub.position.set(2.55, -.55, 5.8); sub.rotation.y = .15; g.add(sub);
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 120; const cx = cv.getContext('2d'); cx.fillStyle = '#148fb8'; cx.fillRect(0, 0, 320, 120); cx.fillStyle = '#fff'; cx.font = FONT(64, 800); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('DIVE!', 160, 64);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    for (const k of [0, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(2, .75), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); t.position.set(1.45, 2.7, .15 + (k ? -.07 : .07)); t.rotation.y = k ? Math.PI : 0; g.add(t); }
    g.position.set(at.x, y, at.z); g.rotation.y = yaw; G.island.add(g);
    G.ticks.push(dt => { if (sub.prop) sub.prop.rotation.z += dt * 1.4; sub.position.y = -.55 + Math.sin(G.t * 1.5) * .08; if (Math.random() < .05 && G.P.pos.distanceToSquared(g.position) < 900) G.puff(at.x + at.sx * 5, .25, at.z + at.sz * 5, [0xffffff, 0x7ff5ff], 1, { s: .4, up: 1.6, g: -.3, l: 1.4 }); });
    G.addCol({ x: at.x + at.sx * 2.4, z: at.z + at.sz * 2.4, hx: 1.3, hz: 3.3, a: yaw, y0: y - 1, y1: y + .5 });
    G.reefAt = { x: at.x - at.sx * 2.2, z: at.z - at.sz * 2.2, y, yaw, wx: at.x + at.sx * (at.out + 1.2), wz: at.z + at.sz * (at.out + 1.2), dockX: at.x, dockZ: at.z };
    G.things.push({ x: at.x + at.sx * 2.4, z: at.z + at.sz * 2.4, r: 4.6, label: 'Dive!', icon: 'down', act: () => G.enterReef() });

    const live = G.liveThings, leave = G.leaveZone, goal = G.setGoal, ui = G.deepUI;
    G.liveThings = () => G.reef ? G.reefThings() : live();
    G.leaveZone = async q => { if (G.reef) { await G.leaveReef(q); return; } return leave(q); };
    G.setGoal = () => { if (G.reef) { G.reefGoal(); return; } goal(); };
    G.deepUI = free => { ui?.(free); G.reefUI(free); };
  };
})();
