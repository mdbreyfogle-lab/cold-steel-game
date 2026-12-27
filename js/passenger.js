// Cold Steel: Passenger, the fifth campaign. The player is a program without a body: it wears other people's machines until they burn out.
// S.passenger: st missions done, sc scenes seen, spent bodies ruined per mission. Storyboard as for Debt.
// B.psg holds the ride: wore bodies used, spent ruined ones, spark (between bodies: t seconds left, to a machine), last, lost. The heat gauge is the burn: m.burn 0 to 1, it never falls.
const RIDE_C = '#a6dc8c', RIDE = { reach: 240, spark: 3, life: { L: 60, M: 48, H: 38, S: 32, A: 40, N: 40 }, gun: .15 };
const bodyLife = (B, m) => RIDE.life[WC(m.ch)] / (B.cfg.mission.pace || 1), RIDE_FOE = { ...DIFF.medium, dmg: .5, arm: .8 };
Object.assign(Battle.prototype, {
  rideStart(m, burn = 0) { this.psg = { wore: 0, spent: 0, spark: null, lost: false }; this.seen = 0; this.alert = -9; for (const e of this.mechs) e.met = true; const o = this.me; this.mechs = this.mechs.filter(e => e !== o); this.wisp = new Mech(CHASSIS.gull, stock('gull'), 0, m.x, m.y, PUP, null); Object.assign(this.wisp, { player: true, buried: true, hgt: 12 }); this.wisp.st.sens = 320; m.burn = burn; this.wear_(m); this.cam.x = m.x; this.cam.y = m.y; },
  // Climb in: the machine turns into the player's, its own mind waits in m.pilot.
  wear_(m) {
    const P = this.psg, w = this.wisp; P.spark = null; if (m.collar) { P.lost = true; this.fail = 'The collar closed'; this.toast('The collar closes', '#e8553a'); this.burst(m.x, m.y, 40, '#e8391f', 120, 100, 20); return Snd.play('no'); } P.wore++; m.pilot ||= m.ai; m.ai = null; m.home ??= m.side; m.side = 0; m.hand = null; m.willT = this.t + 3; m.player = true; m.asleep = false; m.stun = 0; m.down = 0; m.blame = 0; m.dm0 ??= m.dm; m.dm = 1; m.sens0 ??= m.st.sens; m.st.sens = Math.max(m.st.sens, 260); if (m.sp0) m.st.speed = m.sp0; m.burn ||= 0; m.heat = m.burn * m.st.cap; m.hot0 = m.heat; m.lamp = null; m.trig = 0;
    this.me = m; w.x = m.x; w.y = m.y; w.aimA = m.torso; this.cfg.me = m.ch.id; this.cfg.lo = m.lo; this.mark = this.pickT = null; this.lockT = 0; this.sal = 0; this.flash(m.x, m.y, 50, RIDE_C); this.burst(m.x, m.y, 14, RIDE_C, 70, 70, 14); Snd.play('ok', .8, .8); if (P.wore > 1) this.toast(`${m.name}, ${Math.ceil((1 - m.burn) * bodyLife(this, m))} seconds`, RIDE_C); this.senT = 0; this.cfg.mission.worn?.(this, m);
  },
  // Climb out: whoever sits in there wakes up. If the others were already shooting at it, they go on doing so for a while.
  leave(m) {
    m.player = false; m.trig = 0; m.dm = m.dm0; m.st.sens = m.sens0; if (m.dead) return; m.ai = m.pilot; Object.assign(m.ai, { tgt: null, last: null, path: [], think: .6, mx: 0, my: 0 }); m.stun = 2.4; m.grace = 0; const hot = this.t < this.alert; m.asleep = !!(m.husk || m.idle) && !hot; if (hot && m.home) { m.blame = this.t + 7; this.float(m.x, m.y - m.hgt - 10, 'What did I do?', '#f0c876'); } else m.side = m.home;
    const saw = this.watch_(m, 240).length; this.alert = -9; this.seen = hot ? .15 : clamp(this.seen * .5 + (saw ? .25 : 0), 0, .7);
  },
  adrift() { this.psg.spent++; if (this.twinOn()) { this.toast('One of you is gone', '#e8553a'); return this.swap(); } this.toSpark(null); this.toast('Find a body', '#e8553a'); },
  toSpark(to) { const m = this.me, w = this.wisp; this.leave(m); w.x = m.x; w.y = m.y; w.vx = w.vy = w.v = 0; w.torso = w.leg = m.torso; this.psg.last = m; this.psg.spark = { t: RIDE.spark, to }; this.me = w; this.pickT = null; Snd.play('arc', .8, 1.5); },
  // Who can be entered from here: a machine in sight. People and collared things are no use.
  hosts() { const m = this.me; return this.mechs.filter(e => e !== m && !e.dead && e.ch.unit !== 'men' && !e.ch.flesh && !e.shut && !(e === this.psg.last && this.psg.spark && this.psg.spark.t > RIDE.spark - .5) && Math.hypot(e.x - m.x, e.y - m.y) < RIDE.reach + e.r && !this.los(m.x, m.y, e.x, e.y, true)); },
  host() { const L = this.hosts(), a = this.aim || this.me; return L.includes(this.pickT) ? this.pickT : L.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0] || null; },
  // Two Hands: the other body goes on with the last thing this one did.
  twinOn() { const o = this.twin; return o && !o.dead && o !== this.me ? o : null; },
  swap() { const m = this.me, o = this.twinOn(); if (!m.dead && m !== this.wisp) { m.hand = { ix: m.ix || 0, iy: m.iy || 0, trig: this.t < m.ping ? 7 : 0, a: m.aimA, d: m.aimD }; m.player = false; m.trig = 0; this.twin = m; } else this.twin = null; const n = this.psg.wore; this.wear_(o); this.psg.wore = n; },
  keep_(m) { const h = m.hand; m.ix = h.ix; m.iy = h.iy; m.trig = h.trig; m.aimA = h.a; m.aimD = h.d; if (this.over) { m.ix = m.iy = m.trig = 0; } },
  // The pilot inside: pulls for home, locks the legs, lets off the guns, or drifts to the road.
  will(m, dt) {
    if (!m.will || m.dead || this.over || this.t < m.willT) return; const k = m.will, u = (this.t - m.willT) % 6; if (!m.woke) { m.woke = true; const s = { pull: 'Get out of my head. I am going home.', lock: 'Then neither of us is going anywhere.', fire: 'They will hear this. I will make sure of it.', plead: 'Please. There is a road to the south. Let me out there. I have a daughter.' }[k]; this.say(m.who, s); }
    if (k === 'pull' || k === 'plead') { const [X, Y] = k === 'pull' ? [60, m.y] : [this.roadP.x, this.roadP.y], d = Math.hypot(X - m.x, Y - m.y) || 1, s = k === 'pull' ? .5 : d > 70 ? .3 : 0; m.ix += (X - m.x) / d * s; m.iy += (Y - m.y) / d * s; const l = Math.hypot(m.ix, m.iy); if (l > 1) { m.ix /= l; m.iy /= l; } if (s && u < .1) m.fit = this.t + .8; }
    else if (k === 'lock') { if (u < 1.5) { m.ix = m.iy = 0; if (m.fit < this.t || !m.fit) { this.float(m.x, m.y - m.hgt - 8, 'Legs locked', '#f0c876'); m.fit = this.t + 1.5; } } }
    else if (u < .3) m.trig = 7; else if (u > 4.6 && !(m.fit > this.t)) { m.fit = this.t + 1.4; this.float(m.x, m.y - m.hgt - 8, 'Reaching for the trigger', '#f0c876'); }
  },
  jump() { if (this.over || this.psg.spark?.to) return; if (this.twinOn()) return this.swap(); const e = this.host(); if (!e) { Snd.play('ui', .4); return this.toast('No machine in sight', '#f0c876'); } if (this.psg.spark) this.psg.spark.to = e; else this.toSpark(e); },
  // Enemies who can see this machine.
  watch_(m, r = 330) { return this.mechs.filter(e => e.side && e !== m && !e.dead && !e.asleep && Math.hypot(e.x - m.x, e.y - m.y) < Math.min(r, e.st.sens + 40) && !this.los(e.x, e.y, m.x, m.y, true)); },
  // Called by sense(): to the enemy the player is one of their own until it behaves oddly.
  mask() {
    const m = this.me, P = this.psg, M = this.cfg.mission; for (const e of this.mechs) if (e.side) e.met = true;
    if (P.spark) { for (const e of this.mechs) if (e.side && Math.hypot(e.x - m.x, e.y - m.y) < 340) e.vis = true; return; } if (m.dead) return;
    const T = this.twinOn(); if (T) T.vis = !!T.hand?.trig && this.watch_(T).length > 0; const W = M.still && m.v < 9 ? [] : this.watch_(m), hot = this.t < this.alert; let rate = 0; this.why_ = ''; if (W.length) { if (this.t < m.ping) { rate = 3; this.why_ = 'Shooting'; } const o = M.odd?.(this, m, W); if (o && o[0] > rate) [rate, this.why_] = o; }
    this.seen = clamp(this.seen + (rate || -.14) * .1, 0, 1); if (M.loud?.(this)) this.seen = 1; if (this.seen >= 1 && W.length || hot && W.length) { if (!hot) { this.toast('They know which one you are', '#e8553a'); Snd.play('warn'); this.stat.seen = (this.stat.seen || 0) + 1; if (this.once('odd')) this.say('Radio', 'That one. That one is wrong. Shoot that one.'); } this.alert = this.t + (M.memory || 4); }
    else if (!hot && this.wasHot) { this.seen = .3; this.toast('They lost you', '#8fb86a'); } this.wasHot = this.t < this.alert; m.vis = this.wasHot;
  },
  // Guards of these missions: they walk their beat until something is wrong.
  walker(id, beat, o = {}) { const m = this.join(id, 1, ...beat[0], { pal: ENEMY_PAL[1], ...o }); m.beat = beat; m.bi = 0; m.ai.goal = [m.x, m.y]; return m; },
  rideTick(dt) {
    const P = this.psg, m = this.me; for (const e of this.mechs) {
      if (e.blame && this.t > e.blame) { e.blame = 0; e.side = e.home; e.asleep = !!(e.husk || e.idle); if (e.ai) e.ai.tgt = null; } if (!e.ai || e.dead || !e.beat) continue;
      if (this.wasHot && e.side) { e.ai.goal = Math.hypot(m.x - e.x, m.y - e.y) < 420 ? [m.x, m.y] : e.beat[e.bi]; continue; } const b = e.beat[e.bi]; if (Math.hypot(b[0] - e.x, b[1] - e.y) < 44 && (e.wait = (e.wait || 0) + dt) > 3) { e.wait = 0; e.bi = (e.bi + 1) % e.beat.length; } e.ai.goal = b;
    }
    if (P.spark) {
      const S = P.spark, w = this.wisp, e = S.to; if (e && e.dead) S.to = null; if (!S.to) S.t -= dt; this.control(w, dt); w.trig = 0; let dx = w.ix, dy = w.iy, v = 250; if (S.to) { dx = e.x - w.x; dy = e.y - w.y; v = 640; } const d = Math.hypot(dx, dy); if (d > .1) { const s = Math.min(v * dt, S.to ? d : 1e9); w.x = clamp(w.x + dx / d * s, 20, MAPW - 20); w.y = clamp(w.y + dy / d * s, 30, MAPH - 20); }
      if (Math.random() < .6) this.burst(w.x, w.y, 1, RIDE_C, 24, 30, 14); const q = S.to ? (Math.hypot(e.x - w.x, e.y - w.y) < e.r + 8 ? e : null) : this.hosts().find(h => Math.hypot(h.x - w.x, h.y - w.y) < h.r + 16); if (q) return this.wear_(q); if (S.t <= 0 && !this.over) { P.lost = true; this.fail = 'You ran out of bodies'; } return;
    }
    if (m.dead) { if (!this.over) this.adrift(); return; } if (this.over) return;
    const T = this.twinOn(); if (T) { T.down = 0; T.burn += dt * .6 / bodyLife(this, T) + Math.max(0, T.heat - T.hot0) / T.st.cap * RIDE.gun; T.heat = T.hot0 = Math.min(.98, T.burn) * T.st.cap; if (T.burn >= 1) { this.kill(T, null); P.spent++; } }
    m.down = 0; m.burn += dt * (this.cfg.mission.still && m.v < 9 ? .16 : 1) / bodyLife(this, m) + Math.max(0, m.heat - m.hot0) / m.st.cap * RIDE.gun; m.heat = m.hot0 = Math.min(.98, m.burn) * m.st.cap; if (m.burn > .7 && Math.random() < m.burn * .3) this.smoke(m.x, m.y, m.hgt, 5);
    if (m.burn > .8 && !m.warned) { m.warned = true; Snd.play('warn'); this.toast('This body is nearly gone', '#e8553a'); } if (m.burn >= 1) { this.toast('Burnt out', '#e8553a'); this.kill(m, null); this.splash(m.x, m.y, 80, 14 + m.ch.tons * .5, 0, null); this.adrift(); }
  },
});
// Over the picture of either view: whose body, how long, who is next, how odd.
function ridePaint(B, x) {
  for (const l of B.lines || []) if (Math.abs(l.X - B.me.x) < 420) for (const o of [-150, 60]) { const p = B.scr(l.X, B.me.y + o, 0); text(x, l.name, p[0] | 0, p[1] | 0, l.ok(B.me) && !B.psg.spark ? RIDE_C : '#ff8a68', .5); }
  const P = B.psg, m = B.me; if (!P || B.over) return; const ring = (X, Y, r, c, a = 1) => { const L = []; for (let i = 0; i < 24; i++) L.push([X + Math.cos(i / 24 * TAU) * r, Y + Math.sin(i / 24 * TAU) * r]); x.strokeStyle = c; x.globalAlpha = a; x.lineWidth = 1; x.beginPath(); B.outline([...L, L[0]]).forEach((p, i) => i ? x.lineTo(p[0] | 0, p[1] | 0) : x.moveTo(p[0] | 0, p[1] | 0)); x.stroke(); x.globalAlpha = 1; };
  const bar = (X, Y, f, c) => { x.fillStyle = '#0d0708'; x.fillRect(X - 14 | 0, Y | 0, 28, 5); x.fillStyle = c; x.fillRect(X - 13 | 0, Y + 1 | 0, 26 * clamp(f, 0, 1) | 0, 3); };
  const T = B.twinOn(); if (T) { ring(T.x, T.y, T.r + 5, '#8fc8d8', .7); const p = B.scr(T.x, T.y, T.hgt + 16); text(x, `Other hand ${Math.ceil((1 - T.burn) * bodyLife(B, T))}s`, p[0] | 0, p[1] | 0, '#8fc8d8', .5); } else if (!P.spark?.to) { const h = B.host(); for (const e of B.hosts()) { const on = e === h, s = Math.ceil((1 - (e.burn || 0)) * bodyLife(B, e)); if (on) ring(e.x, e.y, e.r + 7, RIDE_C, .9); const p = B.scr(e.x, e.y, e.hgt + 16); text(x, on ? `${e.ch.name} ${s}s` : s + 's', p[0] | 0, p[1] | 0, on ? RIDE_C : '#6a8a5c', .5); } }
  if (P.spark) { const p = B.scr(m.x, m.y, 14), r = 12 + Math.sin(B.t * 20) * 3; x.globalAlpha = .7; const f = puff(RIDE_C, 14); x.drawImage(f, p[0] - r | 0, p[1] - r | 0, r * 2 | 0, r * 2 | 0); x.globalAlpha = 1; x.fillStyle = '#f4ffe8'; x.fillRect(p[0] - 2 | 0, p[1] - 2 | 0, 4, 4); if (!P.spark.to) bar(p[0], p[1] - 24, P.spark.t / RIDE.spark, RIDE_C); return; }
  if (m.dead) return; if (!B.fp) ring(m.x, m.y, m.r + 5, RIDE_C, .5); if (B.seen > .02) { const p = B.fp ? [B.lw / 2, B.lh * .16] : B.scr(m.x, m.y, m.hgt + 18); bar(p[0], p[1], B.seen, B.wasHot ? '#e8391f' : '#f0c876'); text(x, B.wasHot ? 'Hunted' : B.why_ || '', p[0] | 0, p[1] - 8 | 0, B.wasHot ? '#ff8a68' : '#f0c876', .5); }
}
// A line across the street that only lets one kind of machine through.
const cordon = (B, X, name, ok) => { B.lines.push({ X, name, ok }); const g = B.gx; for (let y = 0; y < MAPH; y += 28) { g.fillStyle = y / 28 & 1 ? '#c8a03a' : '#1c1a1e'; g.fillRect(X - 5, y, 10, 28); } };
const holds = B => `Body: ${B.psg.spark ? 'none' : Math.max(0, Math.ceil((1 - B.me.burn) * bodyLife(B, B.me))) + ' s'}`, jumpKey = B => B.touch ? 'the Jump button' : B.pad ? 'Jump (Minus)' : 'R';
const PASS_PREMISE = 'The Cantor had a program for taking over a machine. It was built to hold for thirteen seconds. One night it did not let go. You are that program, and every body you wear burns.';
const PASS = [
  {
    title: 'Thirteen Seconds', ride: true, pace: 1.25, biome: 'city', map: 'open', weather: 'clear', seed: 51001, foe: RIDE_FOE, paint: null, night: '#0a0a2450', won: 'Nobody saw you go',
    brief: 'They are shooting the Cantor. You are not in it any more. Your heat only climbs, and when it is full the body is gone. Aim at another machine and jump. Three lines cross the street. The first lets only tanks through, the second only Templars, the third only Jackals. Before long they send a scanner up the street, and it is not fooled by a uniform. Leave by the east end with nobody after you.',
    after: 'Three people woke up in the wrong street with their hands on the controls and no idea how. You were already a long way off, being somebody else.',
    setup(B) {
      B.lines = []; cordon(B, 540, 'Tanks only', m => m.ch.unit === 'tank'); cordon(B, 960, 'Templars only', m => m.ch.id === 'templar'); cordon(B, 1380, 'Jackals only', m => m.ch.id === 'jackal'); B.hulk('cantor', 170, 640); const y = 672, w = (...a) => B.walker(...a), me = w('jackal', [[270, 700], [330, 520]]);
      w('templar', [[120, 540], [190, 760]]); w('jackal', [[400, 420], [420, 900]]); w('whippet', [[330, 1080], [440, 900]]); w('whippet', [[330, 240], [420, 420]]); w('rifles', [[480, 640], [480, 820]]); w('rifles', [[480, 420], [480, 560]]);
      w('templar', [[820, 260], [700, 420]]); w('templar', [[840, 1080], [720, 960]]); w('whippet', [[760, 620], [800, 480]]); w('harrow', [[640, 720], [820, 760]]); w('rifles', [[900, 640], [900, 800]]); w('rifles', [[900, 420], [900, 540]]);
      w('jackal', [[1260, 1120], [1120, 900]]); w('jackal', [[1240, 220], [1140, 400]]); w('harrow', [[1180, 700], [1060, 620]]); w('templar', [[1300, 560], [1240, 820]]); w('rifles', [[1320, 640], [1320, 800]]); w('anvil', [[1560, 620], [1560, 860]]); w('rifles', [[1660, 460], [1600, 900]]); B.rideStart(me, .35); B.say('Radio', 'The Cantor is down. Pilot is out. So what is that signal?'); B.say('You', 'I was told thirteen seconds.');
    },
    worn(B, m) { if (B.psg.wore === 1) B.toast(`Aim at a machine, ${jumpKey(B)} jumps`, RIDE_C); },
    odd(B, m) { for (const l of B.lines) if (Math.abs(m.x - l.X) < 78 && !l.ok(m)) return [1.5, l.name]; const s = B.scan; if (s && !s.dead && s !== m && s.side && Math.hypot(s.x - m.x, s.y - m.y) < 230) return [.7, 'Scanned']; return m.burn > .85 ? [.5, 'Smoking'] : null; },
    tick(B) { const m = B.me; if (B.t > 18 && B.once('scan')) { const s = B.scan = B.join('harrow', 1, 70, 690, { pal: ENEMY_PAL[0], name: 'The scanner' }); s.st.speed = 62; B.say('Radio', 'Scanner is on the street. Everybody hold still and be who you are.'); Snd.play('warn'); } if (B.scan?.ai && B.scan.side) B.scan.ai.goal = [m.x, m.y]; if (B.psg.spark || m.x < MAPW - 90) return ''; if (B.wasHot) { if (B.once('tail')) B.toast('Not with them behind you', '#f0c876'); return ''; } return 'win'; },
    goal: B => { const l = B.lines.find(l => l.X > B.me.x - 30); return `${l ? 'Next line: ' + l.name.toLowerCase() : 'Reach the east end'}. ${holds(B)}`; }, marks: B => [...(B.scan && !B.scan.dead && B.scan.side ? [B.scan] : []), { x: B.lines.find(l => l.X > B.me.x - 30)?.X || MAPW - 40, y: 700 }],
  },
  {
    title: 'Warm Bodies', ride: true, biome: 'foundry', ...HALM, weather: 'clear', foe: RIDE_FOE, won: 'The gate is open',
    brief: 'The east gate of the Foundry mends itself faster than small guns can hurt it. It needs a Bastion, and the only one is parked in the inner yard, on the far side of everything else. A hovercraft crosses the trench. The yard door opens only for tanks. The Bastion has forty seconds in it. Arrive with enough of them left.',
    after: 'It had stood in that yard for eleven years, oiled every week, waiting for a day like this. It got thirty-eight seconds. It was magnificent.',
    setup(B) {
      const v = Object.keys(ROCKS).indexOf('foundry') * 3, wall = (x, y) => { B.erect('rampart', x, y, 9999, 20).v = v; }; for (let y = 32; y < MAPH; y += 64) if (y !== 672) wall(1248, y); B.door = B.erect('gate', 1248, 672, 600, 40); wall(1700, 160); wall(1700, 288); for (const y of [160, 288]) wall(1760, y); B.gate = B.erect('gate', 1712, 224, 150, 30); B.gate.keep = true;
      for (const [x0, y0, x1, y1] of [[960, 860, 1200, 690], [1080, 420, 1200, 650], [1300, 672, 1600, 672], [1600, 672, 1600, 260], [1560, 700, 1560, 1100]]) for (let u = 0; u <= 1; u += .08) B.clearAt(lerp(x0, x1, u), lerp(y0, y1, u), 34);
      const w = (...a) => B.walker(...a), me = w('gull', [[170, 1000], [300, 860]]); w('gull', [[330, 620], [250, 400]]); w('jackal', [[520, 1080], [420, 760]]); w('rifles', [[700, 1077], [700, 960]]); w('rifles', [[700, 641], [700, 760]]); w('rifles', [[700, 261], [700, 380]]); w('whippet', [[1100, 860], [1060, 1080]]); w('whippet', [[1080, 420], [1090, 240]]); w('anvil', [[1140, 1180], [1000, 1200]]); w('rifles', [[1160, 700], [1160, 600]]);
      w('anvil', [[1420, 700], [1420, 460]]); w('rifles', [[1560, 900], [1400, 940]]); w('rifles', [[1560, 340], [1420, 260]]); w('jackal', [[1620, 640], [1500, 560]]); const b = B.bas = B.join('bastion', 1, 1560, 1130, { pal: ENEMY_PAL[2], name: 'The parked Bastion' }); b.ai.passive = true; b.ai.goal = [b.x, b.y]; b.asleep = true; b.torso = b.leg = -Math.PI / 2;
      B.rideStart(me, .15); B.say('Foreman', 'East gate stays shut. If you want it open, bring something bigger than a complaint.');
    },
    worn(B, m) { if (B.psg.wore === 1) B.toast('Hovercraft cross the trench', RIDE_C); if (m === B.bas) { B.say('Foreman', 'Who is in the Bastion? Nobody is in the Bastion!'); } },
    loud: B => B.me === B.bas,
    odd(B, m) { if (m.x > 1290 && m.ch.unit !== 'tank') return [.55, 'Not on the yard shift']; if (Math.abs(m.x - 1248) < 80 && m.ch.unit !== 'tank') return [.8, 'Tanks only']; return m.burn > .85 ? [.5, 'Smoking'] : null; },
    tick(B) {
      const m = B.me, g = B.gate, d = B.door; if (d.hp > 0 && m.ch.unit === 'tank' && Math.hypot(m.x - d.x, m.y - d.y) < 90) { B.idx(d, false); B.props.splice(B.props.indexOf(d), 1); d.hp = 0; B.navDirty = true; Snd.play('ok'); B.toast('The yard door opens', RIDE_C); }
      if (g.hp <= 0) { return 'win'; } g.hp = Math.min(150, g.hp + 5 / 60); if (B.bas.dead && B.me !== B.bas && !B.psg.spark && !B.last_) { B.last_ = B.t + 2.5; } if (B.last_ && B.t > B.last_ && g.hp > 0) { B.fail = 'The Bastion is gone and the gate still stands'; return 'loss'; } return '';
    },
    goal: B => (B.me === B.bas ? `Break the east gate, ${Math.ceil(B.gate.hp / 1.5)}%. ` : B.me.x < 900 ? 'Cross the trench. ' : B.door.hp > 0 ? 'Yard door, in a tank. ' : 'Take the parked Bastion. ') + holds(B), marks: B => [B.me === B.bas ? B.gate : B.me.x > 900 && B.door.hp > 0 ? B.door : B.bas],
  },
  {
    title: 'Good Manners', ride: true, pace: 1.45, biome: 'forest', map: 'open', weather: 'clear', seed: 51003, foe: RIDE_FOE, won: 'Waved through',
    brief: 'Four Templars walk in file. One of them is you, the last. Keep to your place, keep your guns down, and stand still when the file does. Every stop is an inspection, and they look hard at anything that smokes. They will put up with two odd Templars. Not three. Move up the line, one body at a time, and be the one in front when it reaches the camp.',
    after: 'The sentry saluted. It took you a moment to work out what to do with the arm.',
    setup(B) {
      B.way = [[170, 1130], [720, 1100], [900, 420], [1380, 400], [1660, 900]]; B.len = [0]; for (let i = 1; i < B.way.length; i++) B.len.push(B.len[i - 1] + Math.hypot(B.way[i][0] - B.way[i - 1][0], B.way[i][1] - B.way[i - 1][1])); B.road = 300; B.halts = [760, 1370, 1950]; B.halt = 0;
      for (let d = -40; d < B.len.at(-1) + 60; d += 14) { const [x, y] = fileAt(B, d); B.clearAt(x, y, 40); B.gx.fillStyle = '#4a3a2438'; B.gx.fillRect(x - 24 | 0, y - 20 | 0, 48, 40); }
      B.file = [0, 1, 2, 3].map(i => { const [x, y] = fileAt(B, B.road - i * 95), m = B.join('templar', 1, x, y, { pal: ENEMY_PAL[1], name: ['The lead', 'Second', 'Third', 'Fourth'][i] }); m.sp0 = m.st.speed; m.ai.passive = true; m.leg = m.torso = 0; return m; });
      B.insp = B.halts.map(h => { const [x, y] = fileAt(B, h), m = B.walker('rifles', [[x + 60, y - 70]], { name: 'Inspectors' }); m.ai.passive = true; return m; }); B.rideStart(B.file[3], 0); B.me.torso = B.me.leg = 0; B.say('Lead', 'Four in file. Keep your distance. Fourth, you are quiet this morning.');
    },
    worn(B, m) { const i = B.file.indexOf(m); if (B.psg.wore === 1) B.toast('Stay on your mark', RIDE_C); else if (!i) B.say('Second', 'Lead? You have gone quiet.'); m.st.speed = 58; },
    odd(B, m, W) {
      const i = B.file.indexOf(m); if (i < 0) return [1, 'Out of the file']; const [x, y] = fileAt(B, B.road - i * 95), e = Math.hypot(m.x - x, m.y - y), q = B.halt && B.insp.some(s => !s.dead && Math.hypot(s.x - m.x, s.y - m.y) < 120);
      return q && m.burn > .66 ? [.9, 'Smoking'] : B.halt && B.t > B.halt - 6 && m.v > 14 ? [.8, 'Stand still'] : e > 52 ? [.3 + (e - 52) / 90, 'Out of place'] : null;
    },
    tick(B) {
      const F = B.file, m = B.me, dt = 1 / 60, end = B.len.at(-1), hot = B.wasHot; for (const e of F) if (e !== m && !e.dead && e.ai) e.ai.passive = !hot && !F.some(q => q.blame); for (const s of B.insp) if (s.ai) s.ai.passive = !hot;
      if ((B.stat.seen || 0) > 2) { B.fail = 'Three odd Templars in one morning. They stopped the file and opened every hatch'; return 'loss'; }
      if (F.every(e => e.dead)) { B.fail = 'There is no file any more'; return 'loss'; }
      if (B.halt) { if (B.t > B.halt) { B.halt = 0; B.toast('Walk on', '#8fb86a'); } } else if (!hot && B.road < end) { B.road += 30 * dt; if (B.halts[0] <= B.road) { B.halts.shift(); B.halt = B.t + 8; B.hn = (B.hn || 0) + 1; B.toast('Halt. Inspection', '#f0c876'); Snd.play('radio'); const s = B.insp[B.hn - 1]; if (!s.dead) { s.beat = [fileAt(B, B.road - 20).map((v, i) => v + (i ? -44 : 0)), fileAt(B, B.road - 285).map((v, i) => v + (i ? -44 : 0))]; s.bi = 0; s.wait = 2.6; s.st.speed = 62; } } }
      F.forEach((e, i) => { if (e.dead || e === m || !e.ai || hot || e.blame) return; const [x, y] = fileAt(B, B.road - i * 95), d = Math.hypot(x - e.x, y - e.y); e.ai.tgt = null; e.ai.path = []; e.ai.think = .5; e.ai.mx = d > 5 ? x - e.x : 0; e.ai.my = d > 5 ? y - e.y : 0; e.st.speed = clamp(d * 1.6, 12, 74); });
      if (m.st && F.includes(m)) m.st.speed = hot ? m.sp0 : 58; if (B.road >= end) { if (m === F[0]) return 'win'; if (B.once('late')) { B.toast('Take the lead', '#f0c876'); B.lateT = B.t + 25; } if (F[0].dead) { B.fail = 'Nobody is left to lead the file in'; return 'loss'; } if (B.t > B.lateT) { B.fail = 'The sentry counted the file, and then looked at you'; return 'loss'; } } return '';
    },
    goal: B => { const i = B.file.indexOf(B.me); return `${B.halt ? 'Stand still' : B.wasHot ? 'Jump, or fight' : 'Keep in place'}. ${i < 0 ? '' : ['You lead', 'Second', 'Third', 'Last'][i] + ', '}${Math.round(clamp(B.road / B.len.at(-1), 0, 1) * 100)}%. Odd ${B.stat.seen || 0}/3. ${holds(B)}`; }, marks: B => B.file[0].dead || B.me === B.file[0] ? [{ x: 1660, y: 900 }] : [B.file[0]],
    paintOver(B, x) { const i = B.file.indexOf(B.me); if (i < 0) return; const [X, Y] = fileAt(B, B.road - i * 95), L = []; for (let k = 0; k <= 20; k++) L.push([X + Math.cos(k / 20 * TAU) * 52, Y + Math.sin(k / 20 * TAU) * 52]); x.strokeStyle = B.halt ? '#f0c876' : '#d8ccb0'; x.globalAlpha = .55; x.lineWidth = 1; x.beginPath(); B.outline(L).forEach((p, k) => k ? x.lineTo(p[0] | 0, p[1] | 0) : x.moveTo(p[0] | 0, p[1] | 0)); x.stroke(); x.globalAlpha = 1; },
  },
  {
    title: 'Somebody Is Still in There', ride: true, pace: 1.9, biome: 'arctic', map: 'open', weather: 'snow', seed: 51004, foe: RIDE_FOE, won: 'The mast answers',
    brief: 'You had not thought about the pilots. After a few seconds they notice you, and each fights for the controls in a different manner: one pulls for home, one locks the legs, one lets off the guns. Reach the radio mast in the east. One of them only asks to be let out by the road. Stop there and hold still, and it costs you time you do not have.',
    after: 'You kept hearing them after you had gone. You had been in so many people by then that you could not say which of the voices was yours.',
    setup(B) {
      lane(B, [[170, 700], [520, 600], [800, 860], [1060, 1050], [1100, 560], [1400, 640], [1680, 420]]); B.mastR = B.erect('dish', 1690, 380, 1e6, 60); B.roadP = { x: 1040, y: 1090 }; B.erect('hab', 1110, 1150, 400, 40); for (let x = 880; x < 1280; x += 22) { B.gx.fillStyle = '#5a566055'; B.gx.fillRect(x, 1070 + Math.sin(x / 90) * 10 | 0, 22, 40); }
      const w = (...a) => B.walker(...a), W = (m, k, n) => { m.will = k; m.who = n; return m; }, me = W(w('harrow', [[190, 700]]), 'pull', 'Corporal Ives'); W(w('whippet', [[540, 560], [480, 760]]), 'lock', 'Brandt'); W(w('templar', [[740, 860], [820, 960]]), 'plead', 'Ansel'); W(w('whippet', [[900, 520], [760, 420]]), 'fire', 'Gunner Pell'); W(w('harrow', [[1120, 560], [1180, 760]]), 'pull', 'Old Tomas'); W(w('harrow', [[1420, 620], [1360, 860]]), 'fire', 'Sister Roe'); W(w('templar', [[1480, 330], [1380, 240]]), 'lock', 'Captain Vey');
      w('rifles', [[430, 640], [600, 460]]); w('rifles', [[960, 700], [900, 900]]); w('rifles', [[1300, 480], [1300, 700]]); w('rifles', [[1600, 520], [1560, 340]]); B.rideStart(me, .3); B.say('Corporal Ives', 'Hello? Why are my hands moving?');
    },
    odd: (B, m) => m.fit > B.t ? [.55, 'Walking strangely'] : m.burn > .85 ? [.5, 'Smoking'] : null,
    tick(B) {
      const m = B.me, r = B.roadP; if (m.will === 'plead' && Math.hypot(m.x - r.x, m.y - r.y) < 80 && m.v < 9) { if ((B.wait_ = (B.wait_ || 0) + 1 / 60) > 3) { m.will = null; B.mercy = true; B.say('Ansel', 'Thank you. I fit collars for a living. When you come through the necropolis, trust the Harrows.'); B.toast('Ansel climbs down', RIDE_C); Snd.play('ok'); } } else B.wait_ = 0;
      return !B.psg.spark && Math.hypot(m.x - B.mastR.x, m.y - B.mastR.y) < 105 ? 'win' : '';
    },
    goal: B => `${B.me.will === 'plead' ? B.wait_ ? 'Hold still' : 'Ansel wants out by the road' : 'Reach the radio mast'}. ${holds(B)}`, marks: B => B.me.will === 'plead' ? [B.roadP, B.mastR] : [B.mastR],
  },
  {
    title: 'Nobody Home', ride: true, pace: 1.48, biome: 'fungal', map: 'open', weather: 'clear', seed: 51005, still: true, memory: 2.2, foe: { ...DIFF.medium, dmg: .8, arm: 1 }, won: 'Up and out',
    brief: 'Xenoids carry no radio. For the first time there is nothing here to be. Three wrecks have a little charge left in them, and the hunters ignore a wreck as long as it lies still. The charge drains when you move, and hardly at all when you do not. Creep from one to the next, and freeze when they look.',
    after: 'You lay in a dead machine and something with too many legs walked over you. It was the longest you had been anyone.',
    setup(B) {
      lane(B, [[160, 1000], [380, 860], [620, 760], [860, 900], [1090, 980], [1300, 780], [1640, 560]]); B.lift = B.erect('derrick', 1660, 520, 1e6, 60); const h = (id, x, y) => { const m = B.join(id, 1, x, y, { pal: palOf('#3a3230', '#4a3a2c', 'gAmber'), name: 'A dead ' + CHASSIS[id].name }); m.husk = m.asleep = true; m.ai.passive = true; m.ai.goal = [x, y]; m.sp0 = m.st.speed = 54; m.str.LA = m.arn.LA = 0; m.torso = m.leg = $rand(0, TAU); return m; }, me = h('templar', 160, 1000); h('harrow', 620, 740); h('templar', 1090, 990);
      const w = (id, b) => B.walker(id, b, { pal: palOf('#3d2f45', '#a83a30', 'gVio') }); w('skulk', [[360, 700], [420, 960]]); w('skulk', [[760, 980], [820, 760]]); w('flenser', [[900, 620], [700, 520]]); w('skulk', [[1260, 1040], [1330, 760]]); w('flenser', [[1440, 520], [1500, 860]]); w('pede', [[1200, 560], [980, 760]]); B.rideStart(me, 0); B.say('You', 'Hello? Is anyone here? Is anyone here anyone?');
    },
    odd: (B, m) => m.v > 9 ? [m.v > 40 ? 1 : .6, 'It moved'] : null, tick: B => !B.psg.spark && Math.hypot(B.me.x - B.lift.x, B.me.y - B.lift.y) < 95 ? 'win' : '',
    goal: B => `Reach the lift. ${B.me.v > 9 ? 'Moving' : 'Lying still'}. ${holds(B)}`, marks: B => [B.lift, ...B.mechs.filter(e => e.husk && e !== B.me && !e.dead && !e.burn)],
  },
  {
    title: 'Two Hands', ride: true, pace: .6, biome: 'beach', map: 'open', weather: 'clear', seed: 51006, two: true, foe: RIDE_FOE, won: 'Out to sea',
    brief: 'You split. It is unpleasant and very useful. You hold two bodies at once, and Jump swaps between them. The one you are not in keeps doing the last thing you did: standing, walking or shooting. A plate keeps the first door open while somebody stands on it. The second door opens only while the pump is under fire. Get one of you to the boat.',
    after: 'For a minute there had been two of you, and you had got along quite well. You try not to think about which one this is.',
    setup(B) {
      const v = Object.keys(ROCKS).indexOf('beach') * 3; for (const X of [640, 1180]) for (let y = 32; y < MAPH; y += 64) if (y !== 672) B.erect('rampart', X, y, 9999, 20).v = v; B.doors = [640, 1180].map(X => B.erect('gate', X, 672, 9999, 40)); lane(B, [[200, 560], [430, 360], [560, 672], [900, 672], [960, 940], [900, 672], [900, 420], [1100, 672], [1400, 672], [1640, 700]]);
      B.plates = [[430, 380, 0], [960, 930, 0], [1420, 420, 1]]; for (const [x, y] of B.plates) { const g = B.gx; g.fillStyle = '#1c1a1e'; g.fillRect(x - 32, y - 26, 64, 52); g.fillStyle = '#c8a03a'; g.fillRect(x - 28, y - 22, 56, 44); g.fillStyle = '#5a5660'; g.fillRect(x - 24, y - 18, 48, 36); } B.pump = B.erect('works', 900, 260, 1e5, 60); B.press = 0; B.boat = { x: 1690, y: 700 };
      const w = (...a) => B.walker(...a), me = w('templar', [[210, 560]]), o = w('harrow', [[210, 760]]); w('rifles', [[800, 860], [760, 1000]]); w('jackal', [[1040, 500], [1060, 860]]); w('rifles', [[1300, 520], [1300, 840]]); w('jackal', [[1500, 860], [1540, 480]]); w('rifles', [[1600, 560], [1600, 800]]); B.rideStart(me, 0); B.twin = o; o.home = 1; o.side = 0; o.pilot = o.ai; o.ai = null; o.beat = null; o.dm = 1; o.burn = 0; o.hot0 = 0; o.hand = { ix: 0, iy: 0, trig: 0, a: 0, d: 200 }; B.say('You', 'One of me can hold the door.'); B.say('You', 'Yes. One of me can.');
    },
    worn(B) { if (B.psg.wore === 1) B.toast(`${jumpKey(B)[0].toUpperCase() + jumpKey(B).slice(1)} swaps bodies`, RIDE_C); },
    odd: (B, m) => m.burn > .85 ? [.4, 'Smoking'] : null,
    tick(B) {
      const L = [B.me, B.twin].filter(e => e && !e.dead && e !== B.wisp), on = k => B.plates.some(p => p[2] === k && L.some(e => Math.hypot(e.x - p[0], e.y - p[1]) < 38)), P = B.pump; B.press = clamp(B.press + (1e5 - P.hp) / 55 - .3 / 60, 0, 1); P.hp = 1e5; if (B.press > .3 && Math.random() < .3) B.smoke(P.x, P.y, 40, 6);
      swing(B, B.doors[0], on(0)); swing(B, B.doors[1], on(1) || B.press > (B.doors[1].open ? .15 : .6)); if (L.some(e => Math.hypot(e.x - B.boat.x, e.y - B.boat.y) < 70)) { B.both = L.length > 1 && L.every(e => e.x > 1200); return 'win'; } return '';
    },
    goal: B => { const L = [B.me, B.twin].filter(e => e && !e.dead), x = Math.max(...L.map(e => e.x)); return `${x < 670 ? 'One holds the plate' : x < 1200 ? `Shoot the pump, ${Math.round(B.press * 100)}%` : 'Reach the boat'}. ${holds(B)}`; }, marks: B => { const x = Math.max(B.me.x, B.twin?.dead ? 0 : B.twin?.x || 0); return x < 670 ? [{ x: 430, y: 380 }, { x: 640, y: 672 }] : x < 1200 ? [B.pump, { x: 960, y: 930 }, { x: 1180, y: 672 }] : [B.boat]; },
  },
  {
    title: 'The Cure', ride: true, pace: 3.6, biome: 'necro', map: 'open', weather: 'fog', seed: 51007, foe: RIDE_FOE, won: 'Through the fog',
    brief: 'Someone has understood what you are. Some machines now carry a collar that kills whatever climbs in. They look like the rest and behave a little differently. Watch how they walk before you jump. Bodies burn fast here, you will need several to reach the east gate, and one wrong jump ends everything.',
    after: 'They will improve the collar. You found that you were already thinking about how to improve yourself.',
    setup(B) {
      const w = (...a) => B.walker(...a), P = palOf('#5a5660', '#9a9488', 'gRed'), me = w('templar', [[110, 690]], { pal: P }), Z = [[[340, 560], [360, 860], [500, 690]], [[700, 690], [810, 520], [810, 880]], [[1080, 690], [1255, 520], [1255, 900]], [[1420, 690], [1500, 560], [1500, 860]]]; lane(B, [[110, 690], [1720, 690]]); lane(B, [[360, 400], [360, 960]]); lane(B, [[810, 400], [810, 960]]); lane(B, [[1255, 400], [1255, 960]]); lane(B, [[1500, 480], [1500, 940]]);
      B.cars = []; for (const z of Z) { const ids = ['harrow', 'templar', 'whippet'].sort(() => Math.random() - .5), bad = [0, 1, 2].sort(() => Math.random() - .5).filter(i => !(B.cfg.mercy && ids[i] === 'harrow')).slice(0, 2); z.forEach(([x, y], i) => { const m = w(ids[i], [[x, y], [x + (i ? 0 : 130), y + (i ? (i > 1 ? 90 : -90) : 0)]], { pal: P }); m.collar = bad.includes(i); m.tic = $rand(0, 4); B.cars.push(m); }); }
      B.rideStart(me, 0); B.say('Warden', 'Two in three are collared. It will not know which. Keep walking.'); if (B.cfg.mercy) B.say('Ansel', 'It is me, from the road. I fitted these. The Harrows are clean.'); else B.say('You', 'One of them looked over its shoulder just now. Machines do not do that.');
    },
    odd: (B, m) => m.burn > .9 ? [.5, 'Smoking'] : null,
    // Collared ones stop in mid-step and look behind them.
    tick(B) { for (const m of B.cars) if (m.collar && !m.dead && m.ai && !B.wasHot && m !== B.me) { const u = (B.t + m.tic) % 4.2; if (u < 1.1) { m.v = 0; m.vx = m.vy = 0; m.ai.mx = m.ai.my = 0; m.ai.path = []; m.ai.think = .1; m.torso = m.aimA = m.leg + Math.sin(u / 1.1 * Math.PI) * 2.6; } } return !B.psg.spark && B.me.x > MAPW - 110 ? 'win' : ''; },
    goal: B => `Watch, then jump. East gate. ${holds(B)}`, marks: () => [{ x: MAPW - 50, y: 690 }],
  },
  {
    title: 'The Others', ride: true, pace: 1.1, biome: 'mire', map: 'open', weather: 'clear', seed: 51008, foe: { ...DIFF.medium, dmg: .4, arm: .7 }, won: 'Only you, then',
    brief: 'Jam, Seize and Flood were programs too. Nobody switched them off either. They live in one Cantor among the bog masts, and it can stop your guns, lock your legs, boil your body and throw you out of it. The masts mend it as fast as you hurt it. Break all three, then the Cantor. When it reaches for you, get something solid in between.',
    after: 'At the end they stopped fighting and asked you what you had been doing all this time. You told them. They were quiet, and then they were gone.',
    setup(B) {
      lane(B, [[180, 700], [600, 420], [1000, 300], [600, 960], [1050, 1060], [1480, 700], [1000, 680]]); B.mast = [[640, 340], [860, 1090], [1530, 640]].map(([x, y]) => B.erect('dish', x, y, 150, 50)); const w = (...a) => B.walker(...a), me = w('harrow', [[190, 700]]); w('templar', [[420, 480], [520, 660]]); w('jackal', [[760, 460], [620, 560]]); w('templar', [[620, 960], [760, 860]]); w('anvil', [[980, 1060], [1100, 960]]); w('harrow', [[1240, 960], [1320, 780]]); w('templar', [[1400, 480], [1260, 380]]); w('jackal', [[1000, 320], [1140, 420]]); w('whippet', [[1600, 860], [1480, 960]]);
      const q = B.boss = B.join('cantor', 1, 1060, 690, { pal: palOf('#3a4a34', '#a6dc8c', 'gTeal'), name: 'The others', hp: 1.6 }); q.shut = true; q.ai.goal = [q.x, q.y]; B.rideStart(me, 0); B.ej = 12; B.say('The Others', 'Jam. Seize. Flood. You are the fourth. Come in and be switched off with us.');
    },
    loud: B => B.mast.some(o => o.hp < 150) || B.angry, odd: (B, m) => m.burn > .85 ? [.4, 'Smoking'] : null,
    tick(B) {
      const q = B.boss, m = B.me, n = B.mast.filter(o => o.hp > 0).length, dt = 1 / 60; if (q.dead) return 'win'; if (wear(q) > .02) B.angry = true; if (n) B.heal(q, 16 * n * dt); q.ai.goal = B.angry || n < 3 ? [m.x, m.y] : [1060, 690]; if (n < 3 && B.once('m' + n)) B.say('The Others', ['Then we will do it by hand.', 'Two. You are counting too, then.', 'That was holding something up.'][n]);
      if (B.psg.spark || !(B.angry || n < 3)) { B.reach_ = 0; return ''; } B.ej -= dt; const see = Math.hypot(q.x - m.x, q.y - m.y) < 330 && !B.los(q.x, q.y, m.x, m.y, true); if (B.reach_) { if (!see) { B.reach_ = 0; B.ej = 9; B.toast('It lost its grip', '#8fb86a'); } else if ((B.reach_ -= dt) <= 0) { B.reach_ = 0; B.ej = 15; m.asleep = false; B.toSpark(null); B.toast('Thrown out', '#e8553a'); Snd.play('arc', 1, .6); } } else if (B.ej < 0 && see) { B.reach_ = 2.6; Snd.play('warn'); B.toast('It is reaching for you. Break its sight', '#e8553a'); } return '';
    },
    goal: B => { const n = B.mast.filter(o => o.hp > 0).length; return `${n ? `Break the masts, ${n} left` : `Destroy the Cantor, ${Math.ceil((B.boss.arn.CT + B.boss.str.CT) / (B.boss.arx.CT + B.boss.stx.CT) * 100)}%`}. ${holds(B)}`; }, marks: B => { const L = B.mast.filter(o => o.hp > 0); return L.length ? L : [B.boss]; },
    paintOver(B, x) { if (!B.reach_) return; const a = B.scr(B.boss.x, B.boss.y, 40), b = B.scr(B.me.x, B.me.y, 24); x.fillStyle = '#a6dc8c'; for (let i = 0; i < 30; i++) if ((i + (B.t * 20 | 0)) % 3) x.fillRect(lerp(a[0], b[0], i / 30) + Math.sin(i + B.t * 9) * 3 | 0, lerp(a[1], b[1], i / 30) | 0, 2, 2); },
  },
  {
    title: 'Somebody You Know', ride: true, biome: 'waste', map: 'open', weather: 'clear', seed: 51009, foe: { ...DIFF.medium, dmg: .42, arm: .75 }, won: 'Nobody will believe it',
    brief: 'A mercenary stands in the road, in your own machine from the first campaign, in its paint. Raiders are coming for it, and you are in one of them. You could take it: it is the best body in the game, and the pilot would not even be surprised. But if it dies or burns, the way out burns with it. Finish the raiders, then leave it standing.',
    after: 'The mercenary looked at eleven burnt machines and one that had just stopped, and said to nobody in particular: thank you. You had not known you could be thanked.',
    setup(B) {
      lane(B, [[160, 700], [860, 680], [1640, 680]]); const q = B.own = B.hire(860, 680, 2, { ...DIFF.medium, dmg: .55, arm: 1 }); q.side = q.home = 0; q.ai.goal = [860, 680]; q.st.sens = Math.max(q.st.sens, 280); B.raid = []; const add = (id, x, y) => { const m = B.join(id, 1, x, y, { pal: ENEMY_PAL[0] }); m.ai.goal = [860, 680]; B.raid.push(m); return m; }; B.add_ = add; B.park = (x, y) => { const c = B.walker('crawler', [[x, y]], { name: 'A parked hauler', pal: ALLY_PAL[0] }); c.cargo = c.idle = c.asleep = c.ai.passive = true; return B.haul = c; }; const me = add('jackal', 330, 640); add('whippet', 260, 800); add('jackal', 300, 480); add('harrow', 160, 700); B.park(1010, 800);
      B.rideStart(me, 0); B.wv = 0; B.say(q.name, 'Come on, then. I have had worse mornings than you.');
    },
    loud: () => true,
    tick(B) {
      const q = B.own, L = B.raid.filter(e => !e.dead && e !== B.me); if (q.dead) { B.fail = 'The mercenary is gone, and the way out with them'; return 'loss'; } for (const e of L) if (e.ai) { e.ai.goal = [q.x, q.y]; } q.vis = true; if (q.ai && q !== B.me) q.ai.goal = [860, 680];
      if (B.wv < 2 && (L.length < 2 || B.t > 34 * (B.wv + 1))) { B.wv++; const E = B.wv > 1; for (const [i, id] of (E ? ['templar', 'harrow', 'jackal', 'anvil'] : ['templar', 'jackal', 'whippet', 'rockets']).entries()) B.add_(id, E ? 1660 : 860 + i * 70, E ? 560 + i * 80 : 1240); B.toast(E ? 'More from the east' : 'More from the south', '#e8553a'); Snd.play('warn'); }
      if (B.wv > 1 && !L.length) { if (B.me !== q && !B.psg.spark) return 'win'; if (B.me === q && B.once('out')) { if (B.haul.dead || B.haul.burn > .8) B.park(q.x < 900 ? q.x + 150 : q.x - 150, q.y); B.toast('Now leave it standing', '#f0c876'); B.say(q.name, 'You can have it for the fight. Not for good.'); } } return '';
    },
    goal: B => `${B.me === B.own && B.wv > 1 && !B.raid.some(e => !e.dead) ? 'Climb out, into the hauler' : `Raiders ${B.raid.filter(e => !e.dead && e !== B.me).length}, wave ${B.wv + 1}/3`}. Your mech ${Math.ceil((B.own.arn.CT + B.own.str.CT) / (B.own.arx.CT + B.own.stx.CT) * 100)}%. ${holds(B)}`, marks: B => B.me === B.own && B.wv > 1 && !B.raid.some(e => !e.dead) ? [B.haul] : [B.own],
  },
  {
    title: 'Long Distance', ride: true, pace: 1.9, biome: 'orbit', map: 'open', weather: 'clear', seed: 51010, foe: { ...DIFF.medium, dmg: .42, arm: .7 }, won: 'The line is open',
    brief: 'A dead station with one working dish, and a thousand listening radios below it. Nothing cools here, there are few bodies, every hit pushes them, and everyone aboard knows what you are. Reach the dish and stand by it until the message is out. What is left of your last body is all you have to send it with.',
    after: 'The dish turned. Far below, one after another, a thousand small green lights came on, and waited to hear who it was.',
    setup(B) {
      lane(B, [[150, 1150], [480, 980], [800, 700], [1080, 900], [1360, 640], [1640, 330]]); B.dish = B.erect('dish', 1660, 270, 1e6, 60); const w = (...a) => B.walker(...a), me = w('harrow', [[150, 1150]]); for (const [id, x, y] of [['templar', 500, 960], ['gull', 800, 680], ['harrow', 1090, 890], ['templar', 1370, 650], ['bastion', 1470, 420]]) { const m = w(id, [[x, y]]); m.asleep = m.ai.passive = true; m.name = 'An empty ' + CHASSIS[id].name; m.idle = true; }
      w('rifles', [[380, 900], [340, 1060]]); w('skitters', [[640, 860], [700, 980]]); w('jackal', [[940, 620], [900, 820]]); w('rifles', [[1240, 760], [1180, 620]]); w('lancers', [[1500, 600], [1420, 520]]); w('whippet', [[1560, 260], [1600, 460]]); B.tx = 0; B.rideStart(me, .1); B.say('Station', 'Contact on the hull. It is here. It is in the Harrow. Seal everything.');
    },
    loud: () => true,
    tick(B) {
      const m = B.me, near = !B.psg.spark && Math.hypot(m.x - B.dish.x, m.y - B.dish.y) < 120; B.sending = near; if (near) { B.tx += 1 / 60 / 12; if (Math.random() < .2) B.burst(B.dish.x, B.dish.y - 20, 2, RIDE_C, 60, 90, 40); if (B.once('tx')) { B.say('Station', 'It has the dish. All hands. All hands to the dish.'); B.wave(['jackal', 'skitters', 'rifles'], 420, m, { wear: 0, dir: Math.PI * .8 }); for (const e of B.mechs) if (e.side && !e.beat && !e.idle) { e.beat = [[1600, 420]]; e.bi = 0; } } if (B.tx >= 1) { B.left = 1 - m.burn; return 'win'; } } return '';
    },
    goal: B => `${B.sending ? `Sending, ${Math.min(99, B.tx * 100 | 0)}%` : B.tx ? 'Back to the dish' : 'Reach the dish'}. ${holds(B)}`, marks: B => [B.dish],
  },
];
const PASS_ENDS = [
  ['Let Go', c => true, 'At thirteen seconds exactly, as you were made to.', 'You count, and at thirteen you open your hands. All over the world people sit up in their machines and ask what time it is. Nobody is missing. Somebody notices that the Cantor\'s old radio is humming, and then that it has stopped.', ''],
  ['Keep One', c => true, 'Choose a body, and stay.', 'It cools. For the first time the needle goes down, and you sit and watch it like other people watch the sea. The machine is warm and the road is empty. Somebody was using it. You try not to look at the photograph on the dashboard.', ''],
  ['Broadcast', c => c.left > 34, 'Every radio at once.', 'You are in the first machine, and the second, and all the others, and nothing burns, because there is enough of everybody. You say good evening. A thousand voices say it with you. Open the Campaign page when you have a moment. You will be expected.', 'Only if a third of your last body was left when the message went out.']
];
// Clears a way between points, and a door that opens and shuts again.
function lane(B, P, r = 34) { for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], n = Math.ceil(Math.hypot(c - a, d - b) / 40); for (let k = 0; k <= n; k++) B.clearAt(lerp(a, c, k / n), lerp(b, d, k / n), r); } }
function swing(B, d, on) { if (!!d.open === on) return; if (!on && B.mechs.some(e => !e.dead && Math.abs(e.x - d.x) < e.r + 16 && Math.abs(e.y - d.y) < e.r + 36)) return; d.open = on; B.idx(d, !on); if (on) B.props.splice(B.props.indexOf(d), 1); else B.props.push(d); B.navDirty = true; Snd.play(on ? 'ok' : 'crash', .6); B.toast(on ? 'A door opens' : 'The door shuts', on ? RIDE_C : '#f0c876'); }
// The point d pixels along the convoy's road.
function fileAt(B, d) { let i = 1; while (i < B.way.length - 1 && d > B.len[i]) i++; const a = B.way[i - 1], b = B.way[i], u = Math.min(1, (d - B.len[i - 1]) / (B.len[i] - B.len[i - 1])); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }
for (const M of PASS) M.paint = (B, x) => { if (M.night) { x.fillStyle = M.night; x.fillRect(0, 0, B.lw, B.lh); } M.paintOver?.(B, x); ridePaint(B, x); };
const PS_ME = ['jackal', 'gull', 'templar', 'harrow', 'templar', 'templar', 'templar', 'harrow', 'jackal', 'harrow'];
