// Cold Steel: campaign. Vagrant chassis (npc: never sold, never in random rosters) and scripted missions.
[
  C('stray', 'Stray', 'L', 25, 118, 0, { spd: .05 }, 'Three owners, two of them alive. Half its frame is empty, so there is room for whatever you drag home.',
    { RA: 'BE', LA: 'E', LT: 'M', RT: 'E' }, { RA: ['stub'], LA: ['cut'] }, { legs: 'bird', hull: 'cage', w: 23, l: 15, h: 10, hip: 15, head: 'visor', x: [] }),
  C('tatters', 'Tatters', 'L', 20, 104, 0, {}, '', { RA: 'B', CT: 'E' }, { RA: ['stub'], CT: ['cut'] }, { legs: 'bird', hull: 'bubble', w: 22, l: 14, h: 10, hip: 16, head: 'cowl', x: [], rag: 1 }),
  C('crutch', 'Crutch', 'L', 30, 88, 0, {}, '', { RA: 'E', RT: 'M', LA: 'B' }, { RA: ['las'], RT: ['rkt'], LA: ['stub'] }, { legs: 'man', hull: 'cage', w: 27, l: 15, h: 13, hip: 15, head: 'helm', x: [], rag: 1 }),
  C('lungwagon', 'Lungwagon', 'M', 40, 64, 0, {}, '', { RA: 'E', LA: 'E', CT: 'B' }, { RA: ['flame'], LA: ['flame'], CT: ['stub'] }, { legs: 'quad', hull: 'boiler', w: 31, l: 22, h: 14, hip: 14, head: 'visor', x: [], rag: 1 }),
  C('gutterking', 'Gutterking', 'M', 50, 66, 0, {}, '', { RA: 'B', LA: 'X', RT: 'M' }, { RA: ['scat'], LA: ['saw'], RT: ['srm'] }, { legs: 'man', hull: 'ape', w: 36, l: 19, h: 18, hip: 18, head: 'skull', x: ['banner'], rag: 1 }),
  C('crawler', 'Salvage crawler', 'H', 60, 50, 0, {}, '', {}, {}, { legs: 'quad', hull: 'lorry', w: 40, l: 34, h: 15, hip: 15, head: 'visor', x: [] }),
].forEach(c => { CHASSIS[c.id] = c; if (c.id === 'stray') c.camp = c.bare = true; else c.npc = true; });
// Ground units (unit: men, tank or skim). They have a hull (CT), a turret (RT) and tracks or fans (LL, RL); squads are all CT.
const U = (id, name, cls, tons, spd, unit, arm, w, look) => { const c = C(id, name, cls, tons, spd, 0, {}, '', {}, w, { legs: unit === 'skim' ? 'hover' : unit, unit, x: [], ...look }); c.unit = unit; c.arm = arm; c.npc = true; CHASSIS[id] = c; };
U('rifles', 'Rifle squad', 'L', 2, 46, 'men', { CT: 30 }, { CT: ['smalls'] }, { w: 22, l: 20, h: 6, hip: 5, r: 10 });
U('rockets', 'Rocket team', 'L', 2, 42, 'men', { CT: 24 }, { CT: ['tubes'] }, { w: 22, l: 20, h: 6, hip: 5, r: 10, tube: 1 });
U('whippet', 'Whippet tank', 'L', 22, 74, 'tank', { CT: 80, RT: 50, LL: 38, RL: 38 }, { RT: ['ac2'] }, { w: 25, l: 30, h: 8, hip: 5, r: 13 });
U('anvil', 'Anvil tank', 'M', 48, 44, 'tank', { CT: 170, RT: 110, LL: 75, RL: 75 }, { RT: ['ac10'], CT: ['stub'] }, { w: 36, l: 42, h: 11, hip: 7, r: 18 });
U('gull', 'Gull hovercraft', 'L', 14, 150, 'skim', { CT: 48, RT: 32, LL: 24, RL: 24 }, { RT: ['rkt'], CT: ['stub'] }, { w: 24, l: 30, h: 8, hip: 5, r: 12 });
U('skitters', 'Skitters', 'L', 2, 128, 'men', { CT: 32 }, { CT: ['spit'] }, { w: 22, l: 20, h: 5, hip: 5, r: 10, bot: 'skitter' });
U('lancers', 'Lancers', 'L', 4, 76, 'men', { CT: 52 }, { CT: ['lance'] }, { w: 24, l: 22, h: 9, hip: 6, r: 11, bot: 'lancer' });
U('breakers', 'Breakers', 'L', 9, 54, 'men', { CT: 105 }, { CT: ['maul2'] }, { w: 28, l: 24, h: 10, hip: 6, r: 13, bot: 'breaker' });
U('burrs', 'Burrs', 'L', 2, 150, 'men', { CT: 26 }, {}, { w: 22, l: 20, h: 5, hip: 4, r: 10, bot: 'burr' });
U('menders', 'Menders', 'L', 3, 100, 'men', { CT: 36 }, {}, { w: 22, l: 20, h: 6, hip: 6, r: 10, bot: 'mender' });
for (const [id, n, w, arm, spd] of [['dgun', 'Gun drone', 'dgunw', 40, 118], ['dflame', 'Flamer drone', 'dflamew', 52, 124], ['dweld', 'Engineer drone', '', 50, 104], ['dshield', 'Shield drone', '', 75, 112], ['dspot', 'Spotter drone', '', 34, 132]]) {
  U(id, n, 'L', 2, spd, 'men', { CT: arm }, w ? { CT: [w] } : {}, { w: 24, l: 22, h: 6, hip: 15, r: 9, legs: 'hover', bot: id }); Object.assign(CHASSIS[id], { size: 1, fly: true, drone: true });
}
CHASSIS.burrs.size = 5; CHASSIS.menders.size = 3; CHASSIS.lancers.size = 4; CHASSIS.breakers.size = 2;
const UNITS = { men: { CT: 'Squad' }, tank: { CT: 'Hull', RT: 'Turret', LL: 'Left track', RL: 'Right track' }, skim: { CT: 'Hull', RT: 'Gun mount', LL: 'Left fan', RL: 'Right fan' } };
const TIPS = { men: 'Men on foot. Big shells waste themselves on one at a time. Your feet do not.', tank: 'A tank. Thick in front, thin behind. Walk around it, or break a track and leave it sitting.', skim: 'Hovercraft. Quick, thin, and they cannot stop in a hurry. Lead your shots.' };
const RAG = { ...DIFF.easy, dmg: .36, arm: .55 };
const RAG_PAL = [['#6b4a34', '#7d7a5c', 'gAmber'], ['#4f5148', '#8a5a30', 'gAmber'], ['#5d5548', '#6e2f28', 'gGreen']].map(p => palOf(...p));

// Proper soldiers, for the later contracts.
const crew = (dmg, arm) => ({ ...DIFF.medium, dmg, arm });
const PREMISE = 'Castellan Orsk Vane ruled the Ninth Foundry until his own officers shot him at supper. Now his army lies rusting where it stood, and Marshal Ketter Drume wants the pieces. Drume pays by the ton, asks no questions, and has never once learned a mercenary\'s name.';
// setup places things; tick runs every step and returns 'win' or 'loss' to end; goal is the HUD line; marks are pointed at.
const MISSIONS = [
  {
    title: 'Carrion Work', tips: ['men', 'tank'], biome: 'city', pay: 70000,
    brief: 'Vane\'s household guard died in the streets below his keep. Quill, Drume\'s dispatcher, has marked three wrecks. Strip them before anyone else does. Expect people in the ruins, some on foot.',
    after: 'The vagrants were Vane\'s own crews: turned out unpaid after the coup, living in machines nobody else would climb into. Drume calls them vermin. Quill does not call them anything.',
    setup(B) { B.hulk('templar', 470, 420); B.hulk('jackal', 760, 860); B.hulk('mortis', 1080, 520); B.say('Quill', '{n}, is it? Three wrecks on your map. Stand beside each one and strip it.'); },
    tick(B) {
      const n = B.wrecks.filter(w => w.hulk && w.done).length;
      if (n >= 1 && B.once('a')) { B.say('Vagrant', 'That one is ours. We bled in it.'); B.say('Quill', 'Vagrants. Those machines should not be walking. Shoot the parts still attached.'); B.wave(['tatters', 'rifles', 'rifles'], 420); }
      if (n >= 2 && B.once('b')) { B.say('Vagrant', 'Take the legs! Leave the cockpit, I want the seat!'); B.wave(['crutch', 'whippet', 'rifles', 'rockets'], 440); }
      return n >= 3 && B.cue.b && !B.foes() ? 'win' : '';
    },
    goal: B => { const n = B.wrecks.filter(w => w.hulk && w.done).length; return n < 3 ? `Strip wrecks ${n}/3` : 'Destroy the vagrants'; }, marks: B => B.wrecks.filter(w => w.hulk && !w.done),
  },
  {
    title: 'The Toll Road', tips: ['skim'], biome: 'forest', weather: 'gale', pay: 100000,
    brief: 'Drume\'s crawler is hauling your finds east through the pines. It is slow, unarmed and worth more than you are. Walk it across. Raiders on hovercraft work that road. It stops when threatened or when you wander off.',
    after: 'The last Crutch never fired. Its pilot, Old Wren, opened the hatch with both hands up and asked if Drume was hiring. "Captain Sorrel led the coup," Wren said. "I would like to be there when it goes badly."',
    setup(B) { B.van = B.join('crawler', 0, 190, B.me.y + 70, { pal: ALLY_PAL[0], hp: 1.3 }); B.van.ai.passive = true; B.guard = B.join('rifles', 0, 150, B.me.y + 120, { pal: ALLY_PAL[1], name: 'Drume guard', hp: 1.6 }); B.say('Crawler', 'Crawler to escort. Drume spared six rifles. Stay close and I keep rolling.'); },
    tick(B) {
      const v = B.van, m = B.me, near = B.mechs.some(e => e.side && !e.dead && Math.hypot(e.x - v.x, e.y - v.y) < 230), far = Math.hypot(m.x - v.x, m.y - v.y) > 330; if (v.dead) return 'loss'; if (!B.guard.dead) B.guard.ai.goal = Math.hypot(v.x - B.guard.x, v.y - B.guard.y) > 60 ? [v.x - 30, v.y + 34] : null;
      v.ai.goal = near || far ? null : [MAPW - 110, MAPH / 2]; if (far && !near && B.once('far')) B.say('Crawler', 'You are out of sight, {n}. I am not moving alone.');
      if (v.x > 430 && B.once('a')) { B.say('Vagrant', 'Toll road, friend. The toll is the crawler.'); B.wave(['tatters', 'rifles', 'rockets'], 380, v); }
      if (v.x > 860 && B.once('b')) { B.say('Crawler', 'Smoke in the trees. They are burning the road! And something is humming.'); B.wave(['gull', 'gull', 'lungwagon'], 360, v); }
      if (v.x > 1230 && B.once('c')) { B.say('Gutterking', 'I wore a crown of this wood when Vane still breathed. Kneel.'); B.wave(['gutterking', 'rifles', 'rockets'], 330, v); }
      return v.x > MAPW - 170 && B.cue.c && !B.foes() ? 'win' : '';
    },
    goal: B => B.foes() ? 'Protect the crawler' : 'Escort the crawler east', marks: B => [B.van],
  },
  {
    title: 'Sorrel\'s Picket', biome: 'beach', pay: 160000, gift: 'templar',
    brief: 'Captain Sorrel, who fired the first shot at supper, holds the shore with three relay masts. A tank and rifle squads guard them. Bring the masts down and the garrison goes deaf. Sorrel will come to see who did it. Old Wren walks with you.',
    after: 'Sorrel\'s Templar goes back to Drume\'s yard on the crawler, and comes out again with your name on the hull. The Marshal finally learned it. Quill says that is not good news.',
    setup(B) { B.masts = [[720, 330], [1120, 720], [1430, 380]].map(([x, y]) => B.erect('dish', x, y, 110)); B.wren = B.join('crutch', 0, 150, B.me.y - 90, { pal: RAG_PAL[1], name: 'Old Wren', hp: 1.5 }); B.join('tatters', 1, 760, 420, { wear: 1 }); B.join('rifles', 1, 690, 390); B.join('anvil', 1, 1150, 620, { hp: .8, pal: ENEMY_PAL[1] }); B.join('rifles', 1, 1390, 440); B.join('rockets', 1, 1460, 440); B.say('Old Wren', 'Three masts, {n}. The crews guarding them are only hungry. Sorrel is not.'); },
    tick(B) {
      const n = B.masts.filter(o => o.hp <= 0).length; if (!B.wren.dead) B.wren.ai.goal = Math.hypot(B.me.x - B.wren.x, B.me.y - B.wren.y) > 110 ? [B.me.x, B.me.y] : null;
      if (n >= 2 && B.once('a')) { B.say('Sorrel', 'Someone is cutting my wires. Send the Gulls.'); B.wave(['gull', 'gull', 'rockets'], 420); }
      if (n >= 3 && B.once('b')) { B.say('Sorrel', 'A stray and a beggar. Vane at least sent soldiers.'); B.say('Old Wren', 'That is the Captain. Take the arms off first.'); B.boss = B.join('templar', 1, Math.min(MAPW - 80, B.me.x + 460), B.me.y, { name: 'Capt. Sorrel', hp: .6, pal: ENEMY_PAL[1], diff: { ...DIFF.easy, dmg: .42, trig: .7 } }); B.wave(['whippet', 'rifles'], 440); }
      return B.boss?.dead && !B.foes() ? 'win' : '';
    },
    goal: B => { const n = B.masts.filter(o => o.hp <= 0).length; return n < 3 ? `Destroy relay masts ${n}/3` : 'Kill Captain Sorrel'; }, marks: B => B.boss && !B.boss.dead ? [B.boss] : B.masts.filter(o => o.hp > 0),
  },
  {
    title: 'The Long Night', foe: crew(.75, .9), biome: 'arctic', weather: 'snow', pay: 200000,
    brief: 'Vane kept something under the ice and died before saying what. Drume\'s crawler has a drill on it now. The officers who shot Vane want the hole too. Hold them off until the drill is through. If the crawler dies, so does the contract.',
    after: 'The drill broke into a room with no doors. Drume had the floor cut out whole and hauled away under canvas. Quill asked what was on the manifest. Drume said, "Livestock."',
    setup(B) { B.wv = 0; B.gap = 10; B.van = B.join('crawler', 0, 640, MAPH / 2, { pal: ALLY_PAL[0], hp: 2, name: 'Drill crawler' }); B.van.ai.passive = true; B.guard = B.join('rockets', 0, 600, MAPH / 2 + 80, { pal: ALLY_PAL[1], name: 'Drume guard', hp: 1.6 }); B.guard.ai.goal = [600, MAPH / 2 + 80]; B.say('Crawler', 'Drill is turning. It is loud, {n}. Everything for ten miles knows where we are.'); },
    tick(B) {
      if (B.van.dead) return 'loss'; const W = [[['rifles', 'whippet'], 0, 'Lights to the east.'], [['gull', 'gull', 'rockets'], -Math.PI / 2, 'North side! They came over the ice!'], [['lungwagon', 'crutch', 'crutch', 'rifles'], Math.PI / 2, 'South now. How many officers did Vane have?'], [['anvil', 'whippet', 'rockets'], 0, 'Drill is nearly through. That is armour in the east. Last push!']];
      if (B.wv && B.foes() && B.t - B.wvT < 50) return ''; if ((B.gap -= 1 / 60) > 0) return ''; if (B.wv >= W.length) return B.foes() ? '' : 'win';
      const [ids, dir, line] = W[B.wv++]; B.gap = B.wv < W.length ? 7 : 1; B.wvT = B.t; B.say('Crawler', line); B.wave(ids, 430, B.van, { dir, wear: B.wv === 3 }); return '';
    },
    goal: B => B.wv ? `Guard the drill, attack ${B.wv}/4` : 'Reach the drill crawler', marks: B => [B.van],
  },
  {
    title: 'Blind Country', foe: crew(.42, .62), biome: 'forest', pay: 240000, gift: 'bastion',
    brief: 'General Ashlock, last of the coup officers, has three Anvil tanks dug in under the pines and every road ranged. Quill has rough bearings and nothing better. Find the guns in the fog. A scry array or a rifle scope would not be wasted.',
    after: 'Ashlock talked before the end. Vane was not shot over pay. Vane was shot for wanting to put the thing under the ice back. The Bastion is yours; the Marshal insists, and did not ask what Ashlock said.',
    setup(B) { B.guns_ = [[760, 300], [1010, 1060], [1460, 560]].map(([x, y]) => { x += $rand(-60, 60); y += $rand(-60, 60); const g = B.post('anvil', x, y, { pal: ENEMY_PAL[2] }); B.post('rifles', x + 40, y + 60, { pal: ENEMY_PAL[2] }); g.guess = { x: x + $rand(-110, 110), y: y + $rand(-110, 110) }; return g; }); B.say('Quill', 'The marks are guesses, {n}. Each gun is somewhere close to one. They only see as far as you do.'); },
    tick(B) {
      const n = B.guns_.filter(g => g.dead).length;
      if (n >= 1 && B.once('a')) { B.say('Ashlock', 'One gun silent. Send the skimmers to where it stopped talking.'); B.wave(['gull', 'gull'], 420, B.me, { wear: 0 }); }
      if (n >= 2 && B.once('b')) { B.say('Ashlock', 'Whose colours are those? Drume\'s? Then you do not know what you dug up.'); B.wave(['whippet', 'rockets'], 420, B.me, { wear: 0 }); }
      if (n >= 3 && B.once('c')) { B.say('Ashlock', 'Then I will explain it to you in person.'); B.boss = B.join('bastion', 1, B.me.x > MAPW / 2 ? B.me.x - 440 : B.me.x + 440, B.me.y, { name: 'Gen. Ashlock', hp: .6, pal: ENEMY_PAL[2], diff: { ...DIFF.easy, dmg: .4, trig: .7 } }); }
      return B.boss?.dead && !B.foes() ? 'win' : '';
    },
    goal: B => { const n = B.guns_.filter(g => g.dead).length; return n < 3 ? `Find and destroy the guns ${n}/3` : B.boss?.dead ? 'Destroy the stragglers' : 'Kill General Ashlock'; }, marks: B => B.boss ? (B.boss.dead ? [] : [B.boss]) : B.guns_.filter(g => !g.dead).map(g => g.met ? g : g.guess),
  },
  {
    title: 'Livestock', foe: crew(.5, .8), biome: 'city', weather: 'acid', pay: 300000,
    brief: 'Drume fed it scrap to see what it would do. It ate the Ninth Foundry and started building. Three of the works are nurseries now, and they send out drones as long as they stand. Burn them, then kill the mother. Drume wants her intact. Quill would like you to be clumsy.',
    after: 'She folded up like a hand. By morning Drume\'s people had the pieces crated and numbered. Quill counted the crates, counted the people who knew about them, and sent you a message with no words in it: only a map, and a way out.',
    setup(B) { B.nests = [[620, 330], [980, 1010], [1350, 330]].map(([x, y]) => B.erect('works', x, y, 170, 62)); B.boss = B.post('matriarch', 1180, 690, { name: 'The Mother', hp: 1, pal: palOf('#3d2f45', '#a83a30', 'gVio'), diff: crew(.44, .85) }); B.nestT = 12; B.say('Quill', 'Three nurseries, {n}. They feed her and they mend her. Shooting her is wasted while they stand.'); },
    tick(B) {
      const up = B.nests.filter(o => o.hp > 0), n = 3 - up.length, Q = B.boss; Q.gain = [6, 4.5, 3, 2][n]; if (n < 3 && !Q.dead) for (const c of COMPS) if (Q.str[c] > 0) { const h = up.length * .025 / 60; Q.str[c] = Math.min(Q.stx[c], Q.str[c] + Q.stx[c] * h); Q.arn[c] = Math.min(Q.arx[c], Q.arn[c] + Q.arx[c] * h); }
      if (!Q.dead && up.length && (B.nestT -= 1 / 60) < 0) { B.nestT = 17; if (B.brood(Q).length < ALLOY.squads) { const o = up.reduce((a, b) => Math.hypot(a.x - B.me.x, a.y - B.me.y) < Math.hypot(b.x - B.me.x, b.y - B.me.y) ? a : b), e = B.join(n ? pick(['skitters', 'lancers']) : 'skitters', 1, o.x, o.y + 76, { pal: Q.pal, diff: Q.ai.d }); e.owner = Q; e.met = true; e.ai.order = B.me; e.ai.seen = [B.me.x, B.me.y]; if (B.once('hatch')) B.say('Quill', 'It is hatching. Small ones die underfoot. Do not let them crowd you.'); } }
      if (n >= 1 && B.once('a')) B.say('The Mother', 'Hungry. Hungry. Who is that, walking in the pantry?');
      if (n >= 3 && B.once('b')) { Q.ai.goal = null; B.say('The Mother', 'Vane was kinder. Vane only locked the door.'); }
      return Q.dead ? 'win' : '';
    },
    goal: B => { const n = B.nests.filter(o => o.hp <= 0).length; return n < 3 ? `Burn the nurseries ${n}/3` : 'Kill the Mother'; }, marks: B => { const a = B.nests.filter(o => o.hp > 0); return a.length ? a : [B.boss]; },
  },
  {
    title: 'Paid in Full', foe: crew(.85, .95), biome: 'beach', pay: 500000, gift: 'cathedral',
    brief: 'Marshal Drume has invited you to the landing yard to settle accounts. Quill says the accounts are you. Old Wren and what is left of the vagrants are already on the beach. They would like a word with the Marshal too.',
    after: 'Drume\'s Cathedral burned until the tide put it out. The vagrants have the yard now, and the crawler, and a seat at a table for once. Quill read your contract aloud, struck out the name at the top and asked who it should say instead. Nobody has ever learned your name so quickly.',
    setup(B) { const y = B.me.y; B.pals = [B.join('crutch', 0, 160, y - 90, { pal: RAG_PAL[1], name: 'Old Wren', hp: 1.6 }), B.join('tatters', 0, 90, y + 90, { pal: RAG_PAL[0], hp: 1.4 }), B.join('rockets', 0, 190, y + 70, { pal: RAG_PAL[0], hp: 1.4, name: 'Vagrants' })]; B.gap = 9; B.say('Old Wren', 'Forty years I took orders on this beach. Lead on, {n}.'); B.say('Drume', 'Ah. The mercenary. {n}, is it? I did take the trouble to learn it.'); },
    tick(B) {
      B.pals.forEach((m, i) => { if (!m.dead) m.ai.goal = Math.hypot(B.me.x - m.x, B.me.y - m.y) > 110 ? [B.me.x - 40, B.me.y + (i - 1) * 50] : null; }); B.gap -= 1 / 60; const O = { wear: 0, pal: ENEMY_PAL[0] };
      if (B.gap < 0 && B.once('a')) { B.say('Drume', 'Consider this your severance.'); B.wave(['whippet', 'whippet', 'rifles', 'rockets'], 420, B.me, O); }
      if (B.cue.a && !B.foes() && B.once('b')) { B.say('Quill', 'Gulls off the water, and the Marshal\'s house guard behind them.'); B.wave(['gull', 'gull', 'jackal', 'anvil'], 430, B.me, O); }
      if (B.cue.b && !B.foes() && B.once('c')) { B.say('Drume', 'I built this province out of better people than you.'); B.say('Old Wren', 'That is a Cathedral. Slow to turn. Get behind it and stay there.'); B.boss = B.join('cathedral', 1, B.me.x > MAPW / 2 ? B.me.x - 470 : B.me.x + 470, Math.min(B.me.y, 800), { name: 'Marshal Drume', hp: 1, pal: palOf('#2c2a30', '#b8923c', 'gRed'), diff: crew(.55, .9) }); B.wave(['rifles'], 430, B.me, O); }
      return B.boss?.dead && !B.foes() ? 'win' : '';
    },
    goal: B => B.cue.c ? (B.boss.dead ? 'Finish the house guard' : 'Kill Marshal Drume') : B.cue.a ? 'Break Drume\'s ambush' : 'Meet the Marshal', marks: B => B.boss && !B.boss.dead ? [B.boss] : [],
  },
  {
    title: 'One Crate Short', foe: crew(.5, .65), biome: 'waste', pay: 350000,
    brief: 'Quill counted the crates from the Foundry again, and one is missing. Major Hesk, Drume\'s old quartermaster, is selling it across the Red Waste in a line of five haulers. Nobody knows which one carries it, so stop them all. If two get past you to the west, the crate is gone.',
    after: 'It was in the fourth hauler, and it was open. The scratches were on the inside. Quill read the buyer\'s name off the manifest twice before saying it aloud: Orsk Vane. Vane has been dead since the supper.',
    setup(B) { B.wv = 0; B.gap = 5; B.lost = 0; B.trucks = []; B.say('Quill', 'Five haulers, {n}, coming from the east one at a time. Stay near the middle and cut them off.'); },
    tick(B) {
      const W = [[.42, ['rifles']], [.62, ['whippet']], [.32, ['gull', 'rockets']], [.66, ['anvil']], [.48, ['jackal', 'rifles']]];
      if (B.wv && !B.foes()) B.gap = Math.min(B.gap, 3); if (B.wv < 5 && (B.gap -= 1 / 60) < 0) {
        const [f, ids] = W[B.wv++], y = MAPH * f, v = B.join('crawler', 1, MAPW - 70, y, { pal: ENEMY_PAL[2], name: 'Hauler ' + B.wv, hp: .5 }); B.gap = 30; v.cargo = true; v.st.speed *= .5; v.ai.passive = true; v.ai.goal = [70, y]; B.trucks.push(v);
        ids.forEach((id, i) => B.join(id, 1, MAPW - 130, y + (i ? 60 : -60), { pal: ENEMY_PAL[2] })); B.toast('Hauler ' + B.wv + ' on the road', '#e8553a'); Snd.play('warn'); if (B.wv === 4) B.say('Hesk', 'That one, {n}, you do not want to stop. Ask me how I know.');
      }
      for (const v of B.trucks) if (!v.dead && !v.gone && v.x < 150) { v.gone = true; B.mechs = B.mechs.filter(m => m !== v); B.lost++; B.toast('A hauler got through', '#e8553a'); if (B.lost < 2) B.say('Quill', 'One is through. We can lose one. We cannot lose two.'); }
      return B.lost > 1 ? 'loss' : B.wv > 4 && !B.foes() ? 'win' : '';
    },
    goal: B => { const n = B.trucks.filter(v => v.dead).length; return B.wv > 4 && n + B.lost > 4 ? 'Destroy the escort' : `Stop the haulers ${n}/5` + (B.lost ? ', 1 lost' : ''); }, marks: B => B.trucks.filter(v => !v.dead && !v.gone).sort((a, b) => a.x - b.x),
  },
  {
    title: 'Dead Air', foe: crew(.5, .75), biome: 'mire', pay: 400000, gift: 'watcher',
    brief: 'The buyer\'s orders went out through three old vox masts in the Mire, and the masts are still repeating them. Stand beside each one while Quill copies the signal. The murk cuts down what you can see, and the things living in it can hear the masts too. Then get out to the east.',
    after: 'It is Vane\'s voice, on every mast, saying one sentence: "I am not finished." The Long Watcher was kneeling at the edge of the bog with its hatch open and the seat dry. It is yours if you do not ask who was praying.',
    setup(B) { B.masts = [[560, 960], [930, 330], [1330, 900]].map(([x, y]) => Object.assign(B.erect('dish', x, y, 1e9), { sig: 0 })); B.out = { x: MAPW - 110, y: MAPH / 2 }; B.say('Quill', 'Stand close to a mast and stay there, {n}. I need eight seconds on each. I am sorry about the noise.'); },
    tick(B) {
      B.masts.forEach((o, i) => {
        if (o.sig >= 8 || Math.hypot(o.x - B.me.x, o.y - B.me.y) > 105) return; o.sig += 1 / 60;
        if (B.once('m' + i)) { const k = B.masts.filter((q, j) => B.cue['m' + j]).length; B.say(k === 1 ? 'Quill' : 'The mast', ['Copying. Something in the water just turned around.', 'I am not finished. I am not finished.', '{n}. I am not finished, {n}.'][k - 1]); B.wave([['skitters', 'skitters'], ['skitters', 'lancers', 'skitters'], ['lancers', 'breakers', 'skitters']][k - 1], 330, B.me, { dir: Math.random() * TAU, wear: 0, pal: palOf('#3d4a35', '#8a6f86', 'gGreen') }); }
        if (o.sig >= 8) B.toast('Signal copied', '#8fd05a');
      });
      if (B.masts.every(o => o.sig >= 8) && B.once('out')) { B.say('Quill', 'That is all of it. Go east, {n}. Do not stop to look at what is behind you.'); const x = B.me.x > 700 ? B.me.x - 420 : B.me.x + 420; B.boss = B.join('brood', 1, x, B.me.y, { name: 'The Listener', hp: .7, pal: palOf('#3d4a35', '#8a6f86', 'gGreen'), diff: crew(.5, .75) }); }
      return B.cue.out && Math.hypot(B.out.x - B.me.x, B.out.y - B.me.y) < 130 ? 'win' : '';
    },
    goal: B => { const n = B.masts.filter(o => o.sig >= 8).length, c = B.masts.find(o => o.sig < 8 && Math.hypot(o.x - B.me.x, o.y - B.me.y) <= 105); return n > 2 ? 'Get out to the east' : c ? `Copying ${c.sig / 8 * 100 | 0}%` : `Copy the masts ${n}/3`; }, marks: B => B.cue.out ? [B.out] : B.masts.filter(o => o.sig < 8),
  },
  {
    title: 'Grave Goods', foe: crew(.85, .92), biome: 'necro', weather: 'storm', pay: 450000, gift: 'revenant',
    brief: 'Vane was buried in the Ninth\'s necropolis with his machines around him. Something has been teaching them to stand up. Old Wren\'s sappers need time to wire the vault. Hold the ground around it until they are done, then deal with whatever comes out.',
    after: 'It had Vane\'s rank plates and Vane\'s voice and no cockpit. Where a pilot should sit there was a nest, still warm. Old Wren saluted it anyway. The signal has not stopped. It has only moved, to the caldera in the south.',
    setup(B) { const x = MAPW / 2 + 40, y = MAPH / 2 - 20; B.vault = B.erect('crypt', x, y, 1e9, 60); B.fuse = 0; B.wv = 0; B.wren = B.join('crutch', 0, x - 70, y + 70, { pal: RAG_PAL[1], name: 'Old Wren', hp: 2 }); B.wren.ai.goal = [x - 70, y + 70]; B.join('rifles', 0, x + 60, y + 66, { pal: RAG_PAL[0], name: 'Sappers', hp: 2 }).ai.goal = [x + 60, y + 66]; B.say('Old Wren', 'We start when you get here, {n}. My people will not dig in this place alone.'); },
    tick(B) {
      const near = Math.hypot(B.vault.x - B.me.x, B.vault.y - B.me.y) < 340, W = [['tatters', 'crutch'], ['jackal', 'tatters'], ['penitent', 'crutch'], ['jackal', 'lungwagon'], ['templar', 'tatters']], P = palOf('#4a4a44', '#6f7a5a', 'gGreen');
      if (B.fuse < 95) {
        if (near) { B.fuse += 1 / 60; if (B.once('go')) B.say('Old Wren', 'Digging. Vane taught me never to turn my back on a grave. Watch ours.'); } else if (B.cue.go && B.once('far')) B.say('Old Wren', 'We stop when we cannot see you, {n}. Come back.');
        if (B.wv < W.length && B.fuse > 4 + B.wv * 18) { const ids = W[B.wv++]; if (B.wv === 1) B.say('Quill', 'The ground is moving. Those are ours. Those were ours.'); B.wave(ids, 300, B.vault, { dir: Math.random() * TAU, pal: P }); B.mechs.slice(-ids.length).forEach(m => { B.burst(m.x, m.y, 26, '#5e5862', 80, 90, 4); }); }
      } else if (B.once('v')) { B.vault.hp = 1; B.hurt(B.vault, 9); B.boom(B.vault.x, B.vault.y, 40); B.boss = B.join('revenant', 1, B.vault.x, B.vault.y, { name: 'Castellan Vane', hp: 1.3, pal: P, diff: crew(1, 1.1) }); B.say('Vane', 'Supper is not finished. Sit down.'); B.say('Old Wren', 'I buried that man. I buried that man myself.'); }
      return B.boss?.dead && !B.foes() ? 'win' : '';
    },
    goal: B => B.boss ? (B.boss.dead ? 'Put the rest back down' : 'Kill Castellan Vane') : !B.cue.go ? 'Reach the vault' : Math.hypot(B.vault.x - B.me.x, B.vault.y - B.me.y) < 340 ? `Hold the vault, ${Math.ceil(95 - B.fuse)}s` : 'Return to the vault', marks: B => B.boss ? (B.boss.dead ? [] : [B.boss]) : [B.vault],
  },
  {
    title: 'The Door', foe: crew(.52, .76), biome: 'caldera', pay: 1000000, gift: 'monolith',
    brief: 'The Mother was only the first thing through. What has been calling since the drill broke the ice stands in the caldera, and Vane died to keep it shut in. Two of its children hold the rim. Kill them and it will come down to you. Everyone who still answers Quill is walking with you. Keep your feet out of the lava.',
    after: 'It fell slowly, like a door closing, and the signal stopped in the middle of a word. The vagrants cheered. Quill did not, having listened for a week, and says it was nearly at the end of the sentence. The slab is yours now. Try not to open it.',
    setup(B) { const y = B.me.y; B.pals = [B.join('gravemaker', 0, 170, y - 100, { pal: RAG_PAL[1], name: 'Old Wren' }), B.join('anvil', 0, 90, y + 110, { pal: ALLY_PAL[0], name: 'Yard guard', hp: 1.3 }), B.join('rockets', 0, 200, y + 90, { pal: RAG_PAL[0], name: 'Vagrants', hp: 1.6 })]; const P = B.pale = palOf('#2f2a3a', '#a89a78', 'gVio'); B.kids = [B.post('watcher', 860, 380, { name: 'The Tall Child', hp: 1.2, pal: P }), B.post('brood', 1180, 940, { name: 'The Loud Child', pal: P })]; B.say('Old Wren', 'Drume would have sold tickets. Lead on, {n}.'); },
    tick(B) {
      B.pals.forEach((m, i) => { if (!m.dead) m.ai.goal = Math.hypot(B.me.x - m.x, B.me.y - m.y) > 130 ? [B.me.x - 50, B.me.y + (i - 1) * 60] : null; }); const n = B.kids.filter(k => k.dead).length, O = { wear: 0, pal: B.pale };
      if (n >= 1 && B.once('a')) { B.say('The Door', 'You are standing in the hinge.'); B.wave(['skitters', 'lancers'], 380, B.me, O); }
      if (n >= 2 && B.once('b')) { B.say('Quill', 'It is moving. {n}, it is the size of the chapel and it is walking.'); B.boss = B.join('monolith', 1, B.me.x > MAPW / 2 ? B.me.x - 460 : B.me.x + 460, B.me.y, { name: 'The Door', hp: 1, pal: B.pale, diff: crew(.52, .92) }); B.full = B.boss.arn.CT + B.boss.str.CT; }
      if (B.boss && B.boss.arn.CT + B.boss.str.CT < B.full * .5 && B.once('c')) { B.say('The Door', 'Open. Open. Vane, tell them to open.'); B.wave(['mote', 'breakers'], 380, B.me, O); }
      return B.boss?.dead && !B.foes() ? 'win' : '';
    },
    goal: B => B.boss ? (B.boss.dead ? 'Finish what is left' : 'Close the Door') : `Kill the children ${B.kids.filter(k => k.dead).length}/2`, marks: B => B.boss ? (B.boss.dead ? [] : [B.boss]) : B.kids.filter(k => !k.dead),
  },
  {
    title: 'Fallen Stock', foe: crew(.48, .65), biome: 'waste', weather: 'meteor', pay: 600000, gift: 'skulk',
    brief: 'The sky over the Red Waste has been falling for three nights, and Quill no longer thinks it is weather. Some of the rocks land softly. Five are due tonight. Whatever is inside takes under half a minute to climb out, so be there first. Mind the other rocks.',
    after: 'Four of them died in the shell. The fifth crawled out, walked round you once and lay down at your feet with its blind head on the sand. Quill asks what you intend to feed it. Drume asks what you intend to charge for it.',
    setup(B) { B.pods = []; B.fell = 0; B.gap = 3; B.say('Quill', 'Five soft landings, {n}. I will mark each one as it drops. Break them before they open.'); },
    tick(B) {
      if (B.fell < 5 && (B.gap -= 1 / 60) < 0) { const [x, y] = [[620, 560], [900, 960], [1180, 460], [760, 300], [1000, 700]][B.fell++]; B.gap = 26; B.sky.push({ x, y, t: 1.3, k: 'rock' }); B.pods.push({ x, y, t: 1.4 }); B.toast('Landing ' + B.fell + ' of 5', '#ff9a40'); }
      for (const q of B.pods) if (!q.o) { if ((q.t -= 1 / 60) < 0) { q.o = B.erect('pod', q.x, q.y, 95); q.t = 26; if (B.fell % 2 === 0) { B.wave(['skulk'], 300, q, { wear: 0, dir: Math.random() * TAU, pal: palOf('#5a4a4e', '#b9a88a', 'gRed') }); if (B.once('e')) B.say('Quill', 'One is out already. It must have landed before we were counting.'); } } }
        else if (!q.open && q.o.hp > 0 && (q.t -= 1 / 60) < 0) { q.open = true; B.hurt(q.o, 999); B.join('skulk', 1, q.x, q.y, { pal: palOf('#5a4a4e', '#b9a88a', 'gRed') }); B.toast('A pod has opened', '#e8553a'); Snd.play('warn'); if (B.once('h')) B.say('Quill', 'It has no eyes. It is looking at you anyway.'); }
      return B.fell > 4 && B.pods.every(q => q.o && q.o.hp <= 0) && !B.foes() ? 'win' : '';
    },
    goal: B => { const n = B.pods.filter(q => q.o?.hp <= 0).length, a = B.pods.filter(q => q.o && q.o.hp > 0); return n > 4 ? 'Hunt the hatchlings' : `Break the pods ${n}/5` + (a.length ? `, opens in ${Math.ceil(Math.min(...a.map(q => q.t)))}s` : ''); }, marks: B => B.pods.filter(q => q.o && q.o.hp > 0).map(q => q.o),
  },
  {
    title: 'Blood on Snow', foe: crew(.38, .55), biome: 'arctic', weather: 'snow', pay: 650000,
    brief: 'Something is taking the drill crews at the northern ice, one a night, and always the last man in the line. Old Wren calls it the Shepherd. It will not die where you first hurt it. It runs to a den, closes its wounds and calls its young. Follow the blood before the blizzard covers it.',
    after: 'There were nineteen helmets in the last den, polished and set in a row by size. The Shepherd was not eating the crews. It was counting them. Old Wren wants to know what counts in twenties.',
    setup(B) { B.dens = [[800, 420], [1330, 980], [560, 1060]]; B.den = 0; B.boss = B.post('flenser', ...B.dens[0], { name: 'The Shepherd', hp: 1, pal: palOf('#59626c', '#c8bfae', 'gRed'), diff: crew(.42, .66) }); B.say('Old Wren', 'It hunts like a man who used to herd, {n}. Keep your back to something.'); },
    tick(B) {
      const Q = B.boss, A = Q.ai, hp = COMPS.reduce((n, c) => n + Q.arn[c] + Q.str[c], 0), max = B.max ||= hp;
      if (!Q.dead && !B.run && B.den < 2 && hp < max * [.72, .5][B.den]) { B.run = true; B.den++; B.spd = Q.st.speed; Q.st.speed *= 1.45; A.path = []; A.think = 0; B.say(...(B.den === 1 ? ['Quill', 'It is running. It bleeds green on white, {n}. Follow it.'] : ['Old Wren', 'Again. It is taking you round in a circle. That is what they do with sheep.'])); }
      if (B.run && !Q.dead) { const [x, y] = B.dens[B.den]; A.passive = true; A.tgt = null; A.goal = [x, y]; Q.cutT = B.t; if ((B.drip = (B.drip || 0) - 1 / 60) < 0) { B.drip = .12; B.gx.fillStyle = '#7fae3a'; B.gx.fillRect(Q.x + $rand(-5, 5) | 0, Q.y + $rand(-4, 4) | 0, 3, 2); } if (Math.hypot(Q.x - x, Q.y - y) < 60) { B.run = false; A.passive = false; Q.st.speed = B.spd; B.heal(Q, max * .06); Q.ai.goal = [x, y]; for (let i = 0; i < B.den; i++) B.join('skulk', 1, x + 60 - i * 120, y + 50, { pal: Q.pal, hp: .55 }); } }
      return Q.dead && !B.foes() ? 'win' : '';
    },
    goal: B => B.boss.dead ? 'Kill its young' : B.run ? 'Follow the blood' : 'Kill the Shepherd', marks: B => B.boss.dead ? [] : [B.boss],
  },
  {
    title: 'The Last Boats', foe: crew(.62, .62), biome: 'beach', weather: 'gale', pay: 700000, gift: 'roc',
    brief: 'The coast towns are leaving. Three ferries are loading in the surf, and big shapes have been circling above the wind since noon. Keep the ferries afloat until everyone is aboard. They can lose one boat. The gale throws missiles and shells sideways, so aim upwind or use beams.',
    after: 'Two thousand people went out on the tide, singing something slow so as not to look up. One of the birds had come down whole. It follows your crawler now, always at the same distance, like a mourner who does not know the family.',
    setup(B) { const y = B.me.y + 130; B.load = 0; B.wv = 0; B.boats = [0, 1, 2].map(i => { const v = B.join('crawler', 0, 300 + i * 150, y + (i % 2) * 50, { pal: RAG_PAL[i], name: 'Ferry ' + (i + 1), hp: 1.7 }); v.ai.passive = true; v.ai.goal = [v.x, v.y]; return v; }); B.say('Quill', 'A hundred seconds to load, {n}. The birds go for whatever is slowest.'); },
    tick(B) {
      const W = [['roc'], ['roc', 'skulk'], ['roc', 'roc']]; B.load += 1 / 60; if (B.wv < 3 && B.load > 5 + B.wv * 32) { B.wave(W[B.wv++], 380, B.boats[1], { wear: 0, dir: -Math.PI / 2, pal: palOf('#4a4650', '#a89a86', 'gAmber') }); if (B.wv === 2) B.say('Ferry 2', 'They are not hungry. They are waiting for us to be dead. There is a difference.'); if (B.wv === 3) B.say('Quill', 'Two more, high up, {n}. Last ones I can see. I cannot see far.'); }
      const lost = B.boats.filter(v => v.dead).length; if (lost && B.once('l')) B.say('Quill', 'One ferry gone. We cannot lose another.'); if (B.load > 100 && B.once('done')) B.say('Ferry 2', 'All aboard. Get those things off us and we can go.');
      return lost > 1 ? 'loss' : B.load > 100 && !B.foes() ? 'win' : '';
    },
    goal: B => { const n = B.boats.filter(v => v.dead).length; return (B.load < 100 ? `Guard the ferries, ${Math.ceil(100 - B.load)}s` : 'Clear the sky') + (n ? ', 1 lost' : ''); }, marks: B => B.mechs.some(m => m.side && !m.dead && m.vis) ? [] : B.boats.filter(v => !v.dead).slice(0, 1),
  },
  {
    title: 'The Tenant', foe: crew(.4, .6), biome: 'city', weather: 'acid', pay: 800000,
    brief: 'Vane\'s old city has one resident left. It moved into the drains, then the cellars, and now the acid rain has flushed it into the street. It eats wrecks and grows. Four are lying in its way: strip them before it reaches them, or it gets the metal. The rain will take half your armour if you are slow.',
    after: 'When the last of it stopped moving there were forty radios inside, all switched on, all tuned to you. Quill has heard the recording. It is the end of the Door\'s sentence. It says: "I am not finished keeping them out."',
    setup(B) { [[640, 420], [860, 900], [1120, 520], [1300, 1000]].forEach(([x, y], i) => B.hulk(['templar', 'harrow', 'mortis', 'bastion'][i], x, y)); B.food = B.wrecks.filter(w => w.hulk); B.pal2 = palOf('#5a6a48', '#9a7a86', 'gGreen'); B.boss = B.join('glut', 1, 1480, 680, { name: 'The Tenant', hp: 1, pal: B.pal2, diff: crew(.36, .72) }); B.eaten = 0; B.say('Quill', 'It is coming up the main street, {n}. It has a door knocker stuck in it.'); },
    tick(B) {
      const Q = B.boss, left = B.food.filter(w => !w.done && B.wrecks.includes(w));
      if (!Q.dead) { const w = left.sort((a, b) => Math.hypot(a.x - Q.x, a.y - Q.y) - Math.hypot(b.x - Q.x, b.y - Q.y))[0]; Q.ai.goal = w ? [w.x, w.y] : null; if (w && Math.hypot(w.x - Q.x, w.y - Q.y) < 55) { B.wrecks = B.wrecks.filter(q => q !== w); B.eaten++; B.heal(Q, 150); B.gore(w.x, w.y, 22); B.float(Q.x, Q.y - Q.hgt, 'Fed', '#8fd05a'); B.toast('The Tenant has eaten a wreck', '#e8553a'); } }
      else if (B.once('split')) { B.say('Quill', 'It is not dying, it is dividing. {n}, there are two of it.'); B.half = [-1, 1].map(s => B.join('glut', 1, Q.x + s * 50, Q.y, { name: s < 0 ? 'Tenant, left half' : 'Tenant, right half', hp: .3 + B.eaten * .07, pal: B.pal2, diff: crew(.32, .5) })); }
      return B.half && !B.foes() ? 'win' : '';
    },
    goal: B => B.half ? 'Kill both halves' : `Kill the Tenant` + (B.eaten ? `, fed ${B.eaten}` : ''), marks: B => B.half ? [] : [B.boss, ...B.food.filter(w => !w.done && B.wrecks.includes(w))],
  },
  {
    title: 'Under the Wind', foe: crew(.24, .4), biome: 'waste', weather: 'sand', pay: 900000,
    brief: 'If the Door was keeping them out, someone should find out how many there are. The road to the answer crosses the Red Waste in a sandstorm, and something forty metres long lives under it. It dives and comes up beneath whatever it hears. When the ground rings, do not be standing on it.',
    after: 'Each segment had a brand on it, and every brand was a year. It had been here longer than the Foundry, longer than the city. They did not come through the Door. They were here first, and someone shut them outside.',
    setup(B) { B.boss = B.join('pede', 1, 1050, 640, { name: 'The Long One', hp: 1.2, pal: palOf('#8a5a3c', '#d0b088', 'gRed'), diff: crew(.42, .85) }); B.max = COMPS.reduce((n, c) => n + B.boss.arn[c] + B.boss.str[c], 0); B.up = 9; B.under = 0; B.say('Quill', 'I have it on the ground microphones, {n}. It sounds like a train that is looking for you.'); },
    tick(B) {
      const Q = B.boss, W = B.sky; if (Q.dead) return B.foes() ? '' : 'win';
      if (!B.under) { if ((B.up -= 1 / 60) < 0) { B.under = 5.2; B.gx.fillStyle = '#0d070840'; Q.vis = false; Q.buried = true; B.mechs = B.mechs.filter(m => m !== Q); if (B.me.tgt === Q) B.me.tgt = null; B.burst(Q.x, Q.y, 40, '#c08a58', 120, 100, 4); Snd.play('crash', B.vol(Q)); if (B.once('dive')) B.say('Quill', 'It has gone under. Move. It aims for where you stand still.'); } }
      else {
        B.under -= 1 / 60; const d = Math.hypot(B.me.x - Q.x, B.me.y - Q.y) || 1; if (B.under > 1.3) { const s = Math.min(d, 190 / 60); Q.x += (B.me.x - Q.x) / d * s; Q.y += (B.me.y - Q.y) / d * s; if (Math.random() < .5) B.dust(Q.x + $rand(-14, 14), Q.y + $rand(-10, 10)); B.gx.fillStyle = '#0d070810'; B.gx.fillRect(Q.x - 9 | 0, Q.y - 5 | 0, 18, 10); }
        else if (!B.ring) { B.ring = true; W.push({ x: Q.x, y: Q.y, t: 1.3, k: 'maw' }); }
        if (B.under <= 0) { B.under = 0; B.ring = false; B.up = $rand(11, 15); Q.x = clamp(Q.x, 60, MAPW - 60); Q.y = clamp(Q.y, 80, MAPH - 60); B.clearAt(Q.x, Q.y, 34); Q.v = 0; Q.buried = false; Q.ai.path = []; Q.ai.think = 0; B.mechs.push(Q); }
      }
      if (COMPS.reduce((n, c) => n + Q.arn[c] + Q.str[c], 0) < B.max * .6 && !B.under && B.once('kids')) { B.say('Quill', 'Smaller ones, on the surface. They follow it like gulls behind a plough.'); B.wave(['skulk', 'skulk'], 330, B.me, { wear: 0, pal: Q.pal }); }
      return '';
    },
    goal: B => B.boss.dead ? 'Clear the rest' : B.under ? 'It is beneath you. Move' : 'Kill the Long One', marks: B => B.boss.dead ? [] : [B.boss],
  },
  {
    title: 'The Hunger', foe: crew(.4, .55), biome: 'forest', weather: 'ember', pay: 1500000, gift: 'urmaw',
    brief: 'The first of them never left. It lies in the burning woods south of the Foundry, asleep, with three roots feeding it. Every other one you have met was going home to it. Drume wants it for the price of a planet. Quill has set fire to the forest. Kill the roots, then the mouth. Fire hurts them more than shells do.',
    after: 'It opened its mouth at the end and there was nothing behind the teeth but a very old cockpit, a very old seat and a contract with a blank where a name should go. Quill burned Drume\'s letters. Old Wren closed the hatch. The signal is quiet. Somewhere out past the ice, something counts to twenty and starts again.',
    setup(B) {
      const y = B.me.y, P = B.pal2 = palOf('#6a2a2c', '#c0a27a', 'gAmber'); B.pals = [B.join('gravemaker', 0, 170, y - 100, { pal: RAG_PAL[1], name: 'Old Wren' }), B.join('anvil', 0, 90, y + 110, { pal: ALLY_PAL[0], name: 'Yard guard', hp: 1.3 })];
      B.roots = [[640, 340], [900, 1060], [1250, 330]].map(([x, y]) => B.erect('root', x, y, 210, 50)); B.post('flenser', 720, 400, { pal: P }); B.post('roc', 980, 1000, { pal: P }); B.post('skulk', 1180, 390, { pal: P }); B.post('skulk', 1310, 410, { pal: P });
      B.boss = B.post('urmaw', 1420, 760, { name: 'The Hunger', hp: 1, pal: P, diff: crew(.36, .66) }); B.boss.ai.passive = B.boss.asleep = true; B.say('Quill', 'Three roots, {n}. While one is drinking it cannot be killed and it will not wake. Both of those stop at the same time.');
    },
    tick(B) {
      B.pals.forEach((m, i) => { if (!m.dead) m.ai.goal = Math.hypot(B.me.x - m.x, B.me.y - m.y) > 130 ? [B.me.x - 50, B.me.y + (i * 2 - 1) * 60] : null; }); const Q = B.boss, n = B.roots.filter(o => o.hp <= 0).length; if (Q.dead) return B.foes() ? '' : 'win';
      if (n < 3) { for (const c of COMPS) { Q.arn[c] = Q.arx[c]; if (Q.str[c] > 0) Q.str[c] = Q.stx[c]; } } else if (B.once('wake')) { Q.ai.passive = Q.asleep = false; Q.ai.goal = null; Q.ai.order = B.me; B.max = COMPS.reduce((n, c) => n + Q.arn[c] + Q.str[c], 0); B.shake = 9; Snd.play('warn'); B.toast('It is awake', '#e8553a'); B.say('The Hunger', 'Eighteen. Nineteen.'); }
      if (n === 1 && B.once('a')) B.say('Old Wren', 'It twitched, {n}. The whole hill twitched.');
      if (B.cue.wake && COMPS.reduce((n, c) => n + Q.arn[c] + Q.str[c], 0) < B.max * .5 && B.once('b')) { B.say('The Hunger', 'Twenty.'); B.wave(['skulk', 'skulk'], 360, B.me, { wear: 0, pal: B.pal2 }); }
      return '';
    },
    goal: B => { const n = B.roots.filter(o => o.hp <= 0).length; return B.boss.dead ? 'Burn what is left' : n < 3 ? `Kill the roots ${n}/3` : 'Kill the Hunger'; }, marks: B => { const a = B.roots.filter(o => o.hp > 0); return a.length ? a : B.boss.dead ? [] : [B.boss]; },
  },
];

// Mission helpers on Battle.
Object.assign(Battle.prototype, {
  once(k) { return this.cue[k] ? false : this.cue[k] = true; },
  foes() { return this.mechs.some(m => (m.ctrl ? m.ctrl.side : m.side) && !m.dead); },
  say(who, s) { this.comms.push({ who, s: s.replace('{n}', this.cfg.pilot), t: 0 }); },
  clearAt(x, y, r) { for (const o of [...this.props]) if (!o.keep && (!o.p.solid || r > 25) && Math.abs(o.x - x) < o.w / 2 + r && Math.abs(o.y - y) < o.d / 2 + r) { this.idx(o, false); this.props.splice(this.props.indexOf(o), 1); o.hp = 0; } this.navDirty = true; },
  erect(k, x, y, hp, r = 34) { this.clearAt(x, y, r); const p = PROPS[k], o = { k, p, x, y, w: p.w, d: p.d, hp, v: 0, fire: 0 }; this.props.push(o); this.idx(o, true); return o; },
  hulk(id, x, y) { this.clearAt(x, y, 40); const e = new Mech(CHASSIS[id], stock(id), 1, x, y, ENEMY_PAL[0], null); e.leg = e.torso = Math.random() * TAU; e.str.LA = 0; const w = this.leaveWreck(e); w.hulk = true; if (!w.loot.length) { w.loot = ['las']; w.done = false; } },
  join(id, side, x, y, o = {}) {
    x = clamp(x, 60, MAPW - 60); y = clamp(y, 80, MAPH - 60); for (let i = 0; i < 40 && this.terr(x, y) === 'lava'; i++) { x = clamp(x + $rand(-50, 50), 60, MAPW - 60); y = clamp(y + $rand(-50, 50), 80, MAPH - 60); } this.clearAt(x, y, 30); const ch = CHASSIS[id], men = ch.unit === 'men', d = o.diff || (side ? this.cfg.mission.foe || RAG : DIFF.medium), m = new Mech(ch, stock(id), side, x, y, o.pal || pick(RAG_PAL), d); if (o.name) m.name = o.name;
    for (const c of COMPS) { const k = (o.hp || 1) * (o.wear ? $rand(.35, .8) : 1); m.arn[c] *= k; if (o.wear && !men) m.str[c] *= $rand(.65, 1); else if (k > 1) m.arx[c] *= k; }
    // Disrepair: a missing arm or shoulder, and a reactor that misfires.
    if (o.wear && !ch.unit) { const arm = pick(['LA', 'RA', '', '']); if (arm && m.w.some(w => w.comp !== arm)) m.str[arm] = m.arn[arm] = 0; if (Math.random() < .25) { const l = pick(['LL', 'RL']); m.str[l] = m.arn[l] = 0; } m.misfire = $rand(3, 8); }
    this.brain(m, d); this.mechs.push(m); return m;
  },
  // A unit that holds its ground: it fights what it sees, then goes back.
  post(id, x, y, o) { const m = this.join(id, 1, x, y, o); m.ai.goal = [m.x, m.y]; return m; },
  // Attackers arrive from around bearing dir (east by default). wear: 0 for proper soldiers instead of worn vagrant machines.
  wave(ids, r, at = this.me, { dir = 0, wear = 1, pal } = {}) { ids.forEach((id, i) => { let x, y, n = 0; do { const a = dir + $rand(-1.1, 1.1) + (n > 8 ? Math.PI : 0); x = at.x + Math.cos(a) * r; y = at.y + Math.sin(a) * r + i * 30; } while (n++ < 20 && (x < 60 || y < 80 || x > MAPW - 60 || y > MAPH - 60 || this.terr(x, y) === (this.cfg.biome === 'beach' ? 'water' : 'lava'))); this.join(id, 1, x, y, { wear, pal }); }); this.toast('Contacts inbound', '#e8553a'); Snd.play('warn'); },
  mission(dt) {
    for (const m of this.mechs) if (m.misfire && !m.dead && (m.misfire -= dt) < 0) { m.misfire = $rand(5, 10); m.v *= .2; m.tv = 0; this.burst(m.x, m.y, 9, '#f0c060', 70, 80, 16); this.smoke(m.x, m.y, m.hgt, 7); for (const w of m.w) w.cd = Math.max(w.cd, .8); }
    // A disarmed vagrant abandons the machine, which leaves a wreck to strip.
    for (const m of this.mechs) if (m.side && !m.dead && m.ch.npc && m.ch.ten !== 'caller' && !m.cargo && !m.owner && !m.w.some(w => m.str[w.comp] > 0 && !(w.d.au && m.ammo[w.d.type] < w.d.au))) { this.float(m.x, m.y - m.hgt - 12, m.ch.unit ? 'Crew bails out' : 'Pilot bails out', '#f0c876'); this.kill(m, null); }
    for (const m of this.mechs) if (m.side && m.met && !m.dead && m.ch.unit && this.cfg.mission.tips?.includes(m.ch.unit) && this.once('tip' + m.ch.unit)) this.say('Quill', TIPS[m.ch.unit]);
    const c = this.comms[0]; if (c && !c.t && !c.who.startsWith('The ')) Snd.play('radio'); if (c && (c.t += dt) > 2 + c.s.length * .05) this.comms.shift();
    if (this.psg) { this.rideTick(dt); if (this.psg.lost) return 'loss'; } if (this.gone) dbTick(this); if (this.rec) echoTick(this); const r = this.me.dead ? this.cfg.mission.fall?.(this) ?? 'loss' : this.cfg.mission.tick(this); return this.cfg.act == null ? r : Ops.after(this, r);
  },
  // Where to point the player: the objective, or the enemies left when only they remain.
  marks() { const a = this.cfg.mission.marks(this); return a.length || this.cfg.mission.unmarked ? a : this.mechs.filter(m => m.side && !m.dead); },
  pointAt(x, W, H, r, L) { const small = W < 250; for (const o of L) { const P = this.scr(o.x, o.y, 28), X = P[0] * r, Y = P[1] * r, b = clamp(Y, 74, H - 60), a = clamp(X, 12, W - (!small && !this.touch && b > H - 62 - this.me.w.length * 8 - 24 ? 132 : 12)); if (a !== X || b !== Y) { x.fillStyle = '#0d0708'; x.fillRect(a - 4 | 0, b - 4 | 0, 9, 9); x.fillStyle = '#f0c876'; x.fillRect(a - 3 | 0, b - 3 | 0, 7, 7); x.fillStyle = '#5e2a18'; x.fillRect(a - 1 | 0, b - 1 | 0, 3, 3); } if (this.t * 3 & 1 && !this.gone?.map) { x.fillStyle = '#f0c876'; x.fillRect(W - 79 + o.x / 24.9 | 0, 5 + o.y / 24.9 | 0, 3, 3); } } },
  missionHud(x, W, H, r) {
    const M = this.cfg.mission, small = W < 250; if (!this.over) text(x, M.goal(this), small ? W / 2 : 6, small ? 76 : 28, '#f0c876', small ? .5 : 0);
    // The record of an Inquest mission: green is true, bone still open, red can no longer be.
    if (!this.over && M.record) M.record.forEach(([s, f], i) => { const v = f(this), t = typeof s === 'function' ? s(this) : s, c = v > 0 ? '#a8f0c8' : v < 0 ? '#e8553a' : '#d8ccb0', Y = (small ? 86 : 38) + i * 9, X = small ? (W - textW(t)) / 2 | 0 : 13; x.fillStyle = c; x.fillRect(X - 7, Y + 1, 4, 4); if (!v) { x.fillStyle = '#0d0708'; x.fillRect(X - 6, Y + 2, 2, 2); } text(x, t, X, Y, c); });
    if (!this.over) this.pointAt(x, W, H, r, this.marks()); if (!this.over && this.sub) M.panel?.(this, x, W, H, small); // gauges of Sublet
    this.radio(x, W, H);
  },
  // Whoever is speaking, in a box at the lower edge.
  radio(x, W, H) {
    const M = this.cfg.mission, small = W < 250, c0 = this.comms[0], c = c0 && TEN_WHO.test(c0.who) ? { ...c0, s: rune(c0.s) } : c0 && this.sub && SUB_WHO.test(c0.who) ? { ...c0, s: subSay(c0.s, this.sub.know) } : c0; if (!c) return; const w = small ? W - 8 : Math.min(210, W - 200), L = ['']; for (const q of c.s.split(' ')) { const t = L.at(-1) ? L.at(-1) + ' ' + q : q; if (textW(t) > w - 14) L.push(q); else L[L.length - 1] = t; }
    const h = 19 + L.length * 8, X = small ? 4 : (this.touch ? W / 2 - w / 2 : 78) | 0, Y = small ? 120 + (M?.record ? M.record.length * 9 + 3 : 0) + (M?.rows?.(true, W) || 0) : H - h - 4; this.panel(x, X, Y, w, h); const F = faceOf(c.who); if (F && !this.gone) drawFace(x, small ? X + w - 28 : X + 4, small ? Y + h + 1 : Y - 25, F.f, { ...F, talk: c.t < c.s.length * .05 && this.t * 7 & 1 }); text(x, c.who, X + 7, Y + 6, '#f0c876'); L.forEach((l, i) => text(x, l, X + 7, Y + 15 + i * 8));
  },
});
