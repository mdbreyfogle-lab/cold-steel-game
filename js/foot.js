// Cold Steel: on foot, and gadgets.
// On foot: in a skirmish of your own, a mode or Conquest (footCan), so campaigns and online play are untouched. In a mode the lives (left, born, no, src = the mech you brought, hulk = the one you left) travel with the player: a pilot whose mech is gone waits for the next one, a stolen mech saves that life. When your mech dies and the cockpit is whole, or when you climb out (J), B.me becomes the pilot, a unit of one (ch.solo).
// B.ride0 is the mech you came in: results, marks and losses follow that one. An empty machine is m.empty. Hold F (or stand still, on a phone) beside a machine to take it: an empty one, one that gave up, or a worn enemy (footWorn). m.stolen brings it home.
// Gadgets: items with `gad`, one per mech, m.gad = {c, k, t seconds until ready, n left}; one button (G) for all. They work in every battle and online: jets (m.jetT, m.hop height), decoy (m.fake, owned by its maker), jammer (m.jamT), mines (B.mineL).
U('pilot', 'Pilot', 'L', 1, 80, 'men', { CT: 14 }, { CT: ['smalls'] }, { w: 16, l: 14, h: 6, hip: 5, r: 7, solo: 1 }); Object.assign(CHASSIS.pilot, { solo: true, size: 3, bit: true });
const GADS = { jets: { n: 'Jump', wait: 9 }, decoy: { n: 'Decoy', wait: 45, life: 7 }, jammer: { n: 'Jammer', wait: 38, life: 6 }, mines: { n: 'Mine', wait: 1.2, n0: 6 }, key: { n: 'Key', wait: 3, ten: 1 }, porch: { n: 'Porch', wait: 40, life: 7, ten: 1 }, line: { n: 'Line', wait: 16, ten: 1 }, orders: { n: 'Orders', wait: 40, ten: 1 } }, HOPS = { L: 150, M: 130, H: 105, S: 85, A: 110 };
const footWorn = e => { let a = 0, b = 0; for (const c of COMPS) { a += e.arn[c] + e.str[c]; b += e.arx[c] + e.stx[c]; } return a / b; };
Object.assign(Battle.prototype, {
  footCan() { return !!this.live && !this.net && !this.guest && !this.over; },
  // Out of the machine: thrown out as it dies, or by choice.
  footBail(own) {
    const m = this.me; if (own && m.lv) return this.tenAsk(m); if (m.ch.solo || m.dep || !this.footCan() || (own && m.dead)) { if (own && !m.ch.solo && !m.dead) this.toast(m.dep ? 'Pack up first' : 'Not in this battle', '#f0c876'); return false; } if (own && !(this.outT > this.t)) { this.outT = this.t + 2.5; this.toast('Once more to climb out', '#f0c876'); return true; }
    this.ride0 ||= m; let x = m.x, y = m.y, R = m.r + 12; for (let i = 0; i < 16; i++) { const a = m.torso + Math.PI + (i & 1 ? 1 : -1) * (i + 1 >> 1) * .4, X = clamp(m.x + Math.cos(a) * R, 20, MAPW - 20), Y = clamp(m.y + Math.sin(a) * R, 34, MAPH - 20); if (!this.propAt(X, Y) && !this.isDeep?.(X, Y) && this.terr(X, Y) !== 'lava') { x = X; y = Y; break; } }
    const p = new Mech(CHASSIS.pilot, stock('pilot'), 0, x, y, m.pal, null); p.player = true; p.leg = p.torso = p.aimA = m.torso; p.safe = this.t + 1.5; p.name = 'Pilot'; if (this.mode) { if (this.mode.flag?.by === m) this.modeDrop(); Object.assign(p, { left: m.left, born: m.born, no: m.no, src: m.src || m, hulk: m }); m.left = 0; } m.player = false; m.trig = 0; for (const w of m.w) w.beam = 0; if (!m.dead) { m.empty = true; m.v = m.vx = m.vy = 0; m.tgt = null; m.lit = false; } this.mechs.push(p); this.footMe(p);
    this.toast(own ? 'You are on foot' : p.left > 0 ? 'You got out. The next mech is coming' : 'You got out. Run', '#e8c36a'); this.toast(this.touch || this.pad ? 'Stand beside a worn or empty mech to take it' : 'Hold F beside a worn or empty mech to take it', '#f0c876'); return true;
  },
  // Out of the fight for good, but alive: the spectator camera takes over.
  footHide() { const m = this.me; if (!m.ch.solo || m.dead || this.over || m.left > 0) return; m.dead = true; this.mechs = this.mechs.filter(q => q !== m); this.boardE = null; this.toast('You keep your head down', '#a8f0c8'); },
  footMe(m) { this.me = m; this.tune(m); this.pickT = null; this.lockT = 0; this.sal = this.boardT = 0; this.boardE = null; this.senT = 0; if (this.pad) this.pad.hold = 0; },
  // Machines within reach: [mech, how long it takes, why not].
  footNext() {
    const m = this.me; let b = null, s = 1e9; for (const e of this.mechs) { if (e === m || e.ch.unit || e.ch.flesh || e.fake || e.owner || e.jetT) continue; const d = Math.hypot(e.x - m.x, e.y - m.y); if (d > e.r + 20 || d > s) continue; if (e.dead ? !e.gaveUp : !e.empty && !e.side) continue; s = d; b = e; }
    return b && [b, b.dead || b.empty ? .9 : 2.8, !b.dead && !b.empty && footWorn(b) > .62 && !b.down && !(b.stun > 0) ? 'Wear it down first' : ''];
  },
  footTick(dt) {
    const m = this.me; if (!m.ch.solo || m.dead || this.over) return; const n = this.footNext(), hold = this.keys.KeyF || this.keys.KeyE || this.touch || this.pad; this.boardE = n; this.boardT ||= 0;
    if (n && !n[2] && hold) { const e = n[0]; this.boardT += dt / n[1]; if (!e.dead && !e.empty) { m.clings = e; e.ping = this.t + .5; const a = e.torso + Math.PI; m.x += (e.x + Math.cos(a) * e.r * .9 - m.x) * Math.min(1, dt * 12); m.y += (e.y + Math.sin(a) * e.r * .9 - m.y) * Math.min(1, dt * 12); m.hop = Math.min(1, this.boardT) * (e.ch.look.hip + e.ch.look.h * .6); if (Math.random() < dt * 10) this.burst(m.x, m.y, 2, '#f0c060', 50, 50, m.hop); } if (this.boardT >= 1) return this.footTake(e); } else { this.boardT = Math.max(0, this.boardT - dt * 2); m.clings = null; m.hop = 0; }
    const out = !(this.mode && m.left > 0) && (m.x < 34 || m.y < 46 || m.x > MAPW - 34 || m.y > MAPH - 34); this.awayT = out ? (this.awayT || 0) + dt : 0; if (out && this.once_('away')) this.toast('Stay here to leave the battle alive', '#f0c876'); if (this.awayT > 2.2) { this.over = 'loss'; this.gotOut = true; this.toast('You got away', '#a8f0c8'); this.ui.phase('loss'); }
  },
  once_(k) { const o = this.footSaid ||= {}; return !o[k] && (o[k] = true); },
  footTake(e) {
    const p = this.me; if (e.ctrl) this.release(e); if (this.mode) this.modeTaken(p, e); if (e.dead) { this.wrecks = this.wrecks.filter(w => w.m !== e); e.dead = false; e.gaveUp = false; if (!this.mechs.includes(e)) this.mechs.push(e); } else if (!e.empty) { for (const s of this.brood(e)) this.kill(s, null); this.stat.kills++; if (e.ch.tons > (this.ride0?.ch.tons || 0)) this.stat.big++; this.folk?.push({ x: e.x + 14, y: e.y + 12, n: 1, n0: 1, a: 0, run: this.t, s: 9, cr: 0, crew: true }); this.toast('Out you go', '#e8c36a'); }
    this.mechs = this.mechs.filter(m => m !== p); if (e.side) e.stolen = true; e.side = 0; e.empty = false; e.ai = null; e.player = true; e.dm = 1; e.trk = 1; e.heat = e.down = 0; e.stun = 0; e.crouch = 0; e.ping = 0; e.safe = this.t + 1; e.aimA = e.torso; e.name = e.ch.name; this.footMe(e); this.toast('The ' + e.ch.name + ' is yours', '#a8f0c8'); Snd.play('ok'); this.burst(e.x, e.y, 14, '#f0c060', 80, 80, 20);
  },
  // ----- gadgets -----
  gadWhy(m) { const g = m.gad; return !g ? 'No gadget' : m.dead ? 'Lost' : GADS[g.k].ten && !m.lv ? 'Tenants only' : m.str[g.c] <= 0 ? 'Destroyed' : m.down ? 'Shutdown' : m.stun > 0 || m.jam > 0 ? 'Jammed' : g.n === 0 ? 'None left' : g.t > 0 ? Math.ceil(g.t) + 's' : m.dep && g.k === 'jets' ? 'Pack up first' : g.k === 'jets' && this.cfg.mission?.rim ? 'Not up here' : ''; },
  gadUse(m = this.me) {
    if (!m.gad || this.over && this.cfg.duel) return false; const why = this.gadWhy(m), g = m.gad, say = s => m.player && this.toast(s, '#f0c876'); if (why) { if (m.player && !/s$/.test(why)) say(why); if (m.player) Snd.play('no', .5); return false; }
    if (g.k === 'jets') { if (!this.gadHop(m)) { say('No room to land'); return false; } } else if (g.k === 'decoy') this.gadDecoy(m); else if (g.k === 'jammer') { m.jamT = this.t + GADS.jammer.life; for (const e of this.mechs) if (e.ai && e.ai.tgt === m) e.ai.tgt = e.ai.last = null; this.senT = 0; this.burst(m.x, m.y, 24, '#8fd8f0', 130, 40, 30); Snd.play('arc', this.vol(m), .6); say('They cannot see you from afar'); }
    else if (GADS[g.k].ten) { const w = this.tenGad(m, g.k); if (!w) return false; g.t = w; return true; }
    else { const a = m.leg + Math.PI, x = m.x + Math.cos(a) * (m.r + 6), y = m.y + Math.sin(a) * (m.r + 6); (this.mineL ||= []).push({ x, y, side: m.side, by: m, t: 1 }); g.n--; Snd.play('ui', this.vol(m), .6); if (m.player) this.float(x, y - 10, g.n + ' left', '#f0c876'); }
    g.t = GADS[g.k].wait; return true;
  },
  gadFree(m, x, y) { if (x < m.r + 6 || y < m.r + 20 || x > MAPW - m.r - 6 || y > MAPH - m.r - 6 || this.isDeep?.(x, y) || this.terr(x, y) === 'lava') return false; for (const o of this.near(x, y, m.r + 4)) if (!(o.p.hard <= m.cl.i) && Math.abs(o.x - x) < o.w / 2 + m.r * .8 && Math.abs(o.y - y) < o.d / 2 + m.r * .8) return false; return true; },
  gadHop(m) {
    const l = Math.hypot(m.ix || 0, m.iy || 0), a = l > .2 ? Math.atan2(m.iy, m.ix) : m.leg, D = HOPS[WC(m.ch)] || HOPS.H, c = Math.cos(a), s = Math.sin(a); let far = 0; for (let d = 8; d <= D; d += 6) { const o = this.propAt(m.x + c * d, m.y + s * d); if (o && (o.p.h > 70 || o.up)) break; if (d > 34 && this.gadFree(m, m.x + c * d, m.y + s * d)) far = d; } if (!far) return false;
    m.jetT = { t: 0, T: .45 + far / 260, x: m.x, y: m.y, X: m.x + c * far, Y: m.y + s * far, h: 20 + far * .2 }; m.heat += 8; m.v = m.vx = m.vy = 0; this.scorch(m.x, m.y, m.r * .7); Snd.play('missile', this.vol(m), .5); return true;
  },
  // In the air: steps nowhere, bumps into nothing, comes down hard on whoever is there.
  gadFly(m, dt) {
    const j = m.jetT, f = Math.min(1, (j.t += dt) / j.T); m.x = lerp(j.x, j.X, f); m.y = lerp(j.y, j.Y, f); m.hop = Math.sin(f * Math.PI) * j.h; m.stride = 0; m.flash = Math.max(0, m.flash - dt * 8); m.heat = Math.max(0, m.heat - m.st.diss * this.bio.cool * dt); if (f < .7 && Math.random() < dt * 40) this.burst(m.x + $rand(-6, 6), m.y + $rand(-4, 4), 2, '#ffb040', 40, -20, m.hop + 4); if (f < 1) return;
    m.jetT = null; m.hop = 0; m.crouch = 5; for (let i = 0; i < 5; i++) this.dust(m.x + $rand(-m.r, m.r), m.y + $rand(-m.r, m.r) * .6); Snd.play('step', this.vol(m) * 1.3, .6); if (m.player) this.shake = Math.max(this.shake, 4); for (const e of [...this.mechs]) if (e.side !== m.side && !e.dead && !e.ch.fly && !e.jetT) { const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < e.r + m.r) { this.wound(e, 6 + m.ch.tons * .3, (e.x - m.x) / (d || 1), (e.y - m.y) / (d || 1), m.x, m.y, m); if (m.player) this.float(e.x, e.y - e.hgt - 8, 'Landed on it', '#f0c060'); } } if (this.folk?.length) this.folkHit(m.x, m.y, m.r * .8, 9);
  },
  // A picture of the mech that walks on ahead and falls apart at a touch.
  gadDecoy(m) {
    const a = Math.hypot(m.ix || 0, m.iy || 0) > .2 ? Math.atan2(m.iy, m.ix) : m.torso, d = { ...DIFF.medium, arm: .08, dmg: 0 }, e = new Mech(m.ch, m.lo, m.side, m.x, m.y, m.pal, d); Object.assign(e, { fake: true, owner: m, met: true, leg: a, torso: m.torso, aimA: a, gad: null, sh: null, name: m.name, tag: m.tag, end: this.t + GADS.decoy.life }); this.brain(e, d); e.ai.passive = true; e.ai.goal = [clamp(m.x + Math.cos(a) * 380, 60, MAPW - 60), clamp(m.y + Math.sin(a) * 380, 80, MAPH - 60)]; this.mechs.push(e);
    for (const q of this.mechs) if (q.ai && q.side !== m.side && q.ai.tgt === m) { q.ai.tgt = null; q.ai.last = e; q.ai.think = Math.min(q.ai.think, .3); } this.burst(m.x, m.y, 20, '#8fd8f0', 90, 60, 20); Snd.play('arc', this.vol(m), 1.4);
  },
  gadFizz(e) { if (e.dead) return; e.dead = true; e.v = 0; this.burst(e.x, e.y, 34, '#8fd8f0', 90, 90, 22); Snd.play('arc', this.vol(e) * .6, 1.8); if (this.pickT === e) this.pickT = null; this.mechs = this.mechs.filter(m => m !== e); },
  gadTick(dt) {
    for (const m of [...this.mechs]) { if (m.gad?.t > 0) m.gad.t -= dt; if (m.fake && !m.dead && (this.t > m.end || m.owner.dead)) this.kill(m, null); if (m.jamT > this.t && Math.random() < dt * 9) this.burst(m.x + $rand(-m.r, m.r), m.y, 1, '#8fd8f0', 20, 60, $rand(6, 34)); }
    if (this.mineL?.length) { for (const q of this.mineL) { if ((q.t -= dt) > 0) continue; const e = this.mechs.find(e => e.side !== q.side && !e.dead && !e.ch.fly && !e.jetT && Math.hypot(e.x - q.x, e.y - q.y) < e.r + 9); if (!e) continue; q.gone = true; this.boom(q.x, q.y, 34); this.splash(q.x, q.y, 34, 38, q.side, q.by); if (q.by.player) this.float(q.x, q.y - 20, 'Mine', '#f0c060'); } this.mineL = this.mineL.filter(q => !q.gone); } this.footTick(dt);
  },
  gadMines() { return (this.mineL || []).filter(q => !q.side || this.spec || Math.hypot(q.x - this.me.x, q.y - this.me.y) < 75); },
  gadPaint(x, dot) { for (const q of this.gadMines()) dot(q.x, q.y, q.side ? '#ff5a3c' : '#a8f0c8', q.t > 0 || this.t * 2 % 1 < .5); const n = this.boardE; if (n && this.me.ch.solo && !this.me.dead) { const e = n[0], [X, Y] = this.scr(e.x, e.y, (e.dead ? 30 : e.hgt / .72) + 26); if (X > -999) { text(x, n[2] || (this.touch || this.pad ? 'Taking it' : 'Hold F'), X | 0, Y | 0, n[2] ? '#a09888' : '#e8c36a', .5); if (this.boardT > 0) { x.fillStyle = '#0d0708'; x.fillRect(X - 16 | 0, Y + 8 | 0, 32, 4); x.fillStyle = '#e8c36a'; x.fillRect(X - 15 | 0, Y + 9 | 0, 30 * Math.min(1, this.boardT), 2); } } } },
  gadHud(x, W, H) { const m = this.me, g = m.gad; if (!g || m.dead || this.spec || this.touch) return; const y = (m.ch.menu ? H - 100 : H - 74) - (m.rig ? 8 : 0) - (m.sh ? 8 : 0) - (W < 250 ? 20 : 0), why = this.gadWhy(m); text(x, GADS[g.k].n + (g.n != null ? ' ' + g.n : '') + (why ? ' ' + why : ' ready'), 5, y, why ? '#a09888' : '#8fd8f0'); }
});
