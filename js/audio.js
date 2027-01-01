// Sounds and voice. All sounds are made by the phone itself, so nothing has to download.
'use strict';
let ac, master, musicG, amb;
G.audioOn = () => { try { if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); musicG = ac.createGain(); musicG.connect(master); startAmb(); G.setVolume(); } if (ac.state !== 'running') ac.resume(); } catch (e) { } };
G.setVolume = () => { if (!ac) return; const S = G.save.set; master.gain.setTargetAtTime(S.sound ? (S.calm ? .5 : 1) : 0, ac.currentTime, .1); musicG.gain.setTargetAtTime(S.music ? .5 : 0, ac.currentTime, .3); };
function tone(f, d, type = 'sine', t0 = 0, vol = .12, f2, out) { if (!ac || !G.save.set.sound) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out || master); o.start(t); o.stop(t + d + .05); }
let nbuf; function hiss(d, vol, f = 1200, t0 = 0, type = 'bandpass', q = .8) { if (!ac || !G.save.set.sound) return; if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + t0; s.buffer = nbuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + d + .05); }
const N = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5], SFX = {
  portal: () => { [659, 880, 1175, 1568].forEach((f, i) => tone(f, .5, 'sine', i * .07, .08, f * 1.5)); hiss(.8, .07, 2600); },
  click: () => tone(700, .06, 'triangle', 0, .08), soft: () => tone(392, .16, 'sine', 0, .08), step: k => footstep(k), jump: () => tone(300, .2, 'sine', 0, .1, 620), land: () => hiss(.12, .12, 300, 0, 'lowpass'),
  bark: () => { for (const d of [0, .2]) { tone(520, .09, 'square', d, .07, 300); hiss(.06, .06, 900, d); } }, glide: () => { hiss(.7, .07, 900); tone(440, .4, 'sine', 0, .06, 880); }, splash: () => { hiss(.5, .2, 900, 0, 'lowpass'); hiss(.3, .1, 2400, .05); }, door: () => { hiss(.09, .2, 260, 0, 'lowpass'); tone(110, .12, 'triangle', 0, .12); }, bump: () => { if (G.t - (G._bt || -1) > .4) { G._bt = G.t; hiss(.15, .2, 220, 0, 'lowpass'); } },
  honk: () => { tone(349, .35, 'square', 0, .05); tone(440, .35, 'square', 0, .05); }, right: () => { tone(N[5], .16, 'triangle', 0, .13); tone(N[7], .16, 'triangle', .09, .13); tone(N[8], .3, 'triangle', .18, .13); }, wrong: () => tone(294, .22, 'sine', 0, .09, 247),
  bar: i => { [0, 2, 4].forEach((k, n) => tone(N[Math.min(10, (i || 0) + k + 1)], .32, 'sine', n * .07, .12)); }, spark: () => { tone(1175, .12, 'sine', 0, .1); tone(1568, .25, 'sine', .07, .1); }, pop: () => tone(420, .09, 'triangle', 0, .12, 900), place: () => { hiss(.06, .15, 1500); tone(196, .12, 'triangle', 0, .14); }, lego: () => { hiss(.03, .22, 2600); tone(980, .05, 'square', .01, .03); },
  win: () => [0, 2, 4, 5, 7, 8, 10].forEach((k, i) => tone(N[k], .5, 'triangle', i * .1, .12)), wake: () => { [0, 3, 5, 8, 10].forEach((k, i) => tone(N[k], 1.6, 'sine', i * .22, .11)); hiss(2.2, .06, 1800); }, zap: () => { tone(1800, .13, 'sawtooth', 0, .04, 300); hiss(.12, .08, 4000); }, static: () => hiss(1.1, .13, 3200, 0, 'highpass'), help: () => tone(520, .3, 'triangle', 0, .07, 700), boing: () => tone(160, .45, 'sine', 0, .2, 640), note: i => tone(N[(i || 0) % 11], .4, 'triangle', 0, .13),
  drip: () => { tone(1400 + Math.random() * 500, .09, 'sine', 0, .05, 700); hiss(.08, .04, 2400, .02); }, chime: i => { const f = [523, 659, 784, 988][(i || 0) % 4]; tone(f, .7, 'sine', 0, .1); tone(f * 2, .45, 'triangle', .02, .04); hiss(.2, .03, 1800, .08); }, chest: () => { hiss(.12, .16, 280, 0, 'lowpass'); tone(140, .18, 'triangle', 0, .1, 90); tone(220, .22, 'sine', .08, .07); }, brazier: () => { hiss(.35, .12, 700, 0, 'lowpass'); tone(180, .28, 'sawtooth', 0, .05, 90); }, bat: () => { tone(1800, .06, 'sine', 0, .03, 2400); tone(2100, .05, 'sine', .07, .025, 1600); },
  bird: () => { tone(1800 + Math.random() * 700, .08, 'sine', 0, .028, 2500); tone(2100 + Math.random() * 400, .07, 'sine', .09, .02, 1600); }, wind: () => hiss(.7, .035, 700, 0, 'lowpass'), zip: () => { hiss(.7, .08, 1400); tone(520, .45, 'sine', 0, .06, 180); },
};
// Footsteps. Phone speakers can't play very low sounds, so each step sits higher up, where a phone is loud. Every ground sounds different.
const STEPS = { grass: [.09, .3, 1500, .7], road: [.05, .3, 1100, 1], sand: [.12, .26, 1000, .5], snow: [.11, .3, 2700, .8], rock: [.045, .34, 1900, 1.2], wood: [.04, .22, 900, 1.2], water: [.16, .3, 1300, .6], cave: [.07, .32, 1700, 1.15] };
let stepN = 0;
const STEPVOL = .35; // all footsteps, louder or softer
function footstep(k = 'grass') { const [d, v0, f, q] = STEPS[k] || STEPS.grass, v = v0 * STEPVOL, m = (++stepN & 1 ? 1 : .9) * (.92 + Math.random() * .16); hiss(d, v * (.85 + Math.random() * .3), f * m, 0, 'bandpass', q); if (k === 'snow') hiss(.05, v * .6, 3400 * m, .045); if (k === 'wood') tone(330 * m, .07, 'triangle', 0, .12 * STEPVOL, 210); else if (k === 'road' || k === 'rock' || k === 'cave') tone(420 * m, .04, 'triangle', 0, .05 * STEPVOL, 260); if (k === 'cave') { hiss(.18, v * .28, 900 * m, .09, 'bandpass', .6); hiss(.28, v * .12, 520 * m, .2, 'lowpass', .5); } }
// What he is standing on. fl = the height of his feet; higher than the ground means a floor, a deck or something he built.
G.groundKind = (p, fl) => { if (G.cave) return 'cave'; if (G.inZone) return 'wood'; const h = heightAt(p.x, p.z); if (Math.abs(fl - h) > .05) return 'wood'; if (h < .35 || waterAt(p.x, p.z) > h) return 'water'; if (roadDist(p.x, p.z) < ROADW + .5) return 'road'; if (h > 24) return 'snow'; const r = G.regionAt(p.x, p.z); return h < 1.7 || r === 1 ? 'sand' : r === 2 ? 'rock' : 'grass'; };
G.sfx = (n, a) => { try { if (ac && ac.state === 'running') SFX[n]?.(a); } catch (e) { } };
// Soft music and waves
let musT = 0, bar = 0;
function startAmb() { const s = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), a = b.getChannelData(0); let l = 0; for (let i = 0; i < a.length; i++) { l = l * .98 + (Math.random() * 2 - 1) * .02; a[i] = l * 6; } s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; amb = ac.createGain(); amb.gain.value = 0; s.connect(f).connect(amb).connect(master); s.start(); }
const CH = [[0, 2, 4], [4, 6, 7], [1, 3, 5], [3, 5, 7]]; // gentle chords
G.updateAudio = dt => {
  if (!ac || ac.state !== 'running') return; const p = G.P.pos; if (amb) { let near = 0; if (!G.inZone) for (let i = 0; i < 6; i++) { const a = i * 1.047; if (heightAt(p.x + Math.cos(a) * 16, p.z + Math.sin(a) * 16) < 0) near += .17; } amb.gain.setTargetAtTime(G.cave ? .11 + .03 * Math.sin(G.t * .35) : G.deep || G.reef ? .16 + .05 * Math.sin(G.t * .5) : G.inZone ? 0 : (.05 + near * .32) * (.75 + .25 * Math.sin(G.t * .8)), ac.currentTime, .4); }
  if (!G.save.set.music || G.t < musT) return; musT = G.t + 3.4; const c = CH[bar++ % 4], lo = G.inZone ? .5 : G.night > .5 ? .5 : 1; c.forEach((k, i) => tone(N[k] * lo, 3.6, 'sine', i * .05, .055, 0, musicG)); if (Math.random() < .85) for (let i = 0; i < 3; i++) if (Math.random() < .7) tone(N[pick(c) + (Math.random() < .3 ? 2 : 0)] * (lo === 1 ? 2 : 1), 1.1, 'triangle', .5 + i * .85, .032, 0, musicG);
};
// Engine hum
let eng = null; G.engine = kind => { if (eng) { const e = eng; eng = null; try { e.g.gain.setTargetAtTime(0, ac.currentTime, .15); e.o.stop(ac.currentTime + .8); e.o2.stop(ac.currentTime + .8); } catch (x) { } } if (!kind || !ac) return; const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'v8' ? 420 : kind === 'gas' ? 520 : 900; o.type = kind === 'v8' ? 'sawtooth' : kind === 'gas' ? 'triangle' : 'sine'; o2.type = kind === 'v8' ? 'square' : kind === 'gas' ? 'sawtooth' : 'triangle'; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(master); o.start(); o2.start(); eng = { o, o2, g, f, kind }; };
G.engineSet = (s, m) => { if (!eng) return; const gas = eng.kind === 'gas', v8 = eng.kind === 'v8' || gas, f = gas ? 82 + (s * 3 % 1) * 46 + s * 110 : v8 ? 48 + (s * 3 % 1) * 40 + s * 90 : 150 + s * 520, t = ac.currentTime; eng.o.frequency.setTargetAtTime(f, t, .06); eng.o2.frequency.setTargetAtTime(v8 ? f * .5 : f * 1.5, t, .06); eng.g.gain.setTargetAtTime(gas ? .02 + m * .02 : v8 ? .035 + m * .03 : .008 + s * .03, t, .1); if (v8) eng.f.frequency.setTargetAtTime(300 + s * 900, t, .1); };

// ---------- Voice: picks the most natural female voice on the phone ----------
const VPREF = ['Ava', 'Zoe', 'Allison', 'Samantha', 'Susan', 'Nicky', 'Serena', 'Kate', 'Karen', 'Moira', 'Tessa', 'Martha', 'Catherine', 'Aria', 'Jenny', 'Michelle', 'Google US English', 'Google UK English Female', 'Victoria'];
G.voices = []; let autoV = null;
const vScore = v => { const i = VPREF.findIndex(p => v.name.includes(p)); if (i < 0) return -1; let s = 100 - i; if (/Premium/i.test(v.name)) s += 300; else if (/Enhanced/i.test(v.name)) s += 200; if (/Natural|Neural|Online/i.test(v.name)) s += 250; if (/en[-_]US/i.test(v.lang)) s += 5; return s; };
const loadV = () => { try { G.voices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => vScore(b) - vScore(a)); autoV = G.voices[0] || null; } catch (e) { } };
if ('speechSynthesis' in window) { loadV(); speechSynthesis.addEventListener?.('voiceschanged', loadV); }
// ---------- The narrator: every line recorded ahead of time (voice/), so it sounds the same on every phone ----------
// Lines are kept as single sentences. A sentence that was never recorded (like a grown-up's own question) is read by the phone's voice.
G.sentences = t => (t.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g) || []).map(s => s.trim()).filter(Boolean);
G.lineKey = s => s.toLowerCase().replace(/[“”"'’]/g, '').replace(/[.!]+$/, '').replace(/\s+/g, ' ').trim();
// no-cache: ask the server each time whether the file changed, so the list and the recordings always match.
const VO = { at: null, packs: {}, src: [], n: 0 };
const packLoad = p => VO.packs[p] || (VO.packs[p] = fetch(`voice/${p}.mp3`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete VO.packs[p]; return null; }));
VO.ready = fetch('voice/lines.json', { cache: 'no-cache' }).then(r => r.json()).then(j => { VO.at = {}; for (const p in j) { let o = 0; for (const [k, n] of j[p]) { VO.at[k] = [p, o, n]; o += n; } } G.voicePre('common', G.save?.met ? 'friends' : 'story'); }).catch(() => { });
// Fetch a group of lines before they are needed.
G.voicePre = (...g) => { if (VO.at) for (const p of new Set(Object.values(VO.at).map(a => a[0]))) if (g.some(n => p.replace(/-\d+$/, '') === n)) packLoad(p); };
const findLines = text => { if (!VO.at) return null; const out = []; for (const s of G.sentences(text)) { const a = VO.at[G.lineKey(s)]; if (a) { out.push([a, .16]); continue; } const c = s.split(/,\s*/), L = c.map((x, i) => VO.at[G.lineKey(x) + (i < c.length - 1 ? ',' : '')]); if (c.length < 2 || L.some(x => !x)) return null; L.forEach((x, i) => out.push([x, i < L.length - 1 ? .05 : .16])); } return out.length ? out : null; };
const decode = b => new Promise((ok, no) => { const p = ac.decodeAudioData(b, ok, no); p?.catch?.(no); });
// Recorded noises in sounds/ (tools/voice/sounds.py makes them). Loudness 0 only gets the noise ready. Gives back a way to stop it.
const NOISE = {}; G.noise = (name, vol) => {
  const o = { stop() { o.off = 1; try { o.s?.stop(); } catch (e) { } } }; if (!ac) return o; const L = NOISE[name] || (NOISE[name] = fetch(`sounds/${name}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(decode).catch(() => { delete NOISE[name]; return null; })), t0 = ac.currentTime;
  if (vol) L.then(b => { if (!b || o.off || !G.save.set.sound || ac.currentTime - t0 > .6) return; const s = o.s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g).connect(master); s.start(); }); return o;
};
const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);
// Plays a recorded line. Gives back false when it can't, so the phone's voice can take over.
async function playLine(text, vol = 1, own = true) {
  const me = own ? ++VO.n : 0, gone = () => own && me !== VO.n; if (!VO.at) await within(VO.ready, 4000); if (gone()) return true; const L = ac && ac.state === 'running' && findLines(text); if (!L) return false; const B = await within(Promise.all(L.map(async ([[p, o, n]]) => { const b = await packLoad(p); return b && decode(b.slice(o, o + n)); })), 4000).catch(() => null); if (gone()) return true; if (!B || B.some(b => !b)) return false;
  if (!VO.out) { VO.out = ac.createGain(); VO.out.connect(ac.destination); } const calm = G.save.set.calm, rate = calm ? .94 : 1, g = ac.createGain(); g.gain.value = vol; g.connect(VO.out); let t = ac.currentTime + .02, end = t; const S = B.map((b, i) => { const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(g); s.start(t); end = t + b.duration / rate; t = end + L[i][1] * (calm ? 2.2 : 1); return s; }); if (!own) return true;
  VO.src = S; const len = end - ac.currentTime; if (G.blip) G.blip.talk = len; await new Promise(r => { VO.done = r; S[S.length - 1].onended = r; setTimeout(r, len * 1000 + 1500); }); if (!gone() && G.blip) G.blip.talk = 0; return true;
}
const stopLine = () => { VO.n++; VO.src.forEach(s => { try { s.stop(); } catch (e) { } }); VO.src = []; VO.done?.(); };
// Says it out loud. Resolves when done (or right away with the voice off).
G.speak = async text => {
  const S = G.save.set, est = 350 + text.length * 62; if (G.blip) G.blip.talk = est / 1000; G.hush(); if (!S.voice || !S.sound) return new Promise(r => setTimeout(r, Math.min(1500, est * .5)));
  if (S.vname === '' && await playLine(text)) return; G.onMiss?.(text); return phoneSay(text);
};
const phoneSay = text => new Promise(res => {
  if (!('speechSynthesis' in window)) { setTimeout(res, 1500); return; } if (!G.voices.length) loadV(); const S = G.save.set, est = 350 + text.length * 62;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[“”"]/g, '')); const v = G.voices.find(v => v.name === S.vname) || autoV; if (v) { u.voice = v; u.lang = v.lang; } u.rate = S.calm ? .88 : .96; let done = 0; const end = () => { if (!done) { done = 1; if (G.blip) G.blip.talk = 0; res(); } }; u.onend = u.onerror = end; setTimeout(end, est * 1.8 + 1500); G._u = u; speechSynthesis.speak(u); } catch (e) { res(); }
});
G.hush = () => { stopLine(); try { speechSynthesis.cancel(); } catch (e) { } };
