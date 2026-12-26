// Cold Steel: achievements (cosmetic rewards only) and private contracts (credits). Progress lives in S.stat, S.ach and S.pc, shared by both companies.
// ACH: id, name, task, target, value(S), reward. Reward pt: [paint name, main, trim, eye glow]; tk: [id, name, spot, description].
// Append only: paints are saved by position. A target of 1 with no value is a feat, judged once per battle by FEATS.
const ACH = [
  ['first', 'Still Breathing', 'Win a battle', 1, S => S.stat.w, { pt: ['Veteran', '#6a5140', '#c9bda0', 'gAmber'] }],
  ['w25', 'Old Hand', 'Win 25 battles', 25, S => S.stat.w, { tk: ['crown', 'Iron crown', 'head', 'Nobody voted.'] }],
  ['w100', 'Last One Standing', 'Win 100 battles', 100, S => S.stat.w, { tk: ['halo', 'Brass halo', 'head', 'Wired on by a chaplain who had run out of better ideas.'] }],
  ['k50', 'The Butcher\'s Bill', 'Destroy 50 machines', 50, S => S.stat.k, { tk: ['skulls', 'Skull strands', 'shoulder', 'They knock together when you walk.'] }],
  ['k250', 'Nobody Left to Write To', 'Destroy 250 machines', 250, S => S.stat.k, { pt: ['Grave', '#25232a', '#8d8a80', 'gRed'] }],
  ['men50', 'Crowd Control', 'Wipe out 50 enemy squads', 50, S => S.stat.men, { pt: ['Trench', '#6b6444', '#3a3226', 'gAmber'] }],
  ['raze', 'Urban Renewal', 'Flatten 200 structures', 200, S => S.stat.razed, { tk: ['spikes', 'Wall spikes', 'shoulder', 'From a wall that is no longer using them.'] }],
  ['xeno', 'Pest Control', 'Kill 30 xenoids', 30, S => S.stat.xk, { tk: ['teeth', 'Tooth bracelets', 'arms', 'Some of them are still growing.'] }],
  ['big', 'Giant Killer', 'Destroy 40 machines heavier than your own', 40, S => S.stat.big, { tk: ['horns', 'Great horns', 'head', 'Taken from something that charged first.'] }],
  ['hd', 'Open Casket', 'Destroy 15 cockpits', 15, S => S.stat.hd, { pt: ['Bloodless', '#c4bfb4', '#3c3a40', 'gRed'] }],
  ['loot', 'Picked Clean', 'Salvage 100 parts', 100, S => S.stat.loot, { pt: ['Scrapyard', '#8a4f2c', '#5d7a78', 'gWhite'] }],
  ['rich', 'Blood Money', 'Earn 10,000,000 credits in battle pay', 1e7, S => S.stat.cr, { pt: ['Gilt', '#b08a34', '#5a1e22', 'gWhite'] }],
  ['stable', 'Full Stable', 'Own 12 mechs in one company', 12, S => Object.keys(S.mechs).length, { pt: ['Livery', '#2f4a86', '#d0b050', 'gBlue'] }],
  ['wx', 'All Weathers', 'Win a battle in all nine weathers', 9, S => { let n = 0; for (let b = S.stat.wx >>> 0; b; b >>>= 1) n += b & 1; return n; }, { pt: ['Stormfront', '#4a5a66', '#a8d0e0', 'gBlue'] }],
  ['door', 'Shut the Door', 'Finish campaign mission 11', 11, S => S.camp ? S.camp.st : 0, { pt: ['Cinder', '#2e2422', '#d8582a', 'gRed'] }],
  ['twenty', 'Nineteen, Twenty', 'Finish campaign mission 17', 17, S => S.camp ? S.camp.st : 0, { tk: ['eye', 'The Hunger\'s eye', 'chest', 'It still follows people across the room.'] }],
  ['pc5', 'Word of Mouth', 'Complete 5 private contracts', 5, S => S.stat.pc, { pt: ['Contractor', '#3f5a34', '#d6c9a0', 'gGreen'] }],
  ['pc30', 'Name Your Price', 'Complete 15 private contracts', 15, S => S.stat.pc, { tk: ['gold', 'Gold cuffs', 'arms', 'Heavy, soft and completely useless.'] }],
  ['clean', 'Not a Scratch', 'Win against 3 or more enemies taking under 50 damage', 1, 0, { tk: ['wings', 'Bone wings', 'back', 'They do nothing. Nobody has laughed twice.'] }],
  ['alone', 'Outnumbered', 'Win a skirmish against 5 or more enemies with no allies', 1, 0, { tk: ['black', 'Black standard', 'back', 'No quarter asked, and none on offer.'] }],
  ['light', 'Small and Angry', 'Win a Hard or Impossible skirmish in a light mech', 1, 0, { pt: ['Wasp', '#c8a020', '#1e1c1c', 'gRed'] }],
  ['mad', 'Against Advice', 'Win an Impossible skirmish', 1, 0, { tk: ['heart', 'Burning heart', 'chest', 'Warm to the touch, in every weather.'] }],
  ['fast', 'Sixty Seconds', 'Beat 2 or more enemies within a minute of landing', 1, 0, { pt: ['Afterburn', '#a83c20', '#e8b84a', 'gWhite'] }],
  ['five', 'Mass Grave', 'Destroy 5 machines in one battle', 1, 0, { pt: ['Xenoflesh', '#7a4a5c', '#86a050', 'gGreen'] }],
].map(([id, name, d, n, get, gift]) => ({ id, name, d, n, get, gift })), PAINT0 = PAINTS.length;
for (const a of ACH) if (a.gift.pt) { const [n, x, y, g] = a.gift.pt; a.paint = PAINTS.push([n, x, y, g, a.id]) - 1; } else { const [id, name, at, d] = a.gift.tk; TRINKETS[id] = { id, name, at, cost: 0, d, ach: a.id }; }
// r: the battle report, with camp, diff, foes, ally and cls added.
const FEATS = {
  clean: r => r.foes > 2 && r.taken < 50, alone: r => !r.camp && r.foes > 4 && !r.ally, light: r => !r.camp && r.cls === 'L' && /hard|imp/.test(r.diff),
  mad: r => !r.camp && r.diff === 'impossible', fast: r => r.foes > 1 && r.time < 60, five: r => r.kills > 4,
};
// Marks everything newly earned and returns it.
function award(S, r) { const o = []; for (const a of ACH) if (!S.ach[a.id] && (a.get ? a.get(S) >= a.n : r && (r.win || a.id === 'five') && FEATS[a.id](r))) { S.ach[a.id] = 1; o.push(a); } return o; }

// ----- private contracts -----
// ns: targets; per: a fair amount per battle; max: the most one battle can hold; pay: credits per unit; v: what a battle adds.
const PC = {
  kill: { name: 'Destroy machines', ns: [5, 10, 20, 40], per: 3, max: 9, pay: 5000, v: r => r.kills, t: n => `Destroy ${n} machines` },
  big: { name: 'Destroy bigger machines', ns: [2, 5, 10, 20], per: 1.5, max: 9, pay: 9000, v: r => r.big, t: n => `Destroy ${n} machines heavier than your own` },
  xeno: { name: 'Kill xenoids', ns: [2, 5, 10, 20], per: 1.5, max: 9, pay: 9000, v: r => r.xk, t: n => `Kill ${n} xenoids` },
  win: { name: 'Win battles', ns: [1, 3, 5, 10], per: .8, max: 1, pay: 15000, v: r => +r.win, t: n => n > 1 ? `Win ${n} battles` : 'Win a battle' },
  low: { name: 'Avoid damage', ns: [1000, 400, 150, 50], v: r => +r.win, t: n => `Take under ${n} damage in total` },
  dealt: { name: 'Deal damage', ns: [1000, 3000, 8000, 20000], per: 1200, max: 1e4, pay: 10, v: r => r.dealt, t: n => `Deal ${n.toLocaleString('en-US')} damage` },
  razed: { name: 'Flatten structures', ns: [10, 25, 50, 100], per: 10, max: 60, pay: 1000, v: r => r.razed, t: n => `Flatten ${n} structures` },
  loot: { name: 'Salvage parts', ns: [3, 8, 15, 30], per: 3, max: 20, pay: 3000, v: r => r.win ? r.loot.length : 0, t: n => `Salvage ${n} parts` },
}, PC_LIM = [1, 3, 5, 10, 0], PC_OF = { any: 'Any battle', camp: 'Campaign missions', skir: 'Skirmishes' }, PC_MAX = 3, DAY = 864e5; // a limit of 0 is one day
const pcNeed = c => c.k === 'low' ? c.lim || 3 : c.n, pcNoun = (c, n) => ({ any: 'battle', camp: 'mission', skir: 'skirmish' }[c.of]) + (n === 1 ? '' : c.of === 'skir' ? 'es' : 's');
const pcText = c => c.k === 'win' && c.lim ? (c.n < c.lim ? `Win ${c.n} of the next ${c.lim} ${pcNoun(c)}` : c.lim === 1 ? 'Win the next ' + pcNoun(c, 1) : `Win the next ${c.lim} ${pcNoun(c)}`) : PC[c.k].t(c.n) + (c.k === 'low' ? ` and win ${c.lim === 1 ? 'the next ' + pcNoun(c, 1) : c.lim ? `the next ${c.lim} ${pcNoun(c)}` : `3 ${pcNoun(c)} within a day`}` : ` ${c.lim === 1 ? 'in one ' + pcNoun(c, 1) : c.lim ? `within ${c.lim} ${pcNoun(c)}` : c.of === 'any' ? 'within a day' : `in ${pcNoun(c)} within a day`}`);
const pcCan = c => c.k === 'low' || !c.lim || c.n <= PC[c.k].max * c.lim;
function pcPay(c) { const P = PC[c.k], q = c.lim || 6; return Math.round(c.k === 'low' ? 15 * pcNeed(c) * [.6, 1.1, 1.8, 3][P.ns.indexOf(c.n)] : c.n * P.pay / 1000 * clamp(.5 + c.n / (q * P.per), .6, 2)) * 1000; }
// Three offers, the same for everyone, replaced every PC_DAYS days: one easy, one fair, one hard. camp: whether campaign missions may be asked for.
const PC_DAYS = 3, pcPeriod = () => Math.floor(Date.now() / DAY / PC_DAYS), pcNext = () => (pcPeriod() + 1) * DAY * PC_DAYS;
function pcOffers(p, camp) {
  const kinds = Object.keys(PC).map((k, i) => [hash(p, i, 71), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  return [[.3, .75], [.75, 1.15], [1.15, 1.9]].map(([a, b], i) => {
    const k = kinds[i], P = PC[k], L = []; for (const n of P.ns) for (const lim of PC_LIM) { const c = { k, n, lim }, load = k === 'low' ? [.5, .7, 1, 1.4][P.ns.indexOf(n)] * [1, 1.15, 1.35, 9, 1][PC_LIM.indexOf(lim)] : n / ((lim || 6) * P.per); if (load >= a && load < b && pcCan(c)) L.push(c); }
    const c = L[hash(p, i, 72) * L.length | 0], h = hash(p, i, 73); return { ...c, of: h < .5 ? 'any' : h < .75 && camp ? 'camp' : 'skir' };
  });
}
// Adds one battle to a contract. t0: when the battle began. Returns 'done', 'failed' or '' while it runs.
function pcStep(c, r, t0) {
  if (!c.lim && t0 > c.exp) return 'failed'; if (c.of !== 'any' && (c.of === 'camp') !== r.camp) return '';
  c.v += PC[c.k].v(r); if (c.k === 'low') { c.dmg += r.taken; if (c.dmg >= c.n || (c.lim && !r.win)) return 'failed'; }
  if (c.lim) c.left--; if (c.v >= pcNeed(c)) return 'done'; return c.lim && (c.left <= 0 || c.v + PC[c.k].max * c.left < pcNeed(c)) ? 'failed' : '';
}
// Rebuilds stored contracts from known values only.
function pcClean(q) {
  const o = { on: [], log: [], took: { p: 0, i: [] } }, ok = c => c && Object.hasOwn(PC, c.k) && PC[c.k].ns.includes(c.n) && PC_LIM.includes(c.lim) && Object.hasOwn(PC_OF, c.of), num = v => Number.isFinite(v) && v > 0 ? v : 0, cp = c => ({ k: c.k, n: c.n, lim: c.lim, of: c.of });
  if (!q || typeof q !== 'object') return o; if (q.took && Array.isArray(q.took.i)) o.took = { p: num(q.took.p), i: [0, 1, 2].filter(i => q.took.i.includes(i)) }; const A = x => Array.isArray(x) ? x.filter(ok) : [];
  o.on = A(q.on).slice(0, PC_MAX).map(c => ({ ...cp(c), v: num(c.v), dmg: num(c.dmg), left: Math.min(num(c.left), c.lim), exp: Math.min(num(c.exp), Date.now() + DAY) })); o.log = A(q.log).slice(0, 5).map(c => ({ ...cp(c), won: !!c.won })); return o;
}
