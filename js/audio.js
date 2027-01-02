// Cold Steel: every sound is synthesised, until a recording takes its place: from js/sounds.js (for everyone) or the Sounds screen (this device).
// id, name, where it plays, seconds that suit it, loudness of a recording
const SOUNDS = [
  ['step', 'Mech footstep', 'Every step of every mech; lower for heavy ones', .5, .7], ['stub', 'Stubber round', 'Each round of rapid fire, ten a second', .3, .4], ['gun', 'Cannon shot', 'Autocannons, tanks, infantry; lower for bigger guns', 1, .85], ['rail', 'Rail lance', 'Rail lance shot', 1.5, 1], ['beam', 'Laser beam', 'Lasers and las-cannons; lower for bigger ones', .6, .55], ['plas', 'Plasma shot', 'Plasma guns and orbs', .8, .8],
  ['arc', 'Electric arc', 'Lightning weapons, stuns, sparks, hacking', .5, .6], ['flame', 'Flamethrower', 'Repeats quickly while a flamer burns', .4, .25], ['miss', 'Missile launch', 'Each missile or rocket leaving its rack', 1.2, .6], ['melee', 'Melee blow', 'Claws, blades, rams, bites', .8, .85], ['hit', 'Hit on armour', 'Each shot that strikes a mech', .4, .5], ['boom', 'Explosion', 'Shells, missiles, wrecks, barrels; lower for bigger ones', 2.5, 1], ['crash', 'Collapse', 'Buildings and walls falling, parts torn off', 2, .9],
  ['down', 'Mech destroyed', 'A mech dies', 2.5, 1], ['warn', 'Warning', 'Heat, ammunition and damage alarms', .6, .35], ['lock', 'Target lock', 'A target is locked', .2, .2], ['loot', 'Salvage', 'A part is picked up', .6, .3], ['ui', 'Button press', 'Menus', .1, .22], ['ok', 'Confirmed', 'Buying, selling, saving', .4, .3], ['no', 'Refused', 'Something is not possible', .3, .3], ['win', 'Victory', 'The end of a won battle', 4, .5], ['lose', 'Defeat', 'The end of a lost battle', 4, .5],
  ['music-menu', 'Menu music', 'Loops in the menus', 120, 1], ['music-fight', 'Battle music', 'Loops during battles', 120, 1],
  ['thunder', 'Thunder', 'Each lightning strike in a thunderstorm', 3, .9], ['roar', 'Xenoid roar', 'A xenoid attacks, now and then; lower for heavy ones', 2, .75], ['cry', 'Xenoid cry', 'A xenoid loses a limb or dies', 2, .8], ['babble', 'Tenant talk', 'A Tenant insults you on the radio', 2, .7], ['knock', 'Knocking', 'A Tenant moves into a wreck', 2, .8], ['lodge', 'Lights on', 'A wreck gets up with a Tenant in it', 2, .8], ['radio', 'Radio static', 'Under each new radio message', .9, .16],
  ['amb-rain', 'Rain', 'Loops in acid rain and thunderstorms', 30, 1], ['amb-wind', 'Wind', 'Loops in blizzards, gales and sandstorms', 30, .9], ['amb-factory', 'Factory hum', 'Loops in the city and the necropolis', 30, .5]];
const LOOPS = /^(music|amb)-/, FLAT = 'warn lock loot ui ok no win lose radio'.split(' '); // FLAT: menu and radio sounds, always at one level and pitch
// Which sound a file is for, from its name: gun.mp3, gun-2.wav, Gun (3).ogg
const soundOf = n => { const s = n.toLowerCase().replace(/^.*[\\/]/, '').replace(/\.\w+$/, '').replace(/[\s_-]*\(?\d*\)?$/, '').replace(/[\s_]+/g, '-'); return SOUNDS.find(q => q[0] === s || q[1].toLowerCase().replace(/ /g, '-') === s)?.[0]; };
const Snd = (() => {
  let ac, out, tape_, sfx, mus, big, ec, nz, timer, live = 0, mode = '', step = 0, next = 0; const vol = { sfx: .7, mus: .5 };
  // Everything that is heard, for a clip.
  const tap = () => { if (!ac) return null; if (!tape_) { tape_ = ac.createMediaStreamDestination(); out.connect(tape_); } return tape_.stream; };
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => { }); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 8; cp.release.value = .18; cp.connect(ac.destination); out = cp;
      sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(cp); mus.connect(cp); set();
      nz = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // Battle sounds go through 'big': an overdriven stage, so low notes also carry on small speakers, and a dark echo off the ruins. Menu sounds stay dry.
      big = ac.createGain(); const sh = ac.createWaveShaper(), lo = ac.createBiquadFilter(), wet = ac.createGain(), ir = ac.createBuffer(2, ac.sampleRate * 1.5, ac.sampleRate); ec = ac.createConvolver(); sh.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.4) * .48); lo.type = 'lowshelf'; lo.frequency.value = 130; lo.gain.value = 3;
      for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let y = 0; for (let i = 0; i < q.length; i++) { const u = i / q.length; y += (Math.random() * 2 - 1 - y) * (.35 - .3 * u); q[i] = i < ac.sampleRate * .03 ? 0 : y * (1 - u) ** 3; } } ec.buffer = ir; wet.gain.value = .38;
      big.connect(sh).connect(lo).connect(sfx); lo.connect(ec).connect(wet).connect(sfx);
      timer = setInterval(tick, 60); for (const k in raw) ready(k);
    } catch (e) { ac = null; }
  }
  function set(s, m) { if (s != null) vol.sfx = s; if (m != null) vol.mus = m; if (ac) { sfx.gain.value = vol.sfx; mus.gain.value = vol.mus * .5; } }
  function env(g, t, a, v, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function count(s) { live++; s.onended = () => { live--; }; }
  function noise(t, v, d, f, f2, type = 'lowpass', out = big) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nz; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d); env(g, t, .004, v, d); s.connect(q).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .05); count(s); }
  function tone(t, v, d, f, f2, type = 'square', out = big, a = .004) { const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); env(g, t, a, v, d); s.connect(g).connect(out); s.start(t); s.stop(t + a + d + .05); count(s); }
  // Thump: a falling low note with its octave. Ring: struck plate, partials that do not harmonise. Fine detail (ring, bits) is dropped when far away or when much is playing.
  function thump(t, v, d, f, f2) { tone(t, v, d, f, f2, 'sine', big, .002); tone(t, v * .3, d * .6, f * 2, f2 * 2, 'triangle', big, .002); }
  function ring(t, v, d, f) { if (v > .02 && live < 60) [1, 2.76, 5.4].forEach((k, i) => tone(t, v / (1 + i), d / (1 + i * .8), f * k, f * k * .985, 'sine', big, .002)); }
  function bits(t, v, d, n) { if (v > .03 && live < 60) for (let i = 0; i < n; i++) noise(t + Math.random() * d, v * (.4 + Math.random() * .6), .03 + Math.random() * .05, 900 + Math.random() * 2600, 400, 'bandpass'); }
  const last = {}, dry = (t, v, d, f, f2, type = 'square') => tone(t, v * 1.5, d, f, f2, type, sfx);
  const FX = {
    stub: (t, v) => { noise(t, .3 * v, .07, 3200, 500); tone(t, .3 * v, .05, 210, 70); },
    gun: (t, v, p) => { noise(t, .4 * v, .035, 5200, 2200, 'highpass'); noise(t, .55 * v, .2 * p, 1700 / p, 90); thump(t, 1 * v, .26 * p, 150 / p, 32); noise(t + .03, .2 * v, .5 * p, 480, 70); ring(t + .05, .07 * v, .2, 310 / p); },
    rail: (t, v) => { noise(t, .5 * v, .06, 7000, 3000, 'highpass'); tone(t, .3 * v, .4, 1900, 70, 'sawtooth'); thump(t, 1.2 * v, .6, 130, 25); noise(t, .4 * v, .7, 1100, 60); ring(t, .12 * v, .9, 190); },
    beam: (t, v, p) => { tone(t, .13 * v, .4 * p, 700 / p, 430 / p, 'sawtooth'); tone(t, .12 * v, .4 * p, 712 / p, 418 / p, 'sawtooth'); tone(t, .3 * v, .42 * p, 92 / p, 58 / p, 'sawtooth'); noise(t, .14 * v, .4 * p, 3400, 1500, 'bandpass'); },
    plas: (t, v) => { tone(t, .3 * v, .5, 320, 48, 'sawtooth'); thump(t, .7 * v, .4, 120, 30); noise(t, .4 * v, .5, 1100, 110); },
    arc: (t, v) => { for (let i = 0; i < 4; i++) noise(t + i * .05 + Math.random() * .04, (.6 - i * .1) * v, .07, 5200, 1100, 'bandpass'); tone(t, .3 * v, .32, 62, 48, 'sawtooth'); thump(t, .4 * v, .16, 120, 40); },
    flame: (t, v) => { noise(t, .17 * v, .16, 1000, 260); noise(t, .24 * v, .2, 240, 90); },
    miss: (t, v) => { thump(t, .5 * v, .2, 120, 38); noise(t, .4 * v, .65, 600, 2600, 'bandpass'); noise(t, .3 * v, .7, 420, 90); },
    melee: (t, v) => { noise(t, .5 * v, .08, 3400, 900, 'bandpass'); thump(t, .8 * v, .28, 130, 34); ring(t, .2 * v, .7, 146); noise(t + .05, .25 * v, .4, 900, 120); },
    hit: (t, v, p) => { noise(t, .3 * v, .06, 4000, 900, 'bandpass'); tone(t, .3 * v, .09, 190 * p, 60, 'triangle'); ring(t, .1 * v, .22, 430 * p); },
    boom: (t, v, p) => { noise(t, .5 * v, .04, 4200, 1500); noise(t, 1 * v, .6 * p, 1200, 48); thump(t, 1 * v, .6 * p, 105, 23); noise(t + .06, .45 * v, 1.3 * p, 230, 38); if (p > .6) bits(t + .15, .16 * v, .6 * p, 5); },
    crash: (t, v) => { noise(t, .7 * v, .6, 1500, 90); thump(t, .8 * v, .4, 90, 26); noise(t + .14, .5 * v, .7, 600, 60); ring(t + .02, .12 * v, .6, 97); bits(t + .1, .22 * v, .6, 6); },
    step: (t, v, p) => { thump(t, .6 * v, .17 * p, 98 / p, 27); noise(t, .24 * v, .1 * p, 620, 90); ring(t + .01, .035 * v, .16, 260 / p); if (p > 1) noise(t + .1, .035 * v, .12, 3200, 1800, 'bandpass'); }, ui: t => dry(t, .12, .05, 440, 330), ok: t => { dry(t, .13, .08, 330, 330); dry(t + .07, .13, .14, 495, 495); }, no: t => dry(t, .15, .16, 130, 90), warn: t => { dry(t, .16, .1, 620, 620); dry(t + .14, .16, .1, 620, 620); },
    thunder: (t, v) => { FX.arc(t, v); FX.boom(t, v * .7, .5); }, roar: (t, v, p) => { tone(t, .3 * v, .9, 150 / p, 55 / p, 'sawtooth', big, .08); noise(t, .3 * v, .9, 900, 200, 'bandpass'); }, cry: (t, v) => { tone(t, .25 * v, 1, 620, 170, 'sawtooth', big, .04); noise(t, .2 * v, .8, 2600, 700, 'bandpass'); }, babble: t => { for (let i = 0; i < 9; i++) { const f = 160 + Math.random() * 420; tone(t + i * .075, .07, .07, f, f * (.6 + Math.random() * .9), i % 3 ? 'square' : 'sawtooth', sfx); } noise(t, .07, .7, 1700, 900, 'bandpass', sfx); }, knock: (t, v, p) => [0, .17, .34].forEach(d => { thump(t + d, .6 * v, .12, 210 * p, 90 * p); noise(t + d, .16 * v, .06, 1500, 500, 'bandpass'); }), lodge: (t, v, p) => { tone(t, .16 * v, 1.2, 70 * p, 210 * p, 'sawtooth', big, .3); tone(t + .7, .1 * v, .5, 420 * p, 420 * p, 'sine', big, .05); }, radio: t => noise(t, .2, .35, 1500, 1300, 'bandpass', sfx),
    lock: t => dry(t, .09, .06, 1250, 1250), loot: t => [392, 523, 659].forEach((f, i) => dry(t + i * .07, .13, .12, f, f)), down: (t, v) => { tone(t, .3 * v, 1.1, 260, 32, 'sawtooth'); tone(t, .2 * v, 1.1, 174, 27, 'square'); thump(t + .85, .9 * v, .6, 85, 24); noise(t + .85, .5 * v, .9, 700, 50); }, win: t => [220, 277, 330, 440].forEach((f, i) => dry(t + i * .16, .16, .5, f, f)), lose: t => [220, 208, 165, 110].forEach((f, i) => dry(t + i * .24, .16, .6, f, f)),
  };
  // Captions (comfort.js) listen here, before anything depends on sound being there. at() names the place of the next sound; play uses it up, so it never reaches another one.
  let ear = null, from = null; const at = p => { from = p; }, listen = f => { ear = f; };
  function play(n, v = 1, p = 1, plain) { if (ear) ear(n, v, p, from); from = null; if (!ac || v < .03) return; const t = ac.currentTime, gap = n === 'hit' || n === 'step' ? .05 : .025; if (t - (last[n] || 0) < gap) return; last[n] = t; if (buf[n]?.length && !plain) return sample(n, t, v, p); FX[n]?.(t, v, p * (.93 + Math.random() * .14)); /* never twice the same */ }
  // Recordings. raw[id] holds files as { name, data }, data a data: address or an ArrayBuffer; buf[id] the decoded ones with a gain that evens out how loud they are and the silence to skip.
  const raw = {}, buf = {}, act = {}, ids = {}; let song = null;
  const bytes = async d => d instanceof ArrayBuffer ? d.slice(0) : Uint8Array.from(atob(d.slice(d.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer;
  async function ready(id) {
    if (!ac) return []; const me = ids[id] = (ids[id] || 0) + 1, out = [], bad = [], m = LOOPS.test(id), am = id.startsWith('amb-'), lv = SOUNDS.find(s => s[0] === id)[4];
    for (const r of raw[id] || []) try {
      const b = await ac.decodeAudioData(await bytes(r.data)), d = b.getChannelData(0), w = b.sampleRate / 20 | 0; let pk = 0, top = 0, all = 0; for (let i = 0; i < d.length; i += w) { let e = 0; const n = Math.min(w, d.length - i); for (let j = i; j < i + n; j++) { e += d[j] * d[j]; pk = Math.max(pk, Math.abs(d[j])); } all += e; top = Math.max(top, e / w); }
      if (pk < .001) throw Error('silent'); let i = 0; if (!m) while (Math.abs(d[i]) < pk * .03) i++; out.push({ b, off: Math.max(0, i / b.sampleRate - .004), g: m ? Math.min((am ? .05 * lv : .15) / Math.sqrt(all / d.length), .9 / pk) : Math.min(.23 * lv / Math.sqrt(top), .72 * lv / pk) });
    } catch (e) { bad.push(r.name); }
    if (ids[id] === me) buf[id] = out; return bad;
  }
  function pack(o) { for (const k in o) if (SOUNDS.some(s => s[0] === k)) { raw[k] = o[k].map((d, i) => ({ name: k + '-' + (i + 1), data: d })); ready(k); } }
  const put = (id, l) => { raw[id] = l; return ready(id); };
  function sample(n, t, v, p) {
    const l = act[n] ||= [], a = l.length > 5 && l.shift(), q = buf[n][Math.random() * buf[n].length | 0], s = ac.createBufferSource(), g = ac.createGain(), fight = !FLAT.includes(n); if (a) { a.g.gain.setTargetAtTime(0, t, .02); a.s.stop(t + .1); }
    s.buffer = q.b; if (fight) s.playbackRate.value = Math.min(1.6, Math.max(.55, p ** (n === 'hit' ? .35 : -.35))) * (.96 + Math.random() * .08); g.gain.value = q.g * (fight ? v : 1); s.connect(g).connect(sfx); if (fight) { const e = ac.createGain(); e.gain.value = .35; g.connect(e).connect(ec); } const me = { s, g }; l.push(me); s.onended = () => { const i = l.indexOf(me); if (i >= 0) l.splice(i, 1); }; s.start(t, q.off);
  }
  let mood = 1, moodTo = 1; const loud = () => mode === 'fight' ? [.5, .75, 1, 1][moodTo] : 1; // how tense a battle sounds, 0 to 3 (Comfort.danger)
  function track() {
    const q = mode && vol.mus ? buf['music-' + mode]?.[0] : null; if (song?.q === q || !song && !q) { if (song && song.m !== loud()) { song.m = loud(); song.g.gain.setTargetAtTime(q.g * song.m, ac.currentTime, .8); } return !!q; } const t = ac.currentTime; if (song) { song.g.gain.setTargetAtTime(0, t, .25); song.s.stop(t + 1.5); song = null; }
    if (q) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = q.b; s.loop = true; g.gain.setValueAtTime(0, t); const m = loud(); g.gain.linearRampToValueAtTime(q.g * m, t + .5); s.connect(g).connect(mus); s.start(t); song = { q, s, g, m }; } return !!q;
  }
  // Weather and places: quiet loops under a battle, faded in and out. want names the ones that should sound; a loop stops by itself when its recording changes.
  const beds = {}; let want = [];
  function under() {
    const t = ac.currentTime; for (const k in beds) if (!want.includes(k) || beds[k].q !== buf[k]?.[0]) { beds[k].g.gain.setTargetAtTime(0, t, .4); beds[k].s.stop(t + 2.5); delete beds[k]; }
    for (const k of want) { const q = !beds[k] && vol.sfx && buf[k]?.[0]; if (!q) continue; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = q.b; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(q.g, t + 1.5); s.connect(g).connect(sfx); s.start(t, Math.random() * q.b.duration * .8); beds[k] = { q, s, g }; }
  }
  // Dirge in D minor: organ pad and bell on menus, driving bass and war drum in battle.
  const hz = n => 440 * 2 ** ((n - 69) / 12), CH = [[38, 53, 57, 62], [34, 53, 58, 62], [36, 52, 55, 60], [33, 52, 57, 61]];
  const LEAD = [74, 0, 0, 72, 0, 0, 69, 0, 70, 0, 69, 0, 65, 0, 0, 0, 67, 0, 0, 70, 0, 0, 72, 0, 69, 0, 67, 0, 64, 0, 61, 0];
  // The radio in Quarters: made up as it goes. Each plays one step at time t and says how long it lasts.
  const PENT = [57, 60, 62, 64, 67, 69, 72, 74]; let walk = 3; const RADIO = {
    'r-night': (t, s) => { const c = CH[(s >> 4) % 4], b = s % 16; if (!b) c.forEach((n, i) => tone(t + i * .09, .06, 5.4, hz(n), hz(n), 'triangle', mus, .5)); if (b === 8) tone(t, .22, 1.4, hz(c[0]), hz(c[0]), 'sine', mus, .02); if (b % 4 === 2) noise(t, .035, .09, 7000, 5000, 'highpass', mus); if (Math.random() < (b % 2 ? .16 : .42)) { walk = clamp(walk + (Math.random() * 5 | 0) - 2, 0, 7); tone(t, .1, 1.3, hz(PENT[walk]), hz(PENT[walk]), 'sine', mus, .02); tone(t + .28, .035, 1, hz(PENT[walk]), hz(PENT[walk]), 'sine', mus, .02); } return .36; },
    'r-march': (t, s) => { const b = s % 8, bar = (s >> 3) % 8, r = [50, 50, 55, 50, 57, 55, 50, 57][bar]; if (b % 4 === 0) { tone(t, .28, .2, hz(r - 12 + (b ? 7 : 0)), hz(r - 12 + (b ? 7 : 0)), 'square', mus, .01); tone(t, .5, .12, 110, 45, 'sine', mus); } if (b % 4 === 2) for (const n of [r + 4, r + 7]) tone(t, .07, .12, hz(n), hz(n), 'square', mus, .01); if (b % 2 === 0 || b === 7) noise(t, b % 4 === 2 ? .16 : .06, .07, 3000, 1800, 'bandpass', mus); if (b === 0) walk = [0, 4, 7, 12][Math.random() * 4 | 0]; if (b < 6 && Math.random() < .75) { const n = r + 12 + [walk, walk, 4, 7, 9, 12][Math.random() * 6 | 0]; tone(t, .12, .22, hz(n), hz(n), 'sawtooth', mus, .02); } return .17; },
    'r-all': (t, s) => { if (s % 16 === 0) for (const n of [38, 50, 57]) tone(t, .05, 4.6, hz(n), hz(n), 'triangle', mus, .6); if (s % 8 < 5) { const f = [150, 134, 168, 120, 150][s % 8] * (1 + (s >> 3) % 3 * .06); for (let i = 0; i < 6; i++) tone(t + i * .017, .035, .2, f * (1 + i * .5), f * (.94 + i * .48), 'sawtooth', mus, .04); noise(t, .03, .16, 1500 + s * 7 % 9 * 90, 900, 'bandpass', mus); } return .28; },
    'r-num': (t, s) => { noise(t, .05, .34, 1400 + Math.random() * 900, 900, 'bandpass', mus); if (s % 40 < 4) tone(t, .1, .28, hz([72, 76, 79, 72][s % 40]), hz([72, 76, 79, 72][s % 40]), 'sine', mus, .02); else if (s % 5 < 4 && s % 40 > 7) { const f = 120 + (s * 7 % 5) * 9; for (const k of [1, 2.2, 5.1]) tone(t + .03, .07 / k, .17, f * k * 2, f * k * 1.7, 'sawtooth', mus, .03); } return .3; },
  };
  function tick() {
    under();
    if (track() || !mode || !vol.mus) { next = 0; return; } if (RADIO[mode]) { if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + .2) next += RADIO[mode](next, step++); return; } const fight = mode === 'fight', dt = fight ? .135 : .25; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .2) {
      const t = next, b = step % 16, c = CH[(step >> 4) % 4], sec = (step >> 6) % 3; if (b === 0 || moodTo > mood && b === 8) mood = moodTo;
      if (b === 0) c.slice(1).forEach(n => tone(t, fight ? .05 : .08, dt * 16, hz(n - (fight ? 0 : 12)), hz(n - (fight ? 0 : 12)), 'sawtooth', mus, .3));
      if (fight && !mood) { if (b === 0 || b === 10) tone(t, .22, dt * 5, hz(c[0]), hz(c[0]), 'triangle', mus, .04); if (b === 0) tone(t, .5, .3, 80, 30, 'sine', mus); if (b === 8 && sec) tone(t, .035, 1.4, hz(c[3] + 12), hz(c[3] + 12), 'sine', mus, .05); }
      else if (fight) { if (mood > 2) { if (b % 4 === 2) tone(t, .55, .12, 120, 34, 'sine', mus); if (b % 8 === 6 || b === 15) noise(t, .2, .09, 2400, 700, 'bandpass', mus); if (b % 4 === 0) tone(t, .07, dt * 3, hz(c[1 + (b >> 2) % 3] + 12), hz(c[1 + (b >> 2) % 3] + 12), 'sawtooth', mus, .02); } if ((mood > 1 ? [0, 3, 6, 8, 10, 11, 14] : [0, 6, 8, 14]).includes(b)) tone(t, .3, dt * .9, hz(c[0] + (b === 14 ? 12 : 0)), hz(c[0]), 'square', mus); if (b % 8 === 0) tone(t, .8, .16, 120, 34, 'sine', mus); if (b % 8 === 4) noise(t, .35, .13, 1800, 500, 'bandpass', mus); if (b % 2) noise(t, .06, .03, 8000, 6000, 'highpass', mus); if (mood > 2 || mood > 1 && sec) { const n = LEAD[step % 32]; if (n) tone(t, .11, dt * 2.4, hz(n), hz(n), 'square', mus, .01); } }
      else { if (b === 0) tone(t, .35, dt * 14, hz(c[0]), hz(c[0]), 'triangle', mus, .05); const n = LEAD[(step >> 1) % 32]; if (step % 2 === 0 && n && sec) { tone(t, .09, 1.6, hz(n), hz(n), 'triangle', mus); tone(t, .03, .9, hz(n + 19), hz(n + 19), 'sine', mus); } if (b === 0 && !sec) tone(t, .5, .5, 70, 28, 'sine', mus); }
      step++; next += dt;
    }
  }
  return { mood: v => { if (v !== undefined) moodTo = v; return moodTo; }, init, tap, set, play, at, listen, vol, pack, put, raw, buf, beds, amb: l => { want = l; }, music: m => { if (m !== mode) { mode = m; step = 0; } }, stop: () => ac?.suspend().catch(() => { }) };
})();
