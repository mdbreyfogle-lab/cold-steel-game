// Cold Steel: The Long Echo, the fourth campaign. Always the same ford; every run is recorded and walks again beside the next one.
// S.echo: st missions done, sc scenes seen, me machine, tapes the run kept of each mission, run the finished parts of mission 3, kept echoes brought through mission 4, end bits of endings seen.
// A tape: id machine, p ten samples a second of x, y and torso (two letters each), f shots (time in 30ths, weapon), k the moment that counts, m the mast.
const ECHO_FOE = palOf('#5a4038', '#a9d4ee', 'gRed'), ECHO_PAL = palOf('#4a6878', '#a9d4ee', 'gBlue'), ECHO_ME = ['templar', 'harrow', 'bastion'];
const ECHO_PREMISE = 'You die at Halm Ford on a wet morning. Then it is that morning again, and somebody who drives exactly like you is already walking out of the yard.';
const Tape = (() => {
  const A = Array.from({ length: 91 }, (_, i) => String.fromCharCode(i + 35 + (i > 56))).join(''), N = A.length, put = v => { v = clamp(Math.round(v), 0, N * N - 1); return A[v / N | 0] + A[v % N]; }, get = (s, i) => A.indexOf(s[i]) * N + A.indexOf(s[i + 1]);
  return {
    MAX: 2400, start: m => ({ id: m.ch.id, p: '', f: '', k: 0, m: 0, n: 0, s: 0 }),
    add(t, m) { if (t.n >= (t.max || this.MAX)) return; t.p += put(m.x) + put(m.y) + put(((m.torso % TAU) + TAU) % TAU * 1000); t.n++; }, shot(t, at, i) { if (t.f.length < 9000 && i < N) t.f += put(at * 30) + A[i]; },
    // Position at time s, between two samples; null after the end.
    at(t, s) { const u = s * 10, i = u | 0, f = u - i, j = Math.min(i + 1, t.n - 1); if (i >= t.n) return null; const a = i * 6, b = j * 6, r = get(t.p, a + 4) / 1000; return { x: lerp(get(t.p, a), get(t.p, b), f), y: lerp(get(t.p, a + 2), get(t.p, b + 2), f), a: r + angDiff(r, get(t.p, b + 4) / 1000) * f }; },
    shots(t) { const o = []; for (let i = 0; i + 2 < t.f.length; i += 3) o.push([get(t.f, i) / 30, A.indexOf(t.f[i + 2])]); return o; }, end: t => t.n / 10,
    // Only sound tapes come back from a save.
    clean(t, ok = id => ECHO_ME.includes(id), max = this.MAX) { if (!t || !ok(t.id) || typeof t.p !== 'string' || typeof t.f !== 'string' || t.p.length % 6 || t.f.length % 3 || t.p.length < 60 || t.p.length > max * 6 || t.f.length > 9003 || [...t.p + t.f].some(c => !A.includes(c))) return null; return { id: t.id, p: t.p, f: t.f, n: t.p.length / 6, k: clamp(+t.k || 0, 0, 600), m: clamp(t.m | 0, 0, 2), s: clamp(+t.s || 0, 0, 1e5) }; }
  };
})();
// A ghost: it walks its tape whatever happens around it.
function ghost(B, t, i, o = {}) { const s = Tape.at(t, 0), m = new Mech(CHASSIS[t.id], stock(t.id), o.side || 0, o.x ?? s.x, o.y ?? s.y, o.pal || (o.side ? ECHO_FOE : ECHO_PAL), null); m.name = 'Echo ' + (i + 1); m.tape = t; m.fire = Tape.shots(t); m.torso = m.leg = s.a; B.tune(m); B.mechs.push(m); return m; }
// Rain for the eye only: the weather with rules would strike ghosts that lived through it the first time.
function echoSetup(B) { const M = B.cfg.mission; if (M.sky || M.biome === 'forest') B.wx = M.sky ? { ...B.wx, name: 'Mist', fx: M.sky } : { ...B.wx, name: 'Rain', fx: WEATHER.storm.fx, amb: 'amb-rain' }; B.rec = Tape.start(B.me); B.recT = 0; B.gh = M.none || M.own || M.sky ? [] : B.cfg.echo.map((t, i) => ghost(B, t, i, { side: M.side })); if (M.scale) for (const g of B.gh) for (const c of COMPS) g.arn[c] *= M.scale; }
// The time on a ghost's own tape: off seconds late, or up and down for ever (loop).
const tapeT = (B, m) => { let t = B.t - (m.off || 0); if (m.loop) { const e = Tape.end(m.tape) - .2; t %= 2 * e; if (t > e) t = 2 * e - t; } return Math.max(0, t); };
// In place of control(): where the tape goes next. echoTick puts the ghost exactly on its track after the step.
function mime(B, m, dt) { const u = tapeT(B, m), a = Tape.at(m.tape, u), b = (B.t < (m.off || 0) ? a : m.loop && tapeT(B, { ...m, off: (m.off || 0) + .1 }) > u ? Tape.at(m.tape, Math.max(0, u - .15)) : Tape.at(m.tape, u + .15)) || a; if (!a) { m.ix = m.iy = 0; m.aimA = m.torso; return; } const d = Math.hypot(b.x - a.x, b.y - a.y); m.ix = d > 1 ? (b.x - a.x) / d : 0; m.iy = d > 1 ? (b.y - a.y) / d : 0; m.aimA = a.a; m.down = 0; m.heat = 0; while (!m.loop && B.t >= (m.off || 0) && m.fire.length && m.fire[0][0] <= u) { const w = m.w[m.fire.shift()[1]]; if (w) { w.cd = 0; if (w.d.au) m.ammo[w.d.type] = m.ammoX[w.d.type]; m.torso = a.a; B.fire(m, w); m.heat = 0; } } }
function echoTick(B) {
  if (!B.me.dead && !B.over && B.t >= B.recT) { B.recT += .1; Tape.add(B.rec, B.me); }
  for (const m of B.gh) { if (m.dead || !m.tape) continue; const a = Tape.at(m.tape, tapeT(B, m)); if (a) { m.x = a.x; m.y = a.y; m.torso = a.a; if (m.peek > B.t) m.torso = Math.atan2(B.me.y - m.y, B.me.x - m.x); } }
}
// The end of the tape is where that run died. Whoever is brought past it wakes up and thinks for itself.
function wake(B, m, d) { m.tape = null; for (const c of COMPS) if (m.str[c] > 0) m.arn[c] = Math.max(m.arn[c], m.arx[c] * .6); B.brain(m, d || { ...DIFF.hard, dmg: .8, arm: 1 }); if (d) m.dm = d.dmg; B.flash(m.x, m.y, 70, '#a9d4ee'); B.toast(m.name + ' wakes up', '#a9d4ee'); Snd.play('ok'); }
// An echo that turns on you, and what a tape says about its driver: how much it moved and how often it fired.
function hostile(B, m, d) { m.tape = null; m.lamp = null; m.side = 1; B.brain(m, d); m.dm = d.dmg; m.vis = true; }
function stir(B, g, q) { hostile(B, g, B.cfg.mission.foe); g.ai.order = q; g.ai.goal = [q.x, q.y]; B.flash(g.x, g.y, 60, '#f0a070'); if (B.once('stir')) { B.say('Echo', 'It is you. You brought it here.'); B.toast('They are awake', '#e8553a'); Snd.play('warn'); } }
function style(t, d) { let s = 0; for (let i = 10; i < t.n; i += 10) { const a = Tape.at(t, i / 10 - 1), b = Tape.at(t, i / 10); s += Math.hypot(b.x - a.x, b.y - a.y); } const v = s / (t.n / 10), f = t.f.length / 3 / (t.n / 10); return { ...d, trig: d.trig * clamp(.75 + f * .25, .8, 1.3), think: d.think * clamp(1.3 - v / 90, .6, 1.2) }; }
const HALM = { map: 'cross', seed: 91001 }, clock = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;
// The morning itself, the same in missions 1 and 2: raiders, three haulers over the middle bridge, then the river.
function morning(B, dt) {
  const y = B.plan.bridge[1]; for (const [i, t, ids] of [[0, 5, ['jackal', 'rockets']], [1, 24, ['whippet', 'jackal']], [2, 42, ['harrow', 'rockets']]]) if (B.t > t && B.once('m' + i)) for (const [j, id] of ids.entries()) { const e = B.join(id, 1, MAPW - 120, y - 60 + j * 120 + i * 20, { pal: ENEMY_PAL[i] }); e.ai.goal = [MAPW / 2 + 130, y]; }
  B.van.forEach((v, i) => { if (!v.dead && !v.gone) { v.ai.goal = B.t > 12 + i * 7 ? [MAPW - 80, y] : [v.x, v.y]; if (v.x > MAPW / 2 + 260) { v.over = true; if (v.x > MAPW - 150) { B.mechs.splice(B.mechs.indexOf(v), 1); v.gone = true; } } } });
}
function convoy(B) { const y = B.plan.bridge[1]; B.van = [0, 1, 2].map(i => { const v = B.join('crawler', 0, 230 - i * 70, y + (i - 1) * 46, { pal: ALLY_PAL[0], name: 'Hauler ' + (i + 1), hp: 1.6 }); v.ai.passive = true; v.st.speed *= 1.5; return v; }); B.me.x = 420; B.me.y = y - 60; B.clearAt(B.me.x, B.me.y, 50); B.cam.x = B.me.x; B.cam.y = B.me.y; }
function rise(B, foe, hp) { const y = B.plan.bridge[1], m = new Mech(CHASSIS.urmaw, stock('urmaw'), 1, MAPW / 2 + 150, y, palOf('#3a4a44', '#7a9a8a', 'gTeal'), foe); m.name = 'The thing in the river'; B.clearAt(m.x, y, 50); for (const c of COMPS) { m.arn[c] = m.arx[c] *= hp; m.str[c] = m.stx[c] *= hp; } B.mechs.push(m); B.brain(m, foe); B.thing = m; for (let i = 0; i < 40; i++) B.part(m.x + $rand(-70, 70), y + $rand(-50, 50), $rand(4, 40), $rand(1, 2), 'smoke', $rand(10, 22), '#9ab8b8', $rand(-20, 20), 0, $rand(20, 60)); B.shake = 14; Snd.play('boom'); Snd.play('roar', 1, 2.4); B.toast('Something comes out of the river', '#e8553a'); return m; }
const ECHO = [
  {
    title: 'First Time', biome: 'forest', weather: 'clear', ...HALM, foe: { ...DIFF.medium, dmg: .13, arm: .5 }, won: 'And then it is morning',
    brief: 'A small job for Quill. Three haulers have to get over the middle bridge at Halm Ford, and somebody would rather they did not. Hold the bridge until the last one is across.',
    after: 'The haulers got over. You did not. You remember the river standing up, and rain, and then you were sitting in the yard with a cold cup in your hand and the same rain on the roof.',
    setup(B) { convoy(B); B.say('Quill', 'Three haulers, one bridge, {n}. You will be back for breakfast.'); },
    tick(B) { morning(B); if (!B.thing) { if (B.van.every(v => v.dead)) return 'loss'; if (B.van.every(v => v.dead || v.over) || B.t > 95) { B.rec.k = B.t; rise(B, { ...DIFF.hard, dmg: .9, arm: 1 }, 6); B.say('Quill', 'That is not on any list. {n}, that is not on any list!'); } } else { const T = B.thing; T.ai.goal = [B.me.x, B.me.y]; B.me.vis = true; if (B.t > B.rec.k + 25) T.st.dmg *= 1 + 1 / 300; if (B.t > B.rec.k + 80) B.kill(B.me, T); } return ''; },
    fall: B => B.thing ? 'win' : 'loss',
    goal: B => B.thing ? 'It is stronger than you. Make it count' : `Hold the bridge. Haulers across ${B.van.filter(v => v.over && !v.dead).length}/3`, marks: B => B.thing ? [B.thing] : B.van.filter(v => !v.dead && !v.gone).slice(0, 1),
  },
  {
    title: 'Second Time', biome: 'forest', weather: 'clear', ...HALM, need: [0], foe: { ...DIFF.medium, dmg: .13, arm: .5 },
    brief: 'The same morning. Out in the rain a machine is already walking to the bridge, and it stumbles where you stumbled. It does only what you did. Keep it alive past the moment you died, and it may do something else.',
    after: 'It stood there in the rain with one arm smoking and turned its head to look at you. It did not say anything. You would not have known what to say either.',
    setup(B) { convoy(B); B.me.x = 330; B.me.y += 130; B.clearAt(B.me.x, B.me.y, 50); B.cam.x = B.me.x; B.cam.y = B.me.y; B.say('Quill', 'Three haulers, one bridge, {n}. You will be... have we done this?'); },
    tick(B) {
      morning(B); const g = B.gh[0], end = Tape.end(g.tape || B.cfg.echo[0]); if (g.dead) { B.say('Quill', 'The other one is down. Who was in the other one?'); return 'loss'; }
      if (!B.thing && B.t >= B.cfg.echo[0].k) { rise(B, { ...DIFF.medium, dmg: .45, arm: 1 }, 1.7); B.say('Quill', 'It will die there. I do not know how I know that. Get between them!'); } if (B.thing && !B.thing.dead) B.thing.ai.goal = g.tape ? [g.x, g.y] : [B.me.x, B.me.y];
      if (g.tape && B.t >= end) { wake(B, g); B.say('Quill', 'It should have fallen over by now. Both of you, at the big one!'); } return B.thing?.dead && !g.tape ? 'win' : '';
    },
    goal: B => { const g = B.gh[0], q = Math.round((1 - wear(g)) * 100); return g.tape ? `Guard your echo, ${q}%. ${clock(B.t)} of ${clock(Tape.end(g.tape))}` : `Kill the thing in the river. Echo ${q}%`; }, marks: B => B.gh[0].tape ? [B.gh[0]] : [B.thing],
  },
  {
    title: 'Company of One', biome: 'forest', weather: 'clear', ...HALM, runs: 3, foe: { ...DIFF.medium, dmg: .14, arm: .5 },
    brief: 'Three masts across the river called that thing here. All three have to fall within ten seconds of each other, and there is one of you. So do it three times. Each run takes one mast, while the runs before it take theirs.',
    after: 'Three masts, one after the other, like somebody closing a book. All three of you stood and listened to it. Then two of you were not there any more, and it was raining on the place where they had been.',
    setup(B) {
      const n = B.cfg.echo.length, y = B.plan.bridge[n ? [0, 1, 2].find(i => !B.cfg.echo.some(t => t.m === i)) : 1]; B.masts = [[1330, B.plan.bridge[0] + 40], [1440, B.plan.bridge[1]], [1330, B.plan.bridge[2] - 40]].map(([x, y]) => ({ x, y, o: B.erect('dish', x, y, 120, 46), down: 0 })); B.me.x = 460; B.me.y = clamp(y, 160, MAPH - 160); B.clearAt(B.me.x, B.me.y, 50); B.cam.x = B.me.x; B.cam.y = B.me.y;
      for (const [i, a] of [['jackal', 'rockets'], ['whippet', 'rockets'], ['jackal', 'rockets']].entries()) a.forEach((id, j) => B.post(id, B.masts[i].x - 130 + j * 70, B.masts[i].y + (j ? 60 : -50), { pal: ENEMY_PAL[i] })); B.say('Quill', ['One mast, {n}. Any one. And please remember what time it was.', 'You are already out there. Take another one, at the same time.', 'That is two of you. I have stopped writing this down.'][n]);
    },
    tick(B) {
      const L = B.cfg.echo, n = L.length, last = n ? Math.max(...L.map(t => t.k)) : 0, first = n ? Math.min(...L.map(t => t.k)) : 0;
      B.gh.forEach((g, i) => { const M = B.masts[L[i].m]; if (B.t < L[i].k) { if (g.dead) B.fail ||= g.name + ' fell too early'; } else if (!M.down && !g.dead) { M.o.hp = Math.min(M.o.hp, 1); B.hurt(M.o, 1e6, g); } });
      B.masts.forEach((M, i) => { if (!M.down && M.o.hp <= 0) { M.down = B.t; Snd.play('ok'); B.toast('Mast down at ' + clock(B.t), '#a9d4ee'); if (!B.rec.k && !L.some(t => t.m === i)) { B.rec.k = B.t; B.rec.m = i; } } else if (M.down && B.t > M.down + 10 && !B.rec.k) { M.down = 0; M.o = B.erect('dish', M.x, M.y, 120, 46); B.toast('They have put a mast up again', '#e8553a'); } });
      const k = B.rec.k; if (n && k && Math.max(last, k) - Math.min(first, k) > 10) B.fail ||= k > last ? 'Too late' : 'Too early'; if (n && !k && B.t > first + 10) B.fail ||= 'Too late'; if (!n && B.t > 100) B.fail ||= 'The morning is over';
      if (B.fail) { B.toast(B.fail, '#e8553a'); return 'loss'; } if (!k || B.t < Math.max(last, k) + 2) return ''; if (n < 2) B.again = true; return 'win';
    },
    goal: B => { const L = B.cfg.echo, n = L.length; if (!n) return 'Run 1 of 3: bring down any mast'; const a = Math.max(...L.map(t => t.k)) - 10, b = Math.min(...L.map(t => t.k)) + 10; return `Run ${n + 1}: mast at ${clock(Math.max(0, Math.ceil(a)))} to ${clock(b)}. Now ${clock(B.t)}`; }, marks: B => B.masts.filter((M, i) => !M.down && !B.cfg.echo.some(t => t.m === i)),
  },
  {
    title: 'Out of Turn', biome: 'mire', weather: 'fog', ...HALM, need: [0, 1, 2], foe: { ...DIFF.medium, dmg: .3, arm: .8 }, scale: .4,
    brief: 'A hundred years on, the yard has a tree through it. The echoes are rusting and still keep their appointments. Scavengers have learned the timetable and wait where an echo is going to be. They set out twenty seconds apart. If one falls before its time, every echo made after it is gone.',
    after: 'The scavengers had a clock with them, a good one, set to a morning a hundred years ago. Quill wanted to keep it. You asked Quill to leave it where it was.',
    setup(B) {
      B.gh.forEach((g, i) => { g.off = i * 20; g.end = Math.min(Tape.end(g.tape), 90); }); B.kept = 0; B.trap = []; const S = [['jackal', 'rockets'], ['carrion', 'rifles'], ['templar'], ['jackal', 'gull'], ['harrow'], ['jackal', 'carrion'], ['templar', 'rockets']]; let k = 0;
      B.gh.forEach((g, i) => { for (const f of i ? [.4, .85] : [.3, .6, .9]) { const p = Tape.at(g.tape, g.end * f); if (p) B.trap.push({ t: Math.max(4, g.off + g.end * f - 13), x: p.x, y: p.y, g, ids: S[k++ % S.length] }); } }); B.trap.sort((a, b) => a.t - b.t);
      B.me.x = 330; B.me.y = 760; B.clearAt(B.me.x, B.me.y, 50); B.cam.x = B.me.x; B.cam.y = B.me.y; B.say('Quill', 'There are three of you down there, {n}, and somebody has been taking notes.');
    },
    tick(B) {
      while (B.trap.length && B.t > B.trap[0].t) { const q = B.trap.shift(); if (!B.gh.includes(q.g) || q.g.done) continue; q.ids.forEach((id, j) => { const s = q.x > MAPW / 2 ? 1 : -1, e = B.join(id, 1, q.x + s * (190 + j * 40), q.y - 90 + j * 150, { pal: ENEMY_PAL[1], name: 'Scavenger' }); e.ai.goal = [q.x, q.y]; e.ai.order = q.g; e.vis = true; }); B.mark4 = { x: q.x, y: q.y, t: B.t + 14 }; B.toast('Ambush ahead of ' + q.g.name, '#e8553a'); Snd.play('warn'); }
      for (const [i, g] of B.gh.entries()) {
        if (g.done) continue; if (g.dead) { g.done = true; for (const h of B.gh.slice(i + 1)) if (!h.done) { h.done = true; B.flash(h.x, h.y, 70, '#a9d4ee'); B.mechs = B.mechs.filter(m => m !== h); } B.toast('Every echo after it is gone', '#e8553a'); B.say('Quill', 'The later ones just went out. Like lamps.'); }
        else if (tapeT(B, g) >= g.end) { g.done = true; g.tape = null; B.kept++; B.flash(g.x, g.y, 70, '#a9d4ee'); B.mechs = B.mechs.filter(m => m !== g); B.toast(g.name + ' kept its appointment', '#a9d4ee'); Snd.play('ok'); }
      }
      return B.gh.every(g => g.done) ? B.kept ? 'win' : 'loss' : '';
    },
    goal: B => `Guard your echoes. ${B.gh.filter(g => !g.done).map(g => `${g.name.slice(5)}: ${Math.round((1 - wear(g)) * 100)}%`).join(', ')}. Kept ${B.kept}`, marks: B => B.mark4 && B.mark4.t > B.t ? [B.mark4] : B.gh.filter(g => !g.done).slice(0, 1),
  },
  {
    title: 'It Turned Its Head', biome: 'mire', weather: 'clear', ...HALM, need: [0], sky: ['#c8c8d0', 9, 2, 2, 1, .5, '#8a8c9830'], foe: { ...DIFF.hard, dmg: .62, arm: 1 },
    brief: 'Five of you go round the ford in step. One of them has stopped repeating. It is copying the others, and it would like to know what you are. Watch them. Four never look at you. Shoot the one that does. Shoot the wrong one and it was only you.',
    after: '"How long have you been awake?" you asked it, afterwards. It took a while to find the switch for the radio. "Since the second time," it said. "You were so busy."',
    setup(B) {
      const y0 = B.plan.bridge[0], y1 = B.plan.bridge[1], P = [[540, y1], [1250, y1], [1250, y0], [540, y0]], L = P.map((p, i) => { const q = P[(i + 1) % 4]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), all = L.reduce((a, b) => a + b), on = s => { s = (s % all + all) % all; let i = 0; while (s > L[i]) s -= L[i++]; const p = P[i], q = P[(i + 1) % 4], f = s / L[i]; return { x: lerp(p[0], q[0], f), y: lerp(p[1], q[1], f), h: Math.atan2(q[1] - p[1], q[0] - p[0]) }; };
      for (let s = 0; s < all; s += 40) { const p = on(s); B.clearAt(p.x, p.y, 34); } const id = B.cfg.echo[0].id; B.gh = [0, 1, 2, 3, 4].map(i => { const t = Tape.start({ ch: { id } }); for (let k = 0; k < 2100; k++) { const p = on(k * 3.8 - i * 105); Tape.add(t, { x: p.x, y: p.y, torso: p.h + Math.sin(k * .07) * .5 }); } const g = ghost(B, t, i, { side: 1, pal: ECHO_PAL }); g.full = COMPS.reduce((s, c) => s + g.arn[c] + g.str[c], 0); return g; });
      B.odd = B.gh[Math.random() * 5 | 0]; B.glance = 7; B.wrong = 0; B.me.x = 860; B.me.y = (y0 + y1) / 2 + 30; const D = B.isDeep(B.me.x, B.me.y) ? 1080 : 860; B.me.x = D; B.clearAt(B.me.x, B.me.y, 50); B.cam.x = B.me.x; B.cam.y = B.me.y; B.say('Quill', 'Five of you, {n}, all in step. I do not like how well they do it.');
    },
    tick(B) {
      const o = B.odd, m = B.me; if (!B.found) {
        for (const g of B.gh) if (!g.dead) g.ping = B.t + 1; if ((B.glance -= 1 / 60) < 0) { B.glance = $rand(5, 8.5); o.peek = B.t + 1.3; if (B.t > 80 && !B.los(o.x, o.y, m.x, m.y)) { o.shoot = B.t + .8; if (B.once('hit')) B.say('Quill', 'Who fired that?'); } } if (o.shoot && B.t > o.shoot) { o.shoot = 0; o.torso = Math.atan2(m.y - o.y, m.x - o.x); for (const w of o.w.slice(0, 2)) { w.cd = 0; B.fire(o, w); } o.heat = 0; }
        for (const g of B.gh) { if (g.dead && !g.said || !g.dead && COMPS.reduce((s, c) => s + g.arn[c] + g.str[c], 0) < g.full * .95) { if (g === o) { B.found = 1; break; } g.said = true; if (!g.dead) B.kill(g, null); B.wrong++; g.full = 0; B.toast('That one was only you', '#e8553a'); B.say('Quill', ['It did not even turn round.', 'Please be sure, next time.', ''][B.wrong - 1] || 'Oh, {n}.'); for (const c of COMPS) o.arn[c] = o.arx[c] *= 1.2; o.full = COMPS.reduce((s, c) => s + o.arn[c] + o.str[c], 0); } }
        if (B.wrong > 2) return 'loss'; if (B.t > 170) { B.found = 2; B.say('Quill', 'It has found you first!'); }
        if (B.found) { for (const g of B.gh) if (g !== o && !g.dead) { g.side = 0; } hostile(B, o, B.cfg.mission.foe); if (B.found === 2) for (const c of COMPS) o.arn[c] = o.arx[c] *= 1.35; B.toast('It has stopped pretending', '#f0c876'); Snd.play('warn'); }
      } return o.dead ? 'win' : '';
    },
    goal: B => B.found ? 'It is awake. Bring it down' : `One of the five looks at you. Wrong shots ${B.wrong}/3`, marks: B => B.found ? [B.odd] : [],
  },
  {
    title: 'Best Work', biome: 'waste', weather: 'clear', ...HALM, need: [0, 1, 2, 3], foe: { ...DIFF.hard, dmg: .37, arm: .68 },
    brief: 'Two hundred years on. They have worked out who keeps sending them to die. The two best runs you ever made are walking their old roads, and when they see you they will stop. Whatever you did well, they do. Until they notice you they do not dodge, so remember where you left yourself open.',
    after: 'You had always wondered what it was like, being on the other side of you. It is a good deal quicker than it feels from inside.',
    pick: T => [...T].sort((a, b) => b.s - a.s).slice(0, 2), side: 1, scale: .7,
    setup(B) { B.me.x = 1600; B.me.y = MAPH / 2; B.clearAt(B.me.x, B.me.y, 50); B.cam.x = B.me.x; B.cam.y = B.me.y; for (const [i, g] of B.gh.entries()) { g.name = i ? 'Your second best' : 'Your best run'; g.full = wear(g); } B.say('Quill', 'I have the old recordings here. You were very good, {n}. I am sorry.'); },
    tick(B) { for (const g of B.gh) if (g.tape && !g.dead) { if (B.t < 90) g.ping = B.t + 1; const d = Math.hypot(g.x - B.me.x, g.y - B.me.y); if (wear(g) > g.full + .03 || B.t > 5 && d < 210 && !B.los(g.x, g.y, B.me.x, B.me.y) || tapeT(B, g) >= Tape.end(g.tape)) { hostile(B, g, style(g.tape, B.cfg.mission.foe)); B.toast(g.name + ' has seen you', '#e8553a'); Snd.play('warn'); if (B.once('w')) B.say('Echo', 'There you are. Is it our turn?'); } } return B.gh.every(g => g.dead) ? 'win' : ''; },
    goal: B => 'Beat your two best runs: ' + B.gh.filter(g => !g.dead).map(g => g.tape ? 'one repeating' : 'one awake').join(', '), marks: B => B.gh.filter(g => !g.dead),
  },
  {
    title: 'In the Order You Made Them', biome: 'salt', weather: 'clear', ...HALM, need: [0, 1, 2, 3], foe: { ...DIFF.hard, dmg: .27, arm: .53 },
    brief: 'Three hundred years on, the river is gone and the ford is salt. The echoes hunt you one at a time, oldest first. Each has watched the ones before it fail. They wear the machines you wore. There is nobody left to repair yours, but there is ammunition.',
    after: 'The fourth one knew everything the other three had tried. It stood for a moment before it fell, and lifted one hand off the controls, the way you do when you have understood something.',
    setup(B) { B.mechs = B.mechs.filter(m => !B.gh.includes(m)); B.gh = []; B.no4 = 0; B.next = 4; B.dist = 0; B.me.x = 460; B.me.y = MAPH / 2 + 40; B.clearAt(B.me.x, B.me.y, 50); B.cam.x = B.me.x; B.cam.y = B.me.y; B.say('Quill', 'They are standing in a line, {n}. They are being polite about it.'); },
    tick(B) {
      const m = B.me, e = B.foe7; if (e && !e.dead) { e.ai.goal = [m.x, m.y]; const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < 320) B.dist = lerp(B.dist || d, d, 1 / 400); return ''; } if (e && B.next == null) { B.no4++; B.next = 4; if (B.no4 > 3) return 'win'; for (const t of ['B', 'M']) m.ammo[t] = m.ammoX[t]; m.heat = 0; B.toast('Ammunition refilled, no repairs', '#f0c876'); }
      if (B.no4 > 3) return 'win'; if ((B.next -= 1 / 60) > 0) return ''; const i = B.no4, t = B.cfg.echo[i], F = B.cfg.mission.foe, g = ghost(B, t, i, { side: 1, x: clamp(m.x + (m.x > MAPW / 2 ? -480 : 480), 90, MAPW - 90), y: clamp(m.y + $rand(-160, 160), 120, MAPH - 100) }); B.clearAt(g.x, g.y, 40);
      hostile(B, g, { ...style(t, F), dmg: F.dmg + i * .035, err: [.15, .11, .07, .03][i], lead: [.5, .7, .85, 1][i] }); for (const c of COMPS) g.arn[c] = g.arx[c] *= F.arm + i * .06; if (i) { g.ai.pref = B.dist > 170 ? 70 : 230; B.say('Echo', B.dist > 170 ? 'You like to keep your distance. I noticed.' : 'You like to come close. I noticed.'); } B.foe7 = g; B.next = null; B.toast(`${g.name}, ${i + 1} of 4`, '#e8553a'); Snd.play('warn'); return '';
    },
    goal: B => `Four duels, no repairs. Won ${B.no4}/4`, marks: B => B.foe7 && !B.foe7.dead ? [B.foe7] : [],
  },
  {
    title: 'Quill Was There Too', biome: 'salt', weather: 'clear', ...HALM, need: [0, 1, 2, 3], side: 1, scale: .6, night: '#0a103060', foe: { ...DIFF.hard, dmg: .34, arm: .6 },
    brief: 'Quill walks out from behind a wreck, on foot, no older. It was never your loop. Your echoes walk their old roads at night with lamps, up and down, and Quill is what they are looking for. Lead Quill east across the ford along a line none of them watches. One more paces the far bank and has no old road at all. Quill follows when you are near and waits when you stop. If you fire, they wake.',
    after: '"I die there first," Quill said, on the far side. "Every time, about a second before you. I never found a good moment to mention it."',
    setup(B) { const use = b => B.cfg.echo.reduce((n, t) => { for (let i = 0; i < t.n; i += 5) { const p = Tape.at(t, i / 10); if (Math.abs(p.x - MAPW / 2) < 330 && Math.abs(p.y - B.plan.bridge[b]) < 190) n++; } return n; }, 0), N = use(0) <= use(2); B.me.x = 110; B.me.y = N ? 330 : 1010; const W = Tape.start({ ch: { id: B.cfg.echo[0].id } }); for (let y = 230, k = 0; y < 1110; y += 4.6, k++) Tape.add(W, { x: 1290, y: B.me.y < 672 ? 1340 - y : y, torso: (B.me.y < 672 ? -1 : 1) * Math.PI / 2 + Math.sin(k * .1) * .5 }); for (let y = 230; y < 1110; y += 60) B.clearAt(1290, y, 30); const w = ghost(B, W, 4, { side: 1 }); w.name = 'The lookout'; B.gh.push(w); for (const g of B.gh) { g.loop = true; g.lamp = { d: 0, a: .42, r: 215 }; } B.clearAt(B.me.x, B.me.y, 50); B.cam.x = B.me.x; B.cam.y = B.me.y; const q = B.quill = B.join('rifles', 0, 90, B.me.y + 50, { pal: palOf('#3c4a58', '#c8b8a0', 'gWhite'), name: 'Quill' }); q.w = []; q.ai.passive = true; q.str.CT = 38; q.stx.CT = 240; q.arn.CT = q.arx.CT = 0; q.st.speed = 62; B.seen8 = 0; B.say('Quill', 'Do not look so surprised. Who did you think was writing it all down?'); },
    tick(B) {
      const q = B.quill, m = B.me; if (q.dead) { B.say('Echo', 'There. Now it starts again.'); return 'loss'; } const D = Math.hypot(m.x - q.x, m.y - q.y); q.ai.goal = D > 44 && D < 230 ? [m.x, m.y] : [q.x, q.y]; if (D > 230 && B.once('far' + (B.t / 20 | 0))) B.say('Quill', 'I cannot see you, {n}. I will wait here.');
      let hot = 0; for (const g of B.gh) { if (g.dead || !g.tape) continue; g.ping = B.t + 1; for (const [e, k] of [[q, 1], [m, .45]]) { const d = Math.hypot(e.x - g.x, e.y - g.y); if (B.t > 4 && d < 215 && (d < 40 || Math.abs(angDiff(g.torso, Math.atan2(e.y - g.y, e.x - g.x))) < .44) && !B.los(g.x, g.y, e.x, e.y)) { hot = Math.max(hot, k); if (B.seen8 >= 1) { stir(B, g, q); } } } if (m.ping > B.t && B.shotAt && Math.hypot(m.x - g.x, m.y - g.y) < 520) stir(B, g, q); }
      B.wasHot = hot > 0; B.seen = B.seen8; B.seen8 = clamp(B.seen8 + (hot ? hot / 1.7 : -.35) / 60, 0, 1); if (B.rec.f.length > (B.fN || 0)) { B.fN = B.rec.f.length; B.shotAt = B.t; } return q.x > MAPW - 150 ? 'win' : '';
    },
    goal: B => `Lead Quill to the east side. ${B.gh.some(g => !g.tape && !g.dead) ? 'They are awake!' : B.seen8 > .02 ? `Seen ${Math.round(B.seen8 * 100)}%` : 'Not seen'}`, marks: B => Math.hypot(B.me.x - B.quill.x, B.me.y - B.quill.y) > 230 ? [B.quill] : [{ x: MAPW - 120, y: B.me.y }],
  },
  {
    title: 'All of Them at Once', biome: 'orbit', weather: 'clear', ...HALM, need: [0, 1, 2, 3], none: true, foe: { ...DIFF.hard, dmg: .3, arm: .55 },
    brief: 'The ford has come loose and hangs in the dark. Everyone you have been is standing on it. The echoes you brought through Out of Turn stand with you. The others do not. Blasts throw mechs, the edge has no rail, and out here nothing cools down.',
    after: 'When it was quiet you counted. It took some time, because every one of them was you, and you kept losing your place. Under the ice and the dark you could still see the bridge.',
    setup(B) {
      const T = B.cfg.echo, k = B.cfg.kept, y = MAPH / 2; B.me.x = 330; B.me.y = y; B.clearAt(B.me.x, y, 50); B.cam.x = B.me.x; B.cam.y = B.me.y; B.me.st.diss *= .4; const put = (i, side, x, Y) => { const g = ghost(B, T[i % T.length], i, { side, x, y: Y }); B.clearAt(x, Y, 40); return g; };
      B.pals9 = Array.from({ length: 1 + k }, (_, i) => { const g = put(i, 0, 250 - (i & 1) * 90, y - 210 + i * 140); wake(B, g, { ...DIFF.hard, dmg: .3, arm: 1 }); for (const c of COMPS) g.arn[c] = g.arx[c] *= .65; g.name = 'Echo ' + (i + 1); return g; }); B.toasts = [];
      B.foes9 = Array.from({ length: 6 - k }, (_, i) => { const g = put(1 + k + i, 1, 1290 + (i & 1) * 170, 180 + i * 980 / Math.max(1, 5 - k)); hostile(B, g, B.cfg.mission.foe); for (const c of COMPS) g.arn[c] = g.arx[c] *= B.cfg.mission.foe.arm; g.ai.goal = [g.x, g.y]; g.hold = 6 + i * 9; g.name = 'Echo ' + (2 + k + i); return g; });
      B.say('Quill', k > 2 ? 'They remember who stood next to them, {n}. Look how many came.' : k ? 'Some of them remember you kindly. Not all.' : 'They remember being left, {n}.');
    },
    tick(B) { for (const e of B.foes9) if (!e.dead && B.t > e.hold) e.ai.goal = [B.me.x, B.me.y]; for (const m of B.mechs) if (!m.dead && Math.hypot(m.kx || 0, m.ky || 0) > 60 && B.isDeep(m.x + m.kx * .12, m.y + m.ky * .12)) { m.x += m.kx * .12; m.y += m.ky * .12; B.toast(m === B.me ? 'Over the edge' : m.name + ' goes over the edge', m.side ? '#e8c36a' : '#e8553a'); B.kill(m, m.side ? B.me : null); } return B.foes9.every(e => e.dead) ? 'win' : ''; },
    goal: B => `Against you ${B.foes9.filter(e => !e.dead).length}, with you ${B.pals9.filter(e => !e.dead).length}`, marks: B => B.foes9.filter(e => !e.dead),
  },
  {
    title: 'Properly', biome: 'forest', weather: 'clear', ...HALM, need: [0], own: true, foe: { ...DIFF.medium, dmg: .2, arm: .55 }, won: 'Properly',
    brief: 'The first morning. Rain, the yard, the bridge. The first you ever was has to set out, and today nobody else is coming, so it has to be you. An outline shows where it stood, and when. Stay in it to the end. The others will try to save you.',
    after: 'The haulers got over. It was a small job. You stood where you had stood.',
    paint(B, x) {
      const t = B.cfg.echo[0], p = Tape.at(t, B.t); if (!p) return; const ring = (X, Y, r, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 28; i++) { const q = B.scr(X + Math.cos(i / 28 * TAU) * r, Y + Math.sin(i / 28 * TAU) * r, 0); if (q[0] < -5000) return; i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } x.stroke(); };
      x.globalAlpha = .9; ring(p.x, p.y, B.me.r + 6, '#a9d4ee', 2); x.globalAlpha = .45; ring(p.x, p.y, 105, B.outT > 0 ? '#e8553a' : '#a9d4ee', 1); x.fillStyle = '#a9d4ee'; for (let k = 1; k < 9; k++) { const n = Tape.at(t, B.t + k * .6); if (!n) break; const q = B.scr(n.x, n.y, 0); x.globalAlpha = .7 - k * .07; x.fillRect(q[0] - 1, q[1] - 1, 3, 3); } x.globalAlpha = 1;
    },
    setup(B) { convoy(B); const p = Tape.at(B.cfg.echo[0], 0); B.me.x = p.x; B.me.y = p.y; B.clearAt(p.x, p.y, 50); B.cam.x = p.x; B.cam.y = p.y; B.left = 12; B.outT = 0; B.towN = 0; B.tows = []; B.say('Quill', 'Three haulers, one bridge, {n}. You will be back for breakfast.'); },
    tick(B) {
      morning(B); const t = B.cfg.echo[0], end = Tape.end(t), m = B.me, p = Tape.at(t, B.t); if (!p) { return 'win'; } const d = Math.hypot(m.x - p.x, m.y - p.y); B.outT = d > 105 ? B.outT + 1 / 60 : 0; if (d > 105) { B.left -= 1 / 60; if (B.once('out')) B.say('Quill', 'That is not where you were standing.'); if (B.left <= 0) { B.fail = 'You were not there'; return 'loss'; } }
      if (!B.thing && B.t >= t.k) { const T = rise(B, { ...DIFF.medium, dmg: .3, arm: 1 }, 6); T.st.speed *= .8; } if (B.thing) B.thing.ai.goal = [m.x, m.y];
      if (B.towN < 4 && B.t > end * (.18 + B.towN * .2)) { const i = B.towN++, e = ghost(B, t, i + 1, { side: 1, pal: ECHO_PAL, x: clamp(m.x - 260, 60, MAPW), y: clamp(m.y + (i & 1 ? -200 : 200), 100, MAPH - 80) }); hostile(B, e, { ...DIFF.easy }); e.ai.passive = true; for (const c of COMPS) { e.arn[c] = e.arx[c] *= .35; e.str[c] *= .6; } B.tows.push(e); B.say('Echo', ['Not again. Come away from there.', 'We have all tried it. Come away.', 'You do not have to be first.', 'Please.'][i]); }
      for (const e of B.tows) { if (e.dead) continue; const D = Math.hypot(e.x - m.x, e.y - m.y); e.ai.goal = [m.x - 80, m.y + (e.y > m.y ? 40 : -40)]; if (D < 190 && !B.los(e.x, e.y, m.x, m.y, true)) { m.x += (e.x - m.x) / D * 25 / 60; m.y += (e.y - m.y) / D * 25 / 60; if ((e.cab = (e.cab || 0) - 1 / 60) < 0) { e.cab = .14; B.beams.push({ zap: true, x: e.x, y: e.y, z: 14, X: m.x, Y: m.y, t: .16, T: .16 }); } } } return '';
    },
    fall: B => B.t > Tape.end(B.cfg.echo[0]) - 8 ? 'win' : 'loss',
    goal: B => { const e = Tape.end(B.cfg.echo[0]); return `Stay in the outline, ${clock(B.t)} of ${clock(e)}` + (B.outT > 0 ? `. Get back! ${Math.ceil(B.left)}s` : ''); }, marks: B => { const p = Tape.at(B.cfg.echo[0], B.t); return p && B.outT > 0 ? [p] : B.tows.filter(e => !e.dead); },
  }
];
const ECHO_ENDS = [
  ['Stay Down', c => true, 'Lie there, and let the morning finish.', 'It goes on without you. The rain stops at about nine. The third hauler gets across, and somebody on it waves at the river, not knowing at whom. Quill makes tea for two, looks at the second cup, and drinks it.', ''],
  ['Once More', c => true, 'Step out of the outline.', 'It is raining. You are sitting in the yard with a cold cup in your hand. Out on the road somebody who drives exactly like you is already walking to the bridge, and behind it, another. There is one more of them than last time.', ''],
  ['Trade Places', c => c.kept > 2, 'Let one of the others take the outline.', 'One of them puts a hand on your shoulder plate and moves you gently to one side. It was the first one. It says it knows the way. You walk over the bridge in the rain, and nobody on the far bank looks like you at all.', 'Only if all three echoes came through Out of Turn.']
];
