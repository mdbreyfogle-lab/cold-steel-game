// Cold Steel: the living battlefield. Night and headlights, buildings that lose their top and topple, bystanders and convoys, pilots who give up or run, radio chatter.
// Only where cfg.live is set: skirmish, contracts, Conquest and online. Missions, Last Stand, training and the sandbox stay exactly as they were.
const TIMES = { day: { name: 'Day', d: 'Everybody sees normally.' }, dusk: { name: 'Dusk', sens: .8, veil: '#1c1024', a: .34, d: 'Sensors -20%.' }, night: { name: 'Night', sens: .6, veil: '#050818', a: .62, d: 'Sensors -40%. Headlights reach far ahead, and give you away.' } };
// Biomes where people live: how many groups may be about, and whether a road is worth a convoy. No night in orbit, it is always night there.
const TOWNS_ = { city: 5, necro: 2, forest: 3, arctic: 2, beach: 4, waste: 3, mire: 2, yard: 4, foundry: 4, salt: 2 }, someTime = bio => bio === 'orbit' ? 'day' : pick(['day', 'day', 'day', 'day', 'day', 'dusk', 'dusk', 'night', 'night', 'night']);
const THANKS = { man: 1000, truck: 10000 }, BEAM = .5, RUN = 34;
PROPS.truck = { w: 26, d: 22, h: 18, hp: 45, hard: 0, rub: 'rust', draw(r, v) {
  const c = v & 1; G.at((v >> 1) * Math.PI / 4, 0, 0, 0); for (const s of [-1, 1]) for (const x of [-9, -3, 9]) G.tube([x, s * 6.5 - s, 3], [x, s * 6.5 + s, 3], 3, 3, MAT.dark, 7);
  G.box(0, 0, 3, 28, 11, 3, MAT.metal); G.box(9.5, 0, 6, 7, 11, 8, c ? MAT.haz : MAT.rust, 0, .8, .95); G.box(12.6, 0, 9, 1, 8, 3, MAT.gAmber); G.box(-4, 0, 6, 17, 12, 9, c ? MAT.canvas || MAT.wood : MAT.wood, 'r', .95, .8); G.at(0, 0, 0, 0);
} };
// What people say. ENEMY and friends speak under the name of their mech.
const CHAT = {
  start: ['Quill', ['Contracts say nobody lives down there. Contracts are written by people who live elsewhere.', 'You are cleared to land. You were going to anyway.', 'Weather is what it is. Bring the mech back, the pilot is replaceable.']],
  night: ['Quill', ['It is dark down there. Headlights show you the way, and show everybody you.', 'No moon tonight. Whoever keeps the lamps on dies last or first, opinions differ.']],
  folk: ['Quill', ['Movement between the houses. Those are people. Try to fight around them.', 'There are still families down there. They will thank you if they live.']],
  convoy: ['Quill', ['Three trucks are crossing the field. Drivers say they are not stopping for a war.', 'Convoy on the road. Medicine, they say. Get it across and they pay.']],
  spot: [0, ['There. I see one.', 'Contact. Finally somebody to talk to.', 'I have eyes on you. Say something nice.', 'Whoever you are, you are standing in my field.']],
  ally: [0, ['I see them.', 'Enemy in sight. Yours or mine?', 'Contact ahead. I am going in.']],
  arm: [0, ['I lost something. It was important.', 'That was my good arm.', 'Half the lights on my board just went out.']],
  armA: [0, ['They took a piece off me. Still walking.', 'I am hit badly. Cover me.', 'Losing plate over here.']],
  fell: [0, ['One of ours is down. Close up.', 'They got one of us. Make it expensive.', 'We are fewer than we were. Keep shooting.']],
  fellA: [0, ['We lost one. Keep moving.', 'That was a friend of mine.']],
  last: [0, ['Just me, then.', 'Everybody else is dead or smarter than me.', 'Fine. Come and get it.']],
  yield: [0, ['Enough! I am climbing out. Keep the machine.', 'Do not shoot. It is yours, all of it.', 'They do not pay me for this part. I am out.']],
  flee: [0, ['I am done here. You never saw me.', 'Falling back. Do not follow me.', 'This was supposed to be an easy job.']],
  gone: ['Quill', ['That one is off the field. It will not be back.', 'It ran. Count it as a win, everybody else does.']],
  hurt: ['Quill', ['Your mech is coming apart. Find a wall.', 'I am reading more holes than mech.']],
  dead: ['Quill', ['Some of those people did not make it.', 'Watch your fire. There are people under it.']],
  truck: ['Quill', ['We lost a truck.', 'One truck is burning. The others keep driving.']],
  over: ['Quill', ['The convoy is through. They send their thanks, and money.']]
};
Object.assign(Battle.prototype, {
  liveSetup() {
    const b = this.cfg.biome, S = this.seed % 9973, n = this.cfg.own ? 0 : (TOWNS_[b] || 0) * (this.cfg.wide ? 2 : 1); this.folk = []; this.convoy = []; this.toll = { out: 0, lost: 0, through: 0, burnt: 0 }; this.lines = []; this.airT = 0; this.liveT = 0; this.nav ||= {}; for (const m of this.mechs) m.lit = !!this.dark;
    for (let i = 0; i < n; i++) if (hash(S, i, 5) < .75) for (let k = 0; k < 14; k++) { const x = 330 + hash(S, i, k + 11) * (MAPW - 660), y = 110 + hash(S, i, k + 41) * (MAPH - 220); if (!this.wet_(x, y) && !this.propAt(x, y)) { const c = 3 + (hash(S, i, 7) * 4 | 0); this.folk.push({ x, y, n: c, n0: c, a: 0, run: 0, s: i, cr: 0 }); break; } }
    if (n && hash(S, 3, 77) < .4) { const back = hash(S, 4, 77) < .5, y = MAPH * (.3 + hash(S, 5, 77) * .4), x = back ? MAPW - 330 : 330; const L = this.path({ x, y, cl: CLS.L }, back ? 50 : MAPW - 50, y); if (L.length > 8) { for (let i = 0; i < 3; i++) { const o = this.erect('truck', x + (back ? 40 : -40) * i, y, PROPS.truck.hp, 18); o.v = (back ? 8 : 0) + (i & 1); o.trail = L.map(p => [...p]); o.wait = 3; this.convoy.push(o); } } }
  },
  wet_(x, y) { return ['deep', 'lava', 'water', 'brine', 'slime', 'crust'].includes(this.terr(x, y)); },
  // One step of everything new. On a guest's device only the picture runs (see liveNet).
  living(dt) {
    for (const o of this.convoy) this.drive(o, dt); for (const f of this.folk) if (!f.sh) this.flee_(f, dt); this.folk = this.folk.filter(f => f.n > 0 && !f.out);
    if ((this.liveT -= dt) > 0) return; this.liveT = .5; const M = this.mechs, alive = s => M.filter(m => !m.dead && !m.owner && !m.fix && (m.ctrl ? m.ctrl.side : m.side) === s), foes = alive(1), pals = alive(0);
    if (this.t > 1.5 && !this.told) { this.told = true; this.chat(this.dark === 1 ? 'night' : this.convoy.length ? 'convoy' : this.folk.length ? 'folk' : 'start', null, 1); }
    for (const m of M) {
      if (m.owner || m.fix || m.ch.unit) continue; const men = !m.ch.flesh && m.ai; if (m.dead) { if (!m.wept && !m.left) { m.wept = true; const q = pick(alive(m.side).filter(e => e.ai && !e.ch.flesh)); if (q && !m.ranOff && !m.gaveUp) this.chat(m.side ? alive(1).length === 1 ? 'last' : 'fell' : 'fellA', q, .7); } continue; }
      if (men && m.side && m.met && !m.hailed) { m.hailed = true; this.chat('spot', m, .4); } if (men && !m.side && m.ai.tgt && !m.hailed) { m.hailed = true; this.chat('ally', m, .4); }
      const f = sum(COMPS.map(c => m.arn[c] + m.str[c])) / sum(COMPS.map(c => m.arx[c] + m.stx[c])); if (f < .6 && !m.moan) { m.moan = true; if (men) this.chat(m.side ? 'arm' : 'armA', m, .5); } if (m.player && f < .4 && !m.warned) { m.warned = true; this.chat('hurt', null, 1); }
      if (men && this.dark) m.lit = !m.ai.tgt; if (m.side && men) this.waver(m, f, foes, pals);
    }
  },
  // Does a beaten pilot go on? Asked once, when the mech is nearly done for or alone against several. Champions, mechs with another life and duels are never asked.
  waver(m, f, foes, pals) {
    if (m.asked || m.proud || this.mode || this.cfg.duel || this.over || m.ctrl || m.ai.flee) return; const bare = m.str.LA <= 0 && m.str.RA <= 0; if (!(f < .38 || bare || foes.length === 1 && pals.length > 1 && f < .62)) return; m.asked = true;
    if (Math.random() > { easy: .6, medium: .45, hard: .3 }[this.cfg.diff]) return; if (m.vis && !m.rival && Math.random() < .55) return this.giveUp(m); m.ai.flee = this.t || .01; m.ai.path = []; this.chat('flee', m, 1); this.toast(m.name + ' is running', '#f0c876');
  },
  // The pilot climbs out and the machine stands there whole, for whoever strips it. Counts as beaten by the player.
  giveUp(m) { if (m.dead) return; m.gaveUp = true; m.dead = true; m.v = m.vx = m.vy = 0; if (m.ctrl) this.release(m); for (const s of this.brood(m)) this.kill(s, null); this.stat.kills++; if (m.ch.tons > this.me.ch.tons) this.stat.big++; this.chat('yield', m, 1); this.toast(m.name + ' gives up', '#8fd8f0'); this.leaveWreck(m); this.folk?.push({ x: m.x + 14, y: m.y + 12, n: 1, n0: 1, a: 0, run: 1, s: 9, cr: 0, crew: true }); },
  // Off the field for good: no wreck, nothing to strip.
  ranOff(m) { if (m.dead) return; m.ranOff_ = true; m.dead = true; m.wept = true; m.v = m.vx = m.vy = 0; for (const s of this.brood(m)) this.kill(s, null); this.toast(m.name + (m.side ? ' got away' : ' is off the field'), '#a09888'); if (m.side) this.chat('gone', null, .8); },
  bolt_(m, dt) {
    const A = m.ai, x = m.x > MAPW / 2 ? MAPW : 0; m.ping = this.t + .5; m.tgt = A.tgt = null; if (this.t - A.flee > 28 && m.vis) { if (m.side) return this.giveUp(m); A.flee = 0; return; } if (x ? m.x > MAPW - 52 : m.x < 52) return this.ranOff(m);
    if ((A.think -= dt) < 0) { A.think = 1; A.path = this.path(m, x ? MAPW - 20 : 20, m.y); } this.follow(m); if (m.v < 5) { A.stuck += dt; if (A.stuck > 2) { A.stuck = 0; A.path = []; const a = Math.random() * TAU; A.mx = Math.cos(a); A.my = Math.sin(a); A.think = .8; } } else A.stuck = 0; m.ix = A.mx; m.iy = A.my; m.aimA = m.leg;
  },
  // ----- bystanders -----
  flee_(f, dt) {
    f.cr -= dt; let d = 1e9, b = null; for (const m of this.mechs) if (!m.dead && !m.owner) { const q = Math.hypot(m.x - f.x, m.y - f.y); if (q < d) { d = q; b = m; } } if (!f.run && b && d < 150) f.run = this.t || .01;
    if (b && d < b.r * .9 && b.v > 6 && !b.ch.fly && f.cr <= 0) { f.cr = .45; this.folkHit(f.x, f.y, 1, 1, f); } if (!f.run) return; f.age = (f.age || 0) + dt; if (f.age > 45) { this.toll.out += f.crew ? 0 : f.n; f.out = true; return; } // they have found a cellar
    const Y = f.y < MAPH / 2 ? -1 : 1; let vx = 0, vy = Y; if (b && d < 130) { const k = 1.5 * (1 - d / 150); vx += (f.x - b.x) / d * k; vy += (f.y - b.y) / d * k; } if (f.side > 0) { f.side -= dt; vx += f.way * 1.6; vy *= .3; }
    const l = Math.hypot(vx, vy) || 1, x = f.x + vx / l * RUN * dt, y = f.y + vy / l * RUN * dt; f.a = Math.atan2(vy, vx); if (this.propAt(x + vx / l * 7, y + vy / l * 7) || this.wet_(x + vx / l * 7, y + vy / l * 7)) { if (!(f.side > 0)) f.way = hash(f.s, this.t | 0) < .5 ? -1 : 1; else f.way *= -1; f.side = .9; const X = f.x + f.way * RUN * dt; if (!this.propAt(X, f.y)) f.x = clamp(X, 20, MAPW - 20); return; } f.x = clamp(x, 14, MAPW - 14); f.y = y;
    if (y < 14 || y > MAPH - 10) { this.toll.out += f.crew ? 0 : f.n; f.out = true; }
  },
  folkHit(x, y, r, dmg, only) { for (const f of only ? [only] : this.folk) { const d = Math.hypot(f.x - x, f.y - y); if (d < 210 && !f.run) f.run = this.t || .01; if (d > r + 7 || f.n <= 0) continue; const k = Math.min(f.n, Math.ceil(dmg / 9)); f.n -= k; if (!f.crew && !f.sh) { this.toll.lost += k; this.chat('dead', null, .6); } this.burst(f.x, f.y, 4 * k, '#7a1f1c', 40, 50, 5); } },
  drive(o, dt) {
    if (o.hp <= 0 || o.gone_) return; if ((o.wait -= dt) > 0) return; const i = this.convoy.indexOf(o), a = this.convoy.slice(0, i).reverse().find(q => q.hp > 0 && !q.gone_); if (a && Math.hypot(a.x - o.x, a.y - o.y) < 40) return; const L = o.trail; while (L.length && Math.hypot(L[0][0] - o.x, L[0][1] - o.y) < 14) L.shift();
    if (!L.length || o.x < 60 || o.x > MAPW - 60) { o.gone_ = true; this.toll.through++; this.idx(o, false); this.props.splice(this.props.indexOf(o), 1); if (this.convoy.every(q => q.gone_ || q.hp <= 0)) this.chat('over', null, 1); return; }
    const dx = L[0][0] - o.x, dy = L[0][1] - o.y, l = Math.hypot(dx, dy) || 1, x = o.x + dx / l * 30 * dt, y = o.y + dy / l * 30 * dt; if (this.mechs.some(m => !m.dead && Math.hypot(m.x - x - dx / l * 12, m.y - y - dy / l * 12) < m.r + 12)) return; this.idx(o, false); o.x = x; o.y = y; this.idx(o, true); o.v = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8) * 2 + (i & 1);
  },
  // What the people who got away are worth to them.
  thanks() { const T = this.toll; if (!T) return null; const men = T.out + sum(this.folk.filter(f => !f.crew && !f.sh).map(f => f.n)), trucks = this.convoy.filter(o => o.gone_ || o.hp > 0).length; return { men, trucks, lost: T.lost, pay: men * THANKS.man + trucks * THANKS.truck }; },
  // ----- buildings -----
  // 0 whole, 1 torn, 2 the top is gone. Only looks: a wall blocks shots until it falls.
  ruin(o) { const f = o.hp / o.p.hp; return f >= .5 || o.p.tree ? false : this.live && f < .27 && o.p.hp > 100 && o.p.h > 40 ? 2 : true; },
  // Tall things fall away from whoever shot them, and hurt what they land on, a neighbour too.
  topple(o, src) {
    if (o.p.tree || o.p.hp <= 100 || o.p.h <= 40 || o.p.solid) return; const a = src ? Math.atan2(o.y - src.y, o.x - src.x) : hash(o.x, o.y) * TAU, L = o.w / 2 * Math.abs(Math.cos(a)) + o.d / 2 * Math.abs(Math.sin(a)), H = o.p.h * .55, c = '#75706b';
    for (let i = 0; i < 9; i++) { const d = L + H * i / 8; this.chunk(o.x + Math.cos(a) * d + $rand(-9, 9), o.y + Math.sin(a) * d + $rand(-7, 7), $rand(3, 16), c); if (i % 2) this.part(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, 5, $rand(1, 2), 'smoke', $rand(10, 17), '#6a625c', Math.cos(a) * 14, Math.sin(a) * 14, 8); }
    this.splash(o.x + Math.cos(a) * (L + H * .5), o.y + Math.sin(a) * (L + H * .5), 24, 8, -1, src);
  },
  // ----- light -----
  beamer(m = this.me) { if (!this.dark || m.dead) return false; m.lit = !m.lit; Snd.play('ui'); return true; },
  // In the dark: e sees m close by, from afar when m has its lamps on, and far ahead in its own.
  glim(e, m) { const d = Math.hypot(e.x - m.x, e.y - m.y) - m.r, k = 1 / (this.dark === 1 ? TIMES.night.sens : TIMES.dusk.sens), s = this.vents && this.steam(m.x, m.y) ? Math.min(70, e.st.sens) : e.st.sens; return d < s || s > 70 && (m.lit && d < s * k || e.lit && d < s * k * 1.1 && Math.abs(angDiff(e.torso, Math.atan2(m.y - e.y, m.x - e.x))) < BEAM); },
  beamR(e) { return e.st.sens / (this.dark === 1 ? TIMES.night.sens : TIMES.dusk.sens) * 1.1; },
  // The part of the fog that headlights open, on any canvas; k its scale.
  beams_(f, k = 1, ox = 0, oy = 0) { if (!this.dark) return; f.fillStyle = '#000'; for (const e of this.eyes()) if (e.lit && !e.dead) { f.beginPath(); f.moveTo((e.x - ox) * k, (e.y - oy) * k); f.arc((e.x - ox) * k, (e.y - oy) * k, this.beamR(e) * k, e.torso - BEAM, e.torso + BEAM); f.fill(); } },
  sees_(x, y) { return this.spec || this.eyes().some(e => Math.hypot(e.x - x, e.y - y) < e.st.sens + 12); },
  nightfall(x) {
    const T0 = this.dark === 1 ? TIMES.night : TIMES.dusk, rich = this.v3 && V3.on, T = rich ? { ...T0, a: T0.a * .22 } : T0, { lw, lh } = this, C = this.nightC ||= mkCanvas(1, 1); if (C.width !== lw || C.height !== lh) { C.width = lw; C.height = lh; } const g = C.getContext('2d'); g.globalCompositeOperation = 'copy'; g.globalAlpha = T.a; g.fillStyle = T.veil; g.fillRect(0, 0, lw, lh); g.globalCompositeOperation = 'destination-out';
    const near = o => { if (this.fp) return true; const p = this.scr(o.x, o.y, 0); return p[0] > -300 && p[1] > -300 && p[0] < lw + 300 && p[1] < lh + 300; }, shape = (c, P) => { c.beginPath(); this.outline(P).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); }, ring = (X, Y, r) => { const P = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; P.push([X + Math.cos(a) * r, Y + Math.sin(a) * r]); } return P; };
    g.fillStyle = '#000'; for (const e of this.eyes()) if (near(e)) { g.globalAlpha = .3; shape(g, ring(e.x, e.y, e.st.sens)); g.globalAlpha = .25; shape(g, ring(e.x, e.y, e.st.sens * .6)); }
    const L = this.mechs.filter(e => e.lit && !e.dead && !e.owner && (e.vis || !e.side || this.spec) && near(e)).map(e => { const R = this.beamR(e), D = []; for (let i = 0; i <= 10; i++) { const a = e.torso + BEAM * (i / 5 - 1), c = Math.cos(a), s = Math.sin(a); let d = e.r; while (d < R) { const o = this.propAt(e.x + c * d, e.y + s * d); if (o && o.p.h > 24) break; d += 9; } D.push([c, s, Math.min(d, R)]); } return k => [[e.x, e.y], ...D.map(([c, s, d]) => [e.x + c * Math.min(d, R * k), e.y + s * Math.min(d, R * k)])]; });
    for (const f of L) for (const [k, a] of [[1, .4], [.75, .35], [.45, .3]]) { g.globalAlpha = a; shape(g, f(k)); }
    const glow = (o, r, a) => { if (near(o)) { g.globalAlpha = a; shape(g, ring(o.x, o.y, r)); g.globalAlpha = a * .8; shape(g, ring(o.x, o.y, r * .55)); } }; for (const o of this.burning) glow(o, 70 + Math.sin(this.t * 9 + o.x) * 5, .5); for (const o of this.pools) glow(o, 40, .3); for (const h of this.gHot || []) if (h.k % 2) glow(h, 58, .4); for (const o of this.convoy) if (o.hp > 0 && !o.gone_) glow(o, 44, .5); let n = 0; for (const s of this.shots) if (n++ < 40 && !(s.wait > 0)) glow(s, 26, .35); for (const m of this.mechs) if (!m.dead && this.t < m.ping && m.ping - this.t > 1.05 && (m.vis || !m.side)) glow(m, 60, .5);
    g.globalAlpha = 1; x.drawImage(C, 0, 0); if (rich) return; x.fillStyle = '#ffe9a8'; for (const f of L) { x.globalAlpha = .07; shape(x, f(1)); shape(x, f(.6)); } x.globalAlpha = 1;
  },
  people(x) {
    const C = ['#c8b088', '#8a6a5a', '#6a7f8c', '#a05a40', '#d8d0c0']; for (const f of this.folk) if (f.n > 0 && this.sees_(f.x, f.y) && !(this.fp && this.los(...(this.pic ? [this.cam.x, this.cam.y] : [this.me.x, this.me.y]), f.x, f.y))) for (let i = 0; i < f.n; i++) { const X = f.x + (hash(f.s, i, 1) - .5) * 20, Y = f.y + (hash(f.s, i, 2) - .5) * 14, a = this.scr(X, Y, 0), b = this.scr(X, Y, 9), h = clamp(Math.abs(a[1] - b[1]), 3, 40); if (a[0] < -9 || a[1] < -9 || a[0] > this.lw + 9 || a[1] > this.lh + 50) continue; const w = Math.max(2, h * .36 | 0), j = f.run ? Math.sin(this.t * 13 + i * 2) * h * .12 : 0, T = a[1] - h + j | 0, L = a[0] - w / 2 | 0; if (h > 13) { const u = h / 12, s = f.run ? Math.sin(this.t * 13 + i * 2) * u * 1.4 : 0, c = f.crew ? '#8fd8f0' : C[(i + f.s) % 5], B = (X, Y, W, H, c) => { x.fillStyle = c; x.fillRect(a[0] + X * u | 0, T + Y * u | 0, Math.ceil(W * u), Math.ceil(H * u)); }; B(-1.7, 7.4, 1.5, 4.6 + s / u * .4, '#2a2428'); B(.3, 7.4, 1.5, 4.6 - s / u * .4, '#2a2428'); B(-1.9, 3, 3.8, 4.8, c); B(-2.8, 3.2 + s / u * .3, 1, 3.8, c); B(1.9, 3.2 - s / u * .3, 1, 3.8, c); B(-1, 0, 2.1, 2.7, '#d8b090'); B(-1.2, -.3, 2.5, 1, '#3a2c28'); continue; } x.fillStyle = '#0d0708'; x.fillRect(L - 1, T - 1, w + 2, h + 2 | 0); x.fillStyle = f.crew ? '#8fd8f0' : C[(i + f.s) % 5]; x.fillRect(L, T + h * .3 | 0, w, h * .7 | 0); x.fillStyle = '#d8b090'; x.fillRect(L, T, w, Math.max(1, h * .3 | 0)); }
  },
  // ----- radio -----
  // k a line of CHAT, m who speaks, p how likely. One voice at a time, and quiet in between; the important ones (p = 1) may push in.
  chat(k, m, p) { if (this.ord || m && isTen(m)) return; const V = m?.rival && RIVALS[m.rival].say[k.replace(/A$/, '')]; if (V && k !== 'yield' && this.net !== 'guest' && this.once('rv' + k + m.n)) return this.say(m.name, pick(V)); if (this.net === 'guest' || this.comms.length > (p === 1 ? 1 : 0) || this.t < this.airT && p < 1 || Math.random() > p) return; const [who, L] = CHAT[k], a = L.filter(s => !this.lines.includes(s)), s = pick(a.length ? a : L); this.lines.push(s); this.airT = this.t + 9; this.say(who || (m.player ? 'You' : m.name), s); },
  airwaves(dt) { const c = this.comms[0]; if (c && !c.t) Snd.play(TEN_WHO.test(c.who) ? 'babble' : 'radio'); if (c && (c.t += dt) > 1.6 + c.s.length * .045) this.comms.shift(); },
  liveHud(x, W, H) { if (!this.over) this.radio(x, W, H); if (this.dark && !this.me.dead) { const m = this.me, y = (m.ch.menu ? H - 92 : H - 66) - (m.rig ? 8 : 0) - (m.sh ? 8 : 0) - (W < 250 ? 20 : 0); text(x, m.lit ? 'Lights on' : 'Lights off', 5, y, m.lit ? '#ffe9a8' : '#a09888'); } },
  // ----- online -----
  // What the guest needs besides the mechs, and how it is taken in there.
  liveState() { const r = Math.round; return this.live ? [this.folk.map(f => [r(f.x), r(f.y), f.n, f.s, f.run ? 1 : 0, f.crew ? 1 : 0]), this.convoy.map(o => o.gone_ ? 0 : [r(o.x), r(o.y), o.v, r(o.hp)]), [this.toll.out, this.toll.lost]] : 0; },
  liveTake(s) {
    if (!this.live || !Array.isArray(s)) return; const num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : a; this.folk = s[0].slice(0, this.wd ? 60 : 20).map(([x, y, n, i, run, crew]) => ({ x: num(x, 0, MAPW), y: num(y, -20, MAPH + 20), n: num(n, 0, 9), s: num(i, 0, 99), run, crew: !!crew })); this.toll.out = num(s[2][0], 0, 999); this.toll.lost = num(s[2][1], 0, 999);
    this.convoy.forEach((o, i) => { const q = s[1][i]; if (o.hp <= 0 || o.gone_) return; if (!q) { o.gone_ = true; this.idx(o, false); const k = this.props.indexOf(o); if (k >= 0) this.props.splice(k, 1); return; } this.idx(o, false); o.x = num(q[0], 0, MAPW); o.y = num(q[1], 0, MAPH); o.v = num(q[2], 0, 15) | 0; this.idx(o, true); });
  }
});
