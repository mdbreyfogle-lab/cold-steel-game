// Cold Steel: Galactic Conquest, a strategy game round the battles. One turn is a week: place the team, fight once, then the rivals move.
// S.conq holds the run; the company's mechs, parts and credits are a profile of their own (S.mode 'conq', like the mercenary's). Rules here, buttons and battles in ui.js (launchCq).
// Owners: y you, l the Ninth Levy, t the Tithe House, f nobody. A place has a level (lv), the strength that holds it; yours are held by pilots and a small militia.
const Conq = (() => {
  // Kinds of place and the battle they give. mode: a skirmish mode; map: a fixed kind of map; nest: hold out against waves.
  const KIND = {
    field: { n: 'Open battle', d: 'Destroy everything on the other side.' }, flag: { n: 'Capture the Flag', mode: 'flag', d: 'Bring three flags home, or destroy them all.' },
    hill: { n: 'King of the Hill', mode: 'hill', d: 'Hold the hill for 30 seconds, or destroy them all.' }, core: { n: 'Reactor Raid', mode: 'core', d: 'Break their reactor before they break yours.' },
    fort: { n: 'Fortress', map: 'fort', d: 'They stand behind walls and gates. When it falls, rivals on the same planet lose a level.' }, nest: { n: 'Nest', d: 'Hold out against four waves of xenoids.' }
  };
  // Planets: name, place on the wide and on the narrow map in percent, radius, places [name, kind, ground, owner, level].
  const W = [
    { n: 'Tallow', at: [12, 64], sm: [20, 80], r: 34, p: [['Landing Yard', 'field', 'yard', 'y', 0], ['Rib Market', 'flag', 'waste', 'f', 1], ['The Cutters', 'field', 'yard', 'f', 1], ['Tallow Gate', 'fort', 'waste', 'l', 2]] },
    { n: 'Brack', at: [25, 25], sm: [22, 55], r: 28, p: [['Sunk Chapel', 'hill', 'mire', 'f', 1], ['Reed Town', 'field', 'beach', 'f', 1], ['Pump Nine', 'core', 'mire', 't', 2], ['The Ferry', 'flag', 'beach', 'f', 2]] },
    { n: 'Orrin', at: [39, 68], sm: [54, 69], r: 36, p: [['Great Hammer', 'core', 'foundry', 'l', 3], ['Slag Row', 'field', 'caldera', 'l', 2], ['Orrin Keep', 'fort', 'foundry', 'l', 4], ['Ash Rail', 'flag', 'caldera', 'f', 2]] },
    { n: 'Vesk', at: [48, 23], sm: [50, 38], r: 30, p: [['North Mast', 'hill', 'arctic', 'f', 2], ['Pine Shelter', 'field', 'forest', 'f', 1], ['The Icebreaker', 'flag', 'arctic', 'f', 2], ['Vesk Battery', 'fort', 'arctic', 't', 3]] },
    { n: 'Low Candle', at: [62, 50], sm: [80, 54], r: 34, p: [['Lamp Street', 'field', 'city', 't', 3], ['The Bone Exchange', 'flag', 'necro', 't', 3], ['Candle Dam', 'core', 'city', 't', 3], ['Bell Hill', 'hill', 'necro', 'f', 2]] },
    { n: 'Pale Quarter', at: [76, 21], sm: [78, 25], r: 28, p: [['Mirror Field', 'hill', 'glass', 't', 4], ['Salt Bank', 'flag', 'salt', 't', 4], ['The Pane', 'fort', 'glass', 't', 5]] },
    { n: 'Murr', at: [74, 78], sm: [82, 80], r: 32, p: [['The Soft Door', 'nest', 'fungal', 'f', 2], ['Nursery Hill', 'nest', 'hive', 'f', 3], ['Lantern Pit', 'field', 'fungal', 'f', 2], ['Old Camp', 'fort', 'hive', 'f', 3]] },
    { n: 'The Hulk', at: [91, 50], sm: [24, 18], r: 26, p: [['Bridge Deck', 'hill', 'orbit', 'l', 4], ['Reactor Nine', 'core', 'orbit', 'l', 4], ['The Spine', 'fort', 'orbit', 'l', 5]] }
  ], LANE = [[0, 1], [0, 2], [1, 3], [1, 2], [2, 4], [3, 4], [3, 5], [4, 6], [4, 5], [5, 7], [6, 7]];
  const P = W.flatMap((w, k) => w.p.map(([n, kind, bio, o, lv]) => ({ n, kind, bio, o, lv, w: k }))), N = P.length, GOAL = 20, TEAM = 3, TOP = 6;
  const WHO = { y: 'You', l: 'The Ninth Levy', t: 'The Tithe House', f: 'Nobody' }, COL = { y: '#f0b94a', l: '#e2604c', t: '#58b0c4', f: '#b9b2a6' };
  const PALS = { l: ['#6a2420', '#b0a080', 'gRed'], t: ['#22505c', '#c8b070', 'gBlue'], f: ['#5e4432', '#77716a', 'gAmber'] };
  // What a level sends, in weights: light 1, medium 2, heavy 3, assault 4.5.
  const POOL = { l: 'jackal templar harrow bastion gravemaker cathedral colossus', t: 'carrion wasp penitent mortis revenant arbiter leviathan', f: 'stray jackal flagellant templar penitent bastion' }, VAL = { L: 1, M: 2, H: 3, S: 4.5 }, BUD = [0, 1, 2, 3.5, 5.5, 8, 11];
  const NAMES = 'Hob Carrow,Ines Orlo,Wick,Maro Teal,Old Dessa,Finch,Ruben Ash,Sal Verro,Nine-Toes,Cass Umber,Pit Lowell,Yara Stone,Brannock,Little Oke,Edda Crane,Quillon'.split(',');
  const COST = { scout: 2, rush: 3, hire: 10, ask: 10, buy: 15 }, PRICE = { jackal: 220, templar: 520, bastion: 900, cathedral: 1700 }; // free play gives these four away
  const price = id => PRICE[id] ?? CHASSIS[id].price;

  // ----- strength and odds -----
  const T0 = {}; // about 2 for a stock Templar
  const power = (id, lo, hp = 100) => { const r = calc(CHASSIS[id], lo), body = r.armour + COMPS.reduce((n, c) => n + structOf(CHASSIS[id], c), 0); return Math.sqrt(Math.max(1, r.dps) * body) * (T0.k ||= (() => { T0.k = 1; const n = power('templar', stock('templar')); return 2 / n; })()) * (.35 + .65 * hp / 100); };
  const odds = (a, b) => a <= 0 ? 0 : b <= 0 ? 1 : clamp(1 / (1 + (b / a) ** 5), .03, .97), pct = v => Math.round(v * 100) + '%';
  const at = (C, o) => { const L = []; for (let i = 0; i < N; i++) if (C.own[i] === o) L.push(i); return L; }, near = (a, b) => a === b || LANE.some(l => l.includes(a) && l.includes(b));
  // Places an owner can reach: on a planet where it holds something, or one lane further.
  const reach = (C, o) => { const w = new Set(at(C, o).map(i => P[i].w)); return i => C.own[i] !== o && [...w].some(k => near(k, P[i].w)); };
  // The machines of a level, always the same for the same place, level and run.
  function squad(C, o, lv, key) {
    const L = [], ids = POOL[o].split(' '), max = lv > 4 ? 5 : lv > 2 ? 4 : 3; let b = BUD[clamp(lv, 1, TOP)], k = 0;
    while (b >= 1 && L.length < max) { const left = max - L.length, ok = ids.filter(id => VAL[CHASSIS[id].cls] <= b && VAL[CHASSIS[id].cls] * left >= b * .8), q = ok.length ? ok : ids.filter(id => VAL[CHASSIS[id].cls] <= b); const id = q[hash(C.seed % 9973 + key * 31, lv * 7 + k++ * 13) * q.length | 0]; L.push({ id, o }); b -= VAL[CHASSIS[id].cls]; }
    return L;
  }
  // Who waits at a place: its squad, and any mech of yours that was left there.
  function foes(C, i, plan) {
    const o = plan ? plan.s : C.own[i], L = squad(C, o, plan ? plan.lv : C.lv[i], i + (plan ? 50 : 0)); if (plan) return L;
    C.cap.filter(c => c.at === i).slice(0, 2).forEach((c, k) => { const s = { id: c.id, lo: c.lo, cap: c, o }; if (L.length > 1 && k < L.length - 1) L[k] = s; else L.push(s); }); return L;
  }
  const might = (L, d = DIFF.medium) => L.reduce((n, s) => n + power(s.id, s.lo || stock(s.id)), 0) * Math.sqrt(d.dmg * d.arm);
  const guards = (C, i) => C.pil.filter(p => p.at === i && p.m && !p.out), mine = (S, L) => L.reduce((n, p) => n + power(p.m, S.mechs[p.m], C_(S).hp[p.m] ?? 100) * (1 + p.xp * .04), 0), C_ = S => S.conq;
  // People who live there take up arms: the longer a place is yours, the more of them, and most where the whole planet is.
  const MIL = [.5, 1.3, 2.4, 3.6], milMax = (C, i) => full(C, P[i].w) ? 3 : 2;
  const wall = i => P[i].kind === 'fort' ? 1.4 : 1;
  // Odds that a place of yours holds against a plan without you.
  const holds = (S, i, pl) => odds((mine(S, guards(S.conq, i)) + MIL[S.conq.lv[i]]) * wall(i), might(foes(S.conq, i, pl), DIFF[S.conq.diff]));
  const party = (S, i) => { const C = S.conq; return C.pil.filter(p => p.m && !p.out && (p.at === 'me' || p.at === i && C.own[i] === 'y')).slice(0, 3); };
  const chance = (S, i, L) => { const C = S.conq; return odds(mine(S, party(S, i)) + power(S.act, S.mechs[S.act], C.hp[S.act] ?? 100) * 1.05, might(L, DIFF[C.diff])); };

  // ----- a run -----
  const start = diff => {
    const C = { week: 1, diff, inf: 6, seed: Math.random() * 1e6 | 0, own: P.map(p => p.o).join(''), lv: P.map(p => p.lv), pil: [], hp: {}, cap: [], plan: [], rep: [], dead: [], met: 0, asked: false, scout: false, over: '', from: '', lost: 0, won: 0 };
    hire(C); hire(C); C.pil[0].m = 'jackal'; C.pil[0].at = 'me'; const m = {}; m.stray = { ...stock('stray'), paint: 5 }; m.jackal = { ...stock('jackal'), paint: 5 };
    C.prof = { cr: 320000, mechs: m, inv: {}, tk: [], act: 'stray', alt: {} }; C.rep = [['You are on the ground at the Landing Yard. Ines Orlo has no mech yet, and there is money for one.', 'y']]; schemes({ conq: C, mechs: m }); return C;
  };
  function hire(C) { C.pil.push({ n: NAMES[C.met % NAMES.length], m: '', at: '', xp: 0, out: 0, wins: 0 }); C.met++; }
  // Puts right what the hangar may have changed: nobody shares a mech, nobody flies one that is gone.
  function tidy(S) {
    const C = S.conq, seen = new Set([S.act]); if (!Object.keys(S.mechs).length) { S.mechs.stray = { ...stock('stray'), paint: 5 }; S.act = 'stray'; delete C.hp.stray; C.rep.push(['There was nothing left to fly. The yard found you an old Stray.', 'y']); }
    if (!S.mechs[S.act]) { S.act = Object.keys(S.mechs).find(k => !C.pil.some(p => p.m === k)) || Object.keys(S.mechs)[0]; seen.add(S.act); }
    for (const p of C.pil) { if (!S.mechs[p.m] || seen.has(p.m)) p.m = ''; else seen.add(p.m); if (!p.m || p.out || p.at !== 'me' && p.at !== '' && (goAt(p) >= 0 ? C.own[goAt(p)] === 'y' || !reach(C, 'y')(goAt(p)) : C.own[p.at] !== 'y')) p.at = ''; } if (C.pil.filter(p => p.at === 'me').length > 2) C.pil.filter(p => p.at === 'me').slice(2).forEach(p => p.at = '');
    for (const k in C.hp) if (!S.mechs[k]) delete C.hp[k]; for (const k in S.alt) if (!S.mechs[k]) delete S.alt[k];
  }
  const full = (C, w) => P.every((p, i) => p.w !== w || C.own[i] === 'y');
  // A place changes hands. Mechs of yours that were kept there come home if it is you who takes it.
  function take(S, i, o, lv = 0) {
    const C = S.conq; C.own = C.own.slice(0, i) + o + C.own.slice(i + 1); C.lv[i] = lv; for (const p of C.pil) if (p.at === i && o !== 'y') p.at = ''; if (o !== 'y') return;
    if (P[i].kind === 'fort') P.forEach((p, k) => { if (p.w === P[i].w && 'lt'.includes(C.own[k]) && C.lv[k] > 1) C.lv[k]--; }); // a fallen fortress shakes the rest of the planet
    for (const c of C.cap.filter(c => c.at === i)) { C.cap.splice(C.cap.indexOf(c), 1); home(S, c); }
  }
  function home(S, c) { const C = S.conq, n = CHASSIS[c.id].name; if (S.mechs[c.id]) { for (const k of COMPS) for (const q of c.lo.items[k]) S.inv[q.id] = (S.inv[q.id] || 0) + 1; C.rep.push([`Your old ${n} is back. You have another one now, so its parts went to the store.`, 'y']); } else { S.mechs[c.id] = c.lo; C.hp[c.id] = 25; C.rep.push([`Your ${n} is back, with everything on it. It needs repairs.`, 'y']); } }
  // A mech of yours stays behind and serves whoever holds the place.
  function leave(S, id, i) { const C = S.conq, lo = S.mechs[id]; if (!lo) return; delete S.mechs[id]; delete C.hp[id]; C.cap.push({ id, lo, at: i }); C.lost++; if (C.cap.length > 12) C.cap.shift(); C.rep.push([`Your ${CHASSIS[id].name} was left at ${P[i].n}. They will use it.`, 'bad']); }
  function harm(C, p, risk, weeks) { if (Math.random() < risk) { C.dead.push([p.n, C.week, C.from]); C.pil.splice(C.pil.indexOf(p), 1); C.rep.push([`${p.n} is dead.`, 'bad']); } else { p.out = weeks; p.at = ''; C.rep.push([`${p.n} is hurt and out for ${weeks} weeks.`, 'bad']); } }

  // ----- the rivals -----
  // Each rival says at the end of a week what it does in the next one. The Levy goes for the leader and digs in; the Tithe House buys what nobody guards.
  function schemes(S) {
    const C = S.conq, n = { y: at(C, 'y').length, l: at(C, 'l').length, t: at(C, 't').length }; C.plan = []; C.scout = false; C.asked = false;
    for (const s of ['l', 't']) {
      if (!n[s]) continue; const can = reach(C, s), other = s === 'l' ? 't' : 'l', lead = n.y >= n[other] ? 'y' : other, lv = clamp(Math.floor((s === 'l' ? 1 : .6) + Math.min(C.week, 30) * .045 + n[s] * .13 + Math.random() * .8), 1, TOP), all = P.map((_, i) => i).filter(can);
      const def = i => C.own[i] === 'y' ? MIL[C.lv[i]] * wall(i) : BUD[C.lv[i]] * wall(i), kin = i => at(C, s).filter(q => P[q].w === P[i].w).length;
      if (s === 't') { const buy = all.filter(i => C.own[i] === 'y' ? n.y > 3 : C.own[i] === 'f' && P[i].kind !== 'nest' && C.lv[i] < 4); if (buy.length && Math.random() < .35) { const i = buy.sort((a, b) => score(b) - score(a))[0]; C.plan.push({ s, at: i, buy: true, lv: 2 }); continue; } }
      const go = all.filter(i => (C.own[i] !== 'y' || n.y > 2 || C.week > 5) && BUD[lv] > def(i) * .9 && P[i].kind !== 'nest').sort((a, b) => score(b) - score(a))[0];
      if (go !== undefined && Math.random() < (s === 'l' ? .55 : .25)) C.plan.push({ s, at: go, lv }); else C.plan.push({ s, at: -1, lv });
      function score(i) { return (C.own[i] === lead ? 1.6 : C.own[i] === 'f' ? .9 : .5) + kin(i) * .5 - def(i) * .18 + hash(C.seed + C.week, i) * .8; }
    }
  }
  // Pilots sent out on their own ('g' and the place), by the odds the page showed.
  const goAt = p => typeof p.at === 'string' && p.at[0] === 'g' ? +p.at.slice(1) : -1, squadOf = (C, i) => C.pil.filter(p => goAt(p) === i && p.m && !p.out), sent = (S, i) => odds(mine(S, squadOf(S.conq, i)), might(foes(S.conq, i), DIFF[S.conq.diff]));
  function raids(S, fought) {
    const C = S.conq; for (const i of new Set(C.pil.map(goAt).filter(i => i >= 0))) {
      const L = squadOf(C, i), who = L.map(p => p.n).join(' and '); if (!L.length || i === fought || !reach(C, 'y')(i)) { L.forEach(p => p.at = ''); continue; } const win = Math.random() < sent(S, i), lv = C.lv[i]; C.from = P[i].n;
      if (win) { const pay = 20000 + 12000 * lv; S.cr += pay; C.inf += 2; C.rep.push([`${who} took ${P[i].n}: ${pay / 1000},000 credits and 2 influence.`, 'y']); } else { C.lv[i] = Math.max(1, lv - 1); C.rep.push([`${who} could not take ${P[i].n}.`, 'bad']); }
      for (const p of L) { const d = Math.random(); if (d < (win ? .08 : .35)) { const id = p.m; if (win) C.hp[id] = 15; else { leave(S, id, i); p.m = ''; } harm(C, p, win ? .06 : .2, win ? 2 : 3); } else { C.hp[p.m] = Math.max(15, (C.hp[p.m] ?? 100) - (win ? 15 + d * 30 : 35 + d * 40) | 0); if (win) { p.xp = Math.min(5, p.xp + 1); p.wins++; } } }
      if (win) { take(S, i, 'y'); L.forEach(p => { if (C.pil.includes(p) && !p.out) p.at = i; }); } else L.forEach(p => p.at = '');
    }
  }
  // The week ends: plans happen, places pay, mechs are repaired. fought: the place of your battle, where nobody else moves in.
  function turn(S, fought = -1) {
    const C = S.conq, say = (t, k = '') => C.rep.push([t, k]); raids(S, fought);
    for (const pl of C.plan) {
      const i = pl.at, who = WHO[pl.s]; if (i === fought) continue; if (i < 0 || C.own[i] === pl.s || !reach(C, pl.s)(i)) { const L = at(C, pl.s).filter(q => C.lv[q] < 4); if (L.length) { const q = L.sort((a, b) => C.lv[a] - C.lv[b])[0]; C.lv[q]++; } continue; }
      const o = C.own[i], n = P[i].n; C.from = n;
      if (pl.buy) { if (o === 'y' && guards(C, i).length) { say(`${who} made an offer for ${n}. Your guard sent them away.`); continue; } take(S, i, pl.s, pl.lv); if (o === 'y') C.inf = Math.max(0, C.inf - 3); say(o === 'y' ? `${who} bought ${n}. Nobody was guarding it.` : `${who} bought ${n}.`, o === 'y' ? 'bad' : ''); continue; }
      if (o === 'y') {
        const L = guards(C, i), v = holds(S, i, pl), ok = Math.random() < v; if (ok) { C.inf += 1; say(`${n} held against ${who}${L.length ? ', thanks to ' + L.map(p => p.n).join(' and ') : ''}.`, 'y'); } else { say(`${who} took ${n}.`, 'bad'); C.inf = Math.max(0, C.inf - 3); }
        for (const p of L) { const d = Math.random(); if (ok) { p.xp = Math.min(5, p.xp + 1); p.wins++; } if (d < (ok ? .08 : .45)) { const id = p.m; if (!ok) leave(S, id, i); else C.hp[id] = 15; p.m = ok ? id : ''; harm(C, p, ok ? .05 : .2, ok ? 2 : 3); } else C.hp[p.m] = Math.max(15, (C.hp[p.m] ?? 100) - (ok ? 15 + d * 25 : 35 + d * 30) | 0); }
        if (!ok) take(S, i, pl.s, Math.max(1, pl.lv - 1));
      } else { const ok = Math.random() < odds(BUD[pl.lv], BUD[C.lv[i]] * wall(i)); if (ok) { take(S, i, pl.s, Math.max(1, pl.lv - 1)); say(`${who} took ${n}${o === 'f' ? '' : ' from ' + WHO[o]}.`); } else { C.lv[i] = Math.max(1, C.lv[i] - 1); say(`${who} attacked ${n} and was beaten back.`); } }
    }
    const L = at(C, 'y'), W_ = W.map((_, k) => k).filter(k => full(C, k)), pay = L.length * 9000; S.cr += pay; C.inf += W_.length * 3; say(`${L.length} place${L.length === 1 ? '' : 's'} paid ${(pay / 1000)},000 credits${W_.length ? ` and ${W_.length * 3} influence` : ''}.`);
    for (const k in S.mechs) { const used = k === S.act && fought >= 0 || C.pil.some(p => p.m === k && p.at !== ''); C.hp[k] = Math.min(100, (C.hp[k] ?? 100) + (used ? 20 : 45)); }
    for (const p of C.pil) if (p.out && !--p.out) say(`${p.n} is back on duty.`, 'y');
    C.week++; for (let i = 0; i < N; i++) if (C.own[i] === 'y' && (C.week + i) % 2 && C.lv[i] < milMax(C, i)) C.lv[i]++; for (let i = 0; i < N; i++) if (C.own[i] === 'f' && C.lv[i] < 4 && C.week % 9 === 0) C.lv[i]++; for (const s of ['l', 't']) if (C.week % 4 === 0) for (const q of at(C, s)) if (C.lv[q] < Math.min(4, 2 + C.week / 14)) C.lv[q]++;
    tidy(S); ended(C); if (!C.over) schemes(S);
  }
  const ended = C => { const n = at(C, 'y').length; if (n >= GOAL) C.over = 'win'; else if (!n) C.over = 'loss'; return C.over; };
  // After your battle. men: what is left of each of yours: { p pilot or null, id, hp 0 to 100, dead }. caught: kept mechs of yours that were destroyed.
  function fought(S, i, plan, win, men, more, caught = []) {
    const C = S.conq, n = P[i].n; C.rep = []; C.from = n; const lv = plan ? plan.lv : C.lv[i];
    if (win) { C.won++; const g = (plan ? 2 : 4) + (more ? 2 : 0), pay = 60000 + 32000 * lv; C.inf += g; S.cr += pay; if (!plan) take(S, i, 'y'); C.rep.unshift([`${plan ? n + ' is safe' : 'You took ' + n}. ${pay / 1000},000 credits and ${g} influence${more ? ', two of it because they were more than you' : ''}.`, 'y']); }
    else { S.cr += 15000; if (plan) { C.inf = Math.max(0, C.inf - 3); C.rep.push([`${WHO[plan.s]} took ${n}.`, 'bad']); } else { C.lv[i] = Math.max(1, C.lv[i] - 1); C.rep.push([`The attack on ${n} failed. They are weaker now.`, 'bad']); } for (const c of caught) if (C.cap.includes(c)) { C.cap.splice(C.cap.indexOf(c), 1); C.rep.push([`Your old ${CHASSIS[c.id].name} was destroyed in the fight.`, '']); } }
    for (const m of men) { if (!m.dead) { C.hp[m.id] = Math.max(15, Math.round(m.hp)); if (m.p) { m.p.xp = Math.min(5, m.p.xp + (win ? 1 : 0)); if (win) m.p.wins++; } continue; } if (win) C.hp[m.id] = 15; else leave(S, m.id, i); if (m.p) { if (!win) m.p.m = ''; harm(C, m.p, win ? .08 : .22, win ? 2 : 3); } }
    if (!win && plan) take(S, i, plan.s, Math.max(1, plan.lv - 1)); tidy(S); turn(S, i);
  }
  const rest = S => { const C = S.conq; C.rep = []; for (const k in S.mechs) C.hp[k] = Math.min(100, (C.hp[k] ?? 100) + 20); turn(S); };

  // ----- influence -----
  const alone = (C, i) => 'lt'.includes(C.own[i]) && P.every((p, k) => p.w !== P[i].w || k === i || C.own[k] === 'y'), askCost = (C, i) => COST.ask + 2 * C.lv[i];
  const act = {
    scout: S => { const C = S.conq; if (C.scout || C.inf < COST.scout) return false; C.inf -= COST.scout; C.scout = true; return true; },
    hire: S => { const C = S.conq; if (C.pil.length >= TEAM || C.inf < COST.hire) return false; C.inf -= COST.hire; hire(C); C.rep.push([`${C.pil.at(-1).n} joined the team.`, 'y']); return true; },
    rush: (S, id) => { const C = S.conq; if (C.inf < COST.rush || !S.mechs[id] || (C.hp[id] ?? 100) >= 100) return false; C.inf -= COST.rush; C.hp[id] = 100; return true; },
    ask: (S, i) => { const C = S.conq, buy = alone(C, i), c = buy ? COST.buy : askCost(C, i); if (C.asked || C.inf < c || !reach(C, 'y')(i) || !buy && (C.own[i] !== 'f' || P[i].kind === 'nest')) return false; C.inf -= c; C.asked = true; take(S, i, 'y'); C.rep.push([buy ? `${P[i].n} was cut off, and its owner sold it to you.` : `${P[i].n} joined you without a fight.`, 'y']); ended(C); return true; }
  };
  // The battle for a place: everything Battle needs apart from the profile.
  function fight(S, i, plan) {
    const C = S.conq, p = P[i], K = KIND[p.kind], L = p.kind === 'nest' ? [] : foes(C, i, plan), pals = party(S, i), MP = ['open', 'canyon', 'cross', 'maze', 'isle', 'pit', 'ring'], wx = BIOMES[p.bio].wx.split(' ');
    return { cq: { i, plan }, biome: p.bio, map: p.kind === 'nest' ? 'open' : K.map && !plan ? K.map : MP[hash(C.seed + i, C.week) * MP.length | 0], weather: wx[hash(C.seed + i * 3, C.week + 5) * wx.length | 0], diff: C.diff, mode: K.mode || '', lives: 1, hp: C.hp[S.act] ?? 100,
      slots: [...pals.map(q => ({ ally: true, id: q.m, lo: S.mechs[q.m], name: q.n, hp: C.hp[q.m] ?? 100, pil: q, k: 1 + q.xp * .04 })), ...L.map(s => ({ ally: false, id: s.id, lo: s.lo, pal: s.cap ? palOf(PALS[s.o][0], paintHex(s.lo.paint), PALS[s.o][2]) : palOf(...PALS[s.o]), name: s.cap ? 'Your old ' + CHASSIS[s.id].name : '', cap: s.cap }))] };
  }
  const paintHex = p => Array.isArray(p) ? p[0] : (PAINTS[p] || PAINTS[0])[1];

  // ----- save -----
  function clean(r, num, lo) {
    if (!r || typeof r !== 'object' || typeof r.own !== 'string' || r.own.length !== N || /[^yltf]/.test(r.own) || !DIFF[r.diff]) return null; const A = v => Array.isArray(v) ? v : [], id = v => typeof v === 'string' && Object.hasOwn(CHASSIS, v) ? v : '', txt = (v, n = 160) => String(v ?? '').slice(0, n).replace(/[<>&]/g, ''), idx = v => Number.isInteger(v) && v >= 0 && v < N;
    const C = { week: num(r.week, 1, 1, 9999) | 0, diff: r.diff, inf: num(r.inf, 0, 0, 9999) | 0, seed: num(r.seed, 1, 0, 1e6) | 0, own: r.own, lv: P.map((p, i) => num(A(r.lv)[i], p.lv, 0, TOP) | 0), hp: {}, met: num(r.met, 2, 0, 9999) | 0, asked: !!r.asked, scout: !!r.scout, over: ['win', 'loss'].includes(r.over) ? r.over : '', told: !!r.told, from: '', lost: num(r.lost, 0, 0, 9999) | 0, won: num(r.won, 0, 0, 9999) | 0 };
    for (let i = 0; i < N; i++) if (C.own[i] !== 'y' && !C.lv[i]) C.lv[i] = 1; for (const k in r.hp || {}) if (id(k)) C.hp[k] = num(r.hp[k], 100, 15, 100) | 0;
    C.pil = A(r.pil).slice(0, TEAM).filter(p => p && typeof p === 'object').map(p => ({ n: txt(p.n, 20) || 'Pilot', m: id(p.m), at: p.at === 'me' || idx(p.at) || typeof p.at === 'string' && /^g\d+$/.test(p.at) && idx(+p.at.slice(1)) ? p.at : '', xp: num(p.xp, 0, 0, 5) | 0, out: num(p.out, 0, 0, 9) | 0, wins: num(p.wins, 0, 0, 9999) | 0 }));
    C.cap = A(r.cap).slice(0, 12).filter(c => c && id(c.id) && idx(c.at) && c.lo?.items && !CHASSIS[c.id].npc).map(c => ({ id: c.id, at: c.at, lo: lo(CHASSIS[c.id], c.lo) }));
    C.plan = A(r.plan).slice(0, 2).filter(p => p && 'lt'.includes(p.s) && p.s && (p.at === -1 || idx(p.at))).map(p => ({ s: p.s, at: p.at, lv: num(p.lv, 1, 1, TOP) | 0, ...(p.buy ? { buy: true } : {}) }));
    C.rep = A(r.rep).slice(0, 14).filter(Array.isArray).map(q => [txt(q[0]), ['y', 'bad'].includes(q[1]) ? q[1] : '']); C.dead = A(r.dead).slice(-40).filter(Array.isArray).map(q => [txt(q[0], 20), num(q[1], 1, 1, 9999) | 0, txt(q[2], 30)]); return C;
  }
  // ----- in battle -----
  // Names, wear and skill of everybody in a Conquest battle, right after they are put down.
  function crew(B) {
    const wear = (m, hp) => { const h = hp / 100; for (const c of COMPS) { m.arn[c] *= h; m.str[c] *= Math.max(h, .6); } }; wear(B.me, B.cfg.hp); B.crew = [{ m: B.me, s: null }];
    [...B.cfg.slots.filter(s => s.ally), ...B.cfg.slots.filter(s => !s.ally)].forEach((s, i) => { const m = B.mechs[i + 1]; if (s.name) m.name = s.name; if (s.hp) wear(m, s.hp); if (s.k) m.dm *= s.k; if (s.cap) m.kept = true; if (s.ally || s.cap) B.crew.push({ m, s }); });
  }
  const left = m => 100 * sum(COMPS.map(c => Math.max(0, m.arn[c]) + Math.max(0, m.str[c]))) / sum(COMPS.map(c => m.arx[c] + m.stx[c]));
  // Four waves of Last Stand, starting later the stronger the nest is.
  const nest = lv => ({ ...HORDE, title: 'The Nest', cqn: true, setup(B) { HORDE.setup(B); B.horde.w = lv - 1; }, tick(B) { const r = HORDE.tick(B); return r || (B.horde.rest > 0 && B.horde.w >= lv + 3 ? 'win' : ''); } });

  // ----- the page -----
  let sel = 0; const mechs = L => { const n = {}; for (const s of L) { const k = s.cap ? 'your old ' + CHASSIS[s.id].name : CHASSIS[s.id].name; n[k] = (n[k] || 0) + 1; } return Object.entries(n).map(([k, c]) => (c > 1 ? c + ' x ' : '') + k).join(', '); };
  const sq = o => `<i class="sq" style="background:${COL[o]}"></i>`, bar = v => `<span class="hpb" title="Condition ${v}%"><i style="width:${v}%;background:${v < 40 ? '#e2604c' : v < 75 ? '#f0b94a' : '#8fb86a'}"></i></span>`;
  function place(S, i) {
    const C = S.conq, p = P[i], o = C.own[i], can = reach(C, 'y')(i), pl = C.plan.find(q => q.at === i && (q.s === 'l' || C.scout)), G = guards(C, i), up = C.pil.filter(q => q.at === i); let t = '', b = '';
    if (o === 'y') {
      t = up.length ? 'Guarded by ' + up.map(q => q.n).join(' and ') + '.' : 'No pilot is guarding it.'; t += ` Militia ${C.lv[i]} of 3.`;
      if (pl) { t += pl.buy ? ` <b class="hot">The Tithe House wants to buy it.</b> A guard would stop that.` : ` <b class="hot">${WHO[pl.s]} attacks this week</b> with ${mechs(foes(C, i, pl))}. Without you it holds at ${pct(holds(S, i, pl))}.`; if (!pl.buy) b = `<button class="go" data-a="cqgo" data-v="${i}">Defend, about ${pct(chance(S, i, foes(C, i, pl)))}</button>`; }
    } else {
      const L = p.kind === 'nest' ? [] : foes(C, i), buy = alone(C, i), c = buy ? COST.buy : askCost(C, i);
      t = (p.kind === 'nest' ? `Xenoids. ${KIND.nest.d}` : `${mechs(L)}.`) + (pl ? ` ${WHO[pl.s]} is going there this week.` : '') + (squadOf(C, i).length ? ` ${squadOf(C, i).map(q => q.n).join(' and ')} will attack it.` : '');
      if (!can) t += ' <span class="dim">Out of reach.</span>'; else { b = `<button class="go" data-a="cqgo" data-v="${i}">Attack${L.length ? ', about ' + pct(chance(S, i, L)) : ''}</button>`; if (buy || o === 'f' && p.kind !== 'nest') b += `<button data-a="cqask" data-v="${i}" ${C.asked || C.inf < c ? 'disabled' : ''}>${buy ? 'Buy it' : 'Ask to join'}, ${c} influence</button>`; }
    }
    return `<div class="cqp"><h3>${sq(o)}${p.n}</h3><p class="dim">${KIND[p.kind].n}, ${BIOMES[p.bio].name}. ${WHO[o]}${o === 'y' ? '' : `, strength ${C.lv[i]}`}.</p><p>${t}</p>${b ? `<div class="row">${b}</div>` : ''}</div>`;
  }
  function team(S) {
    const C = S.conq, hp = k => C.hp[k] ?? 100, Y = at(C, 'y'), opt = (v, n, on) => `<option value="${v}" ${on ? 'selected' : ''}>${n}</option>`, fix = k => k && hp(k) < 100 ? `<button data-a="cqrush" data-v="${k}" ${C.inf < COST.rush ? 'disabled' : ''} aria-label="Repair the ${CHASSIS[k].name} now for ${COST.rush} influence">Repair now, ${COST.rush}</button>` : '';
    const mech = (cur, who) => Object.keys(S.mechs).map(k => { const p = C.pil.find(q => q.m === k), by = k === S.act ? 'you' : p?.n; return opt(k, `${CHASSIS[k].name} ${hp(k)}%${by && k !== cur ? ', ' + by : ''}`, k === cur); }).join('');
    return `<div class="cqm"><h3>You</h3><label>Mech<select id="cqme" data-a="cqme">${mech(S.act)}</select></label>${bar(hp(S.act))}<div class="row">${fix(S.act)}</div></div>` + C.pil.map((p, i) => `<div class="cqm"><h3>${p.n}</h3><p class="dim">${p.out ? `Hurt, back in ${p.out} week${p.out > 1 ? 's' : ''}` : `Skill ${p.xp} of 5, ${p.wins} win${p.wins === 1 ? '' : 's'}`}</p>${p.out ? '' : `<label>Mech<select id="cqm${i}" data-a="cqmech" data-v="${i}">${opt('', 'None', !p.m)}${mech(p.m)}</select></label>${p.m ? bar(hp(p.m)) + `<label>Orders<select id="cqa${i}" data-a="cqpost" data-v="${i}">${opt('', 'Rest and repair', p.at === '')}${opt('me', 'Come with you', p.at === 'me')}<optgroup label="Guard">${Y.map(q => opt(q, P[q].n, p.at === q)).join('')}</optgroup><optgroup label="Attack alone">${P.map((_, q) => q).filter(q => reach(C, 'y')(q) && P[q].kind !== 'nest').map(q => { const on = goAt(p) === q, was = p.at; p.at = 'g' + q; const v = sent(S, q); p.at = was; return opt('g' + q, P[q].n + ', about ' + pct(v), on); }).join('')}</optgroup></select></label><div class="row">${fix(p.m)}</div>` : '<p class="hot">Needs a mech</p>'}`}</div>`).join('') + (C.pil.length < TEAM ? `<div class="cqm"><h3>Free bunk</h3><p class="dim">A new pilot costs ${COST.hire} influence and needs a mech.</p><button data-a="cqhire" ${C.inf < COST.hire ? 'disabled' : ''}>Recruit</button></div>` : '');
  }
  function page(S, cr) {
    const C = S.conq, R = S.cqr, best = R.best ? ` Your best run took ${R.best} weeks.` : '';
    if (!C) return `<div class="page"><div class="win cqs"><h2>Galactic Conquest</h2><p>Eight planets, ${N} places to hold, and two rivals who want them too. You land with an old Stray, a Jackal and two pilots. Take ${GOAL} places and the sector is yours.${best}</p><p>Every week you place your team and fight one battle yourself. Then the rivals move. A mech you leave behind on a lost field goes to whoever holds it, and it will be used against you. Pilots can die.</p><p class="dim">This is a company of its own: your mechs and credits in free play stay as they are.</p><h3>Difficulty</h3><div class="stack">${['easy', 'medium', 'hard'].map((d, i) => `<button class="${i ? '' : 'go'}" data-a="cqnew" data-v="${d}">${DIFF[d].name}</button>`).join('')}</div></div></div>`;
    const Y = at(C, 'y').length, log = C.rep.length ? `<h3>Last week</h3>${C.rep.map(([t, k]) => `<p class="${k === 'bad' ? 'hot' : k === 'y' ? 'brass' : ''}">${t}</p>`).join('')}` : '';
    if (C.over) return `<div class="page"><div class="win cqs"><h2>${C.over === 'win' ? 'The sector is yours' : 'Nothing left to hold'}</h2><p>${C.over === 'win' ? `${Y} of ${N} places fly your colours after ${C.week - 1} weeks.` : `Your last place fell in week ${C.week - 1}. The ship is still yours, and so is the way out.`}${best}</p><div class="tally"><div><b>${C.won}</b><span>Battles won</span></div><div><b>${C.lost}</b><span>Mechs left behind</span></div><div><b>${C.dead.length}</b><span>Pilots dead</span></div></div>${C.dead.map(d => `<p class="dim">${d[0]}, ${d[2]}, week ${d[1]}</p>`).join('')}${log}<button class="go" data-a="cqend">Start a new run</button></div></div>`;
    const w = W[sel], ids = P.map((_, i) => i).filter(i => P[i].w === sel), tp = C.plan.find(q => q.s === 't'), lp = C.plan.find(q => q.s === 'l');
    const news = [lp ? lp.at < 0 ? 'The Ninth Levy is digging in this week.' : `The Ninth Levy marches on <b>${P[lp.at].n}</b>, ${W[P[lp.at].w].n}.` : '', tp ? !C.scout ? 'Nobody knows what the Tithe House is up to.' : tp.at < 0 ? 'The Tithe House is counting its money.' : `The Tithe House ${tp.buy ? 'is buying' : 'attacks'} <b>${P[tp.at].n}</b>, ${W[P[tp.at].w].n}.` : ''].filter(Boolean);
    return `<div class="page"><div class="win cqh"><h2>Week ${C.week}</h2><span><b class="brass">${Y}</b> of ${GOAL} places</span><span><b class="brass">${C.inf}</b> influence</span><span><b class="brass">${cr(S.cr)}</b></span></div><div class="cols cq"><div class="win"><div id="cqmap"><canvas id="cqcv"></canvas>${W.map((q, k) => `<button data-a="cqsel" data-v="${k}" class="${k === sel ? 'on' : ''}" aria-pressed="${k === sel}" style="--x:${q.at[0]}%;--y:${q.at[1]}%;--sx:${q.sm[0]}%;--sy:${q.sm[1]}%;--r:${q.r}px"><span class="gl"></span>${q.n}<span class="sqs">${P.map((p, i) => p.w === k ? sq(C.own[i]) : '').join('')}</span>${C.plan.some(p => p.at >= 0 && P[p.at].w === k && C.own[p.at] === 'y' && (p.s === 'l' || C.scout)) ? '<em>Attack</em>' : ''}</button>`).join('')}</div><p class="cqk">${Object.keys(WHO).map(k => `<span>${sq(k)}${WHO[k]}</span>`).join('')}</p><h2>${w.n}</h2><div class="cqps">${ids.map(i => place(S, i)).join('')}</div></div>
      <div><div class="win"><h3>This week</h3>${news.map(n => `<p>${n}</p>`).join('')}<div class="row">${tp && !C.scout ? `<button data-a="cqscout" ${C.inf < COST.scout ? 'disabled' : ''}>Scout the Tithe House, ${COST.scout} influence</button>` : ''}<button data-a="cqrest">Stay home this week</button></div>${log}</div><div class="win"><h2>Your team</h2><div class="cqt">${team(S)}</div><div class="row"><button data-a="go" data-v="hangar">Hangar</button><button data-a="go" data-v="lab">Mech Lab</button><button data-a="cqquit">Give up this run</button></div></div></div></div></div>`;
  }
  // Draws the planets and the lanes behind the buttons, once per page.
  function paint() {
    const c = document.querySelector('#cqcv'); if (!c) return; const box = c.parentNode, wd = box.clientWidth, h = box.clientHeight; if (!wd) return; c.width = wd; c.height = h; const x = c.getContext('2d'), sm = wd < 560, at_ = q => { const a = sm ? q.sm : q.at; return [a[0] / 100 * wd, a[1] / 100 * h]; };
    x.imageSmoothingEnabled = false; x.fillStyle = '#07060c'; x.fillRect(0, 0, wd, h); for (let i = 0; i < 170; i++) { x.globalAlpha = .2 + hash(i, 3) * .6; x.fillStyle = '#d8d0e8'; x.fillRect(hash(i, 1) * wd | 0, hash(i, 2) * h | 0, i % 9 ? 1 : 2, i % 9 ? 1 : 2); } x.globalAlpha = 1;
    x.strokeStyle = '#6d6478'; x.lineWidth = 2; x.setLineDash([3, 7]); for (const [a, b] of LANE) { x.beginPath(); x.moveTo(...at_(W[a])); x.lineTo(...at_(W[b])); x.stroke(); }
    W.forEach((q, k) => { const [X, Y] = at_(q), r = Math.round(q.r * (sm ? .36 : .5)), g = Gal.globe(P.find(p => p.w === k).bio, r, .1 * k + .15, false), s = 2; x.drawImage(g, Math.round(X - g.width * s / 2), Math.round(Y - g.height * s / 2), g.width * s, g.height * s); });
  }
  const pickW = k => { sel = clamp(k | 0, 0, W.length - 1); };
  return { crew, left, nest, page, paint, pickW, KIND, W, P, N, GOAL, TEAM, LANE, WHO, COL, COST, price, power, odds, pct, at, reach, foes, might, guards, holds, party, chance, start, tidy, turn, fought, rest, act, alone, askCost, fight, clean, full, mine, sent };
})();
