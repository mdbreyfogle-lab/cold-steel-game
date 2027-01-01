// Cold Steel: sandbox. Pilot anything, shoot moving targets, blow things up. Nothing is earned or lost. cfg.box: { tough, free }.
const BOX = { targets: ['whippet', 'gull', 'rifles', 'jackal', 'tatters', 'rockets', 'crutch'], boom: ['fuel', 'fuel', 'car', 'car', 'vent', 'derrick', 'crate', 'wall', 'works', 'cabin'], live: 4, props: 18 };
// Everything with a chassis, grouped for menus.
// Ships and war machines only work in fights made for them.
const boxFits = id => !!CHASSIS[id] && !['sail', 'war'].includes(CHASSIS[id].unit);
const boxGroups = () => { const A = Object.values(CHASSIS).filter(x => boxFits(x.id)), G = Object.keys(CLS).map(c => [CLS[c].name, A.filter(x => x.cls === c && !x.npc)]); G.push(['Tenants', A.filter(x => x.ten)], ['Vagrants', A.filter(x => x.npc && !x.unit && !x.ten)], ['Ground units', A.filter(x => x.unit && !x.look.bot)], ['Squads and drones', A.filter(x => x.look.bot && !x.ten)]); return G; };
Object.assign(Battle.prototype, {
  boxSetup() { this.box = { t: 0, boomT: 0, deadT: 0, log: [], dps: 0 }; for (let i = 0; i < BOX.props; i++) this.boxProp(); for (let i = 0; i < BOX.live; i++) this.boxAdd(pick(BOX.targets), 'target'); },
  // A free spot r0 to r1 away from the player.
  boxSpot(r0, r1, gap) {
    for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, d = $rand(r0, r1), x = this.me.x + Math.cos(a) * d, y = this.me.y + Math.sin(a) * d; if (x < 60 || y < 80 || x > MAPW - 60 || y > MAPH - 60 || ['lava', 'deep'].includes(this.terr(x, y)) || this.near(x, y, gap).length || this.mechs.some(m => !m.dead && Math.hypot(m.x - x, m.y - y) < gap + m.r)) continue; return [x, y]; }
    return null;
  },
  boxProp(k = pick(BOX.boom)) { const s = this.boxSpot(110, 520, 46); if (!s) return; this.erect(k, s[0], s[1], PROPS[k].hp, 20).box = true; },
  // kind: 'target' wanders and never shoots, 'foe' fights you, 'ally' fights for you.
  boxAdd(id, kind) {
    if (this.mechs.filter(m => !m.dead).length > 24) { this.toast('The range is full'); return null; } const [x, y] = this.boxSpot(130, 330, 40) || [clamp(this.me.x + 160, 60, MAPW - 60), this.me.y], side = kind === 'ally' ? 0 : 1, d = kind === 'target' ? { ...DIFF.medium, dmg: 0, arm: 1 } : DIFF.medium;
    this.clearAt(x, y, 26); const lodge = id === 'lodger'; if (lodge) id = tenHouse(Math.random()); const m = new Mech(CHASSIS[id], stock(id), side, x, y, side ? kind === 'target' ? RAG_PAL[1] : pick(ENEMY_PAL) : pick(ALLY_PAL), d); this.brain(m, d); m.met = true; if (kind === 'target') { m.target = m.ai.passive = true; m.gain = 0; m.alloy = 0; } if (lodge) m.ten = 1; this.mechs.push(m); if (isTen(m)) this.tenJoin(m); this.burst(x, y, 12, '#c8e0ff', 60, 60, 8); return m;
  },
  boxSwap(id, lo) {
    const o = this.me; for (const s of this.brood(o)) this.kill(s, null); for (const e of this.mechs) if (e.ctrl?.by === o) this.release(e); this.mechs = this.mechs.filter(m => m !== o && !(m.owner === o)); this.clearAt(o.x, o.y, 30);
    const m = this.me = new Mech(CHASSIS[id], lo, 0, o.x, o.y, paintPal(lo.paint || 0), null); m.player = true; m.leg = m.torso = m.aimA = o.torso; this.tune(m); m.st.sens = Math.max(m.st.sens, 200); this.mechs.push(m); if (m.ch.ten) { m.lv = 1; this.tenJoin(m); m.ins = 0; } Object.assign(this.cfg, { me: id, lo }); this.mark = null; this.lockT = 0; this.box.log = []; this.burst(m.x, m.y, 20, '#c8e0ff', 80, 80, 14);
  },
  boxClear() { this.mechs = this.mechs.filter(m => m === this.me || m.owner === this.me); this.wrecks = []; this.shots = []; this.box.t = 3; this.box.hold = true; },
  setWx(k) { const W = WEATHER[k] || WEATHER.clear, q = (W.sens || 1) / (this.wx.sens || 1); for (const m of this.mechs) m.st.sens *= q; this.bio.sens *= q; this.bio.cool *= (W.cool || 1) / (this.wx.cool || 1); this.wx = W; this.sky = []; },
  boxTick(dt) {
    const X = this.box, m = this.me, F = this.cfg.box;
    if (m.dead) { if ((X.deadT += dt) > 2.2) { X.deadT = 0; this.boxSwap(this.cfg.me, this.cfg.lo); } return; }
    if (F.free) { m.heat = 0; for (const t of ['B', 'M']) m.ammo[t] = m.ammoX[t]; if (m.ch.brood) m.alloy = ALLOY.max; if (m.ch.hack) m.trace = 0; }
    const T = this.mechs.filter(e => e.target && !e.dead); for (const e of T) { const A = e.ai, g = A.goal; if (!g || Math.hypot(g[0] - e.x, g[1] - e.y) < 45 || (e.walkT = (e.walkT || 0) - dt) < 0) { e.walkT = 9; A.goal = this.boxSpot(90, 380, 24); A.think = 0; } }
    if (!X.hold && T.length < BOX.live && (X.t += dt) > 2.5) { X.t = 0; this.boxAdd(pick(BOX.targets), 'target'); }
    if (!X.hold && (X.boomT += dt) > 2.5) { X.boomT = 0; if (this.props.filter(o => o.box).length < BOX.props) this.boxProp(); }
    if (this.wrecks.length > 12) this.wrecks.shift(); if (this.stat.dealt !== undefined && (X.s = (X.s || 0) + dt) > .5) { X.s = 0; X.log.push(m.dealt); if (X.log.length > 11) X.log.shift(); X.dps = X.log.length > 1 ? (m.dealt - X.log[0]) / ((X.log.length - 1) * .5) : 0; }
  },
  boxHud(x, W) { const s = W < 250; text(x, 'Damage/s ' + Math.round(this.box.dps), s ? W / 2 : 6, s ? 76 : 28, '#f0c876', s ? .5 : 0); },
});
