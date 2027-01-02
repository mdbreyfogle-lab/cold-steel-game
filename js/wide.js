'use strict';
// ===== Wide fields =====
// A skirmish on a field of 2688 x 2016 (cfg.wide, S.set.wide) with three goals out of four; the first side with two wins. B.wd is the round, WD holds every number. Only where B.wd is set, so all other battles stay step for step what they were.
// G (B.wd.G, three of them, a chain of about 900 px each): k kind, x, y, won -1 open, 0 yours, 1 theirs (for good), p seconds of each side, hold who stands there (2 both), o its prop, spots where pilots stand, sent reinforcement sent.
// wdSetup lays the goals out from the seed before anybody rolls dice; wdTick (from judge, in place of last side standing) runs them; wdMinds sends the computer pilots, wdWork says what one of them does at a goal, modeSteer walks there.
// For replays wdState and wdTake (net.js) carry all that is drawn. board: the mast falls through hurt > raze > wdRazed. gun: shells are ordinary lobbed shots without a shooter. folk: groups in B.folk with sh, moved by wdFolk, not by flee_.
const WD = {
  limit: 540, more: 150,            // seconds until the side ahead wins, and then until the stronger side does
  gap: [1000, 1200], first: [680, 900], clear: [60, 92], R: 112, // way from goal to goal and from your start to the first, room cleared of walls and of the rest, radius of a goal
  wake: 140, rest: 40, late: [100, 40], // the enemy leaves its posts, waits so long after every goal it wins; from then on, so much later per goal, it gets a mech for a goal it still holds
  board: { t: 25, dim: .65, hp: 420 },
  gun: { t: 30, own: 270, first: 24, every: 13, n: 3, dmg: 24, fly: 4, scat: 105 },
  box: { edge: 150, slow: .65, top: .7 },
  folk: { t: 5, own: 25, groups: 3, each: 4, need: 6, v: 24, near: 250, scare: 135, shot: 2.4 },
  lift: { speed: 52, t: 40, fly: 1.5, clear: 290 }, more_: 1, // weight of a newcomer against the roster's average
  guards: [['whippet', 'rifles', 'rockets'], ['anvil', 'rifles', 'rockets'], ['anvil', 'whippet', 'rifles', 'rockets']], plate: 1.15, // who stands at the goals besides the mechs, at the Battery a rocket team more
  col: ['#58b6e8', '#ff6a4a'],
  name: { board: 'Switchboard', gun: 'Battery', box: 'Strongbox', folk: 'Shelter' },
  how: { board: 'Hold the mast 25 seconds or blow it up', gun: 'Clear the Battery, then stand by the gun', box: 'Walk over it, then carry it to your edge', folk: 'Stand by the cellar, then walk them home' },
  brief: 'More than twice the field and three goals: a radio mast, a big gun, a strongbox or people in a cellar. Two goals win. So does beating every enemy mech, but one more walks on if you have no goal by then. Each goal the enemy keeps brings it another.'
};
Object.assign(PROPS, {
  mast: { w: 30, d: 28, h: 104, hp: WD.board.hp, hard: 5, rub: 'rust', lay: true, v: 3, draw(r, v) { const c = [MAT.gAmber, MAT.gBlue, MAT.gRed][v]; G.box(0, 0, 0, 30, 28, 7, MAT.conc, 'p'); for (const x of [-9, 9]) for (const y of [-9, 9]) G.limb([x, y, 7], [x * .2, y * .2, 92], 1.9, 1.3, MAT.rust); for (const z of [24, 44, 64]) G.box(0, 0, z, 17 - z * .15, 17 - z * .15, 2, MAT.metal); G.limb([-8, 8, 10], [5, 5, 42], 1.2, 1.2, MAT.metal); G.limb([6, 6, 44], [-3, 3, 78], 1.1, 1.1, MAT.metal); G.tube([4, 5, 70], [8, 11, 75], 2, 9, MAT.conc, 9, 0, MAT.slate); G.tube([-4, 5, 56], [-8, 10, 60], 2, 7, MAT.conc, 9, 0, MAT.slate); G.tube([0, 0, 90], [0, 0, 104], 1, .6, MAT.metal, 4); G.box(0, 0, 90, 6, 6, 5, c); G.box(-7, 13, 7, 12, 7, 15, MAT.slate, 'g'); G.box(-7, 17, 14, 8, 1.4, 5, c); } },
  bigun: { w: 64, d: 48, h: 50, hp: 9999, hard: 5, solid: true, rub: 'rust', lay: true, far: 40, v: 2, draw(r, v) { const s = v ? 1 : -1, c = v ? MAT.gBlue : MAT.gRed; G.box(0, 0, 0, 62, 46, 9, MAT.conc, 'p', .94, .92); G.tube([0, 0, 9], [0, 0, 16], 20, 18, MAT.metal, 12, 'p'); G.box(-6 * s, 0, 16, 32, 26, 15, MAT.haz, 'h', .9, .85); for (const y of [-11, 11]) G.box(2 * s, y, 16, 22, 4, 20, MAT.rust, 'p'); G.tube([-8 * s, 0, 27], [14 * s, 0, 36], 7.5, 6, MAT.dark, 10); G.tube([14 * s, 0, 36], [44 * s, 0, 48], 4.6, 3.8, MAT.metal, 10); G.tube([42 * s, 0, 47], [48 * s, 0, 50], 5.6, 5.6, MAT.dark, 10); G.box(-18 * s, 12, 31, 5, 3, 5, c); for (const x of [-22, -14, 20]) G.tube([x * s, 20, 9], [x * s, 20, 19], 3, 2, MAT.brass, 7); } },
  strongbox: { w: 22, d: 16, h: 15, hp: 9999, hard: 0, solid: true, rub: 'rust', lay: true, draw() { G.box(0, 0, 0, 22, 15, 12, MAT.slate, 'p'); G.box(0, 0, 12, 20, 13, 2.5, MAT.brass); for (const x of [-7, 7]) G.box(x, 0, 0, 2.5, 16, 13, MAT.brass); G.box(0, 8, 5, 5, 1.5, 5, MAT.gAmber); } },
  cellar: { w: 46, d: 34, h: 22, hp: 9999, hard: 5, solid: true, rub: 'conc', lay: true, v: 3, draw(r, v) { G.box(0, 0, 0, 46, 34, 9, MAT.conc, 'b', .96, .95); G.box(0, -6, 9, 34, 18, 8, MAT.brick, 'b'); G.tube([0, -6, 17], [0, -6, 22], 18, 3, MAT.rust, 4, 't'); G.box(0, 8, 9, 20, 10, 1.5, v === 1 ? MAT.gAmber : MAT.dark); if (v === 1) for (const s of [-1, 1]) G.box(s * 14, 9, 9, 5, 12, 4, MAT.wood, 'b', .7, 1); else G.box(0, 9, 10, 18, 9, 1.6, MAT.wood, 'b'); for (const x of [-19, 19]) G.box(x, 14, 9, 6, 5, 5, MAT.wood); G.tube([15, -9, 17], [15, -9, 29], 1.2, 1.2, MAT.metal, 5); G.box(15, -9, 27, 4, 4, 4, [MAT.gAmber, MAT.gBlue, MAT.gRed][v === 1 ? 1 : v]); } },
});
Object.assign(Battle.prototype, {
  // ----- laying out -----
  // How far every square is on foot from a place, along the cheapest way of a weight class, in px; 1e9 where it cannot go. ok: start from a square this field reaches.
  wdField(x, y, c, ok) {
    const g = this.grid(c), N = GW * GH, D = new Float64Array(N).fill(1e9), P = new Float32Array(N).fill(1e9), H = []; let s = -1, b = 1e9; for (let k = 0; k < N; k++) if (g[k] && (!ok || ok[k] < 1e9)) { const d = Math.hypot(k % GW * CELL + 16 - x, (k / GW | 0) * CELL + 16 - y); if (d < b) { b = d; s = k; } } if (s < 0) return P;
    const push = (c, k) => { let i = H.push([c, k]) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= c) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], v = H.pop(); if (H.length) { H[0] = v; for (let i = 0; ;) { let q = i * 2 + 1; if (q >= H.length) break; if (q + 1 < H.length && H[q + 1][0] < H[q][0]) q++; if (H[q][0] >= H[i][0]) break; [H[q], H[i]] = [H[i], H[q]]; i = q; } } return t; }; D[s] = P[s] = 0; push(0, s);
    while (H.length) { const [c0, k] = pop(); if (c0 > D[k]) continue; const X = k % GW, Y = k / GW | 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = X + i, v = Y + j, q = v * GW + u; if (!i && !j || u < 0 || v < 0 || u >= GW || v >= GH || !g[q] || i && j && (!g[Y * GW + u] || !g[v * GW + X])) continue; const l = i && j ? 1.414 : 1, n = D[k] + g[q] * l; if (n < D[q] - .001) { D[q] = n; P[q] = P[k] + l * CELL; push(n, q); } } } return P;
  },
  wdKinds() {
    if (this.cfg.aims) return this.cfg.aims; /* tests */ const S = this.seed % 9973, K = ['board', 'gun', 'box', 'folk']; K.splice(hash(S, 1, 151) * 4 | 0, 1); // no gun at the first goal, no long way home from the last
    const L = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(o => o.map(i => K[i])).filter(o => o[0] !== 'gun' && o[2] !== 'folk' && o[2] !== 'box'); return L[hash(S, 2, 151) * L.length | 0];
  },
  wdSetup() {
    const S = this.seed % 9973, me = this.me, W = this.wd = { G: [], lift: null, lifted: false, mindT: 0, late: 0, spare: false, rest: 0, last: [null, null], M: { goal: () => 'Take two of three', record: [0, 1, 2].map(i => [B => B.wdRows()[i][0], B => B.wdRows()[i][1]]) } }, sea = this.cfg.biome === 'beach', bad = ['water', 'slime', 'brine', 'oil', 'thin', 'crust', 'mud']; this.nav ||= {}; this.navDirty = true; this.folk ||= [];
    const up = hash(S, 3, 151) < .5 ? 1 : -1; let px = me.x, py = me.y;
    this.wdKinds().forEach((k, n) => {
      const F = [0, 1, 2, 3].map(c => this.wdField(me.x, me.y, c)), D = n ? this.wdField(px, py, 1, F[1]) : F[1], near = (c, i, j) => { let z = 0; for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) if (F[c][(j + b) * GW + i + a] < 1e9) z++; return z > 11; }, [lo, hi] = n ? WD.gap : WD.first, wx = [700, 1330, 1950][n], wy = MAPH / 2 - (sea ? 130 : 0) + up * [-1, 1, -1][n] * 360; let best = null, bs = 1e9;
      for (let j = 5; j < GH - 5; j++) for (let i = 9; i < GW - 9; i++) {
        const q = j * GW + i, d = D[q]; if (d > 2600 || ![0, 2, 3].every(c => near(c, i, j))) continue; const x = i * CELL + 16, y = j * CELL + 16; if (sea && y > MAPH - 430) continue; if (W.G.some(g => Math.hypot(g.x - x, g.y - y) < 520)) continue;
        let v = (d < lo ? (lo - d) / 40 + 3 : d > hi ? (d - hi) / 40 + 3 : 0) + Math.abs(x - wx) / 260 + Math.abs(y - wy) / 420 + hash(i, j, S) * .7; if (v > bs) continue; for (let a = 0; a < 17; a++) { const r = a === 16 ? 0 : a < 8 ? 96 : 52, t = this.terr(x + Math.cos(a / 8 * TAU) * r, y + Math.sin(a / 8 * TAU) * r); if (t === 'deep' || t === 'lava') v += 2.5; else if (bad.includes(t)) v += .12; }
        if (this.plan?.deep && this.trench(x, y)) v += 4; let wall = 0; for (const o of this.near(x, y, 92)) if (o.p.solid || o.p.lay) wall += Math.hypot(o.x - x, o.y - y) < WD.clear[0] + o.w / 2 ? 2 : 1; v += Math.min(8, wall * .4); if (v < bs) { bs = v; best = [x, y]; }
      }
      const [x, y] = best || [wx, wy]; for (const o of this.near(x, y, WD.clear[1] + 30)) if (o.p.solid && Math.hypot(o.x - x, o.y - y) > WD.clear[0] + o.w / 2) o.keep ??= 1; this.clearAt(x, y, WD.clear[1]); for (const o of this.props) if (o.keep === 1) delete o.keep; const G = { k, n, x, y, won: -1, p: [0, 0], hold: -1, sent: false }; W.G.push(G); px = x; py = y;
      if (k === 'box') { G.o = { k: 'strongbox', p: PROPS.strongbox, x, y, w: 22, d: 16, hp: 9999, v: 0, fire: 0, keep: true }; this.props.push(G.o); G.by = null; G.home = true; } else { G.o = this.erect({ board: 'mast', gun: 'bigun', folk: 'cellar' }[k], x, y, k === 'board' ? WD.board.hp : 9999, 40); G.o.keep = true; G.o.goal = G; }
      if (k === 'gun') G.cd = WD.gun.first; if (k === 'folk') { G.st = 0; G.out = 0; G.sum = WD.folk.groups * WD.folk.each; }
    });
    this.props.forEach((o, i) => { o.id = i; }); this.navDirty = true;
    // Places to stand at each goal, near ones first, that the heaviest can walk to.
    const F = this.wdField(me.x, me.y, 3); for (const G of W.G) { G.spots = []; for (const r of [70, 96, 130]) for (let i = 0; i < 10; i++) { const a = (i * 3 % 10) / 10 * TAU + r, x = G.x + Math.cos(a) * r, y = G.y + Math.sin(a) * r; if (F[(y / CELL | 0) * GW + (x / CELL | 0)] < 1e9) G.spots.push([x, y]); } if (!G.spots.length) G.spots.push([G.x + 70, G.y]); }
    // The enemy stands at the goals already: its mechs at the second, third and first, guards at each.
    let nth = [0, 0]; for (const m of this.mechs) m.no = nth[m.side]++; const foes = this.mechs.filter(m => m.side); foes.forEach((m, i) => { const G = m.post = W.G[[1, 2, 0][i % 3]], [x, y] = this.wdSpot(G, (i / 3 | 0) + 2); m.x = x; m.y = y; }); W.tons = foes.reduce((n, m) => n + m.ch.tons, 0) / (foes.length || 1);
    for (const G of W.G) [...WD.guards[G.n], ...G.k === 'gun' ? ['rockets'] : []].forEach((id, i) => { const [x, y] = this.wdSpot(G, 6 + i * 2), m = this.join(id, 1, x, y, { pal: ENEMY_PAL[0], diff: { ...this.diff, arm: this.diff.arm * WD.plate } }); m.sentry = true; m.post = G; m.no = 6 + i * 2; });
  },
  wdSpot(G, i) { return G.spots[i % G.spots.length]; },
  wdTell(s, c, snd, v) { this.toast(s, c || '#f0c876'); if (snd) { Snd.at(null); Snd.play(snd, v); } },
  // ----- rules -----
  wdAt(G, s, all) { return this.mechs.filter(m => !m.dead && !m.owner && !m.empty && !m.fake && !(m.ai?.flee) && (all || !m.ch.unit || m.ch.solo) && this.modeSide(m) === s && Math.hypot(m.x - G.x, m.y - G.y) < WD.R + (all ? 30 : 0)); },
  // Who stands at a goal alone: 0, 1, -1 nobody, 2 both. Squads keep you from taking it, but take nothing themselves.
  wdHold(G) { const a = this.wdAt(G, 0).length, b = this.wdAt(G, 1).length, c = this.wdAt(G, 1, true).length; return G.hold = a ? c ? 2 : 0 : b ? 1 : -1; },
  wdTick(dt) {
    const W = this.wd; if (this.over) { if (W.lift?.go) this.wdLift(dt); for (const G of W.G) if (G.by) this.wdDrop(G, true); return; } for (const G of W.G) { if (G.won < 0) this.wdPlay(G, dt); if (G.k === 'board' && G.won >= 0 && !G.gone) for (const m of this.mechs) if (!m.dead && m.side !== G.won) m.ping = Math.max(m.ping || 0, this.t + .3); if (G.k === 'gun') this.wdGun(G, dt); if (G.won < 0 && !this.cue['how' + G.n] && !this.me.dead && Math.hypot(this.me.x - G.x, this.me.y - G.y) < 330 && this.once('how' + G.n)) this.toast(WD.how[G.k]); }
    this.wdLift(dt); if (W.wake === undefined && (this.t > WD.wake || W.G.some(g => g.won === 0) && this.t > WD.wake * .6)) { W.wake = this.t; this.say('Quill', 'They are leaving their posts. They want the goals too.'); }
    const n = [0, 1].map(s => W.G.filter(g => g.won === s).length), men = s => this.mechs.some(m => !m.dead && !m.empty && !m.sentry && !m.fake && this.modeSide(m) === s); if (!n[0] && n[1] < 2 && !W.spare && !men(1) && men(0)) { W.spare = true; this.wdMore(W.G.find(g => g.won < 0 && !g.sent) || W.G.find(g => g.won < 0), true); } let end = n[0] > 1 ? 0 : n[1] > 1 ? 1 : !men(1) ? 0 : !men(0) ? 1 : -1;
    if (end < 0 && this.t > WD.limit) { if (n[0] !== n[1]) end = n[0] > n[1] ? 0 : 1; else if (!W.late) { W.late = 1; this.wdTell('Time is up. The next goal decides', '#f0c876', 'warn'); } else if (this.t > WD.limit + WD.more) { const f = [0, 1].map(s => this.mechs.filter(m => !m.dead && !m.sentry && this.modeSide(m) === s).reduce((v, m) => v + sum(COMPS.map(c => m.arn[c] + m.str[c])), 0)); end = f[0] >= f[1] ? 0 : 1; } }
    if (end < 0) { if ((W.mindT -= dt) < 0) { W.mindT = .4; this.wdMinds(); this.wdStuck(); } return; }
    this.over = end ? 'loss' : 'win'; W.how = n[end] > 1 ? 'goals' : !men(1 - end) ? 'beaten' : 'time'; Snd.play(end ? 'lose' : 'win'); this.toast(end ? 'The field is theirs' : 'The field is yours', end ? '#e8553a' : '#e8c36a'); if (!end && this.wrecks.some(w => !w.done) && !this.me.dead) this.toast('Strip the wrecks, then extract'); this.ui.phase(this.over);
  },
  wdPlay(G, dt) {
    const W = this.wd, h = this.wdHold(G), take = h === 0 || h === 1 && W.last[1] === G, P = G.p, K = WD[G.k];
    if (!G.sent && this.t > WD.late[0] + WD.late[1] * G.n && (G.k === 'gun' ? h !== 0 : h === 1)) this.wdMore(G);
    if (G.k === 'board') { if (take) { if ((P[h] += dt) >= K.t) this.wdWin(G, h); } }
    else if (G.k === 'gun') { if (h === 0) { if ((P[0] += dt) >= K.t) return this.wdWin(G, 0); } else if (h !== 2 && (P[1] += dt) >= K.own) return this.wdWin(G, 1); }
    else if (G.k === 'box') {
      const c = G.by, o = G.o; if (c) { o.x = c.x; o.y = c.y + c.r * .5; o.up = c.hgt / .72 * .92 + (c.hop || 0); c.ping = this.t + .3; if (c.dead || c.empty || c.ai?.flee || this.modeSide(c) !== G.side) this.wdDrop(G); else if (G.side ? c.x > MAPW - K.edge : c.x < K.edge) { const s = G.side; this.wdDrop(G, true); this.wdWin(G, s); } return; }
      if ((G.wait = (G.wait || 0) - dt) > 0) return; let b = null, d = 1e9; for (const m of this.mechs) if (!m.dead && !m.owner && !m.ctrl && !m.down && !m.empty && !m.fake && !m.hop && !m.ch.unit && (!m.ai || m.take || m.lead)) { const D = Math.hypot(m.x - o.x, m.y - o.y); if (D < m.r + 20 && D < d) { d = D; b = m; } } if (b) this.wdGrab(G, b);
    } else if (!G.st) { if (h === 0 && (P[0] += dt) >= K.t) this.wdOpen(G); else if (take && (P[1] += dt) >= K.own) this.wdWin(G, 1); } else this.wdFolk(G, dt);
  },
  wdWin(G, s) {
    const W = this.wd; if (G.won >= 0) return; G.won = s; W.last[s] = null; if (G.o.v !== undefined && G.k !== 'box') G.o.v = G.k === 'gun' ? s ? 0 : 1 : s ? 2 : 1; if (G.k === 'gun') G.cd = 5; if (G.k === 'folk' && s) this.folk = this.folk.filter(f => !f.sh);
    const n = WD.name[G.k]; this.wdTell(G.gone && !s ? 'The mast is down. Everybody sees less far' : s ? `The enemy has the ${n}` : `The ${n} is yours`, WD.col[s], s ? 'warn' : 'win', .7); this.burst(G.o.x, G.o.y, 24, WD.col[s], 90, 90, 14); const left = this.wd.G.filter(g => g.won === s).length; if (left > 1) return;
    if (!G.gone) { const L = { board: ['The mast is ours. I can see all of them.', 'They have the mast. They can see you wherever you are.'], gun: ['The big gun is ours now. Their half of the field is a bad place.', 'They have dug the gun in. Keep moving on your half.'], box: ['The box is home. Nobody will say what is in it.', 'They have the box. I hope it was empty.'], folk: ['They are out. All the ones that count.', 'Nobody is coming out of that cellar for us.'] }[G.k]; this.say('Quill', L[s]); }
    if (s) { W.rest = this.t + WD.rest; this.wdMore(G); } else if (!this.wd.lifted) { this.wd.lifted = true; if (this.me.st.speed < WD.lift.speed && !this.me.dead && !this.me.ch.solo) this.wd.lift = { t: WD.lift.t, at: 0 }; }
  },
  // One more enemy mech for a goal it holds, once each: a common one, about as heavy as the roster.
  // spare: their one reserve, which comes if the last of them falls before you have won a goal; it leaves the goal its own newcomer.
  wdMore(G, spare) {
    if (!spare) { if (G.sent) return; G.sent = true; } const w = this.wd.tons * WD.more_, L = Object.values(CHASSIS).filter(c => !c.npc && !c.camp && !c.wc && !c.siege && !c.flesh).sort((a, b) => Math.abs(a.tons - w) - Math.abs(b.tons - w)).slice(0, 3), ch = pick(L), y0 = MAPH / 2 - (this.cfg.biome === 'beach' ? 110 : 0); let y = y0; for (let i = 1; i < 14 && (this.isDeep(MAPW - 100, y) || this.mechs.some(m => !m.dead && Math.hypot(m.x - MAPW + 100, m.y - y) < 60)); i++) y = y0 + (i % 2 ? 1 : -1) * (i + 1 >> 1) * 70;
    const m = this.join(ch.id, 1, MAPW - 100, y, { pal: pick(ENEMY_PAL), diff: this.diff }); m.no = this.mechs.filter(e => e.side).length; m.post = G; m.lit = !!this.dark; this.wdTell(spare ? `Their reserve is coming: ${m.name}` : `One more enemy for the ${WD.name[G.k]}: ${m.name}`, '#ff8a68', 'warn', .7); this.say('Quill', spare ? 'That was not all of them. They kept one back for as long as you have no goal.' : 'Another one is walking on from their side. That is what a goal buys them.');
  },
  // The mast: only you can want it down, so stray shots of others do nothing to it.
  wdHurt(o, src) { const G = o.goal, who = src?.owner || src; if (G.k !== 'board' || this.over || !(who?.player || who?.lead) || o.hp <= 0) return false; if (G.won === 0) return false; if (this.once('mast')) this.toast('The mast gives. Nobody will see far without it', '#f0c876'); return true; },
  wdRazed(o) { const G = o.goal; if (G.k !== 'board' || this.film || this.net === 'guest') return; G.gone = true; this.wdDim(); if (G.won === 1) this.wdTell('The mast is down. The goal stays theirs', WD.col[0], 'win', .7); this.wdWin(G, 0); },
  wdDim() { const W = this.wd; if (W.dim) return; W.dim = WD.board.dim; for (const m of this.mechs) if (m.tuned) m.st.sens *= W.dim; },
  // The big gun: it shells whoever stands on the other side's half. The marks on the ground are there for all of the flight.
  wdGun(G, dt) {
    const s = G.won < 0 ? 1 : G.won, K = WD.gun; if ((G.cd -= dt) > 0) return; G.cd = K.every; const T = this.mechs.filter(m => !m.dead && !m.owner && !m.empty && !m.sentry && !m.hop && this.modeSide(m) !== s && (s ? m.x < MAPW / 2 : m.x > MAPW / 2)); if (!T.length) { G.cd = 3; return; }
    const m = pick(T), c = s ? -1 : 1, x = G.x + 46 * c, y = G.y, z = 48; for (let i = 0; i < K.n; i++) { const a = Math.random() * TAU, r = i ? $rand(.55, 1) * K.scat : 8, tx = clamp(m.x + Math.cos(a) * r, 20, MAPW - 20), ty = clamp(m.y + Math.sin(a) * r, 30, MAPH - 20), L = Math.hypot(tx - x, ty - y); this.shots.push({ m: null, side: s, D: ITEMS.howitz, x, y, z, a: Math.atan2(ty - y, tx - x), v: L / K.fly, d: 0, lob: L, tx, ty, rng: 1e9, dmg: K.dmg * (s ? this.diff.dmg : .7) + 4, wait: i * .45 }); }
    this.flash(x, y, 60, '#f0a030'); Snd.play('gun', Math.max(.25, this.vol(G)), 3); for (let i = 0; i < 4; i++) this.smoke(x + $rand(-6, 6), y, z, 10, '#8a8480'); if (!this.me.dead && m.side === this.me.side && Math.hypot(m.x - this.me.x, m.y - this.me.y) < 170) { this.toast('Shells in the air. Keep walking', '#ff8a68'); Snd.at(null); Snd.play('warn', .5); }
  },
  // ----- the Strongbox -----
  // Whoever carries it turns and walks like the next heavier class.
  wdGrab(G, m) { const n = { L: 'M', M: 'H', H: 'S' }[WC(m.ch)], k = CLS[n]; G.by = m; G.side = this.modeSide(m); G.home = false; m.cl0 = m.cl; G.slow = k ? WD.box.slow : WD.box.top; if (k) m.cl = { ...m.cl, turn: k.turn, acc: k.acc }; m.st.speed *= G.slow; this.wdTell(m === this.me ? 'You have the Strongbox. Take it to your edge' : G.side ? 'The enemy has the Strongbox' : `${m.name} has the Strongbox`, WD.col[G.side], G.side ? 'warn' : 'ok'); },
  wdDrop(G, quiet) { const m = G.by; if (!m) return; m.st.speed /= G.slow; if (m.cl0) { m.cl = m.cl0; m.cl0 = null; } G.by = null; G.wait = 1.2; G.o.up = 0; if (this.isDeep(G.o.x, G.o.y) || this.terr(G.o.x, G.o.y) === 'lava') { G.o.x = G.x; G.o.y = G.y; G.home = true; } if (!quiet) this.wdTell('The Strongbox is down', '#f0c876', 'ok', .6); },
  // ----- the Shelter -----
  wdOpen(G) { const K = WD.folk; G.st = 1; G.o.v = 1; for (let i = 0; i < K.groups; i++) this.folk.push({ x: G.x - 44 + (i % 2) * 14, y: G.y + 26 + i * 15, n: K.each, n0: K.each, a: 0, run: 0, s: 40 + i, cr: 0, sh: 1, t: 0, way: null, wayT: i * .3 }); this.wdTell('People are coming out. Walk them to your edge', WD.col[0], 'ok'); this.say('Quill', 'They only walk while one of us is near. Keep them off the fire, and off your feet.'); },
  wdFolk(G, dt) {
    const K = WD.folk, L = this.folk.filter(f => f.sh && f.n > 0 && !f.out), ours = this.mechs.filter(m => !m.dead && !m.owner && !m.empty && this.modeSide(m) === 0), foes = this.mechs.filter(m => !m.dead && !m.empty && this.modeSide(m) === 1);
    for (const f of L) {
      f.cr -= dt; f.t -= dt; f.wayT -= dt; const d = m => Math.hypot(m.x - f.x, m.y - f.y), e = foes.find(m => d(m) < K.scare && !m.down && !this.los(m.x, m.y, f.x, f.y, true)), go = ours.some(m => d(m) < K.near);
      for (const m of [...ours, ...foes]) if (d(m) < m.r * (m.ai && !m.side ? .5 : .9) && m.v > 6 && !m.ch.fly && !m.hop && f.cr <= 0) { f.cr = .5; this.folkHit(f.x, f.y, 1, 1, f); if (m === this.me) this.toast('Mind your feet', '#ff8a68'); }
      if (this.gHot?.length && f.cr <= 0 && this.gHot.some(h => Math.hypot(h.x - f.x, h.y - f.y) < 22)) { f.cr = 1; this.folkHit(f.x, f.y, 1, 1, f); }
      if (e) { if (f.t <= 0) { f.t = K.shot; if (f.shy) { Snd.play('gun', this.vol(e) * .6, 1.4); this.part(e.x, e.y, LIFT / .72, .08, 'flash', 3, '#ffe9b8'); this.folkHit(f.x, f.y, 1, 1, f); } else if (this.once('shy')) this.toast('They are shooting at the people', '#e8553a'); f.shy = true; } f.run = this.t; continue; } f.shy = false;
      f.run = go ? this.t : 0; if (!go) continue; if (!f.way || f.wayT < 0) { f.wayT = 6; f.way = this.path({ x: f.x, y: f.y, cl: CLS.L }, 20, clamp(G.y, 120, MAPH - 120)); }
      while (f.way.length > 1 && Math.hypot(f.way[0][0] - f.x, f.way[0][1] - f.y) < 20) f.way.shift(); const q = f.way[0] || [20, f.y]; let dx = q[0] - f.x, dy = q[1] - f.y, l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; for (const m of ours) { const r = d(m); if (r < m.r + 22 && r > 0) { const k = 1.3 * (1 - r / (m.r + 24)); dx += (f.x - m.x) / r * k; dy += (f.y - m.y) / r * k; } } l = Math.hypot(dx, dy) || 1; f.a = Math.atan2(dy, dx); const X = f.x + dx / l * K.v * dt, Y = f.y + dy / l * K.v * dt; if (!this.isDeep(X, Y)) { f.x = clamp(X, 10, MAPW - 14); f.y = clamp(Y, 20, MAPH - 14); }
      if (f.x < 46) { f.out = true; G.out += f.n; this.wdTell(`${G.out} people are out`, '#8fd05a', 'ok', .6); }
    }
    G.left = sum(this.folk.filter(f => f.sh && !f.out).map(f => f.n)); if (G.out >= K.need) this.wdWin(G, 0); else if (G.out + G.left < K.need) { this.wdTell('Too few of them are left', '#e8553a'); this.wdWin(G, 1); }
  },
  // ----- the lift -----
  wdNext() { const m = this.me; return this.wd.G.filter(g => g.won < 0).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0] || null; },
  // Where the drop ship could set you down: beside the next goal, nobody hostile near, no shells on the way there.
  wdLand(G) { const m = this.me; let b = null, s = 1e9; for (const r of [150, 220, 290, 360, 430, 500]) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = G.x + Math.cos(a) * r, y = G.y + Math.sin(a) * r; if (x < 130 || y < 130 || x > MAPW - 130 || y > MAPH - 110) continue; const e = Math.min(1e4, ...this.mechs.filter(e => !e.dead && !e.empty && this.modeSide(e) === 1).map(e => Math.hypot(e.x - x, e.y - y))), v = r + Math.hypot(x - m.x, y - m.y) * .15; if (e < WD.lift.clear || v > s || this.shots.some(q => q.lob && Math.hypot(q.tx - x, q.ty - y) < 120)) continue; let ok = !this.grid(m.cl.i)[(y / CELL | 0) * GW + (x / CELL | 0)] ? false : true; for (let k = 0; k < 8 && ok; k++) { const t = this.terr(x + Math.cos(k / 8 * TAU) * 34, y + Math.sin(k / 8 * TAU) * 34); ok = t !== 'deep' && t !== 'lava' && !this.propAt(x + Math.cos(k / 8 * TAU) * m.r, y + Math.sin(k / 8 * TAU) * m.r); } if (ok) { s = v; b = [x, y]; } } return b; },
  // What the button says, or nothing.
  wdOffer() { const L = this.wd.lift, m = this.me; return L && !L.go && L.to && !this.over && !m.dead && !m.ch.solo ? ['Lift to the ' + WD.name[L.g.k], 0] : null; },
  wdFlyOut() { const W = this.wd, L = W.lift, m = this.me; if (!this.wdOffer()) return false; if (m.down || m.dep || W.G.some(g => g.by === m)) { this.toast(m.dep ? 'Pack up first' : m.down ? 'Your reactor is down' : 'Not with the Strongbox', '#f0c876'); return false; } const to = this.wdLand(L.g); if (!to) { this.toast('Too hot to land there now', '#f0c876'); return false; } Object.assign(L, { go: .001, to, x: m.x, y: m.y }); this.toast('Hold still. Going up', '#f0c876'); Snd.at(m); Snd.play('step', 1, .6); return true; },
  wdLift(dt) {
    const L = this.wd.lift, m = this.me, F = WD.lift.fly; if (!L) return;
    if (!L.go) { if ((L.t -= dt) <= 0 || m.dead || m.ch.solo) { this.wd.lift = null; return; } if ((L.at -= dt) < 0) { L.at = 1; L.g = this.wdNext(); const was = L.to; L.to = L.g && Math.hypot(L.g.x - m.x, L.g.y - m.y) > 420 ? this.wdLand(L.g) : null; if (L.to && !was && this.once('lift')) this.wdTell('The drop ship can lift you to the next goal', '#8fd8f0', 'ok'); } return; }
    L.go += dt; const k = L.go / F; m.v = m.vx = m.vy = 0; m.safe = this.t + .4; if (k >= 1 && !L.over) { L.over = true; [L.x, L.y] = L.to; for (let i = 0; i < 8; i++) this.dust(m.x, m.y); this.cam.x = L.x; this.cam.y = L.y; } m.x = L.x; m.y = L.y; m.hop = 88 * clamp(k < 1 ? k * k : (2 - k) ** 2, 0, 1); if (k >= 2) { m.hop = 0; m.crouch = 5; this.wd.lift = null; this.scorch(m.x, m.y, 12); for (let i = 0; i < 10; i++) this.dust(m.x + $rand(-m.r, m.r), m.y + $rand(-m.r, m.r)); Snd.play('step', this.vol(m), .6); this.toast('Down. Good hunting', '#8fd8f0'); }
  },
  // ----- computer pilots -----
  wdMinds() {
    const W = this.wd, open = W.G.filter(g => g.won < 0), me = this.me, lead = !me.dead, D = (m, g) => Math.hypot(m.x - g.x, m.y - g.y), box = W.G.find(g => g.k === 'box' && g.won < 0);
    for (const G of open) { const s = G.k === 'box' ? G.o : G; G.X = s.x; G.Y = s.y; } if (!W.yours || W.yours.won >= 0 || open.some(g => D(me, g) < D(me, W.yours) - 180)) W.yours = open.sort((a, b) => D(me, a) - D(me, b))[0];
    const yours = W.yours, T = s => this.modeMen(s).filter(m => !m.dead && m.ai && !m.ctrl && !m.ai.flee && !m.sentry && m !== me); for (const m of this.mechs) if (m.sentry && !m.dead && m.ai) this.wdPost(m, m.post, 240);
    for (const s of [1, 0]) {
      const L = T(s); if (!L.length || !open.length) continue;
      if (s && (W.wake === undefined || this.t < W.rest)) { for (const m of L) { if (m.post.won === 0 && open.length) m.post = open.find(g => !L.some(e => e !== m && e.post === g)) || open[0]; else if (m.post.won > 0 && open.length) m.post = open[0]; this.wdPost(m, m.post, 400); } continue; }
      const free = s || !lead, other = open.filter(g => g !== yours && !(s && g.k === 'gun')), near = (g, L) => Math.min(...L.map(m => D(m, g)));
      // The goal this side works on: kept until it is decided, so that nobody walks to and fro.
      let aim = W.last[s]; if (!aim || aim.won >= 0 || aim === yours && s && other.length) aim = free ? (other.length ? other : open.filter(g => !(s && g.k === 'gun')).length ? open.filter(g => !(s && g.k === 'gun')) : open).sort((a, b) => near(a, L) - near(b, L))[0] : yours; if (!free) aim = yours; W.last[s] = aim;
      for (const m of L) m.take = false; const c = box?.by, hold = m => m.ai.aim === aim ? -150 : 0, by = [...L].sort((a, b) => D(a, aim) + hold(a) - D(b, aim) - hold(b));
      by.forEach((m, i) => {
        const A = m.ai; A.order = null; if (c && box.side !== s && D(m, c) < (i ? 900 : 1500)) { A.order = c; return this.wdGo(m, [c.x, c.y], 140); } if (c === m) { m.take = true; return this.wdGo(m, [s ? MAPW - 40 : 40, m.y], 8); }
        if (!free) { // beside the player, outside the ring, or wherever the enemy is taking something
          const hot = open.find(g => g !== yours && (g.hold === 1 && g.k !== 'gun')); if (hot && (i || !this.wdAt(yours, 1, true).length)) return this.wdGo(m, this.wdSpot(hot, m.no), 75); if (c === me || yours.k === 'folk' && yours.st && D(me, yours) < 1e4) return this.wdGo(m, [me.x + 70, me.y + (m.no % 2 ? 60 : -60)], 190); const a = Math.atan2(yours.Y - me.y, yours.X - me.x); return this.wdGo(m, D(me, yours) < 520 ? this.wdEdge(yours, m.no) : [me.x + Math.cos(a) * 90, me.y + Math.sin(a) * 90 + (m.no % 2 ? 50 : -50)], 210);
        }
        A.aim = i ? null : aim; if (i === 1 && yours !== aim || L.length === 1 && s && yours?.p[0] > WD[yours.k].t * .25 && yours.hold === 0 && D(m, yours) < 800) return this.wdWork(m, yours, s, yours.k !== 'box'); if (i < 2 || L.length < 4 && i % 2 === 0) return this.wdWork(m, aim, s, i > 0); A.goal = null; A.run = 0; // the rest hunt
      });
    }
  },
  // Nobody stands still for good: whoever wants to walk and gets nowhere for six seconds takes the next step at random, through lava if it must.
  wdStuck() { for (const m of this.mechs) { const A = m.ai; if (!A || m.dead || m.owner) continue; const q = m.wq ||= [m.x, m.y, this.t]; if (Math.hypot(q[0] - m.x, q[1] - m.y) > 24 || m.down || m.dep || !A.mx && !A.my || A.tgt && !A.block && Math.hypot(A.tgt.x - m.x, A.tgt.y - m.y) < 420) { q[0] = m.x; q[1] = m.y; q[2] = this.t; } else if (this.t - q[2] > 6) { q[2] = this.t - 2; m.wadeT = this.t + 3.5; const d = m.side && [...this.near(m.x, m.y, 60)].find(o => o.p.door); if (d) this.raze(d, null); /* their own gate */ else if ((m.wn = (m.wn || 0) + 1) % 2 === 0) { const a = Math.random() * TAU; A.mx = Math.cos(a); A.my = Math.sin(a); A.path = []; A.think = 1.1; } } } },
  wdGo(m, q, run) { m.ai.goal = q; m.ai.run = m.ai.tgt && !m.ai.order && Math.hypot(m.ai.tgt.x - m.x, m.ai.tgt.y - m.y) > 480 ? Math.min(run, 60) : run; },
  wdEdge(G, i) { const L = G.spots.filter(q => Math.hypot(q[0] - G.x, q[1] - G.y) > 120); return L.length ? L[(i * 3) % L.length] : this.wdSpot(G, i); },
  // Guards: they fight what comes near and go back.
  wdPost(m, G, r) { this.wdGo(m, G.won < 0 || G.k === 'gun' ? this.wdSpot(G, m.no) : [m.x, m.y], r); },
  // What one pilot does for its side at a goal. help: only keeps the other side away.
  wdWork(m, G, s, help) {
    if (G.k === 'box') { if (G.by && G.side === s) return G.by === m ? this.wdGo(m, [s ? MAPW - 40 : 40, m.y], 8) : this.wdGo(m, [G.by.x + (s ? -70 : 70), G.by.y + 50], 150); m.take = !help; return this.wdGo(m, [G.o.x + (help ? 80 : 0), G.o.y + (help ? 60 : 0)], help ? 180 : 10); }
    if (G.k === 'folk' && G.st) { const f = this.folk.filter(f => f.sh && !f.out && f.n > 0).sort((a, b) => s ? Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y) : b.x - a.x)[0]; if (f) return this.wdGo(m, [f.x + (s ? 0 : 64), f.y + (s ? 0 : 20)], s ? 100 : 90); }
    this.wdGo(m, this.wdSpot(G, help ? m.no + 3 : m.no), help ? 200 : 62);
  },
  // ----- what is shown -----
  wdRows() {
    const W = this.wd, c = v => Math.floor(v), clock = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`; return W.G.map((G, i) => { const K = WD[G.k], n = `${i + 1} ${WD.name[G.k]}`, P = G.p; if (G.won >= 0) return [n + (G.gone ? ': down' : G.won ? ': theirs' : ': yours'), G.won ? -1 : 1]; const two = G.hold === 2 ? ', contested' : '';
      const s = G.k === 'board' ? G.hold === 1 && P[1] > 0 ? `: they have ${c(P[1])} of ${K.t}` : P[0] > 0 || two ? `: ${c(P[0])} of ${K.t}${two}` : '' : G.k === 'gun' ? G.hold === 0 || P[0] > 0 && !two ? `: ${c(P[0])} of ${K.t}` : two || `: theirs in ${clock(K.own - P[1])}` : G.k === 'box' ? G.by ? G.by === this.me ? ': take it home' : G.side ? ': they carry it' : ': on its way' : G.home ? '' : ': on the ground' : G.st ? `: ${G.out} of ${K.need} out` : G.hold === 1 && P[1] > 0 ? `: they have ${c(P[1])} of ${K.own}` : P[0] > 0 ? `: ${c(P[0])} of ${K.t}${two}` : two; return [n + s, 0]; });
  },
  wdPaint(x) {
    if (this.pic && !this.film) return; const W = this.wd, L = this.wd.lift, ring = (X, Y, r, c, a) => { const P = []; for (let i = 0; i < 44; i++) P.push([X + Math.cos(i / 44 * TAU) * r, Y + Math.sin(i / 44 * TAU) * r]); x.strokeStyle = eyed(c); x.globalAlpha = a; x.lineWidth = 2; x.beginPath(); this.outline(P).forEach((p, i) => i ? x.lineTo(p[0] | 0, p[1] | 0) : x.moveTo(p[0] | 0, p[1] | 0)); x.closePath(); x.stroke(); x.globalAlpha = 1; x.lineWidth = 1; }, R = this.wdRows();
    for (const [i, G] of W.G.entries()) {
      const o = G.k === 'box' ? G.o : G, h = G.hold, c = G.won >= 0 ? WD.col[G.won] : G.by ? WD.col[G.side] : h === 2 ? this.t * 4 & 1 ? '#ffffff' : '#f0c876' : h === 0 || h === 1 ? WD.col[h] : G.k === 'gun' ? WD.col[1] : '#f0c876'; if (G.k === 'box') { if (G.won < 0 && !G.by) ring(o.x, o.y, 34, c, .8); } else if (G.won < 0) { ring(G.x, G.y, WD.R, c, .8); ring(G.x, G.y, WD.R - 6, c, .28); } if (G.won >= 0 && (G.k === 'box' || G.gone)) continue;
      const [X, Y] = this.scr(o.x, o.y, (o.up || 0) + (G.k === 'box' ? 30 : G.o.p.h + 16)); if (X < -60 || Y < -20 || X > this.lw + 60 || Y > this.lh + 20 || this.fp && Math.hypot(G.x - this.cam.x, G.y - this.cam.y) > 900) continue; text(x, this.film ? R[i][0] : `${i + 1} ${WD.name[G.k]}`, X | 0, Y | 0, c, .5);
      const K = WD[G.k], f = G.won < 0 && G.k !== 'box' && !G.st ? G.hold === 1 && G.k !== 'gun' ? G.p[1] / (K.own || K.t) : G.p[0] / K.t : 0; if (f > 0) { x.fillStyle = '#0d0708'; x.fillRect((X | 0) - 17, (Y | 0) + 8, 34, 4); x.fillStyle = eyed(G.hold === 1 ? WD.col[1] : WD.col[0]); x.fillRect((X | 0) - 16, (Y | 0) + 9, 32 * Math.min(1, f) | 0, 2); }
    }
    // The carrier's edge, while you have the box or people are on the way.
    const E = W.G.find(G => G.won < 0 && (G.by && !G.side || G.k === 'folk' && G.st)); if (E) for (let y = 60; y < MAPH; y += 90) { const e = E.k === 'box' ? WD.box.edge : 46, p = this.scr(e, y, 0), q = this.scr(e, y + 46, 0); if (p[0] < -999 || q[0] < -999 || Math.max(p[1], q[1]) < 0 || Math.min(p[1], q[1]) > this.lh) continue; this.line(x, p[0], p[1], q[0], q[1], WD.col[0], 2); }
    // The drop ship over whoever it carries.
    if (L?.go) { const [X, Y] = this.scr(L.x, L.y, (this.me.hop || 0) + this.me.hgt / .72 + 34), [, b] = this.scr(L.x, L.y, (this.me.hop || 0) + this.me.hgt / .72); if (X > -99) { x.fillStyle = '#0d0708'; x.fillRect(X - 40 | 0, Y - 12 | 0, 80, 14); x.fillRect(X - 26 | 0, Y - 18 | 0, 52, 24); x.fillStyle = '#5a5d66'; x.fillRect(X - 38 | 0, Y - 10 | 0, 76, 6); x.fillRect(X - 24 | 0, Y - 16 | 0, 48, 16); x.fillStyle = '#33333c'; x.fillRect(X - 38 | 0, Y - 4 | 0, 76, 4); x.fillStyle = '#f0a030'; for (const d of [-36, 30]) x.fillRect(X + d | 0, Y + 1 | 0, 6, 2 + (this.t * 20 & 1)); this.line(x, X - 14, Y + 4, X - 8, b, '#a09888', 1); this.line(x, X + 14, Y + 4, X + 8, b, '#a09888', 1); } }
  },
  // The free place for a number nearest to where it belongs: along the edge, or further in where the edge is full. O what must stay uncovered.
  wdClear(a, b, W, H, O) {
    const hit = (x, y) => O.some(o => boxHit(o, [x - 8, y - 8, x + 8, y + 8])); if (!hit(a, b)) return [a, b]; for (const edge of [true, false]) { let q = null, s = 1e9; for (let y = 8; y <= H - 8; y += 4) for (let x = 8; x <= W - 8; x += 4) { if (edge && x > 8 && y > 8 && x < W - 11 && y < H - 11) continue; const d = Math.hypot(x - a, y - b); if (d < s && !hit(x, y)) { s = d; q = [x, y]; } } if (q && (!edge || s < 90)) return q; } return [a, b];
  },
  // Numbers at the edge of the screen and on the small map: where the open goals are.
  wdHud(x, W, H, r) {
    const small = W < 250, m = this.me; if (this.over) return; const h = this.hl, t = h.toast, T = this.toasts.slice(-h.fit).map(q => textW(q.s)), w = t ? Math.min(t[2] - t[0], Math.max(0, ...T) * h.tz) : 0, l = small && t ? (t[0] + t[2] - w) / 2 : t?.[0], O = [...h.O, ...h.box, ...h.cap ? [[h.cap.X, h.cap.Y, h.cap.X + h.cap.w, h.cap.Y + h.cap.n * h.cap.p]] : [], ...w ? [[l, t[1], l + w, t[1] + T.length * 9 * h.tz]] : []];
    for (const [i, G] of this.wd.G.entries()) {
      if (G.won >= 0 && (G.k === 'box' || G.gone)) continue; const o = G.k === 'box' ? G.o : G, c = G.won >= 0 ? WD.col[G.won] : G.by ? WD.col[G.side] : G.k === 'gun' && G.hold !== 0 || G.hold === 1 ? WD.col[1] : '#f0c876', u = W - 78 + o.x / MMK | 0, v = 6 + o.y / MMK | 0; if (!this.gone?.map) { x.fillStyle = '#0d0708'; x.fillRect(u - 3, v - 3, 7, 7); x.fillStyle = c; x.fillRect(u - 2, v - 2, 5, 5); } if (G.won >= 0 || G.by === m) continue;
      const P = this.scr(o.x, o.y, 28); let X = P[0] * r, Y = P[1] * r; if (P[0] < -999) { const [a, b] = this.eye ? [Math.cos(this.yaw), Math.sin(this.yaw)] : [1, 0], dx = o.x - this.cam.x, dy = o.y - this.cam.y; X = dx * a + dy * b > 0 ? W * 9 : -W * 9; Y = H * .55; } if (P[0] > 0 && P[0] < this.lw && P[1] > 0 && P[1] < this.lh) continue; const [a, b] = this.wdClear(clamp(X, 8, W - 8), clamp(Y, 8, H - 8), W, H, O); O.push([a - 6, b - 6, a + 6, b + 6]); x.fillStyle = '#0d0708'; x.fillRect(a - 6 | 0, b - 6 | 0, 12, 12); x.fillStyle = c; x.fillRect(a - 5 | 0, b - 5 | 0, 10, 10); text(x, String(i + 1), a - 2 | 0, b - 3 | 0, '#ffffff');
    }
  },
  // ----- replays -----
  wdState(nid) { const r = Math.round, W = this.wd, L = W.lift; return [W.G.map(G => [G.won, r(G.p[0] * 10), r(G.p[1] * 10), G.hold, G.gone ? 1 : 0, ...G.k === 'box' ? [r(G.o.x), r(G.o.y), G.by ? nid(G.by) : -1, G.side | 0, G.home ? 1 : 0] : G.k === 'folk' ? [G.st, G.out] : []]), L?.go ? [r(L.x), r(L.y)] : 0]; },
  wdTake(s, by) {
    const W = this.wd; if (!W || !Array.isArray(s)) return; s[0].forEach((q, i) => { const G = W.G[i]; G.won = q[0]; G.p = [q[1] / 10, q[2] / 10]; G.hold = q[3]; if (q[4]) { G.gone = true; this.wdDim(); } if (G.k === 'box') { Object.assign(G, { by: by.get(q[7]) || null, side: q[8], home: !!q[9] }); Object.assign(G.o, { x: q[5], y: q[6], up: G.by ? G.by.hgt / .72 * .92 : 0 }); } else if (G.k === 'folk') { G.st = q[5]; G.out = q[6]; G.o.v = G.won >= 0 ? G.won ? 2 : 1 : G.st; } else G.o.v = G.won < 0 ? 0 : G.k === 'gun' ? 1 - G.won : G.won + 1; }); W.lift = s[1] ? { go: 1, x: s[1][0], y: s[1][1] } : null;
  },
  // Between two pictures of a replay the box stays on its carrier.
  wdPose() { for (const G of this.wd.G) if (G.by) { G.o.x = G.by.x; G.o.y = G.by.y + G.by.r * .5; } },
});
