'use strict';
// Missions of the Workshop. A map with orders `o` is a mission: { g goal, s its seconds, f and f2 squares of the two flags, r up to six rules, br briefing, won, lost, v [seconds, difficulty, mark] the maker's own win }.
// A rule is one sentence: { w when, a seconds, k what falls, t then, n how many, id mech, e from where, x words, h speaker }. Units may carry p (squares of a patrol, empty = stands guard) and l (a packed loadout).
const Orders = (() => {
  const MAXR = 6, MAXP = 6, LIVE = 14, N = 588;
  const GOAL = { kill: 'Destroy everyone', reach: 'Reach the flag', hold: 'Hold the flag', last: 'Stay alive' }, SECS = { hold: [30, 60, 90, 120], last: [60, 120, 180, 240, 300] }, TIMES_ = [15, 30, 45, 60, 90, 120, 180, 240, 300];
  const WHEN = { start: 'the battle begins', time: 'time has passed:', flag: 'the flag is reached', half: 'half the enemies are gone', all: 'every enemy is gone', fall: 'the first one falls:', last: 'the last one falls:', hurt: 'you are badly damaged' };
  const THEN = { come: 'enemies come:', join: 'a friend joins you:', say: 'the radio says:', wx: 'the weather turns to:', move: 'the flag moves to the second flag', alarm: 'all guards hunt you', open: 'these collapse:', win: 'you have won', lose: 'you have lost' };
  const FROM = { n: 'from the north', e: 'from the east', s: 'from the south', w: 'from the west', u: 'out of the ground' };
  // Only what the bitmap font can write, so the words look the same in the battle.
  const words = (s, n) => String(s ?? '').normalize('NFD').replace(/[‘’]/g, "'").replace(/[“”"]/g, "'").replace(/[–—]/g, '-').replace(/[^A-Za-z0-9 .,:\-+/%!'()?]/g, '').replace(/ +/g, ' ').trim().slice(0, n);
  const mechOk = id => typeof id === 'string' && Object.hasOwn(CHASSIS, id) && !CHASSIS[id].npc, sq = i => Number.isInteger(i) && i >= 0 && i < N ? i : null, one = (L, v, d) => L.includes(v) ? v : d;
  const rule = (w = 'time', t = 'say') => cleanR({ w, t });
  function cleanR(r) {
    if (!r || !Object.hasOwn(WHEN, r.w) || !Object.hasOwn(THEN, r.t)) return null; const o = { w: r.w, t: r.t };
    if (r.w === 'time') o.a = one(TIMES_, r.a, 60); if (r.w === 'fall' || r.w === 'last') o.k = Shop.KNOWN.has(r.k) ? r.k : 'gate'; if (r.t === 'open') o.q = Shop.KNOWN.has(r.q) ? r.q : 'gate';
    if (r.t === 'come' || r.t === 'join') { o.id = mechOk(r.id) ? r.id : 'harrow'; o.e = one(Object.keys(FROM), r.e, r.t === 'come' ? 'n' : 'w'); if (r.t === 'come') o.n = one([1, 2, 3], r.n, 1); }
    if (r.t === 'say') { o.x = words(r.x, 140); o.h = words(r.h, 16) || 'Quill'; } if (r.t === 'wx') o.x = Object.hasOwn(WEATHER, r.x) ? r.x : 'fog'; return o;
  }
  const blank = () => ({ g: 'kill', s: 60, f: null, f2: null, r: [], br: '', won: '', lost: '' });
  function clean(q) {
    if (!q || typeof q !== 'object' || !Object.hasOwn(GOAL, q.g)) return null; const o = blank(); o.g = q.g; o.s = one(SECS[q.g] || [60], q.s, SECS[q.g]?.[1] || 60); o.f = sq(q.f); o.f2 = sq(q.f2); if (o.f2 === o.f) o.f2 = null;
    o.r = (Array.isArray(q.r) ? q.r : []).slice(0, MAXR).map(cleanR).filter(Boolean); o.br = words(q.br, 300); o.won = words(q.won, 160); o.lost = words(q.lost, 160);
    if (Array.isArray(q.v) && Number.isInteger(q.v[0]) && q.v[0] >= 0 && q.v[0] < 36000 && Object.hasOwn(DIFF, q.v[1]) && Number.isInteger(q.v[2])) o.v = q.v.slice(0, 3); return o;
  }
  // ----- a loadout of the hangar on an enemy -----
  const pack = lo => [lo.eng, lo.paint || 0, COMPS.map(c => lo.arm[c] || 0), COMPS.map(c => lo.items[c].map(i => i.g ? [i.id, i.g] : [i.id]))];
  function unpack(id, l) {
    try {
      const ch = CHASSIS[id], cls = WC(ch), lo = { eng: Object.hasOwn(ITEMS, l[0]) && ITEMS[l[0]].engine && ITEMS[l[0]].cls === cls ? l[0] : 'eng' + cls + 0, paint: Array.isArray(l[1]) ? paintOk(l[1]) ? [...l[1]] : 0 : PAINTS[l[1]] ? l[1] : 0, arm: {}, items: {}, tk: {} }; for (const c of COMPS) { lo.arm[c] = 0; lo.items[c] = []; }
      COMPS.forEach((c, i) => l[3][i].slice(0, 20).forEach(([q, g]) => { if (Object.hasOwn(ITEMS, q) && !ITEMS[q].engine && !whyNot(ch, lo, c, q)) lo.items[c].push(ITEMS[q].weapon ? { id: q, g: one([1, 2, 3], g, 1) } : { id: q }); }));
      COMPS.forEach((c, i) => { lo.arm[c] = Math.floor(clamp(+l[2][i] || 0, 0, maxArmour(ch, c)) / 5) * 5; while (lo.arm[c] > 0 && calc(ch, lo).tons > ch.tons + .001) lo.arm[c] -= 5; }); return lo;
    } catch (e) { return null; }
  }
  // What travels behind the units in the text: [orders, { place in the list of units: [patrol, loadout] }].
  const extra = m => { const u = {}; m.u.forEach((q, i) => { if (q.p || q.l) u[i] = [q.p || 0, q.l || 0]; }); return m.o || Object.keys(u).length ? JSON.stringify([m.o || 0, u]) : ''; };
  function take(m, s) { const [o, u] = JSON.parse(s); m.o = clean(o); m.u.forEach((q, i) => { const e = u?.[i]; if (!e || q.s === 'me') return; if (Array.isArray(e[0])) q.p = e[0].map(sq).filter(v => v !== null).slice(0, MAXP); const lo = e[1] && unpack(q.id, e[1]); if (lo) q.l = pack(lo); }); if (m.o?.v && m.o.v[2] !== sum(m)) delete m.o.v; }
  // A mark of everything that decides whether the mission can be won: the maker's win counts until one of it changes.
  const sum = m => { const o = m.o && { ...m.o, br: '', won: '', lost: '' }; if (o) delete o.v; let h = 7; for (const c of Shop.enc({ ...m, n: 'x', o })) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };

  // ----- can it be played? Returns what is wrong, or ''. cut(square) = the player cannot get there. -----
  function check(m, ch, cut, entry) {
    const o = m.o, any = f => o.r.some(f), flag = ['reach', 'hold'].includes(o.g) || any(r => r.w === 'flag'), foes = m.u.some(u => u.s === 1), more = r => r.t === 'come' && ['start', 'time', 'half', 'all'].includes(r.w);
    if (o.g === 'kill' && !foes && !any(r => r.t === 'come' && ['start', 'time'].includes(r.w))) return 'There is nobody to destroy. Place an enemy, or let some come.';
    if ((flag || any(r => r.t === 'move')) && o.f === null) return 'This mission needs a flag. Put it on the map.'; if (any(r => r.t === 'move') && o.f2 === null) return 'The flag moves, but there is no second flag. Put it on the map.';
    if (flag && cut(o.f)) return `Your ${ch.name} cannot get to the flag.`; if (any(r => r.t === 'move') && cut(o.f2)) return `Your ${ch.name} cannot get to the second flag.`;
    for (const [i, r] of o.r.entries()) {
      const no = s => `Rule ${i + 1}: ${s}`; if (r.t === 'lose' && r.w === 'start') return no('you would lose at once.'); if (r.t === 'lose' && r.w === 'time' && o.g === 'last' && r.a <= o.s) return no('you would lose before the time is up.'); if (r.t === 'win' && r.w === 'start') return no('you would win at once.');
      if ((r.w === 'fall' || r.w === 'last') && !m.t.includes(r.k)) return no(`there is no ${Shop.NM[r.k].toLowerCase()} on the map.`); if ((r.w === 'fall' || r.w === 'last') && PROPS[r.k].solid) return no('nothing can break that.'); if (r.t === 'open' && !m.t.includes(r.q)) return no(`there is no ${Shop.NM[r.q].toLowerCase()} on the map.`);
      if (r.t === 'say' && !r.x) return no('the radio has nothing to say.'); if ((r.t === 'come' || r.t === 'join') && r.e !== 'u' && !entry(r.e, r.id).length) return no(`the ${CHASSIS[r.id].name} finds no way in ${FROM[r.e]}.`); if (r.w === 'half' && !foes) return no('there is no enemy on the map to begin with.');
    } return '';
  }

  // ----- the panel beside the map -----
  const opt = (v, n, on) => `<option value="${v}" ${on ? 'selected' : ''}>${n}</option>`, sel = (d, L, v, l) => `<select data-a="ws" data-v="ord" data-c="${d}" aria-label="${l}">${L.map(([k, n]) => opt(k, n, String(k) === String(v))).join('')}</select>`, secs = s => s < 60 ? s + ' seconds' : s % 60 ? `${s / 60 | 0}:${s % 60} minutes` : s === 60 ? 'a minute' : s / 60 + ' minutes';
  function panel(m, e, mechs, tool) {
    const o = m.o; if (!o) return `<h3>Mission</h3><p style="margin:6px 0 10px">Give this map a goal, up to six rules, a briefing and a radio. Without them it is a plain fight to the last.</p><button data-a="ws" data-v="ord" data-c="on">Make it a mission</button>`;
    const kinds = [...new Set(m.t.filter(Boolean))].map(k => [k, Shop.NM[k]]).sort((a, b) => a[1] < b[1] ? -1 : 1), things = v => kinds.some(k => k[0] === v) ? kinds : [[v, Shop.NM[v]], ...kinds], who = Object.entries(CHASSIS).filter(([id]) => mechOk(id)).map(([id, c]) => [id, c.name]).sort((a, b) => a[1] < b[1] ? -1 : 1), inp = (d, v, n, l) => `<input data-wo="${d}" value="${e(v)}" maxlength="${n}" autocomplete="off" aria-label="${l}" placeholder="${l}">`;
    const T = (k, n) => `<button data-a="ws" data-v="tool" data-c="${k}" class="${tool === k ? 'on' : ''}">${n}</button>`;
    return `<div class="row sp"><h3>Mission</h3><button data-a="ws" data-v="ord" data-c="off">Back to a plain fight</button></div><div class="two"><label>Goal${sel('g', Object.entries(GOAL), o.g, 'Goal')}</label>${SECS[o.g] ? `<label>For${sel('s', SECS[o.g].map(s => [s, secs(s)]), o.s, 'How long')}</label>` : ''}</div><div class="wsg wsu" style="margin-top:10px">${T('f:1', o.f === null ? 'Place the flag' : 'Move the flag')}${T('f:2', 'Second flag')}</div>
      <h3>Rules</h3>${o.r.map((r, i) => `<div class="wsr"><span>${i + 1}. When</span>${sel(i + ':w', Object.entries(WHEN), r.w, `Rule ${i + 1}, when`)}${r.w === 'time' ? sel(i + ':a', TIMES_.map(s => [s, secs(s)]), r.a, 'How long') : r.k ? sel(i + ':k', things(r.k), r.k, 'Of what') : ''}<span>then</span>${sel(i + ':t', Object.entries(THEN), r.t, `Rule ${i + 1}, then`)}${r.t === 'come' ? sel(i + ':n', [[1, 'one'], [2, 'two'], [3, 'three']], r.n, 'How many') : ''}${r.id ? sel(i + ':id', who, r.id, 'Which mech') + sel(i + ':e', Object.entries(FROM), r.e, 'From where') : ''}${r.t === 'wx' ? sel(i + ':x', Object.entries(WEATHER).map(([k, w]) => [k, w.name]), r.x, 'Weather') : ''}${r.t === 'open' ? sel(i + ':q', things(r.q), r.q, 'What collapses') : ''}${r.t === 'say' ? inp(i + ':h', r.h, 16, 'Who speaks') + inp(i + ':x', r.x, 140, 'The words') : ''}<button data-a="ws" data-v="ord" data-c="${i}:del" aria-label="Take rule ${i + 1} away">Take away</button></div>`).join('') || '<p class="dim" style="margin-top:6px">No rules yet. A rule is one sentence: when something happens, then something else does.</p>'}
      <button data-a="ws" data-v="ord" data-c="add" style="margin-top:10px" ${o.r.length >= MAXR ? 'disabled' : ''}>${o.r.length >= MAXR ? 'Six rules are the most' : 'Add a rule'}</button>
      <h3>Words</h3><label>Briefing<textarea data-wo="br" maxlength="300" rows="3">${e(o.br)}</textarea></label><div class="two"><label>When it is won<textarea data-wo="won" maxlength="160" rows="2">${e(o.won)}</textarea></label><label>When it is lost<textarea data-wo="lost" maxlength="160" rows="2">${e(o.lost)}</textarea></label></div><p id="wsV" class="dim"></p>`;
  }
  const proof = o => o.v ? `Proven: won in ${clock(o.v[0])} on ${DIFF[o.v[1]].name}.` : 'Not proven yet. Win it once yourself, and everybody sees that it can be done.', clock = t => `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`;
  // One change in the panel. Returns true when the page has to be drawn again.
  function edit(m, d, v) {
    if (d === 'on') { m.o = blank(); return true; } if (d === 'off') { m.o = null; return true; } const o = m.o; if (!o) return false; if (d === 'add') { if (o.r.length < MAXR) o.r.push(rule()); return true; }
    const [i, k] = d.split(':'); if (k === undefined) { if (d === 's') o.s = +v; else o[d] = v; m.o = clean(o); return d === 'g'; } if (k === 'del') { o.r.splice(+i, 1); return true; }
    const r = { ...o.r[+i], [k]: ['a', 'n'].includes(k) ? +v : v }; if (k === 't') delete r.x; o.r[+i] = cleanR(r); return ['w', 't'].includes(k);
  }
  const aim = o => GOAL[o.g].toLowerCase() + (SECS[o.g] ? `, ${secs(o.s)}` : '');
  const goal = o => GOAL[o.g] + (SECS[o.g] ? `, ${secs(o.s)}` : '');
  const brief = (m, e) => { const o = m.o, need = SECS[o.g] ? `, ${secs(o.s)}` : ''; return `<h2>${e(m.n)}</h2>${o.br ? `<p style="margin-top:10px">${e(o.br)}</p>` : ''}<p class="brass" style="margin-top:10px">${GOAL[o.g]}${need}.</p><p class="dim">${proof(o)}</p><div class="stack"><button class="go" data-a="ws" data-v="begin">Begin</button><button data-a="close">Not yet</button></div>`; };
  const result = (m, r, e) => `<h2>${r.win ? 'Mission complete' : 'Mission failed'}</h2><p style="margin-top:10px">${e(r.win ? m.o.won || 'It is done.' : m.o.lost || 'It is not done.')}</p><p class="dim">${r.win ? 'Won in' : 'Lost after'} ${clock(r.time | 0)}, ${r.kills} beaten.</p><div class="stack"><button class="go" data-a="ws" data-v="begin">${r.win ? 'Play it again' : 'Try again'}</button><button data-a="close">Back to the Workshop</button></div>`;
  return { MAXP, LIVE, GOAL, WHEN, THEN, FROM, SECS, rule, cleanR, blank, clean, pack, unpack, extra, take, sum, check, panel, proof, clock, edit, aim, goal, brief, result, words };
})();

// ----- in the battle: guards on every map of the Workshop, orders where the map has them -----
Object.assign(Battle.prototype, {
  ownSetup() {
    if (this.cfg.hull) COMPS.forEach((c, i) => { this.me.arn[c] *= this.cfg.hull[i][0]; this.me.str[c] *= this.cfg.hull[i][1]; }); // damage from the map before (chains.js)
    const m = this.cfg.own, S = this.cfg.slots, F = this.mechs.filter(q => q !== this.me && q !== this.guest); this.beats = []; [...S.filter(s => s.ally), ...S.filter(s => !s.ally)].forEach((s, i) => { if (s.p) this.beats.push({ m: F[i], L: [s.at, ...s.p].map(Shop.mid), i: s.p.length ? 1 : 0, w: 0 }); });
    if (!m.o) return; const o = m.o, n = k => this.props.filter(p => p.k === k).length; this.ord = { o, t: 0, n0: F.filter(q => q.side).length, went: [], had: {}, held: 0, flag: o.f === null ? null : Shop.mid(o.f), got: false, wait: [], way: {}, home: m.u.find(u => u.s === 'me').i };
    for (const r of o.r) if (r.k) this.ord.had[r.k] = n(r.k); this.ord.prey = o.r.filter(r => r.t === 'lose' && r.k).map(r => r.k);
  },
  ownTick(dt) {
    for (const b of this.beats) { const m = b.m, A = m.ai; if (b.off || m.dead || !A || A.flee) continue; const p = b.L[b.i]; A.goal = p; if (!A.tgt && b.L.length > 1 && Math.hypot(p[0] - m.x, p[1] - m.y) < 44 && (b.w += dt) > 1.5) { b.w = 0; b.i = (b.i + 1) % b.L.length; } }
    if (this.ord && !this.over) this.ordTick(dt);
  },
  // The players still standing: one, or two online.
  ordYou() { return [this.me, ...this.guest?.human ? [this.guest] : []].filter(m => !m.dead); },
  ordSay(s, c) { this.toast(s, c); this.tell?.(s, c); },
  ordOpen(k) { for (const o of this.props.filter(o => o.k === k)) if (o.p.solid) { this.idx(o, false); this.props.splice(this.props.indexOf(o), 1); o.hp = 0; o.gone = true; this.navDirty = true; this.boom(o.x, o.y, 30); } else this.raze(o, null); },
  // What a guest's device shows of the orders; the host alone decides.
  ordState() { const Z = this.ord; return Z ? [Z.flag, Math.round(Z.held * 10) / 10, Z.got ? 1 : 0, Z.more ? 1 : 0, Z.o.r.map((r, i) => Z.went[i] ? 1 : 0)] : 0; },
  ordTake(s) { const Z = this.ord; if (!Z || !Array.isArray(s)) return; const f = s[0]; Z.flag = Array.isArray(f) ? [clamp(+f[0] || 0, 0, MAPW), clamp(+f[1] || 0, 0, MAPH)] : null; Z.held = +s[1] || 0; Z.got = !!s[2]; Z.more = !!s[3]; if (Array.isArray(s[4])) Z.went = s[4].map(v => !!v); },
  ordFoes() { return this.mechs.filter(m => (m.ctrl ? m.ctrl.side : m.side) === 1 && !m.dead && !m.owner && !m.empty); },
  ordTick(dt) {
    const Z = this.ord, o = Z.o, P = this.ordYou(), end = w => { this.over = w; Snd.play(w === 'win' ? 'win' : 'lose'); this.toast(w === 'win' ? 'Mission complete' : 'Mission failed', w === 'win' ? '#e8c36a' : '#e8553a'); this.ui.phase(w); }; if (!P.length) return end('loss');
    const F = this.ordFoes(), near = Z.flag && Math.min(...P.map(me => Math.hypot(me.x - Z.flag[0], me.y - Z.flag[1]))); if (o.g === 'hold' && near < 110 && !F.some(e => Math.hypot(e.x - Z.flag[0], e.y - Z.flag[1]) < 110)) Z.held += dt; if (near < 60) Z.got = true;
    if ((Z.t -= dt) > 0) return; Z.t = .2; if (Z.wait.length && F.length < Orders.LIVE) { this.ordCome(...Z.wait.shift()); if (!F.length) return; }
    const hp = Math.min(...P.map(me => COMPS.reduce((n, c) => n + me.arn[c] + me.str[c], 0) / COMPS.reduce((n, c) => n + me.arx[c] + me.stx[c], 0))), left = k => this.props.filter(p => p.k === k).length, met = r => r.w === 'start' || r.w === 'time' && this.t >= r.a || r.w === 'flag' && Z.got || r.w === 'half' && Z.n0 && F.filter(e => !e.late).length <= Z.n0 / 2 || r.w === 'all' && !F.length && !Z.wait.length && this.t > 1 || r.w === 'fall' && left(r.k) < Z.had[r.k] || r.w === 'last' && !left(r.k) || r.w === 'hurt' && hp < .5;
    const was = Z.flag, due = o.r.map((r, i) => i).filter(i => !Z.went[i] && met(o.r[i])); let wave = false;
    for (const i of due) { const r = o.r[i]; if (r.w === 'all' && r.t === 'come') { if (wave) continue; wave = true; } Z.went[i] = true; if (r.t === 'win' || r.t === 'lose') return end(r.t === 'win' ? 'win' : 'loss'); this.ordDo(r); }
    if (Z.flag !== was) { Z.got = false; Z.held = 0; return; } const more = Z.wait.length || o.r.some((r, i) => !Z.went[i] && r.t === 'come' && ['start', 'time', 'half', 'all'].includes(r.w)); Z.more = more && !F.length;
    if (o.g === 'kill' ? !F.length && !more : o.g === 'reach' ? Z.got : o.g === 'hold' ? Z.held >= o.s : this.t >= o.s) return end('win');
    if (Z.prey.length) for (const e of F) if (e.ai && !e.ai.tgt && !this.beats.some(b => b.m === e && !b.off)) { let b = null, d = 1e9; for (const p of this.props) if (Z.prey.includes(p.k)) { const D = Math.hypot(p.x - e.x, p.y - e.y); if (D < d) { d = D; b = p; } } e.ai.prey = b; e.ai.goal = b ? [b.x, b.y] : null; } else if (e.ai) e.ai.prey = null;
  },
  ordDo(r) {
    const Z = this.ord, you = this.ordYou()[0] || this.me; if (r.t === 'say') this.say(r.h, r.x); else if (r.t === 'wx') { this.setWx(r.x); this.ordSay('Weather: ' + WEATHER[r.x].name, '#9ab8d8'); } else if (r.t === 'move') { Z.flag = Shop.mid(Z.o.f2); this.ordSay('The flag has moved', '#f0c876'); Snd.play('lock'); }
    else if (r.t === 'alarm') { for (const b of this.beats) { b.off = true; if (b.m.ai) b.m.ai.goal = null; } for (const e of this.ordFoes()) if (e.ai) e.ai.hunt = [you.x, you.y], e.ai.huntT = this.t + 7; this.ordSay('They know you are here', '#e8553a'); Snd.play('warn'); }
    else if (r.t === 'open') { this.ordOpen(r.q); }
    else for (let i = 0; i < (r.n || 1); i++) Z.wait.push([r, i]);
    if (r.t === 'come') { this.ordSay('Contacts inbound', '#e8553a'); Snd.play('warn'); }
  },
  // Somebody new, from an edge with a way in or out of the ground a little off.
  ordCome(r) {
    const Z = this.ord, Y = this.ordYou(), me = Y[0] || this.me, k = r.e + r.id, L = Z.way[k] ||= Shop.entry(this.cfg.own, r.e, r.id, Z.home), foe = r.t === 'come', D = p => Math.min(...(Y.length ? Y : [me]).map(q => Math.hypot(p[0] - q.x, p[1] - q.y))), free = p => !this.mechs.some(m => !m.dead && Math.hypot(m.x - p[0], m.y - p[1]) < 60); let P = L.map(Shop.mid).filter(free); if (r.e === 'u') P = P.filter(p => D(p) > 170 && D(p) < 420); else if (P.some(p => D(p) > 330)) P = P.filter(p => D(p) > 330); if (!P.length) P = L.map(Shop.mid); if (!P.length) return;
    let p = pick(P); if (r.n > 1 && Z.near?.r === r) p = P.sort((a, b) => Math.hypot(a[0] - Z.near.p[0], a[1] - Z.near.p[1]) - Math.hypot(b[0] - Z.near.p[0], b[1] - Z.near.p[1]))[0]; Z.near = { r, p }; const m = this.join(r.id, foe ? 1 : 0, ...p, { diff: foe ? this.diff : DIFF.medium, pal: foe ? ENEMY_PAL[Math.random() * 3 | 0] : ALLY_PAL[0] }); m.late = true; if (this.dark) m.lit = true; m.leg = m.torso = m.aimA = Math.atan2(me.y - m.y, me.x - m.x);
    if (r.e === 'u') { this.burst(m.x, m.y, 26, '#6a5a48', 90, 80, 9); this.shake = 5; } if (!foe) this.ordSay(m.name + ' joins you', '#8fd8f0');
  },
  // An enemy with nobody in sight breaks what must not fall.
  ownPrey(m) { const o = m.ai.prey, D = Math.hypot(o.x - m.x, o.y - m.y); if (o.hp <= 0 || D > 150) return; const b = this.los(m.x, m.y, o.x, o.y); if (b && b !== o) return; m.ix = m.iy = 0; m.ai.stuck = 0; m.aimA = Math.atan2(o.y - m.y, o.x - m.x); m.aimD = D; if (Math.abs(angDiff(m.torso, m.aimA)) < .12) for (const w of m.w) if (w.cd <= 0 && D < w.d.rng && !(w.d.min > D) && m.heat + w.d.heat < m.st.cap * .6) this.fire(m, w); },
  ordMarks() { const Z = this.ord, g = Z.o.g, F = this.ordFoes(); return Z.flag && (g === 'reach' || g === 'hold' || !Z.got && Z.o.r.some((r, i) => r.w === 'flag' && !Z.went[i])) ? [{ x: Z.flag[0], y: Z.flag[1] }] : g === 'kill' && F.length < 3 ? F : []; },
  ordHud(x, W, H, r) {
    if (this.over) return; const Z = this.ord, o = Z.o, small = W < 250, n = this.ordFoes().length; text(x, o.g === 'kill' ? Z.more ? 'More are coming' : `Destroy everyone, ${n} left` : o.g === 'reach' ? 'Reach the flag' : o.g === 'hold' ? `Hold the flag, ${Math.ceil(Math.max(0, o.s - Z.held))} s` : `Stay alive, ${Orders.clock(Math.ceil(Math.max(0, o.s - this.t)))}`, small ? W / 2 : 6, small ? 76 : 28, '#f0c876', small ? .5 : 0); this.pointAt(x, W, H, r, this.ordMarks());
  },
  ordPaint(x) {
    const f = this.ord.flag; if (!f || !this.ordMarks().some(p => p.x === f[0] && p.y === f[1])) return; const [X, Y] = f, hold = this.ord.o.g === 'hold', c = '#f0c876';
    for (const [r, a] of hold ? [[110, .85], [104, .3]] : [[56, .8]]) { x.strokeStyle = c; x.globalAlpha = a; x.lineWidth = 2; x.beginPath(); this.outline(Array.from({ length: 40 }, (_, i) => [X + Math.cos(i / 40 * TAU) * r, Y + Math.sin(i / 40 * TAU) * r])).forEach((p, i) => i ? x.lineTo(p[0] | 0, p[1] | 0) : x.moveTo(p[0] | 0, p[1] | 0)); x.closePath(); x.stroke(); } x.globalAlpha = 1; x.lineWidth = 1; this.pennon(x, X, Y, 0, c);
  },
});
