// Cold Steel: Galactic Conquest, a strategy game round the battles. One turn is a week: place the team, fight once, then the rivals move.
// S.conq holds the run; the company's mechs, parts and credits are a profile of their own (S.mode 'conq', like the mercenary's). Rules here, buttons and battles in ui.js (launchCq).
// Owners: y you, l the Ninth Levy, t the Tithe House, f nobody, x the xenoids, n the Tenants (only where C.ten is set, a switch before the run).
// C.ten.h: scrap lying at a place, one more for every battle fought there. The Tenants move in where it lies, and are as strong as what the others left. A place has a level (lv), the strength that holds it; yours are held by pilots and a small militia.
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
    { n: 'Murr', at: [74, 73], sm: [82, 80], r: 32, p: [['The Soft Door', 'nest', 'fungal', 'x', 2], ['Nursery Hill', 'nest', 'hive', 'x', 3], ['Lantern Pit', 'field', 'fungal', 'f', 2], ['Old Camp', 'fort', 'hive', 'f', 3]] },
    { n: 'The Hulk', at: [91, 50], sm: [24, 18], r: 26, p: [['Bridge Deck', 'hill', 'orbit', 'l', 4], ['Reactor Nine', 'core', 'orbit', 'l', 4], ['The Spine', 'fort', 'orbit', 'l', 5]] }
  ], LANE = [[0, 1], [0, 2], [1, 3], [1, 2], [2, 4], [3, 4], [3, 5], [4, 6], [4, 5], [5, 7], [6, 7]];
  const P = W.flatMap((w, k) => w.p.map(([n, kind, bio, o, lv]) => ({ n, kind, bio, o, lv, w: k }))), N = P.length, GOAL = 20, TEAM = 3, TOP = 6, THEIRS = 22, VOICE = 100, HOLD = 5, PAPERS = 8, DRIFT = 3;
  // A new galaxy: C.map says which spot of the map each planet has, C.cut which lanes are missing. SPOT: who holds the places there, first the open ones, then the fortress. Planets, places and their numbers never change.
  const SPOT = ['y0 f1 f1 f1 l2', 'f1 f1 t2 f2 t2', 'l3 l2 f2 f2 l4', 'f2 f1 f2 f1 t3', 't3 t3 t3 f2 t4', 't4 t4 f3 f3 t5', 'f2 f2 f2 f2 f3', 'l4 l4 f3 f3 l5'], NEST = 6, SAME = W.map((_, k) => k);
  function galaxy(C) {
    const r = a => Math.random() * a.length | 0, map = [], free = [...SAME], put = (k, spots) => { const q = spots.filter(v => free.includes(v)), v = q[r(q)]; free.splice(free.indexOf(v), 1); map[k] = v; }; put(NEST, [3, 4, 5, 6]); const home = [0, 1, 2, 3, 4][r([1, 2, 3, 4, 5])]; put(home, [0]); for (const k of SAME) if (map[k] === undefined) put(k, SAME); C.map = map;
    C.cut = []; for (let n = 0; n < 6 && C.cut.length < 2; n++) { const cut = [...C.cut, r(LANE)], seen = new Set([0]); if (new Set(cut).size < cut.length) continue; for (let g = 0; g < 8; g++) LANE.forEach((l, i) => { if (!cut.includes(i) && (seen.has(l[0]) || seen.has(l[1]))) l.forEach(q => seen.add(q)); }); if (seen.size === W.length) C.cut = cut; }
    const own = [], n = {}; P.forEach((p, i) => { const L = SPOT[map[p.w]].split(' '), q = p.kind === 'nest' ? p.o + p.lv : p.kind === 'fort' ? L[4] : L[n[p.w] = (n[p.w] ?? -1) + 1]; own.push(q[0]); C.lv[i] = +q[1]; }); C.own = own.join('');
  }
  const lanes = C => LANE.filter((_, i) => !C.cut.includes(i)).map(l => l.map(v => C.map.indexOf(v))), spot = (C, k) => W[C ? C.map[k] : k];
  // Champions: from week ten on they lead marches in person. Beaten, they are gone for five weeks. mech: by week 10, 17 and 25.
  const CHAMP = { l: { n: 'Marshal Oda Brandt', m: ['bastion', 'cathedral', 'colossus'] }, t: { n: 'Mister Sixpence', m: ['revenant', 'arbiter', 'leviathan'] } }, EDGE = 1.15;
  const champ = (C, s) => ({ id: CHAMP[s].m[C.week < 17 ? 0 : C.week < 25 ? 1 : 2], o: s, ch: true, name: CHAMP[s].n });
  // What a planet gives to whoever holds all of it. Read with has(C, planet).
  const GIFT = ['Repairs go twice as fast.', 'Mechs that fall in a lost battle of yours are dragged home, not left behind.', 'The forges send you one part every week.', 'You always know what the Tithe House is planning.', 'New pilots cost half the influence.', 'Rivals pay a toll: 25,000 credits a week.', 'Living xenoids cost half in the Hangar.', 'You can reach every planet from anywhere.'], TALLOW = 0, BRACK = 1, ORRIN = 2, VESK = 3, CANDLE = 4, PALE = 5, MURR = 6, HULK = 7;
  const WHO = { y: 'You', l: 'The Ninth Levy', t: 'The Tithe House', f: 'Nobody', x: 'Xenoids', n: 'The Tenants' }, COL = eyedSet({ n: '#c79af0', y: '#f0b94a', l: '#e2604c', t: '#58b0c4', f: '#b9b2a6', x: '#8fc45a' });
  const PALS = { l: ['#6a2420', '#b0a080', 'gRed'], t: ['#22505c', '#c8b070', 'gBlue'], f: ['#5e4432', '#77716a', 'gAmber'], n: ['#3a3440', '#8a7a50', 'gAmber'] };
  // What a level sends, in weights: light 1, medium 2, heavy 3, assault 4.5.
  const POOL = { l: 'jackal templar harrow bastion gravemaker cathedral colossus', t: 'carrion wasp penitent mortis revenant arbiter leviathan', f: 'stray jackal flagellant templar penitent bastion', x: 'stilt skulk lantern roc pede squatter tun glut', n: 'jackal templar harrow quilt bastion cathedral landlord' }, VAL = { L: 1, M: 2, H: 3, S: 4.5 }, BUD = [0, 1, 2, 3.5, 5.5, 8, 11], val = id => VAL[WC(CHASSIS[id])];
  // Pilots. d: what the page says. arm, dmg, spd, cool, ammo: factors in battle; at: a factor on the odds by kind of place; on: the same by owner; no(o, how, kind, hp): why the order is refused, how is 'me', 'g' alone, 's' siege or 'd' guard.
  const TRAIT = {
    'Hob Carrow': { d: 'Hard to kill. Will not leave a fallen friend: if one goes down and the battle is lost, Hob stays there too.', arm: 1.2, stay: true },
    'Ines Orlo': { d: 'The best shot in the sector. Will not attack a free town.', dmg: 1.18, no: (o, h) => h !== 'd' && o === 'f' && 'will not attack a free town' },
    'Wick': { d: 'Very fast, and good with flags. Lies about ammunition and starts with less.', spd: 1.18, ammo: .65, at: { flag: 1.3 } },
    'Maro Teal': { d: 'Knows walls: strong at fortresses, and a good besieger. Will not stand on an open hill.', at: { fort: 1.3 }, no: (o, h, k) => h !== 'd' && k === 'hill' && 'will not stand on an open hill' },
    'Old Dessa': { d: 'Has seen it all and starts at skill 3. Heals slowly.', xp: 3, slow: 1 },
    'Finch': { d: 'Light on the feet and thin on plate. Never goes anywhere alone.', spd: 1.2, arm: .92, no: (o, h) => (h === 'g' || h === 's') && 'never goes alone' },
    'Ruben Ash': { d: 'Takes reactors apart for fun. Will not go near xenoids.', at: { core: 1.35 }, no: (o, h) => h !== 'd' && o === 'x' && 'will not go near xenoids' },
    'Sal Verro': { d: 'Always finds money: 15,000 credits more for each win. Owes the Tithe House and will not attack it.', cash: 15000, no: (o, h) => h !== 'd' && o === 't' && 'owes the Tithe House' },
    'Nine-Toes': { d: 'Gets hurt, but never dies. Nobody knows how.', luck: true, dmg: .96 },
    'Cass Umber': { d: 'Hunts xenoids. Cannot sit still, so never guards a place.', on: { x: 1.4 }, no: (o, h) => (h === 'd' || h === 's') && 'cannot sit still' },
    'Pit Lowell': { d: 'Slow, and very hard to move: worth half as much again as a guard.', spd: .9, guard: 1.5 },
    'Yara Stone': { d: 'Keeps a cool reactor. Served in the Levy and will not attack it.', cool: 1.3, no: (o, h) => h !== 'd' && o === 'l' && 'will not attack old comrades' },
    'Brannock': { d: 'Better than most at everything. Refuses to walk out in a mech below 60 percent.', arm: 1.08, dmg: 1.08, no: (o, h, k, hp) => h !== 'd' && hp < 60 && 'wants the mech repaired first' },
    'Little Oke': { d: 'Learns twice as fast as anybody else.', learn: 2, arm: .95 },
    'Edda Crane': { d: 'Repairs the mech at night: 20 percent more a week.', fix: 20 },
    'Quillon': { d: 'Knows everybody: one influence more a week. Will not attack without you.', inf: 1, no: (o, h) => h === 'g' && 'will not attack without you' },
    // Out of the campaigns; they ask by themselves (Past.waits) and are never found in a free bunk.
    'Old Wren': { past: true, d: 'Quartermaster\'s clerk, once: 15 percent more repair a week, and 8,000 credits found for each win. Heals slowly.', fix: 15, cash: 8000, slow: 1, arm: .95 },
    'Tamsin Rook': { past: true, d: 'Quick, hard to scare, and never quiet. Will not fire on a free town.', spd: 1.08, arm: 1.08, xp: 2, no: (o, h) => h !== 'd' && o === 'f' && 'will not fire on a free town' },
    'Ansel': { past: true, d: 'Used to fit collars. A careful guard. Will not climb into anything that talks or breathes.', guard: 1.25, cool: 1.15, no: (o, h, k, hp, m) => (CHASSIS[m]?.hack || CHASSIS[m]?.flesh) && 'will not climb into that' }
  }, NAMES = Object.keys(TRAIT).filter(n => !TRAIT[n].past), TR = p => TRAIT[p.n] || {};
  const COST = { scout: 2, rush: 3, hire: 10, ask: 10, buy: 15, truce: 15, free: 8 }, SIEGE = 3, PRICE = { jackal: 220, templar: 520, bastion: 900, cathedral: 1700 }; // free play gives these four away
  const price = (id, C) => { const p = PRICE[id] ?? CHASSIS[id].price; return C && CHASSIS[id].flesh && has(C, MURR) ? Math.round(p / 20) * 10 : p; };

  // ----- strength and odds -----
  const T0 = {}; // about 2 for a stock Templar
  const power = (id, lo, hp = 100) => { const r = calc(CHASSIS[id], lo), body = r.armour + r.shield * 1.6 + COMPS.reduce((n, c) => n + structOf(CHASSIS[id], c), 0); return Math.sqrt(Math.max(1, r.dps) * body) * (T0.k ||= (() => { T0.k = 1; const n = power('templar', stock('templar')); return 2 / n; })()) * (.35 + .65 * hp / 100); };
  const odds = (a, b) => a <= 0 ? 0 : b <= 0 ? 1 : clamp(1 / (1 + (b / a) ** 5), .03, .97), pct = v => Math.round(v * 100) + '%';
  const at = (C, o) => { const L = []; for (let i = 0; i < N; i++) if (C.own[i] === o) L.push(i); return L; }, near = (C, a, b) => a === b || lanes(C).some(l => l.includes(a) && l.includes(b));
  // Places an owner can reach: on a planet where it holds something, or one lane further.
  const reach = (C, o) => { const w = new Set(at(C, o).map(i => P[i].w)); return i => C.own[i] !== o && (o === 'y' && (has(C, HULK) || C.ex && !C.ex.w && landing(i)) || [...w].some(k => near(C, k, P[i].w))); }, landing = i => !['fort', 'nest'].includes(P[i].kind);
  // A truce binds both sides: neither attacks the other.
  const peace = (C, o) => C.truce?.s === o, free_ = C => { const f = reach(C, 'y'); return i => i === C.last?.at || f(i) && !peace(C, C.own[i]); };
  // The machines of a level, always the same for the same place, level and run.
  function squad(C, o, lv, key) {
    const L = [], ids = POOL[o].split(' '), max = lv > 4 ? 5 : lv > 2 ? 4 : 3; let b = BUD[clamp(lv, 1, TOP)], k = 0;
    while (b >= 1 && L.length < max) { const left = max - L.length, ok = ids.filter(id => val(id) <= b && val(id) * left >= b * .8), q = ok.length ? ok : ids.filter(id => val(id) <= b); const id = q[hash(C.seed % 9973 + key * 31, lv * 7 + k++ * 13) * q.length | 0]; L.push({ id, o, ...(o === 'n' && !CHASSIS[id].ten ? { ten: true } : {}) }); b -= val(id); }
    return L;
  }
  // The rivals give a shield to their strongest mech where it matters: from strength 5 on Easy, 4 on Medium, 3 on Hard. The Levy likes screens that recharge, the Tithe House glass that shatters.
  function guardUp(C, L, lv) { const s = L[0]; if (!s || !'lt'.includes(s.o) || lv < { easy: 5, medium: 4, hard: 3 }[C.diff]) return L; const big = 'HS'.includes(WC(CHASSIS[s.id])), lo = withShield(CHASSIS[s.id], stock(s.id), s.o === 'l' ? big ? 'aegis' : 'veil' : big ? 'dome' : 'glass'); if (lo) L[0] = { ...s, lo }; return L; }
  // Who waits at a place: its squad, and any mech of yours that was left there.
  function foes(C, i, plan) {
    if (!plan && C.last?.at === i) return finale(C, i); const o = plan ? plan.s : C.own[i], lv = plan ? plan.lv : C.lv[i], Q = squad(C, o, lv, i + (plan ? 50 : 0)); if (plan?.ch) Q[0] = champ(C, o); const L = guardUp(C, Q, lv); if (plan || o === 'x') return L; // xenoids have no use for a mech
    C.cap.filter(c => c.at === i).slice(0, 2).forEach((c, k) => { const s = { id: c.id, lo: c.lo, cap: c, o, ...(o === 'n' ? { ten: true } : {}) }; if (L.length > 1 && k < L.length - 1) L[k + 1] = s; else L.push(s); }); return L;
  }
  // The last battle. By force: the champion of the stronger rival and the mechs you lost on the way. By the ledger: both champions, and whoever else was not paid.
  function finale(C, i) { const s = C.last.s, L = C.last.by === 'ledger' ? [champ(C, 't'), champ(C, 'l')] : [champ(C, s)], n = C.diff === 'hard' ? 4 : 3; for (const c of [...C.cap].reverse()) if (L.length < n) L.push({ id: c.id, lo: c.lo, cap: c, o: s }); for (const q of squad(C, s, 5, i)) if (L.length < n) L.push(q); return guardUp(C, L, 5); }
  const might = (L, d = DIFF.medium) => L.reduce((n, s) => n + power(s.id, s.lo || stock(s.id)) * (CHASSIS[s.id].flesh ? 1.12 : 1) * (s.ch ? EDGE : 1), 0) * Math.sqrt(d.dmg * d.arm) * (L.filter(s => s.ch).length > 1 ? 1.12 : 1);
  const guards = (C, i) => C.pil.filter(p => p.at === i && p.m && !p.out), mine = (S, L, i = -1, how = '') => L.reduce((n, p) => { const q = TR(p); return n + power(p.m, S.mechs[p.m], C_(S).hp[p.m] ?? 100) * (1 + p.xp * .04) * Math.sqrt((q.arm || 1) * (q.dmg || 1)) * edge(C_(S), p, i) * (how === 'd' ? q.guard || 1 : 1); }, 0), C_ = S => S.conq;
  // People who live there take up arms: the longer a place is yours, the more of them, and most where the whole planet is.
  const MIL = [.5, 1.3, 2.4, 3.6], milMax = (C, i) => full(C, P[i].w) ? 3 : 2;
  // A pilot's own strengths at a place, in the odds and in the battle; and why one refuses an order ('' if not).
  const edge = (C, p, i) => i < 0 ? 1 : (TR(p).at?.[P[i].kind] || 1) * (TR(p).on?.[C.own[i]] || 1), sulks = (C, p, i, how) => TR(p).no?.(C.own[i], how, P[i].kind, C.hp[p.m] ?? 100, p.m) || '';
  const wall = i => P[i].kind === 'fort' ? 1.4 : 1;
  // Odds that a place of yours holds against a plan without you.
  const holds = (S, i, pl) => odds((mine(S, guards(S.conq, i), i, 'd') + MIL[S.conq.lv[i]]) * wall(i), might(foes(S.conq, i, pl), DIFF[S.conq.diff]));
  const party = (S, i) => { const C = S.conq; return C.pil.filter(p => p.m && !p.out && (p.at === 'me' && !(C.own[i] !== 'y' && sulks(C, p, i, 'me')) || p.at === i && C.own[i] === 'y')).slice(0, 3); };
  const chance = (S, i, L) => { const C = S.conq; return odds(mine(S, party(S, i), i) + power(S.act, S.mechs[S.act], C.hp[S.act] ?? 100) * 1.05, might(L, DIFF[C.diff])); };

  // ----- a run -----
  const start = (diff, fresh, ten) => {
    const C = { week: 1, diff, inf: 6, seed: Math.random() * 1e6 | 0, own: P.map(p => p.o).join(''), lv: P.map(p => p.lv), pil: [], hp: {}, cap: [], held: [], truce: null, deals: 0, sg: {}, plan: [], rep: [], dead: [], met: 0, asked: false, scout: false, over: '', from: '', lost: 0, won: 0, map: [...SAME], cut: [], ch: { l: 0, t: 0 }, last: null, uni: null, debt: 0, sold: false, ex: null, exs: 0, how: '' }; if (fresh) galaxy(C); C.ten = ten ? { h: {} } : null;
    hire(C); hire(C); C.pil[0].m = 'jackal'; C.pil[0].at = 'me'; const m = {}; m.stray = { ...stock('stray'), paint: 5 }; m.jackal = { ...stock('jackal'), paint: 5 };
    C.prof = { cr: 320000, mechs: m, inv: {}, tk: [], act: 'stray', alt: {} }; C.rep = [[`You are on the ground at ${P[C.own.indexOf('y')].n}, ${W[P[C.own.indexOf('y')].w].n}. Ines Orlo has no mech yet, and there is money for one.`, 'y']]; schemes({ conq: C, mechs: m }); return C;
  };
  function hire(C) { const busy = n => C.pil.some(p => p.n === n) || C.held.some(p => p.n === n); while (NAMES.some(n => !busy(n)) && busy(NAMES[C.met % NAMES.length])) C.met++; const n = NAMES[C.met % NAMES.length]; C.pil.push({ n, m: '', at: '', xp: TRAIT[n].xp || 0, out: 0, wins: 0 }); C.met++; }
  // Puts right what the hangar may have changed: nobody shares a mech, nobody flies one that is gone.
  function tidy(S) {
    const C = S.conq, seen = new Set([S.act]); if (!Object.keys(S.mechs).length) { S.mechs.stray = { ...stock('stray'), paint: 5 }; S.act = 'stray'; delete C.hp.stray; C.rep.push(['There was nothing left to fly. The yard found you an old Stray.', 'y']); }
    if (!S.mechs[S.act]) { S.act = Object.keys(S.mechs).find(k => !C.pil.some(p => p.m === k)) || Object.keys(S.mechs)[0]; seen.add(S.act); }
    for (const p of C.pil) { if (!S.mechs[p.m] || seen.has(p.m)) p.m = ''; else seen.add(p.m); if (!p.m || p.out || p.at !== 'me' && p.at !== '' && (goAt(p) >= 0 ? !lone(C)(goAt(p)) || !!sulks(C, p, goAt(p), p.at[0]) : C.own[p.at] !== 'y' || !!sulks(C, p, p.at, 'd'))) p.at = ''; } if (C.pil.filter(p => p.at === 'me').length > 2) C.pil.filter(p => p.at === 'me').slice(2).forEach(p => p.at = '');
    for (const k in C.hp) if (!S.mechs[k]) delete C.hp[k]; for (const k in S.alt) if (!S.mechs[k]) delete S.alt[k];
  }
  const full = (C, w) => P.every((p, i) => p.w !== w || C.own[i] === 'y'), has = full;
  // A captured pilot comes out: back to a free bunk, or home if there is none.
  function unlock(C, q, t) { C.held.splice(C.held.indexOf(q), 1); if (C.pil.length < TEAM) { C.pil.push({ n: q.n, m: '', at: '', xp: q.xp, out: 0, wins: q.wins }); C.rep.push([t + '.', 'y']); } else { C.inf += 4; C.rep.push([t + ', but there is no bunk left. The family thanks you: 4 influence.', 'y']); } }
  // A place changes hands. Mechs of yours that were kept there come home if it is you who takes it.
  function take(S, i, o, lv = 0) {
    const C = S.conq; C.own = C.own.slice(0, i) + o + C.own.slice(i + 1); C.lv[i] = lv; for (const p of C.pil) if (p.at === i && o !== 'y') p.at = ''; if (o !== 'y') return;
    if (P[i].kind === 'fort') P.forEach((p, k) => { if (p.w === P[i].w && 'lt'.includes(C.own[k]) && C.lv[k] > 1) C.lv[k]--; }); // a fallen fortress shakes the rest of the planet
    for (const q of C.held.filter(q => q.at === i)) unlock(C, q, `${q.n} was locked up at ${P[i].n} and is free again`);
    for (const c of C.cap.filter(c => c.at === i)) { C.cap.splice(C.cap.indexOf(c), 1); home(S, c); }
  }
  function home(S, c) { const C = S.conq, n = CHASSIS[c.id].name; if (S.mechs[c.id]) { for (const k of COMPS) for (const q of c.lo.items[k]) S.inv[q.id] = (S.inv[q.id] || 0) + 1; C.rep.push([`Your old ${n} is back. You have another one now, so its parts went to the store.`, 'y']); } else { S.mechs[c.id] = c.lo; C.hp[c.id] = 25; C.rep.push([`Your ${n} is back, with everything on it. It needs repairs.`, 'y']); } }
  // A machine you walked home from a battle: your own from before, a new one (lo, cleaned), or only its parts.
  function brought(S, m, cap, lo, parts) {
    const C = S.conq, n = m.ch.name; if (cap) { if (C.cap.includes(cap)) { C.cap.splice(C.cap.indexOf(cap), 1); home(S, cap); } return; }
    if (lo) { S.mechs[m.ch.id] = lo; C.hp[m.ch.id] = Math.max(15, Math.round(left(m))); C.rep.splice(1, 0, [`You walked their ${n} home. It is yours now, as worn as it is.`, 'y']); }
    else { for (const k of parts) S.inv[k] = (S.inv[k] || 0) + 1; C.rep.splice(1, 0, [`You walked their ${n} home. You had no use for the frame, so ${parts.length ? 'its parts went to the store' : 'it was scrapped'}.`, 'y']); }
  }
  // A mech of yours stays behind and serves whoever holds the place.
  function leave(S, id, i) { const C = S.conq, lo = S.mechs[id]; if (!lo) return; delete S.mechs[id]; delete C.hp[id]; C.cap.push({ id, lo, at: i }); C.lost++; if (C.cap.length > 12) C.cap.shift(); C.rep.push([`Your ${CHASSIS[id].name} was left at ${P[i].n}. ${C.own[i] === 'x' ? 'It lies there until you take the place.' : 'They will use it.'}`, 'bad']); }
  function harm(C, p, risk, weeks, by) { const T = TR(p); if (!T.luck && Math.random() < risk) { C.fell = [...(C.fell || []), [p.n, C.week, C.from]]; C.dead.push([p.n, C.week, C.from]); C.pil.splice(C.pil.indexOf(p), 1); C.rep.push([`${p.n} is dead.`, 'bad']); } else if (by && 'lt'.includes(by) && Math.random() < .25) { C.held.push({ n: p.n, xp: p.xp, wins: p.wins, by, at: P.findIndex(q => q.n === C.from) }); C.pil.splice(C.pil.indexOf(p), 1); C.rep.push([`${WHO[by]} took ${p.n} prisoner.`, 'bad']); } else { weeks += T.slow || 0; p.out = weeks; p.at = ''; C.rep.push([`${p.n} is hurt and out for ${weeks} weeks.`, 'bad']); } }

  // ----- the rivals -----
  // Each rival says at the end of a week what it does in the next one. The Levy goes for the leader and digs in; the Tithe House buys what nobody guards.
  function schemes(S) {
    const C = S.conq, n = { y: at(C, 'y').length, l: at(C, 'l').length, t: at(C, 't').length }; C.plan = []; C.scout = has(C, VESK); C.asked = C.sold = false; brood(C); lodgers(C); if (C.uni) return union(C);
    for (const s of ['l', 't']) {
      if (!n[s]) continue; const can = reach(C, s), other = s === 'l' ? 't' : 'l', lead = n.y >= n[other] ? 'y' : other, lv = clamp(Math.floor((s === 'l' ? 1 : .6) + Math.min(C.week, 30) * .045 + n[s] * .13 + Math.random() * .8), 1, TOP), all = P.map((_, i) => i).filter(i => can(i) && i !== C.last?.at && !(C.own[i] === 'y' && (peace(C, s) || s === 't' && (C.debt >= PAPERS / 2 || C.past?.paid && C.week <= 4))));
      const def = i => C.own[i] === 'y' ? MIL[C.lv[i]] * wall(i) : BUD[C.lv[i]] * wall(i), kin = i => at(C, s).filter(q => P[q].w === P[i].w).length;
      if (s === 't') { const buy = all.filter(i => C.own[i] === 'y' ? n.y > 3 : C.own[i] === 'f' && P[i].kind !== 'nest' && C.lv[i] < 4); if (buy.length && Math.random() < .35) { const i = buy.sort((a, b) => score(b) - score(a))[0]; C.plan.push({ s, at: i, buy: true, lv: 2 }); continue; } }
      const go = all.filter(i => (C.own[i] !== 'y' || n.y > 2 || C.week > 5) && BUD[lv] > def(i) * .9 && P[i].kind !== 'nest').sort((a, b) => score(b) - score(a))[0];
      if (go !== undefined && Math.random() < (s === 'l' ? .55 : .25)) { const ch = C.week >= 10 && C.week >= C.ch[s] && Math.random() < .5; C.plan.push({ s, at: go, lv: ch ? Math.max(3, lv) : lv, ...(ch ? { ch } : {}) }); } else C.plan.push({ s, at: -1, lv });
      function score(i) { return (C.own[i] === lead ? 1.6 : C.own[i] === 'f' ? .9 : .5) + kin(i) * .5 - def(i) * .18 + hash(C.seed + C.week, i) * .8; }
    }
  }
  // While you speak for the free towns the rivals fight you together: two marches each, every week.
  function union(C) { for (const s of ['l', 't']) { if (!at(C, s).length) continue; const can = reach(C, s), lv = clamp(Math.floor(1.6 + Math.min(C.week, 30) * .05 + Math.random() * 1.2), 2, 5), go = at(C, 'y').filter(i => can(i) && P[i].kind !== 'nest' && !C.plan.some(p => p.at === i)).sort((a, b) => hash(C.seed + C.week, a) - hash(C.seed + C.week, b)).slice(0, 2); go.forEach((i, k) => C.plan.push({ s, at: i, lv, ...(!k && C.week >= C.ch[s] ? { ch: true } : {}) })); } }
  // Xenoids: from week eight on, every third week at least, a nest sends its young to a place next to it, whoever holds it. More nests, stronger broods. Everybody can see them coming.
  function brood(C) {
    const n = at(C, 'x').length; if (!n || C.week < (C.past?.door ? 12 : 8) || n > 9 || (C.week + C.seed) % 3 && Math.random() > .1) return; const lv = clamp(Math.floor(2.2 + (C.week - 8) * .07 + n * .25 + Math.random() * .6), 1, 5), w = new Set(at(C, 'x').map(i => P[i].w));
    const go = P.map((_, i) => i).filter(i => C.own[i] !== 'x' && i !== C.last?.at && (w.has(P[i].w) || reach(C, 'x')(i))).sort((a, b) => val_(a) - val_(b))[0]; if (go !== undefined) C.plan.push({ s: 'x', at: go, lv });
    function val_(i) { return (C.own[i] === 'y' ? MIL[C.lv[i]] : BUD[C.lv[i]]) * wall(i) * .5 - (w.has(P[i].w) ? 1 : 0) + hash(C.seed + C.week * 3, i) * 1.5; }
  }
  // The Tenants: from week five on they move in where the most scrap lies, whoever holds the place. What lies there is their strength.
  const scrap = (C, i, n) => { if (C.ten) C.ten.h[i] = Math.min(6, (C.ten.h[i] || 0) + n); };
  function lodgers(C) {
    if (!C.ten || C.week < 5) return; const H = C.ten.h, n = at(C, 'n').length; if (n > 8 || Math.random() > .6) return; const near = reach(C, 'n'); const s = i => H[i] - (C.own[i] === 'y' ? MIL[C.lv[i]] : BUD[C.lv[i]]) * wall(i) * .22 - (C.own[i] === 'y' ? .8 : 0) + hash(C.seed + C.week * 5, i) * .6;
    const go = Object.keys(H).map(Number).filter(i => (H[i] > 1 || n < 4 || near(i)) && C.own[i] !== 'n' && P[i].kind !== 'nest' && i !== C.last?.at && (C.own[i] !== 'y' || at(C, 'y').length > 2)).sort((a, b) => s(b) - s(a))[0]; if (go !== undefined) C.plan.push({ s: 'n', at: go, lv: clamp(Math.floor(1 + H[go] * .5 + n * .2 + Math.min(C.week, 30) * .025), 1, 5) });
  }
  const lone = C => { const f = free_(C); return i => i !== C.last?.at && f(i); }; // nobody goes to the last battle without you
  // Pilots sent out on their own ('g' and the place), by the odds the page showed.
  const goAt = p => typeof p.at === 'string' && /^[gs]\d/.test(p.at) ? +p.at.slice(1) : -1, squadOf = (C, i, k = 'g') => C.pil.filter(p => p.at === k + i && p.m && !p.out), sent = (S, i) => odds(mine(S, squadOf(S.conq, i), i), might(foes(S.conq, i), DIFF[S.conq.diff]));
  // A siege ('s' and a fortress): three weeks without a break and it opens its gates. Each week it loses a level and may try to break out; the odds that the ring holds.
  const ring = (S, i) => clamp(.45 + .55 * odds(mine(S, squadOf(S.conq, i, 's'), i) * 1.5, might(foes(S.conq, i), DIFF[S.conq.diff])), .3, .97);
  function sieges(S, fought) {
    const C = S.conq; for (const k in C.sg) if (!squadOf(C, +k, 's').length || C.own[k] === 'y') delete C.sg[k];
    for (const i of new Set(C.pil.filter(p => p.at[0] === 's').map(goAt))) {
      const L = squadOf(C, i, 's'), who = L.map(p => p.n).join(' and '), v = L.length && ring(S, i); if (!L.length || i === fought || !lone(C)(i)) { L.forEach(p => p.at = ''); delete C.sg[i]; continue; } C.from = P[i].n;
      if (Math.random() < v) { C.sg[i] = (C.sg[i] || 0) + 1; C.lv[i] = Math.max(1, C.lv[i] - 1); if (C.sg[i] < SIEGE) { C.rep.push([`${who} kept the ring around ${P[i].n} closed. Week ${C.sg[i]} of ${SIEGE}.`, 'y']); continue; } delete C.sg[i]; C.inf += 3; C.rep.push([`${P[i].n} opened its gates to ${who}. 3 influence.`, 'y']); take(S, i, 'y'); L.forEach(p => { p.at = sulks(C, p, i, 'd') ? '' : i; learn(p); }); }
      else { delete C.sg[i]; C.rep.push([`They broke out of ${P[i].n}. The siege is over.`, 'bad']); for (const p of L) { C.hp[p.m] = Math.max(15, (C.hp[p.m] ?? 100) - 25 - Math.random() * 30 | 0); p.at = ''; if (Math.random() < .2) harm(C, p, .1, 2); } }
    }
  }
  const learn = p => { p.xp = Math.min(5, p.xp + (TR(p).learn || 1)); p.wins++; };
  function raids(S, fought) {
    const C = S.conq; for (const i of new Set(C.pil.filter(p => p.at[0] === 'g').map(goAt))) {
      const L = squadOf(C, i), who = L.map(p => p.n).join(' and '); if (!L.length || i === fought || !lone(C)(i)) { L.forEach(p => p.at = ''); continue; } const o = C.own[i], win = Math.random() < sent(S, i), lv = C.lv[i]; C.from = P[i].n;
      if (win) { scrap(C, i, 1); const pay = 20000 + 12000 * lv + sum(L.map(p => TR(p).cash || 0)); S.cr += pay; C.inf += 2; C.rep.push([`${who} took ${P[i].n}: ${pay / 1000},000 credits and 2 influence.`, 'y']); } else { scrap(C, i, 2); C.lv[i] = Math.max(1, lv - 1); C.rep.push([`${who} could not take ${P[i].n}.`, 'bad']); }
      for (const p of L) { const d = Math.random(); if (d < (win ? .08 : .35)) { const id = p.m; if (win) C.hp[id] = 15; else { leave(S, id, i); p.m = ''; } harm(C, p, win ? .06 : .2, win ? 2 : 3, win ? '' : o); } else { C.hp[p.m] = Math.max(15, (C.hp[p.m] ?? 100) - (win ? 15 + d * 30 : 35 + d * 40) | 0); if (win) learn(p); } }
      if (win) { take(S, i, 'y'); L.forEach(p => { if (C.pil.includes(p) && !p.out) p.at = sulks(C, p, i, 'd') ? '' : i; }); } else L.forEach(p => p.at = '');
    }
  }
  // The week ends: plans happen, places pay, mechs are repaired. fought: the place of your battle, where nobody else moves in.
  function turn(S, fought = -1) {
    const C = S.conq, say = (t, k = '') => C.rep.push([t, k]); for (const p of C.pil) p.used = p.at !== ''; sieges(S, fought); raids(S, fought);
    for (const pl of C.plan) {
      const i = pl.at, who = WHO[pl.s]; if (i === fought) continue; if (i < 0 || C.own[i] === pl.s || pl.s !== 'n' && !reach(C, pl.s)(i)) { const L = at(C, pl.s).filter(q => C.lv[q] < 4 && !C.sg[q]); if (L.length) { const q = L.sort((a, b) => C.lv[a] - C.lv[b])[0]; C.lv[q]++; } continue; }
      const o = C.own[i], n = P[i].n; if (o === 'y' && peace(C, pl.s)) continue; C.from = n;
      if (pl.buy) { if (o === 'y' && guards(C, i).length) { say(`${who} made an offer for ${n}. Your guard sent them away.`); continue; } take(S, i, pl.s, pl.lv); if (o === 'y') C.inf = Math.max(0, C.inf - 3); say(o === 'y' ? `${who} bought ${n}. Nobody was guarding it.` : `${who} bought ${n}.`, o === 'y' ? 'bad' : ''); continue; }
      if (pl.s === 'n') delete C.ten.h[i]; else scrap(C, i, 1); if (o === 'y') {
        const L = guards(C, i), v = holds(S, i, pl), ok = Math.random() < v; if (ok) { C.inf += 1; say(`${n} held against ${who}${L.length ? ', thanks to ' + L.map(p => p.n).join(' and ') : ''}.`, 'y'); } else { say(`${who} took ${n}.`, 'bad'); C.inf = Math.max(0, C.inf - 3); }
        for (const p of L) { const d = Math.random(); if (ok) learn(p); if (d < (ok ? .08 : .45)) { const id = p.m; if (!ok) leave(S, id, i); else C.hp[id] = 15; p.m = ok ? id : ''; harm(C, p, ok ? .05 : .2, ok ? 2 : 3, ok ? '' : pl.s); } else C.hp[p.m] = Math.max(15, (C.hp[p.m] ?? 100) - (ok ? 15 + d * 25 : 35 + d * 30) | 0); }
        if (!ok) take(S, i, pl.s, Math.max(1, pl.lv - (pl.s !== 'n')));
      } else { const ok = Math.random() < odds(BUD[pl.lv], BUD[C.lv[i]] * wall(i)); if (ok) { take(S, i, pl.s, Math.max(1, pl.lv - (pl.s !== 'n'))); say(`${who} took ${n}${o === 'f' ? '' : ' from ' + WHO[o]}.`); } else { C.lv[i] = Math.max(1, C.lv[i] - 1); say(`${who} attacked ${n} and was beaten back.`); } }
    }
    if (C.ten) { const H = C.ten.h; for (const k in H) { const i = +k; if (C.own[i] === 'n') { if (C.lv[i] < 5 && C.week % 2) { C.lv[i]++; H[k]--; } } else if (C.own[i] === 'y' && guards(C, i).length || C.week % 6 === 0) H[k]--; if (H[k] <= 0) delete H[k]; } }
    const L = at(C, 'y'), W_ = W.map((_, k) => k).filter(k => full(C, k)), pay = L.length * 9000 - (C.past?.fell ? 3000 * L.filter(i => P[i].w === ORRIN).length : 0); S.cr += pay; const friends = sum(C.pil.map(p => TR(p).inf || 0)); C.inf += W_.length * 3 + friends; say(`${L.length} place${L.length === 1 ? '' : 's'} paid ${(pay / 1000)},000 credits${W_.length || friends ? ` and ${W_.length * 3 + friends} influence` : ''}.`);
    if (C.loan) { const d = Math.min(30000, Math.max(0, S.cr)); S.cr -= d; C.loan--; say(`A letter, in your own handwriting: ${cr_(d)} credits, please.${C.loan ? ` ${C.loan} more to come.` : ' That was the last one. Yours sincerely, you.'}`, 'bad'); }
    if (has(C, PALE)) { S.cr += 25000; say('Tolls from the Pale Quarter: 25,000 credits.', 'y'); }
    if (has(C, ORRIN)) { const L = Object.values(ITEMS).filter(t => t.cls !== '-' && t.type !== 'N' && t.cost && t.cost <= 160 && !/^[AN]$/.test(t.cls)), t = pick(L); S.inv[t.id] = (S.inv[t.id] || 0) + 1; say(`Orrin's forges sent a part: ${t.name}.`, 'y'); }
    if (C.truce && !--C.truce.w) { say(`The truce with ${WHO[C.truce.s]} is over.`, 'bad'); C.truce = null; }
    for (const k in S.mechs) { const used = k === S.act && fought >= 0 || C.pil.some(p => p.m === k && (p.at !== '' || p.used)), T = TR(C.pil.find(p => p.m === k) || {}); C.hp[k] = Math.min(100, (C.hp[k] ?? 100) + (used ? 20 : 45) * (has(C, TALLOW) ? 2 : 1) + (T.fix || 0)); }
    for (const p of C.pil) delete p.used; for (const p of C.pil) if (p.out && !--p.out) say(`${p.n} is back on duty.`, 'y');
    C.week++; { const s = Past.week(C); if (s) say(s); } for (let i = 0; i < N; i++) if (C.own[i] === 'y' && (C.week + i) % 2 && C.lv[i] < milMax(C, i)) C.lv[i]++; for (let i = 0; i < N; i++) if (C.own[i] === 'f' && C.lv[i] < 4 && C.week % 9 === 0) C.lv[i]++; for (const s of ['l', 't']) if (C.week % 4 === 0) for (const q of at(C, s)) if (C.lv[q] < Math.min(4, 2 + C.week / 14)) C.lv[q]++; if (C.week > 8 && C.week % 5 === 0) for (const q of at(C, 'x')) if (C.lv[q] < 4) C.lv[q]++;
    if (C.ex?.w && !--C.ex.w) say('The ship has fuel again. You can land anywhere that is not a fortress or a nest.', 'y'); if (C.uni) { const n = at(C, 'y').length; if (n < C.uni.need) { C.uni = null; say('Too many towns have fallen. The free towns take their word back.', 'bad'); } else if (!--C.uni.w) { C.uni = null; C.over = 'win'; C.how = 'voice'; } }
    tidy(S); ended(C, S); if (!C.over) schemes(S);
  }
  // Is it over? Twenty places or all the papers of the Tithe House call for a last battle; no place at all means exile; a rival with 22 has won.
  function ended(C, S) {
    if (C.over) return C.over; const n = at(C, 'y').length, r = ['l', 't'].map(s => [s, at(C, s).length]).sort((a, b) => b[1] - a[1]); if (n) C.ex = null; if (r[0][1] >= THEIRS) { C.how = r[0][0]; return C.over = 'loss'; } if (!n && !C.ex) { if (S) exile(S); return ''; }
    const by = C.uni ? '' : C.debt >= PAPERS && at(C, 't').length ? 'ledger' : n >= GOAL ? 'force' : ''; if (!by) { C.last = null; return ''; } if (by === 'force' && !r[0][1]) { C.how = by; return C.over = 'win'; }
    const s = by === 'ledger' ? 't' : r[0][0]; if (C.last && C.last.by === by && C.own[C.last.at] === C.last.s) return ''; C.last = { s, by, at: at(C, s).filter(i => P[i].kind !== 'nest').sort((a, b) => (P[b].kind === 'fort') - (P[a].kind === 'fort') || C.lv[b] - C.lv[a])[0] }; if (C.last.at === undefined) { C.last = null; C.how = by; return C.over = 'win'; } return '';
  }
  // The last place has fallen: one mech, one pilot and half the money leave with you. The rest is still out there, in other hands.
  function exile(S) {
    const C = S.conq, i = Math.max(0, P.findIndex(p => p.n === C.from)), keep = C.pil.filter(p => !p.out).sort((a, b) => b.xp - a.xp)[0] || C.pil[0]; C.ex = { w: DRIFT }; C.exs++; C.uni = C.last = C.truce = null; C.sg = {}; S.cr = Math.round(S.cr / 2);
    for (const k of Object.keys(S.mechs)) if (k !== S.act) { C.cap.push({ id: k, lo: S.mechs[k], at: i }); delete S.mechs[k]; delete C.hp[k]; } C.cap = C.cap.slice(-12); for (const p of C.pil) if (p !== keep) C.rep.push([`${p.n} stayed behind.`, 'bad']); C.pil = keep ? [keep] : []; if (keep) keep.at = keep.m = '';
    C.rep.push(['Your last place has fallen. You got away with one mech' + (keep ? ` and ${keep.n}` : '') + '. The ship drifts without fuel.', 'bad']);
  }
  // After your battle. men: what is left of each of yours: { p pilot or null, id, hp 0 to 100, dead }. caught: kept mechs of yours that were destroyed.
  function fought(S, i, plan, win, men, more, caught = []) {
    const C = S.conq, n = P[i].n, last = !plan && C.last?.at === i; C.rep = []; C.from = n; const foe = plan ? plan.s : C.own[i], home_ = has(C, BRACK), lost = !win && men.some(m => m.dead); for (const m of men) if (lost && m.p && TR(m.p).stay && !m.dead) { m.dead = true; C.rep.push([`${m.p.n} would not leave a fallen friend.`, 'bad']); } const lv = plan ? plan.lv : C.lv[i]; if (plan?.s === 'n' && C.ten) delete C.ten.h[i]; scrap(C, i, win ? 1 : 2);
    if (win) { C.won++; const g = (plan ? 2 : 4) + (more ? 2 : 0), pay = 60000 + 32000 * lv + sum(men.map(m => m.p && TR(m.p).cash || 0)); C.inf += g; S.cr += pay; if (!plan) take(S, i, 'y'); C.rep.unshift([`${plan ? n + ' is safe' : 'You took ' + n}. ${pay / 1000},000 credits and ${g} influence${more ? ', two of it because they were more than you' : ''}.`, 'y']); }
    else { S.cr += 15000; if (plan) { C.inf = Math.max(0, C.inf - 3); C.rep.push([`${WHO[plan.s]} took ${n}.`, 'bad']); } else { C.lv[i] = Math.max(1, C.lv[i] - 1); C.rep.push([`The attack on ${n} failed. They are weaker now.`, 'bad']); } for (const c of caught) if (C.cap.includes(c)) { C.cap.splice(C.cap.indexOf(c), 1); C.rep.push([`Your old ${CHASSIS[c.id].name} was destroyed in the fight.`, '']); } }
    for (const m of men) { if (!m.dead) { C.hp[m.id] = Math.max(15, Math.round(m.hp)); if (m.p) { if (win) learn(m.p); } continue; } if (win || home_) C.hp[m.id] = 15; else leave(S, m.id, i); if (m.p) { if (!win && !home_) m.p.m = ''; harm(C, m.p, win ? .08 : .22, win ? 2 : 3, win ? '' : foe); } }
    if (win && plan?.ch) { C.ch[plan.s] = C.week + 6; C.inf += 3; C.rep.push([`${CHAMP[plan.s].n} was beaten and is out for five weeks. 3 influence more.`, 'y']); }
    if (win && last) { C.over = 'win'; C.how = C.last.by; C.week++; tidy(S); return; }
    if (!win && plan) take(S, i, plan.s, Math.max(1, plan.lv - 1)); tidy(S); turn(S, i);
  }
  const rest = S => { const C = S.conq; C.rep = []; for (const k in S.mechs) C.hp[k] = Math.min(100, (C.hp[k] ?? 100) + 20); turn(S); };

  // ----- influence -----
  const alone = (C, i) => 'lt'.includes(C.own[i]) && P.every((p, k) => p.w !== P[i].w || k === i || C.own[k] === 'y'), askCost = (C, i) => COST.ask + 2 * C.lv[i] - (C.past?.low || 0), fee = C => has(C, CANDLE) ? COST.hire / 2 : COST.hire, bond = C => COST.truce + 5 * C.deals + (C.past?.doubt ? 3 : 0), bill = C => (150000 + 50000 * C.debt) * (C.past?.ash ? .75 : 1); // each truce costs 5 more than the last
  const cr_ = n => Math.round(n).toLocaleString('en-US');
  const act = {
    truce: (S, o) => { const C = S.conq; if (C.truce || C.uni || !'lt'.includes(o) || !at(C, o).length || C.inf < bond(C)) return false; C.inf -= bond(C); C.deals++; C.truce = { s: o, w: 3 }; for (const p of C.plan) if (p.s === o && p.at >= 0 && C.own[p.at] === 'y') { p.at = -1; delete p.buy; } return true; },
    ransom: (S, k) => { const C = S.conq, q = C.held[k]; if (!q || C.inf < COST.free || C.pil.length >= TEAM) return false; C.inf -= COST.free; unlock(C, q, `${q.n} is back`); return true; },
    scout: S => { const C = S.conq; if (C.scout || C.inf < COST.scout) return false; C.inf -= COST.scout; C.scout = true; return true; },
    past: (S, k) => { const C = S.conq, q = Past.waits(C).includes(k) && Past.WHO[k]; if (!q || C.pil.length >= TEAM || C.inf < q[2](fee(C))) return false; C.inf -= q[2](fee(C)); C.past.came = (C.past.came || 0) | q[1]; C.pil.push({ n: q[0], m: '', at: '', xp: TRAIT[q[0]].xp || 0, out: 0, wins: 0 }); C.rep.push([`${q[0]} joined the team.`, 'y']); return true; },
    hire: S => { const C = S.conq; if (C.pil.length >= TEAM || C.inf < fee(C)) return false; C.inf -= fee(C); hire(C); C.rep.push([`${C.pil.at(-1).n} joined the team.`, 'y']); return true; },
    rush: (S, id) => { const C = S.conq; if (C.inf < COST.rush || !S.mechs[id] || (C.hp[id] ?? 100) >= 100) return false; C.inf -= COST.rush; C.hp[id] = 100; return true; },
    // The free towns ask you to speak for them: they join, and both rivals come for you.
    speak: S => { const C = S.conq; if (C.uni || C.last || C.ex || C.inf < VOICE) return false; C.inf -= VOICE / 2; C.truce = null; const L = at(C, 'f').filter(i => P[i].kind !== 'nest'); L.forEach(i => take(S, i, 'y', 1)); C.uni = { w: HOLD, need: Math.ceil(at(C, 'y').length * .7) }; C.rep.push([`You speak for the free towns now. ${L.length} of them joined you.`, 'y']); schemes(S); return true; },
    loan: S => { const C = S.conq; if (!C.past?.desk || C.loan || C.over) return false; delete C.past.desk; C.loan = 5; S.cr += 120000; C.rep.push(['You lent yourself 120,000 credits. You signed twice, once on each side of the desk.', 'y']); return true; },
    paper: S => { const C = S.conq; if (C.sold || C.uni || C.ex || C.debt >= PAPERS || !at(C, 't').length || S.cr < bill(C) || C.inf < 3) return false; S.cr -= bill(C); C.inf -= 3; C.sold = true; C.debt++; C.rep.push([`You own ${C.debt} of the ${PAPERS} debts of the Tithe House.`, 'y']); if (C.debt >= PAPERS / 2) C.plan = C.plan.map(p => p.s === 't' && p.at >= 0 && C.own[p.at] === 'y' ? { s: 't', at: -1, lv: p.lv } : p); ended(C, S); return true; },
    ask: (S, i) => { const C = S.conq, buy = alone(C, i), c = buy ? COST.buy : askCost(C, i); if (C.asked || C.inf < c || !free_(C)(i) || !buy && (C.own[i] !== 'f' || P[i].kind === 'nest') || i === C.last?.at || C.ex) return false; C.inf -= c; C.asked = true; take(S, i, 'y'); C.rep.push([buy ? `${P[i].n} was cut off, and its owner sold it to you.` : `${P[i].n} joined you without a fight.`, 'y']); ended(C, S); return true; }
  };
  // The battle for a place: everything Battle needs apart from the profile.
  function fight(S, i, plan) {
    const C = S.conq, p = P[i], K = KIND[p.kind], L = p.kind === 'nest' ? [] : foes(C, i, plan), pals = party(S, i), MP = ['open', 'canyon', 'cross', 'maze', 'isle', 'pit', 'ring'], wx = BIOMES[p.bio].wx.split(' ');
    return { cq: { i, plan }, biome: p.bio, map: p.kind === 'nest' ? 'open' : K.map && !plan ? K.map : MP[hash(C.seed + i, C.week) * MP.length | 0], weather: wx[hash(C.seed + i * 3, C.week + 5) * wx.length | 0], diff: C.diff, mode: 'xn'.includes(plan ? plan.s : C.own[i]) ? '' : K.mode || '', lives: 1, hp: C.hp[S.act] ?? 100,
      slots: [...pals.map(q => ({ ally: true, id: q.m, lo: S.mechs[q.m], name: q.n, hp: C.hp[q.m] ?? 100, pil: q, k: (1 + q.xp * .04) * (TR(q).dmg || 1) * edge(C, q, i), tr: TR(q) })), ...L.map(s => ({ ally: false, id: s.id, lo: s.lo, pal: s.cap ? palOf(PALS[s.o][0], paintHex(s.lo.paint), PALS[s.o][2]) : PALS[s.o] ? palOf(...PALS[s.o]) : undefined, ...(s.ten ? { ten: true } : {}), name: s.cap ? 'Your old ' + CHASSIS[s.id].name : s.name || '', cap: s.cap, ...(s.ch ? { k: EDGE, tr: { arm: EDGE } } : {}) }))] };
  }
  const paintHex = p => Array.isArray(p) ? p[0] : (PAINTS[p] || PAINTS[0])[1];

  // ----- save -----
  const wall_ = (r, num) => (Array.isArray(r) ? r : []).slice(-24).filter(Array.isArray).map(q => [String(q[0] ?? '').slice(0, 20).replace(/[<>&]/g, ''), num(q[1], 1, 1, 9999) | 0, String(q[2] ?? '').slice(0, 30).replace(/[<>&]/g, '')]);
  function clean(r, num, lo) {
    if (!r || typeof r !== 'object' || typeof r.own !== 'string' || r.own.length !== N || /[^yltfxn]/.test(r.own) || !DIFF[r.diff]) return null; const A = v => Array.isArray(v) ? v : [], id = v => typeof v === 'string' && Object.hasOwn(CHASSIS, v) ? v : '', txt = (v, n = 160) => String(v ?? '').slice(0, n).replace(/[<>&]/g, ''), idx = v => Number.isInteger(v) && v >= 0 && v < N;
    const C = { week: num(r.week, 1, 1, 9999) | 0, diff: r.diff, inf: num(r.inf, 0, 0, 9999) | 0, seed: num(r.seed, 1, 0, 1e6) | 0, own: r.own, lv: P.map((p, i) => num(A(r.lv)[i], p.lv, 0, TOP) | 0), hp: {}, met: num(r.met, 2, 0, 9999) | 0, held: [], truce: r.truce && ['l', 't'].includes(r.truce.s) ? { s: r.truce.s, w: num(r.truce.w, 1, 1, 3) | 0 } : null, deals: num(r.deals, 0, 0, 999) | 0, sg: {}, asked: !!r.asked, past: Past.cleanC(r.past, num), loan: num(r.loan, 0, 0, 5) | 0, ten: r.ten && typeof r.ten === 'object' ? { h: Object.fromEntries(Object.entries(r.ten.h || {}).filter(([k, v]) => idx(+k) && v > 0).map(([k, v]) => [+k, num(v, 1, 1, 6) | 0])) } : r.own.includes('n') ? { h: {} } : null, scout: !!r.scout, over: ['win', 'loss'].includes(r.over) ? r.over : '', told: !!r.told, from: '', lost: num(r.lost, 0, 0, 9999) | 0, won: num(r.won, 0, 0, 9999) | 0, map: [...SAME], cut: A(r.cut).filter(v => Number.isInteger(v) && LANE[v]).slice(0, 2), ch: { l: num(r.ch?.l, 0, 0, 9999) | 0, t: num(r.ch?.t, 0, 0, 9999) | 0 }, last: null, uni: r.uni ? { w: num(r.uni.w, 1, 1, HOLD) | 0, need: num(r.uni.need, 1, 1, N) | 0 } : null, debt: num(r.debt, 0, 0, PAPERS) | 0, sold: !!r.sold, ex: r.ex ? { w: num(r.ex.w, 0, 0, DRIFT) | 0 } : null, exs: num(r.exs, 0, 0, 999) | 0, how: ['force', 'voice', 'ledger', 'l', 't'].includes(r.how) ? r.how : '' };
    if (A(r.map).length === W.length && SAME.every(k => r.map.includes(k))) C.map = [...r.map]; if (r.last && ['l', 't'].includes(r.last.s) && idx(r.last.at) && C.own[r.last.at] === r.last.s && ['force', 'ledger'].includes(r.last.by)) C.last = { s: r.last.s, at: r.last.at, by: r.last.by };
    C.own = [...C.own].map((o, i) => o === 'f' && P[i].o === 'x' ? 'x' : o).join(''); // runs from before the xenoids were a side
    for (const k in r.sg || {}) if (idx(+k)) C.sg[k] = num(r.sg[k], 0, 0, SIEGE - 1) | 0; C.held = A(r.held).slice(0, 12).filter(q => q && ['l', 't'].includes(q.by)).map(q => ({ n: txt(q.n, 20) || 'Pilot', xp: num(q.xp, 0, 0, 5) | 0, wins: num(q.wins, 0, 0, 9999) | 0, by: q.by, at: idx(q.at) ? q.at : -1 }));
    for (let i = 0; i < N; i++) if (C.own[i] !== 'y' && !C.lv[i]) C.lv[i] = 1; for (const k in r.hp || {}) if (id(k)) C.hp[k] = num(r.hp[k], 100, 15, 100) | 0;
    C.pil = A(r.pil).slice(0, TEAM).filter(p => p && typeof p === 'object').map(p => ({ n: txt(p.n, 20) || 'Pilot', m: id(p.m), at: p.at === 'me' || idx(p.at) || typeof p.at === 'string' && /^[gs]\d+$/.test(p.at) && idx(+p.at.slice(1)) ? p.at : '', xp: num(p.xp, 0, 0, 5) | 0, out: num(p.out, 0, 0, 9) | 0, wins: num(p.wins, 0, 0, 9999) | 0 }));
    C.cap = A(r.cap).slice(0, 12).filter(c => c && id(c.id) && idx(c.at) && c.lo?.items && !CHASSIS[c.id].npc).map(c => ({ id: c.id, at: c.at, lo: lo(CHASSIS[c.id], c.lo) }));
    C.plan = A(r.plan).slice(0, 6).filter(p => p && ['l', 't', 'x', 'n'].includes(p.s) && (p.at === -1 || idx(p.at))).map(p => ({ s: p.s, at: p.at, lv: num(p.lv, 1, 1, TOP) | 0, ...(p.buy ? { buy: true } : {}), ...(p.ch && 'lt'.includes(p.s) ? { ch: true } : {}) }));
    C.rep = A(r.rep).slice(0, 14).filter(Array.isArray).map(q => [txt(q[0]), ['y', 'bad'].includes(q[1]) ? q[1] : '']); C.dead = A(r.dead).slice(-40).filter(Array.isArray).map(q => [txt(q[0], 20), num(q[1], 1, 1, 9999) | 0, txt(q[2], 30)]); return C;
  }
  const flags = C => P.map((p, i) => i).filter(i => C.own[i] === 'y' && full(C, P[i].w)).map(i => P[i].bio);
  // ----- in battle -----
  // Names, wear and skill of everybody in a Conquest battle, right after they are put down.
  function crew(B) {
    const wear = (m, hp) => { const h = hp / 100; for (const c of COMPS) { m.arn[c] *= h; m.str[c] *= Math.max(h, .6); } }; wear(B.me, B.cfg.hp); B.crew = [{ m: B.me, s: null }];
    [...B.cfg.slots.filter(s => s.ally), ...B.cfg.slots.filter(s => !s.ally)].forEach((s, i) => { const m = B.mechs[i + 1]; if (s.name) m.name = s.name; if (s.hp) wear(m, s.hp); if (s.k) m.dm *= s.k; const T = s.tr; if (T) { for (const c of COMPS) { m.arn[c] *= T.arm || 1; m.arx[c] *= T.arm || 1; } m.st.speed *= T.spd || 1; m.st.diss *= T.cool || 1; if (T.ammo) for (const k of ['B', 'M']) m.ammo[k] = m.ammo[k] * T.ammo | 0; } if (s.cap) m.kept = true; if (s.k && !s.ally) m.proud = true; if (s.ally || s.cap) B.crew.push({ m, s }); });
  }
  const left = m => 100 * sum(COMPS.map(c => Math.max(0, m.arn[c]) + Math.max(0, m.str[c]))) / sum(COMPS.map(c => m.arx[c] + m.stx[c]));
  // Four waves of Last Stand, starting later the stronger the nest is.
  const nest = lv => ({ ...HORDE, title: 'The Nest', cqn: true, lv, setup(B) { HORDE.setup(B); B.horde.w = lv - 1; }, tick(B) { const r = HORDE.tick(B); return r || (B.horde.rest > 0 && B.horde.w >= lv + 3 ? 'win' : ''); } });

  // ----- the page -----
  let sel = 0; const mechs = L => { const n = {}; for (const s of L) { const k = s.ch ? `${s.name} in a ${CHASSIS[s.id].name}` : s.cap ? 'your old ' + CHASSIS[s.id].name + (s.ten ? ', lived in' : '') : CHASSIS[s.id].name + (s.ten ? ', lived in' : '') + (calc(CHASSIS[s.id], s.lo || stock(s.id)).shield ? ' with a shield' : ''); n[k] = (n[k] || 0) + 1; } return Object.entries(n).map(([k, c]) => (c > 1 ? c + ' x ' : '') + k).join(', '); };
  const sq = o => `<i class="sq" style="background:${COL[o]}"></i>`, bar = v => `<span class="hpb" title="Condition ${v}%"><i style="width:${v}%;background:${eyed(v < 40 ? '#e2604c' : v < 75 ? '#f0b94a' : '#8fb86a')}"></i></span>`;
  function place(S, i) {
    const C = S.conq, p = P[i], o = C.own[i], can = reach(C, 'y')(i), pl = C.plan.find(q => q.at === i && (q.s !== 't' || C.scout || C.uni)), G = guards(C, i), up = C.pil.filter(q => q.at === i); let t = '', b = '';
    if (o === 'y') {
      t = up.length ? 'Guarded by ' + up.map(q => q.n).join(' and ') + '.' : 'No pilot is guarding it.'; t += ` Militia ${C.lv[i]} of 3.`;
      if (pl) { t += pl.buy ? ` <b class="hot">The Tithe House wants to buy it.</b> A guard would stop that.` : ` <b class="hot">${WHO[pl.s]} attack${'xn'.includes(pl.s) ? '' : 's'} this week</b> with ${mechs(foes(C, i, pl))}. Without you it holds at ${pct(holds(S, i, pl))}.`; if (!pl.buy) b = `<button class="go" data-a="cqgo" data-v="${i}">Defend, about ${pct(chance(S, i, foes(C, i, pl)))}</button>`; }
    } else {
      const no = C.pil.filter(q => q.m && !q.out && q.at === 'me' && sulks(C, q, i, 'me')), L = p.kind === 'nest' ? [] : foes(C, i), buy = alone(C, i), c = buy ? COST.buy : askCost(C, i);
      t = (p.kind === 'nest' ? `Xenoids. ${KIND.nest.d}` : `${mechs(L)}.`) + (pl ? ` ${WHO[pl.s]} ${'xn'.includes(pl.s) ? 'are' : 'is'} going there this week.` : '') + (squadOf(C, i).length ? ` ${squadOf(C, i).map(q => q.n).join(' and ')} will attack it.` : '') + (squadOf(C, i, 's').length ? ` ${squadOf(C, i, 's').map(q => q.n).join(' and ')} besieg${squadOf(C, i, 's').length > 1 ? 'e' : 'es'} it, week ${(C.sg[i] || 0) + 1} of ${SIEGE}.` : '') + C.held.filter(q => q.at === i).map(q => ` <b class="brass">${q.n} is locked up here.</b>`).join('');
      if (C.last?.at === i) t = `<b class="brass">The last battle.</b> ` + t; if (!can && C.last?.at !== i || C.ex?.w) t += ' <span class="dim">Out of reach.</span>'; else if (peace(C, o) && C.last?.at !== i) t += ' <span class="dim">You have a truce with them.</span>'; else { t += no.map(q => ` ${q.n} stays behind: ${sulks(C, q, i, 'me')}.`).join(''); b = `<button class="go" data-a="cqgo" data-v="${i}">Attack${L.length ? ', about ' + pct(chance(S, i, L)) : ''}</button>`; if ((buy || o === 'f' && p.kind !== 'nest') && C.last?.at !== i && !C.ex) b += `<button data-a="cqask" data-v="${i}" ${C.asked || C.inf < c ? 'disabled' : ''}>${buy ? 'Buy it' : 'Ask to join'}, ${c} influence</button>`; }
    }
    if (C.ten?.h[i] && p.kind !== 'nest') t += ` <span class="dim">Scrap lies here: ${C.ten.h[i]} of 6.${o === 'y' ? ' A guard clears it away.' : ''}</span>`;
    return `<div class="cqp"><h3>${sq(o)}${p.n}</h3><p class="dim">${KIND[p.kind].n}, ${BIOMES[p.bio].name}. ${WHO[o]}${o === 'y' ? '' : `, strength ${C.lv[i]}`}.</p><p>${t}</p>${b ? `<div class="row">${b}</div>` : ''}</div>`;
  }
  function team(S) {
    const C = S.conq, hp = k => C.hp[k] ?? 100, Y = at(C, 'y'), opt = (v, n, on) => `<option value="${v}" ${on ? 'selected' : ''}>${n}</option>`, fix = k => k && hp(k) < 100 ? `<button data-a="cqrush" data-v="${k}" ${C.inf < COST.rush ? 'disabled' : ''} aria-label="Repair the ${CHASSIS[k].name} now for ${COST.rush} influence">Repair now, ${COST.rush}</button>` : '';
    const mech = (cur, who) => Object.keys(S.mechs).map(k => { const p = C.pil.find(q => q.m === k), by = k === S.act ? 'you' : p?.n; return opt(k, `${CHASSIS[k].name} ${hp(k)}%${by && k !== cur ? ', ' + by : ''}`, k === cur); }).join('');
    return `<div class="cqm"><h3>You</h3><label>Mech<select id="cqme" data-a="cqme">${mech(S.act)}</select></label>${bar(hp(S.act))}<div class="row">${fix(S.act)}</div></div>` + C.pil.map((p, i) => `<div class="cqm"><h3>${p.n}</h3><p class="dim">${p.out ? `Hurt, back in ${p.out} week${p.out > 1 ? 's' : ''}` : `Skill ${p.xp} of 5, ${p.wins} win${p.wins === 1 ? '' : 's'}`}</p><p>${TR(p).d || ''}</p>${p.out ? '' : `<label>Mech<select id="cqm${i}" data-a="cqmech" data-v="${i}">${opt('', 'None', !p.m)}${mech(p.m)}</select></label>${p.m ? bar(hp(p.m)) + `<label>Orders<select id="cqa${i}" data-a="cqpost" data-v="${i}">${opt('', 'Rest and repair', p.at === '')}${opt('me', 'Come with you', p.at === 'me')}<optgroup label="Guard">${Y.filter(q => !sulks(C, p, q, 'd')).map(q => opt(q, 'Guard ' + P[q].n, p.at === q)).join('')}</optgroup><optgroup label="Attack alone">${P.map((_, q) => q).filter(q => lone(C)(q) && P[q].kind !== 'nest' && !sulks(C, p, q, 'g')).map(q => { const on = p.at === 'g' + q, was = p.at; p.at = 'g' + q; const v = sent(S, q); p.at = was; return opt('g' + q, 'Attack ' + P[q].n + ', about ' + pct(v), on); }).join('')}</optgroup><optgroup label="Besiege, ${SIEGE} weeks">${P.map((_, q) => q).filter(q => lone(C)(q) && P[q].kind === 'fort' && !sulks(C, p, q, 's')).map(q => { const on = p.at === 's' + q, was = p.at; p.at = 's' + q; const v = ring(S, q); p.at = was; return opt('s' + q, 'Siege of ' + P[q].n + ', holds ' + pct(v) + ' a week', on); }).join('')}</optgroup></select></label><div class="row">${fix(p.m)}</div>` : '<p class="hot">Needs a mech</p>'}`}</div>`).join('') + (C.pil.length < TEAM ? `<div class="cqm"><h3>Free bunk</h3><p class="dim">A new pilot costs ${fee(C)} influence and needs a mech.</p><button data-a="cqhire" ${C.inf < fee(C) ? 'disabled' : ''}>Recruit</button></div>` : '') + Past.waits(C).map(k => { const [n, , f, d] = Past.WHO[k], c = f(fee(C)); return `<div class="cqm"><h3>${n}</h3><p>${n} ${d}.</p><p class="dim">${TRAIT[n].d}</p><button data-a="cqpast" data-v="${k}" ${C.inf < c || C.pil.length >= TEAM ? 'disabled' : ''}>${C.pil.length >= TEAM ? 'No free bunk' : c ? `Take on, ${c} influence` : 'Take on, free'}</button></div>`; }).join('') + C.held.map((q, i) => `<div class="cqm"><h3>${q.n}</h3><p class="hot">Prisoner of ${WHO[q.by]}${q.at >= 0 ? ' at ' + P[q.at].n : ''}</p><p class="dim">Take the place, or pay.${C.pil.length >= TEAM ? ' You need a free bunk.' : ''}</p><button data-a="cqransom" data-v="${i}" ${C.inf < COST.free || C.pil.length >= TEAM ? 'disabled' : ''}>Buy back, ${COST.free} influence</button></div>`).join('');
  }
  // The three ways to win: on the first page as an outline, in a run with how far you are.
  function ways(C, S, cr) {
    const w = S.cqr.ways, won = k => w & k ? ' <span class="brass">Done before.</span>' : ''; if (!C) return `<b>By force:</b> hold ${GOAL} places, then beat a champion.${won(1)}<br><b>By invitation:</b> with ${VOICE} influence the free towns let you speak for them. Both rivals join up, and you hold out for ${HOLD} weeks.${won(2)}<br><b>By the ledger:</b> buy the ${PAPERS} debts of the Tithe House, then face everybody you did not pay.${won(4)}`;
    const t = at(C, 't').length; return `<p><b>By force:</b> ${at(C, 'y').length} of ${GOAL} places, then a champion.</p><p><b>By invitation:</b> ${C.inf} of ${VOICE} influence. ${C.inf >= VOICE && !C.uni ? `The free towns ask you to speak for them. It costs ${VOICE / 2}, they join you, and both rivals attack together for ${HOLD} weeks.` : ''}</p>${C.inf >= VOICE && !C.uni && !C.last && !C.ex ? '<div class="row"><button class="go" data-a="cqspeak">Speak for the free towns</button></div>' : ''}<p><b>By the ledger:</b> ${t ? `${C.debt} of ${PAPERS} debts of the Tithe House. ${C.debt >= PAPERS / 2 ? 'It no longer dares to attack you.' : `From ${PAPERS / 2} on it leaves you alone.`}` : 'the Tithe House is gone, and its papers are worth nothing.'}</p>${t && C.debt < PAPERS && !C.uni && !C.ex ? `<div class="row"><button data-a="cqpaper" ${C.sold || C.inf < 3 || S.cr < bill(C) ? 'disabled' : ''}>${C.sold ? 'One a week' : `Buy a debt, ${cr(bill(C))} and 3 influence`}</button></div>` : ''}`;
  }
  function page(S, cr) {
    const C = S.conq, R = S.cqr, best = R.best ? ` Your best run took ${R.best} weeks.` : '';
    if (!C) return `<div class="page"><div class="win cqs"><h2>Galactic Conquest</h2><p>Eight planets, ${N} places to hold, and two rivals who want them too. You land with an old Stray, a Jackal and two pilots. Win by force, by invitation or by the ledger.${best}</p><p>${ways(null, S, cr)}</p><p>Every week you place your team and fight one battle yourself. Then the rivals move. A mech you leave behind on a lost field goes to whoever holds it, and it will be used against you. Pilots can die, and some refuse orders.</p><p class="dim">This is a company of its own: your mechs and credits in free play stay as they are.</p><h3>A third rival</h3><label>With the Tenants<input type="checkbox" id="cqten" data-a="cqten" ${R.ten ? 'checked' : ''}></label><p class="dim">Every battle leaves scrap behind, whoever wins it. From week five on the Tenants move in where it lies, and a mech you left there gets up again. This makes a run harder.</p><h3>Difficulty</h3><div class="stack">${['easy', 'medium', 'hard'].map((d, i) => `<button class="${i ? '' : 'go'}" data-a="cqnew" data-v="${d}">${DIFF[d].name}</button>`).join('')}</div></div></div>`;
    const Y = at(C, 'y').length, log = C.rep.length ? `<h3>Last week</h3>${C.rep.map(([t, k]) => `<p class="${k === 'bad' ? 'hot' : k === 'y' ? 'brass' : ''}">${t}</p>`).join('')}` : '';
    if (C.over) return `<div class="page"><div class="win cqs"><h2>${C.over === 'win' ? 'The sector is yours' : 'The sector is theirs'}</h2><p>${C.over === 'win' ? { voice: `The free towns kept their word, and so did you. Both rivals have gone home after ${C.week - 1} weeks.`, ledger: `The Tithe House belongs to you, down to the chairs. It took ${C.week - 1} weeks.` }[C.how] || `${Y} of ${N} places fly your colours after ${C.week - 1} weeks, and nobody is left to argue.` : `${WHO[C.how] || 'A rival'} holds ${THEIRS} places. In week ${C.week - 1} there was nothing left to argue about.`}${best}</p><div class="tally"><div><b>${C.won}</b><span>Battles won</span></div><div><b>${C.lost}</b><span>Mechs left behind</span></div><div><b>${C.dead.length}</b><span>Pilots dead</span></div></div>${C.dead.map(d => `<p class="dim">${d[0]}, ${d[2]}, week ${d[1]}</p>`).join('')}${log}<button class="go" data-a="cqend">Start a new run</button></div></div>`;
    const w = W[sel], ids = P.map((_, i) => i).filter(i => P[i].w === sel), tp = C.plan.find(q => q.s === 't'), lp = C.plan.find(q => q.s === 'l'), xp = C.plan.find(q => q.s === 'x'), np = C.plan.find(q => q.s === 'n');
    const to = (L, f) => L.map(p => `<b>${P[p.at].n}</b>, ${W[P[p.at].w].n}${p.ch ? `, led by <b class="hot">${CHAMP[p.s].n}</b>` : ''}`).join(' and also '), of = s => C.plan.filter(q => q.s === s && q.at >= 0);
    const news = [C.last ? `<b class="brass">One battle is left.</b> ${C.last.by === 'ledger' ? 'Everybody you did not pay' : CHAMP[C.last.s].n} waits at <b>${P[C.last.at].n}</b>, ${W[P[C.last.at].w].n}. Win it and the sector is yours. It has no end date, but the weeks go on.` : '', C.uni ? `<b class="brass">You speak for the free towns.</b> Hold at least ${C.uni.need} places for ${C.uni.w} more week${C.uni.w > 1 ? 's' : ''}. The rivals have joined up against you.` : '', C.ex ? C.ex.w ? `<b class="hot">In exile.</b> The ship drifts for ${C.ex.w} more week${C.ex.w > 1 ? 's' : ''}.` : '<b class="brass">You can land anywhere</b> that is not a fortress or a nest. Take one place and the company is back.' : '', lp ? !of('l').length ? 'The Ninth Levy is digging in this week.' : `The Ninth Levy marches on ${to(of('l'))}.` : '', tp ? !C.scout && !C.uni ? 'Nobody knows what the Tithe House is up to.' : !of('t').length ? 'The Tithe House is counting its money.' : `The Tithe House ${tp.buy ? 'is buying' : 'attacks'} ${to(of('t'))}.` : '', xp ? `<b class="hot">Xenoids are moving on ${P[xp.at].n}</b>, ${W[P[xp.at].w].n}.` : '', np ? `<b class="hot">There is light in the scrap at ${P[np.at].n}</b>, ${W[P[np.at].w].n}. The Tenants are moving in.` : '', C.truce ? `Truce with ${WHO[C.truce.s]}: ${C.truce.w} week${C.truce.w > 1 ? 's' : ''} left. They leave you alone, and you them.` : '', ...['l', 't'].filter(o => at(C, o).length >= THEIRS - 5).map(o => `<b class="hot">${WHO[o]} holds ${at(C, o).length} places. With ${THEIRS} it has won.</b>`)].filter(Boolean);
    return `<div class="page"><div class="win cqh"><h2>Week ${C.week}</h2><span><b class="brass">${Y}</b> of ${GOAL} places</span><span><b class="brass">${C.inf}</b> influence</span><span><b class="brass">${cr(S.cr)}</b></span></div><div class="cols cq"><div class="win"><div id="cqmap"><canvas id="cqcv"></canvas>${W.map((q, k) => `<button data-a="cqsel" data-v="${k}" class="${k === sel ? 'on' : ''}" aria-pressed="${k === sel}" style="--x:${spot(C, k).at[0]}%;--y:${spot(C, k).at[1]}%;--sx:${spot(C, k).sm[0]}%;--sy:${spot(C, k).sm[1]}%;--r:${q.r}px"><span class="gl"></span>${q.n}<span class="sqs">${P.map((p, i) => p.w === k ? sq(C.own[i]) : '').join('')}</span>${C.plan.some(p => p.at >= 0 && P[p.at].w === k && C.own[p.at] === 'y' && (p.s !== 't' || C.scout || C.uni)) ? '<em>Attack</em>' : ''}</button>`).join('')}</div><p class="cqk">${Object.keys(WHO).filter(k => k !== 'n' || C.ten).map(k => `<span>${sq(k)}${WHO[k]}</span>`).join('')}</p><h2>${w.n}</h2><p class="${has(C, sel) ? 'brass' : 'dim'}">${has(C, sel) ? 'All yours' : 'Hold all of it'}: ${GIFT[sel]}</p><div class="cqps">${ids.map(i => place(S, i)).join('')}</div></div>
      <div><div class="win"><h3>This week</h3>${news.map(n => `<p>${n}</p>`).join('')}<div class="row">${tp && !C.scout && !C.uni ? `<button data-a="cqscout" ${C.inf < COST.scout ? 'disabled' : ''}>Scout the Tithe House, ${COST.scout} influence</button>` : ''}<button data-a="cqrest">${C.ex?.w ? 'Drift for a week' : 'Stay home this week'}</button></div>${C.truce || C.uni || C.ex ? '' : `<p class="dim">Three weeks of truce with one rival:</p><div class="row">${['l', 't'].filter(o => at(C, o).length).map(o => `<button data-a="cqtruce" data-v="${o}" ${C.inf < bond(C) ? 'disabled' : ''}>${WHO[o]}, ${bond(C)} influence</button>`).join('')}</div>`}${log}</div>${C.past?.desk ? '<div class="win"><h3>The desk</h3><p>Lend yourself 120,000 credits. You will ask for 30,000 a week, five times.</p><div class="row"><button data-a="cqloan">Sign on both sides</button></div></div>' : ''}<div class="win"><h3>Ways to win</h3>${ways(C, S, cr)}</div><div class="win"><h2>Your team</h2><div class="cqt">${team(S)}</div><div class="row"><button data-a="go" data-v="hangar">Hangar</button><button data-a="go" data-v="lab">Mech Lab</button><button data-a="cqquit">Give up this run</button></div></div></div></div></div>`;
  }
  // Draws the planets and the lanes behind the buttons, once per page.
  function paint(C) {
    const c = document.querySelector('#cqcv'); if (!c) return; const box = c.parentNode, wd = box.clientWidth, h = box.clientHeight; if (!wd) return; c.width = wd; c.height = h; const x = c.getContext('2d'), sm = wd < 560, at_ = q => { const v = spot(C, W.indexOf(q)), a = sm ? v.sm : v.at; return [a[0] / 100 * wd, a[1] / 100 * h]; };
    x.imageSmoothingEnabled = false; x.fillStyle = '#07060c'; x.fillRect(0, 0, wd, h); for (let i = 0; i < 170; i++) { x.globalAlpha = .2 + hash(i, 3) * .6; x.fillStyle = '#d8d0e8'; x.fillRect(hash(i, 1) * wd | 0, hash(i, 2) * h | 0, i % 9 ? 1 : 2, i % 9 ? 1 : 2); } x.globalAlpha = 1;
    x.strokeStyle = '#6d6478'; x.lineWidth = 2; x.setLineDash([3, 7]); for (const [a, b] of C ? lanes(C) : LANE) { x.beginPath(); x.moveTo(...at_(W[a])); x.lineTo(...at_(W[b])); x.stroke(); }
    W.forEach((q, k) => { const [X, Y] = at_(q), r = Math.round(q.r * (sm ? .36 : .5)), g = Gal.globe(P.find(p => p.w === k).bio, r, .1 * k + .15, false), s = 2; x.drawImage(g, Math.round(X - g.width * s / 2), Math.round(Y - g.height * s / 2), g.width * s, g.height * s); });
  }
  const pickW = k => { sel = clamp(k | 0, 0, W.length - 1); };
  return { flags, wall: wall_, crew, left, nest, page, paint, pickW, KIND, W, P, N, GOAL, TEAM, LANE, WHO, COL, COST, price, power, odds, pct, at, reach, foes, might, guards, holds, party, chance, start, tidy, turn, fought, brought, rest, act, alone, askCost, fight, clean, full, mine, sent, ring, free: free_, sulks, TRAIT, GIFT, fee, bond, lone, bill, champ, PAPERS, VOICE, CHAMP };
})();
