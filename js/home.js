// Yo's house is his: paint the walls, roof, rug, bed and sofa, and see a picture on the wall for every finished quest.
'use strict';
const PAINTS = ['#fff1d6', '#ff6b4f', '#ff9d2e', '#ffcf3f', '#46c06a', '#21b6b6', '#3f7bff', '#8b4dff', '#ff7fb8', '#c98a5a', '#8d97ab', '#2b2e38'];
// Each part: its name, and the colors it was built with (a lighter or darker shade keeps the pattern).
const HOMEPARTS = {
  wall: { name: 'Walls', icon: '🏠', mesh: ['walls', 'roof'], from: [['#fff1d6', 1]] }, roof: { name: 'Roof', icon: '🔺', mesh: ['roof'], from: [['#f0573f', .92], ['#ff6b4f', 1], ['#d94530', .8]] },
  rug: { name: 'Rug', icon: '🟡', mesh: ['inside'], from: [['#ffcf5a', 1], ['#ff8d6b', .8]] }, bed: { name: 'Bed', icon: '🛏️', mesh: ['inside'], from: [['#3f7bff', 1]] }, sofa: { name: 'Sofa', icon: '🛋️', mesh: ['inside'], from: [['#ff7a59', 1], ['#f0573f', .9]] },
};
G.initHome = () => {
  const c = new THREE.Color(), near = (a, i, k) => Math.abs(a[i] - k.r) + Math.abs(a[i + 1] - k.g) + Math.abs(a[i + 2] - k.b) < .004;
  // Remember which corners of the models belong to each part, before anything is repainted.
  for (const id in HOMEPARTS) { const H = HOMEPARTS[id]; H.spots = []; for (const m of H.mesh) { const col = G.houseMesh[m].geometry.attributes.color, a = col.array; for (const [hex, shade] of H.from) { c.set(hex); const L = []; for (let i = 0; i < a.length; i += 3) if (near(a, i, c)) L.push(i); H.spots.push({ col, L, shade }); } } }
  const S = G.save; S.home = S.home || {}; for (const id in S.home) if (HOMEPARTS[id]) G.paintHome(id, S.home[id]);
  // Paint cans in the corner
  const P = PLACES.house, y = G.houseY, b = new Build(); [['#ff6b4f', 0, 0], ['#3f7bff', .55, .1], ['#ffcf3f', .2, .5]].forEach(([k, x, z]) => b.cyl(.22, .22, .42, 14, '#c9d0da', x, .21, z).cyl(.18, .18, .04, 14, k, x, .42, z)); b.box(.08, .7, .08, '#c98a5a', .55, .62, .1, { rz: .3 }).box(.2, .2, .1, '#3f7bff', .66, .3, .1); const g = b.mesh(); g.position.set(P.x - 5.2, y + .07, P.z + 1.1); G.island.add(g); G.addCol({ x: P.x - 4.95, z: P.z + 1.3, r: .55, y0: y, y1: y + .6 });
  G.things.push({ x: P.x - 4.4, z: P.z + 1.3, y, r: 1.9, label: 'Decorate', icon: 'paint', act: () => G.ui.decorate() });
  // The picture strip above the TV
  const cv = document.createElement('canvas'); cv.width = (QUESTS.length + 1) * 128; cv.height = 128; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry((QUESTS.length + 1) * .7, .7), new THREE.MeshLambertMaterial({ map: tex, transparent: true, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .25 })); m.position.set(P.x + .2, y + 2.86, P.z - 4.85); G.island.add(m); G.homePics = { m, cv, tex, n: -1 }; G.drawPics();
};
G.paintHome = (id, hex) => { const c = new THREE.Color(), H = HOMEPARTS[id]; for (const s of H.spots) { c.set(hex).multiplyScalar(s.shade); for (const i of s.L) { s.col.array[i] = c.r; s.col.array[i + 1] = c.g; s.col.array[i + 2] = c.b; } s.col.needsUpdate = true; } };
G.drawPics = () => {
  const H = G.homePics; if (!H) return; const L = [...QUESTS.map(q => [q.icon, q.color, G.isDone(q.id)]), ['📡', '#ffc21f', G.save.win]], n = L.filter(q => q[2]).length; if (n === H.n) return; H.n = n; const c = H.cv.getContext('2d'); c.clearRect(0, 0, H.cv.width, 128); c.textAlign = 'center'; c.textBaseline = 'middle';
  L.forEach(([i, k, on], j) => { const x = j * 128; c.fillStyle = '#8b5a3c'; c.fillRect(x + 8, 8, 112, 112); c.fillStyle = on ? k : '#d9d2c4'; c.fillRect(x + 18, 18, 92, 92); c.fillStyle = on ? '#fff' : '#b5ad9d'; c.font = on ? '58px sans-serif' : '700 54px Arial'; c.fillText(on ? i : '?', x + 64, 68); }); H.tex.needsUpdate = true;
};
G.ui.decorate = (part = 'wall') => {
  // Look at the part being painted: from outside for walls and roof, from above for the furniture.
  const view = part === 'wall' || part === 'roof' ? 'out' : 'in', P = PLACES.house, y = G.houseY, wide = innerWidth > innerHeight, k = wide ? 1 : part === 'wall' || part === 'roof' ? 1.35 : 1.6;
  if (G.homeView !== view) { G.homeView = view; const out = view === 'out', dx = wide ? 3.2 : 0, dy = wide ? 0 : out ? -5 : -3.2; G.cutTo(out ? [P.x + 8 * k, y + 8 * k, P.z + 15 * k] : [P.x + dx, y + 9 * k, P.z + 8 * k], [P.x + dx, y + (out ? 2.4 : .4) + dy, P.z + (out ? 0 : -1)], .7); }
  const s = G.ui.sheet(`<h2>Paint your house</h2><div class="parts">${Object.entries(HOMEPARTS).map(([k, H]) => `<button data-a="part" data-v="${k}" class="${k === part ? 'sel' : ''}"><i>${H.icon}</i>${H.name}</button>`).join('')}</div><div class="sw big">${PAINTS.map((c, i) => `<button data-a="c" data-v="${i}" class="${G.save.home[part] === c ? 'sel' : ''}" aria-label="Color ${i + 1}" style="background:${c}"></button>`).join('')}</div>`, { cls: 'low', onClose: () => { G.homeView = null; G.camFollow(); } });
  btns(s, { part: k => G.ui.decorate(k), c: i => { G.save.home[part] = PAINTS[i]; G.paintHome(part, PAINTS[i]); G.sfx('pop'); G.persist(); G.ui.decorate(part); } });
};
