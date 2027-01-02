'use strict';
// ===== Smarter enemies =====
// Only in battles of the living battlefield (B.live), never in missions or on Workshop maps. Three things: some computer enemies carry a gadget and use it (enemyGad, wits), allies who are nearly done for leave the field (pullOut),
// and Major Ostry, who keeps a file on how you fight (S.crew.file) and now and then has a plan against it (cfg.wit, only in your own skirmishes, contracts included).
const GADDED = { easy: 0, medium: .2, hard: .35, impossible: .5 }, OSTRY = 'Major Ostry';
// a and b are dice from 0 to 1.
function enemyGad(ch, diff, odds, a, b) { if (ch.unit || ch.npc || ch.flesh || ch.brood || ch.siege || ch.wc || a >= (GADDED[diff] || 0) * odds) return ''; const L = { L: ['jets', 'jets', 'mines'], M: ['jets', 'decoy', 'jammer', 'mines'], H: ['decoy', 'jammer', 'mines'], S: ['jammer', 'decoy', 'mines'] }[ch.cls] || ['mines']; return L[b * L.length | 0]; }
// What the Major can order. see: does it fit the file; say: what is overheard; tip: what the file page says; gad: what the first of them that can carry it gets.
const PLANS = {
  rush: { see: f => f.r > 215, w: 'You shoot from afar', say: 'The file says this one likes distance. Take it away. Run in, all of you.', tip: 'The Major sends them in close.', gad: 'jets', pref: .5 },
  keep: { see: f => f.r < 125, w: 'You come close', say: 'The file says this one wants to touch you. Do not let it. Step back and shoot.', tip: 'The Major keeps them far away, and leaves mines.', gad: 'mines', pref: 1.6 },
  hush: { see: f => f.m > .4, w: 'You trust in missiles', say: 'Mostly missiles, says the file. Then we shall be hard to find.', tip: 'The Major hands out a jammer.', gad: 'jammer' },
  ring: { see: f => f.s > .5, w: 'You stand still to shoot', say: 'It stands still, the file is quite clear. Go round it and knock from behind.', tip: 'Half of them come from behind.', flank: true },
  mask: { see: f => f.r >= 125 && f.r <= 215 && f.s <= .5 && f.m <= .4, w: 'You do a bit of everything', say: 'No bad habits on file. How dull. Give it something false to shoot at.', tip: 'The Major sends a paper double.', gad: 'decoy' }
};
const Wits = (() => {
  const start = () => ({ on: 1, n: 0, r: 170, s: .3, m: 0, last: '', won: 0, lost: 0 });
  const clean = q => { const d = start(); if (!q || typeof q !== 'object') return d; const num = (k, b) => { if (Number.isFinite(q[k])) d[k] = clamp(q[k], 0, b); }; d.on = q.on === 0 ? 0 : 1; num('n', 1e6); num('r', 999); num('s', 1); num('m', 1); num('won', 1e6); num('lost', 1e6); d.n |= 0; d.won |= 0; d.lost |= 0; if (Object.hasOwn(PLANS, q.last)) d.last = q.last; return d; };
  const fits = f => Object.keys(PLANS).filter(k => PLANS[k].see(f));
  // The plan for a skirmish, or ''. Not on Easy, not before three battles, not against a single enemy, and about two times in five.
  const plan = (S, slots, wide) => { const f = S.crew.file; if (!f.on || f.n < 3 || S.set.diff === 'easy' || S.set.mode || slots.filter(s => !s.ally).length < 2 || Math.random() > .4) return ''; const L = fits(f).filter(k => !wide || !PLANS[k].flank), M = L.filter(k => k !== f.last); return f.last = pick(M.length ? M : L) || ''; };
  // After a skirmish: the newest battle counts for a third.
  const log = (S, B, win) => { const f = S.crew.file, h = B.habit; let s = ''; if (!h || h.n < 16) return s; const w = f.n ? .34 : 1, mix = (a, b) => +(a + (b - a) * w).toFixed(3); f.r = mix(f.r, h.d / h.n); f.s = mix(f.s, h.s / h.n); f.m = mix(f.m, h.m); f.n++; if (B.cfg.wit) { if (win) { f.won++; s = `${OSTRY} had a plan for you. It did not help.`; } else { f.lost++; s = `${OSTRY} had read your file, and it was right.`; } } return s; };
  const html = S => { const f = S.crew.file, L = fits(f); return `<section class="win"><h2>Your File</h2><p class="dim">${OSTRY} works for the other side and writes down how you fight. On Medium and above, some skirmishes against two or more enemies follow a plan made for you. Fight in another way, and the file is wrong.</p>${f.n < 3 ? `<p style="margin-top:8px">${f.n ? 'A thin folder. The Major wants to see more battles first.' : 'Empty. The Major has not heard of you.'}</p>` : `<div class="bill" style="margin-top:8px"><span>Your usual distance</span><b>${Math.round(f.r)} m</b><span>Time standing still</span><b>${Math.round(f.s * 100)}%</b><span>Fire from missiles</span><b>${Math.round(f.m * 100)}%</b><span>Plans you beat</span><b>${f.won} of ${f.won + f.lost}</b></div><p>${L.map(k => `<b>${PLANS[k].w}.</b> ${PLANS[k].tip}`).join('<br>')}</p>`}<div class="row" style="margin-top:10px"><button data-a="file" data-v="on">The Major reads it: ${f.on ? 'on' : 'off'}</button><button data-a="file" data-v="burn"${f.n ? '' : ' disabled'}>Burn the file</button></div></section>`; };
  const act = (S, v) => { const f = S.crew.file; if (v === 'on') f.on = f.on ? 0 : 1; else if (v === 'burn') S.crew.file = { ...start(), on: f.on, won: f.won, lost: f.lost }; };
  return { start, clean, plan, log, html, act, fits };
})();
Object.assign(CHAT, { pull: [0, ['I am no use to you like this. Pulling out.', 'She will not hold another hit. I am walking home.', 'That is all I have. Good luck, I mean it.']], gad: ['Quill', ['One of them has a toy. Watch your step.', 'They have been shopping. Expect tricks.']] });
Object.assign(Battle.prototype, {
  witsSetup() {
    if (this.cfg.own) return; this.witT = 1; this.habit = { n: 0, d: 0, s: 0, m: 0 }; { let all = 0, mis = 0; for (const w of this.me.w) { const v = w.d.dmg * w.d.n / (w.d.cd || 1); if (!(v > 0)) continue; all += v; if (w.d.type === 'M') mis += v; } this.habit.m = all ? mis / all : 0; }
    const P = PLANS[this.cfg.wit]; if (!P) return; const F = this.mechs.filter(m => m.side && m.ai && !m.owner); if (P.pref) for (const m of F) m.ai.pref = clamp(m.ai.pref * P.pref, 34, 290);
    if (P.flank && !this.wd) F.forEach((m, i) => { if (i % 2) return; const y = i % 4 ? MAPH - 120 : 130; m.ai.way = [[MAPW / 2, y], [this.me.x + 60, y]]; }); this.witSay = 2.5;
  },
  wits(dt) {
    if (!this.habit) return; if (this.witSay > 0 && (this.witSay -= dt) <= 0) { this.say(OSTRY, PLANS[this.cfg.wit].say); this.airT = this.t + 9; } if ((this.witT -= dt) > 0) return; this.witT = .4;
    // What goes into the file: how far away the nearest enemy is while you fight, and whether you stand.
    { const m = this.me; if (!m.dead && !m.ch.solo && !this.over) { let b = 1e9; for (const e of this.mechs) if (e.side && !e.dead && e.vis && !e.fake) b = Math.min(b, Math.hypot(e.x - m.x, e.y - m.y)); if (b < 420) { this.habit.n++; this.habit.d += b; if (m.v < 6) this.habit.s++; } } }
    for (const m of [...this.mechs]) {
      if (m.dead || !m.ai || m.owner || m.ch.unit || m.empty || m.ctrl) continue; const A = m.ai, f = sum(COMPS.map(c => m.arn[c] + m.str[c])) / sum(COMPS.map(c => m.arx[c] + m.stx[c]));
      if (A.way) { if (A.tgt || !A.way.length) { A.way = null; A.goal = null; } else { if (Math.hypot(m.x - A.way[0][0], m.y - A.way[0][1]) < 70) A.way.shift(); A.goal = A.way[0] || null; } }
      if (m.side && m.gad && !A.flee) this.witGad(m, A, f); if (!m.side && !m.asked && !m.ch.flesh && (f < .4 || m.str.LA <= 0 && m.str.RA <= 0 || (m.arn.CT + m.str.CT) / (m.arx.CT + m.stx.CT) < .16)) this.pullOut(m);
    }
  },
  // Where a computer pilot presses the button.
  witGad(m, A, f) {
    if (this.gadWhy(m)) return; const e = A.tgt, D = e ? Math.hypot(e.x - m.x, e.y - m.y) : 1e9, k = m.gad.k, go = () => { if (!this.gadUse(m)) return; if (m.vis && this.once('gad')) this.chat('gad', null, 1); }; if (k !== 'jets' && !e || Math.random() < .35) return;
    if (k === 'jets') { const hot = this.gHot?.length && this.ash[(m.y / CELL | 0) * GW + (m.x / CELL | 0)] && this.gHot.some(h => Math.hypot(h.x - m.x, h.y - m.y) < 24), s = this.spans?.length ? this.spanAt(m.x, m.y) : -1; if (hot || s >= 0 && this.spans[s].t) return go(); if (!e) { if (A.stuck > .8) go(); return; } const a = Math.atan2(e.y - m.y, e.x - m.x), to = A.pref < D * .6 && D < 330, off = D < A.pref * .5; if (!to && !off && !A.block) return; const x = m.ix, y = m.iy; if (to || off) { m.ix = Math.cos(a) * (off ? -1 : 1); m.iy = Math.sin(a) * (off ? -1 : 1); } go(); m.ix = x; m.iy = y; }
    else if (k === 'decoy') { if (D < 260 && !A.block && (f < .85 || m.heat > m.st.cap * .6)) go(); }
    else if (k === 'jammer') { if (D > 110 && f < .8) go(); }
    else if (D < 210 && m.v > 8 && !(m.mineT > this.t)) { m.mineT = this.t + 5; go(); }
  },
  // An ally who is nearly done for walks home, once asked, unless you would then be outnumbered: the machine is safe, and gone.
  pullOut(m) { if (this.mode || this.over || this.cfg.duel || m.human) return; const up = q => this.mechs.filter(e => !e.dead && !e.owner && !e.empty && e.side === q).length; if (up(1) > up(0) - 1) return; m.asked = true; if (Math.random() > .6) return; m.ai.flee = this.t || .01; m.ai.path = []; m.ai.think = 0; this.chat('pull', m, 1); this.toast(m.name + ' is pulling out', '#f0c876'); }
});
