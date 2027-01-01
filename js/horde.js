// Cold Steel: Last stand, endless xenoid waves against a hearth. A battle with cfg.mission = HORDE; B.horde holds the run: w wave, rest seconds to the next one,
// queue still to come, scrap to build with, kills, core. Forts are allied units that cannot move (look.fort). No credits, no loot; S.horde keeps the records.
UNITS.fort = { CT: 'Base', RT: 'Turret' };
U('hearth', 'Hearth', 'S', 90, .01, 'fort', { CT: 1800 }, {}, { w: 58, l: 58, h: 46, hip: 6, r: 27, fort: 'core' });
U('nestgun', 'Autogun turret', 'L', 40, .01, 'fort', { CT: 130, RT: 80 }, { RT: ['ac2'] }, { w: 26, l: 28, h: 9, hip: 14, r: 13, fort: 'gun' });
U('nestflame', 'Flame turret', 'L', 40, .01, 'fort', { CT: 190, RT: 110 }, { RT: ['flame', 'flame'] }, { w: 26, l: 28, h: 9, hip: 14, r: 13, fort: 'gun' });
U('nestlas', 'Las turret', 'L', 40, .01, 'fort', { CT: 130, RT: 80 }, { RT: ['hlas'] }, { w: 26, l: 28, h: 9, hip: 14, r: 13, fort: 'gun' });
U('nestrack', 'Rocket turret', 'L', 40, .01, 'fort', { CT: 130, RT: 80 }, { RT: ['srm', 'srm'] }, { w: 26, l: 28, h: 9, hip: 14, r: 13, fort: 'gun' });
// cost in the wave's budget, first wave, scrap for a kill.
const HIVE = { hatch: [8, 1, 3], skulk: [20, 2, 7], flenser: [55, 4, 17], roc: [50, 5, 17], pede: [70, 7, 22], glut: [75, 8, 24], stilt: [30, 3, 10], lantern: [45, 5, 15], squatter: [72, 7, 23], tun: [90, 9, 28], urmaw: [170, 10, 65] }, HIVE_PAL = [['#5a4a4e', '#b9a88a', 'gRed'], ['#4a3f38', '#a89878', 'gAmber'], ['#54443f', '#a8948a', 'gGreen']].map(p => palOf(...p));
const SUPPLY = {
  nestgun: { n: 'Autogun turret', c: 50, d: 'Long reach', put: 1 }, nestflame: { n: 'Flame turret', c: 60, d: 'Tough, short reach', put: 1 }, nestrack: { n: 'Rocket turret', c: 80, d: 'Good against groups', put: 1 }, nestlas: { n: 'Las turret', c: 110, d: 'Good against big ones', put: 1 },
  traps: { n: 'Barricade', c: 20, d: 'Three tank traps in front of you', put: 1 }, ally: { n: 'Hire a Jackal', c: 140, d: 'Fights near the hearth, two at most' },
  service: { n: 'Service your mech', c: 40, d: 'Armour, limbs and ammunition' }, forts: { n: 'Repair turrets', c: 30, d: 'Every turret back to new' }, core: { n: 'Feed the hearth', c: 50, d: 'Restores 40%' },
};
const HZ = { live: 24, forts: 10, rest: 24 };
const whole = (m, k = 1) => { for (const c of COMPS) { m.arn[c] = Math.min(m.arx[c], m.arn[c] + m.arx[c] * k); m.str[c] = Math.min(m.stx[c], m.str[c] + m.stx[c] * k); } }, health = m => m.dead ? 0 : (m.arn.CT + m.str.CT) / (m.arx.CT + m.stx.CT);
// What comes in wave w, big ones first; every fifth wave from the tenth brings an Ur-Maw.
function hordeOf(w) {
  let b = 28 + 24 * w + 1.7 * w * w; const o = [], ids = Object.keys(HIVE).filter(k => HIVE[k][1] <= w && k !== 'urmaw'); if (w >= 10 && w % 5 === 0) for (let i = 0; i < w / 15; i++) { o.push('urmaw'); b -= 90; }
  while (b >= 8 && o.length < 60) { const can = ids.filter(k => HIVE[k][0] <= b), k = Math.random() < .62 ? pick(can.slice(0, 2)) : pick(can); o.push(k); b -= HIVE[k][0]; } return o.sort((a, c) => HIVE[a][0] - HIVE[c][0]);
}
const HORDE = {
  title: 'Last Stand', horde: true, foe: crew(.5, .5), goal: B => { const z = B.horde, h = `Hearth ${Math.ceil(health(z.core) * 100)}%`; return z.rest > 0 ? `Wave ${z.w + 1} in ${Math.ceil(z.rest)}. ${h}` : `Wave ${z.w}: ${z.queue.length + B.alive()} left. ${h}`; },
  marks: B => { const e = B.mechs.filter(m => m.side && !m.dead); return e.length && e.length < 6 && !B.horde.queue.length ? [B.horde.core, ...e] : [B.horde.core]; },
  setup(B) {
    // Firm ground as close to the middle as possible.
    let x = MAPW / 2, y = MAPH / 2 - (B.cfg.biome === 'beach' ? 110 : 0); const ok = (X, Y) => { for (let i = 0; i < 12; i++) for (const r of [0, 55, 95]) if (['water', 'lava', 'ice', 'crust', 'wet', 'slime', 'deep', 'thin', 'oil'].includes(B.terr(X + Math.cos(i / 12 * TAU) * r, Y + Math.sin(i / 12 * TAU) * r))) return false; return true; };
    const own = B.cfg.own, home = own?.u.find(u => u.s === 'me').i; if (own) [x, y] = Shop.mid(home); // on a map of the Workshop the hearth burns where you would start, inside your walls
    else look: for (let r = 0; r < 420; r += 30) for (let i = 0; i < 16; i++) { const X = x + Math.cos(i / 16 * TAU) * r, Y = y + Math.sin(i / 16 * TAU) * r; if (Y > 260 && Y < MAPH - 260 && ok(X, Y)) { x = X; y = Y; break look; } }
    B.clearAt(x, y, own ? 30 : 120); const core = B.fort('hearth', x, y), m = B.me, q = own && Shop.second(own, m.ch.id, m.ch.id); [m.x, m.y] = q ? Shop.mid(q) : [x + 75, y + 20]; m.leg = m.torso = m.aimA = 0; B.cam.x = m.x; B.cam.y = m.y;
    B.horde = { w: 0, rest: HZ.rest, queue: [], scrap: 130, kills: 0, core, next: 0, last: 0, dirs: [0], ways: {}, home }; B.onStrip = b => { b.loot = []; B.gain(6); }; if (B.cfg.tens) B.tenStand();
    B.say('Quill', 'There are people under that hearth, {n}. They have scrap and no plan. Build something.');
  },
  tick(B) {
    const z = B.horde, dt = Math.max(0, B.t - z.last); z.last = B.t; for (const m of B.mechs) if (m.fix) { [m.x, m.y] = m.fix; m.v = m.vx = m.vy = 0; m.leg = 0; }
    if (B.cfg.past) Past.tick(B, dt); let gone = false; for (const m of B.mechs) if (m.dead && !m.paid) { m.paid = gone = true; if (m.side) { z.kills++; B.gain(HIVE[m.ch.id]?.[2] || TENS[m.ten ? 'lodger' : m.ch.id]?.[2] || 5, m); } } if (gone) B.mechs = B.mechs.filter(m => !m.dead || m === B.me || m === z.core); if (B.ten) while (B.wrecks.length > 16) { const i = B.wrecks.findIndex(w => !B.tenFree(w) && !w.on); B.wrecks.splice(Math.max(0, i), 1); } else if (B.wrecks.length > 16) B.wrecks.splice(0, B.wrecks.length - 16);
    if (z.core.dead) { if (B.once('out')) B.say('Quill', 'The hearth is out.'); return 'loss'; }
    if (health(z.core) < .5 && B.once('half' + z.w)) { B.toast('The hearth is failing', '#e8553a'); Snd.play('warn'); }
    if (z.rest > 0) { if ((z.rest -= dt) <= 0) B.surge(); return ''; }
    if (z.queue.length && (z.next -= dt) <= 0 && B.alive() < HZ.live) { z.next = Math.max(.25, .9 - z.w * .03); B.brood1(z.queue.shift()); }
    if (!z.queue.length && !B.alive()) { const pay = 30 + z.w * 7; B.gain(pay); z.rest = HZ.rest; if (B.ten) B.tenLots(); B.toast('Wave ' + z.w + ' beaten. Scrap +' + pay, '#8fb86a'); Snd.play('win'); const s = { 1: 'That was the small ones finding out where you are.', 3: 'The people below are singing. I have asked them to stop.', 5: 'Five. I had money on three.', 9: 'Something is walking behind the next one. I can feel it in the desk.', 10: 'It has a mouth on the inside as well. Good work.', 15: 'Nobody has written down what happens after this.' }[z.w]; if (s) B.say('Quill', s); }
    return '';
  },
};
Object.assign(Battle.prototype, {
  alive() { let n = 0; for (const m of this.mechs) if (m.side && !m.dead) n++; return n; },
  gain(n, at) { this.horde.scrap += n; if (at) this.float(at.x, at.y - at.hgt - 10, '+' + n, '#e8c36a'); },
  fort(id, x, y) { const m = this.join(id, 0, x, y, { pal: ALLY_PAL[0], diff: { ...DIFF.medium, arm: 1 } }); m.fix = [m.x, m.y]; m.ai.goal = m.fix; return m; },
  surge() { const z = this.horde; z.rest = 0; z.w++; z.queue = hordeOf(z.w); if (this.ten) z.queue = tenCrowd(z.queue, z.w); z.next = 0; const a = Math.random() * TAU; z.dirs = z.w < 3 ? [a] : z.w < 7 ? [a, a + $rand(1.5, 4.7)] : [a, a + 2.1, a + 4.2]; this.toast('Wave ' + z.w, '#e8553a'); Snd.play('warn'); Snd.play('roar', .7, 1.6); if (this.cfg.past) Past.wave(this, z.w); },
  // One xenoid comes over the edge of the map, or as near to it as the ground allows.
  brood1(id) {
    const z = this.horde, w = z.w, c = z.core, fly = CHASSIS[id].fly, own = this.cfg.own; let x, y, n = 0; if (own) { const L = z.ways[fly ? 'fly' : WC(CHASSIS[id])] ||= Shop.ways(own, id, z.home), a = pick(z.dirs), me = this.me, F = L.filter(p => Math.hypot(p[0] - me.x, p[1] - me.y) > 280); [x, y] = pick((F.length ? F : L).slice().sort((p, q) => Math.abs(angDiff(Math.atan2(p[1] - c.y, p[0] - c.x), a)) - Math.abs(angDiff(Math.atan2(q[1] - c.y, q[0] - c.x), a))).slice(0, 6)); } else do { const a = pick(z.dirs) + $rand(-.4, .4), r = 760 - n * 8; x = clamp(c.x + Math.cos(a) * r, 70, MAPW - 70); y = clamp(c.y + Math.sin(a) * r, 90, MAPH - 70); } while (n++ < 40 && ((!fly && ['water', 'lava', 'deep'].includes(this.terr(x, y))) || Math.hypot(x - this.me.x, y - this.me.y) < 280));
    const T = TENS[id], m = this.join(T && id === 'lodger' ? pick(w < 7 ? ['jackal', 'templar'] : ['templar', 'harrow', 'bastion']) : id, 1, x, y, { pal: T ? pick(ENEMY_PAL) : pick(HIVE_PAL), diff: T ? tenWave(w) : crew(.19 + w * .011, .23 + w * .017) }); if (T) { if (id === 'lodger') m.ten = 1; this.tenJoin(m, true); } m.met = true; m.ai.goal = [c.x, c.y]; m.leg = m.torso = Math.atan2(c.y - y, c.x - x); return m;
  },
  // Buys something; answers with the reason when it cannot.
  supply(k) {
    const z = this.horde, s = SUPPLY[k], m = this.me, forts = this.mechs.filter(e => e.fix && e !== z.core && !e.dead); if (!s || m.dead || this.over) return 'Not now'; if (z.rest <= 0) return 'Only between waves'; if (z.scrap < s.c) return 'Not enough scrap';
    if (s.put) {
      const wall = k === 'traps', a = m.aimA, D = m.r + (wall ? 34 : 30), x = m.x + Math.cos(a) * D, y = m.y + Math.sin(a) * D, P = wall ? [-1, 0, 1].map(i => [x - Math.sin(a) * i * 27, y + Math.cos(a) * i * 27]) : [[x, y]]; if (!wall && forts.length >= HZ.forts) return `${HZ.forts} turrets at most`;
      for (const [X, Y] of P) { if (X < 60 || Y < 80 || X > MAPW - 60 || Y > MAPH - 60 || ['water', 'lava', 'deep'].includes(this.terr(X, Y))) return 'No firm ground there'; if (this.mechs.some(e => e !== m && !e.dead && Math.hypot(e.x - X, e.y - Y) < e.r + 14)) return 'Something stands there already'; }
      if (wall) for (const [X, Y] of P) this.erect('trap', X, Y, 260, 8).hp = 260; else this.fort(k, x, y); this.burst(x, y, 14, '#f0c060', 70, 60, 10);
    } else if (k === 'ally') { if (this.mechs.filter(e => !e.side && !e.fix && e !== m && !e.dead).length >= 2) return 'Two hired mechs at most'; const e = this.join('jackal', 0, z.core.x - 80, z.core.y + $rand(-60, 60), { pal: ALLY_PAL[1] }); e.ai.goal = [z.core.x + $rand(-110, 110), z.core.y + $rand(-90, 90)]; }
    else if (k === 'service') { if (health(m) >= 1 && COMPS.every(c => m.arn[c] >= m.arx[c] && m.str[c] >= m.stx[c]) && ['B', 'M'].every(t => m.ammo[t] >= m.ammoX[t])) return 'Nothing to repair'; whole(m); m.heat = 0; for (const t of ['B', 'M']) m.ammo[t] = m.ammoX[t]; }
    else if (k === 'forts') { if (forts.every(e => health(e) >= 1 && e.str.RT >= e.stx.RT && e.arn.RT >= e.arx.RT)) return 'Nothing to repair'; forts.forEach(e => whole(e)); }
    else { if (health(z.core) >= 1) return 'It is burning well'; whole(z.core, .4); }
    z.scrap -= s.c; Snd.play('ok'); return '';
  },
});
