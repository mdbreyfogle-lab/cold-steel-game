// Cold Steel: Sublet, the tenth campaign. Your mech is shot dead with you inside; a Tenant moves in, and you share. Storyboard: https://claude.ai/artifact/CDig9bF9DgPTFVfKViWA8V. Ten missions, three endings (SUB_ENDS).
// S.sublet: st missions done, sc scenes seen, gave what it got each time it asked ('LA', 'RA', 'LT', 'RT', 'CT', or 'no'; in the order of ASKS), words bits of SUB_W it has taught you, end bits of the endings found.
// In battle B.sub: has (sections that are its own; 'LL' stands for both legs), sulk (you said no: nothing mends, and it borrows a room now and then), know (words), lend {c, t} the borrowed room.
// Its guns (subGuns) fire by themselves, a third faster, at whatever it dislikes in the arc of their side: enemies, and what the mission's hates(B) lists, after a warning (o.ugh 0 to 1). fire() refuses them to you (w.by lets its own shots through). w.own is the angle such a gun points at.
// box {s, t0, t} is a word over your head for a while (subShow), gauges beside the goal come from the mission's panel (campaign.js, missionHud).
// It speaks as 'Four Signs': subSay leaves the words you know in plain letters and turns the rest into its script.
const SUB_PREMISE = 'You were shot dead in your own machine. Four seconds later the lights came on. Somebody has moved in, and you two have to share.';
const ASKS = [1, 2, 4, 7], SUB_ROOMS = { LL: 'Legs', LA: 'Left arm', RA: 'Right arm', LT: 'Left shoulder', RT: 'Right shoulder', CT: 'Reactor' };
const SUB_GIFT = { LA: 'Two las-cannons.', RA: 'The autocannon.', LT: 'The missiles.', RT: 'The stubber.', CT: 'Cools half as fast again, but it likes the place warm.' };
// Words: append only, saves count them by place.
const SUB_W = ['SHINY', 'UGLY', 'KNOCK', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'NOT', 'LOOK', 'HUSH', 'LEGS', 'HEAT', 'HOME'];
// What the notebook keeps of a mission: its first word, and any other with an M, only once mission 7 is won.
const subKept = (L, i, win) => L.filter(w => !/M/.test(w) || win && i === 6);
const SUB_WHO = /^(Four Signs|\?)$/, subSay = (s, know) => String(s).toUpperCase().replace(/[A-Z]+/g, w => know?.has(w) ? w : rune(w));
const subStart = () => ({ st: 0, sc: 0, gave: [], words: 0, end: 0 }), subClean = v => { const o = subStart(), n = (x, a) => Number.isFinite(+x) ? clamp(+x | 0, 0, a) : 0; if (!v || typeof v !== 'object') return o; o.st = n(v.st, SUBLET.length); o.sc = n(v.sc, SUBLET.length); o.end = n(v.end, 7); o.words = n(v.words, (1 << SUB_W.length) - 1); if (o.st < 7) o.words &= ~(1 << SUB_W.indexOf('HOME')); if (Array.isArray(v.gave)) for (const g of v.gave.slice(0, ASKS.length)) { if (g !== 'no' && (!SUB_GIFT[g] || g === 'CT' && o.gave.length < 1 || o.gave.includes(g))) break; o.gave.push(g); } while (o.gave.length < ASKS.filter(i => i < o.st).length) o.gave.push('no'); return o; };
// What it lives in on mission i, whether it sulks there, and whether it is asking now (the number of the question, or -1).
const subHas = (c, i) => ['LL', ...c.gave.filter((g, k) => ASKS[k] <= i && g !== 'no')], subSulk = (c, i) => c.gave[ASKS.filter(a => a <= i).length - 1] === 'no', subDue = c => { const k = ASKS.indexOf(c.st); return k >= 0 && c.st < SUBLET.length && !c.gave[k] ? k : -1; };
const subOffer = c => Object.keys(SUB_GIFT).filter(k => !c.gave.includes(k) && (k !== 'CT' || subDue(c) > 0)), subKnow = c => new Set(SUB_W.filter((_, i) => c.words >> i & 1));
const subLo = () => { const lo = { ...stock('templar'), paint: 3 }; lo.items = { ...lo.items, RT: [{ id: 'stub', g: 1 }, { id: 'hs', g: 1 }] }; return lo; };
// Half-open arcs: where the gun of a section can look, seen from the torso.
const SUB_ARC = { LA: [-.95, 1.25], LT: [-.95, 1.25], RA: [.95, 1.25], RT: [.95, 1.25], CT: [0, .6], HD: [0, .6] };
const SUB_STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
// A picture of a word in its script, for the pages.
const subPic = (w, col = '#ffce6a') => { const s = rune(w), c = mkCanvas(textW(s) + 1, 6); text(c.getContext('2d'), s, 0, 0, col, 0, false); return c.toDataURL(); };

Object.assign(PROPS, {
  sublamp: { w: 9, d: 9, h: 50, hp: 1e5, hard: 9, rub: 'rust', draw(v) { G.box(0, 0, 0, 9, 9, 4, MAT.stone); G.tube([0, 0, 4], [0, 0, 40], 1.5, 1.2, MAT.dark, 6); G.box(0, 0, 40, 8, 8, 9, v ? MAT.gAmber : MAT.slate, 0, .8, .8); G.box(0, 0, 49, 9, 9, 2, MAT.dark); } },
  subfire: { w: 15, d: 15, h: 17, hp: 60, hard: 9, rub: 'rust', draw() { G.tube([0, 0, 0], [0, 0, 15], 6.5, 6.5, MAT.rust, 9); G.tube([0, 0, 15], [0, 0, 16], 5, 4, MAT.gAmber, 9); } },
  // Mission 9: a house that has gone, all but this.
  chimney: { w: 64, d: 56, h: 70, hp: 1e6, hard: 9, rub: 'stone', draw() { G.box(0, 0, 0, 62, 54, 9, MAT.stone, 'r'); G.box(0, -3, 9, 42, 36, 27, MAT.brick, 'b', .8, .8); G.box(0, 15, 9, 20, 6, 13, MAT.dark); G.box(0, -3, 36, 32, 28, 26, MAT.brick, 'b', .95, .95); G.box(0, -3, 62, 36, 32, 4, MAT.slate); for (const s of [-1, 1]) G.tube([s * 8, -3, 66], [s * 8, -3, 71], 4, 3.4, MAT.rust, 8); } },
  subdoor: { w: 96, d: 34, h: 66, hp: 1e6, hard: 9, rub: 'stone', draw() { for (const s of [-1, 1]) G.box(s * 38, 0, 0, 20, 34, 58, MAT.stone, 'r'); G.box(0, 0, 50, 96, 34, 14, MAT.stone, 'r'); G.box(0, -8, 0, 56, 6, 50, MAT.dark, 'p'); } },
});

Object.assign(Battle.prototype, {
  subSetup(x, y, a = -Math.PI / 2) {
    const m = this.me, C = this.cfg; this.sub = { has: new Set(C.rooms || ['LL']), sulk: !!C.sulk, know: new Set(C.know || []), new_: [], lend: null, lendT: 24, lines: 0 }; m.x = x; m.y = y; m.leg = m.torso = m.aimA = a; m.ten = this.sub.has.size + 2; m.key = ''; this.clearAt(x, y, 60); this.cam.x = x; this.cam.y = y;
  },
  subHolds(c) { const Z = this.sub; if (Z.both && !Z.busy) return false; /* every gun listens to both of you (mission 10) */ return Z.has.has(c === 'RL' ? 'LL' : c) || Z.lend?.c === c; },
  subLearn(w) { const Z = this.sub; if (Z.know.has(w)) return false; Z.know.add(w); Z.new_.push(w); this.toast('You know a word: ' + w.toLowerCase(), '#ffce6a'); Snd.play('ok'); return true; },
  // Every step after your own orders to the machine: its legs, its guns, its housekeeping.
  subTick(m, dt) {
    const Z = this.sub, M = this.cfg.mission; if (Z.off || m.dead) return; M.legs?.(this, m, dt); if (this.over || M.away) return; Z.busy = true; // away: it is out, in a machine of its own
    if (Z.sulk) { m.ix *= .82; m.iy *= .82; if ((Z.lendT -= dt) < 0) { if (Z.lend) { Z.lend = null; Z.lendT = $rand(16, 24); this.toast('You have your gun back', '#a8f0c8'); } else { const L = ['LA', 'RA', 'LT', 'RT'].filter(c => !Z.has.has(c) && m.str[c] > 0); if (L.length) { Z.lend = { c: pick(L) }; this.toast(`It borrows your ${SUB_ROOMS[Z.lend.c].toLowerCase()}`, '#ffce6a'); Snd.play('knock'); } Z.lendT = 13; } } }
    else if (!Z.both) for (const c of COMPS) if (this.subHolds(c) && m.str[c] > 0) { m.str[c] = Math.min(Math.max(m.str[c], m.stx[c] * .8), m.str[c] + m.stx[c] * .008 * dt); m.arn[c] = Math.min(Math.max(m.arn[c], m.arx[c] * .7), m.arn[c] + m.arx[c] * .008 * dt); }
    if (Z.has.has('CT')) m.heat = Math.max(Math.min(m.heat, m.st.cap * .35), m.heat - m.st.diss * .5 * dt); this.subGuns(m, dt); Z.busy = false;
  },
  subGuns(m, dt) {
    const Z = this.sub, H = (this.cfg.mission.hates?.(this) || []).filter(o => !o.dead && !(o.hp <= 0)), aim = new Map(), seen = new Set();
    for (const c of ['LA', 'RA', 'LT', 'RT', 'HD']) {
      if (!this.subHolds(c)) { for (const w of m.w) if (w.comp === c) w.own = null; continue; } const W = m.w.filter(w => w.comp === c && m.str[c] > 0); if (!W.length) continue; const R = Math.max(...W.map(w => w.d.rng)) * m.st.rng * .92, [mid, half] = SUB_ARC[c]; let b = null, s = 1e9;
      const look = (o, k) => { const D = Math.hypot(o.x - m.x, o.y - m.y); if (D > R + (o.r || 0) || D * k > s || Math.abs(angDiff(Math.atan2(o.y - m.y, o.x - m.x), m.torso + mid)) > half) return; const q = this.los(m.x, m.y, o.x, o.y, true); if (q && q !== o) return; s = D * k; b = o; };
      for (const e of this.mechs) if (e.side && !e.ugly && !e.dead && e.vis && !(e.ai?.passive && !e.met)) look(e, 1); for (const o of H) look(o, .8); aim.set(c, b); if (b) seen.add(b);
    }
    for (const o of H) { const on = seen.has(o); o.ugh = clamp((o.ugh || 0) + (on ? dt / 1.5 : -dt * .7), 0, 1); if (on && !o.said) { o.said = true; Snd.play('warn', .5); this.say('Four Signs', pick(['Ugly.', 'Ugly. Ugly thing.', 'So ugly.'])); } if (o.ugly) o.side = on && o.ugh >= 1 ? 1 : 0; }
    for (const [c, o] of aim) for (const w of m.w) if (w.comp === c) { if (!o) { w.own = null; continue; } w.own = Math.atan2(o.y - m.y, o.x - m.x); if (H.includes(o) && o.ugh < 1 || m.heat > m.st.cap * .7 || w.cd > 0) continue; w.by = true; if (this.fire(m, w) !== false) w.cd *= .75; w.by = false; if (H.includes(o)) this.subLearn('UGLY'); }
  },
  // Its marks over the field: the arc of its guns on the ground, and a mark growing over what it is about to shoot.
  subPaint(x) {
    const Z = this.sub, m = this.me; if (Z.off || this.pic) return; const H = this.cfg.mission.hates?.(this) || [];
    if ((H.length || this.cfg.mission.arcs?.(this)) && !m.dead) this.subArcs(x); if (Z.box?.t > this.t && !m.dead) this.subBox(x, Z.box.s, this.t - Z.box.t0 < .4);
    for (const o of H) if (o.ugh > .02 && !o.dead && !(o.hp <= 0)) { const p = this.scr(o.x, o.y, (o.hgt || o.p?.h || 30) + 10); if (p[0] < -99) continue; x.fillStyle = '#0d0708'; x.fillRect(p[0] - 14 | 0, p[1] | 0, 28, 5); x.fillStyle = o.ugh >= 1 ? '#e8553a' : '#ffce6a'; x.fillRect(p[0] - 13 | 0, p[1] + 1 | 0, 26 * o.ugh | 0, 3); }
  },
  // Where the guns of its rooms reach, as dots on the ground.
  subArcs(x) {
    const m = this.me; for (const c of ['LA', 'RA', 'LT', 'RT']) if (this.subHolds(c) && m.w.some(w => w.comp === c && m.str[c] > 0)) { const [mid, half] = SUB_ARC[c], R = Math.min(Math.max(...m.w.filter(w => w.comp === c).map(w => w.d.rng)) * m.st.rng * .92, this.cfg.mission.reach || 1e9); x.fillStyle = '#ffce6a'; x.globalAlpha = .55; for (const e of [-half, half]) for (let d = 34; d < R; d += 9) { const a = m.torso + mid + e, p = this.scr(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d, 0); if (p[0] > -99) x.fillRect(p[0] | 0, p[1] | 0, 2, 2); } for (let i = 0; i <= 26; i++) { const a = m.torso + mid + half * (i / 13 - 1), p = this.scr(m.x + Math.cos(a) * R, m.y + Math.sin(a) * R, 0); if (p[0] > -99) x.fillRect(p[0] | 0, p[1] | 0, 2, 2); } x.globalAlpha = 1; }
  },
  // Its words in a box over your head, one line for each sentence; hot while it is new.
  subBox(x, s, hot) { const m = this.me, p = this.fp ? [this.lw / 2, this.subSeat(.2)] : this.scr(m.x, m.y, m.hgt + 16), L = (s || '...').split('. '); L.forEach((s, n) => { const t = s === '...' ? s : subSay(s, this.sub.know), w = textW(t) + 9, Z = p[1] - 10 - (L.length - 1 - n) * 12 | 0; x.fillStyle = '#1a0d10e0'; x.fillRect(p[0] - w / 2 | 0, Z - 3, w, 11); text(x, t, p[0] | 0, Z, hot ? '#fff6c8' : '#ffce6a', .5); }); },
  // First person: how high words stand, on an upright phone below the radio box; and how wide the frame of the cockpit is.
  subSeat(f, up = .48) { return this.lh * (this.lh > this.lw ? up : f); },
  subRim() { return this.fp ? Math.max(8, this.lw * (this.lh > this.lw ? .12 : .17)) | 0 : 8; },
  // Its words mean the map. Where the view is turned, the ground says which way is which.
  subWays(x) { if (!this.fp && !(this.v3 && Math.abs(Math.sin(this.yaw / 2)) > .12)) return; const m = this.me, [u, v] = this.face(0, -1); for (const k in SUB_D) { const [a, b, s] = SUB_D[k]; if (this.fp && a * u + b * v < .3) continue; const p = this.subEdge(m.x + a * 120, m.y + b * 120); this.subTag(x, 'Map ' + s.toLowerCase(), p[0], p[1] + 8, '#a9d4ee'); } },
  // Where a thing is on the screen, or the place at the edge that points to it: [x, y, off].
  subEdge(X, Y, z = 0) {
    const p = this.scr(X, Y, z), W = this.lw, H = this.lh, e = this.subRim(), t = H * (H > W ? .46 : .24), b = H * .75; if (p[0] > e && p[0] < W - e && p[1] > 8 && p[1] < H - 8) return [p[0] | 0, p[1] | 0, false]; const m = this.me, dx = X - m.x, dy = Y - m.y, [a, c] = this.face(1, 0), [u, v] = this.face(0, 1), sx = dx * a + dy * c, sy = dx * u + dy * v, q = Math.min((W / 2 - 8 - e) / (Math.abs(sx) || 1), (sy < 0 ? H / 2 - t : b - H / 2) / (Math.abs(sy) || 1)); return [W / 2 + sx * q | 0, H / 2 + sy * q | 0, true];
  },
  // A word with a little sign in front of it.
  subTag(x, s, X, Y, c) { const w = textW(s) + 6, e = this.fp ? this.subRim() - 6 : 2; X = clamp(X, w / 2 + e, this.lw - w / 2 - e); x.fillStyle = '#0d0708c0'; x.fillRect(X - w / 2 | 0, Y - 2 | 0, w, 10); text(x, s, X | 0, Y | 0, c, .5); },
  subShow(s, sec) { const Z = this.sub; if (Z.box?.s !== s || Z.box.t < this.t) Z.box = { s, t0: this.t, t: 0 }; Z.box.t = this.t + sec; },
  subGlow(x, X, Y, z, r, a = .3, c = '#ffb648') { const p = this.scr(X, Y, z), q = (this.fp ? r * clamp(Math.abs(this.scr(X, Y, z + 20)[1] - p[1]) / 20, 0, 1.6) : r) | 0; /* from the seat, far lights are small */ if (q < 2) return; if (p[0] < -q || p[1] < -q || p[0] > this.lw + q || p[1] > this.lh + q) return; x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.drawImage(puff(c, q), p[0] - q | 0, p[1] - q | 0, q * 2, q * 2); x.restore(); },
  subNight(x, c) { x.fillStyle = c; x.fillRect(0, 0, this.lw, this.lh); const m = this.me; if (!m.dead) this.subGlow(x, m.x, m.y, m.hgt * .6, m.r * 1.8, .25); },
});
// Your machine gets up again where it fell, with somebody in it. keep: the others are still there.
function subRise(B, keep) {
  const o = B.me, w = B.wrecks.find(w => w.m === o), m = new Mech(o.ch, B.cfg.lo, 0, o.x, o.y, o.pal, null); m.player = true; m.name = o.name; m.met = true; m.leg = o.leg; m.torso = m.aimA = o.torso; m.crouch = 5; for (const c of COMPS) { m.arn[c] *= .35; m.str[c] *= .7; } if (w) B.wrecks.splice(B.wrecks.indexOf(w), 1); B.mechs = B.mechs.filter(e => e !== o && (keep || !e.side)); B.mechs.push(m); B.me = m; B.ride0 = m; B.tune(m); m.ten = 3; m.safe = B.t + 3; return m;
}
// Its legs take you to a thing by themselves.
function subWalk(B, m, dt, o) { const Z = B.sub; if (!Z.way || (Z.wayT -= dt) < 0) { Z.way = B.path(m, o.x, o.y); Z.wayT = 1.4; } while (Z.way.length && Math.hypot(Z.way[0][0] - m.x, Z.way[0][1] - m.y) < 26) Z.way.shift(); const q = Z.way[0] || [o.x, o.y], a = Math.atan2(q[1] - m.y, q[0] - m.x); m.ix = Math.cos(a) * .85; m.iy = Math.sin(a) * .85; }
// ----- mission 1: lamps -----
const SUB_LAMPS = [[430, 1010], [300, 800], [620, 860], [520, 590], [800, 660], [330, 420], [700, 400], [985, 525], [960, 820], [1230, 620], [1180, 330], [1420, 460], [1500, 720], [1560, 300]], SUB_CAMPS = [[640, 700, ['whippet', 'rifles']], [1080, 640, ['jackal', 'rifles']], [1370, 620, ['jackal', 'whippet']]];
// late: nobody has to stand in missions 1 and 4 for ever, seconds.
const SUB_LATE = 540, SUB_BURN = 12, subLit = B => [...B.lamps_.filter(o => o.v), ...B.fires_.filter(o => o.hp > 0)];
// The lamp your finger is on: nearest the line of aim. The label and the button both ask here.
function subAim(B, L = B.lamps_) {
  const m = B.me; return L.filter(o => { const D = Math.hypot(o.x - m.x, o.y - m.y); return D < 340 && Math.abs(angDiff(Math.atan2(o.y - m.y, o.x - m.x), m.aimA)) < Math.max(.3, Math.atan2(26, D)); }).sort((a, b) => Math.abs(angDiff(Math.atan2(a.y - m.y, a.x - m.x), m.aimA)) - Math.abs(angDiff(Math.atan2(b.y - m.y, b.x - m.x), m.aimA)))[0];
}
function subUse(B) {
  const Z = B.sub; if (Z.off || B.t < (Z.useT || 0)) return; const o = subAim(B); if (!o) { B.toast('Point at a lamp nearby', '#f0c876'); return Snd.play('ui', .4); }
  Z.useT = B.t + .6; subLamp(B, o, !o.v); if (o.v) Z.mine = o; Snd.play('ok');
}
function subLamp(B, o, on) { o.v = on ? 1 : 0; B.flash(o.x, o.y, on ? 30 : 12, '#ffd080'); if (!on) B.burst(o.x, o.y, 6, '#f0c060', 50, 50, 42); }
// ----- mission 4: the field -----
const SUB_CELL = 128, SUB_COLS = 14, SUB_ROWS = 9, SUB_TOP = 120, SUB_D = { r: [1, 0, 'RIGHT'], l: [-1, 0, 'LEFT'], u: [0, -1, 'UP'], d: [0, 1, 'DOWN'] };
// One way through: it never touches itself, so that the next step is always one word. At least one step back to the left.
function subWay(rnd = Math.random) {
  for (; ;) {
    let x = 0, y = 4; const P = [[0, 4]], S = new Set(['0,4']), W = []; while (x < SUB_COLS - 1 && P.length < 44) { const C = Object.entries(SUB_D).filter(([k, [a, b]]) => { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || Y >= SUB_ROWS || S.has(X + ',' + Y)) return false; return Object.values(SUB_D).every(([i, j]) => X + i === x && Y + j === y || !S.has((X + i) + ',' + (Y + j))); }); if (!C.length) break; const w = C.map(([k]) => ({ r: W.at(-1) === 'r' && W.at(-2) === 'r' ? .15 : .5, l: P.length > 4 ? .6 : 0, u: .5, d: .5 })[k] + (W.at(-1) === k && k !== 'r' ? .25 : 0)); let q = rnd() * sum(w), i = 0; while (i < w.length - 1 && (q -= w[i]) > 0) i++; const k = C[i][0]; x += SUB_D[k][0]; y += SUB_D[k][1]; W.push(k); P.push([x, y]); S.add(x + ',' + y); }
    if (x === SUB_COLS - 1 && P.length >= 26 && P.length <= 34 && W.slice(0, 16).includes('l') && W.slice(0, 12).includes('u') && W.slice(0, 12).includes('d')) return P;
  }
}
// The strips above and below the pegs are rows -1 and SUB_ROWS: mines, every one of them.
const subAt = (x, y) => [clamp(x / SUB_CELL | 0, 0, SUB_COLS - 1), clamp(Math.floor((y - SUB_TOP) / SUB_CELL), -1, SUB_ROWS)], subMid = ([i, j]) => [i * SUB_CELL + SUB_CELL / 2, SUB_TOP + j * SUB_CELL + SUB_CELL / 2];
// The next squares from a square, over ground that is known to be safe.
function subNext(B, i, j) {
  const G = B.mine4, E = SUB_COLS - 1, Q = [[i, j]], F = { [i + ',' + j]: null }; while (Q.length) { const [a, b] = Q.shift(); if (a === E) { const o = []; for (let k = a + ',' + b; F[k]; k = F[k][0]) o.unshift(F[k][1]); return o; } for (const k in SUB_D) { const X = a + SUB_D[k][0], Y = b + SUB_D[k][1], K = X + ',' + Y; if (K in F || !G.safe.has(K)) continue; F[K] = [a + ',' + b, k]; Q.push([X, Y]); } } return [];
}
// What it says on a square: one word at first, later two steps at once, or only where not to go.
function subWord(B, i, j) {
  const G = B.mine4, k = G.way.findIndex(p => p[0] === i && p[1] === j), N = subNext(B, i, j); if (!N.length) return { s: 'HOME', n: [] }; const from = G.last && Math.abs(G.last[0] - i) + Math.abs(G.last[1] - j) === 1 ? G.last.join() : '';
  if (k >= 13 && (k - 13) % 3 === 0 && N.length > 1 && from) { const no = Object.entries(SUB_D).filter(([d, [a, b]]) => d !== N[0] && i + a >= 0 && j + b >= 0 && j + b < SUB_ROWS && (i + a) + ',' + (j + b) !== from && !G.safe.has((i + a) + ',' + (j + b))); if (no.length) return { s: no.map(([, q]) => 'NOT ' + q[2]).join('. '), n: [N[0]], not: 1 }; }
  if (k >= 9 && k % 3 === 2 && N.length > 1) return { s: SUB_D[N[0]][2] + ' ' + SUB_D[N[1]][2], n: N.slice(0, 2) }; return { s: SUB_D[N[0]][2], n: [N[0]], one: 1 };
}
// Where a foot is: how far it is from the nearest safe square, and whether it touches one with a mine.
function subFoot(G, x, y) { const [i, j] = subAt(x, y); let far = 1e9, edge = false; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { if (a < 0 || a >= SUB_COLS || b < -1 || b > SUB_ROWS) continue; const [X, Y] = subMid([a, b]), d = Math.hypot(Math.max(0, Math.abs(x - X) - SUB_CELL / 2), Math.max(0, Math.abs(y - Y) - SUB_CELL / 2)); if (G.safe.has(a + ',' + b)) far = Math.min(far, d); else if (d < SUB_LINE.by) edge = true; } return [far, edge]; }
// A mine goes off `deep` px from the last safe square, or after `walk` px along a line beside one: a corner may be cut, a line is no path.
const SUB_LINE = { deep: 12, walk: 42, by: 3 };
function subStep(B, e) {
  const G = B.mine4, [i, j] = subAt(e.x, e.y), K = i + ',' + j, [far, edge] = subFoot(G, e.x, e.y), p = e.foot4 || [e.x, e.y], n = edge ? (e.edge4 || 0) + Math.hypot(e.x - p[0], e.y - p[1]) : 0; if (e.player && n && !e.edge4) Snd.play('no', .5); e.foot4 = [e.x, e.y]; e.edge4 = n; if (far <= SUB_LINE.deep && n <= SUB_LINE.walk) return false;
  let at = [i, j]; if (G.safe.has(K)) { let s = 1e9; for (const [a, b] of Object.values(SUB_D)) { const q = [i + a, j + b], [X, Y] = subMid(q), d = Math.hypot(X - e.x, Y - e.y); if (q[0] >= 0 && q[0] < SUB_COLS && q[1] >= -1 && q[1] <= SUB_ROWS && !G.safe.has(q.join()) && d < s) { s = d; at = q; } } } e.edge4 = 0; subMine(B, e, ...at); return true;
}
// From a hole that touches no known square, the ones on the shortest way back count as known too, so there is always a word to follow.
function subJoin(B, i, j) {
  const G = B.mine4, Q = [[i, j]], F = { [i + ',' + j]: null }; if (subNext(B, i, j).length) return; while (Q.length) { const [a, b] = Q.shift(), K = a + ',' + b; if (F[K] && G.safe.has(K) && (a === SUB_COLS - 1 || subNext(B, a, b).length)) { for (let k = F[K]; k; k = F[k]) G.safe.add(k); return; } for (const [u, v] of Object.values(SUB_D)) { const X = a + u, Y = b + v, k = X + ',' + Y; if (k in F || X < 0 || X >= SUB_COLS || Y < -1 || Y > SUB_ROWS) continue; F[k] = K; Q.push([X, Y]); } }
}
function subMine(B, e, i, j) { const G = B.mine4, [X, Y] = subMid([i, j]); G.safe.add(i + ',' + j); G.hit.add(i + ',' + j); B.boom(e.x, e.y, 52); B.shake = 12; Snd.play('boom'); B.scorch(X, Y, 30); const a = Math.random() < .5 ? 'LL' : 'RL', k = e.player ? 1 : 1.7; for (const [c, d] of [[a, 20], ['CT', 22], [pick(['LA', 'RA', 'LT', 'RT']), 14]]) if (!e.dead) B.wound(e, d * k, 0, 0, e.x, e.y, null, true, e.str[c] > 0 ? c : 'CT'); }

// ----- mission 5: the field that looks -----
// walk and rest: how fast the pulse climbs and falls a second. at: how far it is heard, px for each beat over 50. front: px a second. wake: seconds a wreck stays awake. see: how near it sees you move. gap: seconds from one look to the next, with fewer than two hosts done and after. dawn: the end, or a player who stands still would stand for good.
const SUB_N = { walk: 9, rest: 12, hold: 30, at: 2.4, front: 280, wake: 4, see: 260, moved: .6, heard: 1.1, sit: 5, calm: 260, strikes: 4, gate: 6, gap: [12, 10], dawn: 360 }, SUB_HOSTS = [[500, 360], [760, 1010], [1130, 400], [1420, 900]], SUB_GATE = [1710, 672];
const subReach = B => (30 + (B.nb5.P - 50) * SUB_N.at) * .86 ** (B.sub.has.size - 1);
// Dots in a ring on the ground.
function subRing(B, x, X, Y, r, gap = 9, s = 2) { const n = clamp(r * TAU / gap | 0, 12, 420); for (let i = 0; i < n; i++) { const a = i / n * TAU, U = X + Math.cos(a) * r, V = Y + Math.sin(a) * r; if (U < 0 || V < 0 || U > MAPW || V > MAPH) continue; const p = B.scr(U, V, 0); if (p[0] > -9 && p[1] > -9 && p[0] < B.lw + 9 && p[1] < B.lh + 9) x.fillRect(p[0] | 0, p[1] | 0, s, s); } }
// A named bar beside the goal, with a tick where it matters.
function subBar(x, X, Y, n, f, col, at) { text(x, n, X, Y, '#d8ccb0'); const L = X + 30; x.fillStyle = '#0d0708'; x.fillRect(L, Y - 1, 64, 7); x.fillStyle = '#3a302c'; x.fillRect(L + 1, Y, 62, 5); x.fillStyle = col; x.fillRect(L + 1, Y, 62 * clamp(f, 0, 1) | 0, 5); if (at) { x.fillStyle = '#fff6c8'; x.fillRect(L + 1 + 62 * at | 0, Y - 2, 1, 9); } }
// ----- mission 6: whose hands -----
const SUB_HAND = { LEGS: ['LL'], LEFT: ['LA', 'LT'], RIGHT: ['RA', 'RT'], HEAT: ['CT'] }, SUB_M = { phase: 40, warn: 7, sulk: 4, late: 10, house: 500, walk: 110, near: 300, shells: .35 };
const SUB_SIEGE = [[['jackal', 'rifles'], ['east']], [['whippet', 'rifles', 'jackal'], ['north']], [['harrow', 'rifles', 'jackal'], ['west']], [['whippet', 'jackal', 'rifles', 'harrow'], ['south']], [['jackal', 'whippet', 'harrow', 'rifles'], ['east', 'west']], [['bastion', 'whippet', 'jackal', 'rifles'], ['north', 'south']]], SUB_DIR = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] };
// What it wants next: two things at once, one if you never gave it a room. Never the same again, and both sides at most once.
function subNextHand(Z, two, rnd = Math.random) { const A = Object.keys(SUB_HAND), was = Z.held.join(' '), all = two ? A.flatMap((a, i) => A.slice(i + 1).map(b => [a, b])) : A.map(a => [a]), fix = (two ? [['LEFT', 'HEAT'], ['LEGS', 'RIGHT']] : [['LEFT'], ['LEGS'], ['HEAT'], ['RIGHT']])[Z.i]; if (fix) return fix; const L = all.filter(q => q.join(' ') !== was && !(q.join(' ') === 'LEFT RIGHT' && Z.both)); return L[rnd() * L.length | 0]; }
// ----- mission 7: the company -----
// dmg, more: what they do to you, and how much more for every room with guns that you kept, because your own guns sit them down so much faster.
const SUB_CREW = [['Nettle', 'jackal'], ['Sedge', 'templar'], ['Birch', 'harrow'], ['Larch', 'penitent'], ['Corbin', 'bastion']], SUB_COME = [[5, [0]], [45, [1, 2]], [100, [3, 4]]], SUB_F = { mark: 14, pause: 7, sulk: 10, argue: 2.5, its: .5, core: 2, low: .35, shells: .25, dmg: .315, more: .055, end: 330 };
const subCore = e => (e.arn.CT + e.str.CT) / (e.arx.CT + e.stx.CT), subTalk = B => subAim(B, B.pal7.f.filter(f => !f.arg).map(f => f.e))?.f7;
// Your shots take the weaker leg and never both; its shots go for the reactor, unless you have told it DOWN. Nobody else hurts them.
function subHits(B) {
  const strike = B.strike, wound = B.wound; B.strike = function (e, dmg, ux, uy, px, py, src, quiet, k, D) { this.by7 = src === this.me ? D ? src.w.find(w => w.d === D)?.comp : 'LA' : ''; const q = strike.call(this, e, dmg, ux, uy, px, py, src, quiet, k, D); this.by7 = ''; return q; };
  B.wound = function (e, dmg, ux, uy, px, py, src, quiet, at) {
    const f = e.f7; if (!f) return wound.call(this, e, dmg, ux, uy, px, py, src, quiet, at); const no = () => { this.luck = ''; this.ap = 0; this.carry = false; }; if (this.carry || src !== this.me || f.arg) return no();
    const its = this.subHolds(this.area ? 'LT' : this.by7 || 'LA'); if (its && !(f.mark > this.t)) return wound.call(this, e, dmg * SUB_F.its, ux, uy, px, py, src, quiet, 'CT'); if (f.sit) return no();
    const left = c => e.arn[c] + e.str[c], c = left('LL') <= left('RL') ? 'LL' : 'RL'; wound.call(this, e, dmg, ux, uy, px, py, src, quiet, c); if (e.str[c] <= 0 && !e.dead) { f.sit = this.t; f.mark = 0; this.toast(f.n + ' sits down', '#a8f0c8'); Snd.play('down', .7); if (f.n === 'Corbin') this.say('Corbin', 'It could have had me.'); }
  };
}

// ----- mission 8: separate beds -----
// y: the wall between you two. lit: as far as you may be from each other, px. dark: seconds without it, fill: how fast they come back. tol: how near his doorway somebody has to stand. gap: where the wall is open at the end, half: half a doorway.
const SUB_B = { y: 672, lit: 300, dark: 12, fill: 2, tol: 38, half: 55, gap: 1690, meet: 60, near: 130, hold: 3, loud: 2, late: .1, end: 400, hull: 1.5, leg: .3, shelf: 145 }, SUB_DOORS = [[420, 90, 90], [800, 80, 200], [1180, 415, 415], [1560, 90, 350]];
// Where somebody has to stand for door i: yours (south) and its (north).
const subSpot = (i, north) => { const [X, a, b] = SUB_DOORS[i]; return { x: X - 32, y: SUB_B.y + (north ? -b : a) }; };
// Who stands at his doorway: marks, gauges and the button ask here.
function bedAt(B) { const Z = B.bed8, n = (o, q) => Math.hypot(o.x - q.x, o.y - q.y) < SUB_B.tol; return Z.i >= SUB_DOORS.length ? { me: false, it: false } : { me: n(B.me, subSpot(Z.i)), it: n(Z.it, subSpot(Z.i, true)) }; }
// How many px too far out (or too near, below zero) it would stand if you went to your door now.
const bedOff = B => { const Z = B.bed8, [, a, b] = SUB_DOORS[Z.i]; return Math.round((SUB_B.y - Z.it.y) - (B.me.y - SUB_B.y) - (b - a)); };
// A wall of bricks, or a door of plates, from one end to the other.
function subWall(B, x, y, X, Y, door) { const h = y === Y, L = h ? X - x : Y - y, n = Math.max(1, Math.round(L / 64)), s = L / n, o = []; for (let i = 0; i < n; i++) { const q = B.put((door ? 'bulk' : 'brick') + (h ? 'h' : 'v'), h ? x + s * (i + .5) : x, h ? y : y + s * (i + .5)); B.idx(q, false); if (h) q.w = s; else q.d = s; B.idx(q, true); /* under its real size, or an opened door leaves something behind */ q.keep = true; o.push(q); } return o; }
// A little house, its sign on your side of the wall.
function subHouse(x, X, Y, c) { X |= 0; Y |= 0; x.fillStyle = '#0d0708'; x.fillRect(X - 7, Y - 5, 15, 13); x.fillStyle = c; for (let i = 0; i < 5; i++) x.fillRect(X - 1 - i, Y - 9 + i, 3 + i * 2, 1); x.fillRect(X - 5, Y - 4, 11, 10); x.fillStyle = '#1a0d10'; x.fillRect(X - 3, Y - 2, 3, 3); x.fillRect(X + 2, Y - 2, 2, 8); }
// ----- mission 9: the street -----
// pace: px a second. warn, out, last: seconds of a thread. pull: px a second. cut: seconds on a stone, by: how near you have to be to that stone. cold: seconds after. hurt: damage that puts a window out. near: inside this a thread runs twice as fast. fire, dmg: a house with a room of yours.
const SUB_T = { hush: 9, pace: 36, gap: 90, warn: 2.5, out: 12, last: 23, pull: 18, cut: .7, by: 115, cold: 16, hurt: 60, near: 290, wait: 6, peace: 4, second: 4, fire: 2, reach: 300, dmg: 4, warm: 2, end: 400 };
const SUB_STONES = [330, 672, 1014].flatMap((y, j) => [420, 896, 1372].map(x => [x + (j === 1 ? 60 : 0), y])), SUB_HAUL = { LL: 'LEGS', RL: 'LEGS', LA: 'LEFT', LT: 'LEFT', RA: 'RIGHT', RT: 'RIGHT', CT: 'HEAT' }, SUB_PART = { LL: 'left leg', RL: 'right leg', LA: 'left arm', LT: 'left shoulder', RA: 'right arm', RT: 'right shoulder', CT: 'reactor' };
// The way of the street: round the edge, s px along it.
function subRound(s) { const x = 74, y = 96, W = MAPW - 148, H = MAPH - 170, P = 2 * (W + H); s = (s % P + P) % P; return s < W ? [x + s, y, 0] : (s -= W) < H ? [x + W, y + s, Math.PI / 2] : (s -= H) < W ? [x + W - s, y + H, Math.PI] : [x, y + H - (s - W), -Math.PI / 2]; }
// The stone a thread to (bx, by) lies on. It comes from high up, so only one close to you touches it; warm: only one that still cuts.
function subCross(B, ax, ay, bx, by, warm) { let b = null, s = 1e9; for (const o of B.st9.stones) { if (warm && o.cold > 0 || Math.hypot(o.x - bx, o.y - by) > SUB_T.by) continue; let a = 0, z = 1; for (const [p, d, lo, hi] of [[ax, bx - ax, o.x - o.w / 2, o.x + o.w / 2], [ay, by - ay, o.y - o.d / 2, o.y + o.d / 2]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { z = -1; break; } continue; } const u = (lo - p) / d, v = (hi - p) / d; a = Math.max(a, Math.min(u, v)); z = Math.min(z, Math.max(u, v)); } if (a <= z) { const D = Math.hypot(o.x - bx, o.y - by); if (D < s) { s = D; b = o; } } } return b; }
// The two nearest stones that still cut: they are marked while a thread is out.
const subNear = B => { const m = B.me, D = o => Math.hypot(o.x - m.x, o.y - m.y); return B.st9.stones.filter(o => !(o.cold > 0)).sort((a, b) => D(a) - D(b)).slice(0, 2); };
// What a thread can still want: what it lives in, whole, and not on another thread.
const subWants = B => { const m = B.me, Z = B.st9, t = Z.th.map(q => q.c); return [...B.sub.has].flatMap(c => c === 'LL' ? ['LL', 'RL'] : [c]).filter(c => m.str[c] > 0 && !Z.held[c] && !t.includes(c)); };
const subLit9 = B => sum(B.st9.h.map(h => h.w[0] + h.w[1]));

// ----- mission 10: notice -----
// near: a volley starts within this many px of them. r: the ring, mid: its middle. show, late: seconds from the word (or without one) to the ground. aim: to the shots, load: seconds they kneel after. every: between two words. dmg: reactor, arm or shoulder, leg. open, shut: how much your hits count while they load and otherwise. hp: of the two and of the Sergeant. pick: seconds without a press, quiet: seconds without an answer. yours: how long it fights alone.
const SUB_V = { near: 420, r: 240, mid: 45, show: .8, late: 1.2, aim: 2.4, load: 6, every: 10, dmg: [17, 13, 9], open: 2.5, shut: 1 / 3, hp: [2.1, 2.05], pick: 4, quiet: 45, yours: 40, ap: 1, soft: .75, back: .6, mend: .4, end: 420 }, SUB_SIDE = { r: 'RIGHT', l: 'LEFT', u: 'UP', d: 'DOWN' };
// Which quarter of the ring a place lies in, and whether a volley hits there: the ground, the shots and the tests all ask here.
const subSide = (x, y) => Math.abs(x) > Math.abs(y) ? x > 0 ? 'r' : 'l' : y > 0 ? 'd' : 'u', subHot = (v, x, y) => v.kind === 'look' ? Math.hypot(x, y) >= SUB_V.mid : Math.hypot(x, y) < SUB_V.mid || !v.free.includes(subSide(x, y));
// Can your machine walk that way, from where it stands?
function subOpen(B, k) { const m = B.me, [a, b] = SUB_D[k]; for (let d = 12; d <= 104; d += 8) { const X = m.x + a * d, Y = m.y + b * d; if (X < m.r + 4 || Y < m.r + 18 || X > MAPW - m.r - 4 || Y > MAPH - m.r - 4) return false; for (const o of B.near(X, Y, m.r + 2)) if (o.p.hard > m.cl.i && Math.hypot(X - clamp(X, o.x - o.w / 2, o.x + o.w / 2), Y - clamp(Y, o.y - o.d / 2, o.y + o.d / 2)) < m.r) return false; if (B.mechs.some(e => e !== m && !e.dead && Math.hypot(e.x - X, e.y - Y) < e.r + m.r - 4)) return false; } return true; }
// The next volley: three plain words, then in turn what not to do, to stand still, and plain. The way out is always one you can walk.
function subVolley(B) {
  const Z = B.no10, m = B.me, n = Z.n++, open = Object.keys(SUB_D).filter(k => subOpen(B, k)); let kind = n < 3 ? 'plain' : ['not', 'look', 'plain'][(n - 3) % 3], k = ''; if (kind === 'not') { const L = Object.keys(SUB_D).filter(q => open.some(o => o !== q)); k = pick(L.filter(q => q !== Z.was)) || L[0]; } else if (kind === 'plain') k = pick(open.filter(q => q !== Z.was)) || open[0]; if (!k) kind = 'look'; if (k) Z.was = k;
  const free = kind === 'look' ? [] : kind === 'not' ? Object.keys(SUB_D).filter(q => q !== k) : [k]; return Z.v = { T: Z.end === 2 ? -1 : n < 2 ? -.6 : 0, x: m.x, y: m.y, kind, k, free, w: kind === 'look' ? 'LOOK' : (kind === 'not' ? 'NOT ' : '') + SUB_SIDE[k], open, again: false, hold: 0, fired: false };
}
// No light without its post.
const subPosts = B => { B.lamps_ = B.lamps_.filter(o => B.props.includes(o)); };
// Your hits and its hits: a third, but three times as much while they load. Nobody is hurt while it asks.
function subSquad(B) {
  const wound = B.wound; B.wound = function (e, d, ux, uy, px, py, src, quiet, at) {
    const Z = this.no10, v = Z.v; if (!e.n10 || this.carry) return wound.call(this, e, d, ux, uy, px, py, src, quiet, at); const load = v?.fired && Z.T(v) < SUB_V.load; if (Z.q || this.over || Math.hypot(e.x - this.me.x, e.y - this.me.y) > SUB_V.near + 20 || Z.end === 1 && e.str.CT < e.stx.CT * .5) { this.luck = ''; this.ap = 0; return; } return wound.call(this, e, d * (load ? SUB_V.open : SUB_V.shut), ux, uy, px, py, src, quiet, at);
  };
}
// What you can say when it asks: two answers of your own, then every word in the notebook.
const subSays = B => ['MINE', 'YOURS', ...SUB_W.filter(w => B.sub.know.has(w))];
// The endings: name, found?, short, long, what an unfound one says.
const SUB_ENDS = [
  ['Notice', c => c.end & 1, 'You said that it was yours.', 'A clean win, and nobody talks over it. At the shed you put the lamps out, one after another. Then the last window goes out, and it was yours.', 'Not said yet.'],
  ['Vacant Possession', c => c.end & 2, 'You said that it was not.', 'It walks home in your paint. In spring it learns to write. Your mother gets a letter every month. The spelling is awful. She keeps them all.', 'Not said yet.'],
  ['Two Names on the Door', c => c.end & 4, 'You said something else.', 'It was quiet for a long time. Then it told you that your boots were on its side. There are two names on the door now. Yours is spelled wrong.', 'Nobody tells you about this one.'],
];

const SUBLET = [
  {
    title: 'Vacant', biome: 'city', map: 'open', weather: 'clear', seed: 70001, foe: crew(.5, .7), won: 'Home, more or less', night: '#0a122c70',
    brief: 'The last stand of a company nobody will remember. You hold a street that is not worth holding. There are too many of them, and they have already seen you.',
    after: 'It walked the machine into the shed and turned round twice, like a dog. Then it put out every light but one. You were still in the seat. You could not say when you had last been hungry.',
    setup(B) {
      B.subSetup(270, 1130); B.sub.off = true; B.me.ten = 0; B.me.key = ''; B.lamps_ = SUB_LAMPS.map(([x, y]) => B.erect('sublamp', x, y, 1e5, 30)); B.door_ = B.erect('subdoor', 1640, 190, 1e6, 70); B.lamps_.push(B.last_ = B.erect('sublamp', 1570, 236, 1e5, 20)); B.fires_ = [];
      B.killers = [['templar', 470, 930], ['bastion', 250, 840], ['templar', 620, 1140]].map(([id, x, y], i) => { const e = B.join(id, 1, x, y, { pal: ENEMY_PAL[i], name: 'Firing squad', hp: 3, diff: crew(1.1, 1) }); e.ai.order = B.me; return e; }); B.say('Radio', 'They are all round you, {n}. We are not coming. I am sorry. There is no we.');
    },
    // The end of the first fight, and what comes after it.
    fall(B) {
      const Z = B.sub; if (!Z.off) return 'loss'; if (!Z.dark) { Z.dark = B.t; B.comms = []; Snd.play('down'); } const T = B.t - Z.dark; if (T > 2.2 && B.once('k1') || T > 3 && B.once('k2')) Snd.play('knock'); if (T < 5.2) return '';
      const m = subRise(B); Z.off = false; B.clearAt(m.x, m.y, 50); B.shots = []; B.toasts = []; for (const [x, y, L] of SUB_CAMPS) { B.fires_.push(B.erect('subfire', x, y, 60, 40)); L.forEach((id, i) => { const e = B.join(id, 1, x + (i ? 62 : -58), y + 44, { wear: 1, hp: .8, name: 'Looter' }); e.ai.passive = true; e.camp = [x, y]; e.ai.goal = [e.x, e.y]; }); }
      subLamp(B, B.lamps_[0], true); Z.mine = null; B.say('?', 'Home.'); B.say('Quill', '{n}? Your light is on. Everybody said that you were dead. Can you walk?'); B.say('?', 'Home. Good house. Who are you? Why do you sit there?'); B.toast('The legs are not listening to you', '#ffce6a'); return '';
    },
    legs(B, m, dt) {
      const Z = B.sub; m.ix = m.iy = 0; const L = subLit(B).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y)), o = L[0]; if (o !== Z.to) { Z.to = o; Z.way = null; Z.there = false; if (o) { Snd.play('ui', .5); if (B.t > (Z.talk || 0)) { Z.talk = B.t + 11; B.say('?', pick(['Shiny.', 'Shiny! Shiny thing.', 'Oh. Shiny.', 'Shiny. Hold on to your teeth.'])); } } } if (!o) return;
      if (Math.hypot(o.x - m.x, o.y - m.y) < 52) { if (!Z.there) { Z.there = true; if (o === Z.mine && B.subLearn('SHINY')) B.say('Quill', 'It walks to lamps. Of course it does. So light one where you want to go, {n}, and put out the one you have.'); } return; }
      subWalk(B, m, dt, o);
    },
    act: B => B.sub.off ? 'Hold on' : 'Lamp', use: B => subUse(B),
    tick(B, dt = 1 / 60) {
      const Z = B.sub, m = B.me; if (Z.off) { if (B.t > 38 && !m.dead) { B.boom(m.x, m.y, 90); B.kill(m, null); } return ''; }
      for (const o of B.lamps_) if (o.hp < 1e5) { o.hp = 1e5; if (o.v) subLamp(B, o, false); } for (const e of B.mechs) if (e.camp && !e.dead && e.ai.passive && (Math.hypot(e.x - m.x, e.y - m.y) < 270 || wear(e) > (e.w0 ??= wear(e)) + .01)) for (const f of B.mechs) if (f.camp?.[0] === e.camp[0]) { f.ai.passive = false; f.met = true; f.ai.order = m; f.ai.goal = null; }
      // A fire burns down while the machine stands beside it, or without a gun it would stand there for good.
      for (const f of B.fires_) if (f.hp > 0 && Math.hypot(f.x - m.x, f.y - m.y) < 70 && (f.beside = (f.beside || 0) + dt) > SUB_BURN) { B.raze(f, null); f.hp = 0; B.toast('The fire has burnt out', '#ffce6a'); }
      if (Math.hypot(m.x - B.last_.x, m.y - B.last_.y) < 60 && B.last_.v) { if (B.once('home')) B.say('?', 'Home.'); return 'win'; }
      if (B.t > SUB_LATE - 60 && B.once('dawn')) B.say('Quill', 'It gets light in a minute, {n}. I do not think that it walks by day.'); if (B.t > SUB_LATE) { B.fail = 'It got light, and your legs went to sleep in the street'; return 'loss'; } return '';
    },
    paint(B, x) {
      const Z = B.sub, m = B.me; if (Z.dark && Z.off) { const T = B.t - Z.dark; x.fillStyle = '#05030a'; x.globalAlpha = clamp(T / 1.1, 0, 1); x.fillRect(0, 0, B.lw, B.lh); x.globalAlpha = 1; if (T > 2.2) for (let i = 0; i < Math.min(7, (T - 2.2) * 2.6 | 0); i++) { const X = B.lw / 2 + [0, -14, 15, -22, 9, 24, -7][i] | 0, Y = B.lh / 2 + [-20, -6, -9, 7, 12, 4, 20][i] | 0; x.fillStyle = '#ffdc78'; x.fillRect(X, Y, 5, 4); x.fillStyle = '#fff6c8'; x.fillRect(X, Y, 2, 1); } return; }
      B.subNight(x, this.night); if (Z.off) return; for (const o of subLit(B)) { const f = (.9 + Math.sin(B.t * 6 + o.x) * .1) * (1 - .7 * clamp((o.beside || 0) / SUB_BURN, 0, 1)); B.subGlow(x, o.x, o.y, o.k === 'subfire' ? 18 : 44, 92, .34 * f); B.subGlow(x, o.x, o.y, o.k === 'subfire' ? 18 : 44, 22, .6 * f, '#ffe9b8'); }
      const o = !m.dead && subAim(B); if (o && !B.pic) { const p = B.scr(o.x, o.y, 64); text(x, o.v ? 'Put out' : 'Light', p[0] | 0, p[1] | 0, '#ffce6a', .5); }
    },
    goal: B => B.sub.off ? 'Hold the street' : B.last_.v ? 'Let it walk home' : 'Lead it home, lamp by lamp', marks: B => B.sub.off ? [] : [B.last_], unmarked: true,
  },
  {
    title: 'House Rules', biome: 'city', map: 'open', weather: 'clear', seed: 70002, foe: crew(.27, .6), won: 'The trucks are through',
    brief: 'Five trucks have to cross the city, and you are the escort. It lets you steer now, if you ask nicely. But it has opinions about how things look, and the guns in its room are its own. A gold line on the ground shows where they can reach.',
    after: 'The drivers would not come near you afterwards. One of them left a tin of paint. It was a nice colour, they said, and they meant no offence by it.',
    hates: B => [...B.ugly_, ...B.van.filter(v => !v.gone)],
    setup(B) {
      const y = B.lane = 690; for (const o of [...B.props]) if (Math.abs(o.y - y) < 92) { B.idx(o, false); B.props.splice(B.props.indexOf(o), 1); } B.navDirty = true; B.subSetup(330, y + 70, 0); B.ugly_ = [[520, -112, 'dish'], [700, 108, 'statue'], [900, -108, 'statue'], [1060, 116, 'dish'], [1230, -116, 'dish'], [1400, 108, 'statue'], [1560, -112, 'dish']].map(([x, d, k]) => { const o = B.erect(k, x, y + d, 70, 24); o.mast = k === 'dish'; return o; });
      B.van = [0, 1, 2, 3, 4].map(i => { const v = B.join('crawler', 0, 330 - i * 62, y, { pal: ALLY_PAL[i % 2], name: 'Truck ' + (i + 1), hp: .7 }); v.ugly = v.kept = v.cargo = true; v.ai.passive = true; v.leg = v.torso = 0; v.st.speed = 17; return v; }); B.due = 8; B.waves = 6; B.thru = 0; B.gone2 = 0;
      B.say('Four Signs', 'Home.'); B.say('Quill', 'It says that every time. I am calling it Four Signs.'); B.say('Quill', 'Keep its side of you away from the trucks, {n}. And from the radio masts. If a mast goes down, somebody comes to look.'); B.say('Quill', 'And stay close to them. Far from you, raiders take their time and aim. A truck does not last long then.');
    },
    tick(B, dt) {
      const y = B.lane; for (const v of B.van) { if (v.gone) continue; if (v.dead) { v.gone = true; B.gone2++; B.toast(v.name + ' is lost', '#e8553a'); if (B.once('lost')) B.say('Four Signs', 'Better.'); continue; } const a = B.van.find(q => q !== v && !q.gone && q.x > v.x && q.x - v.x < 50), w = !v.side && B.me; v.ai.goal = a || w && Math.abs(w.y - v.y) < 30 && w.x > v.x && w.x - v.x < 54 ? [v.x, v.y] : [MAPW - 40, y]; if (v.x > MAPW - 110) { v.gone = true; B.thru++; B.toast(`${v.name} is through`, '#a8f0c8'); B.mechs.splice(B.mechs.indexOf(v), 1); } }
      for (const o of B.ugly_) if (o.hp <= 0 && !o.fell) { o.fell = true; if (o.mast) { B.toast('A mast is down. Somebody comes to look', '#e8553a'); B.extra = (B.extra || 0) + 1; } else if (B.once('stat')) B.say('Quill', 'That was the founder of the city.'); }
      const L = B.van.filter(v => !v.gone), come = n => { const v = pick(L) || B.me, s = Math.random() < .5 ? -1 : 1; for (let i = 0; i < n; i++) { const e = B.join(pick(['jackal', 'harrow', 'whippet', 'rifles']), 1, clamp(v.x + 120 + i * 80, 120, MAPW - 90), y + s * 430, { wear: 1, name: 'Raider' }); e.ai.order = v; } B.toast('Raiders from the ' + (s < 0 ? 'north' : 'south'), '#e8553a'); Snd.play('warn'); };
      if (L.length && B.waves && B.t > B.due) { B.waves--; B.due = B.t + 14; come(B.waves > 2 ? 2 : 3); } else if (L.length && B.extra && B.t > (B.exT || 0)) { B.extra--; B.exT = B.t + 6; come(2); }
      for (const e of B.mechs) if (e.side && !e.ugly && !e.dead) { const near = Math.hypot(e.x - B.me.x, e.y - B.me.y) < 230; if (near) e.ai.order = B.me; else if (!e.ai.order || e.ai.order.dead || e.ai.order.gone || e.ai.order === B.me) e.ai.order = L[0] || B.me; e.dm0 ??= e.dm; e.dm = e.dm0 * (Math.hypot(e.ai.order.x - B.me.x, e.ai.order.y - B.me.y) > 520 ? 4 : 1); }
      if (B.gone2 > 2) { B.fail = 'Only two trucks were left'; return 'loss'; } return !L.length ? 'win' : '';
    },
    goal: B => `Trucks through ${B.thru}, lost ${B.gone2} of 2 you can spare`, marks: B => { const L = B.van.filter(v => !v.gone); return L.length ? [L[0]] : []; }, unmarked: true,
  },
  {
    title: 'Knock Knock', biome: 'necro', map: 'open', weather: 'clear', seed: 70003, foe: crew(.3, .6), won: 'Nobody else moved in', night: '#0a0a2660',
    brief: 'A cemetery, at night, and word has got round that your place is nice. A dozen of them want in. Each comes from one side and knocks there. Show them a window with a light in it, and they go away. Your feet are taken, so behind you they have to wait.',
    after: 'By morning there was nobody at the door. It had argued with every one of them for hours, in the dark, in your voice. You had not known that it could do your voice.',
    setup(B) { B.subSetup(900, 700); B.kn = []; B.left = 12; B.due = 6; B.calls = 0; B.lodge = 14; B.guests = []; B.say('Four Signs', 'Home. Mine. Go away.'); const lit = ['L', 'R', 'CT'].some(s => this.lit(B, s)); B.say('Quill', lit ? 'Lights, {n}. They look for a dark window. Turn a lit one to them. Turn your back and they wait, but they do not leave.' : 'You have no light to show them, {n}. So let them in, two at a time and never three. It throws them out again. Turn your back on the rest, and they wait.'); },
    // Which side of the torso something is on, and whether there is light: front the reactor, sides the arm and the shoulder, behind nobody gets in.
    side(B, k) { const a = angDiff(Math.atan2(k.y - B.me.y, k.x - B.me.x), B.me.torso); return Math.abs(a) > 2.3 ? 'back' : Math.abs(a) < .6 ? 'CT' : a < 0 ? 'L' : 'R'; },
    back(B) { return B.kn.filter(k => !k.out && k.r <= 62 && this.side(B, k) === 'back').length; },
    lit: (B, s) => s === 'CT' ? B.subHolds('CT') : B.subHolds(s + 'A') || B.subHolds(s + 'T'),
    tick(B, dt = 1 / 60) {
      const m = B.me; if (B.left && B.t > B.due) { B.left--; B.calls++; B.due = B.t + (B.calls < 4 ? 12 : B.calls < 8 ? 8 : 4.5); const a = $rand(0, TAU); B.kn.push({ a, r: 330, x: 0, y: 0, k: 0, wait: 0 }); Snd.play('warn', .4); }
      for (const k of B.kn) {
        k.x = m.x + Math.cos(k.a) * k.r; k.y = m.y + Math.sin(k.a) * k.r; if (k.out) { k.r += 240 * dt; if (k.r > 420) k.gone = true; continue; } if (k.r > 62) { k.r -= 58 * dt; continue; }
        const s = this.side(B, k), was = k.k * 3 | 0; if (s === 'back') { k.wait += dt; continue; } k.k += dt / 2.6; if ((k.k * 3 | 0) !== was) { Snd.play('knock'); k.hop = B.t; } if (k.k < 1) continue;
        if (this.lit(B, s)) { k.out = true; B.toast('Occupied', '#a8f0c8'); B.burst(k.x, k.y, 8, '#ffce6a', 60, 60, 20); B.subLearn('KNOCK'); if (B.once('occ')) B.say('Four Signs', 'Knock knock. No. Go and knock on a tree.'); }
        else { k.gone = true; const c = s === 'CT' ? 'CT' : m.str[s + 'A'] > 0 ? s + 'A' : s + 'T'; B.guests.push({ c, t: 20 }); B.toast(`Somebody is in your ${SUB_ROOMS[c].toLowerCase()}`, '#e8553a'); Snd.play('warn'); B.shake = 5; if (B.once('in')) B.say('Four Signs', 'No. No! Out! That is my house!'); }
      }
      B.kn = B.kn.filter(k => !k.gone); for (const g of B.guests) { g.t -= dt; for (const w of m.w) if (w.comp === g.c) w.cd = Math.max(w.cd, .5); m.heat = Math.min(m.st.cap * .95, m.heat + (g.c === 'CT' ? 6 : 1.5) * dt); if (g.t <= 0) B.toast('It has thrown somebody out', '#a8f0c8'); } B.guests = B.guests.filter(g => g.t > 0);
      if ((B.lodge -= dt) < 0 && B.left) { B.lodge = B.sub.sulk ? 40 : 20; const a = $rand(0, TAU); const e = B.join('lodger', 1, m.x + Math.cos(a) * 430, m.y + Math.sin(a) * 430, { hp: .55, name: 'Lodger' }); e.ai.order = m; e.met = true; }
      if (!B.left && !B.over && this.back(B) && B.kn.every(k => k.out || k.r <= 62) && B.once('last')) B.say('Quill', ['L', 'R', 'CT'].some(s => this.lit(B, s)) ? 'No more are coming, {n}. But somebody still waits behind you. Turn round and show them a light.' : 'No more are coming, {n}. But somebody still waits behind you. Turn round and let them in, two at a time.');
      if (B.guests.length > 2) { B.fail = 'Three of them moved in, and there was no room left for you'; return 'loss'; } return !B.left && !B.kn.length && !B.guests.length ? 'win' : '';
    },
    paint(B, x) {
      B.subNight(x, this.night); const m = B.me; if (m.dead) return; for (const e of B.mechs) if (e.ch.ten && !e.dead && e.vis) B.subGlow(x, e.x, e.y, e.hgt * .6, e.r * 1.6, .25);
      for (const k of B.kn) { const z = 24 + Math.sin(B.t * 5 + k.a) * 4 + (B.t - (k.hop || -9) < .12 ? 5 : 0), p = B.scr(k.x, k.y, z); B.subGlow(x, k.x, k.y, z, 30, .55); if (p[0] < -99) continue; x.fillStyle = '#ffdc78'; x.fillRect(p[0] - 2 | 0, p[1] - 2 | 0, 5, 5); x.fillStyle = '#fffbe0'; x.fillRect(p[0] - 1 | 0, p[1] - 1 | 0, 3, 3); if (!B.pic && !k.out && k.r < 66) { const s = this.side(B, k), ok = s !== 'back' && this.lit(B, s); text(x, s === 'back' ? 'Waits' : ok ? 'Light' : 'Dark', p[0] | 0, p[1] - 15 | 0, s === 'back' ? '#d8ccb0' : ok ? '#a8f0c8' : '#e8553a', .5); x.fillStyle = '#0d0708'; x.fillRect(p[0] - 11 | 0, p[1] - 8 | 0, 22, 4); x.fillStyle = ok ? '#a8f0c8' : '#e8553a'; x.fillRect(p[0] - 10 | 0, p[1] - 7 | 0, 20 * clamp(k.k, 0, 1) | 0, 2); } }
      if (!B.pic) for (let i = 0; i < 16; i++) for (const [a, l] of [[-1.45, this.lit(B, 'L')], [1.45, this.lit(B, 'R')], [0, this.lit(B, 'CT')]]) { const h = a ? .85 : .6, q = m.torso + a + h * (i / 7.5 - 1), p = B.scr(m.x + Math.cos(q) * 44, m.y + Math.sin(q) * 44, 0); if (p[0] < -99) continue; x.fillStyle = l ? '#ffce6a' : '#6a5a78'; x.fillRect(p[0] | 0, p[1] | 0, 2, 2); }
    },
    goal(B) { const n = this.back(B); return `Callers left ${B.left}${n ? `, behind you ${n}` : ''}${B.guests.length ? `, inside ${B.guests.length} of 2` : ''}`; }, marks: B => B.kn.filter(k => !k.out).slice(0, 1), unmarked: true,
  },
  {
    title: 'Say It Back', biome: 'mire', map: 'open', weather: 'clear', seed: 70004, foe: crew(.42, .6), won: 'Across the field', night: '#8a948038', scenery: [['rock', 1]],
    brief: 'A minefield as wide as the map, in fog. You cannot see the mines. It can, and it tells you where to step, one word for each square. The lines between the squares are no way round, and neither is the red ground outside. You do not know its words yet. The mines will teach you, if you let them.',
    after: 'On the far side Quill spread the notebook out on your foot. "It is not a code," Quill said. "It is just writing. Every word is spelled, with the same few signs. Look: this one is in all of them." And then: "What was that one it says first?"',
    // A new way through, nothing set off yet.
    lay(B) { const way = subWay(); B.mine4 = { way, safe: new Set(way.map(p => p.join())), hit: new Set(), at: '0,4', last: null, far: 0 }; B.calls = 0; B.word = subWord(B, 0, 4); B.wordT = 0; },
    setup(B) {
      for (const o of [...B.props]) { B.idx(o, false); B.props.splice(B.props.indexOf(o), 1); } B.navDirty = true; B.subSetup(...subMid([0, 4]), 0); this.lay(B);
      const g = B.gx; for (let j = 0; j <= SUB_ROWS; j++) for (let i = 0; i <= SUB_COLS; i++) { const X = i * SUB_CELL, Y = SUB_TOP + j * SUB_CELL; g.fillStyle = '#14100c'; g.fillRect(X - 3, Y - 2, 7, 5); g.fillStyle = '#c8b890'; g.fillRect(X - 2, Y - 3, 4, 4); g.fillStyle = '#a83a30'; g.fillRect(X - 2, Y - 3, 4, 2); if (i < SUB_COLS) for (let q = 16; q < SUB_CELL; q += 16) { g.fillStyle = '#c8b89040'; g.fillRect(X + q, Y, 3, 1); } if (j < SUB_ROWS) for (let q = 16; q < SUB_CELL; q += 16) { g.fillStyle = '#c8b89040'; g.fillRect(X, Y + q, 1, 3); } }
      // Red tape and red ground outside the pegs: nobody walks round.
      for (const [y0, y1, e] of [[0, SUB_TOP - 8, SUB_TOP - 8], [SUB_TOP + SUB_ROWS * SUB_CELL + 8, MAPH, SUB_TOP + SUB_ROWS * SUB_CELL + 5]]) { g.fillStyle = '#5a1a1430'; g.fillRect(0, y0, MAPW, y1 - y0); for (let x = 0; x < MAPW; x += 16) { g.fillStyle = x & 16 ? '#a83a30' : '#c8b890'; g.fillRect(x, e, 16, 3); } for (let x = 32; x < MAPW; x += 64) for (let y = y0 + 24; y < y1 - 12; y += 32) { const X = x + (y - y0 & 32); g.fillStyle = '#14100c'; g.fillRect(X - 6, y - 6, 13, 13); g.fillStyle = '#a83a30'; for (let q = -4; q < 5; q++) { g.fillRect(X + q, y + q, 2, 1); g.fillRect(X - q, y + q, 2, 1); } } }
      B.say('Four Signs', 'Home.'); B.say('Quill', 'It sees them, {n}. I am sure that it sees them. It says one word for every square between the pegs. I only do not know which word is which. Keep off the lines, and off the red ground. There are mines there too.');
    },
    tick(B) {
      const m = B.me, G = B.mine4; let bang = false; if (B.over) return ''; for (const e of B.mechs) { if (e.dead || e.ch.unit === 'skim' || e.safe > B.t || !subStep(B, e)) continue; if (!e.player) continue; if (m.dead) return ''; bang = G.bad = true; subJoin(B, ...subAt(m.x, m.y)); if (B.comms.length < 2) B.say('Four Signs', pick(['Ha.', 'Not that. Not that!', 'Are you stupid? Nice bang.', 'Ha ha. Again. Do it again.'])); }
      const [i, j] = subAt(m.x, m.y), K = i + ',' + j, [X, Y] = subMid([i, j]); if (i === SUB_COLS - 1 && G.safe.has(K)) return 'win';
      if ((K !== G.at || bang) && G.safe.has(K) && (bang || Math.abs(m.x - X) < 50 && Math.abs(m.y - Y) < 50)) { subJoin(B, i, j); const [a, b] = G.at.split(',').map(Number), d = Object.keys(SUB_D).find(k => a + SUB_D[k][0] === i && b + SUB_D[k][1] === j), W = B.word, bad = G.bad; G.bad = false; if (d && !bad && W.n[0] === d) { if (W.one) B.subLearn(SUB_D[d][2]); if (W.not) B.subLearn('NOT'); } const two = d && !bad && W.n.length > 1 && W.n[0] === d; G.last = bad ? null : [a, b]; G.at = K; const k = G.way.findIndex(p => p[0] === i && p[1] === j); G.far = Math.max(G.far, k); B.word = two ? { s: '', n: [W.n[1]] } : subWord(B, i, j); B.wordT = B.t; Snd.play('ui', .7); }
      if (G.far >= 8 + B.calls * 5 && B.calls < 4) { B.calls++; for (let q = 0; q < (B.calls > 1 ? 2 : 1); q++) { const e = B.join('gull', 1, clamp(m.x + 420, 100, MAPW - 60), q ? MAPH - 90 : 150, { wear: 1, name: 'Gull' }); e.ai.order = m; } B.toast('Skimmers. The mines do not stop them', '#e8553a'); Snd.play('warn'); }
      if (B.t > SUB_LATE - 60 && B.once('fog')) B.say('Quill', 'The fog lifts in a minute, {n}. Then everybody can see you in there.'); if (B.t > SUB_LATE) { B.fail = 'The fog lifted, and it had stopped talking to you'; return 'loss'; } return '';
    },
    paint(B, x) {
      x.fillStyle = this.night; x.fillRect(0, 0, B.lw, B.lh); const m = B.me; if (m.dead || B.pic) return; const [i, j] = subAt(m.x, m.y), X = i * SUB_CELL, Y = SUB_TOP + j * SUB_CELL; x.fillStyle = m.edge4 > 0 ? '#e8553a' : '#ffce6a'; for (let q = 0; q <= SUB_CELL; q += 8) for (const [a, b] of [[X + q, Y], [X + q, Y + SUB_CELL], [X, Y + q], [X + SUB_CELL, Y + q]]) { const p = B.scr(a, b, 0); if (p[0] > -99) x.fillRect(p[0] | 0, p[1] | 0, 2, 2); }
      B.subWays(x); B.subBox(x, B.word.s, B.t - B.wordT < .4);
    },
    goal: B => `Cross the field. Mines set off ${B.mine4.hit.size}`, marks: B => [{ x: MAPW - 40, y: B.me.y }], unmarked: true,
  },
  {
    title: 'Housewarming', biome: 'waste', map: 'open', weather: 'clear', seed: 70005, foe: crew(.3, .6), won: 'Nobody noticed', night: '#120a1c68', scenery: [['rock', 1]], calm: () => true, arcs: B => B.nb5.loot.some(e => !e.dead), reach: 190,
    brief: 'It has invited the neighbours. Forty of them, in a field, with their lights on. Only you have a pulse, so keep it down. Four of them are the hosts: stand beside each until it has looked you over, then go out by the gate.',
    after: 'All the way home something knocked inside the wall, slow and even, and you walked in step with it.',
    // Only what comes near: it does not shoot at somebody you cannot see.
    near(B, e) { return Math.hypot(e.x - B.me.x, e.y - B.me.y) < this.reach; }, hates(B) { return B.nb5.loot.filter(e => !e.dead && this.near(B, e)); },
    setup(B) {
      B.subSetup(110, 672, 0); B.door_ = B.erect('subdoor', ...SUB_GATE, 1e6, 70); const Z = B.nb5 = { P: 75, hold: false, held: 0, b: 0, beat: -9, w: [], loot: [], look: 12, front: null, calls: 0, clean: true, good: 0, peace: 0, strikes: 0, hosts: 0, gate: null, doubt: 0, why: '' }, L = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) L.push([250 + i * 190 + (hash(i, j, 51) - .5) * 90, 190 + j * 235 + (hash(i, j, 52) - .5) * 90]);
      for (const h of SUB_HOSTS) { const q = L.filter(q => !q.host).sort((a, b) => Math.hypot(a[0] - h[0], a[1] - h[1]) - Math.hypot(b[0] - h[0], b[1] - h[1]))[0]; [q[0], q[1]] = h; q.host = true; }
      L.forEach((q, i) => { B.hulk(['jackal', 'templar', 'harrow', 'penitent', 'bastion', 'mortis'][hash(i, 7, 53) * 6 | 0], q[0], q[1]); const w = B.wrecks.at(-1); w.loot = []; w.done = true; w.m.gaveUp = true; /* they do not smoke */ Object.assign(w, { host: !!q.host, sat: 0, wake: -9, dbt: 0, calm: false }); Z.w.push(w); });
      B.say('Four Signs', 'Home.'); B.say('Quill', 'They look all together, {n}. When they do, be furniture.'); B.say('Quill', 'The ring round your feet is as far as your heart can be heard. Walking makes it bigger. Standing still makes it small, and holding your breath is quicker.');
    },
    act: B => B.nb5.hold ? 'Breathe' : 'Hold breath', use(B) { const Z = B.nb5; Z.hold = !Z.hold; Z.held = 0; Snd.play('ui', .6); },
    legs(B, m) { if (B.nb5.hold) m.ix = m.iy = 0; },
    fired(B, m) { const Z = B.nb5; if (m !== B.me || B.t < (Z.loud || 0)) return; Z.loud = B.t + .5; Z.P = Math.min(160, Z.P + 35); for (const w of Z.w) if (Math.hypot(w.x - m.x, w.y - m.y) < 300) w.wake = Math.max(w.wake, B.t + 2); if (B.once('loud')) B.say('Quill', 'That was a gun, {n}. Cushions do not have guns.'); },
    tick(B, dt = 1 / 60) {
      const Z = B.nb5, N = SUB_N, m = B.me, t = B.t, D = w => Math.hypot(w.x - m.x, w.y - m.y), ugh = Z.loot.some(e => !e.dead && e.ugh > 0); if (B.over) return '';
      // The pulse, and how far it is heard.
      const p0 = Z.P; Z.P += (Z.hold ? -N.hold : m.v > 6 ? Z.P < 120 ? N.walk : -N.walk : -N.rest) * dt + (ugh ? 10 * dt : 0); Z.P = clamp(Z.P, 50, 160); Z.b += dt * Z.P / 60; if (Z.b >= 1) { Z.b -= 1; Z.beat = t; Snd.play('knock', .12 + (Z.P - 50) * .002); } if (Z.hold && (Z.held += dt) > 20 && B.once('held')) B.say('Quill', 'You have been holding that for a while, {n}.');
      if (p0 <= 110 && Z.P > 110 && !Z.hush) { Z.hush = true; B.subShow('HUSH', 4); } if (Z.hush && Z.P < 60) { Z.hush = false; B.subLearn('HUSH'); }
      // The look: a word, and a second later a front that wakes what it passes.
      if (!Z.gate && t > Z.look) { if (Z.calls && Z.clean && ++Z.good === 3) B.subLearn('LOOK'); Z.calls++; Z.clean = true; Z.look = t + N.gap[Z.hosts > 1 ? 1 : 0]; const o = pick(Z.w.filter(w => !w.calm && D(w) > 500)) || Z.w[0]; Z.front = { x: o.x, y: o.y, r: 0, t: t + 1 }; B.subShow('LOOK', 2.5); Snd.play('warn', .5); }
      const F = Z.front; if (F && t > F.t) { F.r += N.front * dt; for (const w of Z.w) { const d = Math.hypot(w.x - F.x, w.y - F.y); if (d <= F.r && d > F.r - N.front * dt - 1) w.wake = Math.max(w.wake, t + N.wake); } if (F.r > 1900) Z.front = null; }
      // Who doubts.
      const R = subReach(B); Z.doubt = 0; for (const w of Z.w) { const d = D(w), awake = w.wake > t && !w.calm && !w.host && t > Z.peace, by = !awake ? '' : m.v > 6 && d < N.see ? 'moved' : Math.max(d, 40) < R ? 'heard' : ''; w.by = by; w.dbt = clamp(w.dbt + (by ? dt / N[by] : -dt * .5), 0, 1); if (by) Z.clean = false; if (w.dbt > Z.doubt) { Z.doubt = w.dbt; if (by) Z.why = by; } }
      if (Z.doubt >= 1) { Z.strikes++; Z.peace = t + 3; Z.doubt = 0; for (const w of Z.w) w.dbt = 0; Snd.play('no'); B.shake = 4; B.toast(`${Z.why === 'moved' ? 'They saw you move' : 'They heard your heart'}, ${Z.strikes} of ${N.strikes}`, '#e8553a'); if (Z.strikes === 1) B.say('Quill', Z.why === 'moved' ? 'They saw that. Stand when they look, {n}. Furniture stands.' : 'They heard that. Stop before the ring touches one that is awake.'); if (Z.strikes >= N.strikes) { B.fail = 'Somebody said: that one is breathing'; return 'loss'; } }
      // The hosts.
      for (const w of Z.w) if (w.host && !w.sat_ && D(w) < 52) { if (B.once('host')) B.say('Quill', 'Do not look at the pilot. The pilot is a cushion.'); if (Z.P < 60) { w.sat += dt; if (w.sat >= N.sit) { w.sat_ = true; Z.hosts++; for (const q of Z.w) if (Math.hypot(q.x - w.x, q.y - w.y) < N.calm) q.calm = true; B.toast(`Host ${Z.hosts} of 4. The ones round it will not ask`, '#a8f0c8'); Snd.play('ok'); } } }
      if (Z.hosts > 1 && !Z.loot.length) { Z.loot = [['jackal', 900, 170], ['rifles', 1250, 1170]].map(([id, x, y]) => { const e = B.join(id, 0, x, y, { pal: RAG_PAL[0], name: 'Looter' }); e.ugly = e.kept = true; e.ai.passive = true; e.met = true; e.st.speed = Math.min(e.st.speed, 46); e.px = x; e.ai.goal = [x, y < 672 ? 1170 : 170]; return e; }); B.say('Quill', B.sub.sulk || ['LA', 'RA', 'LT', 'RT'].some(c => B.sub.has.has(c)) ? 'Looters, two of them. Your other half will not like them. Turn its side away, or it wakes the whole field.' : 'Looters, two of them. Let them walk past. You are a wreck, remember.'); }
      for (const e of Z.loot) if (e.ugh && !this.near(B, e)) { e.ugh = Math.max(0, e.ugh - dt * .7); e.side = 0; } for (const e of Z.loot) if (!e.dead && Math.abs(e.y - e.ai.goal[1]) < 60) e.ai.goal = [e.px, e.ai.goal[1] < 672 ? 1170 : 170];
      // The gate: all of them at once.
      const at = Math.hypot(SUB_GATE[0] - m.x, SUB_GATE[1] - m.y) < 110; if (Z.hosts > 3) { if (!Z.gate) { if (at) { Z.gate = { t: t + 1.5, n: -1 }; Z.front = null; B.subShow('LOOK', 2.5); Snd.play('warn'); if (B.once('gate')) B.say('Quill', 'All of them now. Six seconds, {n}. Be a door.'); } } else if (Z.gate.n < 0) { if (t > Z.gate.t) { Z.gate = { t: t + N.gate, n: Z.strikes }; for (const w of Z.w) w.wake = t + N.gate; } } else if (!at) { Z.gate = null; Z.look = t + 4; } else if (Z.strikes > Z.gate.n) { Z.gate = { t: t + 4, n: -1 }; for (const w of Z.w) w.wake = -9; } else if (t > Z.gate.t) return 'win'; }
      if (t > N.dawn - 60 && B.once('dawn')) B.say('Quill', 'It gets light in a minute, {n}. In daylight anybody can tell.'); if (t > N.dawn) { B.fail = 'It got light, and everybody could see who had been standing there'; return 'loss'; } return '';
    },
    paint(B, x) {
      const Z = B.nb5, m = B.me, t = B.t; B.subNight(x, this.night); for (const w of Z.w) { const on = w.wake > t && !w.calm, f = on ? 1 : .55 + Math.sin(t * 1.3 + w.x) * .07; B.subGlow(x, w.x, w.y, 16, on ? 50 : 30, .3 * f); const p = B.scr(w.x, w.y, 17); if (p[0] < -40 || p[0] > B.lw + 40 || p[1] < -40 || p[1] > B.lh + 40) continue; const X = p[0] | 0, Y = p[1] | 0; x.fillStyle = on ? '#fff6c8' : '#c89038'; x.fillRect(X - 6, Y, 3, 2); x.fillRect(X + 1, Y - 2, 3, 2); if (on) x.fillRect(X + 5, Y + 1, 3, 2); if (B.pic) continue;
        if (on) { x.fillStyle = '#0d0708'; x.fillRect(X - 9, Y - 19, 19, 4); x.fillStyle = '#fff6c8'; x.fillRect(X - 8, Y - 18, 17, 2); } else if (w.calm) { x.fillStyle = '#a8f0c8'; for (let i = 0; i < 4; i++) x.fillRect(X - 1 - i * 2, Y - 22 + i * 2, 3 + i * 4, 2); x.fillRect(X - 4, Y - 14, 9, 5); x.fillStyle = '#14100c'; x.fillRect(X - 1, Y - 12, 3, 3); }
        if (w.host && !w.sat_) { text(x, 'Host', X, Y - 34, '#ffce6a', .5); vBar(B, x, w.x, w.y, 44, w.sat / SUB_N.sit); x.fillStyle = '#ffce6a'; if (!B.fp) subRing(B, x, w.x, w.y, 52, 14, 2); } if (w.dbt > .02) { vBar(B, x, w.x, w.y, 54, w.dbt); if (w.by) { x.fillStyle = '#e8553a'; for (let i = 1; i < 12; i++) { const q = B.scr(lerp(m.x, w.x, i / 12), lerp(m.y, w.y, i / 12), 8); if (q[0] > -99) x.fillRect(q[0] | 0, q[1] | 0, 2, 2); } } } }
      if (B.pic || m.dead) return; const F = Z.front; if (F && t > F.t) { x.fillStyle = '#fff6c8'; x.globalAlpha = .8; subRing(B, x, F.x, F.y, F.r, 16, 2); x.globalAlpha = 1; }
      x.fillStyle = Z.doubt > .02 ? '#ff8a68' : '#ffce6a'; x.globalAlpha = SUB_STILL ? .8 : clamp(1 - (t - Z.beat) * 1.3, .3, 1); subRing(B, x, m.x, m.y, subReach(B), 10, 3); x.globalAlpha = 1;
    },
    // Two gauges: under the goal wherever the radio box would cover them, upright and on a small phone held sideways.
    rows: (small, W) => small || W < 410 ? 22 : 0, panel(B, x, W, H, small) { const Z = B.nb5, top = this.rows(small, W), X = top && !small ? 6 : (W - 94) / 2 | 0, Y = small ? 88 : top ? 39 : H - 78; if (!top) { x.fillStyle = '#0d0708b0'; x.fillRect(X - 5, Y - 4, 104, 23); } subBar(x, X, Y, 'Pulse', (Z.P - 50) / 110, Z.P < 60 ? '#a8f0c8' : Z.P < 110 ? '#f0c876' : '#e8553a', 10 / 110); subBar(x, X, Y + 10, 'Doubt', Z.doubt, '#e8553a'); },
    goal(B) { const Z = B.nb5; return Z.gate ? 'Stand still while they all look' : `${Z.hosts > 3 ? 'Out by the gate' : `Hosts ${Z.hosts} of 4`}, noticed ${Z.strikes} of ${SUB_N.strikes}`; }, marks: B => { const Z = B.nb5, L = Z.w.filter(w => w.host && !w.sat_).sort((a, b) => Math.hypot(a.x - B.me.x, a.y - B.me.y) - Math.hypot(b.x - B.me.x, b.y - B.me.y)); return L.length ? L : [B.door_]; }, unmarked: true,
  },
  {
    title: 'Redecorating', biome: 'arctic', map: 'open', weather: 'clear', seed: 70006, foe: crew(.42, .55), won: 'Everything is somewhere', night: '#0a14302c', arcs: () => true,
    brief: 'They have found the house and want it. It is moving the furniture. What is yours now is not yours in forty seconds. It does say so first, in its own words, over your head. Hold the house for four minutes.',
    after: 'It put everything back where it had been. Your seat is nearer to the heater now.',
    setup(B) {
      B.subSetup(970, 720, 0); const h = B.house = B.fort('hearth', 896, 672); h.name = 'The house'; h.met = true; h.arn.CT = h.arx.CT = 0; h.str.CT = h.stx.CT = SUB_M.house; B.sub.lendT = 1e9; B.mv6 = { i: 0, T: SUB_M.phase, at: 0, held: [], next: null, late: false, left: 3, both: false, two: B.sub.has.size > 1, teach: 0, knock: 0, came: 0 };
      B.say('Four Signs', 'Home.'); B.say('Quill', 'It wants to move things about while they shoot at you. When a word comes up over your head, that is what it takes next. The line at the top says whose it is now.');
    },
    act: B => `Not yet, ${B.mv6.left}`, use(B) { const Z = B.mv6; if (!Z.next) { B.toast('It is not asking for anything', '#f0c876'); return Snd.play('ui', .4); } if (Z.late || !Z.left) { B.toast(Z.late ? 'It has waited long enough' : 'It has stopped listening', '#f0c876'); return Snd.play('no', .5); } Z.late = true; Z.left--; Z.T += SUB_M.late; B.toast('It waits. Ten seconds', '#a8f0c8'); Snd.play('ok'); },
    legs(B, m, dt) {
      if (!B.mv6.held.includes('LEGS')) return; const h = B.house, d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), e = B.mechs.filter(e => e.side && !e.dead && d(e, h) < SUB_M.near).sort((a, b) => d(a, h) - d(b, h))[0], o = e || h; m.ix = m.iy = 0; if (B.sub.to !== o) { B.sub.to = o; B.sub.way = null; } if (d(o, m) > (e ? SUB_M.walk : 84)) subWalk(B, m, dt, o);
    },
    tick(B, dt = 1 / 60) {
      const Z = B.mv6, h = B.house, m = B.me; if (B.over) return ''; [h.x, h.y] = h.fix; h.v = h.vx = h.vy = 0; h.leg = 0; if (h.dead) { B.fail = 'It had just hung the curtains'; return 'loss'; } if (h.str.CT < SUB_M.house / 2 && B.once('half')) { B.toast('The house is half down', '#e8553a'); Snd.play('warn'); }
      // Half of them come early in a turn, half later; half want the house, half you.
      Z.at += dt; const [ids, dirs] = SUB_SIEGE[Z.i], half = Math.ceil(ids.length / 2); for (const [n, at, L] of [[0, 4, ids.slice(0, half)], [1, 20, ids.slice(half)]]) if (Z.came === n && Z.at > at) { Z.came++; const s = dirs[n % dirs.length], [a, b] = SUB_DIR[s]; L.forEach((id, i) => { const k = (i - (L.length - 1) / 2) * 90 + $rand(-20, 20), e = B.join(id, 1, h.x + a * 600 + b * k, h.y + b * 600 + a * k, { wear: 1, name: 'Mover' }); e.ai.order = (i + n) % 2 ? m : h; e.ai.goal = [h.x, h.y]; }); B.toast('Movers from the ' + s, '#e8553a'); Snd.play('warn', .7); }
      Z.T -= dt; const last = Z.i === SUB_SIEGE.length - 1; if (!last && !Z.next && Z.T < (B.sub.sulk ? SUB_M.sulk : SUB_M.warn)) { Z.next = subNextHand(Z, Z.two); Z.knock = 0; if (B.once('ask')) B.say('Quill', 'There, over your head. That goes next. You can tell it to wait, three times in all.'); }
      if (Z.next) { B.subShow(Z.next.join(' '), .3); if ((Z.knock -= dt) < 0) { Z.knock = 1; Snd.play('knock', .8); } } if (Z.teach && B.t > Z.teach) { Z.teach = 0; for (const w of Z.held) B.subLearn(w); }
      if (Z.T > 0) return ''; if (last) return 'win'; Z.held = Z.next; Z.both ||= Z.held.join(' ') === 'LEFT RIGHT'; Z.next = null; Z.late = false; Z.i++; Z.T = SUB_M.phase; Z.at = Z.came = 0; B.sub.has = new Set(Z.held.flatMap(w => SUB_HAND[w])); m.ten = B.sub.has.size + 2; if (B.sub.sulk) for (const c of COMPS) if (m.str[c] > 0) m.arn[c] = Math.min(m.arx[c], m.arn[c] + m.arx[c] * (B.subHolds(c) ? .25 : .08)); /* it mends nothing while it sulks, but it does nail something over the holes when it moves */ B.sub.way = null; Z.teach = B.t + 3; B.sub.box = null; B.shake = 4; Snd.play('crash', .6); for (const k of ['B', 'M']) m.ammo[k] = Math.min(m.ammoX[k], m.ammo[k] + m.ammoX[k] * SUB_M.shells); if (B.once('move')) B.say('Four Signs', 'Move. Your elbow is in my kitchen.'); return '';
    },
    paint(B, x) { const h = B.house; B.subNight(x, this.night); if (!h.dead) { B.subGlow(x, h.x, h.y, 30, 84, .16); B.subGlow(x, h.x, h.y, 30, 26, .3, '#ffe9b8'); } },
    // Whose each of the four rooms is at this moment.
    whose(B, w) { const Z = B.mv6, n = SUB_HAND[w].filter(c => B.sub.has.has(c)).length; return (Z.i ? Z.held.includes(w) : n === SUB_HAND[w].length && w !== 'LEGS') ? 'It' : !Z.i && n && w !== 'LEGS' ? 'Both' : 'You'; },
    rows: () => 12, panel(B, x, W, H, small) { const A = [['LEGS', 'Legs'], ['LEFT', 'Left'], ['RIGHT', 'Right'], ['HEAT', 'Heat']]; let X = small ? (W - sum(A.map(([w, n]) => textW(n) + textW(this.whose(B, w)) + 12)) + 6) / 2 | 0 : 6; for (const [w, n] of A) { const s = this.whose(B, w), on = s !== 'You', Y = small ? 87 : 38, q = textW(n); text(x, n, X, Y, '#d8ccb0'); x.fillStyle = on ? '#ffce6a' : '#2e3a44'; x.fillRect(X + q + 2, Y - 2, textW(s) + 4, 9); text(x, s, X + q + 4, Y, on ? '#1a0d10' : '#a8dcf0', 0, false); X += q + textW(s) + 12; } },
    goal(B) { const Z = B.mv6, s = Math.max(0, Math.ceil(Z.T + (SUB_SIEGE.length - 1 - Z.i) * SUB_M.phase)); return `Hold the house ${s / 60 | 0}:${String(s % 60).padStart(2, '0')}, it stands at ${Math.ceil(B.house.str.CT / SUB_M.house * 100)}%`; }, marks: B => [B.house], unmarked: true,
  },
  {
    title: 'Inspection', biome: 'city', map: 'open', weather: 'clear', seed: 70001, foe: crew(.35, .8), won: 'It said home', night: '#0a122c68',
    brief: 'Your old company has found you. They see a wreck with its lights on. You know how each of them takes their tea. Your own guns take a leg, and then they have to sit down. Its guns go for the heart. Tell it otherwise, in its own words.',
    after: 'The knocking in the wall is slow and even. You put a hand on your chest, then on the wall. It is the wall. It calls you an idiot and turns up the heater.',
    hates: B => B.pal7.f.filter(f => !f.arg).map(f => f.e),
    setup(B) {
      B.subSetup(1300, 560, Math.PI); B.lamps_ = SUB_LAMPS.map(([x, y]) => Object.assign(B.erect('sublamp', x, y, 1e5, 30), { v: 1 })); B.clearAt(1300, 560, 60); subHits(B); B.pal7 = { f: [], i: 0, next: 0, cool: 0, arg: 0, form: 0 };
      B.say('Four Signs', 'Home.'); B.say('Quill', 'That is your old company, {n}. Do not kill anybody. Take a leg and they sit. And your other half knows words now, so talk to it: point at one of them and say it.');
    },
    act(B) { const Z = B.pal7, c = Z.cool - B.t, f = subTalk(B); return c > 0 ? 'Talk ' + Math.ceil(c) : 'Talk'; },
    use(B) {
      const Z = B.pal7; if (Z.form || B.t < Z.cool) return; const f = subTalk(B); if (!f) { B.toast('Point at one of them nearby', '#f0c876'); return Snd.play('ui', .4); } const w = f.sit ? 'NOT' : 'DOWN', e = f.e; Z.cool = B.t + (B.sub.sulk ? SUB_F.sulk : SUB_F.pause); B.subShow(w, 2.5); B.subLearn(w); Snd.play('knock');
      if (f.sit) { f.arg = Z.arg = B.t + SUB_F.argue; e.side = 0; e.safe = 1e9; e.asleep = true; e.ugh = 0; if (B.pickT === e) B.pickT = null; if (B.comms.length < 2) B.say('Four Signs', B.once('fine') ? 'Fine. Your ugly.' : pick(['Not that one. Fine.', 'You have too many of these.', 'Ugly, but yours.'])); } else { f.mark = B.t + SUB_F.mark; if (B.comms.length < 2) B.say('Four Signs', pick(['Down. Sit.', 'Legs first. Then tea.', 'Down. I heard you.'])); }
    },
    legs(B, m) { const Z = B.pal7; for (const t of ['B', 'M']) m.ammo[t] = Math.max(m.ammo[t], m.ammoX[t] * SUB_F.shells); if (Z.form || Z.arg > B.t) for (const w of m.w) if (Z.form || B.subHolds(w.comp)) { w.cd = Math.max(w.cd, .1); w.beam = 0; } },
    tick(B, dt = 1 / 60) {
      const Z = B.pal7, m = B.me, t = B.t; if (B.over) return ''; for (const { e, sit } of Z.f) if (sit && !e.dead) { e.down = 1; e.heat = e.st.cap * .5; e.v = e.vx = e.vy = 0; } if (Z.form) return this.form(B);
      if (Z.i < SUB_COME.length && (t > SUB_COME[Z.i][0] || Z.i && t > Z.next && Z.f.every(f => f.told))) { const L = SUB_COME[Z.i++][1]; L.forEach((k, i) => { const [n, id] = SUB_CREW[k], e = B.join(id, 1, m.x - 520 < 60 ? m.x + 520 : m.x - 520, m.y + (L.length > 1 ? i ? 130 : -130 : 30), { pal: ALLY_PAL[k % 2], name: n, diff: crew(SUB_F.dmg + SUB_F.more * (3 - B.cfg.rooms.filter(c => c !== 'LL' && c !== 'CT').length), .8) }); e.met = true; e.arn.CT = e.arx.CT *= SUB_F.core; e.str.CT = e.stx.CT *= SUB_F.core; for (const c of ['LL', 'RL']) e.lo.items[c] = e.lo.items[c].filter(i => !ITEMS[i.id].ammo); e.ai.order = m; e.f7 = { n, e, sit: 0, arg: 0, mark: 0, ok: false }; Z.f.push(e.f7); }); Snd.play('warn'); B.toast(L.map(k => SUB_CREW[k][0]).join(' and ') + (L.length > 1 ? ' are here' : ' is here'), '#a9d4ee'); if (Z.i === 1) B.say('Nettle', 'That is {n}\'s machine. Put it out.'); if (Z.i === 2) B.say('Sedge', 'It walks like {n}. I do not like that one bit.'); if (Z.i === 3) B.say('Corbin', '{n} took two sugars. Ask it about the sugars.'); }
      for (const f of Z.f) { if (f.e.dead) { B.fail = f.n + ' knew your voice'; return 'loss'; } if (f.sit && !f.told) { f.told = true; Z.next = t + 8; if (B.once('sit')) B.say('Quill', f.n + ' is down. But your other half still wants to finish it. Point there and tell it no.'); } if (f.arg && !f.ok && t > f.arg) { f.ok = true; B.toast(f.n + ' is safe', '#a8f0c8'); Snd.play('ok'); } if (!f.arg && subCore(f.e) < SUB_F.low && !f.low) { f.low = true; B.toast(f.n + ' will not take much more', '#e8553a'); Snd.play('warn'); } }
      if (Z.f.length === SUB_CREW.length && Z.f.every(f => f.ok)) return this.form(B); if (!m.w.some(w => m.str[w.comp] > 0)) { B.fail = 'Nothing was left to argue with'; return 'loss'; }
      if (t > SUB_F.end - 45 && B.once('late')) B.say('Quill', 'The rest of the company is on the road, {n}. Less than a minute.'); if (t > SUB_F.end) { B.fail = 'The rest of the company came up the street'; return 'loss'; } return '';
    },
    // Five people read a form to you. It is said once.
    form(B) {
      const Z = B.pal7; B.me.safe = 1e9; if (!Z.form) { Z.form = 1; B.shots = []; B.comms = []; B.sub.box = null; B.say('Nettle', 'Stop. Stop! It is {n} in there.'); B.say('The Medic', 'Hold still. I have to read this. Name: {n}. Time: ten past four, on this street.'); B.say('The Medic', 'You died here. I signed it. I am sorry.'); B.say('Quill', 'It is copying your form. Name. Time. One sign is in both, the one I left out. That is an M.'); return ''; }
      if (B.comms.length) return ''; if (Z.form > 1) return 'win'; Z.form = 2; B.subLearn('HOME'); B.subShow('HOME', 6); B.say('Four Signs', 'Home.'); B.say('Quill', 'Every morning, {n}. Before it was rude to anybody. It said home.'); return '';
    },
    paint(B, x) {
      const Z = B.pal7, m = B.me, t = B.t; B.subNight(x, this.night); for (const o of B.lamps_) { const f = .9 + Math.sin(t * 6 + o.x) * .1; B.subGlow(x, o.x, o.y, 44, 84, .22 * f); B.subGlow(x, o.x, o.y, 44, 20, .5 * f, '#ffe9b8'); } if (B.pic || m.dead) return; const on = !Z.form && subTalk(B);
      for (const f of Z.f) { const e = f.e; if (!f.ok && !e.vis && e.side) continue; const p = B.scr(e.x, e.y, e.hgt / .72 + 30); if (p[0] < -99) continue; const X = p[0] | 0, Y = p[1] | 0, q = subCore(e), s = f.ok ? 'Safe' : f.arg ? 'Arguing' : f.mark > t ? 'Legs, ' + Math.ceil(f.mark - t) : f.sit ? 'Sits' : ''; text(x, f.n + (s ? ': ' + s : ''), X, Y - 8, f.ok ? '#a8f0c8' : '#a9d4ee', .5); if (!f.ok) { x.fillStyle = '#0d0708'; x.fillRect(X - 17, Y, 34, 5); x.fillStyle = q < SUB_F.low ? '#e8553a' : '#a8f0c8'; x.fillRect(X - 16, Y + 1, 32 * clamp(q, 0, 1) | 0, 3); if (q < SUB_F.low) text(x, 'Hurt', X + 20, Y, '#e8553a'); } if (f === on && t > Z.cool) { const w = 'Say ' + subSay(f.sit ? 'NOT' : 'DOWN', B.sub.know); x.fillStyle = '#1a0d10e0'; x.fillRect(X - textW(w) / 2 - 4 | 0, Y - 21, textW(w) + 8, 10); text(x, w, X, Y - 18, '#ffce6a', .5); } }
    },
    goal: B => B.pal7.form ? 'Hold still' : `Sit them down. Sitting ${B.pal7.f.filter(f => f.sit).length}, safe ${B.pal7.f.filter(f => f.ok).length} of 5`, marks: B => B.pal7.form ? [] : B.pal7.f.filter(f => !f.arg).map(f => f.e), unmarked: true,
  },
  {
    title: 'Separate Beds', biome: 'yard', map: 'open', weather: 'clear', seed: 70008, foe: crew(.35, .6), won: 'Two beds, one light', night: '#0a0a1e78', scenery: [], away: true,
    brief: 'It wants an hour to itself. It has never walked alone, so it does what you do, the other way round. Do not go far. It gets dark out there.',
    after: 'It came back in without knocking. It said that you snore.',
    setup(B) {
      const N = SUB_B, Y = N.y; B.subSetup(150, Y + 88, 0); for (const o of [...B.props]) { B.idx(o, false); B.props.splice(B.props.indexOf(o), 1); } B.navDirty = true; const Z = B.bed8 = { i: 0, d: N.dark, q: [], doors: [], guards: [], hold: 0, loud: -9, dark: false };
      subWall(B, 0, Y, N.gap - N.half, Y); subWall(B, N.gap + N.half, Y, MAPW, Y);
      for (const [X, a, b] of SUB_DOORS) { const S = Y + a, T = Y - b; subWall(B, X, Y + 7, X, S - N.half); subWall(B, X, S + N.half, X, MAPH); subWall(B, X, T + N.half, X, Y - 7); subWall(B, X, 0, X, T - N.half); Z.doors.push([...subWall(B, X, S - N.half, X, S + N.half, true), ...subWall(B, X, T - N.half, X, T + N.half, true)]); }
      subWall(B, 427, Y + N.shelf, 793, Y + N.shelf); subWall(B, 1310, Y + N.shelf, 1553, Y + N.shelf);
      const lo = subLo(), it = Z.it = new Mech(CHASSIS.templar, lo, 0, 150, Y - 88, palOf('#8a6a3a', '#e0b860', 'gAmber'), null); it.bed = true; it.name = 'Your other half'; it.leg = it.torso = it.aimA = 0; it.met = true; it.ten = B.sub.has.size + 2; B.me.ten = 0; B.tune(it); for (const c of COMPS) it.str[c] = it.stx[c] *= N.hull; it.w = it.w.filter(w => B.sub.has.has(w.comp) || w.comp === 'RT'); B.mechs.push(it);
      for (const [id, x, y] of [['jackal', 1118, Y + 480], ['rifles', 1118, Y - 480], ['jackal', 1264, Y + 250], ['whippet', 1496, Y - 420]]) { const e = B.join(id, 1, x, y, { name: 'Guard' }); e.st.speed = 1; e.leg = e.torso = Math.PI; Z.guards.push(e); } Z.foes = [...Z.guards];
      B.say('Four Signs', 'Home.'); B.say('Quill', 'It copies you, {n}. Like a mirror with opinions.'); B.say('Quill', 'It is behind that wall. The little house is where it would stand on your side. You to the ring, it to the square. Then knock.');
    },
    act: () => 'Knock',
    use(B) {
      const Z = B.bed8, L = Z.doors[Z.i]; if (!L || B.t < (Z.useT || 0)) return; Z.useT = B.t + .4; const q = bedAt(B); Snd.play('knock'); if (!q.me || !q.it) { B.toast(q.me ? 'It is not at its door yet' : q.it ? 'You are not at your door yet' : 'Neither of you is at the door', '#f0c876'); return Snd.play('no', .4); }
      for (const o of L) { B.idx(o, false); B.props.splice(B.props.indexOf(o), 1); B.burst(o.x, o.y, 8, '#c8a868', 60, 60, 10); } B.navDirty = true; Z.i++; Snd.play('crash', .6); B.toast(Z.i < SUB_DOORS.length ? `Door ${Z.i} of ${SUB_DOORS.length} is open` : 'The last door is open', '#a8f0c8');
      if (Z.i === 1) B.say('Quill', 'The next two doors do not face each other. Lean on the wall in your half. You stop, and it walks on. When the line at the top says In Step, come back up to your door.'); if (Z.i === 2) B.say('Quill', 'Both of you against the middle wall, and you are level again. Then straight out. It is dark that far from each other, so be quick.'); if (Z.i === 3) B.say('Quill', 'Up to the middle wall first, {n}, then lean on the lower one again. Until In Step, and that is a long way this time.');
      if (Z.i === SUB_DOORS.length) { ['rifles', 'jackal', 'whippet'].forEach((id, k) => { for (const s of [1, -1]) { const e = B.join(id, 1, MAPW - 64, SUB_B.y + s * (330 + k * 110), { wear: 1, name: 'Raider' }); Z.foes.push(e); } }); B.toast('Raiders from the east', '#e8553a'); Snd.play('warn'); B.say('Quill', 'The wall has a gap past that door. Meet it there, and stand still until it is back in.'); }
    },
    // The other machine: what you do, mirrored across the wall. Its guns find their own way.
    mirror(B, it, dt) {
      const Z = B.bed8, m = B.me, N = SUB_B; Z.q.push(m.down || m.dead ? [0, 0] : [m.ix, m.iy]); const [a, b] = Z.q.length > (B.sub.sulk ? N.late * 60 : 0) ? Z.q.shift() : [0, 0]; it.ix = a; it.iy = -b; if (Z.i >= SUB_DOORS.length && Z.far < N.near && !B.los(it.x, it.y, m.x, m.y, true)) { const q = Z.far > 34 ? 1 / Z.far : 0; it.ix = (m.x - it.x) * q; it.iy = (m.y - it.y) * q; /* close to you, past the last door, it comes by itself */ } it.aimA = -m.aimA; it.trig = 0; it.st.speed = m.st.speed; for (const t of ['B', 'M']) it.ammo[t] = it.ammoX[t];
      const L = B.mechs.filter(e => e.side && !e.dead && e.vis).map(e => [Math.hypot(e.x - it.x, e.y - it.y), e]).sort((p, q) => p[0] - q[0]); for (const w of it.w) { const R = w.d.rng * it.st.rng * .92, o = L.find(([d, e]) => d < R && !B.los(it.x, it.y, e.x, e.y, true))?.[1]; w.own = o ? Math.atan2(o.y - it.y, o.x - it.x) : null; if (o && w.cd <= 0 && it.heat < it.st.cap * .7) B.fire(it, w); }
    },
    legs(B, m) { for (const o of [m, B.bed8.it]) if (!o.dead) for (const c of ['LL', 'RL']) o.str[c] = Math.max(o.str[c], o.stx[c] * SUB_B.leg); },
    fired(B, m) { if (m === B.me) B.bed8.loud = B.t; },
    fall(B) { B.fail = 'Nobody came home'; return 'loss'; },
    tick(B, dt = 1 / 60) {
      const Z = B.bed8, N = SUB_B, m = B.me, it = Z.it, t = B.t, D = Math.hypot(m.x - it.x, m.y - it.y); if (B.over) return ''; if (it.dead) { B.fail = 'Nobody came home'; return 'loss'; } Z.far = D;
      // Without it you are a wreck that stands about: nobody on your side shoots at you, unless you have just fired.
      Z.dark = D > N.lit; if (Z.dark !== Z.was) { Z.was = Z.dark; if (Z.dark) Z.times = (Z.times || 0) + 1; }
      if (Z.dark && B.once('dark')) { const L = B.comms.filter(c => /to the ring/.test(c.s)); B.comms = []; B.say('Quill', 'Too far apart, {n}. Back to the wall. You have twelve seconds.'); for (const c of L) { c.t = 0; B.comms.push(c); } Z.wait = t + 3; Snd.play('warn'); } if (Z.dark && Z.times > 1 && B.once('wreck')) B.say('Quill', 'They look straight past you. To them that is a wreck without a light.');
      const d0 = Z.d; Z.d = clamp(Z.d + (Z.dark ? t < Z.wait ? 0 : -dt : N.fill * dt), 0, N.dark); if (Z.dark && Z.d < 4 && Math.ceil(Z.d) !== Math.ceil(d0)) Snd.play('knock', .9); if (Z.d <= 0) { B.fail = 'Twelve seconds were too long'; return 'loss'; }
      const hide = Z.dark && t > Z.loud + N.loud; Z.hide = hide; for (const e of Z.foes) { if (e.dead) continue; const mine = e.y > N.y, q = mine && hide; if (q !== e.ai.passive) { e.ai.passive = q; e.ai.tgt = null; e.ai.think = 0; } e.ai.order = mine ? m : it; if (q) { e.ai.path = []; e.ai.goal = null; } }
      // Back in, where the wall is open.
      if (Z.i >= SUB_DOORS.length) { const at = D < N.meet && Math.min(m.x, it.x) > SUB_DOORS[3][0] + 10; Z.hold = at ? Z.hold + dt : Math.max(0, Z.hold - dt); if (at && B.once('hi')) B.say('Four Signs', 'You again. Good.'); if (Z.hold >= N.hold) { it.safe = m.safe = 1e9; B.mechs.splice(B.mechs.indexOf(it), 1); m.ten = B.sub.has.size + 2; B.burst(m.x, m.y, 20, '#ffce6a', 80, 80, 20); return 'win'; } }
      if (t > N.end - 60 && B.once('late')) B.say('Quill', 'It gets light in a minute, {n}. Then they can see both of you.'); if (t > N.end) { B.fail = 'It got light, and there were still two beds'; return 'loss'; } return '';
    },
    paint(B, x) {
      const Z = B.bed8, N = SUB_B, m = B.me, it = Z.it, t = B.t, f = clamp(1 - Z.d / N.dark, 0, 1); x.fillStyle = this.night; x.fillRect(0, 0, B.lw, B.lh); if (Z.dark) { x.fillStyle = '#05030a'; x.globalAlpha = .18 + .42 * f; x.fillRect(0, 0, B.lw, B.lh); x.globalAlpha = 1; } if (!B.over) B.subGlow(x, it.x, it.y, it.hgt * .6, it.r * 3, .34); if (!Z.dark && !m.dead) B.subGlow(x, m.x, m.y, m.hgt * .6, m.r * 2, .22); for (const e of Z.foes) if (!e.dead && e.vis) B.subGlow(x, e.x, e.y, e.hgt * .6, 20, .3, '#ff6a4a');
      if (B.pic || m.dead || B.over) return; const fy = y => 2 * N.y - y, far = Z.i < SUB_DOORS.length; if (!B.fp) { x.fillStyle = '#d8ccb0'; subRing(B, x, m.x, m.y, 20, 9, 2); }
      if (far) { const a = subSpot(Z.i), b = subSpot(Z.i, true), at = bedAt(B), u = .6 + Math.sin(t * 5) * .4, P = B.subEdge(a.x, a.y), Q = B.subEdge(b.x, fy(b.y)); if (P[2] && Q[2] && Math.hypot(P[0] - Q[0], P[1] - Q[1]) < 30) { const y = (P[1] + Q[1]) / 2 | 0; P[1] = y + 9; Q[1] = y - 9; } /* never one on the other */ x.fillStyle = at.me ? '#a8f0c8' : '#d8ccb0'; if (!P[2]) { subRing(B, x, a.x, a.y, 24, 8, 2); subRing(B, x, a.x, a.y, 24 + 5 * u, 14, 2); } else { x.fillRect(P[0] - 5, P[1] - 5, 11, 2); x.fillRect(P[0] - 5, P[1] + 4, 11, 2); x.fillRect(P[0] - 5, P[1] - 5, 2, 11); x.fillRect(P[0] + 4, P[1] - 5, 2, 11); } B.subTag(x, 'You', P[0], P[1] + (P[2] ? 9 : 14), at.me ? '#a8f0c8' : '#d8ccb0');
        x.fillStyle = at.it ? '#a8f0c8' : '#ffce6a'; if (!Q[2]) for (let k = -24; k <= 24; k += 6) for (const [X, Y] of [[k, -24], [k, 24], [-24, k], [24, k]]) { const p = B.scr(b.x + X, fy(b.y) + Y, 0); if (p[0] > -99) x.fillRect(p[0] | 0, p[1] | 0, 3, 3); } else x.fillRect(Q[0] - 5, Q[1] - 5, 11, 11); B.subTag(x, 'It', Q[0], Q[1] - (Q[2] ? 16 : 26), at.it ? '#a8f0c8' : '#ffce6a'); }
      else { const p = B.subEdge(N.gap, N.y, 20); if (Math.hypot(m.x - N.gap, m.y - N.y) > 70) B.subTag(x, 'Gap', p[0], p[1], '#ffce6a'); if (Z.hold > 0) { vBar(B, x, m.x, m.y, m.hgt + 26, Z.hold / N.hold); } }
      if (it.y < N.y) { const h = B.subEdge(it.x, fy(it.y), 4); subHouse(x, h[0], h[1], h[2] ? '#c8923a' : '#ffce6a'); }
      if (Z.dark || Z.d < N.dark - .05) { const p = B.fp ? [B.lw / 2, B.subSeat(.2, .58)] : B.scr(m.x, m.y, m.hgt + 16), X = p[0] | 0, Y = p[1] - 8 | 0, h = Z.d < 4; x.fillStyle = '#0d0708'; x.fillRect(X - 23, Y, 46, 6); x.fillStyle = h ? '#e8553a' : '#ffce6a'; x.fillRect(X - 22, Y + 1, 44 * Z.d / N.dark | 0, 4); if (Z.dark) text(x, 'Dark ' + Math.ceil(Z.d), X, Y - 9, h ? '#ff8a68' : '#fff6c8', .5); }
    },
    rows: () => 12, panel(B, x, W, H, small) { const Z = B.bed8, q = bedAt(B), o = Z.i >= SUB_DOORS.length, off = o ? 0 : bedOff(B); let X = small ? W / 2 - 78 | 0 : 6; const Y = small ? 87 : 38; for (const [n, on] of [['You', q.me], ['It', q.it]]) { const s = o ? on || Z.far < SUB_B.meet ? 'Together' : 'Apart' : on ? 'At the door' : n === 'You' ? 'Not yet' : Math.abs(Z.it.x - B.me.x) > 34 ? Z.it.x < B.me.x ? 'Behind you' : 'Ahead of you' : Math.abs(off) < 15 ? 'In step' : Math.abs(off) + (off < 0 ? ' too near' : ' too far'), k = on || o && Z.far < SUB_B.meet; text(x, n, X, Y, '#d8ccb0'); const w = textW(n); x.fillStyle = k ? '#a8f0c8' : '#2e3a44'; x.fillRect(X + w + 2, Y - 2, textW(s) + 4, 9); text(x, s, X + w + 4, Y, k ? '#14100c' : '#a8dcf0', 0, false); X += w + textW(s) + 14; } },
    goal: B => B.bed8.i < SUB_DOORS.length ? `Both to your doors, door ${B.bed8.i + 1} of ${SUB_DOORS.length}` : 'Meet it at the gap in the wall', marks: B => B.bed8.foes.filter(e => !e.dead && e.vis && e.y > SUB_B.y && Math.hypot(e.x - B.me.x, e.y - B.me.y) < 420), unmarked: true,
  },
  {
    title: 'The Landlord Wants It Back', biome: 'waste', map: 'open', weather: 'clear', seed: 70009, foe: crew(.35, .6), won: 'Paid in stone', night: '#1c0e2448', scenery: [],
    brief: 'A street has come for its rent. By its rules it owns whoever lives in a wreck, and whatever they live in. It does not shoot first. It pulls. Put a stone across the thread.',
    after: 'It moved your seat out of the draught, for the curtains\' sake.',
    setup(B) {
      B.subSetup(896, 850, -Math.PI / 2); for (const o of [...B.props]) { B.idx(o, false); B.props.splice(B.props.indexOf(o), 1); } B.navDirty = true;
      const Z = B.st9 = { stones: SUB_STONES.map(([x, y]) => Object.assign(B.erect('chimney', x, y, 1e6, 30), { cold: 0, at: 0, keep: true })), h: [], th: [], held: {}, s: 420, next: 18, round: 0, out: 0, want: 0, came: 0, miss: 0, last: null }, lo = stock('landlord');
      for (let i = 0; i < 5; i++) { const e = new Mech({ ...CHASSIS.landlord }, lo, 0, ...subRound(Z.s - i * SUB_T.gap).slice(0, 2), ENEMY_PAL[i % 2], null); e.name = 'House ' + (i + 1); e.later = e.proud = e.met = e.empty = e.asleep = true; e.safe = 1e9; e.ins = 0; for (const c of COMPS) { e.arx[c] *= 12; e.stx[c] *= 12; } B.tune(e); e.st.sens = 120; B.mechs.push(e); const h = { e, i, w: [1, 1], has: null, fire: 0, hp: 0 }; Z.h.push(h); this.whole(h); }
      B.say('Four Signs', 'Home.'); B.say('Quill', 'I have read its contract. There is a page on you.'); B.say('Quill', 'A thread hangs high, so get right behind a chimney, with that house on the other side. One chimney, one thread. Then it is cold for a while.'); B.say('Quill', 'When one comes, the two nearest chimneys that still cut get a mark, {n}. Stay behind one until the thread is through.'); B.say('Quill', 'And keep away from the street. Close to it, a thread pulls twice as fast.');
    },
    whole(h) { const e = h.e; for (const c of COMPS) { e.arn[c] = e.arx[c]; e.str[c] = e.stx[c]; } h.hp = sum(COMPS.map(c => e.arn[c] + e.str[c])); },
    // A new thread from a house; c: the room, or 'all' for the last one.
    start(B, h, c) { const Z = B.st9, i = h.w[0] ? 0 : 1, q = { h, i, c, t: -SUB_T.warn, on: false, cut: 0, wait: 0, n: 0, dmg: 0, stone: null, T: c === 'all' ? SUB_T.last : SUB_T.out }; Z.th.push(q); return q; },
    // The window throws: the word, or the name of the room once for a word you do not know.
    call(B, q) { const w = SUB_HAUL[q.c]; if (q.c === 'all') { B.toast('The last window wants your friend', '#e8553a'); B.say('Quill', 'That one is on your other half, {n}. It takes two stones.'); } else { B.subShow(w, 3.5); B.toast('A thread for your ' + SUB_PART[q.c], '#ffce6a'); B.subLearn(w); } Snd.play('warn', .8); },
    shut(B, q, how) {
      const Z = B.st9, { h } = q; h.w[q.i] = 0; Z.out++; B.burst(h.e.x, h.e.y, 16, '#ffce6a', 90, 80, 40); Snd.play('ok'); B.toast(`${how}. Window ${Z.out} of 10 is out`, '#a8f0c8'); this.off(B, q); if (!h.w[0] && !h.w[1]) { h.e.ch.look = { ...h.e.ch.look, ten: 0 }; h.e.key = ''; if (h.has) { const c = h.has, m = B.me; if (c !== 'CT') m.str[c] = Math.max(m.str[c], m.stx[c] * .5); delete Z.held[c]; h.has = null; B.toast(`Your ${SUB_PART[c]} is back`, '#a8f0c8'); } }
      for (const n of [5, 8]) if (Z.out >= n && B.once('b' + n)) { const m = B.me, s = m.x > MAPW / 2 ? -1 : 1, e = B.join('jackal', 1, m.x + s * 560, m.y + 60, { name: 'Bailiff' }); e.ten = 2; e.proud = true; e.ins = 0; e.ai.order = m; B.toast('A bailiff comes from the ' + (s > 0 ? 'east' : 'west'), '#e8553a'); Snd.play('warn'); }
    },
    off(B, q) { const Z = B.st9, e = q.h.e; Z.th.splice(Z.th.indexOf(q), 1); e.side = 0; e.later = true; e.safe = 1e9; if (B.pickT === e) B.pickT = null; this.whole(q.h); if (!Z.th.length && !Z.want) Z.next = B.t + SUB_T.peace; },
    chill(B, o) { o.cold = SUB_T.cold; const L = B.st9.stones.filter(o => o.cold > 0).sort((a, b) => a.cold - b.cold); while (B.st9.stones.length - L.length < SUB_T.warm) L.shift().cold = 0; B.burst(o.x, o.y, 14, '#a8dcf0', 60, 60, 50); Snd.play('crash', .5); },
    legs(B, m) { const Z = B.st9; if (Z.held.CT) m.heat = Math.max(m.heat, m.st.cap * .5); if (Z.last?.on) for (const w of m.w) if (B.subHolds(w.comp)) { w.cd = Math.max(w.cd, .1); w.beam = 0; } },
    tick(B, dt = 1 / 60) {
      const Z = B.st9, N = SUB_T, m = B.me, t = B.t; if (B.over) return ''; const move = t > N.hush && !Z.th.some(q => q.on || q.t > -N.warn); /* the street stands while Quill explains */ if (move) Z.s += N.pace * dt;
      for (const h of Z.h) { const [x, y, a] = subRound(Z.s - h.i * N.gap), e = h.e; e.x = x; e.y = y; e.kx = e.ky = 0; e.leg += clamp(angDiff(a, e.leg), -2 * dt, 2 * dt); e.torso = e.aimA = e.leg; e.v = move ? N.pace : 0; e.heat = 0; }
      for (const o of Z.stones) { if (o.cold > 0) o.cold = Math.max(0, o.cold - dt); o.at = 0; }
      // Who throws next: three single threads, then two at a time, from both ends of the street.
      const lit = Z.h.filter(h => h.w[0] || h.w[1]), free = lit.filter(h => !Z.th.some(q => q.h === h)); if (!Z.th.length && !Z.want && t > Z.next) { if (subLit9(B) === 1) { Z.last = this.start(B, lit[0], 'all'); } else { Z.round++; Z.want = Math.min(Z.round > 3 ? 2 : 1, subLit9(B) - 1, subWants(B).length); Z.when = t; } }
      if (Z.want && t > Z.when) { const L = subWants(B), h = Z.th.length ? free.at(-1) : free[0]; Z.want--; Z.when = t + N.second; if (L.length && h) this.start(B, h, pick(L)); else if (!Z.th.length) Z.next = t + 1; }
      for (const q of [...Z.th]) {
        const e = q.h.e, D = Math.hypot(e.x - m.x, e.y - m.y); if (!q.on) {
          const o = subCross(B, e.x, e.y, m.x, m.y, true); if (q.t <= -N.warn && o) { if ((q.wait += dt) < N.wait) continue; this.chill(B, o); B.toast('It is tired of waiting. That stone is cold', '#a8dcf0'); } if (q.t <= -N.warn) this.call(B, q); q.t += dt; if (q.t < 0) continue; q.on = true; q.t = 0; e.side = 1; e.later = false; e.safe = 0; this.whole(q.h); Snd.play('arc', .7); }
        q.t += dt * (D < N.near ? 2 : 1); const a = Math.atan2(e.y - m.y, e.x - m.x); m.x = clamp(m.x + Math.cos(a) * N.pull * dt, m.r, MAPW - m.r); m.y = clamp(m.y + Math.sin(a) * N.pull * dt, m.r + 14, MAPH - m.r);
        const o = subCross(B, e.x, e.y, m.x, m.y, true); if (o && o === q.stone) q.cut += dt; else q.cut = Math.max(0, q.cut - dt * 2); q.stone = o; if (o) o.at = q.cut / N.cut; q.dmg = q.h.hp - sum(COMPS.map(c => e.arn[c] + e.str[c]));
        let hit = ''; if (q.cut >= N.cut) { this.chill(B, o); q.cut = 0; q.n++; hit = 'Cut on the stone'; } else if (q.dmg >= N.hurt) { this.whole(q.h); q.n++; hit = 'Shot out'; } if (hit) { if (q.c !== 'all' || q.n > 1) { this.shut(B, q, hit); if (q.c === 'all') { B.comms = []; B.say('Four Signs', 'Home. Idiot.'); return 'win'; } } else B.toast('Half of it is cut', '#a8f0c8'); continue; }
        if (q.t < q.T) continue; if (q.c === 'all') { B.fail = 'It went without its coat'; return 'loss'; } const c = q.c; if (q.h.has || Z.held[c]) { this.off(B, q); continue; }
        const had = Math.min(m.str.CT, m.stx.CT * .5); /* the reactor stays in, and nothing heals it */ m.str[c] = m.arn[c] = 0; for (const w of m.w) if (w.comp === c) w.beam = 0; if (c === 'CT') m.str.CT = had; Z.held[c] = true; q.h.has = c; q.h.fire = t + N.fire; Z.miss++; B.shake = 7; B.boom(m.x, m.y, 20); Snd.play('crash'); B.toast(`House ${q.h.i + 1} has your ${SUB_PART[c]}`, '#e8553a'); if (B.once('took')) B.say('Quill', 'Put both windows of that house out, {n}, and you get it back.'); this.off(B, q); if (m.str.LL <= 0 && m.str.RL <= 0) { B.fail = 'It has both legs now, and a house does not go far without'; return 'loss'; }
      }
      // A house that has a room of yours uses it, and says so first.
      for (const h of Z.h) if (h.has && t > h.fire) { const D = Math.hypot(h.e.x - m.x, h.e.y - m.y); if (D > N.reach || B.los(h.e.x, h.e.y, m.x, m.y, true)) { h.fire = t + .7; continue; } h.fire = t + N.fire; B.beams.push({ zap: true, x: h.e.x, y: h.e.y, z: 30, X: m.x, Y: m.y, t: .22, T: .22 }); Snd.play('arc', .7); B.wound(m, N.dmg, (m.x - h.e.x) / D, (m.y - h.e.y) / D, m.x, m.y, null); if (B.over || m.dead) return ''; }
      if (t > N.end - 60 && B.once('late')) B.say('Quill', 'The office opens in a minute, {n}. Then it does not need a thread, only a form.'); if (t > N.end) { B.fail = 'The office opened, and the street had it in writing'; return 'loss'; } return '';
    },
    paint(B, x) {
      const Z = B.st9, N = SUB_T, m = B.me, t = B.t; B.subNight(x, this.night); for (const o of Z.stones) if (!(o.cold > 0)) { B.subGlow(x, o.x, o.y + 18, 16, 44, .26, '#ff9a48'); }
      for (const h of Z.h) for (const i of [0, 1]) if (h.w[i]) B.subGlow(x, h.e.x + (i ? 11 : -11), h.e.y, 40, Z.th.some(q => q.h === h && q.i === i) ? 34 : 15, .4); if (m.dead) return;
      // The threads themselves.
      for (const q of Z.th) if (q.on) { const e = q.h.e, a = m.torso + ({ LEFT: -1.57, RIGHT: 1.57 }[SUB_HAUL[q.c]] ?? 0), k = /^(LEFT|RIGHT)$/.test(SUB_HAUL[q.c]) ? 13 : 0, X = m.x + Math.cos(a) * k, Y = m.y + Math.sin(a) * k, D = Math.hypot(X - e.x, Y - e.y), n = D / 5 | 0, ha = B.land(e.x, e.y), hb = B.land(X, Y); /* straight, whatever the land does */ for (const s of q.c === 'all' ? q.n ? [0] : [-4, 4] : [0]) { const ox = -(Y - e.y) / D * s, oy = (X - e.x) / D * s; for (let i = 1; i <= n; i++) { const f = i / n, u = lerp(e.x, X, f) + ox, v = lerp(e.y, Y, f) + oy, p = B.scr(u, v, lerp(40 + ha, 20 + hb, f) - B.land(u, v)); if (p[0] < -9 || p[1] < -9 || p[0] > B.lw + 9 || p[1] > B.lh + 9) continue; x.fillStyle = q.stone ? '#a8f0c8' : (i - t * 30 | 0) % 7 ? '#ffce6a' : '#fffbe0'; x.fillRect(p[0] | 0, p[1] | 0, 2, 2); } } }
      if (B.pic) return;
      for (const o of Z.stones) { const p = B.scr(o.x, o.y, 84); if (p[0] < -40 || p[0] > B.lw + 40 || p[1] < -20 || p[1] > B.lh + 20) continue; const X = p[0] | 0, Y = p[1] | 0; if (o.cold > 0) { x.fillStyle = '#0d0708'; x.fillRect(X - 6, Y - 6, 13, 13); x.fillStyle = '#a8dcf0'; for (let i = -4; i < 5; i++) { x.fillRect(X + i, Y + i, 2, 2); x.fillRect(X - i, Y + i, 2, 2); } text(x, String(Math.ceil(o.cold)), X, Y - 15, '#a8dcf0', .5); } else if (o.at > 0) vBar(B, x, o.x, o.y, 84, o.at); }
      for (const h of Z.h) { const q = Z.th.find(q => q.h === h && q.t > -N.warn), D = Math.hypot(h.e.x - m.x, h.e.y - m.y); if (q) { const p = B.subEdge(h.e.x, h.e.y, 74), s = q.on ? String(Math.ceil((q.T - q.t) / (D < N.near ? 2 : 1))) : 'Window', hot = q.on && q.T - q.t < 4; if (q.on || t * 5 & 1) { x.fillStyle = hot ? '#e8553a' : '#ffce6a'; x.fillRect(p[0] - 5, p[1] - 5, 11, 11); x.fillStyle = '#1a0d10'; x.fillRect(p[0] - 1, p[1] - 5, 2, 11); x.fillRect(p[0] - 5, p[1] - 1, 11, 2); } B.subTag(x, s + (q.on && D < N.near ? ', close' : ''), p[0], p[1] + 9, hot ? '#ff8a68' : '#ffce6a'); if (q.dmg > 1) vBar(B, x, h.e.x, h.e.y, 64, q.dmg / N.hurt); } else if (h.has && D < N.reach + 130) { const p = B.subEdge(h.e.x, h.e.y, 74); B.subTag(x, 'Your ' + SUB_PART[h.has], p[0], p[1], D < N.reach ? '#ff8a68' : '#a9d4ee'); } }
      for (const q of Z.th) if (q.on) { const p = B.fp ? [B.lw / 2, B.subSeat(.3)] : B.scr(m.x, m.y, m.hgt + 4); if (p[0] > -99) { const k = Z.th.filter(q => q.on).indexOf(q); text(x, String(Math.ceil((q.T - q.t) / (Math.hypot(q.h.e.x - m.x, q.h.e.y - m.y) < N.near ? 2 : 1))), p[0] + 22 + k * 16 | 0, p[1] | 0, q.T - q.t < 4 ? '#ff8a68' : '#ffce6a', .5); } }
    },
    // Every room it lives in, and where that is now.
    state(B, c) { const Z = B.st9; return Z.held[c] ? 'Pulled' : B.me.str[c] <= 0 ? 'Gone' : 'Here'; },
    list: (B, short) => [...B.sub.has].map(c => [c, c === 'LL' ? 'Legs' : { LA: 'L arm', RA: 'R arm', LT: 'L ', RT: 'R ', CT: 'Heat' }[c] + (/T$/.test(c) && c !== 'CT' ? short ? 'shld' : 'shoulder' : '')]),
    rows: () => 21, panel(B, x, W, H, small) { const L = this.list(B, W < 410).map(([c, s]) => { const n = ['LL', 'RL'].filter(c => B.me.str[c] > 0).length, k = c === 'LL' ? n > 1 ? 'Both' : n ? 'One' : 'None' : this.state(B, c); return [s, k, textW(s), textW(k)]; }); for (let r = 0; r * 3 < L.length; r++) { const R = L.slice(r * 3, r * 3 + 3); let X = small ? (W - sum(R.map(q => q[2] + q[3] + 12)) + 6) / 2 | 0 : 6; const Y = (small ? 88 : 39) + r * 10; for (const [s, k, a, b] of R) { const on = k === 'Here' || k === 'Both'; text(x, s, X, Y, '#d8ccb0'); x.fillStyle = on ? '#ffce6a' : '#5a1a14'; x.fillRect(X + a + 2, Y - 2, b + 4, 9); text(x, k, X + a + 4, Y, on ? '#1a0d10' : '#ffb0a0', 0, false); X += a + b + 12; } } },
    goal: B => `Windows ${B.st9.out} of 10` + (B.st9.last ? ', the last one' : ''), marks: B => B.st9.th.length ? subNear(B) : [], unmarked: true,
  },
  {
    title: 'Notice', biome: 'city', map: 'open', weather: 'clear', seed: 70001, arcs: B => B.cue.old && !B.no10.q && !B.sub.both && (!B.no10.v || B.no10.v.fired), foe: crew(.4, .6), won: 'No squad on this street', night: '#0a122c68',
    brief: 'The field from the first minute, from the other side. Your own machine still lies there, somebody standing over it. This time you are told what comes next.',
    after: 'They took their guns and went. Nobody has asked for the street back.',
    setup(B) {
      const N = SUB_V, ask = B.cfg.ask; B.subSetup(ask ? 500 : 1560, ask ? 960 : 330, ask ? 2.5 : Math.PI / 2); B.sub.know.add('HOME'); /* they have cleared their field of fire */ for (const o of [...B.props]) if (!o.p.hard || o.p.hard < 9 || Math.hypot(o.x - 310, o.y - 1010) < 200) if (Math.abs(o.x - 360) < 360 && Math.abs(o.y - 1010) < 270) { B.idx(o, false); B.props.splice(B.props.indexOf(o), 1); } B.navDirty = true; B.lamps_ = SUB_LAMPS.map(([x, y]) => Object.assign(B.erect('sublamp', x, y, 1e5, 30), { v: 1 })); B.door_ = B.erect('subdoor', 1640, 190, 1e6, 70); B.lamps_.push(Object.assign(B.erect('sublamp', 1570, 236, 1e5, 20), { v: 1 })); B.clearAt(B.me.x, B.me.y, 50);
      const Z = B.no10 = { sq: [], n: ask ? 3 : 0, v: null, next: 0, q: null, end: null, fell: 0, hits: 0, clock: 0, until: 0, was: '', T: v => v.T - N.aim };
      // Your own machine, as it was left, in your paint.
      const o = new Mech(CHASSIS.templar, subLo(), 0, 270, 1130, B.me.pal, null); o.leg = -2; o.torso = -1.4; o.gaveUp = true; for (const c of COMPS) { o.arn[c] *= .2; o.str[c] *= .5; } o.str.LA = o.str.HD = 0; B.clearAt(270, 1130, 46); B.leaveWreck(o); B.old_ = o; subPosts(B);
      [['templar', 372, 920, 'Rifle'], ['templar', 176, 975, 'Rifle'], ['bastion', 300, 1060, 'Sergeant']].forEach(([id, x, y, n], i) => { const k = N.hp[i > 1 ? 1 : 0], e = B.join(id, 1, x, y, { pal: ENEMY_PAL[i], name: n, diff: crew(1, 1) }); e.ai = null; e.bed = e.n10 = e.met = e.kept = true; e.x = x; e.y = y; e.leg = e.torso = e.aimA = -.7; for (const c of COMPS) { e.arn[c] = e.arx[c] *= k; e.str[c] = e.stx[c] *= k; } if (i > 1) { e.safe = 1e9; e.side = 0; e.later = true; /* nobody aims at him yet, and no shot stops at him */ B.tune(e); e.st.sens = 40; Z.boss = e; } Z.sq.push(e); }); subSquad(B);
      B.say('Four Signs', 'Home.'); if (ask) { for (const e of Z.sq) if (e !== Z.boss) { e.gaveUp = true; for (const c of COMPS) { e.arn[c] = 0; e.str[c] *= .4; } e.str.RA = e.str.HD = 0; B.leaveWreck(e); e.dead = true; } B.mechs = B.mechs.filter(e => !e.dead); for (const c of COMPS) { B.me.arn[c] *= .7; B.me.str[c] *= .65; } return this.ask(B); }
      for (const [x, y, L] of [[1370, 620, ['jackal', 'whippet']], [1080, 640, ['jackal', 'rifles']]]) { B.erect('subfire', x, y, 60, 40); L.forEach((id, i) => { const e = B.join(id, 1, x + (i ? 62 : -58), y + 44, { wear: 1, hp: .8, name: 'Looter' }); e.ai.passive = true; e.camp = [x, y]; e.ai.goal = [e.x, e.y]; }); }
      B.say('Quill', 'Your old machine is still down there, {n}, at the far end of the street. So are the three who shot at it.'); B.say('Quill', 'They fire all at once, and your other half hears it before they do. Go where it says. When it says look, stand still. Then they have to load, and that is your turn.');
    },
    // The squad does not walk. It turns to you, and kneels while it loads.
    mirror(B, e, dt) { const m = B.me, v = B.no10.v; e.ix = e.iy = e.trig = e.heat = 0; e.aimA = Math.atan2(m.y - e.y, m.x - e.x); if (v?.fired && B.no10.T(v) < SUB_V.load) { e.crouch = 5; if (Math.random() < dt * 9) B.smoke(e.x + $rand(-10, 10), e.y + $rand(-6, 6), 12, 5, '#b8c0c8'); } },
    act(B) { const Z = B.no10; return Z.q ? 'Say' : Z.end === 1 ? 'Thank you' : Z.end === 0 ? 'Listen' : 'Again'; },
    use(B) {
      const Z = B.no10, v = Z.v; if (Z.q) { if (Z.q.t0 > 0) return; const L = subSays(B); Z.q.i = (Z.q.i + 1) % L.length; Z.q.t = SUB_V.pick; Z.q.idle = 0; return Snd.play('knock', .8); }
      if (Z.end === 1) { Snd.play('knock', .7); if (B.once('ty')) B.say('Quill', 'It says you are welcome. It also says to sit down.'); return; } if (Z.end === 0) { if (!B.comms.length) B.toast('Nobody answers', '#a9d4ee'); return; }
      if (!v || v.fired || v.T < 0 && v.again) { if (B.t > (Z.useT || 0)) { Z.useT = B.t + 1; B.toast('It has nothing to say yet', '#f0c876'); } return Snd.play('ui', .4); } B.subShow(v.w, SUB_V.aim - v.T + 1.3); Snd.play('knock'); if (!v.again) { v.again = true; v.hold = 1; B.toast('They wait for one breath', '#a8f0c8'); }
    },
    legs(B, m, dt) {
      const Z = B.no10, v = Z.v; for (const t of ['B', 'M']) m.ammo[t] = Math.max(m.ammo[t], m.ammoX[t] * .25); if (Z.q) for (const w of m.w) { w.cd = Math.max(w.cd, .1); w.beam = 0; }
      if (Z.end !== 1) return; m.safe = 1e9; const e = Z.boss; B.aim = { x: e.x, y: e.y }; B.lockT = 0; if (v && !v.fired && v.T > .2) { m.ix = m.iy = 0; if (v.kind !== 'look') { const k = v.open.find(k => v.free.includes(k)); if (k && Math.hypot(m.x - v.x, m.y - v.y) < 96) { m.ix = SUB_D[k][0]; m.iy = SUB_D[k][1]; } } }
    },
    // Shot down with nobody in it: once more, and once more, it comes back.
    fall(B) {
      const Z = B.no10; if (Z.end != null && Z.boss.dead) return 'win'; /* both at once: he was the last */ if (Z.end !== 0 || Z.fell > 1) { if (Z.end === 0) B.fail = 'It was your house, and it was dark'; return 'loss'; } if (!Z.dark) { Z.dark = B.t; Z.v = null; B.comms = []; Snd.play('down'); } const T = B.t - Z.dark; if (T > 1.8 && B.once('f1' + Z.fell) || T > 2.4 && B.once('f2' + Z.fell)) Snd.play('knock'); if (T < 3) return '';
      const m = subRise(B, true); m.ten = B.cfg.rooms.length + 2; for (const c of COMPS) { m.arn[c] = m.arx[c] * SUB_V.back; m.str[c] = m.stx[c] * SUB_V.back; } Z.fell++; Z.dark = 0; B.shots = []; B.toasts = []; B.clearAt(m.x, m.y, 30); subPosts(B); B.say('Four Signs', 'Idiot. Home.'); this.ask(B); return '';
    },
    // Everything stops, and it asks.
    ask(B) {
      const Z = B.no10, m = B.me, e = Z.boss; Z.at ??= B.t; Z.hit0 ??= Z.hits; Z.q = { i: -1, t: 0, t0: 1.5, idle: 0 }; Z.v = null; Z.end = null; Object.assign(B.sub, { has: new Set(B.cfg.rooms), sulk: !!B.cfg.sulk, both: false, lend: null, box: null }); m.ten = B.sub.has.size + 2; m.key = ''; for (const o of B.lamps_) o.v = 1; B.shots = []; m.safe = e.safe = 1e9; e.side = 0; e.later = true; m.heat = 0;
      for (const c of COMPS) { e.arn[c] = e.arx[c]; e.str[c] = e.stx[c]; } for (const f of B.mechs) if (f.side && f !== e && !f.dead) { f.side = 0; f.ugly = f.later = true; f.safe = 1e9; f.ai.passive = true; f.ai.goal = [f.x > m.x ? MAPW - 60 : 60, 90]; f.go10 = true; }
      if (!Z.fell) B.comms = B.comms.filter(c => c.s === 'Home.' && B.cfg.ask); B.say('Four Signs', 'Home. Mine or yours?'); if (Z.fell < 1) B.say('Quill', 'It asks whose house this is, {n}. Press Say until you read what you mean, then wait, and it is said.'); B.say('Quill', 'Saying nothing is an answer too.'); Snd.play('knock');
    },
    answer(B, w) {
      const Z = B.no10, m = B.me, e = Z.boss, n = { MINE: 0, YOURS: 1, HOME: 2 }[w]; if (n === undefined) { Z.q.i = -1; Z.q.t = Z.q.idle = 0; B.comms = []; B.say('Quill', 'It says that is not a door.'); return Snd.play('no', .5); }
      Z.q = null; Z.end = n; Z.next = B.t + 3; B.comms = []; e.safe = m.safe = 0; e.side = 1; e.later = false; B.sub.sulk = false; B.sub.lend = null; B.toast('You say: ' + w.toLowerCase(), '#fff6c8'); Snd.play('ok');
      if (!n) { B.sub.has = new Set(); m.ten = 0; m.key = ''; for (const o of B.lamps_) o.v = 0; B.toast('Every gun is yours', '#a8f0c8'); B.say('Quill', 'Your lights went out, {n}. It has left you the keys. Look at the ground, nobody is going to tell you.'); }
      else if (n === 1) { B.sub.has = new Set([...COMPS]); B.sub.has.add('LL'); m.ten = 9; m.key = ''; m.safe = 1e9; B.brain(m, DIFF.medium); m.ai.order = e; Z.until = B.t + SUB_V.yours; B.toast('It has the whole house now', '#ffce6a'); B.say('Quill', 'You can let go of everything, {n}. It says that it will do this.'); }
      else { B.sub.has = new Set(['LL', 'LA', 'RA', 'LT', 'RT', 'CT']); B.sub.both = true; m.ten = 8; m.key = ''; for (const c of COMPS) { const k = SUB_V.mend; m.str[c] = Math.min(m.stx[c], m.str[c] + m.stx[c] * k); m.arn[c] = Math.min(m.arx[c], m.arn[c] + m.arx[c] * k); } B.burst(m.x, m.y, 24, '#ffce6a', 90, 90, 20); B.toast('Every gun listens to both of you', '#ffce6a'); B.say('Four Signs', 'Home.'); }
    },
    tick(B, dt = 1 / 60) {
      const Z = B.no10, N = SUB_V, m = B.me, t = B.t; if (B.over) return ''; const live = Z.sq.filter(e => !e.dead), D = Math.min(...live.map(e => Math.hypot(e.x - m.x, e.y - m.y)));
      for (const e of [...B.mechs]) if (e.go10 && Math.hypot(e.x - m.x, e.y - m.y) > 430) B.mechs.splice(B.mechs.indexOf(e), 1); else if (e.camp && !e.go10 && !e.dead && e.ai.passive && (Math.hypot(e.x - m.x, e.y - m.y) < 270 || wear(e) > (e.w0 ??= wear(e)) + .01)) for (const f of B.mechs) if (f.camp?.[0] === e.camp[0]) { f.ai.passive = false; f.met = true; f.ai.order = m; f.ai.goal = null; }
      // The question. No clock runs while it waits, only its patience.
      if (Z.q) { const q = Z.q, L = subSays(B); m.safe = Z.boss.safe = 1e9; B.shots = B.shots.filter(s => s.side < 0); q.t0 = Math.max(0, q.t0 - dt); if (q.t > 0) { if ((q.t -= dt) <= 0) this.answer(B, L[q.i]); } else if ((q.idle += dt) > N.quiet) this.answer(B, 'MINE'); return ''; }
      if (Z.end === 1) { if (t > Z.until) { Z.v = null; B.comms = []; B.say('Sergeant', 'Stop. Stop! All right. It is your street.'); return 'win'; } } else Z.clock += dt;
      if (Z.boss.dead) return 'win'; if (Z.end == null && live.length === 1) { this.ask(B); return ''; }
      if (D < 520 && B.once('old')) { B.say('Radio', 'They are all round you, {n}. We are not coming. I am sorry. There is no we.'); B.say('Quill', 'That came out of the wreck. It has been saying it since that night.'); }
      const v = Z.v; if (!v) { if (D < N.near && t > Z.next) { const q = subVolley(B); if (Z.end !== 0) { B.subShow(q.w, N.aim - q.T + .6); Snd.play('knock'); } } }
      else {
        if (v.hold > 0) v.hold -= dt; else v.T += dt; const at = Z.end === 0 ? N.late : N.show; if (!v.seen && v.T >= at) { v.seen = true; Snd.play('warn', .6); }
        if (!v.fired && v.T >= N.aim) { v.fired = true; if (Z.end !== 0) for (const w of v.w.split(' ')) B.subLearn(w); this.fire(B, v, live); if (B.over || m.dead) return ''; if (B.once('load')) B.say('Quill', B.sub.has.size > 4 ? 'They are loading. Turn a side to them, {n}, and let it shoot.' : 'They are loading, {n}. Now.'); } if (v.T > N.every) { Z.v = null; Z.next = 0; }
      }
      if (Z.clock > N.end - 60 && B.once('late')) B.say('Quill', 'There is another squad on the road, {n}. A minute, no more.'); if (Z.clock > N.end) { B.fail = 'The next squad came up the street'; return 'loss'; } return '';
    },
    // The shots: where the ground was red, and nowhere else.
    fire(B, v, live) {
      const m = B.me, N = SUB_V; for (let i = 0; i < 9; i++) { let a, r, n = 0; do { a = $rand(0, TAU); r = $rand(N.mid * .3, N.r * .92); } while (!subHot(v, Math.cos(a) * r, Math.sin(a) * r) && n++ < 30); const X = clamp(v.x + Math.cos(a) * r, 20, MAPW - 20), Y = clamp(v.y + Math.sin(a) * r, 30, MAPH - 20), e = live[i % live.length]; B.boom(X, Y, 15, null, i * .03); if (i < 6) B.beams.push({ zap: true, x: e.x, y: e.y, z: 24, X, Y, t: .2, T: .2 }); } Snd.play('rail', .8, .8); B.shake = Math.max(B.shake, 6);
      if (!subHot(v, m.x - v.x, m.y - v.y) || m.safe > B.t) return; B.no10.hits++; const e = live[0], D = Math.hypot(e.x - m.x, e.y - m.y) || 1, hit = (c, d) => c && !m.dead && (B.ap = N.ap, 1) && B.wound(m, d * (B.no10.end == null ? N.soft : 1), (m.x - e.x) / D, (m.y - e.y) / D, m.x, m.y, null, false, c), up = L => pick(L.filter(c => m.str[c] > 0)); hit('CT', N.dmg[0]); hit(up(['LA', 'RA', 'LT', 'RT']), N.dmg[1]); hit(up(['LL', 'RL']), N.dmg[2]); if (!m.dead && B.once('hit')) B.toast('Off the red ground before they fire', '#f0c876');
    },
    paint(B, x) {
      const Z = B.no10, N = SUB_V, m = B.me, t = B.t, v = Z.v; if (Z.dark) { x.fillStyle = '#05030a'; x.globalAlpha = clamp((t - Z.dark) / .8, 0, 1); x.fillRect(0, 0, B.lw, B.lh); x.globalAlpha = 1; return; }
      if (Z.end === 0) { x.fillStyle = '#05071288'; x.fillRect(0, 0, B.lw, B.lh); } else { B.subNight(x, this.night); if (Z.end === 2) B.subGlow(x, m.x, m.y, m.hgt * .6, m.r * 4, .22); } for (const o of B.lamps_) if (o.v) { const f = .9 + Math.sin(t * 6 + o.x) * .1; B.subGlow(x, o.x, o.y, 44, B.fp ? 34 : 84, .22 * f); B.subGlow(x, o.x, o.y, 44, B.fp ? 9 : 20, .5 * f, '#ffe9b8'); } for (const e of Z.sq) if (!e.dead && e.vis) B.subGlow(x, e.x, e.y, e.hgt * .6, 22, .28, '#ff6a4a');
      if (B.pic || m.dead || B.over) return;
      if (v && !v.fired) {
        if (Z.end !== 0) B.subWays(x);
        // The ring, filling up until they fire; then red lines where it hits and a little house where it does not.
        const n = 64, at = Z.end === 0 ? N.late : N.show, f = clamp(v.T / N.aim, 0, 1); for (let i = 0; i < n; i++) { const a = i / n * TAU - 1.57, p = B.scr(v.x + Math.cos(a) * N.r, v.y + Math.sin(a) * N.r, 0); if (p[0] < -9) continue; const on = i / n < f; x.fillStyle = on ? '#e8553a' : '#ffce6a'; x.fillRect(p[0] | 0, p[1] | 0, on ? 3 : 2, on ? 3 : 2); }
        if (v.T >= at) { x.fillStyle = '#e8553a'; for (let c = -N.r * 2; c <= N.r * 2; c += 26) for (let a = -N.r; a <= N.r; a += 4) { const X = a, Y = c - a; if (Math.abs(Y) > N.r || X * X + Y * Y > N.r * N.r || !subHot(v, X, Y)) continue; const p = B.scr(v.x + X, v.y + Y, 0); if (p[0] > -4 && p[1] > -4 && p[0] < B.lw + 4 && p[1] < B.lh + 4) x.fillRect(p[0] | 0, p[1] | 0, 2, 2); }
          if (v.kind === 'look') { x.fillStyle = '#a8f0c8'; subRing(B, x, v.x, v.y, N.mid - 4, 10, 2); const p = B.subEdge(v.x, v.y + 30); subHouse(x, p[0], p[1], '#a8f0c8'); } else for (const k of v.free) { const [a, b] = SUB_D[k]; x.fillStyle = '#a8f0c8'; for (let q = -14; q <= 14; q++) { const g = q / 14 * .72, p = B.scr(v.x + Math.cos(Math.atan2(b, a) + g) * (N.mid + 6), v.y + Math.sin(Math.atan2(b, a) + g) * (N.mid + 6), 0); if (p[0] > -9) x.fillRect(p[0] | 0, p[1] | 0, 2, 2); } const p = B.subEdge(v.x + a * 80, v.y + b * 80); subHouse(x, p[0], p[1], '#a8f0c8'); } }
      }
      const load = v?.fired && Z.T(v) < N.load; for (const e of Z.sq) { if (e.dead || !e.vis || Z.q) continue; const p = B.scr(e.x, e.y, e.hgt / .72 + 26); if (p[0] < -40 || p[0] > B.lw + 40 || p[1] < 0 || p[1] > B.lh) continue; const X = p[0] | 0, Y = p[1] | 0, safe = e.safe > t, q = (e.arn.CT + e.str.CT) / (e.arx.CT + e.stx.CT); text(x, e.name + (safe ? ', later' : load ? ', loading' : ''), X, Y - 8, safe ? '#a09888' : load ? '#a8f0c8' : '#d8ccb0', .5); x.fillStyle = '#0d0708'; x.fillRect(X - 17, Y, 34, 5); x.fillStyle = safe ? '#a09888' : load ? '#a8f0c8' : '#e8553a'; x.fillRect(X - 16, Y + 1, 32 * clamp(q, 0, 1) | 0, 3); }
      if (Z.q) { const q = Z.q, L = subSays(B), p = B.fp ? [B.lw / 2, B.subSeat(.24)] : B.scr(m.x, m.y, m.hgt + 16), Y = p[1] - 26 | 0, s = q.i < 0 ? '...' : L[q.i], w = Math.max(40, textW(s) + 12), X = clamp(p[0], w / 2 + 10, B.lw - w / 2 - 10) | 0; x.fillStyle = '#ffce6a'; x.fillRect(X - w / 2 - 1 | 0, Y - 5, w + 2, 15); x.fillStyle = '#1a0d10'; x.fillRect(X - w / 2 | 0, Y - 4, w, 13); text(x, s, X, Y, '#fff6c8', .5); if (q.i >= 0) { x.fillStyle = '#0d0708'; x.fillRect(X - 17, Y + 11, 34, 5); x.fillStyle = '#ffce6a'; x.fillRect(X - 16, Y + 12, 32 * clamp(q.t / N.pick, 0, 1) | 0, 3); } }
    },
    state(B) { const Z = B.no10, v = Z.v, n = s => Math.max(1, Math.ceil(s)); return Z.q ? ['They wait', 0] : !v ? ['Out of reach', 0] : v.fired ? Z.T(v) < SUB_V.load ? ['Loading ' + n(SUB_V.load - Z.T(v)), 1] : ['Ready', 0] : ['Fire in ' + n(SUB_V.aim - v.T + Math.max(0, v.hold)), -1]; },
    rows: () => 12, panel(B, x, W, H, small) { const Z = B.no10, L = [[Z.end == null && !Z.q ? 'Squad' : 'Sergeant', ...this.state(B)]]; if (Z.end === 1) L.push(['You', 'Sit down', 1]); let X = small ? W / 2 - sum(L.map(q => textW(q[0]) + textW(q[1]) + 14)) / 2 | 0 : 6; const Y = small ? 87 : 38; for (const [n, s, k] of L) { const w = textW(n); text(x, n, X, Y, '#d8ccb0'); x.fillStyle = k > 0 ? '#a8f0c8' : k ? '#e8553a' : '#2e3a44'; x.fillRect(X + w + 2, Y - 2, textW(s) + 4, 9); text(x, s, X + w + 4, Y, k ? '#14100c' : '#a8dcf0', 0, false); X += w + textW(s) + 14; } },
    goal: B => { const Z = B.no10; return Z.q ? 'It waits for an answer' : Z.end === 1 ? `Let it fight, ${Math.max(0, Math.ceil(Z.until - B.t))}` : Z.end != null ? 'The Sergeant' : B.cue.old ? `Go where it says. Left ${Z.sq.filter(e => !e.dead).length}` : 'Down the street, to your old machine'; }, marks: B => B.no10.q ? [] : B.no10.sq.filter(e => !e.dead && !(e.safe > B.t && B.no10.end == null)), unmarked: true,
  },
];
