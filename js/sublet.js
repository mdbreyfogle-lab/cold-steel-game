// Cold Steel: Sublet, the tenth campaign. Your mech is shot dead with you inside; a Tenant moves in, and you share. Storyboard: https://claude.ai/artifact/CDig9bF9DgPTFVfKViWA8V. Part one: missions 1 to 4.
// S.sublet: st missions done, sc scenes seen, gave what it got each time it asked ('LA', 'RA', 'LT', 'RT', 'CT', or 'no'; in the order of ASKS), words bits of SUB_W it has taught you.
// In battle B.sub: has (sections that are its own; 'LL' stands for both legs), sulk (you said no: nothing mends, and it borrows a room now and then), know (words), lend {c, t} the borrowed room.
// Its guns (subGuns) fire by themselves, a third faster, at whatever it dislikes in the arc of their side: enemies, and what the mission's hates(B) lists, after a warning (o.ugh 0 to 1). fire() refuses them to you (w.by lets its own shots through). w.own is the angle such a gun points at.
// It speaks as 'Four Signs': subSay leaves the words you know in plain letters and turns the rest into its script.
const SUB_PREMISE = 'You were shot dead in your own machine. Four seconds later the lights came on. Somebody has moved in, and you two have to share.';
const ASKS = [1, 2, 4, 7], SUB_ROOMS = { LL: 'Legs', LA: 'Left arm', RA: 'Right arm', LT: 'Left shoulder', RT: 'Right shoulder', CT: 'Reactor' };
const SUB_GIFT = { LA: 'Two las-cannons.', RA: 'The autocannon.', LT: 'The missiles.', RT: 'The stubber.', CT: 'Cools half as fast again, but it likes the place warm.' };
// Words: append only, saves count them by place.
const SUB_W = ['SHINY', 'UGLY', 'KNOCK', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'NOT'];
const SUB_WHO = /^(Four Signs|\?)$/, subSay = (s, know) => String(s).toUpperCase().replace(/[A-Z]+/g, w => know?.has(w) ? w : rune(w));
const subStart = () => ({ st: 0, sc: 0, gave: [], words: 0 }), subClean = v => { const o = subStart(), n = (x, a) => Number.isFinite(+x) ? clamp(+x | 0, 0, a) : 0; if (!v || typeof v !== 'object') return o; o.st = n(v.st, SUBLET.length); o.sc = n(v.sc, SUBLET.length); o.words = n(v.words, (1 << SUB_W.length) - 1); if (Array.isArray(v.gave)) for (const g of v.gave.slice(0, ASKS.length)) { if (g !== 'no' && (!SUB_GIFT[g] || g === 'CT' && o.gave.length < 1 || o.gave.includes(g))) break; o.gave.push(g); } while (o.gave.length < ASKS.filter(i => i < o.st).length) o.gave.push('no'); return o; };
// What it lives in on mission i, whether it sulks there, and whether it is asking now (the number of the question, or -1).
const subHas = (c, i) => ['LL', ...c.gave.filter((g, k) => ASKS[k] <= i && g !== 'no')], subSulk = (c, i) => c.gave[ASKS.filter(a => a <= i).length - 1] === 'no', subDue = c => { const k = ASKS.indexOf(c.st); return k >= 0 && c.st < SUBLET.length && !c.gave[k] ? k : -1; };
const subOffer = c => Object.keys(SUB_GIFT).filter(k => !c.gave.includes(k) && (k !== 'CT' || subDue(c) > 0)), subKnow = c => new Set(SUB_W.filter((_, i) => c.words >> i & 1));
const subLo = () => { const lo = { ...stock('templar'), paint: 3 }; lo.items = { ...lo.items, RT: [{ id: 'stub', g: 1 }, { id: 'hs', g: 1 }] }; return lo; };
// Half-open arcs: where the gun of a section can look, seen from the torso.
const SUB_ARC = { LA: [-.95, 1.25], LT: [-.95, 1.25], RA: [.95, 1.25], RT: [.95, 1.25], CT: [0, .6], HD: [0, .6] };
// A picture of a word in its script, for the pages.
const subPic = (w, col = '#ffce6a') => { const s = rune(w), c = mkCanvas(textW(s) + 1, 6); text(c.getContext('2d'), s, 0, 0, col, 0, false); return c.toDataURL(); };

Object.assign(PROPS, {
  sublamp: { w: 9, d: 9, h: 50, hp: 1e5, hard: 9, rub: 'rust', draw(v) { G.box(0, 0, 0, 9, 9, 4, MAT.stone); G.tube([0, 0, 4], [0, 0, 40], 1.5, 1.2, MAT.dark, 6); G.box(0, 0, 40, 8, 8, 9, v ? MAT.gAmber : MAT.slate, 0, .8, .8); G.box(0, 0, 49, 9, 9, 2, MAT.dark); } },
  subfire: { w: 15, d: 15, h: 17, hp: 60, hard: 9, rub: 'rust', draw() { G.tube([0, 0, 0], [0, 0, 15], 6.5, 6.5, MAT.rust, 9); G.tube([0, 0, 15], [0, 0, 16], 5, 4, MAT.gAmber, 9); } },
  subdoor: { w: 96, d: 34, h: 66, hp: 1e6, hard: 9, rub: 'stone', draw() { for (const s of [-1, 1]) G.box(s * 38, 0, 0, 20, 34, 58, MAT.stone, 'r'); G.box(0, 0, 50, 96, 34, 14, MAT.stone, 'r'); G.box(0, -8, 0, 56, 6, 50, MAT.dark, 'p'); } },
});

Object.assign(Battle.prototype, {
  subSetup(x, y, a = -Math.PI / 2) {
    const m = this.me, C = this.cfg; this.sub = { has: new Set(C.rooms || ['LL']), sulk: !!C.sulk, know: new Set(C.know || []), new_: [], lend: null, lendT: 24, lines: 0 }; m.x = x; m.y = y; m.leg = m.torso = m.aimA = a; m.ten = this.sub.has.size + 2; m.key = ''; this.clearAt(x, y, 60); this.cam.x = x; this.cam.y = y;
  },
  subHolds(c) { const Z = this.sub; return Z.has.has(c === 'RL' ? 'LL' : c) || Z.lend?.c === c; },
  subLearn(w) { const Z = this.sub; if (Z.know.has(w)) return false; Z.know.add(w); Z.new_.push(w); this.toast('You know a word: ' + w.toLowerCase(), '#ffce6a'); Snd.play('ok'); return true; },
  // Every step after your own orders to the machine: its legs, its guns, its housekeeping.
  subTick(m, dt) {
    const Z = this.sub, M = this.cfg.mission; if (Z.off || m.dead) return; M.legs?.(this, m, dt); if (this.over) return;
    if (Z.sulk) { m.ix *= .82; m.iy *= .82; if ((Z.lendT -= dt) < 0) { if (Z.lend) { Z.lend = null; Z.lendT = $rand(16, 24); this.toast('You have your gun back', '#a8f0c8'); } else { const L = ['LA', 'RA', 'LT', 'RT'].filter(c => !Z.has.has(c) && m.str[c] > 0); if (L.length) { Z.lend = { c: pick(L) }; this.toast(`It borrows your ${SUB_ROOMS[Z.lend.c].toLowerCase()}`, '#ffce6a'); Snd.play('knock'); } Z.lendT = 13; } } }
    else for (const c of COMPS) if (this.subHolds(c) && m.str[c] > 0) { m.str[c] = Math.min(Math.max(m.str[c], m.stx[c] * .8), m.str[c] + m.stx[c] * .008 * dt); m.arn[c] = Math.min(Math.max(m.arn[c], m.arx[c] * .7), m.arn[c] + m.arx[c] * .008 * dt); }
    if (Z.has.has('CT')) m.heat = Math.max(Math.min(m.heat, m.st.cap * .35), m.heat - m.st.diss * .5 * dt); this.subGuns(m, dt);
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
    if (H.length && !m.dead) for (const c of ['LA', 'RA', 'LT', 'RT']) if (this.subHolds(c) && m.w.some(w => w.comp === c && m.str[c] > 0)) { const [mid, half] = SUB_ARC[c], R = Math.max(...m.w.filter(w => w.comp === c).map(w => w.d.rng)) * m.st.rng * .92; x.fillStyle = '#ffce6a'; x.globalAlpha = .55; for (const e of [-half, half]) for (let d = 34; d < R; d += 9) { const a = m.torso + mid + e, p = this.scr(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d, 0); if (p[0] > -99) x.fillRect(p[0] | 0, p[1] | 0, 2, 2); } for (let i = 0; i <= 26; i++) { const a = m.torso + mid + half * (i / 13 - 1), p = this.scr(m.x + Math.cos(a) * R, m.y + Math.sin(a) * R, 0); if (p[0] > -99) x.fillRect(p[0] | 0, p[1] | 0, 2, 2); } x.globalAlpha = 1; }
    for (const o of H) if (o.ugh > .02 && !o.dead && !(o.hp <= 0)) { const p = this.scr(o.x, o.y, (o.hgt || o.p?.h || 30) + 10); if (p[0] < -99) continue; x.fillStyle = '#0d0708'; x.fillRect(p[0] - 14 | 0, p[1] | 0, 28, 5); x.fillStyle = o.ugh >= 1 ? '#e8553a' : '#ffce6a'; x.fillRect(p[0] - 13 | 0, p[1] + 1 | 0, 26 * o.ugh | 0, 3); }
  },
  subGlow(x, X, Y, z, r, a = .3, c = '#ffb648') { const p = this.scr(X, Y, z), q = r | 0; if (p[0] < -q || p[1] < -q || p[0] > this.lw + q || p[1] > this.lh + q) return; x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.drawImage(puff(c, q), p[0] - q | 0, p[1] - q | 0, q * 2, q * 2); x.restore(); },
  subNight(x, c) { x.fillStyle = c; x.fillRect(0, 0, this.lw, this.lh); const m = this.me; if (!m.dead) this.subGlow(x, m.x, m.y, m.hgt * .6, m.r * 1.8, .25); },
});
// Your machine gets up again where it fell, with somebody in it.
function subRise(B) {
  const o = B.me, w = B.wrecks.find(w => w.m === o), m = new Mech(o.ch, B.cfg.lo, 0, o.x, o.y, o.pal, null); m.player = true; m.name = o.name; m.met = true; m.leg = o.leg; m.torso = m.aimA = o.torso; m.crouch = 5; for (const c of COMPS) { m.arn[c] *= .35; m.str[c] *= .7; } if (w) B.wrecks.splice(B.wrecks.indexOf(w), 1); B.mechs = B.mechs.filter(e => e !== o && !e.side); B.mechs.push(m); B.me = m; B.ride0 = m; B.tune(m); m.ten = 3; m.safe = B.t + 3; return m;
}
// ----- mission 1: lamps -----
const SUB_LAMPS = [[430, 1010], [300, 800], [620, 860], [520, 590], [800, 660], [330, 420], [700, 400], [1000, 480], [960, 820], [1230, 620], [1180, 330], [1420, 460], [1500, 720], [1560, 300]], SUB_CAMPS = [[640, 700, ['whippet', 'rifles']], [1080, 640, ['jackal', 'rifles']], [1370, 620, ['jackal', 'whippet']]];
const subLit = B => [...B.lamps_.filter(o => o.v), ...B.fires_.filter(o => o.hp > 0)];
function subUse(B) {
  const m = B.me, Z = B.sub; if (Z.off || B.t < (Z.useT || 0)) return; const o = B.lamps_.filter(o => { const D = Math.hypot(o.x - m.x, o.y - m.y); return D < 340 && Math.abs(angDiff(Math.atan2(o.y - m.y, o.x - m.x), m.aimA)) < Math.max(.3, Math.atan2(26, D)); }).sort((a, b) => Math.abs(angDiff(Math.atan2(a.y - m.y, a.x - m.x), m.aimA)) - Math.abs(angDiff(Math.atan2(b.y - m.y, b.x - m.x), m.aimA)))[0]; if (!o) { B.toast('Point at a lamp nearby', '#f0c876'); return Snd.play('ui', .4); }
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
const subAt = (x, y) => [clamp(x / SUB_CELL | 0, 0, SUB_COLS - 1), clamp((y - SUB_TOP) / SUB_CELL | 0, 0, SUB_ROWS - 1)], subMid = ([i, j]) => [i * SUB_CELL + SUB_CELL / 2, SUB_TOP + j * SUB_CELL + SUB_CELL / 2];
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
function subMine(B, e, i, j) { const G = B.mine4, [X, Y] = subMid([i, j]); G.safe.add(i + ',' + j); G.hit.add(i + ',' + j); B.boom(e.x, e.y, 52); B.shake = 12; Snd.play('boom'); B.scorch(X, Y, 30); const a = Math.random() < .5 ? 'LL' : 'RL', k = e.player ? 1 : 1.7; for (const [c, d] of [[a, 20], ['CT', 22], [pick(['LA', 'RA', 'LT', 'RT']), 14]]) if (!e.dead) B.wound(e, d * k, 0, 0, e.x, e.y, null, true, e.str[c] > 0 ? c : 'CT'); }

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
      if (!Z.way || (Z.wayT -= dt) < 0) { Z.way = B.path(m, o.x, o.y); Z.wayT = 1.4; } while (Z.way.length && Math.hypot(Z.way[0][0] - m.x, Z.way[0][1] - m.y) < 26) Z.way.shift(); const q = Z.way[0] || [o.x, o.y], a = Math.atan2(q[1] - m.y, q[0] - m.x); m.ix = Math.cos(a) * .85; m.iy = Math.sin(a) * .85;
    },
    act: B => B.sub.off ? 'Hold on' : 'Lamp', use: B => subUse(B),
    tick(B) {
      const Z = B.sub, m = B.me; if (Z.off) { if (B.t > 38 && !m.dead) { B.boom(m.x, m.y, 90); B.kill(m, null); } return ''; }
      for (const o of B.lamps_) if (o.hp < 1e5) { o.hp = 1e5; if (o.v) subLamp(B, o, false); } for (const e of B.mechs) if (e.camp && !e.dead && e.ai.passive && (Math.hypot(e.x - m.x, e.y - m.y) < 270 || wear(e) > (e.w0 ??= wear(e)) + .01)) for (const f of B.mechs) if (f.camp?.[0] === e.camp[0]) { f.ai.passive = false; f.met = true; f.ai.order = m; f.ai.goal = null; }
      if (Math.hypot(m.x - B.last_.x, m.y - B.last_.y) < 60 && B.last_.v) { B.say('?', 'Home.'); return 'win'; } return '';
    },
    paint(B, x) {
      const Z = B.sub, m = B.me; if (Z.dark && Z.off) { const T = B.t - Z.dark; x.fillStyle = '#05030a'; x.globalAlpha = clamp(T / 1.1, 0, 1); x.fillRect(0, 0, B.lw, B.lh); x.globalAlpha = 1; if (T > 2.2) for (let i = 0; i < Math.min(7, (T - 2.2) * 2.6 | 0); i++) { const X = B.lw / 2 + [0, -14, 15, -22, 9, 24, -7][i] | 0, Y = B.lh / 2 + [-20, -6, -9, 7, 12, 4, 20][i] | 0; x.fillStyle = '#ffdc78'; x.fillRect(X, Y, 5, 4); x.fillStyle = '#fff6c8'; x.fillRect(X, Y, 2, 1); } return; }
      B.subNight(x, this.night); if (Z.off) return; for (const o of subLit(B)) { const f = .9 + Math.sin(B.t * 6 + o.x) * .1; B.subGlow(x, o.x, o.y, o.k === 'subfire' ? 18 : 44, 92, .34 * f); B.subGlow(x, o.x, o.y, o.k === 'subfire' ? 18 : 44, 22, .6 * f, '#ffe9b8'); }
      const a = m.aimA, o = !m.dead && B.lamps_.find(o => Math.hypot(o.x - m.x, o.y - m.y) < 340 && Math.abs(angDiff(Math.atan2(o.y - m.y, o.x - m.x), a)) < .3); if (o && !B.pic) { const p = B.scr(o.x, o.y, 64); text(x, o.v ? 'Put out' : 'Light', p[0] | 0, p[1] | 0, '#ffce6a', .5); }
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
      B.say('Four Signs', 'Home.'); B.say('Quill', 'It says that every time. I am calling it Four Signs.'); B.say('Quill', 'Keep its side of you away from the trucks, {n}. And from the radio masts. If a mast goes down, somebody comes to look.');
    },
    tick(B, dt) {
      const y = B.lane; for (const v of B.van) { if (v.gone) continue; if (v.dead) { v.gone = true; B.gone2++; B.toast(v.name + ' is lost', '#e8553a'); if (B.once('lost')) B.say('Four Signs', 'Better.'); continue; } const a = B.van.find(q => q !== v && !q.gone && q.x > v.x && q.x - v.x < 50), w = !v.side && B.me; v.ai.goal = a || w && Math.abs(w.y - v.y) < 30 && w.x > v.x && w.x - v.x < 54 ? [v.x, v.y] : [MAPW - 40, y]; if (v.x > MAPW - 110) { v.gone = true; B.thru++; B.toast(`${v.name} is through`, '#a8f0c8'); B.mechs.splice(B.mechs.indexOf(v), 1); } }
      for (const o of B.ugly_) if (o.hp <= 0 && !o.fell) { o.fell = true; if (o.mast) { B.toast('A mast is down. Somebody comes to look', '#e8553a'); B.extra = (B.extra || 0) + 1; } else if (B.once('stat')) B.say('Quill', 'That was the founder of the city.'); }
      const L = B.van.filter(v => !v.gone), come = n => { const v = pick(L) || B.me, s = Math.random() < .5 ? -1 : 1; for (let i = 0; i < n; i++) { const e = B.join(pick(['jackal', 'harrow', 'whippet', 'rifles']), 1, clamp(v.x + 120 + i * 80, 120, MAPW - 90), y + s * 430, { wear: 1, name: 'Raider' }); e.ai.order = v; } B.toast('Raiders from the ' + (s < 0 ? 'north' : 'south'), '#e8553a'); Snd.play('warn'); };
      if (L.length && B.waves && B.t > B.due) { B.waves--; B.due = B.t + 14; come(B.waves > 2 ? 2 : 3); } else if (L.length && B.extra && B.t > (B.exT || 0)) { B.extra--; B.exT = B.t + 6; come(2); }
      for (const e of B.mechs) if (e.side && !e.ugly && !e.dead) { const near = Math.hypot(e.x - B.me.x, e.y - B.me.y) < 230; if (near) e.ai.order = B.me; else if (!e.ai.order || e.ai.order.dead || e.ai.order.gone || e.ai.order === B.me) e.ai.order = L[0] || B.me; }
      if (B.gone2 > 2) { B.fail = 'Only two trucks were left'; return 'loss'; } return !L.length ? 'win' : '';
    },
    goal: B => `Trucks through ${B.thru}, lost ${B.gone2} of 2 you can spare`, marks: B => { const L = B.van.filter(v => !v.gone); return L.length ? [L[0]] : []; }, unmarked: true,
  },
  {
    title: 'Knock Knock', biome: 'necro', map: 'open', weather: 'clear', seed: 70003, foe: crew(.3, .6), won: 'Nobody else moved in', night: '#0a0a2660',
    brief: 'A cemetery, at night, and word has got round that your place is nice. A dozen of them want in. Each comes from one side and knocks there. Show them a window with a light in it, and they go away. Your feet are taken, so behind you they have to wait.',
    after: 'By morning there was nobody at the door. It had argued with every one of them for hours, in the dark, in your voice. You had not known that it could do your voice.',
    setup(B) { B.subSetup(900, 700); B.kn = []; B.left = 12; B.due = 6; B.calls = 0; B.lodge = 14; B.guests = []; B.say('Four Signs', 'Home. Mine. Go away.'); B.say('Quill', 'Lights, {n}. They look for a dark window. Turn a lit one to them. If all you have is dark, turn your back and let them wait.'); },
    // Which side of the torso something is on, and whether there is light: front the reactor, sides the arm and the shoulder, behind nobody gets in.
    side(B, k) { const a = angDiff(Math.atan2(k.y - B.me.y, k.x - B.me.x), B.me.torso); return Math.abs(a) > 2.3 ? 'back' : Math.abs(a) < .6 ? 'CT' : a < 0 ? 'L' : 'R'; },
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
      if (B.guests.length > 2) { B.fail = 'Three of them moved in, and there was no room left for you'; return 'loss'; } return !B.left && !B.kn.length && !B.guests.length ? 'win' : '';
    },
    paint(B, x) {
      B.subNight(x, this.night); const m = B.me; if (m.dead) return; for (const e of B.mechs) if (e.ch.ten && !e.dead && e.vis) B.subGlow(x, e.x, e.y, e.hgt * .6, e.r * 1.6, .25);
      for (const k of B.kn) { const z = 24 + Math.sin(B.t * 5 + k.a) * 4 + (B.t - (k.hop || -9) < .12 ? 5 : 0), p = B.scr(k.x, k.y, z); B.subGlow(x, k.x, k.y, z, 30, .55); if (p[0] < -99) continue; x.fillStyle = '#ffdc78'; x.fillRect(p[0] - 2 | 0, p[1] - 2 | 0, 5, 5); x.fillStyle = '#fffbe0'; x.fillRect(p[0] - 1 | 0, p[1] - 1 | 0, 3, 3); if (!B.pic && !k.out && k.r < 66) { const s = this.side(B, k), ok = s !== 'back' && this.lit(B, s); text(x, s === 'back' ? 'Waits' : ok ? 'Light' : 'Dark', p[0] | 0, p[1] - 15 | 0, s === 'back' ? '#d8ccb0' : ok ? '#a8f0c8' : '#e8553a', .5); x.fillStyle = '#0d0708'; x.fillRect(p[0] - 11 | 0, p[1] - 8 | 0, 22, 4); x.fillStyle = ok ? '#a8f0c8' : '#e8553a'; x.fillRect(p[0] - 10 | 0, p[1] - 7 | 0, 20 * clamp(k.k, 0, 1) | 0, 2); } }
      if (!B.pic) for (let i = 0; i < 16; i++) for (const [a, l] of [[-1.45, this.lit(B, 'L')], [1.45, this.lit(B, 'R')], [0, this.lit(B, 'CT')]]) { const h = a ? .85 : .6, q = m.torso + a + h * (i / 7.5 - 1), p = B.scr(m.x + Math.cos(q) * 44, m.y + Math.sin(q) * 44, 0); if (p[0] < -99) continue; x.fillStyle = l ? '#ffce6a' : '#6a5a78'; x.fillRect(p[0] | 0, p[1] | 0, 2, 2); }
    },
    goal: B => `Callers still to come ${B.left}${B.guests.length ? `, inside ${B.guests.length} of 2` : ''}`, marks: B => B.kn.filter(k => !k.out).slice(0, 1), unmarked: true,
  },
  {
    title: 'Say It Back', biome: 'mire', map: 'open', weather: 'clear', seed: 70004, foe: crew(.42, .6), won: 'Across the field', night: '#8a948038', scenery: [['rock', 1]],
    brief: 'A minefield as wide as the map, in fog. You cannot see the mines. It can, and it tells you where to step, one word for each square. You do not know its words yet. The mines will teach you, if you let them.',
    after: 'On the far side Quill spread the notebook out on your foot. "It is not a code," Quill said. "It is just writing. Every word is spelled, with the same few signs. Look: this one is in all of them." And then: "What was that one it says first?"',
    setup(B) {
      for (const o of [...B.props]) { B.idx(o, false); B.props.splice(B.props.indexOf(o), 1); } B.navDirty = true; B.subSetup(...subMid([0, 4]), 0); const way = subWay(); B.mine4 = { way, safe: new Set(way.map(p => p.join())), hit: new Set(), at: '0,4', last: null, far: 0 }; B.calls = 0;
      const g = B.gx; for (let j = 0; j <= SUB_ROWS; j++) for (let i = 0; i <= SUB_COLS; i++) { const X = i * SUB_CELL, Y = SUB_TOP + j * SUB_CELL; g.fillStyle = '#14100c'; g.fillRect(X - 3, Y - 2, 7, 5); g.fillStyle = '#c8b890'; g.fillRect(X - 2, Y - 3, 4, 4); g.fillStyle = '#a83a30'; g.fillRect(X - 2, Y - 3, 4, 2); if (i < SUB_COLS) for (let q = 16; q < SUB_CELL; q += 16) { g.fillStyle = '#c8b89040'; g.fillRect(X + q, Y, 3, 1); } if (j < SUB_ROWS) for (let q = 16; q < SUB_CELL; q += 16) { g.fillStyle = '#c8b89040'; g.fillRect(X, Y + q, 1, 3); } }
      B.word = subWord(B, 0, 4); B.wordT = 0; B.say('Four Signs', 'Home.'); B.say('Quill', 'It sees them, {n}. I am sure that it sees them. It says one word for every square between the pegs. I only do not know which word is which.');
    },
    tick(B) {
      const m = B.me, G = B.mine4; for (const e of B.mechs) { if (e.dead || e.ch.unit === 'skim' || e.safe > B.t) continue; const [i, j] = subAt(e.x, e.y), K = i + ',' + j, [X, Y] = subMid([i, j]); if (!G.safe.has(K) && Math.abs(e.x - X) < 52 && Math.abs(e.y - Y) < 52) { subMine(B, e, i, j); if (!e.player) continue; if (m.dead) return ''; G.last = null; G.bad = true; if (B.comms.length < 2) B.say('Four Signs', pick(['Ha.', 'Not that. Not that!', 'Are you stupid? Nice bang.', 'Ha ha. Again. Do it again.'])); } }
      const [i, j] = subAt(m.x, m.y), K = i + ',' + j, [X, Y] = subMid([i, j]); if (i === SUB_COLS - 1 && G.safe.has(K)) return 'win';
      if (K !== G.at && G.safe.has(K) && Math.abs(m.x - X) < 50 && Math.abs(m.y - Y) < 50) { const [a, b] = G.at.split(',').map(Number), d = Object.keys(SUB_D).find(k => a + SUB_D[k][0] === i && b + SUB_D[k][1] === j), W = B.word, bad = G.bad; G.bad = false; if (d && !bad && W.n[0] === d) { if (W.one) B.subLearn(SUB_D[d][2]); if (W.not) B.subLearn('NOT'); } const two = d && !bad && W.n.length > 1 && W.n[0] === d; G.last = bad ? null : [a, b]; G.at = K; const k = G.way.findIndex(p => p[0] === i && p[1] === j); G.far = Math.max(G.far, k); B.word = two ? { s: '', n: [W.n[1]] } : subWord(B, i, j); B.wordT = B.t; Snd.play('ui', .7); }
      if (G.far >= 8 + B.calls * 5 && B.calls < 4) { B.calls++; for (let q = 0; q < (B.calls > 1 ? 2 : 1); q++) { const e = B.join('gull', 1, clamp(m.x + 420, 100, MAPW - 60), q ? MAPH - 90 : 150, { wear: 1, name: 'Gull' }); e.ai.order = m; } B.toast('Skimmers. The mines do not stop them', '#e8553a'); Snd.play('warn'); } return '';
    },
    paint(B, x) {
      x.fillStyle = this.night; x.fillRect(0, 0, B.lw, B.lh); const m = B.me; if (m.dead || B.pic) return; const [i, j] = subAt(m.x, m.y), X = i * SUB_CELL, Y = SUB_TOP + j * SUB_CELL; x.fillStyle = '#ffce6a'; for (let q = 0; q <= SUB_CELL; q += 8) for (const [a, b] of [[X + q, Y], [X + q, Y + SUB_CELL], [X, Y + q], [X + SUB_CELL, Y + q]]) { const p = B.scr(a, b, 0); if (p[0] > -99) x.fillRect(p[0] | 0, p[1] | 0, 2, 2); }
      const p = B.fp ? [B.lw / 2, B.lh * .2] : B.scr(m.x, m.y, m.hgt + 16), L = (B.word.s || '...').split('. '); L.forEach((s, n) => { const t = s === '...' ? s : subSay(s, B.sub.know), w = textW(t) + 9, Z = p[1] - 10 - (L.length - 1 - n) * 12 | 0; x.fillStyle = '#1a0d10e0'; x.fillRect(p[0] - w / 2 | 0, Z - 3, w, 11); text(x, t, p[0] | 0, Z, B.t - B.wordT < .4 ? '#fff6c8' : '#ffce6a', .5); });
    },
    goal: B => `Cross the field. Mines set off ${B.mine4.hit.size}`, marks: B => [{ x: MAPW - 40, y: B.me.y }], unmarked: true,
  },
];
