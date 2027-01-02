// Cold Steel: skirmish modes. cfg.mode picks one, cfg.lives is how many mechs everybody gets. B.mode holds the round: score per side, the place, the flag, the reactors.
// The rules run in modeTick (from judge, in place of last side standing); the computer's part is modeGoals (where to) and modeSteer (from think: walk there even while fighting).
const MODES = {
  hill: { name: 'King of the Hill', n: 30, d: 'Stand on the marked hill with nobody from the other side on it, and your clock runs. The first side to hold it for 30 seconds in all wins.' },
  flag: { name: 'Capture the Flag', n: 3, d: 'Walk over the flag in the middle and carry it to the ring on your own side. It slows whoever carries it, and everyone can see them. The first side to bring home three wins.' },
  core: { name: 'Meltdown', n: 0, d: 'Each side has a reactor. Break theirs before they break yours, and decide who stays at home to guard it.' },
}, LIVES = [1, 3, 5], MODE_ = { R: 125, back: 5, safe: 3, limit: 600, lost: 15, slow: .85, col: ['#58b6e8', '#ff6a4a'], who: ['Your side', 'The enemy'] };
Object.assign(Battle.prototype, {
  modeSetup() {
    const k = this.cfg.mode, Z = this.mode = { k, score: [0, 0], hold: -1, ends: '', last: '' }; for (const m of this.mechs) { m.left = this.cfg.lives - 1; m.born = [m.x, m.y]; m.no = this.mechs.filter(e => e.side === m.side).indexOf(m); }
    if (k === 'core') { Z.core = [0, 1].map(s => { const [x, y] = this.modeSpot(s ? MAPW - 330 : 330, 60); this.clearAt(x, y, 70); const m = this.join('hearth', s, x, y, { pal: s ? ENEMY_PAL[0] : ALLY_PAL[0], name: 'Reactor', diff: { ...DIFF.medium, arm: 1 } }); m.fix = [m.x, m.y]; m.ai.passive = true; m.met = true; return m; }); }
    else { const [x, y] = this.modeSpot(MAPW / 2, k === 'hill' ? MODE_.R : 50); this.clearAt(x, y, k === 'hill' ? 62 : 40); Z.x = x; Z.y = y; if (k === 'flag') { Z.flag = { x, y, by: null, home: true, t: 0 }; Z.base = [0, 1].map(s => { const q = this.modeSpot(s ? MAPW - 150 : 150, 50); this.clearAt(...q, 40); return q; }); } }
  },
  // The most open ground on a column of the map, near the middle of it.
  modeSpot(x, r) { let b = [x, MAPH / 2], s = -1e9; for (let y = 230; y <= MAPH - 230; y += 32) { let v = -Math.abs(y - MAPH / 2) / 500; for (let i = 0; i < 17; i++) { const a = i / 8 * TAU, d = i === 16 ? 0 : i < 8 ? r : r * .5, t = this.terr(x + Math.cos(a) * d, y + Math.sin(a) * d); v -= t === 'deep' || t === 'lava' ? 1 : ['water', 'slime', 'brine', 'oil', 'thin'].includes(t) ? .12 : 0; } if (v > s) { s = v; b = [x, y]; } } return b; },
  modeSide: m => m.ctrl ? m.ctrl.side : m.side,
  // Everyone who fights for the round: no squads, drones or reactors.
  modeMen(s) { return this.mechs.filter(m => !m.owner && !m.fix && !m.empty && this.modeSide(m) === s); },
  modeTick(dt) {
    const Z = this.mode; for (const m of Z.core || []) { [m.x, m.y] = m.fix; m.v = m.vx = m.vy = 0; m.leg = 0; } if (this.over) return;
    for (const m of [...this.mechs, ...Z.owed || []]) if ((m.dead || this.footLost(m) && !(this.footK(m).boardT > 0)) && !m.owner && !m.fix && m.left > 0) { m.wait ??= MODE_.back; if ((m.wait -= dt) <= 0) this.modeBorn(m); }
    const F = Z.flag, end = s => { Z.ends = s ? 'loss' : 'win'; return s; };
    if (Z.k === 'hill') {
      const n = [0, 1].map(s => this.modeMen(s).filter(m => !m.dead && Math.hypot(m.x - Z.x, m.y - Z.y) < MODE_.R).length), h = n[0] && n[1] ? 2 : n[0] ? 0 : n[1] ? 1 : -1;
      if (h !== Z.hold) { Z.hold = h; if (h === 0 || h === 1) if (Z.last !== h) { Z.last = h; this.modeSay('hill', h); } }
      if (h === 0 || h === 1) if ((Z.score[h] += dt) >= MODES.hill.n) end(h);
    } else if (F) {
      const c = F.by; if (c) { F.x = c.x; F.y = c.y; const s = this.modeSide(c); if (c.dead || s !== F.side) this.modeDrop(); else { c.ping = this.t + .3; const [x, y] = Z.base[s]; if (Math.hypot(c.x - x, c.y - y) < 62) { this.modeDrop(); this.modeHome(4); this.modeSay('home', s); this.burst(x, y, 24, MODE_.col[s], 90, 90, 14); if (++Z.score[s] >= MODES.flag.n) end(s); } } }
      else if (F.wait > 0) F.wait -= dt; else { if (!F.home && (F.t -= dt) < 0) { this.modeHome(0); this.modeSay('back', 0); }
        let b = null, d = 1e9; for (const m of this.mechs) if (!m.dead && !m.owner && !m.ctrl && !m.down && !m.empty) { const D = Math.hypot(m.x - F.x, m.y - F.y); if (D < m.r + 16 && D < d) { d = D; b = m; } } if (b) { F.by = b; F.side = b.side; F.home = false; b.st.speed *= MODE_.slow; this.modeSay('got', b.side, b); } }
    } else for (const s of [0, 1]) { const m = Z.core[s], h = m.dead ? 0 : health(m); Z.score[s] = h; if (h < .5 && !(Z.half & 1 << s)) { Z.half |= 1 << s; this.modeSay('half', s); } if (m.dead) end(1 - s); }
    if (!Z.ends) { const live = s => this.modeMen(s).some(m => !m.dead || m.left > 0); if (!live(1) && !Z.owed?.length) end(0); else if (!live(0)) end(1); else if (this.t > MODE_.limit && Z.score[0] !== Z.score[1]) end(Z.score[0] > Z.score[1] ? 0 : 1); else if (this.t > MODE_.limit && !Z.late) { Z.late = 1; this.modeSay('late', 0); } }
    if ((Z.t = (Z.t || 0) - dt) < 0) { Z.t = .4; this.modeGoals(); }
    if (Z.ends) { this.over = Z.ends; const w = Z.ends === 'win'; Snd.play(w ? 'win' : 'lose'); this.toast(w ? 'The round is yours' : 'The round is lost', w ? '#e8c36a' : '#e8553a'); if (w && this.wrecks.some(v => !v.done) && !this.me.dead) this.toast('Strip the wrecks, then extract'); this.ui.phase(Z.ends); }
  },
  modeDrop() { const F = this.mode.flag; if (!F.by) return; F.by.st.speed /= MODE_.slow; F.by = null; F.t = MODE_.lost; if (['deep', 'lava'].includes(this.terr(F.x, F.y))) this.modeHome(1); else this.modeSay('down', 0); },
  // What is announced, as this device's side sees it. Online the host passes it on.
  modeSay(k, s, m) {
    const [t, c, snd, v] = { hill: [MODE_.who[s] + (s ? ' holds the hill' : ' has the hill'), MODE_.col[s], s ? 'warn' : 'ok'], home: [MODE_.who[s] + ' brought a flag home', MODE_.col[s], s ? 'warn' : 'win', .7], back: ['The flag is back in the middle'], down: ['The flag is down'], late: ['Time is up. The next lead wins'], got: [m === this.me ? 'You have the flag. Take it home' : s ? 'The enemy has the flag' : `${m?.name} has the flag`, MODE_.col[s], s ? 'warn' : 'ok'], half: [s ? 'Their reactor is failing' : 'Your reactor is failing', s ? '#8fb86a' : '#e8553a', s ? 'ok' : 'warn'] }[k] || []; if (!t) return;
    this.toast(t, c || '#f0c876'); if (snd) Snd.play(snd, v);
  },
  modeHome(t) { const Z = this.mode; Object.assign(Z.flag, { x: Z.x, y: Z.y, home: true, wait: t, t: 0 }); },
  // The next mech of the same pilot, on its own side; nothing hurts it for the first seconds.
  modeBorn(o) {
    const you = o.player, far = o.human, b = o.src || o; if (this.mode.flag?.by === o) this.modeDrop(); if (this.mode.owed) this.mode.owed = this.mode.owed.filter(e => e !== o); let [x, y] = o.born; for (let i = 0; i < 12 && this.mechs.some(m => !m.dead && Math.hypot(m.x - x, m.y - y) < m.r + o.r + 8); i++) y = o.born[1] + (i % 2 ? 1 : -1) * (i + 1) * 26; y = clamp(y, 80, MAPH - 60); this.clearAt(x, y, 26);
    const m = new Mech(b.ch, b.lo, o.side, x, y, b.pal, you || far ? null : o.side ? this.diff : DIFF.medium); Object.assign(m, { name: this.net && o.src ? o.name : b.name, left: o.left - 1, born: o.born, no: o.no, met: true, safe: this.t + MODE_.safe, tag: o.tag }); if (o === this.guest) this.guest = m; this.mechs = this.mechs.filter(e => e !== o); this.mechs.push(m);
    if (you) this.modeSeat(m); else if (far) { m.human = true; m.stat = o.stat; m.inN = o.inN; this.tune(m); const K = this.footK(m); if (K.ride0) K.ride0 = m; K.boardE = null; K.boardT = 0; } else this.brain(m, o.side ? this.diff : DIFF.medium);
    this.burst(x, y, 20, '#c8e0ff', 80, 80, 14); Snd.play('step', this.vol(m), .8); return m;
  },
  // On foot into another machine: your lives come along, and a pilot thrown out of it still gets the next one.
  modeTaken(p, e) {
    const Z = this.mode, F = Z.flag; if (F && F.by && (F.by === p || F.by === e)) this.modeDrop(); if (e.side !== p.side && !e.dead && !e.empty && e.left > 0) (Z.owed ||= []).push({ ch: e.ch, lo: e.lo, pal: e.pal, name: e.name, r: e.r, side: e.side, left: e.left, born: e.born, no: e.no, tag: e.tag, dead: true });
    Object.assign(e, { left: p.left, born: p.born, no: p.no, src: p.src }); e.wait = undefined;
  },
  // The player of this device climbs into the next mech.
  modeSeat(m) { m.player = true; m.leg = m.torso = m.aimA = 0; this.tune(m); this.me = m; if (this.ride0) this.ride0 = m; this.boardE = null; this.boardT = 0; this.mark = null; this.pickT = null; this.lockT = 0; this.sal = 0; this.toast(m.left ? `${m.left} ${m.left > 1 ? 'lives' : 'life'} left after this one` : 'This is your last mech', m.left ? '#f0c876' : '#e8553a'); },
  // What each computer pilot is after. A.run: how near the goal it must be before it may dance around an enemy.
  modeGoals() {
    const Z = this.mode, F = Z.flag; for (const s of [0, 1]) {
      const T = this.modeMen(s).filter(m => !m.dead && m.ai && !m.ctrl), off = m => [(m.no % 3 - 1) * 34, ((m.no / 3 | 0) % 3 - 1) * 34 + (m.no % 2 ? 14 : -14)];
      if (Z.k === 'hill') for (const m of T) { const [a, b] = off(m); m.ai.goal = [Z.x + a, Z.y + b]; m.ai.run = m.no % 4 === 3 ? 0 : MODE_.R * .55; }
      else if (F) { const c = F.by, free = !c && [...T].sort((p, q) => Math.hypot(p.x - F.x, p.y - F.y) / p.st.speed - Math.hypot(q.x - F.x, q.y - F.y) / q.st.speed); for (const m of T) { const A = m.ai, [a, b] = off(m); A.order = null; if (c === m) { A.goal = Z.base[s]; A.run = 8; } else if (!c) { const i = free.indexOf(m); A.goal = i < 2 ? [F.x, F.y] : [F.x + a * 2, F.y + b * 2]; A.run = i < 2 ? 4 : 0; } else if (F.side === s) { A.goal = [c.x + a, c.y + b]; A.run = 0; } else { A.order = c; A.goal = [c.x, c.y]; A.run = m.no % 3 === 2 ? 0 : 150; } } }
      else for (const m of T) { const home = T.length > 1 && m.no % 3 === 1, c = Z.core[home ? s : 1 - s], [a, b] = off(m); m.ai.order = home || m.no % 3 === 2 && !(Math.hypot(m.x - c.x, m.y - c.y) < 260) ? null : c; m.ai.goal = [c.x + (s ? 1 : -1) * (home ? -90 : 95) + a, c.y + b * 2]; m.ai.run = m.ai.order ? 170 : 0; }
    }
  },
  modeSteer(m, A) { if (A.run && A.goal && !m.owner && !m.ch.siege && Math.hypot(A.goal[0] - m.x, A.goal[1] - m.y) > A.run) { A.path = this.path(m, ...A.goal); this.follow(m); } },
  modeMarks() { const Z = this.mode, F = Z.flag, m = this.me; return Z.core ? [Z.core[1]] : F ? F.by === m ? [{ x: Z.base[0][0], y: Z.base[0][1] }] : [F] : [Z]; },
  // Rings on the ground and the flag, over either view.
  pennon(x, X, Y, z, c) { const p = this.scr(X, Y, z), q = this.scr(X, Y, z + 44); if (p[0] < -999 || q[0] < -999) return; const h = Math.max(8, p[1] - q[1]) | 0, a = q[0] | 0, b = p[1] - h | 0, k = h / 32; x.fillStyle = '#0d0708'; x.fillRect(a - 1, b - 1, 4, h + 2); x.fillStyle = '#b9ab8a'; x.fillRect(a, b, 2, h); for (let i = 0; i < 18 * k; i++) { const w = Math.sin(this.t * 7 - i / k * .45) * 1.6 * k * i / (18 * k); x.fillStyle = '#0d0708'; x.fillRect(a + 2 + i, b + w - 1 | 0, 1, 11 * k + 2 | 0); x.fillStyle = Math.cos(this.t * 7 - i / k * .45) > .2 ? '#ffe0a0' : c; x.fillRect(a + 2 + i, b + w | 0, 1, 11 * k | 0); } },
  modePaint(x) {
    const Z = this.mode, F = Z.flag, ring = (X, Y, r, c, a) => { const L = []; for (let i = 0; i < 40; i++) L.push([X + Math.cos(i / 40 * TAU) * r, Y + Math.sin(i / 40 * TAU) * r]); x.strokeStyle = c; x.globalAlpha = a; x.lineWidth = 2; x.beginPath(); this.outline(L).forEach((p, i) => i ? x.lineTo(p[0] | 0, p[1] | 0) : x.moveTo(p[0] | 0, p[1] | 0)); x.closePath(); x.stroke(); x.globalAlpha = 1; x.lineWidth = 1; };
    const banner = (X, Y, z, c) => this.pennon(x, X, Y, z, c);
    if (Z.k === 'hill') { const h = Z.hold, c = h === 0 || h === 1 ? MODE_.col[h] : h === 2 && this.t * 4 & 1 ? '#ffffff' : '#f0c876'; ring(Z.x, Z.y, MODE_.R, c, .85); ring(Z.x, Z.y, MODE_.R - 6, c, .3); banner(Z.x, Z.y, 0, c); }
    if (F) { for (const s of [0, 1]) ring(...Z.base[s], 58, MODE_.col[s], .8); if (!(F.wait > 0)) banner(F.x, F.y, F.by ? F.by.hgt / .72 * .8 : 0, F.by ? MODE_.col[F.side] : '#f0c876'); }
    for (const m of this.mechs) if (m.safe > this.t && !m.dead) ring(m.x, m.y, m.r + 9 + Math.sin(this.t * 9) * 2, '#c8e0ff', .8);
  },
  // The goal, and what each side still needs.
  modeWords() { const Z = this.mode, m = this.me, S = Z.score, p = v => Math.ceil(v * 100) + '%', left = v => Math.max(0, Math.ceil(MODES.hill.n - v)), h = Z.k === 'hill', f = Z.k === 'flag'; return [h ? Z.hold === 2 ? 'The hill is contested' : Z.hold === 0 ? 'You hold the hill' : Z.hold === 1 ? 'They hold the hill' : 'Take the hill' : f ? !Z.flag.by ? Z.flag.wait > 0 ? 'A new flag is coming' : 'Take the flag' : Z.flag.by === m ? 'Bring the flag home' : Z.flag.side ? 'Stop the carrier' : 'Cover the carrier' : 'Break their reactor', h ? 'You need ' + left(S[0]) + ' s' : f ? `You ${S[0]} of ${MODES.flag.n}` : 'Yours ' + p(S[0]), h ? 'They need ' + left(S[1]) + ' s' : f ? `They ${S[1]} of ${MODES.flag.n}` : 'Theirs ' + p(S[1])]; },
  modeHud(x, W, H, r) {
    const small = W < 250, al = small ? .5 : 0, m = this.me, { gx: X, under: Y, stack, z } = this.hl; if (this.over) return;
    const [, a, b] = this.modeWords(); if (stack) { this.hudWord(x, a, X, Y, MODE_.col[0], al, z); this.hudWord(x, b, X, Y + 9 * z, MODE_.col[1], al, z); } else if (small) { this.hudWord(x, a, X - 4, Y, MODE_.col[0], 1, z); this.hudWord(x, b, X + 4, Y, MODE_.col[1], 0, z); } else { this.hudWord(x, a, X, Y, MODE_.col[0], 0, z); this.hudWord(x, b, X + (textW(a) + 8) * z, Y, MODE_.col[1], 0, z); }
    if (this.cfg.lives > 1) this.hudWord(x, 'Lives left ' + (m.left + (m.dead ? 0 : 1)), X, Y + (stack ? 18 : 9) * z, m.left ? '#a09888' : '#e8553a', al, z);
    if ((m.dead || this.footLost(m)) && m.left > 0) { const s = 'Next mech in ' + Math.ceil(m.wait ?? MODE_.back); const [X, Y, z] = this.seat(s, H * .45 | 0); this.hudWord(x, s, X, Y, '#ffe9b8', .5, z); } this.pointAt(x, W, H, r, this.modeMarks());
  },
});
