// Cold Steel: Debt, the third campaign, ten missions. You start in a God-Eater that is not paid for. After a mission the Assessor takes one of
// three things (PAY, TAKE); the next enemies are wearing it. Save S.debt: st missions done, sc scenes seen, gave ids handed over
// in order, late 1 = the last bill was large, so the Assessor chooses; loan the thing borrowed for mission 5; end bits of endings seen. Page dbPage, launchDb in ui.js. B.gone holds what is missing.
const GOLD = palOf('#8a6a24', '#f0dca0', 'gAmber');
const DEBT_PREMISE = 'You own a God-Eater, the strongest machine anyone has ever sold. You did not pay for it. A lender did, whose name was in the small print, and the lender would like some of it back.';
// lose(lo): what the player's machine goes without. sold(e): what it does for the machine that wears it now.
const TAKE = {
  arm: { name: 'The left arm', d: 'Both plasma culverins go with it.', next: 'a buyer fires your plasma', lose: lo => { lo.items.LA = []; }, w: ['LA', ['plas', 'plas']] },
  map: { name: 'The map', d: 'No map in the corner. The arrows at the edge stay.', next: 'they always know where you are' },
  plate: { name: 'The front plate', d: 'A third of the armour on your body.', next: 'a buyer has half as much armour again', lose: lo => { for (const c of ['CT', 'LT', 'RT']) lo.arm[c] = Math.round(lo.arm[c] * 2 / 3); }, sold: e => { for (const c of COMPS) e.arn[c] = e.arx[c] *= 1.5; } },
  macro: { name: 'The macro cannon', d: 'Your right arm carries nothing.', next: 'a buyer fires it at you', lose: lo => { lo.items.RA = []; }, w: ['RA', ['macro']] },
  heat: { name: 'The heat gauge', d: 'You still overheat. Nothing tells you when.', next: 'a buyer never overheats', sold: e => { e.st.cap *= 4; } },
  eye: { name: 'The long eye', d: 'You see half as far.', next: 'a buyer shoots from much further away', sold: e => { e.st.sens *= 1.8; e.st.rng *= 1.35; } },
  ammo: { name: 'The weapon panel', d: 'No list of weapons, no count of shells.', next: 'a buyer reloads a third faster', sold: e => { for (const w of e.w) w.d = { ...w.d, cd: w.d.cd * .75 }; } },
  aim: { name: 'The crosshair', d: 'The guns still point where you point. You will have to judge it.', next: 'a buyer hardly ever misses', sold: e => { e.ai.d = { ...e.ai.d, err: .01, lead: 1 }; } },
  doll: { name: 'The damage readout', d: 'Nothing shows which part of you is about to come off.', next: 'a buyer mends itself while it fights', sold: e => { e.mendy = 1; } },
  doom: { name: 'The Doom rocket', d: 'The left shoulder carries nothing.', next: 'a buyer fires it at you', lose: lo => { lo.items.LT = []; }, w: ['LT', ['doom']] },
  legs: { name: 'The fast gear', d: 'You walk a quarter slower, and you were not quick.', next: 'a buyer runs at you', set: m => { m.st.speed *= .75; }, sold: e => { e.st.speed *= 1.45; } },
  names: { name: 'The target panel', d: 'Nothing tells you what you are aiming at, or how it is doing.', next: 'a buyer aims better', sold: e => { e.ai.d = { ...e.ai.d, err: .03, lead: .9 }; } },
  hlas: { name: 'The heavy las-cannon', d: 'The right shoulder carries nothing.', next: 'a buyer fires it at you', lose: lo => { lo.items.RT = lo.items.RT.filter(q => q.id !== 'hlas'); }, w: ['RT', ['hlas']] },
  sinks: { name: 'Half the heat sinks', d: 'You cool a third slower.', next: 'a buyer never overheats', set: m => { m.st.diss *= .67; }, sold: e => { e.st.cap *= 4; } },
  turn: { name: 'The turret motor', d: 'Your guns come round at half the speed.', next: 'a buyer turns twice as fast', set: m => { m.st.torso *= .5; }, sold: e => { e.st.torso *= 2; } },
  shells: { name: 'Half the ammunition', d: 'Half the shells and half the missiles.', next: 'a buyer reloads a third faster', set: m => { m.ammo.B /= 2; m.ammo.M /= 2; }, sold: e => { for (const w of e.w) w.d = { ...w.d, cd: w.d.cd * .75 }; } },
  helm: { name: 'The cockpit armour', d: 'Glass, from here on.', next: 'a buyer has half as much armour again', lose: lo => { lo.arm.HD = 10; }, sold: e => { for (const c of COMPS) e.arn[c] = e.arx[c] *= 1.5; } },
  seals: { name: 'The reactor seals', d: 'You shut down a quarter sooner.', next: 'a buyer never overheats', set: m => { m.st.cap *= .75; }, sold: e => { e.st.cap *= 4; } },
  colour: { name: 'Colour', d: 'Red, blue, all of it. Everything turns grey.', next: 'a buyer has half as much armour again', sold: e => { for (const c of COMPS) e.arn[c] = e.arx[c] *= 1.5; } },
  sound: { name: 'Sound', d: 'Not one more thing will make a noise.', next: 'they hear you wherever you are' },
  radio: { name: 'Quill\'s voice', d: 'Nobody will tell you anything during a battle.', next: 'somebody answers in Quill\'s voice and calls one more of them' },
  wren: { name: 'Something of Old Wren\'s', d: 'Wren signed as well. Wren pays, and you keep your things.', next: 'you will be alone' }
};
const PAY = [['arm', 'map', 'plate'], ['macro', 'heat', 'eye'], ['ammo', 'aim', 'doll'], ['doom', 'legs', 'names'], ['hlas', 'sinks', 'turn'], ['colour', 'sound', 'shells'], ['radio', 'helm', 'legs'], ['seals', 'turn', 'shells', 'wren']], EXTRA = ['shells', 'helm', 'seals'], SPARE = ['seals', 'helm', 'shells', 'turn', 'sinks', 'legs', 'names', 'doll'];
// c.loan: the thing borrowed back for mission 5 ('' none), which costs one more payment afterwards. dbOwe: payments made before mission i.
const dbOffers = c => c.loan ? [...PAY.slice(0, 5), EXTRA, ...PAY.slice(5)] : PAY, dbOwe = (c, i) => Math.min(i, PAY.length) + (c.loan && i > 4 ? 1 : 0);
// Offers never repeat, and the last gun is never on the list: something spare takes the place.
const dbOffer = (c, n) => { const had = c.gave.slice(0, n), guns = had.filter(k => TAKE[k].w).length, L = dbOffers(c)[n] || [], o = []; for (const k of L) { if (!had.includes(k) && !(TAKE[k].w && guns > 2)) o.push(k); else { const q = SPARE.find(z => !had.includes(z) && !L.includes(z) && !o.includes(z)); if (q) o.push(q); } } return o; };
const dbGone = (c, i) => c.gave.slice(0, dbOwe(c, i)).filter(k => !(i === 4 && k === c.loan)), dbDue = c => c.gave.length < dbOwe(c, c.st) ? dbOffer(c, c.gave.length) : null;
const dbLo = gone => { const lo = stock('godeater'); for (const k of gone) TAKE[k].lose?.(lo); return lo; };
const BILL = .276; // share of the whole machine that may be damaged in First Payment
const wear = m => 1 - COMPS.reduce((n, c) => n + m.arn[c] + m.str[c], 0) / COMPS.reduce((n, c) => n + m.arx[c] + m.stx[c], 0);
const DEBT = [
  {
    title: 'Paid in Advance', biome: 'necro', weather: 'clear', seed: 90901, foe: { ...DIFF.easy, dmg: .08, arm: .4 },
    brief: 'The old necropolis has been taken over by a company of light machines, and the city would like it back. It is not a difficult job for somebody in your position. Everything on the God-Eater works. Enjoy it.',
    after: 'Two minutes. You looked for somebody to tell. There was only a small, tidy person at the gate with a folding desk, a lamp and a list. "Congratulations," said the Assessor. "Shall we begin with what you have?"',
    setup(B) { [['jackal', 800, 560], ['jackal', 860, 800], ['carrion', 1080, 430], ['carrion', 1120, 930], ['rifles', 940, 670], ['rockets', 1220, 700], ['whippet', 1300, 560], ['jackal', 1420, 820], ['templar', 1560, 680]].forEach(([id, x, y]) => B.post(id, x, y, { pal: ENEMY_PAL[0] })); B.say('Quill', 'Nine of them, {n}, and one of you. I almost feel I should warn them.'); },
    tick(B) { const n = B.mechs.filter(m => m.side && !m.dead).length; if (n < 6 && B.once('a')) B.say('Quill', 'Somebody has signed for all this, I hope? I cannot find the receipt.'); if (n < 2 && B.once('b')) B.say('The Assessor', 'Please do not scratch it.'); return n ? '' : 'win'; },
    goal: B => 'Clear the necropolis: ' + B.mechs.filter(m => m.side && !m.dead).length + ' left', marks: B => B.mechs.filter(m => m.side && !m.dead),
  },
  {
    title: 'First Payment', biome: 'waste', map: 'canyon', weather: 'clear', seed: 90902, foe: { ...DIFF.medium, dmg: .11, arm: .55 },
    brief: 'Bring the God-Eater home through the canyon. It is still the lender\'s property, and damage is charged. Too much and they send somebody to collect the rest. Raiders are waiting along the way: hit them before they are close, and do not stand still.',
    after: '"Scratches," the Assessor said, and wrote for some time. Quill read the page upside down and went quiet. It is a long list. Your name is at the bottom of it, and the bottom is a long way down.',
    setup(B) {
      B.bill = 0; [['rockets', 520, 420], ['rockets', 560, 900], ['whippet', 700, 660], ['jackal', 860, 400], ['rockets', 960, 930], ['carrion', 1040, 660], ['whippet', 1180, 420], ['rockets', 1260, 900], ['harrow', 1420, 660]].forEach(([id, x, y]) => B.post(id, x, y, { pal: RAG_PAL[1] }));
      B.home = { x: MAPW - 120, y: MAPH / 2, r: 0 }; B.say('The Assessor', 'Damage is charged at cost. I shall be watching the meter.'); B.say('Quill', 'East end of the canyon, {n}. Any lane will do.');
    },
    tick(B) {
      const m = B.me, x = m.x; B.bill = Math.max(B.bill, wear(m) / BILL); if (B.bill >= 1) { B.say('The Assessor', 'That is rather more than it was worth. We shall take the rest now.'); return 'loss'; }
      if (x > 560 && B.once('a')) { B.say('Quill', 'Hovercraft behind you. They heard about the paintwork.'); B.wave(['gull', 'gull'], 420, m, { dir: Math.PI, wear: 0, pal: RAG_PAL[2] }); }
      if (x > 1050 && B.once('b')) { B.say('Raider', 'One arm of that would feed us for a year!'); B.wave(['gull', 'jackal'], 440, m, { dir: Math.PI, wear: 0, pal: RAG_PAL[2] }); }
      if (B.bill > .5 && B.once('c')) B.say('The Assessor', 'Over half. In that case I choose what we take, not you.');
      return x > MAPW - 170 ? 'win' : '';
    },
    goal: B => `Reach the east end. Damage bill ${Math.min(99, B.bill * 100 | 0)}%`, marks: B => [B.home],
  },
  {
    title: 'Resale', biome: 'city', weather: 'clear', seed: 90903, foe: { ...DIFF.medium, dmg: .11, arm: .65 },
    brief: 'What you handed over was sold the same afternoon. The buyers are in Vane\'s old city, trying it out on the houses. The contract is ordinary. The aim will not be: they are wearing pieces of a God-Eater, and so is nobody else but you.',
    after: 'You shot off your own property and left it lying in the street. The Assessor had it swept up, valued, and entered under a new heading. "Second-hand," it says.',
    setup(B) {
      const [a = 'arm', b = 'macro'] = B.cfg.gone; B.buy = [buyer(B, 'templar', 1250, 460, a), buyer(B, 'bastion', 1420, 900, b)];
      B.post('jackal', 960, 560, { pal: ENEMY_PAL[2] }); B.post('harrow', 1120, 860, { pal: ENEMY_PAL[2] }); B.post('rockets', 900, 760, { pal: ENEMY_PAL[2] });
      B.say('Quill', 'You will recognise them, {n}. Look for the gold.'); B.say('The Buyer', 'It came with the serial number still on it.');
    },
    tick(B) {
      const L = B.buy.filter(m => !m.dead).length; if (L < 2 && B.once('a')) { B.say('The Buyer', 'I want my money back!'); B.wave(['penitent', 'jackal'], 460, B.me, { dir: Math.PI, wear: 0, pal: ENEMY_PAL[2] }); }
      if (!L && B.once('b')) B.say('Quill', 'That is both. I would not go and pick the pieces up. They are on the list.'); return B.foes() ? '' : 'win';
    },
    goal: B => { const n = B.buy.filter(m => !m.dead).length; return n ? `Destroy the buyers: ${n} left` : 'Destroy the rest'; }, marks: B => B.buy.filter(m => !m.dead),
  },
  {
    title: 'Small Print', biome: 'arctic', map: 'fort', weather: 'clear', seed: 90904, foe: { ...DIFF.medium, dmg: .11, arm: .58 },
    brief: 'Clause nine covers instruments. The lender has also bought a fort in the ice and would like the people in it to leave. Three gates, thick walls. Shoot a gate down, or let your cannon reason with the wall.',
    after: 'You took a fort without being able to read half your own cockpit. The Assessor was delighted. "You see?" the Assessor said. "You hardly miss it."',
    setup(B) { const G = B.cfg.gone; B.buy = [buyer(B, 'bastion', 1500, 660, G.at(-1) || 'aim'), buyer(B, 'templar', 1430, 340, G.at(-2) || 'heat')]; [['whippet', 1380, 560], ['whippet', 1380, 860], ['harrow', 1500, 1000], ['rockets', 1330, 420], ['rockets', 1330, 1000], ['rifles', 1000, 660], ['jackal', 1040, 960]].forEach(([id, x, y]) => B.post(id, x, y, { pal: ENEMY_PAL[1] })); B.say('Quill', 'I would read you the clause, {n}, but it is written on the back of another clause.'); },
    tick(B) { if (B.mechs.some(m => m.side && m.dead && m.name === 'The buyer') && B.once('a')) { B.say('The Assessor', 'Lovely. Mind the gates, they are ours as of this morning.'); B.wave(['jackal', 'gull'], 460, B.me, { dir: Math.PI, wear: 0, pal: ENEMY_PAL[1] }); } return B.foes() ? '' : 'win'; },
    goal: B => 'Take the fort: ' + B.mechs.filter(m => m.side && !m.dead).length + ' left', marks: B => B.mechs.filter(m => m.side && !m.dead),
  },
  {
    title: 'Good Credit', biome: 'waste', weather: 'clear', seed: 90905, foe: { ...DIFF.medium, dmg: .1, arm: .52 },
    brief: 'A desk by the road. You have paid on time, so the Assessor offers you one item back, for today only. It costs two tomorrow instead of one. You can manage without it. The Assessor does not think you will think so.',
    after: 'Three and a half minutes beside a folding desk, and the Assessor never once looked up. "Punctual," the Assessor wrote, and underlined it.',
    setup(B) { B.left = 210; B.desk = { x: B.me.x + 420, y: B.me.y, r: 0 }; B.me.x += 330; B.cam.x = B.me.x; B.clearAt(B.desk.x, B.desk.y, 120); B.erect('desk', B.desk.x, B.desk.y, 1e9, 120); B.clearAt(B.me.x, B.me.y, 14); B.say('The Assessor', 'Some people wish to discuss their own accounts with me. Kindly stand here.'); },
    tick(B) {
      const m = B.me, k = 210 - B.left; B.left -= 1 / 60; for (const [i, t, ids] of [[0, 4, ['jackal', 'rockets']], [1, 40, ['templar', 'whippet']], [2, 80, ['carrion', 'gull', 'harrow']], [3, 120, ['bastion', 'rockets']], [4, 160, ['templar', 'jackal', 'gull']]]) if (k > t && B.once('w' + i)) { B.wave(ids, 470, B.desk, { dir: [0, Math.PI, 1.2, -1.2, 0][i], wear: 0, pal: ENEMY_PAL[i % 3] }); if (i === 2) B.wave0 = buyer(B, 'templar', B.desk.x + 460, B.desk.y - 200, B.cfg.gone.at(-1) || 'heat'); }
      for (const e of B.mechs) if (e.side && !e.dead && e.ai) e.ai.goal = [B.desk.x, B.desk.y];
      const dd = Math.hypot(m.x - B.desk.x, m.y - B.desk.y), far = dd > 330; if (dd > 210 && (B.rg = (B.rg || 0) - 1 / 60) < 0) { B.rg = 1.6; B.beams.push({ ring: true, x: B.desk.x, y: B.desk.y, r: 330, c: '#f0c876', t: .45, T: .45 }); } B.away = far ? (B.away || 0) + 1 / 60 : 0; if (far && B.away > 1 && B.once('far' + (B.t / 12 | 0))) B.say('The Assessor', 'I would rather you stayed. Ten seconds, shall we say.'); if (B.away > 12) { B.say('The Assessor', 'Then we have a breach.'); return 'loss'; }
      if (B.left < 100 && B.once('half')) B.say('Quill', 'Halfway. The Assessor has asked me for a glass of water.'); return B.left <= 0 ? 'win' : '';
    },
    goal: B => `Stay at the desk ${Math.max(0, Math.ceil(B.left))}s` + (B.away > 1 ? ', go back!' : ''), marks: B => Math.hypot(B.me.x - B.desk.x, B.me.y - B.desk.y) > 240 ? [B.desk] : B.mechs.filter(m => m.side && !m.dead),
  },
  {
    title: 'Repossession', biome: 'forest', weather: 'clear', seed: 90906, foe: { ...DIFF.medium, dmg: .1, arm: .5 },
    brief: 'They have stopped sending letters. Tow crews are out in the pines with power cables. If one hooks you, it drags you east, and at the edge of the map the God-Eater is theirs. Destroy the crew that has you, and the cable drops.',
    after: 'Five tow trucks and nothing to tow. The Assessor sent a bill for the trucks, and a card. The card had a picture of a boat on it.',
    setup(B) { B.tows = []; B.sent = 0; B.next = 6; B.me.x += 300; B.clearAt(B.me.x, B.me.y, 60); B.cam.x = B.me.x; B.post('harrow', 900, 420, { pal: ENEMY_PAL[0] }); B.post('jackal', 960, 900, { pal: ENEMY_PAL[0] }); B.say('Quill', 'They have your colour, your weight and your habits, {n}. Listen for engines.'); },
    tick(B) {
      const m = B.me; if ((B.next -= 1 / 60) < 0 && B.sent < 5) {
        const s = B.sent % 2 ? 1 : -1, e = B.join('crawler', 1, clamp(m.x + 420, 200, MAPW - 80), clamp(m.y + s * 300, 100, MAPH - 80), { pal: GOLD, name: 'Tow truck', hp: .55 }); e.cargo = true; e.ai.passive = true; e.st.speed *= 1.5; B.tows.push(e); B.next = B.sent < 2 ? 26 : 17; B.toast('Tow truck', '#e8553a'); Snd.play('warn');
        if (B.sent === 1) B.wave(['templar'], 440, m, { wear: 0, pal: ENEMY_PAL[0] }); if (B.sent === 3) { const q = buyer(B, 'templar', clamp(m.x - 420, 80, MAPW), m.y, B.cfg.gone.at(-1) || 'hlas'); q.ai.goal = [m.x, m.y]; } B.sent++;
      }
      for (const e of B.tows) {
        if (e.dead) continue; const d = Math.hypot(e.x - m.x, e.y - m.y), near = d < 210 && !B.los(e.x, e.y, m.x, m.y, true); e.hook = e.on ? 2 : near ? (e.hook || 0) + 1 / 60 : 0;
        if (!e.on && e.hook > 1.6) { e.on = true; B.toast('Hooked', '#e8553a'); Snd.play('arc'); if (B.once('hook')) B.say('Tow crew', 'Got a leg! Take it east!'); } if (e.on && d > 330) { e.on = false; e.hook = 0; }
        e.ai.goal = e.on ? [MAPW - 70, e.y] : [m.x + 90, m.y]; if (e.on) { const v = 13 / 60; m.x = clamp(m.x + v, 40, MAPW - 40); if (B.propAt(m.x + m.r, m.y)) B.hurt(B.propAt(m.x + m.r, m.y), 2, null); if ((e.cab = (e.cab || 0) - 1 / 60) < 0) { e.cab = .14; B.beams.push({ zap: true, x: e.x, y: e.y, z: 14, X: m.x, Y: m.y, t: .16, T: .16 }); } }
      }
      if (m.x > MAPW - 110 && B.tows.some(e => e.on && !e.dead)) { B.say('The Assessor', 'Thank you for bringing it.'); return 'loss'; } return B.sent >= 5 && !B.foes() ? 'win' : '';
    },
    goal: B => { const n = B.tows.filter(e => e.on && !e.dead).length; return n ? `Hooked by ${n}: shoot the truck` : `Tow trucks destroyed ${B.tows.filter(e => e.dead).length}/5`; }, marks: B => { const on = B.tows.filter(e => e.on && !e.dead); return on.length ? on : B.tows.filter(e => !e.dead); },
  },
  {
    title: 'Friend or Foe', biome: 'necro', weather: 'fog', seed: 90907, foe: { ...DIFF.medium, dmg: .15, arm: .62 },
    brief: 'Two companies are fighting in the fog, in the same grey paint, over the same bill. One of them is on your side. Nobody has marked which. Watch who shoots at whom, and keep at least one of your three friends alive.',
    after: 'When the fog lifted, the ones left standing were on your side, or said they were. You no longer have a good way of checking. "Trust," the Assessor said, writing it down, "is also an asset."',
    setup(B) { const GR = palOf('#6a6a6a', '#a8a8a8', 'gWhite'); B.pals3 = [['templar', 640, 520], ['harrow', 700, 700], ['templar', 640, 880]].map(([id, x, y]) => { const m = B.join(id, 0, x, y, { pal: GR, name: 'Grey', diff: { ...DIFF.medium, dmg: .2, arm: .72 } }); m.ai.goal = [1150, y]; return m; }); [['templar', 1100, 500], ['harrow', 1160, 700], ['templar', 1100, 900], ['jackal', 1300, 600], ['jackal', 1300, 840]].forEach(([id, x, y]) => { const m = B.post(id, x, y, { pal: GR, name: 'Grey' }); m.ai.goal = [760, y]; }); const q = buyer(B, 'bastion', 1480, 680, B.cfg.gone.at(-1) || 'shells'); q.pal = GR; q.name = 'Grey'; q.ai.goal = [800, 680]; B.say('Quill', 'Three of these are ours. I am told they are the grey ones.'); },
    tick(B) { const n = B.pals3.filter(m => !m.dead).length; if (n === 1 && B.once('a')) B.say('Quill', 'One friend left, {n}. Whichever it is.'); return !n ? 'loss' : B.foes() ? '' : 'win'; },
    goal: B => `Win the fight. Friends alive ${B.pals3.filter(m => !m.dead).length}/3`, marks: B => B.mechs.filter(m => m.side && !m.dead).slice(0, 1),
  },
  {
    title: 'Guarantor', biome: 'mire', weather: 'clear', seed: 90908, foe: { ...DIFF.medium, dmg: .14, arm: .62 },
    brief: 'Old Wren signed for you years ago and never mentioned it. The collectors have come for the guarantor first. Wren has a Crutch, a cough and one good gun. Keep Wren alive.',
    after: 'Wren sat down on the foot of your machine and took a long time to light a pipe. "I knew what I was signing," Wren said. "I read the small letters. I was a quartermaster\'s clerk before I was anything."',
    setup(B) { B.wren = B.join('crutch', 0, B.me.x + 250, B.me.y + 90, { pal: RAG_PAL[1], name: 'Old Wren', hp: 3, diff: { ...DIFF.hard, dmg: .5, arm: 1.6 } }); B.wren.ai.goal = [600, MAPH / 2]; B.next = 5; B.sent = 0; B.say('Old Wren', 'You have looked better. So have I.'); },
    tick(B) {
      const w = B.wren; if (w.dead) { B.say('Quill', 'Wren? Wren, answer me.'); return 'loss'; } if (Math.hypot(w.x - B.me.x, w.y - B.me.y) > 190) w.ai.goal = [B.me.x + 60, B.me.y + 50]; const W = [['jackal', 'rockets'], ['templar', 'whippet'], ['harrow', 'carrion'], ['jackal', 'gull', 'rockets']];
      if ((B.next -= 1 / 60) < 0 && B.sent < 4 || B.sent && B.sent < 4 && !B.foes()) { B.wave(W[B.sent], 440, w, { dir: B.sent % 2 ? 2.2 : 0, wear: 0, pal: ENEMY_PAL[B.sent % 3] }); if (B.sent > 1) { const e = buyer(B, B.sent > 2 ? 'bastion' : 'templar', clamp(B.me.x + 470, 80, MAPW - 80), B.me.y + (B.sent > 2 ? -150 : 150), B.cfg.gone.at(B.sent > 2 ? -1 : -2) || 'heat'); e.ai.goal = [w.x, w.y]; } B.sent++; B.next = 38; for (const e of B.mechs) if (e.side && !e.dead) e.ai.goal = [w.x, w.y]; if (B.sent === 3) B.say('Old Wren', 'I had a house once. It had stairs in it.'); }
      return B.sent > 3 && !B.foes() ? 'win' : '';
    },
    goal: B => `Keep Wren alive, ${Math.round((1 - wear(B.wren)) * 100)}%. Wave ${B.sent}/4`, marks: B => B.mechs.filter(m => m.side && !m.dead),
  },
  {
    title: 'The Same Street', biome: 'necro', weather: 'clear', seed: 90901, foe: { ...DIFF.medium, dmg: .16, arm: .6 },
    brief: 'The necropolis, and the same nine machines in the same nine places. They have had new pilots and a service since you were here. You have had the opposite.',
    after: 'It took a good deal longer than two minutes. You looked for somebody to tell. The Assessor was already folding up the lamp. "Only one line left," the Assessor said, and looked up at the God-Eater.',
    setup(B) { [['jackal', 800, 560], ['jackal', 860, 800], ['carrion', 1080, 430], ['carrion', 1120, 930], ['rifles', 940, 670], ['rockets', 1220, 700], ['whippet', 1300, 560], ['jackal', 1420, 820], ['templar', 1560, 680]].forEach(([id, x, y]) => B.post(id, x, y, { pal: ENEMY_PAL[0] })); if (!B.gone.wren) { const w = B.join('crutch', 0, B.me.x + 60, B.me.y + 110, { pal: RAG_PAL[1], name: 'Old Wren', hp: 2, diff: { ...DIFF.hard, dmg: .6, arm: 1.4 } }); w.ai.goal = [700, 680]; B.w9 = w; B.say('Old Wren', 'You paid when you could have let me. I had nothing else on today.'); } else B.say('Quill', 'Wren sends regards, {n}. Wren cannot hold a stick any more.'); },
    tick(B) { const w = B.w9; if (w && !w.dead) w.ai.goal = [B.me.x + 70, B.me.y + 60]; const n = B.mechs.filter(m => m.side && !m.dead).length; if (n < 5 && B.once('a')) B.say('Quill', 'I remember this part. You were humming.'); return n ? '' : 'win'; },
    goal: B => 'Clear the necropolis: ' + B.mechs.filter(m => m.side && !m.dead).length + ' left', marks: B => B.mechs.filter(m => m.side && !m.dead),
  },
  {
    title: 'Settlement', biome: 'salt', weather: 'clear', seed: 90910, me: 'mote', foe: { ...DIFF.medium, dmg: .27, arm: .5 },
    brief: 'The last line was the machine. You come to the meeting in a borrowed Mote. The Assessor comes in yours, with everything you ever handed over, in working order. Shoot off an arm or a shoulder and what it carried is yours again, at once.',
    after: 'The God-Eater sat down slowly, the way it always did. The hatch opened, and the Assessor climbed out with the lamp and the list and not a hair out of place. "I believe," said the Assessor, "that you have a question about the account."',
    setup(B) { const f = B.cfg.mission.foe, m = B.boss = new Mech(CHASSIS.godeater, stock('godeater'), 1, 1380, 680, GOLD, f); m.name = 'The Assessor'; B.clearAt(1380, 680, 60); B.mechs.push(m); B.brain(m, f); m.ai.goal = [900, 680]; B.back = {}; B.say('The Assessor', 'Good morning. I have brought your things.'); B.say('Quill', 'It is slow, {n}, and you are not. Take it apart.'); },
    tick(B) {
      const m = B.boss; if (!m.dead) m.ai.goal = [B.me.x, B.me.y];
      for (const [c, id, s] of [['LA', 'plas', 'Both plasma culverins'], ['RA', 'macro', 'The macro cannon'], ['LT', 'doom', 'The Doom rocket'], ['RT', 'hlas', 'The heavy las-cannon']]) if (m.str[c] <= 0 && !B.back[c]) { B.back[c] = 1; regain(B, id, id === 'plas' ? 2 : 1); B.toast(s + (id === 'plas' ? ' are yours again' : ' is yours again'), '#f0c876'); Snd.play('ok'); if (B.once('r')) B.say('The Assessor', 'That was itemised.'); }
      const n = Object.keys(B.back).length; if (n && B.once('eyes')) { for (const k of ['map', 'heat', 'ammo', 'aim', 'doll', 'names', 'colour', 'sound', 'radio']) delete B.gone[k]; B.toast('Your instruments come back on', '#f0c876'); }
      if (wear(m) > .3 && B.once('q')) B.say('The Assessor', 'I would point out that you are damaging your own property.'); return m.dead ? 'win' : '';
    },
    goal: B => `Take back the God-Eater. Items returned ${Object.keys(B.back).length}/4`, marks: B => [B.boss],
  }
];
// An enemy in gold that wears one thing the player gave up.
function buyer(B, id, x, y, k) {
  const T = TAKE[k], m = B.post(id, x, y, { pal: GOLD, name: 'The buyer' }); if (T.w) { const lo = stock(id); lo.items[T.w[0]] = T.w[1].map((q, i) => ({ id: q, g: i + 1 })); const n = new Mech(CHASSIS[id], lo, 1, m.x, m.y, GOLD, B.cfg.mission.foe); n.name = m.name; B.mechs.splice(B.mechs.indexOf(m), 1, n); B.brain(n, B.cfg.mission.foe); n.ai.goal = [n.x, n.y]; T.sold?.(n); return n; }
  T.sold?.(m); return m;
}
// Settlement: a gun shot off the God-Eater goes to the player's machine, with shells for it.
function regain(B, id, n) { const m = B.me, D = ITEMS[id]; for (let i = 0; i < n; i++) { const at = m.w[i % m.w.length], mt = { ...at.m, d: D, it: { id, g: 3 } }; m.w.push({ m: mt, i: m.w.length, d: { ...D, heat: D.heat * .5 }, comp: at.comp, g: 3, cd: .5, beam: 0, kick: 0, on: true }); } if (D.au) { m.ammo[D.type] = m.ammoX[D.type] = Math.max(m.ammoX[D.type], D.au * 14); } for (const c of COMPS) m.arn[c] = Math.min(m.arx[c], m.arn[c] + m.arx[c] * .35); }
PROPS.desk = { w: 34, d: 18, h: 22, hp: 1e9, hard: 9, rub: 'wood', draw() { G.box(0, 0, 11, 32, 16, 2, MAT.wood); for (const x of [-13, 13]) for (const y of [-5, 5]) G.box(x, y, 0, 3, 3, 11, MAT.wood); G.box(-3, 1, 13, 8, 5, .6, MAT.bone); G.box(8, 0, 13, 6, 5, 3, MAT.gRed); G.tube([-12, 0, 13], [-12, 0, 18], .9, .9, MAT.brass, 5); G.tube([-12, 0, 18], [-12, 0, 23], 4.4, 2.4, MAT.gAmber, 7); } };
const DEBT_ENDS = [
  ['Paid', c => true, 'Pay what is left and walk away.', 'You leave on foot and owe nothing. Nobody in this war has done that before. At the first bend you look back, and the Assessor is holding up the lamp, so that you can see the road.', ''],
  ['Collect', c => true, 'Take the desk, the lamp and the list.', 'The chair is comfortable. The list is long, and somebody has kept it beautifully. The first name on it is a new pilot, with a fine new mech and a pen in one hand. "Sign here," you say. "And here."', ''],
  ['Default', c => !c.gave.includes('wren'), 'Burn the ledger, for everyone in it.', 'It burns for most of the night. Wren reads the names out as they go. Everyone on the list is free, and everyone on the list knows where you live, and by morning there is a queue outside with soup.', 'Only if Old Wren never paid for you.']
];
// Every battle of Debt: the gold paint, what is gone, and enemies that bought the map.
function dbSetup(B) {
  const m = B.me, G = B.gone = Object.fromEntries(B.cfg.gone.map(k => [k, 1])); m.pal = GOLD; if (G.arm && m.ch.id === 'godeater') m.arn.LA = m.str.LA = 0; if (G.eye) m.st.sens *= .5; if (m.ch.id === 'godeater') for (const k of B.cfg.gone) TAKE[k].set?.(m);
}
function dbTick(B) { document.body.classList.toggle('grey', !!B.gone.colour); if (!!B.hushed !== !!B.gone.sound) B.ui.hush?.(B.hushed = !!B.gone.sound); if (B.gone.radio) { for (const q of B.comms) if (q.who === 'Quill') B.comms = B.comms.filter(z => z.who !== 'Quill'); if (B.cfg.no > 6 && B.cfg.no < 9 && B.t > 30 && B.once('fake')) { B.comms.push({ who: 'Quill?', s: 'All clear. Please stand still.', t: 0 }); B.wave(['jackal'], 440, B.me, { dir: Math.PI, wear: 0 }); } }
  for (const e of B.mechs) if (e.mendy && !e.dead) for (const c of COMPS) if (e.str[c] > 0) e.arn[c] = Math.min(e.arx[c], e.arn[c] + e.arx[c] * .006 / 60);
  if ((B.gone.map && B.cfg.no > 1 || B.gone.sound) && B.cfg.no !== 5 && B.cfg.no !== 6 && B.cfg.no !== 7) for (const e of B.mechs) if (e.side && !e.dead && e.ai) e.ai.goal = [B.me.x, B.me.y]; }
