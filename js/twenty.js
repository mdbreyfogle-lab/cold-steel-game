// Cold Steel: Twenty, the second campaign, played as a hatchling. A mission here has the fields of MISSIONS plus eat: true, which swaps salvage for eating (feed),
// takes the player out of the enemy's shared sensors and gives every guard a lamp (look). No credits, no mech lab: S.twenty keeps the missions done and the best meat of each.
// Meat heals now or is kept (Q, the deploy button); kept meat becomes plate when the skin is shed. From mission 4 a body has an instinct (R, SKILL), and each new skin takes one organ (ORGANS, offered by diet).
// loud: true switches the lamps off: everyone sees everyone. The save c = S.twenty: body (second and third skin), org (an organ per skin), diet, kin, boats, door, end.
ITEMS.nip = W('nip', 'Milk teeth', 'N', 'melee', { t: .4, s: 1, dmg: 7, cd: .5, heat: .5, rng: 15, cls: '-', g: 1, cost: 0, d: 'New, and very sharp, and there are more behind them.' });
{ const c = C('hatch', 'Hatchling', 'N', 6, 122, 0, {}, 'It is the size of a truck and has not worked out what trucks are for.', {}, { CT: ['nip'] }, { legs: 'man', body: 'stalk', w: 13, l: 12, h: 7, hip: 8.5, r: 7, x: [] });
  c.arm = { HD: 10, CT: 26, LT: 12, RT: 12, LA: 8, RA: 8, LL: 12, RL: 12 }; c.npc = c.flesh = c.bare = true; c.wc = 'L'; CHASSIS.hatch = c; }
const PUP = palOf('#5a4a4e', '#b9a88a', 'gRed'), MEAT = { plate: .04, max: 12 };
// Skins: the mission each one starts with; the body is grown (shed) in the mission before.
const FROM = [0, 3, 6, 9, 11], skinOf = i => FROM.filter(f => i >= f).length - 1, sum = a => a.reduce((x, y) => x + y, 0);
const twId = (c, i) => ['hatch', 'skulk', c.body[0] || 'flenser', c.body[1] || 'pede', 'urmaw'][skinOf(i)];
const ORGANS = [
  [['hide', 'Tank Hide', 'Armour'], ['sac', 'Quill Sac', 'A fan of bone quills', 'quills', 'LT'], ['gall', 'Acid Gall', 'Spits acid', 'gland', 'RT']],
  [['ribs', 'Welded Ribs', 'Armour'], ['throat', 'Second Throat', 'A shriek that locks legs', 'shriek', 'CT'], ['arms', 'Feeding Arms', 'Tendrils that heal you', 'lash', 'CT']],
  [['shell', 'Boiler Shell', 'Armour'], ['spines', 'Spines', 'More bone quills', 'quills', 'RT'], ['crop', 'Bile Crop', 'Throws bile over walls', 'bile', 'LT']],
  [['keel', 'Iron Keel', 'Armour'], ['choir', 'Choir', 'A shriek that locks legs', 'shriek', 'CT'], ['furnace', 'Furnace Gut', 'Wounds close three times as fast']]
], DIET = ['tanks', 'gunners', 'reactors'];
// How many of each kind fed the skin that begins with mission FROM[k]; more makes its organ stronger.
const dietOf = (c, k) => [0, 1, 2].map(n => sum(c.diet.slice(FROM[k - 1], FROM[k]).map(d => d[n]))), organOf = (c, k) => ORGANS[k - 1].findIndex(o => o[0] === c.org[k - 1]), power = n => 1 + .05 * Math.min(8, n);
const twOffer = c => { for (let k = 1; k < 5; k++) if (c.st >= FROM[k] && organOf(c, k) < 0) return k; return 0; };
// The loadout and the extras of a body: hide (armour), mul (damage per weapon), heal.
function twLo(id, c, i) {
  if (id === 'hatch') return { lo: hatchLo(), hide: 1, mul: {}, heal: 1 }; const lo = stock(id), o = { lo, hide: 1 + (c.door === 1 && i > 9 ? .15 : 0), mul: {}, heal: 1 };
  for (let k = 1; k <= skinOf(i); k++) { const n = organOf(c, k), q = ORGANS[k - 1][n], p = power(dietOf(c, k)[n] || 0); if (!q) continue; if (!n) o.hide += (.08 + .04 * k) * p; else if (q[3]) { lo.items[q[4]].push({ id: q[3], g: ITEMS[q[3]].g }); o.mul[q[3]] = Math.max(o.mul[q[3]] || 1, p); } else o.heal = 3 * p; }
  if (skinOf(i)) o.hide += twPlate(skinOf(i), sum(c.meat.slice(FROM[skinOf(i) - 1], FROM[skinOf(i)]))); return o;
}
const twPlate = (k, meat) => Math.min(MEAT.max * k, meat) * MEAT.plate / k;
const SKILL = { skulk: ['Pounce', 5], flenser: ['Pounce', 5], roc: ['Stoop', 5], pede: ['Dive', 1.5], glut: ['Swallow', 7], urmaw: ['Howl', 12] };
const hatchLo = () => { const lo = stock('hatch'); lo.arm = { ...CHASSIS.hatch.arm }; return lo; };
// The Foundry's cellar. Its walls outlast anything the player has.
Object.assign(PROPS, {
  brickh: { w: 64, d: 14, h: 28, hp: 1e6, hard: 9, draw() { G.box(0, 0, 0, 64, 14, 26, MAT.brick, 'b'); G.box(0, 0, 26, 66, 16, 2, MAT.slate); } }, brickv: { w: 14, d: 64, h: 28, hp: 1e6, hard: 9, draw() { G.box(0, 0, 0, 14, 64, 26, MAT.brick, 'b'); G.box(0, 0, 26, 16, 66, 2, MAT.slate); } },
  yardgate: { w: 14, d: 92, h: 30, hp: 1e6, hard: 9, draw() { G.box(0, 0, 0, 8, 90, 26, MAT.metal, 'g'); G.box(0, 0, 11, 10, 90, 4, MAT.haz, 'h'); for (const y of [-43, 43]) G.box(0, y, 0, 14, 6, 30, MAT.rust); } },
  fusebox: { w: 18, d: 14, h: 30, hp: 60, hard: 9, rub: 'rust', draw() { G.box(0, 0, 0, 18, 12, 24, MAT.rust, 'p'); G.box(0, 6.4, 8, 10, 1, 8, MAT.gAmber); for (const x of [-5, 0, 5]) G.limb([x, 0, 24], [x * 1.6, -5, 34], 1.6, 1.6, MAT.dark); G.tube([0, 0, 24], [0, 0, 28], 3, 3, MAT.gAmber, 7); } }
});
Object.assign(Battle.prototype, {
  put(k, x, y) { const p = PROPS[k], o = { k, p, x, y, w: p.w, d: p.d, hp: p.hp, v: 0, fire: 0 }; this.props.push(o); this.idx(o, true); this.navDirty = true; return o; },
  crawl(x, y) { const m = this.me; m.x = x; m.y = y; this.grown(m, this.cfg.grow); m.leg = m.torso = m.aimA = 0; m.st.sens = Math.max(300, m.st.sens); this.clearAt(x, y, 34); this.cam.x = x; this.cam.y = y; this.meat = 0; this.gut = 'keep'; this.seen = 0; this.alert = -9; },
  grown(m, g) { m.pal = PUP; if (m.ch.id === 'hatch') m.healX = .3; else if (g) m.healX = m.ch.tons * .1 * g.heal; if (!g) return; for (const c of COMPS) m.arn[c] = m.arx[c] *= g.hide; for (const w of m.w) if (g.mul[w.m.it.id]) w.d = { ...w.d, dmg: w.d.dmg * g.mul[w.m.it.id] }; },
  scrap(id, x, y, meat = 1) { this.hulk(id, x, y); const w = this.wrecks.at(-1); w.meat = meat; w.scrap = true; return w; },
  // A guard with a lamp walks its beat, a list of points, and looks around at each.
  watchman(id, beat, r = 190, o = {}) { const m = this.join(id, 1, ...beat[0], { pal: ENEMY_PAL[1], ...o }); return this.beat(m, beat, r, o); },
  beat(m, beat, r, o = {}) { m.lamp = { r, R: r, a: .34, w: o.sweep ?? .55, f: Math.random() * 6, d: 0 }; m.beat = beat; m.bi = 0; m.torso = m.leg = Math.atan2((beat[1] || beat[0])[1] - m.y, (beat[1] || beat[0])[0] - m.x || 1); m.ai.goal = [m.x, m.y]; return m; },
  // The mercenary of the other campaign, in their own machine if there is one, evened out so that a heavier one is not a harder one.
  hire(x, y, k, d) { const c = this.cfg.merc || { id: 'templar', lo: stock('templar'), pal: paintPal(3), name: 'The mercenary' }; this.clearAt(x, y, 34); const m = new Mech(CHASSIS[c.id], c.lo, 1, x, y, c.pal, d); m.name = c.name; const T = new Mech(CHASSIS.templar, stock('templar'), 1, 0, 0, c.pal, d), hp = e => sum(COMPS.map(q => e.arx[q] + e.stx[q])), f = k * hp(T) / hp(m); for (const q of COMPS) { m.arn[q] = m.arx[q] *= f; m.str[q] = m.stx[q] *= f; } m.dm *= clamp(T.st.dps / (m.st.dps || 1), .3, 1.6); this.brain(m, d); this.mechs.push(m); return m; },
  // The instinct of a body, or the one a mission lends. Runs from feed on every step.
  skillOf() { const M = this.cfg.mission; if (this.wd) return this.wdOffer(); if (this.me.lv) return this.me.dead ? null : [this.me.ch.ten === 'caller' ? 'Find a wreck' : 'Move in', 0]; if (this.psg) return [this.twinOn() ? 'Swap' : 'Jump', 0]; if (M?.act) return [M.act(this), 0]; return !M?.eat || !(this.cfg.no > 3) ? null : M.skill && !this.cue.shed ? SKILL[M.skill] : SKILL[this.me.ch.id]; },
  skill() {
    if (this.wd) return this.wdFlyOut(); if (this.me.lv) return this.tenAsk(this.me);
    if (this.psg) return this.jump(); if (this.cfg.mission?.act) return this.me.dead || this.over ? 0 : this.cfg.mission.use(this);
    const m = this.me, K = this.skillOf(); if (!K || m.dead || m.down || this.over === 'loss') return; if (this.dug) return this.dug > .5 && this.rise(); if (this.skT > 0 || m.stun > 0 || this.leap) return Snd.play('ui', .4); const k = K[0]; this.skT = K[1];
    if (k === 'Dive') { if (this.air < .3) return this.toast('Out of breath', '#f0c876'); if (this.terr(m.x, m.y) === 'lava') return; this.dug = .01; m.buried = true; m.vis = false; this.mechs = this.mechs.filter(e => e !== m); this.burst(m.x, m.y, 30, '#c08a58', 110, 90, 4); Snd.at(m); return Snd.play('crash', .7, 1.4); }
    if (k === 'Pounce' || k === 'Stoop') { this.leap = { t: .32, c: Math.cos(m.aimA), s: Math.sin(m.aimA), v: k === 'Stoop' ? 620 : 520 }; Snd.at(m); return Snd.play('roar', .7, clamp(m.ch.tons / 40, .5, 2)); }
    const near = this.mechs.filter(e => e.side && !e.dead && !e.asleep).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y));
    if (k === 'Swallow') { const e = near[0]; if (!e || Math.hypot(e.x - m.x, e.y - m.y) > m.r + e.r + 34) { this.skT = .5; return this.toast('Nothing in reach', '#f0c876'); } const u = Math.hypot(e.x - m.x, e.y - m.y) || 1; for (let i = 0; i < 4 && !e.dead; i++) this.wound(e, e.ch.unit === 'men' ? 30 : 16, (e.x - m.x) / u, (e.y - m.y) / u, e.x, e.y, m, i > 0); this.heal(m, 70); this.float(m.x, m.y - m.hgt, 'Fed', '#8fd05a'); this.gore(e.x, e.y, 10); return Snd.play('melee', 1, .6); }
    this.beams.push({ ring: true, x: m.x, y: m.y, r: 210, c: '#e8dcc0', t: .6, T: .6 }); this.shake = 9; Snd.at(m); Snd.play('roar', 1, 3); for (const e of near) if (Math.hypot(e.x - m.x, e.y - m.y) < 210 + e.r) this.lockLegs(e, 2.2);
  },
  // Lands on whoever is there, from above or from below.
  slam(q, r) { const m = this.me; this.shake = 7; this.burst(m.x, m.y, 26, '#c08a58', 120, 90, 4); Snd.at(m); Snd.play('crash', .9, 1.3); for (const e of [...this.mechs]) if (e.side && !e.dead) { const d = Math.hypot(e.x - m.x, e.y - m.y) || 1; if (d < m.r + e.r + r) { for (let i = 0; i < 3 && !e.dead; i++) this.wound(e, q / 3 * m.dm, (e.x - m.x) / d, (e.y - m.y) / d, e.x, e.y, m, i > 0); if (!e.dead && e.ch.tons < m.ch.tons * 2.5) this.lockLegs(e, .9); } } for (const o of this.near(m.x, m.y, m.r + r)) if (Math.hypot(o.x - m.x, o.y - m.y) < m.r + r + Math.min(o.w, o.d) / 2) this.hurt(o, q, m); },
  rise() { const m = this.me; this.dug = 0; m.buried = false; m.v = m.vx = m.vy = 0; this.mechs.push(m); this.slam(34 + m.ch.tons, 26); if (this.wasHot !== undefined) this.senT = 0; },
  instinct(dt) {
    const m = this.me, L = this.leap; this.skT = Math.max(0, (this.skT || 0) - dt); this.air = clamp((this.air ?? 1) + (this.dug ? -dt / 6 : dt / 7), 0, 1); if (m.dead) return;
    if (L) { const X = clamp(m.x + L.c * L.v * dt, m.r, MAPW - m.r), Y = clamp(m.y + L.s * L.v * dt, m.r + 14, MAPH - m.r), o = this.propAt(X + L.c * m.r, Y + L.s * m.r), hit = !L.push && this.mechs.some(e => e.side && !e.dead && Math.hypot(e.x - X, e.y - Y) < e.r + m.r * .7); if (!(o && o.hp > 30 && !o.p.tree)) { m.x = X; m.y = Y; } else L.t = 0; if ((L.t -= dt) <= 0 || hit) { this.leap = null; if (!L.push) this.slam(8 + m.ch.tons * .45, 12); } }
    if (this.dug) {
      this.dug += dt; this.control(m, dt); m.trig = 0; const l = Math.hypot(m.ix, m.iy), v = Math.max(110, m.st.speed * 1.3); if (l > .1) { m.leg = Math.atan2(m.iy, m.ix); const X = clamp(m.x + m.ix / l * v * dt, m.r, MAPW - m.r), Y = clamp(m.y + m.iy / l * v * dt, m.r + 14, MAPH - m.r); if (this.terr(X, Y) !== 'lava') { m.x = X; m.y = Y; } if (Math.random() < .5) this.dust(m.x + $rand(-14, 14), m.y + $rand(-9, 9)); this.gx.fillStyle = '#0d070810'; this.gx.fillRect(m.x - 9 | 0, m.y - 5 | 0, 18, 10); }
      for (const e of this.mechs) if (e.side && !e.dead) { e.ping = this.t + .2; if (e.ai?.tgt === m) e.ai.tgt = null; } this.heal(m, m.healX * dt); if (this.air <= 0) this.rise();
    }
    // The voices of the Tenant: whoever talks shows on the map.
    if (this.cfg.no > 7 && (this.ear = (this.ear || 3) - dt) < 0) { this.ear = 7; for (const e of this.mechs) if (e.side && !e.dead) e.ping = Math.max(e.ping || 0, this.t + 1.3); }
  },
  // What was killed and eaten here: tanks, gunners, reactors.
  diet() { const D = [0, 0, 0], k = c => c.unit === 'men' ? 1 : c.unit ? 0 : 2; for (const e of this.mechs) if (e.side && e.dead) D[k(e.ch)]++; for (const w of this.wrecks) if (w.ate && !w.lost) D[k(w.m.ch)]++; return D; },
  room(x, y) { return this.rooms?.find(r => x > r.x && x < r.X && y > r.y && y < r.Y); },
  // Ten times a second, from sense: who sees the player, and where the guards go.
  look() {
    const m = this.me, M = this.cfg.mission, dt = .1; for (const e of this.mechs) if (e.ghost) e.vis = false; if (m.dead || this.dug) return; if (M.loud) { m.dm = M.bite || 1; return; } let rate = 0, eye = false; const hot = this.t < this.alert, here = this.room(m.x, m.y), still = m.v < 9, under = this.tank && !this.tank.dead && Math.hypot(this.tank.x - m.x, this.tank.y - m.y) < 40; this.under = under;
    for (const e of this.mechs) if (e.side && !e.dead && e.lamp) {
      const L = e.lamp, d = Math.hypot(e.x - m.x, e.y - m.y), a = Math.atan2(m.y - e.y, m.x - e.x), R = this.room(e.x, e.y); L.d = hot && m.vis ? 0 : L.w > 3 ? this.t * .55 + L.f : Math.sin(this.t * .9 + L.f) * L.w; L.r = R && !R.lit ? 66 : L.R;
      const off = Math.abs(angDiff(e.torso + L.d, a)), clear = d < 340 && !this.los(e.x, e.y, m.x, m.y, true); if (e === this.tank && under) continue;
      if (clear) { if (d < L.r && off < L.a) rate = Math.max(rate, d < 95 ? 2.2 : 1.3); if (d < e.r + m.r + 15) rate = Math.max(rate, 1.1); if (here?.lit && R === here && off < 1.15) rate = Math.max(rate, .95); if (d < (here && !here.lit ? 110 : 190)) eye = true; }
      // Teeth make a noise: guards nearby come to look.
      if (!hot && this.t < m.ping && d < 180) { e.goTo = [m.x, m.y]; e.goT = this.t + 4; }
      if (hot && d < 400) { if (m.vis) e.goTo = [m.x, m.y]; e.goT = this.t + 3; }
      if (R && !R.lit && !hot && this.t > (e.goT || 0)) { const q = this.rooms.filter(r => r.lit).sort((u, v) => Math.abs(u.x - e.x) - Math.abs(v.x - e.x))[0]; if (q) { e.goTo = [(q.x + q.X) / 2, (q.y + q.Y) / 2]; e.goT = this.t + 3; if (this.once('run' + R.x)) this.float(e.x, e.y - e.hgt - 12, 'Lights! Lights!', '#f0c876'); } }
      if (this.t < (e.goT || 0)) e.ai.goal = e.goTo; else { const b = e.beat[e.bi]; if (Math.hypot(b[0] - e.x, b[1] - e.y) < 42) { e.wait = (e.wait || 0) + dt; if (e.wait > 2.4) { e.wait = 0; e.bi = (e.bi + 1) % e.beat.length; } } e.ai.goal = Math.hypot(b[0] - e.x, b[1] - e.y) < 30 ? [e.x, e.y] : b; }
    }
    this.seen = clamp(this.seen + (rate ? rate * (still ? .5 : 1) : -.5) * dt, 0, 1);
    if (this.seen >= 1 || (hot && eye && !under)) { if (!hot) { this.toast('They see you', '#e8553a'); Snd.play('warn'); this.stat.seen = (this.stat.seen || 0) + 1; } this.alert = this.t + 3.4; this.seen = 1; } else if (hot) this.seen = 1; else if (this.wasHot) { this.toast('They lost you', '#8fb86a'); this.seen = .3; } this.wasHot = this.t < this.alert;
    m.vis = M.open?.(this) || (this.wasHot && eye && !under); m.dm = this.wasHot || M.open?.(this) ? 1 : 3; if (under) m.dm = 2.4; if (M.bite) m.dm *= M.bite;
  },
  // Eating: hold F, or stand still on touch and controllers. Damage and walking interrupt it.
  feed(dt) {
    this.instinct(dt); const m = this.me, T = this.touch || this.pad; if (m.dead || this.dug) { this.sal = 0; return; } let b = null;
    for (const w of this.wrecks) if (!w.ate && !w.skin) { if (w.meat == null) { w.meat = clamp(Math.round(w.m.ch.tons / 10), 1, 6); w.done = false; } w.loot = []; if (Math.hypot(w.x - m.x, w.y - m.y) < w.r + m.r + 16) b = w; } this.near_ = b;
    if (b && m.v < 14 && (this.keys.KeyF || this.keys.KeyE || T)) { this.sal += dt / (b.meat > 3 ? 4 : 2.6); if (Math.random() < dt * 12) { this.burst(b.x + $rand(-9, 9), b.y, 2, '#f0c060', 50, 50, 10); Snd.play('melee', .14, 2.4); } } else this.sal = Math.max(0, this.sal - dt * 1.5);
    if (b && this.sal >= 1) { this.sal = 0; b.ate = b.done = true; Snd.play('loot'); if (b.scrap) this.fed = (this.fed || 0) + 1; if (this.gut === 'heal') { const all = COMPS.reduce((n, c) => n + m.arx[c] + m.stx[c], 0); for (const c of COMPS) if (m.str[c] <= 0) m.str[c] = 1; this.heal(m, all * (m.ch.id === 'hatch' ? .3 : .06) * b.meat); this.toast('Healed', '#8fb86a'); } else { this.meat += b.meat; this.toast('Meat +' + b.meat, '#e8c36a'); } this.cfg.mission.ate?.(this, b); }
  },
  // Out of the old skin in the middle of a battle. The old one stays behind.
  shed(id, plate, grow) {
    const o = this.me; this.leaveWreck(o); Object.assign(this.wrecks.at(-1), { skin: true, done: true, loot: [] }); this.mechs = this.mechs.filter(m => m !== o); this.clearAt(o.x, o.y, 34);
    const m = this.me = new Mech(CHASSIS[id], grow?.lo || stock(id), 0, o.x, o.y, PUP, null); this.grown(m, grow); m.player = true; m.leg = m.torso = m.aimA = o.torso; for (const c of COMPS) m.arn[c] = m.arx[c] *= 1 + plate; this.tune(m); this.mechs.push(m); this.cfg.me = id; this.cfg.lo = m.lo; this.mark = null; this.lockT = 0; this.sal = 0; this.seen = 0; this.alert = -9;
    this.burst(m.x, m.y, 40, '#9a1f1c', 120, 110, 14); for (let i = 0; i < 8; i++) this.gore(m.x + $rand(-24, 24), m.y + $rand(-16, 16), $rand(4, 11)); this.shake = 9; Snd.at(m); Snd.play('roar', 1, .5); Snd.play('melee', 1, .7);
  },
  // A later skin: the body, the organs so far, the meat of this skin.
  molt(id) { const c = this.cfg.tw, k = skinOf(this.cfg.no) + 1, meat = sum(c.meat.slice(FROM[k - 1], this.cfg.no)) + this.meat, g = twLo(id, c, this.cfg.no); this.leap = null; this.shed(id, twPlate(k, meat), g); this.toast('You shed your skin', '#e8c36a'); this.toast('You are a ' + CHASSIS[id].name, '#8fb86a'); },
  floor(col, x, y, w, h, s = 32) { for (let j = y; j < y + h; j += s) for (let i = x; i < x + w; i += s) { const a = hash(i, j, 3); this.gx.fillStyle = col[a * col.length | 0]; this.gx.fillRect(i, j, s, s); this.gx.fillStyle = '#00000050'; this.gx.fillRect(i, j, s, 1); this.gx.fillRect(i, j, 1, s); if (a > .7) { this.gx.fillStyle = '#ffffff0c'; this.gx.fillRect(i + 5, j + 9, 9, 2); } } },
  // Darkness, lit rooms and the guards' lamps, over the picture of either view.
  lamps(x) {
    if (this.mem) Past.paint(this, x); if (this.ten) this.tenPaint(x); if (this.live) { this.people(x); if (this.dark) this.nightfall(x); }
    if (this.mode) this.modePaint(x); if (this.wd) this.wdPaint(x); if (this.ord) this.ordPaint(x);
    const M_ = this.cfg.mission; M_?.paint?.(this, x); if (this.sub) this.subPaint(x); if (!M_?.eat && !M_?.side) return; const S = (X, Y) => [X, Y], N = this.cfg.mission.night; const poly = P => this.outline(P).forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]));
    if (N) { x.fillStyle = N; x.beginPath(); x.rect(0, 0, this.lw, this.lh); for (const r of this.rooms || []) if (r.lit) { poly([S(r.x, r.y - 26), S(r.x, r.Y), S(r.X, r.Y), S(r.X, r.y - 26)]); x.closePath(); } x.fill('evenodd'); }
    for (const e of this.mechs) if (e.lamp && !e.dead) { const L = e.lamp, c = this.scr(e.x, e.y, 0); if (!this.fp && (c[0] < -260 || c[1] < -260 || c[0] > this.lw + 260 || c[1] > this.lh + 260)) continue; const ray = r => { const P = [S(e.x, e.y)]; for (let i = 0; i <= 10; i++) { const a = e.torso + L.d + L.a * (i / 5 - 1), C = Math.cos(a), Z = Math.sin(a); let d = 12; while (d < r) { const o = this.propAt(e.x + C * d, e.y + Z * d); if (o && o.hp > 30) break; d += 8; } d = Math.min(d, r); P.push(S(e.x + C * d, e.y + Z * d)); } return P; }; x.fillStyle = this.wasHot ? '#ff7048' : '#ffe9a8'; for (const [k, a] of [[1, .15], [.62, .12]]) { x.globalAlpha = a; x.beginPath(); poly(ray(L.r * k)); x.closePath(); x.fill(); } x.globalAlpha = 1; }
    const m = this.me; if (this.dug || this.air < 1) { const [X, Y] = this.fp ? [this.lw / 2, this.lh * .22] : this.scr(m.x, m.y, 0); if (this.dug && !this.fp) { x.fillStyle = '#e0b070'; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + this.t; x.fillRect(X + Math.cos(a) * m.r * 1.2 | 0, Y + Math.sin(a) * m.r * .8 | 0, 2, 2); } } x.fillStyle = '#0d0708'; x.fillRect(X - 14 | 0, Y + 24 | 0, 28, 5); x.fillStyle = this.air < .3 ? '#e8391f' : '#8fc8d8'; x.fillRect(X - 13 | 0, Y + 25 | 0, 26 * this.air | 0, 3); }
    if (m.dead || this.seen < .02) return; const [X, Y] = this.fp ? [this.lw / 2, this.lh * .16] : this.scr(m.x, m.y, m.hgt + 18); x.fillStyle = '#0d0708'; x.fillRect(X - 14 | 0, Y | 0, 28, 5); x.fillStyle = this.wasHot ? '#e8391f' : '#f0c876'; x.fillRect(X - 13 | 0, Y + 1 | 0, 26 * this.seen | 0, 3); if (this.wasHot) text(x, this.under ? 'Under it' : m.vis ? 'Seen' : 'Hunted', X | 0, Y - 8 | 0, '#ff8a68', .5);
  }
});

const TWENTY_PREMISE = 'After the last contract, something past the ice counted to twenty and started again. This is the twentieth. It is the size of a truck, nobody knows it exists, and it is hungry.';
const TWENTY = [
  {
    title: 'The Shell', eat: true, foe: crew(.34, .43), biome: 'waste', weather: 'clear', night: '#080a2468',
    brief: 'You hatch late and alone, behind the ridge, under everything that did not notice you. Three wrecks lie between you and the old ribs. Patrols walk between them with lamps. Stay out of the light, keep rocks between you and it, and eat. If a lamp finds you, break away behind a rock until they lose you.',
    after: 'Under the ribs it was dark and there was room for one. Far away something old said a number, and waited, as if you were supposed to answer.',
    setup(B) {
      B.crawl(130, 690); B.erect('pod', 84, 660, 95); for (const [x, y] of [[330, 600], [560, 520], [620, 800], [880, 760], [960, 1010], [1000, 480], [1230, 620], [1350, 880]]) B.erect('mesa', x, y, 420, 44); B.scrap('whippet', 470, 400); B.scrap('jackal', 800, 930); B.scrap('gull', 1130, 440); B.scrap('mortis', 1330, 1120, 3).scrap = false; B.den = B.erect('ribs', 1580, 700, 1e6, 60);
      B.watchman('rifles', [[560, 390], [420, 480], [400, 300]]); B.watchman('rifles', [[860, 850], [700, 960], [900, 1040]]); B.watchman('jackal', [[1040, 640], [1130, 340], [1300, 500], [1160, 780]], 230); B.watchman('rifles', [[1500, 620], [1490, 860], [1400, 720]]); B.say('The Hunger', 'Eighteen. Nineteen.'); B.say('Patrol', 'Nothing has come out of these rocks since that mercenary was here. So why is this one warm?');
    },
    tick(B) {
      const n = B.fed || 0; if (n >= 1 && B.once('a')) B.say('Patrol', 'Something has been at the wreck. Look. Tooth marks.'); if (n >= 2 && B.once('b')) { B.say('Patrol', 'Dogs.'); B.say('Patrol', 'There are no dogs out here.'); } if (n >= 3 && B.once('c')) B.say('Patrol', 'Nobody walks alone. Nobody walks last.');
      const home = Math.hypot(B.me.x - B.den.x, B.me.y - B.den.y) < 80; if (n >= 3 && home && B.wasHot && B.once('d')) B.toast('Lose them first', '#f0c876'); return n >= 3 && home && !B.wasHot ? (B.say('The Hunger', 'Twenty.'), 'win') : '';
    },
    goal: B => (B.fed || 0) < 3 ? `Eat wrecks ${B.fed || 0}/3` : 'Hide under the ribs', marks: B => (B.fed || 0) < 3 ? B.wrecks.filter(w => w.scrap && !w.ate) : [B.den],
  },
  {
    title: 'Under the Floor', place: 'The Foundry, below', eat: true, foe: crew(1.1, .5), biome: 'city', weather: 'clear', night: '#0a0610b0', gain: 'Teeth: you bite 40% harder from here on',
    brief: 'Drume\'s people sweep up the shells for sale, and sweep you up with them. You wake in a crate in the Foundry\'s cellar. Each bay is lit from its own fuse box. In the light they all see you. In the dark they run for the next lamp. The yard gate needs power to stay shut.',
    after: 'Major Hesk counted the crates and was one short, again. In the morning they found the gate open, three bitten fuse boxes and a row of rifles nobody had come back for.',
    setup(B) {
      B.props = []; B.bk.clear(); B.gx.fillStyle = '#0c0809'; B.gx.fillRect(0, 0, MAPW, MAPH); B.floor(['#453a34', '#4c4038', '#40352f', '#51453c'], 64, 300, 1472, 736); B.floor(['#33302f', '#2c2a2b', '#3a3634'], 1536, 300, 256, 736);
      B.rooms = [0, 1, 2].map(i => ({ x: 70 + i * 490, X: 560 + i * 490, y: 300, Y: 1040, lit: true })); for (let x = 96; x < 1790; x += 64) { B.put('brickh', x, 300); B.put('brickh', x, 1040); } for (const [x, a, b] of [[66, 0, 0], [560, 850, 960], [1050, 390, 500], [1540, 625, 717]]) for (let y = 339; y < 1036; y += 64) if (y + 32 <= a || y - 32 >= b) B.put('brickv', x, y); else for (const s of [y - 24, y + 24]) if (s + 8 <= a || s - 8 >= b) B.put('crate', x, s);
      B.gate = B.put('yardgate', 1540, 671); B.boxes = [[500, 420], [980, 920], [1480, 400]].map(([x, y]) => B.put('fusebox', x, y));
      for (const [x, y] of [[190, 460], [250, 460], [330, 590], [210, 720], [380, 740], [300, 880], [440, 560], [440, 880], [690, 820], [650, 640], [780, 560], [760, 400], [880, 700], [900, 480], [720, 960], [950, 790], [1150, 620], [1130, 800], [1250, 480], [1290, 700], [1390, 580], [1220, 930], [1400, 860], [1430, 720]]) B.put('crate', x, y);
      for (const [x, y] of [[1640, 380], [1690, 380], [1640, 960], [1700, 930]]) B.put('fuel', x, y); B.crawl(120, 400); B.scrap('gull', 160, 960); B.scrap('jackal', 830, 850); B.scrap('whippet', 1180, 390);
      B.watchman('rifles', [[400, 500], [250, 620], [300, 800], [480, 680]], 170); B.watchman('rifles', [[820, 470], [700, 720], [900, 860]], 170); B.watchman('rifles', [[640, 480], [820, 630], [640, 740]], 170); B.watchman('rifles', [[1200, 720], [1330, 830], [1330, 600]], 170); B.watchman('rockets', [[1440, 500], [1300, 400], [1450, 640]], 170);
      B.say('Loader', 'Shells go in the left bay. Count them twice. The Marshal does.');
    },
    tick(B) {
      B.boxes.forEach((o, i) => { if (o.hp <= 0 && B.rooms[i].lit) { B.rooms[i].lit = false; B.shake = 5; Snd.play('down', 1); B.toast('Bay ' + (i + 1) + ' is dark', '#8fb86a'); } }); const n = B.rooms.filter(r => !r.lit).length;
      if (n >= 1 && B.once('a')) B.say('Loader', 'The lamps are out down here. Send somebody who is not me.'); if (n >= 2 && B.once('b')) B.say('Maj. Hesk', 'One crate short. Again. Which one of you is doing this?');
      if (n >= 3 && B.once('c')) { B.raze(B.gate); B.idx(B.gate, false); B.props = B.props.filter(o => o !== B.gate); B.navDirty = true; B.say('Maj. Hesk', 'Close the gate. Close it! What do you mean, with what?'); B.toast('The yard gate is open', '#f0c876'); }
      return B.cue.c && B.me.x > 1650 ? 'win' : '';
    },
    goal: B => { const n = B.rooms.filter(r => !r.lit).length; return n < 3 ? `Bite the fuse boxes ${n}/3` : 'Out through the yard'; }, marks: B => { const a = B.boxes.filter(o => o.hp > 0); return a.length ? a : [{ x: 1700, y: 671 }]; },
  },
  {
    title: 'First Plate', eat: true, bite: 1.4, foe: crew(.8, .5), biome: 'beach', weather: 'clear', night: '#1a081a50', gain: 'First skin: you are a Skulk',
    brief: 'Sorrel\'s old garrison still has a tank and nobody to give it orders. It is the first thing you have met that smells like a meal. Close in, its gun cannot point down at you. Bring it down and eat it before the infantry walks back. The meat you kept goes into the new skin.',
    after: 'You left the old skin beside the tank. It looks like something that could be stepped on. The garrison told the next post that it was a small thing, a very small thing, and then would not say any more.',
    setup(B) {
      B.crawl(130, 560); for (const [k, x, y] of [['trap', 330, 520], ['srock', 440, 640], ['trap', 560, 440], ['srock', 660, 700], ['trap', 740, 560], ['srock', 800, 360], ['trap', 1010, 760], ['srock', 1130, 420], ['trap', 1200, 640]]) B.erect(k, x, y, 160, 40); B.erect('dish', 960, 330, 110); B.scrap('gull', 480, 300); B.scrap('whippet', 620, 860);
      B.tank = B.watchman('anvil', [[960, 570], [1040, 560]], 210, { sweep: 9, hp: 1.1 }); B.squads = [B.watchman('rifles', [[880, 480], [1560, 330], [1600, 600]], 190), B.watchman('rifles', [[900, 680], [1500, 860], [1620, 700]], 190)]; B.say('Tank crew', 'The Captain is gone. Who gives us orders?'); B.say('Tank crew', 'Nobody. So we stay.');
    },
    open: B => !!B.cue.shed,
    tick(B) {
      const k = B.tank, m = B.me; if (!k.dead && B.under) for (const w of k.w) w.cd = Math.max(w.cd, .5); if (!k.dead && k.arn.CT + k.str.CT < k.arx.CT + k.stx.CT && B.once('a')) { B.say('Tank crew', 'It is under us. It is UNDER us!'); for (const s of B.squads) { s.goTo = [k.x, k.y]; s.goT = B.t + 40; } }
      if (k.dead && B.once('b')) { B.toast('Eat the tank', '#f0c876'); B.say('Rifles', 'Tank crew, answer. Tank crew.'); for (const s of B.squads) { s.goTo = [k.x, k.y]; s.goT = B.t + 60; } }
      if (B.cue.shed && B.once('w')) { B.say('The Hunger', 'Twenty. Standing.'); B.wave(['rifles', 'whippet', 'rockets', 'whippet', 'rifles'], 430, m, { wear: 1, pal: ENEMY_PAL[1] }); B.say('Rifles', 'It was small. I saw it. It was small!'); }
      return B.cue.w && !B.foes() ? 'win' : '';
    },
    ate(B, w) { if (w.m === B.tank && B.once('shed')) { const n = Math.min(MEAT.max, B.meat + (B.cfg.meat || 0)); B.shed('skulk', n * MEAT.plate); B.toast('You shed your skin', '#e8c36a'); if (n) B.toast('Kept meat: +' + Math.round(n * MEAT.plate * 100) + '% plate', '#8fb86a'); } },
    goal: B => B.cue.shed ? 'Leave nobody' : B.tank.dead ? 'Eat the tank' : 'Bring down the tank', marks: B => B.cue.shed ? [] : B.tank.dead ? B.wrecks.filter(w => w.m === B.tank) : [B.tank],
  },
  {
    title: 'Last in the Line', eat: true, bite: 1.3, foe: crew(.5, .5), biome: 'arctic', weather: 'snow', night: '#0a0c2864', gain: 'Pounce: press R, or the Pounce button, to leap where you aim',
    brief: 'The scarred one lived. Drume\'s crews call it the Shepherd, and it is teaching you to count. Follow the lamps. Take the last one of each line, and be gone before the others turn around. Three lines. If they catch you four times, they stop walking in lines.',
    after: 'The Shepherd looked at what you had brought and moved over, so that there was room in the den. That night the crews counted themselves again and again, and got a different number every time.',
    setup(B) {
      B.crawl(130, 690); for (const [x, y] of [[360, 560], [610, 470], [650, 760], [980, 680], [1000, 420], [1060, 1060], [1310, 640], [1380, 900], [760, 1010]]) B.erect('ice', x, y, 420, 40); B.den = B.erect('nest' in PROPS ? 'nest' : 'spine', 1640, 330, 1e6, 60);
      B.lines = [[[430, 380], [780, 330], [820, 600], [480, 660]], [[620, 900], [960, 920], [920, 1170], [560, 1130]], [[1180, 420], [1500, 520], [1440, 780], [1140, 740]]].map((P, n) => { const lead = B.watchman('rifles', P, 200, { name: 'Drill boss' }), q = [1, 2, 3].map(k => { const e = B.join('rifles', 1, P[0][0] - k * 44, P[0][1] + 8, { pal: ENEMY_PAL[1], name: 'Drillers', hp: .7 }); e.ai.goal = [e.x, e.y]; return e; }); return { lead, q, way: [], last: q[2], n }; });
      B.shep = B.join('flenser', 0, 300, 860, { name: 'The Shepherd', pal: palOf('#59626c', '#c8bfae', 'gRed') }); B.shep.ghost = true; B.shep.ai.passive = true; B.say('Drill boss', 'Line up. Count off. If the last man goes quiet, do not turn around. Walk.'); B.say('The Hunger', 'Twenty. Watch.');
    },
    tick(B) {
      for (const l of B.lines) {
        const e = l.lead, w = l.way.at(-1); if (!e.dead && (!w || Math.hypot(w[0] - e.x, w[1] - e.y) > 11)) { l.way.push([e.x, e.y]); if (l.way.length > 40) l.way.shift(); } const live = l.q.filter(m => !m.dead); live.forEach((m, i) => { if (!m.ai.tgt) m.ai.goal = l.way[Math.max(0, l.way.length - 5 - i * 4)] || m.ai.goal; });
        if (!l.got && l.last.dead) { if (!B.wasHot || !live.length) { l.got = true; const n = B.lines.filter(q => q.got).length; B.toast('Taken. Nobody turned around', '#8fb86a'); if (!e.dead) { e.goTo = [l.last.x, l.last.y]; e.goT = B.t + 9; } B.say('Drill boss', ['Count off. ... Count off.', 'There were four of us at the drill. There were four of us.', 'Back to the hut. Walk. Do not run, it likes running.'][n - 1]); } else { l.last = live.at(-1); B.toast('They turned around. Take the next last one', '#f0c876'); } } else if (!l.got && live.length && l.last !== live.at(-1)) l.last = live.at(-1);
      }
      const n = B.lines.filter(l => l.got).length, S = B.shep, P = [[300, 860], [420, 1160], [1620, 620]][B.lines.findIndex(l => !l.got)] || [B.den.x - 60, B.den.y + 70]; S.ai.goal = Math.hypot(P[0] - S.x, P[1] - S.y) > 40 ? P : null; if ((B.stat.seen || 0) > 3) { B.say('Drill boss', 'Lamps out! Everybody in the hut!'); return 'loss'; }
      return n > 2 && !B.wasHot && Math.hypot(B.me.x - B.den.x, B.me.y - B.den.y) < 90 ? 'win' : '';
    },
    goal: B => { const n = B.lines.filter(l => l.got).length; return (n < 3 ? `Take the last of each line ${n}/3` : 'Go to the den') + (B.stat.seen ? `, seen ${B.stat.seen}/4` : ''); }, marks: B => { const a = B.lines.filter(l => !l.got).map(l => l.last); return a.length ? a : [B.den]; },
  },
  {
    title: 'The Other One', eat: true, bite: 1.3, foe: crew(.6, .55), biome: 'forest', weather: 'clear', night: '#0a0c286c',
    brief: 'One of the nineteen is still alive. It sleeps at the feet of the mercenary who killed the rest, and it is fed. Get past the mercenary\'s machine. You cannot win that fight, so do not have it. When you reach your sibling, bite it and take its share, or lie still beside it for a while and let it live. Then get out the way you came.',
    after: 'The mercenary counted the tracks in the morning. One set in, one set out. They did not tell anyone.',
    setup(B) {
      B.crawl(110, 690); const X = 1330, Y = 640; for (const [k, x, y] of [['cabin', X + 60, Y - 110], ['logs', X - 80, Y + 90], ['logs', X - 100, Y - 70], ['rock', 500, 560], ['rock', 760, 800], ['rock', 930, 540], ['logs', 1080, 820]]) B.erect(k, x, y, 420, 34); B.camp = { x: X, y: Y };
      B.kin = B.join('skulk', 1, X, Y, { name: 'The other one', pal: PUP, hp: .4 }); B.kin.ai.passive = B.kin.asleep = true; B.kin.ai.goal = [X, Y]; B.kin.healX = 0; B.merc = B.beat(B.hire(X - 70, Y + 20, 3, crew(.9, 1)), [[X - 80, Y - 150], [X - 210, Y + 60], [X - 30, Y + 190], [X + 130, Y + 90]], 230, { sweep: .7 });
      B.watchman('rifles', [[560, 700], [700, 480], [480, 400]], 180); B.watchman('rifles', [[840, 940], [1010, 700], [760, 640]], 180); B.watchman('jackal', [[1000, 420], [900, 760], [1090, 960]], 210); B.scrap('whippet', 640, 960, 2); B.scrap('crutch', 960, 300, 3); B.say('Quill', 'You are feeding it again. I can hear you feeding it.');
    },
    tick(B) {
      const m = B.me, k = B.kin, d = Math.hypot(m.x - k.x, m.y - k.y); k.crouch = 5; if (B.merc.arn.CT < 20) { B.merc.str.HD = B.merc.stx.HD; B.heal(B.merc, 200); } if (d < 330 && B.once('a')) B.say('The Hunger', 'Nineteen. There.');
      if (!B.fate) { if (k.dead) { if (B.once('b')) { B.toast('Eat, or leave it', '#f0c876'); B.merc.goTo = [k.x, k.y]; B.merc.goT = B.t + 8; B.say('Quill', 'What was that? {n}?'.replace('{n}', B.merc.name)); B.fate = 1; } } else if (d < 52 && m.v < 12 && !B.wasHot) { B.calm = (B.calm || 0) + 1 / 60; if (B.calm > 1 && B.once('c')) B.float(k.x, k.y - 30, '...', '#c8bfa8'); if (B.calm > 4.5) { B.fate = 2; B.toast('It knows you. It goes back to sleep', '#8fb86a'); B.say('The Hunger', 'Nineteen. Twenty. Eat.'); } } else B.calm = Math.max(0, (B.calm || 0) - 1 / 60); }
      return B.fate && m.x < 170 ? 'win' : '';
    },
    ate(B, w) { if (w.m === B.kin) { B.meat += 6; B.toast('Its share is yours. Meat +6', '#e8c36a'); } },
    goal: B => B.fate ? 'Get out, west' : Math.hypot(B.me.x - B.kin.x, B.me.y - B.kin.y) < 90 ? 'Bite it, or lie still beside it' : 'Reach the other one', marks: B => B.fate ? [{ x: 110, y: 690 }] : [{ x: B.kin.x - 34, y: B.kin.y + 14, stay: true }],
  },
  {
    title: 'Nineteen Graves', eat: true, loud: true, foe: crew(.85, .7), biome: 'arctic', weather: 'snow', night: '#0a0c2844', gain: 'Second skin',
    brief: 'They followed the blood to the den. Drill crews first, then vagrants with flamethrowers. Four waves. The Shepherd and an old bird stand with you, and they will not leave the den, so stay close to them. Afterwards you will be hungry, and what you eat then decides what you become.',
    after: 'There were nineteen helmets in the den, polished and set in a row. You put nothing beside them. You did not know what one puts there.',
    setup(B) {
      B.crawl(760, 690); for (const [x, y] of [[620, 520], [640, 880], [900, 480], [920, 900], [540, 700]]) B.erect('ice', x, y, 600, 34); B.den = { x: 760, y: 690 }; const P = palOf('#59626c', '#c8bfae', 'gRed'), Q = palOf('#4a4650', '#a89a86', 'gAmber'); B.shep = B.join('flenser', 0, 840, 640, { name: 'The Shepherd', pal: P, hp: 1.5 }); B.bird = B.join('roc', 0, 820, 780, { name: 'The old bird', pal: Q, hp: 1.4 }); B.wv = 0; B.gap = 7; B.say('Drill boss', 'It lives in there. Nineteen of ours went in there.');
    },
    tick(B) {
      const W = [['rifles', 'rifles', 'rockets'], ['lungwagon', 'rifles', 'whippet'], ['lungwagon', 'tatters', 'crutch', 'rifles', 'rockets'], ['whippet', 'crutch', 'anvil', 'rifles', 'lungwagon']], f = B.foes();
      for (const [m, dx, dy] of [[B.shep, 60, -50], [B.bird, 60, 80]]) if (!m.dead) { m.ai.goal = Math.hypot(m.x - B.den.x, m.y - B.den.y) > 190 ? [B.den.x + dx, B.den.y + dy] : null; if (B.wv < (m === B.shep ? 3 : 4)) { if (m.arn.CT + m.str.CT < (m.arx.CT + m.stx.CT) * .4) B.heal(m, 40); if (m.str.HD < 1) m.str.HD = 5; } }
      if (B.wv < 4 && !f && (B.gap -= 1 / 60) < 0) { B.wave(W[B.wv++], 430, B.den, { wear: B.wv > 1 ? 1 : 0, dir: [0, -.8, Math.PI, .6][B.wv - 1] }); B.gap = 7; B.fell = B.t + 13; B.say(...[['Drill boss', 'Lamps up. Everybody shoots at the big one.'], ['Vagrant', 'Fire. It hates fire. Everything in there hates fire.'], ['Vagrant', 'Burn the big one! The one with the scars!'], ['Drill boss', 'One more push. It is only the birds and the pup now.']][B.wv - 1]); }
      if (B.wv >= 3 && !B.shep.dead && B.t > B.fell) { B.kill(B.shep, null); B.shake = 8; B.toast('The Shepherd is down', '#e8553a'); B.say('The Hunger', 'Nineteen.'); } if (B.wv > 3 && B.shep.dead && !B.bird.dead && B.t > B.fell) { B.kill(B.bird, null); B.say('The Hunger', 'Eighteen.'); }
      if (B.wv > 3 && !f && B.shep.dead && B.bird.dead && B.once('hungry')) B.toast('You are hungry', '#f0c876'); return B.cue.shed && B.t > B.done ? 'win' : '';
    },
    ate(B, w) { const id = w.m === B.shep ? 'flenser' : w.m === B.bird ? 'roc' : ''; if (id && B.cue.hungry && B.once('shed')) { B.body = id; B.molt(id); B.done = B.t + 4; } else if (id) { w.ate = false; B.meat -= B.gut === 'heal' ? 0 : w.meat; B.toast('Not yet. Not while it is warm', '#f0c876'); } },
    goal: B => B.cue.shed ? 'You are not small any more' : B.cue.hungry ? 'Eat the Shepherd, or the old bird' : B.foes() ? `Hold the den, wave ${B.wv}/4` : 'They are coming back', marks: B => B.cue.hungry && !B.cue.shed ? B.wrecks.filter(w => w.m === B.shep || w.m === B.bird) : [],
  },
  {
    title: 'A Place at the Table', eat: true, loud: true, foe: crew(1, .85), biome: 'beach', weather: 'gale',
    brief: 'The boat towns came back when the sky was empty again, and Drume rents them four guns to sleep behind. Take the guns off the breakwater. When it is quiet, go home west.',
    after: 'The Marshal billed the towns for the guns.',
    setup(B) {
      B.crawl(120, 560); const y = B.me.y; for (const [k, x, Y] of [['srock', 420, y - 90], ['srock', 700, y + 90], ['trap', 900, y - 60], ['srock', 1080, y + 60]]) B.erect(k, x, Y, 200, 34);
      B.guns_ = [['anvil', 760, y - 190], ['whippet', 980, y + 70], ['anvil', 1240, y - 150], ['whippet', 1470, y + 20]].map(([id, x, Y]) => B.post(id, x, Y, { name: 'Breakwater gun', pal: ENEMY_PAL[2] })); B.post('rifles', 720, y - 120, { pal: ENEMY_PAL[2] }); B.post('rockets', 1200, y - 90, { pal: ENEMY_PAL[2] }); B.post('gull', 1100, y + 120, { pal: ENEMY_PAL[2] });
      B.boats = [0, 1, 2].map(i => { const v = B.join('crawler', 1, 860 + i * 240, y + 190 + (i % 2) * 40, { pal: RAG_PAL[i], name: 'Boat ' + (i + 1), hp: .5 }); v.cargo = true; v.ai.passive = true; v.ai.goal = [v.x, v.y]; return v; }); B.say('Boat 2', 'Lamps low. If it is only hungry, it may go past.');
    },
    tick(B) {
      const n = B.guns_.filter(g => g.dead).length, lost = B.boats.filter(v => v.dead).length; if (n >= 2 && B.once('a')) { B.say('Gun crew', 'Two guns gone. Ask the Marshal for more. Ask nicely.'); B.wave(['gull', 'anvil', 'whippet', 'rockets'], 420, B.me, { wear: 0, pal: ENEMY_PAL[2] }); }
      if (lost && B.once('b')) B.say('Boat 1', 'There are children on this one! There are children!'); if (n > 3 && B.once('c')) { B.say(...(lost ? ['Boat 3', 'Cast off. Leave the nets. Leave everything.'] : ['Boat 2', 'It is standing right there. Why is it only standing there?'])); }
      B.left = 3 - lost; return n > 3 && B.me.x < 190 ? 'win' : '';
    },
    goal: B => { const n = B.guns_.filter(g => g.dead).length; return n < 4 ? `Take the guns ${n}/4` : 'Go home, west'; }, marks: B => { const a = B.guns_.filter(g => !g.dead); return a.length ? a : [{ x: 110, y: 560 }]; },
  },
  {
    title: 'Forty Voices', eat: true, loud: true, foe: crew(.85, .85), biome: 'city', weather: 'acid', gain: 'The voices: when they talk, you see them on your map',
    brief: 'A piece of the Tenant got away down a drain in Vane\'s old city. It eats wrecks, as you do, and it is ahead of you. Four wrecks lie between you. Every one it reaches makes it bigger, and every one you reach does not. Starve it, kill it, and eat it.',
    after: 'It went on talking for a while, inside. Forty of them, all at once, asking where you were. After a time you understood that they were not asking you.',
    setup(B) {
      B.crawl(130, 690); B.food = [[520, 430], [700, 960], [980, 560], [1240, 1000]].map(([x, y], i) => B.scrap(['harrow', 'mortis', 'templar', 'bastion'][i], x, y, 3)); B.pal2 = palOf('#5a6a48', '#9a7a86', 'gGreen'); B.boss = B.join('glut', 1, 1640, 720, { name: 'A piece of the Tenant', hp: .55, pal: B.pal2, diff: crew(.75, .8) }); B.eaten = 0; B.boss.st.speed *= .62; B.join('tatters', 1, 640, 600, { wear: 1 }); B.join('rifles', 1, 900, 900); B.join('crutch', 1, 1100, 700, { wear: 1 }); B.say('Radio', 'Is that you? Is that you? Is that you?');
    },
    tick(B) {
      const Q = B.boss; if (Q.dead) return B.cue.eat ? 'win' : ''; const left = B.food.filter(w => !w.ate).sort((a, b) => Math.hypot(a.x - Q.x, a.y - Q.y) - Math.hypot(b.x - Q.x, b.y - Q.y)), w = left[0]; Q.ai.goal = w ? [w.x, w.y] : null;
      if (w && Math.hypot(w.x - Q.x, w.y - Q.y) < 55) { w.ate = w.done = true; w.lost = true; B.eaten++; for (const c of COMPS) { Q.arx[c] *= 1.2; Q.stx[c] *= 1.2; } B.heal(Q, 170); B.gore(w.x, w.y, 22); B.float(Q.x, Q.y - Q.hgt, 'Fed', '#8fd05a'); B.toast('It has eaten a wreck', '#e8553a'); B.say('Radio', ['Room in here. There is room in here.', 'Say your name so we can find you.', 'We are all in here. It is warm.', 'You sound small.'][B.eaten - 1]); }
      if (!left.length && B.once('a')) B.say('The Hunger', 'Twenty. The rest of it.'); return '';
    },
    ate(B, w) { if (w.m === B.boss) B.cue.eat = true; },
    goal: B => B.boss.dead ? 'Eat it' : B.food.some(w => !w.ate) ? `Eat before it does, ${B.food.filter(w => !w.ate).length} left` : 'Kill the piece' + (B.eaten ? `, fed ${B.eaten}` : ''), marks: B => B.boss.dead ? B.wrecks.filter(w => w.m === B.boss) : [...B.food.filter(w => !w.ate), ...(B.food.some(w => !w.ate) ? [] : [B.boss])],
  },
  {
    title: 'Under the Road', eat: true, loud: true, skill: 'pede', foe: crew(1, .8), biome: 'waste', weather: 'sand', gain: 'Third skin',
    brief: 'Major Hesk is moving something east in three locked wagons. One of them rides lower than the others. Wait under the sand (R, or the Dive button), listen for feet, and come up beneath the right one. Your breath lasts six seconds. If the low wagon reaches the far side, it is gone for good. The other two are not empty either.',
    after: 'It was the Door, or what was left of it. Hesk had been selling it by the piece. Major Hesk walked home, which took nine days, and handed in a list with three entries crossed out.',
    setup(B) {
      const y = B.me.y; B.crawl(620, y + 170); for (let x = 40; x < MAPW; x += 26) B.clearAt(x, y, 34); B.gx.fillStyle = '#2a171240'; B.gx.fillRect(0, y - 16, MAPW, 32); const low = Math.random() * 3 | 0;
      B.wag = [0, 1, 2].map(i => { const v = B.join('crawler', 1, 370 - i * 130, y, { pal: ENEMY_PAL[1], name: 'Locked wagon', hp: i === low ? 1.2 : .7 }); v.cargo = true; v.ai.passive = true; v.st.speed *= .3; v.ai.goal = [MAPW - 60, y]; return v; }); B.door = B.wag[low]; [B.jar, B.seg] = B.wag.filter(v => v !== B.door); B.guard_ = ['gull', 'whippet', 'gull', 'rifles'].map((id, i) => B.join(id, 1, 420 - i * 90, y + (i % 2 ? 62 : -62), { pal: ENEMY_PAL[1] }));
      B.say('Maj. Hesk', ['First wagon', 'Middle wagon', 'Last wagon'][low] + ', you are digging a trench. Keep the wheels moving.');
    },
    tick(B) {
      const D = B.door, y = MAPH / 2; for (const v of B.wag) if (!v.dead) { v.crouch = v === D ? 9 : 0; v.ai.goal = D.dead ? [v.x, v.y] : [MAPW - 60, y]; if (v === D && v.v > 3) { B.gx.fillStyle = '#0d070814'; B.gx.fillRect(v.x - 18 | 0, v.y + 12 | 0, 5, 3); } }
      B.guard_.forEach((g, i) => { const v = B.wag[i % 3]; if (!g.dead && !g.ai.tgt) g.ai.goal = v.dead ? null : [v.x, v.y + (i % 2 ? 62 : -62)]; }); if (B.dug && B.once('a')) B.say('Hauler', 'Major, the road just moved.');
      if (D.dead && B.once('b')) { B.say('Maj. Hesk', 'Not that one! Any of them but that one!'); B.jar.name = 'Wagon that hums'; B.seg.name = 'Wagon that scratches'; B.wave(['whippet', 'rifles'], 420, B.me, { wear: 0, pal: ENEMY_PAL[1] }); } if (!D.dead && D.x > MAPW - 100) { B.say('Maj. Hesk', 'Delivered. Write that down.'); return 'loss'; }
      if (B.cue.low && B.body && B.once('shed')) { B.molt(B.body); B.done = B.t + 4; } return B.cue.shed && B.t > B.done ? 'win' : '';
    },
    ate(B, w) { if (w.m === B.door) { B.cue.low = true; B.toast('It tastes like a hinge', '#e8c36a'); if (!B.body) B.toast('One more. It hums, or it scratches', '#f0c876'); } if (w.m === B.jar) B.body ||= 'glut'; if (w.m === B.seg) B.body ||= 'pede'; },
    goal: B => B.cue.shed ? 'You are not what you were' : !B.door.dead ? 'Stop the low wagon' : !B.cue.low ? 'Eat what is in it' : 'Eat one more: it hums (Glut) or it scratches (Thousandfold)',
    marks: B => { const at = v => v.dead ? B.wrecks.find(w => w.m === v) || v : v; return B.cue.shed ? [] : !B.cue.low ? [at(B.door)] : [at(B.jar), at(B.seg)]; },
  },
  {
    title: 'The Lock', eat: true, loud: true, foe: crew(.6, .8), biome: 'caldera', weather: 'clear', night: '#1a060830',
    brief: 'Quill and Old Wren have stood the Door up again, across the only way out. It does not chase anyone. You can break it and wear it. Or you can go up to it without biting, let it push you back, and go up to it again.',
    after: 'On the other side it was the same as on this side. You had expected more of it.',
    setup(B) {
      B.crawl(380, 690); B.boss = B.join('monolith', 1, 1240, 690, { name: 'The Door', hp: 1, pal: palOf('#2c2a33', '#6a5a70', 'gVio'), diff: crew(.62, .85) }); B.boss.ai.passive = true; B.wren = B.join('crutch', 1, 1400, 560, { name: 'Old Wren', pal: RAG_PAL[1], hp: 1.4 }); B.wren.ai.passive = true; for (const v of [B.boss, B.wren]) { v.home = [v.x, v.y]; v.ai.goal = v.home; } B.push = 0; B.shT = 0; B.max = sum(COMPS.map(c => B.boss.arn[c] + B.boss.str[c]));
      for (let y = 60; y < MAPH; y += 60) if (Math.abs(y - 690) > 130) B.erect('basalt', 1240 + Math.sin(y) * 16, y, 1e6, 20); B.scrap('templar', 640, 500, 3); B.scrap('anvil', 700, 900, 3); B.say('The Door', 'I am not finished keeping you out.'); B.say('Quill', 'It said "you" this time. It used to say "them".');
    },
    tick(B) {
      const Q = B.boss, m = B.me, d = Math.hypot(m.x - Q.x, m.y - Q.y); if (Q.dead) { if (B.once('dead')) { B.toast('Eat the Door', '#f0c876'); B.say('Old Wren', 'Then nothing is. Quill, nothing is keeping anything out.'); B.wren.ai.passive = true; } return B.cue.eat || m.x > 1560 ? (B.way = B.cue.eat ? 1 : 0, 'win') : ''; }
      const hp = sum(COMPS.map(c => Q.arn[c] + Q.str[c])); if (!B.fight && hp < B.max * .985) { B.fight = true; B.push = 0; B.pass = false; B.say('The Door', 'Open. No. Shut. SHUT.'); B.wave(['skitters', 'lancers'], 330, m, { wear: 0, pal: Q.pal, dir: 0 }); } if (B.fight && d > 460 && !B.dug) { if ((B.calm = (B.calm || 0) + 1 / 60) > 7) { B.fight = false; B.calm = 0; B.heal(Q, 9999); B.say('The Door', 'Shut.'); } } else B.calm = 0;
      Q.ai.passive = B.wren.ai.passive = !B.fight; if (!B.fight) for (const v of [Q, B.wren]) v.ai.tgt = null; Q.ai.goal = Math.hypot(Q.x - Q.home[0], Q.y - Q.home[1]) > 40 ? Q.home : null;
      if (!B.pass && !B.fight && B.t > B.shT && (d < m.r + Q.r + 40 || m.x > Q.x - 50)) {
        B.shT = B.t + 4; B.push++; if (B.dug) B.rise(); const a = Math.atan2(m.y - Q.y, Math.min(-60, m.x - Q.x - 60)); B.leap = { t: .42, c: Math.cos(a), s: Math.sin(a), v: 620, push: true }; B.beams.push({ ring: true, x: Q.x, y: Q.y, r: 170, c: '#b08ae0', t: .5, T: .5 }); B.shake = 9; Snd.play('crash', 1, 2); B.wound(m, 14, -1, 0, m.x, m.y, Q);
        B.say('The Door', ['You are standing in the hinge.', 'You came back.', 'You are not them. You are only what they left.'][Math.min(2, B.push - 1)]); if (B.push > 2) { B.pass = true; B.toast('It lets you pass', '#8fb86a'); }
      }
      if (m.x > 1560 && B.pass) { B.way = 2; return 'win'; } return '';
    },
    ate(B, w) { if (w.m === B.boss) B.cue.eat = true; },
    goal: B => B.boss.dead ? 'Eat the Door' : B.pass ? 'Walk through, east' : B.fight ? 'Break the Door, or back off' : `The Door, pushed back ${B.push}/3`, marks: B => B.boss.dead ? B.wrecks.filter(w => w.m === B.boss) : B.pass ? [{ x: 1640, y: 690 }] : [B.boss],
  },
  {
    title: 'Eat the Foundry', eat: true, loud: true, foe: crew(.95, .85), biome: 'city', weather: 'ember', night: '#1a060820', gain: 'Last skin: you are an Ur-Maw',
    brief: 'Marshal Drume has built a cage your size and wants you delivered to it. So go. Two nurseries, the yard tanks, the Cathedral that Drume keeps for Sundays, and then the building. Every mouthful makes you larger and slower.',
    after: 'Drume paid by the ton to the end. The last entry in the book is a weight, and the pen goes off the page.',
    setup(B) {
      B.crawl(120, 690); B.nests = [[620, 360], [860, 1010]].map(([x, y]) => B.erect('works', x, y, 150, 62)); B.big = B.erect('works', 1560, 690, 1e6, 90); for (const o of [B.big, ...B.nests]) o.keep = true; // clearAt leaves targets alone
      B.nestT = 8; B.post('anvil', 740, 660, { pal: ENEMY_PAL[1] }); B.post('whippet', 980, 520, { pal: ENEMY_PAL[1] }); B.post('rockets', 700, 440, { pal: ENEMY_PAL[1] }); B.post('rifles', 940, 900, { pal: ENEMY_PAL[1] }); B.post('whippet', 1160, 820, { pal: ENEMY_PAL[1] }); B.post('anvil', 1240, 480, { pal: ENEMY_PAL[1] }); B.post('templar', 1300, 940, { pal: ENEMY_PAL[1] }); B.say('Marshal Drume', 'There it is. Weigh it. Somebody weigh it!');
    },
    tick(B) {
      const a = B.nests.filter(o => o.hp > 0), m = B.me; if (a.length && !B.cue.shed && (B.nestT -= 1 / 60) < 0) { B.nestT = 17; if (B.mechs.filter(e => e.side && !e.dead).length < 9) { const o = pick(a); B.join(pick(['skitters', 'lancers']), 1, o.x + 20, o.y + 70, { pal: palOf('#3d2f45', '#a83a30', 'gVio') }); } }
      if (!a.length && B.once('a')) { B.say('Marshal Drume', 'The pen is this way. Why is it not going to the pen?'); B.boss = B.join('cathedral', 1, 1320, 690, { name: 'Drume\'s Cathedral', pal: ENEMY_PAL[0], hp: .8, diff: crew(1, 1) }); }
      if (B.boss?.dead && B.once('b')) B.toast('Eat the Cathedral', '#f0c876'); if (B.cue.shed && B.once('c')) { B.big.hp = 420; B.say('Marshal Drume', 'I will take half. Half the price. Half!'); B.wave(['whippet', 'rifles', 'anvil'], 420, m, { wear: 0, pal: ENEMY_PAL[1] }); } return B.cue.c && B.big.hp <= 0 ? (B.say('Quill', 'Ketter? Ketter, pick up.'), 'win') : '';
    },
    ate(B, w) { if (B.boss && w.m === B.boss && B.once('shed')) return B.molt('urmaw'); const m = B.me; if (m.w && !B.cue.shed) { for (const c of COMPS) { m.arx[c] *= 1.05; m.arn[c] = Math.min(m.arx[c], m.arn[c] * 1.05 + 4); } m.st.speed *= .97; B.float(m.x, m.y - m.hgt - 8, 'Larger', '#e8c36a'); } },
    goal: B => { const n = B.nests.filter(o => o.hp <= 0).length; return B.cue.shed ? 'Eat the Foundry' : B.boss?.dead ? 'Eat the Cathedral' : B.boss ? 'Bring down the Cathedral' : `Break the nurseries ${n}/2`; }, marks: B => { const a = B.nests.filter(o => o.hp > 0); return B.cue.shed ? [B.big] : B.boss?.dead ? B.wrecks.filter(w => w.m === B.boss) : B.boss ? [B.boss] : a; },
  },
  {
    title: 'Twenty', eat: true, loud: true, foe: crew(1.1, .95), biome: 'forest', weather: 'ember', night: '#1a060818',
    brief: 'The clearing in the burnt woods, where the last one lay. It is your size. You lie down in it, and everyone who ever hunted you is on the way with everything they could borrow. This time you are what is at the end of the mission. Hold it, and then decide what you are.',
    after: 'Afterwards nobody was shooting, and nobody was counting. There was an old cockpit in the ground there, with the hatch open.',
    setup(B) {
      const c = B.cfg.tw; B.crawl(880, 680); for (const [k, x, y] of [['root', 700, 500], ['root', 1090, 860], ['dead', 760, 860], ['dead', 1010, 500]]) B.erect(k, x, y, 300, 30); B.wv = 0; B.gap = 5; B.bo = c.boats === 3; B.kinS = c.kin === 2; B.say('The Hunger', 'Eighteen. Nineteen.');
    },
    tick(B) {
      const f = B.mechs.some(e => e.side && !e.dead && e !== B.kin), O = { wear: 0, pal: ENEMY_PAL[1] }; if (f || (B.gap -= 1 / 60) > 0) return ''; B.gap = 6; const w = B.wv++;
      if (w === 0) { B.wave(B.bo ? ['whippet', 'rockets'] : ['anvil', 'rockets', 'anvil', 'rifles'], 440, B.me, O); B.say(...(B.bo ? ['Boat 2', 'You asked the towns for guns. The towns say no. It stood there, and it went home.'] : ['Quill', 'That is the last gun line anyone would lend us.'])); }
      if (w === 1) { B.join('gravemaker', 1, B.me.x - 470, B.me.y, { name: 'Old Wren', pal: RAG_PAL[1], hp: 1 }); B.wave(['whippet', 'rifles', 'rifles'], 440, B.me, { ...O, dir: Math.PI }); B.say('Old Wren', 'I closed the hatch on the last one. I should have looked inside first.'); }
      if (w === 2) { const k = B.kinS ? .75 : 1; B.merc = B.hire(B.me.x + 480, B.me.y, k, crew(.65, .9)); if (B.kinS) { B.kin = B.join('flenser', 0, B.me.x + 540, B.me.y + 70, { name: 'The other one', pal: PUP, hp: .7 }); B.kin.ghost = B.kin.ai.passive = true; B.kin.ai.goal = [B.kin.x, B.kin.y]; B.say('Quill', 'It will not go any nearer. It is lying down. It knows that one.'); } else B.say('Quill', 'Two of them came out of that shell field, and one had no scars. Now I know why.'); B.toast(B.merc.name + ' is here', '#e8553a'); }
      return w > 2 ? 'win' : '';
    },
    goal: B => B.wv ? `Hold the clearing ${Math.min(3, B.wv)}/3` : 'They are coming', marks: () => [],
  },
];
// The endings: id, title, whether it is open, the text after it. Their scenes follow the twelve others.
const ENDS = [
  ['Sign', c => true, 'Fill in the contract in the old cockpit.', 'You are the Hunger now. The seat fits. Past the ice something breaks out of a shell, and you hear yourself say it: "One."', ''],
  ['Lock', c => c.door === 2, 'Go back and stand where the Door stood.', 'You are small again when you arrive, and you stand in the gap until it is not a gap. Nothing gets past you. Nobody will ever know.', 'Only if you left the Door standing.'],
  ['Follow', c => c.kin === 2, 'Lie down at the mercenary\'s feet.', '"Quill," the mercenary says, after a long time. "What do two of them eat?"', 'Only if the other one is alive.']
];
