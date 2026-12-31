// Portals: a glowing doorway that fills an arch. Walk (or drive) into it and it takes you there. No button to tap.
'use strict';
(() => {
  const L = G.portals = [], VS = 'varying vec2 vP; void main(){vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const FS = `varying vec2 vP; uniform vec2 uS; uniform vec3 a,b,c; uniform float uTime,uA,uNear;
    float h2(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
    void main(){vec2 p=vP/(uS*.5); float r=length(p*vec2(min(uS.x/uS.y,1.),min(uS.y/uS.x,1.))), t=uTime*(1.+uNear*.5), an=atan(p.y,p.x);
      float s=.5+.5*sin(an*3.+r*9.-t*2.1), s2=.5+.5*sin(an*5.-r*7.-t*1.4+1.7);
      vec3 col=mix(a,b,smoothstep(.2,.9,s)); col=mix(col,c,smoothstep(.62,1.,s2)*.55); col=mix(vec3(1.),col,smoothstep(-.12,.36+uNear*.22,r+.1*sin(t*2.)));
      vec2 q=vec2(an*3.,r*7.+t*.9), i=floor(q), f=fract(q)-.5; col+=smoothstep(.2,.0,length(f))*step(.8,h2(i))*.8;
      vec2 e=uS*.5-abs(vP); float ed=min(e.x,e.y); col=mix(c+.25,col,smoothstep(.0,.32,ed+.06*sin(t*4.+an*8.)));
      gl_FragColor=vec4(col,uA*.96);
      #include <colorspace_fragment>
    }`;

  // o: { id, parent, at: [x,y,z] inside the parent, w, h, x, z, y, a (which way it faces in the world), col: three colors, go, car, when }
  // Gifts and bricks stay out of the doorways (the calculator stands on a wider round floor).
  G.byPortal = (x, z, r) => L.some(o => Math.hypot(o.x - x, o.z - z) < r + (o.id === 'calc' ? 5 : 3));
  G.addPortal = o => {
    const m = o.m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: VS, fragmentShader: FS, uniforms: { uTime: U.uTime, uS: { value: new THREE.Vector2(o.w, o.h) }, uA: { value: 1 }, uNear: { value: 0 }, a: { value: new THREE.Color(o.col[0]) }, b: { value: new THREE.Color(o.col[1]) }, c: { value: new THREE.Color(o.col[2]) } } }));
    m.position.set(o.at[0], o.at[1] + o.h / 2, o.at[2]); m.renderOrder = 2; o.parent.add(m); o.dust = o.col.map(k => new THREE.Color(k).getHex()); o.last = null; L.push(o);
    // A tap on the portal walks him into it.
    (o.things || G.things).push({ x: o.x, z: o.z, y: o.y, r: 0, auto: true });
    return o;
  };
  G.portalOf = id => L.find(o => o.id === id);
  // The place in front of a portal, facing it (to walk in) or facing away (just came out).
  G.portalSpot = (id, d, out) => { const o = G.portalOf(id); return [o.x + Math.sin(o.a) * d, o.z + Math.cos(o.a) * d, o.a + (out ? 0 : Math.PI)]; };
  G.fromPortal = (id, d, yaw) => { const s = G.portalSpot(id, d, true); if (yaw != null) s[2] = yaw; G.teleport(...s); G.dropStick(); };

  const burst = (o, n) => { const c = Math.cos(o.a), s = Math.sin(o.a); for (let i = 0; i < n; i++) { const k = (Math.random() - .5) * o.w * .9; G.puff(o.x + c * k, o.y + .3 + Math.random() * o.h * .9, o.z - s * k, o.dust, 1, { s: .4, up: 1.4, g: -.3, l: 1.1, k: .8 }); } };
  // A car stays outside, beside the arch, so it never blocks the way in.
  const park = o => {
    const P = G.P, c = P.car, g = c.g; if (!o.keepCar) return;
    for (const [s, f] of [[1, 5], [-1, 5], [1, 8], [-1, 8], [1, 11], [-1, 11], [0, 14]]) {
      const q = o.w / 2 + 3.4, x = o.x + Math.cos(o.a) * q * s + Math.sin(o.a) * f, z = o.z - Math.sin(o.a) * q * s + Math.cos(o.a) * f, y = heightAt(x, z), p = { x, z };
      if (waterAt(x, z) != null || Math.abs(y - o.y) > 2.5) continue; G.collide(p, 1.7, y); if (Math.hypot(p.x - x, p.z - z) > .4) continue;
      g.position.set(x, y, z); g.rotation.set(0, o.a, 0); c.yaw = o.a; P.pos.set(x, y, z); return;
    }
  };
  const go = async o => {
    G.sfx('portal'); burst(o, 26); G.dropStick(); G.walkTo = null; G.dropCarry?.();
    const car = G.P.car; if (car) { G.lock = true; G.ui.refresh(); await G.ui.fade(true); park(o); G.exitCar(); G.lock = false; }
    return o.go(car?.gift.id);
  };

  G.portalTick = dt => {
    const P = G.P.pos, cam = G.cam.position, car = !!G.P.car, can = G.mode === 'play' && !G.lock && !G.placing && !G.build && !G.job;
    for (const o of L) {
      if (o.when ? !o.when() : G.inZone) { o.last = null; o.armed = false; continue; }
      const dx = P.x - o.x, dz = P.z - o.z, s = Math.sin(o.a), c = Math.cos(o.a), lz = dx * s + dz * c, lx = dx * c - dz * s, d = Math.hypot(dx, dz), u = o.m.material.uniforms;
      // When the portal is between the camera and Yo, it turns see-through, so he is never hidden.
      const cz = (cam.x - o.x) * s + (cam.z - o.z) * c, cx = (cam.x - o.x) * c - (cam.z - o.z) * s, k = cz / (cz - lz || 1e-6), hid = d < 16 && cz * lz < 0 && Math.abs(cx + (lx - cx) * k) < o.w / 2 + 1;
      u.uA.value = damp(u.uA.value, hid ? .14 : 1, 9, dt); u.uNear.value = damp(u.uNear.value, d < 7 ? 1 - d / 7 : 0, 5, dt);
      if (d < 40 && Math.random() < dt * 5) burst(o, 1);
      const inside = Math.abs(lx) < o.w / 2 && P.y > o.y - 1.5 && P.y < o.y + o.h, near = inside && Math.abs(lz) < (car ? 1.7 : .6), jump = o.last == null || Math.abs(lz - o.last) > 4;
      const hit = o.armed && (near || (inside && !jump && lz * o.last < 0)); o.last = lz; if (!near) o.armed = true; // a game that opens with him standing in a portal does not whisk him away
      if (hit && can) { o.last = null; o.armed = false; go(o); return; }
    }
  };
})();
