// Cold Steel: game data. Tune weapons, chassis, difficulty and biomes here.
const CLS = {
  L: { name: 'Light', i: 0, r: 11, torso: 3.3, turn: 4.2, acc: 150, guns: 1 },
  M: { name: 'Medium', i: 1, r: 14, torso: 2.4, turn: 2.9, acc: 95, guns: 1.15 },
  H: { name: 'Heavy', i: 2, r: 18, torso: 1.75, turn: 2.0, acc: 60, guns: 1.35 },
  S: { name: 'Super heavy', i: 3, r: 24, torso: 1.2, turn: 1.3, acc: 36, guns: 1.6 },
  A: { name: 'Experimental', i: 4 },
  N: { name: 'Xenoid', i: 5 },
};
// Experimental mechs vary in weight: ch.wc is the weight class that sets their handling and which human parts fit.
const WC = ch => ch.wc || ch.cls, fitsCls = (d, ch) => d.cls.includes(ch.cls) || d.cls.includes(WC(ch));
const COMPS = ['HD', 'CT', 'LT', 'RT', 'LA', 'RA', 'LL', 'RL'];
const COMP = {
  HD: { name: 'Head', slots: 1, arm: .05 }, CT: { name: 'Centre torso', slots: 4, arm: .24 },
  LT: { name: 'Left torso', slots: 8, arm: .155 }, RT: { name: 'Right torso', slots: 8, arm: .155 },
  LA: { name: 'Left arm', slots: 8, arm: .11 }, RA: { name: 'Right arm', slots: 8, arm: .11 },
  LL: { name: 'Left leg', slots: 2, arm: .13 }, RL: { name: 'Right leg', slots: 2, arm: .13 },
};
const TYPES = { B: 'Ballistic', E: 'Energy', M: 'Missile', X: 'Melee', Z: 'Xeno', N: 'Organic' };

// t tons, s slots, dmg per shot, cd seconds, heat per shot, rng pixels, v projectile speed,
// au ammo units per shot (a crate holds 160), cls classes that can mount it, g model size
const W = (id, name, type, kind, o) => ({ id, name, type, kind, weapon: true, n: 1, spread: 0, ...o });
const ITEMS = {};
[
  W('stub', 'Stubber', 'B', 'shot', { t: 1, s: 1, dmg: 1.1, cd: .1, heat: .06, rng: 180, v: 430, au: .25, spread: .05, cls: 'LMHS', g: 1, cost: 12, d: 'Rapid fire. Shreds exposed structure and light cover.' }),
  W('scat', 'Scattergun', 'B', 'shot', { t: 4, s: 2, dmg: 2.4, n: 8, cd: 1.6, heat: 1.2, rng: 150, v: 400, au: 4, spread: .22, cls: 'LMH', g: 2, cost: 45, d: 'Eight pellets. Brutal up close, useless beyond.' }),
  W('ac2', 'Light autocannon', 'B', 'shot', { t: 4, s: 2, dmg: 4, cd: .42, heat: .5, rng: 380, v: 580, au: 1.1, spread: .015, cls: 'LMH', g: 2, cost: 55, d: 'Long reach and steady fire.' }),
  W('ac5', 'Reaper autocannon', 'B', 'shot', { t: 8, s: 3, dmg: 9.5, cd: .85, heat: 1.2, rng: 340, v: 520, au: 2.4, spread: .015, cls: 'MHS', g: 3, cost: 95, d: 'The line-mech standard.' }),
  W('ac10', 'Breacher cannon', 'B', 'shot', { t: 12, s: 5, dmg: 21, cd: 1.7, heat: 3, rng: 300, v: 460, au: 5, cls: 'HS', g: 4, cost: 165, blast: 12, d: 'Cracks armour plate in single hits.' }),
  W('macro', 'Macro cannon', 'B', 'shot', { t: 16, s: 7, dmg: 44, cd: 3.4, heat: 7, rng: 240, v: 360, au: 10, cls: 'HS', g: 5, cost: 280, blast: 34, d: 'Demolishes buildings and whoever hid behind them.' }),
  W('rail', 'Rail lance', 'B', 'shot', { t: 14, s: 6, dmg: 33, cd: 3.4, heat: 1, rng: 520, v: 1150, au: 6, cls: 'MHS', g: 4, cost: 300, rail: true, d: 'Near-instant slug. Slow to charge again.' }),
  // Anti-materiel rifles: scope is the furthest zoom, am multiplies damage to structures and lets rounds punch through what they break.
  W('amr', 'Longshot rifle', 'B', 'shot', { t: 5, s: 3, dmg: 24, cd: 3.2, heat: 2, rng: 620, v: 1300, au: 5, cls: 'LM', g: 3, cost: 110, scope: 1.7, am: 3, d: 'Anti-materiel rifle. Push the reticle to the screen edge to scope out.' }),
  W('amr2', 'Breaker rifle', 'B', 'shot', { t: 10, s: 5, dmg: 38, cd: 3.9, heat: 3, rng: 760, v: 1400, au: 7, cls: 'MH', g: 4, cost: 240, scope: 2.1, am: 3, d: 'Anti-materiel rifle. Shoots through walls to reach the crew behind.' }),
  W('amr3', 'Judgement rifle', 'B', 'shot', { t: 17, s: 7, dmg: 62, cd: 4.8, heat: 5, rng: 900, v: 1500, au: 11, cls: 'HS', g: 5, cost: 420, scope: 2.5, am: 3, d: 'Anti-materiel rifle. One round, one street, no street.' }),
  W('cut', 'Las-cutter', 'E', 'beam', { t: 1, s: 1, dmg: 7, cd: 1.7, dur: .3, heat: 2, rng: 150, cls: 'LM', g: 1, cost: 18, c: '#ff5a3c', d: 'One ton of light. Fits anywhere.' }),
  W('needle', 'Needle laser', 'E', 'beam', { t: .5, s: 1, dmg: 5, cd: 1.5, dur: .3, heat: 1, rng: 230, cls: 'LMHSA', g: 1, cost: 10, c: '#c49cf0', d: 'Half a ton. Mostly for pointing at things.' }),
  W('las', 'Las-cannon', 'E', 'beam', { t: 2, s: 1, dmg: 12, cd: 2.5, dur: .45, heat: 4, rng: 250, cls: 'LMH', g: 2, cost: 40, c: '#ff5a3c', d: 'Hold the beam on one plate for full effect.' }),
  W('hlas', 'Heavy las-cannon', 'E', 'beam', { t: 5, s: 2, dmg: 21, cd: 3.1, dur: .6, heat: 7.5, rng: 390, cls: 'MHS', g: 3, cost: 110, c: '#ffb03c', d: 'Long beam, long range, long cooldown.' }),
  W('pulse', 'Pulse array', 'E', 'beam', { t: 3, s: 1, dmg: 9, cd: 1.3, dur: .18, heat: 3, rng: 180, cls: 'LMH', g: 2, cost: 75, c: '#8ae06a', d: 'Short burst that rewards snap shots.' }),
  W('plas', 'Plasma culverin', 'E', 'shot', { t: 7, s: 3, dmg: 18, cd: 2.2, heat: 8, rng: 300, v: 330, cls: 'MHS', g: 3, cost: 150, blast: 20, plasma: true, d: 'Burning bolt that splashes. Runs very hot.' }),
  W('arc', 'Arc projector', 'E', 'arc', { t: 6, s: 3, dmg: 13, cd: 2.4, heat: 7, rng: 260, cls: 'MHS', g: 3, cost: 160, ion: 9, d: 'Lightning. Dumps heat into the target.' }),
  W('fuse', 'Fusion lance', 'E', 'beam', { t: 9, s: 4, dmg: 46, cd: 3.8, dur: .35, heat: 13, rng: 115, cls: 'HS', g: 4, cost: 240, c: '#fff0b0', d: 'Turns a torso to slag at knife range.' }),
  W('flame', 'Pyre flamer', 'E', 'flame', { t: 2, s: 1, dmg: .75, cd: .07, heat: .3, rng: 95, v: 170, spread: .16, cls: 'LMHS', g: 2, cost: 35, ion: .35, d: 'Sets forests alight and overheats enemies.' }),
  W('rkt', 'Rocket pod', 'M', 'missile', { t: 2, s: 1, dmg: 5, n: 3, cd: 2.2, heat: 2, rng: 230, v: 330, au: 3, spread: .1, cls: 'LM', g: 1, cost: 28, blast: 10, d: 'Three unguided rockets.' }),
  W('srm', 'Swarm rack', 'M', 'missile', { t: 3, s: 2, dmg: 5, n: 5, cd: 2.6, heat: 3.2, rng: 200, v: 300, au: 5, spread: .16, turn: 1.2, cls: 'LMH', g: 2, cost: 60, blast: 10, d: 'Loose cluster with a weak seeker.' }),
  W('lrm', 'Hunter rack', 'M', 'missile', { t: 7, s: 3, dmg: 4, n: 10, cd: 4, heat: 5, rng: 470, v: 230, au: 8, spread: .5, turn: 2.6, cls: 'MHS', g: 3, cost: 130, blast: 9, loft: true, d: 'Ten seekers that arc over cover to your target.' }),
  W('doom', 'Doom rocket', 'M', 'missile', { t: 11, s: 5, dmg: 62, cd: 7, heat: 9, rng: 340, v: 170, au: 20, turn: .9, cls: 'HS', g: 4, cost: 320, blast: 52, d: 'One warhead. Clear the block.' }),
  W('saw', 'Chainblade', 'X', 'melee', { t: 3, s: 3, dmg: 15, cd: .75, heat: .5, rng: 24, cls: 'LM', g: 2, cost: 50, d: 'Tears whatever stands in front of you.' }),
  W('maul', 'Power maul', 'X', 'melee', { t: 7, s: 4, dmg: 38, cd: 1.6, heat: 2, rng: 30, cls: 'HS', g: 4, cost: 140, d: 'A bell-tower hammer. Levels walls.' }),
  // Infantry arms: carried by squads, never sold or salvaged (no class can fit them).
  W('smalls', 'Rifles', 'B', 'shot', { t: 0, s: 0, dmg: 1.8, cd: .32, heat: 0, rng: 165, v: 420, spread: .1, cls: '-', g: 1, cost: 0, d: '' }),
  W('tubes', 'Rocket tubes', 'M', 'missile', { t: 0, s: 0, dmg: 8, n: 2, cd: 4.2, heat: 0, rng: 215, v: 230, spread: .08, cls: '-', g: 1, cost: 0, blast: 10, d: '' }),
  // Siege weapons (siege: true) fire only from deployed outriggers. shell: lobbed over cover onto the reticle, not closer than min. pulse: a ring around the mech.
  W('howitz', 'Siege howitzer', 'B', 'shell', { t: 16, s: 6, dmg: 95, cd: 8, heat: 8, rng: 640, min: 130, v: 330, au: 12, cls: 'HSA', g: 5, cost: 420, blast: 44, scope: 2.4, siege: true, loft: true, d: 'Lobs a shell over anything onto your reticle.' }),
  W('bombard', 'Bombard rack', 'M', 'shell', { t: 10, s: 5, dmg: 26, n: 6, cd: 9, heat: 9, rng: 480, min: 110, v: 270, au: 14, cls: 'HSA', g: 4, cost: 300, blast: 26, scat: 44, scope: 1.8, siege: true, loft: true, d: 'Six heavy rockets walk across the target area.' }),
  W('quake', 'Shock pulse', 'E', 'pulse', { t: 8, s: 3, dmg: 110, cd: 14, heat: 16, rng: 130, cls: 'HSA', g: 4, cost: 340, siege: true, c: '#f0c060', d: 'Drives the outriggers into the ground. Everything hostile nearby comes apart.' }),
  W('starfall', 'Starfall', 'Z', 'shell', { t: 12, s: 5, dmg: 130, cd: 9.5, heat: 12, rng: 760, min: 140, v: 300, cls: 'A', g: 5, cost: 900, blast: 54, orb: '#b070f0', scope: 2.6, siege: true, loft: true, d: 'It does not fire anything. Something falls where you were looking.' }),
  W('nullbell', 'Null bell', 'Z', 'pulse', { t: 8, s: 3, dmg: 140, cd: 17, heat: 17, rng: 165, cls: 'A', g: 4, cost: 850, stun: 2, siege: true, c: '#b070f0', d: 'One note. Breaks what is near and locks the legs of what survives.' }),
  // Organs of the xenoids. leech: share of the damage that heals the biter.
  W('claws', 'Rending claws', 'N', 'melee', { t: 2, s: 2, dmg: 16, cd: .7, heat: .6, rng: 24, cls: 'N', g: 2, cost: 90, d: 'They were folded away until now.' }),
  W('tail', 'Spear tail', 'N', 'melee', { t: 3, s: 2, dmg: 34, cd: 2.2, heat: 1.5, rng: 50, cls: 'N', g: 3, cost: 160, d: 'Comes over the shoulder. Longer than it looks.' }),
  W('lash', 'Tendrils', 'N', 'melee', { t: 5, s: 3, dmg: 25, cd: 1.3, heat: 1.2, rng: 58, cls: 'N', g: 3, cost: 300, leech: .3, d: 'Reaches, takes hold, feeds. Heals 30% of the damage.' }),
  W('jaws', 'Crushing maw', 'N', 'melee', { t: 8, s: 4, dmg: 58, cd: 2.2, heat: 2.5, rng: 30, cls: 'N', g: 5, cost: 420, leech: .3, d: 'Eats plate like bread. Heals 30% of the damage.' }),
  W('gland', 'Acid gland', 'N', 'shot', { t: 2, s: 2, dmg: 9, cd: 1.6, heat: 1.6, rng: 230, v: 250, cls: 'N', g: 3, cost: 220, blast: 12, orb: '#b8d83a', acid: 5, d: 'Spits blood that is not meant to leave the body.' }),
  W('quills', 'Bone quills', 'N', 'shot', { t: 3, s: 2, dmg: 5, n: 5, cd: 1.4, heat: 1.4, rng: 270, v: 520, spread: .13, bone: true, cls: 'N', g: 2, cost: 190, d: 'A fan of barbs. They grow back.' }),
  W('shriek', 'Shriek', 'N', 'pulse', { t: 3, s: 2, dmg: 26, cd: 10, heat: 5, rng: 120, cls: 'N', g: 3, cost: 320, stun: 1.2, c: '#e8dcc0', d: 'Everything near it stops walking and remembers something.' }),
  W('bile', 'Bile mortar', 'N', 'shell', { t: 10, s: 5, dmg: 46, cd: 5.5, heat: 5, rng: 390, min: 100, v: 260, cls: 'N', g: 4, cost: 480, blast: 34, orb: '#b8d83a', acid: 5, loft: true, d: 'Heaves digestive fluid over whatever is in the way.' }),
  W('dorsal', 'Dorsal cannon', 'N', 'shot', { t: 10, s: 5, dmg: 46, cd: 3.4, heat: 6, rng: 340, v: 400, cls: 'N', g: 5, cost: 520, blast: 26, orb: '#e8c878', top: true, d: 'Grew out of the back, breech first. It loads itself with whatever was eaten last.' }),
  W('sting', 'Stinging veil', 'N', 'arc', { t: 3, s: 3, dmg: 11, cd: 1.9, heat: 3, rng: 175, cls: 'N', g: 3, cost: 300, ion: 7, d: 'A thread too thin to see, and then a very bright one. Dumps heat into the target.' }),
  W('pincer', 'Siege pincer', 'N', 'melee', { t: 7, s: 4, dmg: 46, cd: 2, heat: 2, rng: 36, cls: 'N', g: 5, cost: 360, d: 'Made for opening shells. Yours will do.' }),
  W('relic', 'Borrowed gun', 'N', 'shot', { t: 5, s: 3, dmg: 13, cd: 1.1, heat: 1.6, rng: 300, v: 560, cls: 'N', g: 3, cost: 260, d: 'It came with the hull. Nobody knows what it is fed with now.' }),
  W('probe', 'Proboscis', 'N', 'shot', { t: 4, s: 3, dmg: 27, cd: 3.4, heat: 3.6, rng: 430, v: 900, cls: 'N', g: 3, cost: 380, bone: true, d: 'Throws its own tip a very long way, then grows another.' }),
  // Arms of the Matriarch's squads.
  W('spit', 'Spitters', 'B', 'shot', { t: 0, s: 0, dmg: 2.3, cd: .25, heat: 0, rng: 110, v: 400, spread: .12, cls: '-', g: 1, cost: 0, d: '' }),
  W('dgunw', 'Drone autogun', 'B', 'shot', { t: 0, s: 0, dmg: 3.2, cd: .3, heat: 0, rng: 190, v: 520, spread: .06, cls: '-', g: 1, cost: 0, d: '' }),
  W('dflamew', 'Drone flamer', 'E', 'flame', { t: 0, s: 0, dmg: .8, cd: .07, heat: 0, rng: 85, v: 170, spread: .16, cls: '-', g: 1, cost: 0, ion: .35, d: '' }),
  W('lance', 'Shard lances', 'B', 'shot', { t: 0, s: 0, dmg: 9.5, cd: 1, heat: 0, rng: 240, v: 700, rail: true, c: '#c49cf0', cls: '-', g: 2, cost: 0, d: '' }),
  W('maul2', 'Siege throwers', 'B', 'shot', { t: 0, s: 0, dmg: 42, cd: 2.8, heat: 0, rng: 230, v: 260, orb: '#f0a030', blast: 18, cls: '-', g: 3, cost: 0, d: '' }),
  // Xeno weapons: experimental mechs only. acid is damage per second, stun is seconds with the legs locked.
  W('blob', 'Corrosive spitter', 'Z', 'shot', { t: 3, s: 2, dmg: 10, cd: 1.4, heat: 3, rng: 250, v: 250, cls: 'A', g: 3, cost: 380, blast: 16, orb: '#9ad83a', acid: 6, d: 'Lobs a blob that eats plate for four seconds and leaves a burning pool.' }),
  W('ion', 'Ion cannon', 'Z', 'shot', { t: 5, s: 3, dmg: 18, cd: 4.6, heat: 7, rng: 320, v: 430, cls: 'A', g: 4, cost: 520, orb: '#58b6e8', stun: 2.2, ion: 5, d: 'Locks the target\'s legs for 2.2 seconds. Its guns still work.' }),
  W('shard', 'Seeker shards', 'Z', 'missile', { t: 5, s: 2, dmg: 3.8, n: 7, cd: 2.8, heat: 5, rng: 300, v: 260, spread: .7, turn: 4.2, cls: 'A', g: 2, cost: 420, c: '#c49cf0', d: 'Living needles that hunt around corners. No ammunition needed.' }),
  W('ray', 'Unmaking ray', 'Z', 'beam', { t: 14, s: 5, dmg: 74, cd: 5.5, dur: .9, heat: 17, rng: 270, cls: 'A', g: 5, cost: 900, c: '#a070e0', d: 'Whatever it touches is briefly not there.' }),
].forEach(i => ITEMS[i.id] = i);
[
  { id: 'hs', name: 'Heat sink', t: 1, s: 1, cost: 8, cls: 'LMHS', diss: .5, cap: 2, d: 'Cooling +0.5/s, capacity +2.' },
  { id: 'dhs', name: 'Cryo sink', t: 1, s: 2, cost: 30, cls: 'LMHS', diss: 1, cap: 3, d: 'Cooling +1/s, capacity +3. Bulky.' },
  { id: 'ammoB', name: 'Shell crate', t: 1, s: 1, cost: 5, cls: 'LMHS', ammo: 'B', d: '160 units of ballistic ammunition. Explodes if its section is destroyed.' },
  { id: 'ammoM', name: 'Missile crate', t: 1, s: 1, cost: 6, cls: 'LMHS', ammo: 'M', d: '160 units of missile ammunition. Explodes if its section is destroyed.' },
  { id: 'heB', name: 'High-explosive shells', t: 1, s: 1, cost: 25, cls: 'LMHS', ammo: 'B', load: 'he', d: 'Every round bursts and catches whoever stands close. Double damage to structures, 10% less on the hit itself.' },
  { id: 'apB', name: 'Piercing shells', t: 1, s: 1, cost: 45, cls: 'LMHS', ammo: 'B', load: 'ap', d: 'Half the damage goes straight through the plate. Never glances off, ignores a tank\'s thick front. Poor against structures.' },
  { id: 'inB', name: 'Incendiary shells', t: 1, s: 1, cost: 30, cls: 'LMHS', ammo: 'B', load: 'inc', d: 'Heats the target and keeps burning for 30% more damage. Sets fires. Xenoids take half as much again. 20% less on the hit itself.' },
  { id: 'hvB', name: 'High-velocity shells', t: 1, s: 1, cost: 35, cls: 'LMHS', ammo: 'B', load: 'long', d: 'Range +25%, faster rounds, and half as many misses. 5% less damage.' },
  { id: 'heM', name: 'High-explosive warheads', t: 1, s: 1, cost: 30, cls: 'LMHS', ammo: 'M', load: 'he', d: 'Much wider blasts. Double damage to structures, 10% less on the hit itself.' },
  { id: 'apM', name: 'Piercing warheads', t: 1, s: 1, cost: 50, cls: 'LMHS', ammo: 'M', load: 'ap', d: 'Half the damage goes straight through the plate. Never glances off, ignores a tank\'s thick front. Poor against structures.' },
  { id: 'inM', name: 'Incendiary warheads', t: 1, s: 1, cost: 35, cls: 'LMHS', ammo: 'M', load: 'inc', d: 'Heats the target and keeps burning for 30% more damage. Sets fires. Xenoids take half as much again. 20% less on the hit itself.' },
  { id: 'hvM', name: 'Hunter warheads', t: 1, s: 1, cost: 40, cls: 'LMHS', ammo: 'M', load: 'long', d: 'Range +25%, faster, sharper turns, and half as many misses. 5% less damage.' },
  { id: 'servoL', name: 'Light turret servo', t: 1, s: 1, cost: 60, cls: 'LM', torso: .2, max: 1, d: 'Guns track 20% faster.' },
  { id: 'servoH', name: 'Heavy turret servo', t: 3, s: 2, cost: 140, cls: 'HS', torso: .25, max: 1, d: 'Guns track 25% faster.' },
  { id: 'actu', name: 'Leg actuators', t: 2, s: 1, cost: 70, cls: 'LMHS', legs: .2, only: 'LL RL', max: 2, d: 'Turn and accelerate 20% faster. Legs only.' },
  { id: 'scry', name: 'Scry array', t: 1, s: 1, cost: 80, cls: 'LMHS', rng: .1, sens: .25, max: 1, d: 'Sensor range +25%, weapon range +10%.' },
  { id: 'relic', name: 'Machine-saint relic', t: 1, s: 1, cost: 220, cls: 'LMHS', dmg: .08, max: 1, d: 'All weapon damage +8%. Nobody knows why.' },
  { id: 'mend', name: 'Field repair rig', t: 5, s: 3, cost: 900, cls: 'LMHS', mend: .3, every: 25, max: 1, d: 'Works by itself: every 25 s it restores 30% of your most damaged section. Cannot regrow a lost one. Stops if the section holding it is destroyed.' },
  { id: 'veil', name: 'Veil screen', t: 3, s: 2, cost: 650, cls: 'LM', max: 1, shield: 50, wait: 6, rate: 10, d: 'Force shield, takes 50 damage before your plate does. Six seconds without a hit and it recharges, 10 a second. If it collapses, it needs 12 seconds first. One shield per mech.' },
  { id: 'aegis', name: 'Aegis screen', t: 5, s: 3, cost: 1300, cls: 'HS', max: 1, shield: 130, wait: 6, rate: 22, d: 'Force shield, takes 130 damage before your plate does. Six seconds without a hit and it recharges, 22 a second. If it collapses, it needs 12 seconds first. One shield per mech.' },
  { id: 'glass', name: 'Glass halo', t: 2, s: 2, cost: 420, cls: 'LM', max: 1, shield: 80, burst: 24, br: 80, d: 'Force shield, takes 80 damage and never recharges. When it is used up it shatters: up to 24 damage to every enemy within 80 m. One shield per mech.' },
  { id: 'jets', name: 'Jump jets', t: 3, s: 2, cost: 800, cls: 'LMHS', max: 1, gad: 'jets', d: 'Gadget (G): leap 85 to 150 m the way you walk, over walls, wrecks and trenches, light mechs the furthest. Hurts whoever you land on. Ready again after 9 seconds. One gadget per mech.' },
  { id: 'decoy', name: 'Paper double', t: 2, s: 1, cost: 600, cls: 'LMHS', max: 1, gad: 'decoy', d: 'Gadget (G): sends a picture of your mech walking ahead for 7 seconds. Enemies shoot at it until it falls apart. Ready again after 45 seconds. One gadget per mech.' },
  { id: 'jammer', name: 'Static choir', t: 2, s: 2, cost: 700, cls: 'LMHS', max: 1, gad: 'jammer', d: 'Gadget (G): for 6 seconds enemies only see you from half the distance, and their missiles stop turning after you. Ready again after 38 seconds. One gadget per mech.' },
  { id: 'mines', name: 'Mine rack', t: 2, s: 1, cost: 500, cls: 'LMHS', max: 1, gad: 'mines', d: 'Gadget (G): drops a mine behind you, six per battle. 38 damage to whoever steps on it, and to everyone close by. One gadget per mech.' },
  { id: 'key', name: 'Second Key', t: 1, s: 1, cost: 600, cls: 'LMHS', max: 1, gad: 'key', d: 'Gadget (G), for a Tenant only: marks the empty wreck beside you as yours. Nobody else can move in. Press again, or die, and you are in it, wherever you are. One gadget per mech.' },
  { id: 'porch', name: 'Porch Light', t: 2, s: 1, cost: 600, cls: 'LMHS', max: 1, gad: 'porch', d: 'Gadget (G), for a Tenant only: for 7 seconds enemies see you standing where you aimed, up to 150 m away, and hardly see the real you. Ready again after 40 seconds. One gadget per mech.' },
  { id: 'line', name: 'Clothes Line', t: 2, s: 2, cost: 500, cls: 'LMHS', max: 1, gad: 'line', d: 'Gadget (G), for a Tenant only: a thread that drags the light mech you aim at towards you, or else an empty wreck. Ready again after 16 seconds. One gadget per mech.' },
  { id: 'orders', name: 'Old Orders', t: 2, s: 1, cost: 700, cls: 'LMHS', max: 1, gad: 'orders', d: 'Gadget (G), for a Tenant only: the dead pilot tells everybody within 320 m to hold fire, and for 3 seconds they do. Ready again after 40 seconds. One gadget per mech.' },
  { id: 'dome', name: 'Reliquary dome', t: 5, s: 3, cost: 950, cls: 'HS', max: 1, shield: 165, burst: 38, br: 105, d: 'Force shield, takes 165 damage and never recharges. When it is used up it shatters: up to 38 damage to every enemy within 105 m. One shield per mech.' },
  { id: 'case', name: 'Blast cell', t: 1, s: 1, cost: 25, cls: 'LMHS', cell: true, d: 'Stops ammunition in this section from exploding.' },
].forEach(i => ITEMS[i.id] = i);
const ENG_T = { L: [4, 6, 8], M: [7, 10, 14], H: [11, 16, 22], S: [18, 26, 36] };
for (const c in ENG_T) ENG_T[c].forEach((t, k) => ITEMS['eng' + c + k] = {
  id: 'eng' + c + k, engine: true, tier: k, name: `${CLS[c].name} ${['furnace', 'reactor', 'saint-core'][k]}`,
  t, s: 0, cls: c, mult: [.82, 1, 1.22][k], diss: [2.4, 3.2, 4.2][k], cost: [40, 90, 240][k] * (1 + CLS[c].i * .6) | 0,
  d: `Speed ${['-18%', 'standard', '+22%'][k]}, cooling ${[2.4, 3.2, 4.2][k]}/s.`
});

// hp hardpoints per section, w stock weapons, look: model parameters
const C = (id, name, cls, tons, spd, price, q, d, hp, w, look) => ({ id, name, cls, tons, spd, price, q, d, hp, w, look });
const CHASSIS = {};
[
  C('jackal', 'Jackal', 'L', 30, 112, 0, { spd: .05 }, 'Scout hound of the penal legions. Quick, thin-skinned, expendable.',
    { RA: 'EE', LA: 'EB', CT: 'E', LT: 'M' }, { RA: ['las', 'cut'], LA: ['stub'], LT: ['rkt'] },
    { legs: 'bird', hull: 'hound', w: 24, l: 15, h: 11, hip: 15, head: 'visor', x: [] }),
  C('carrion', 'Carrion', 'L', 20, 134, 280, { torso: .2 }, 'A cockpit on stilts. Lives by never being where the shell lands.',
    { RA: 'E', LA: 'E', CT: 'EE', HD: 'E' }, { RA: ['pulse'], LA: ['pulse'], CT: ['cut'] },
    { legs: 'bird', hull: 'bubble', w: 20, l: 17, h: 9, hip: 18, head: 'skull', x: [] }),
  C('flagellant', 'Flagellant', 'L', 35, 104, 390, { dX: .25 }, 'Its pilots volunteer. Nobody asks them twice.',
    { RA: 'X', LA: 'XE', LT: 'E', RT: 'E' }, { RA: ['saw'], LA: ['flame'], LT: ['las'], RT: ['las'] },
    { legs: 'man', hull: 'monk', w: 27, l: 14, h: 13, hip: 14, head: 'cowl', x: [] }),
  C('wasp', 'Gravewasp', 'L', 25, 120, 330, { dM: .2 }, 'Rocket skirmisher. Fires, turns, is gone.',
    { RT: 'MM', LT: 'MM', CT: 'E' }, { RT: ['srm'], LT: ['srm'], CT: ['cut'] },
    { legs: 'quad', hull: 'skate', w: 23, l: 18, h: 9, hip: 12, head: 'visor', x: [] }),

  C('templar', 'Templar', 'M', 50, 80, 0, { arm: .08 }, 'Oath-sworn line mech. Every foundry world stamps them out by the thousand.',
    { RA: 'BE', LA: 'EEX', RT: 'M', LT: 'M', CT: 'E' }, { RA: ['ac5'], LA: ['las', 'las'], LT: ['srm'] },
    { legs: 'man', hull: 'knight', w: 34, l: 18, h: 17, hip: 18, head: 'helm', x: ['banner'] }),
  C('penitent', 'Penitent', 'M', 40, 94, 620, { dX: .25 }, 'Chained to its guilt and to two very large saws.',
    { RA: 'XE', LA: 'XE', CT: 'EE', RT: 'B' }, { RA: ['saw'], LA: ['saw'], CT: ['pulse', 'las'] },
    { legs: 'man', hull: 'hunch', w: 32, l: 16, h: 16, hip: 18, head: 'cowl', x: [] }),
  C('harrow', 'Harrow', 'M', 55, 74, 760, { rng: .12 }, 'Fire support. Fights from the next street over.',
    { RT: 'MM', LT: 'MM', RA: 'B', LA: 'E' }, { RT: ['lrm'], LT: ['lrm'], RA: ['ac2'], LA: ['las'] },
    { legs: 'bird', hull: 'yoke', w: 34, l: 21, h: 15, hip: 18, head: 'visor', x: [] }),
  C('mortis', 'Mortis', 'M', 45, 86, 690, { cool: .2 }, 'Built around its radiators. Burns bright, burns long.',
    { RA: 'EE', LA: 'EE', RT: 'E', LT: 'E', HD: 'E' }, { RA: ['las', 'las'], LA: ['arc'], RT: ['las'] },
    { legs: 'bird', hull: 'boiler', w: 31, l: 18, h: 16, hip: 20, head: 'skull', x: ['halo'] }),

  C('bastion', 'Bastion', 'H', 70, 58, 0, { arm: .1 }, 'A walking gatehouse. It holds the breach or it becomes the breach.',
    { RA: 'BB', LA: 'EE', RT: 'BM', LT: 'EM', CT: 'EE' }, { RA: ['ac10'], LA: ['las', 'las'], LT: ['srm'], RT: ['ac5'] },
    { legs: 'man', hull: 'gate', w: 44, l: 25, h: 22, hip: 21, head: 'helm', x: ['stack'] }),
  C('gravemaker', 'Gravemaker', 'H', 60, 68, 1050, { dB: .1 }, 'Two barrels and a grudge.',
    { RA: 'BB', LA: 'BB', CT: 'E' }, { RA: ['ac5'], LA: ['ac5'], CT: ['pulse'] },
    { legs: 'bird', hull: 'coffin', w: 40, l: 24, h: 18, hip: 23, head: 'skull', x: [] }),
  C('revenant', 'Revenant', 'H', 65, 62, 1240, { cool: .15 }, 'Pulled from the same crater four times. Repainted twice.',
    { RA: 'EE', LA: 'XE', RT: 'E', LT: 'E', HD: 'E' }, { RA: ['plas'], LA: ['maul'], RT: ['hlas'], LT: ['las'] },
    { legs: 'man', hull: 'ribs', w: 42, l: 22, h: 22, hip: 23, head: 'cowl', x: ['halo'] }),
  C('arbiter', 'Arbiter', 'H', 75, 54, 1480, { rng: .1 }, 'Passes sentence at five hundred paces.',
    { RA: 'B', LA: 'E', RT: 'M', LT: 'M', CT: 'E' }, { RA: ['rail'], LA: ['hlas'], RT: ['lrm'] },
    { legs: 'quad', hull: 'turret', w: 42, l: 28, h: 18, hip: 18, head: 'visor', x: [] }),

  C('cathedral', 'Cathedral', 'S', 100, 43, 0, { arm: .1 }, 'The choir inside is recorded. The organ is not.',
    { RA: 'BB', LA: 'EEX', RT: 'BM', LT: 'EM', CT: 'EE' }, { RA: ['macro'], LA: ['hlas', 'hlas'], RT: ['lrm', 'stub'] },
    { legs: 'man', hull: 'nave', w: 56, l: 33, h: 29, hip: 26, head: 'skull', x: ['banner'] }),
  C('colossus', 'Colossus', 'S', 110, 39, 2200, { dX: .2 }, 'Wades through hab-blocks to reach you.',
    { RA: 'XB', LA: 'XE', RT: 'BB', LT: 'BB', CT: 'EE' }, { RA: ['maul'], LA: ['fuse'], RT: ['ac10'], LT: ['ac5'] },
    { legs: 'man', hull: 'ape', w: 62, l: 34, h: 32, hip: 27, head: 'helm', x: [] }),
  C('leviathan', 'Leviathan', 'S', 120, 36, 2700, { dM: .15 }, 'Missile silo with opinions.',
    { RT: 'MMM', LT: 'MMM', RA: 'BB', LA: 'BB', CT: 'E' }, { RT: ['doom'], LT: ['lrm'], RA: ['ac10'], LA: ['ac10'] },
    { legs: 'quad', hull: 'ship', w: 58, l: 42, h: 25, hip: 22, head: 'visor', x: [] }),
  C('godeater', 'God-Eater', 'S', 130, 34, 3400, { dmg: .06 }, 'Four were built. Three are still walking, unmanned.',
    { RA: 'BB', LA: 'EEE', RT: 'EM', LT: 'EM', CT: 'EE', HD: 'E' }, { RA: ['macro'], LA: ['plas', 'plas'], RT: ['hlas'], LT: ['doom'] },
    { legs: 'bird', hull: 'maw', w: 64, l: 38, h: 32, hip: 31, head: 'skull', x: [] }),

  C('mote', 'Mote', 'A', 15, 148, 1200, { torso: .3 }, 'Found humming in a crater. It chose a pilot, and nobody was consulted.',
    { CT: 'Z', RA: 'E', LA: 'E' }, { CT: ['blob'], RA: ['las'] }, { legs: 'hover', body: 'orb', w: 21, l: 21, h: 17, hip: 15, x: [] }),
  C('watcher', 'Long Watcher', 'A', 35, 98, 1900, { rng: .12 }, 'Three legs, one eye, no visible hatch. The pilots come back quieter.',
    { HD: 'E', CT: 'Z', RA: 'ZE', LA: 'E' }, { CT: ['ion'], RA: ['shard'], LA: ['hlas'] }, { legs: 'tri', body: 'orb', w: 25, l: 19, h: 16, hip: 42, lw: 4, x: [] }),
  C('brood', 'Brood', 'A', 65, 70, 2900, { cool: .25 }, 'It was forty tons when they dug it up.',
    { LT: 'Z', RT: 'Z', RA: 'ZE', LA: 'ZE', CT: 'Z' }, { LT: ['blob'], RT: ['blob'], CT: ['ion'], RA: ['shard'] }, { legs: 'hex', body: 'orb', w: 46, l: 42, h: 23, hip: 15, lw: 5, x: ['sac'] }),
  C('monolith', 'Monolith', 'A', 140, 36, 5500, { dmg: .08 }, 'A door with nothing behind it. It moves when you are not measuring it.',
    { CT: 'ZZ', LT: 'Z', RT: 'Z', LA: 'ZB', RA: 'ZB' }, { CT: ['ion'], LT: ['ray'], RT: ['ray'], LA: ['shard'], RA: ['blob'] }, { legs: 'hover', body: 'slab', w: 46, l: 24, h: 66, hip: 14, x: [] }),
  C('matriarch', 'Matriarch', 'A', 75, 58, 3600, { cool: .1 }, 'She does not fight. She has children for that. Tap her in battle to build a squad.',
    { HD: 'E' }, { HD: ['needle'] }, { legs: 'hex', body: 'orb', w: 46, l: 48, h: 25, hip: 21, lw: 4.5, x: ['sac', 'queen'] }),
].forEach(c => CHASSIS[c.id] = c);
CHASSIS.matriarch.brood = true;
// Artillery: outriggers must be down before siege weapons fire, and the mech cannot move while they are. siege = seconds to deploy.
[
  C('anchorite', 'Anchorite', 'H', 70, 56, 1650, { rng: .05 }, 'Walks to the edge of a war, nails itself down and prays at it. Deploy the outriggers to fire its siege guns.',
    { RT: 'B', LT: 'M', CT: 'E', RA: 'E', LA: 'E' }, { RT: ['howitz'], CT: ['quake'], RA: ['las'], LA: ['las'] }, { legs: 'bird', hull: 'shell', w: 42, l: 26, h: 20, hip: 21, head: 'cowl', x: [] }),
  C('basilica', 'Basilica', 'S', 125, 33, 3900, { dB: .06 }, 'A siege battery with a nave. Streets are closed when it kneels.',
    { RT: 'BM', LT: 'BM', CT: 'E', RA: 'E', LA: 'E', HD: 'E' }, { RT: ['howitz'], LT: ['bombard'], CT: ['quake'], RA: ['hlas'], LA: ['hlas'] }, { legs: 'quad', hull: 'dome', w: 60, l: 44, h: 27, hip: 23, head: 'helm', x: [] }),
  C('orrery', 'Orrery', 'A', 90, 50, 4600, { cool: .2 }, 'The rings turn faster when it has chosen a place. It has to hold very still for the rest.',
    { CT: 'Z', LT: 'Z', RT: 'Z', RA: 'ZE', LA: 'ZE' }, { RT: ['starfall'], CT: ['nullbell'], LA: ['shard'] }, { legs: 'tri', body: 'orb', w: 44, l: 38, h: 27, hip: 25, lw: 5, x: ['rings'] }),
  // Hacker: hack marks it, HACKS are its programs.
  C('cantor', 'Cantor', 'A', 45, 82, 3300, { arm: .2 }, 'It sings at other machines until they listen. Tap it in battle to run a program on your target.',
    { HD: 'E', RA: 'EE', LA: 'EE' }, { HD: ['needle'], RA: ['pulse', 'las'], LA: ['pulse', 'las'] }, { legs: 'bird', body: 'orb', w: 34, l: 26, h: 21, hip: 23, lw: 4, x: ['choir'] }),
  C('apiary', 'Apiary', 'A', 55, 74, 3900, { cool: .1 }, 'A sphere with doors all the way round. Count them twice and you get different answers. Tap it in battle to launch a drone.',
    { HD: 'E', RA: 'E', LA: 'E' }, { RA: ['las'], LA: ['las'] }, { legs: 'hover', body: 'globe', w: 42, l: 40, h: 36, hip: 21, lw: 4, x: [] }),
  // Xenoids: flesh regrows out of combat, never needs ammunition, and burns.
  C('skulk', 'Skulk', 'N', 20, 138, 900, { torso: .3 }, 'No eyes. It turns its head toward you anyway.',
    { RA: 'N', LA: 'N', CT: 'N' }, { RA: ['claws'], LA: ['claws'], CT: ['tail'] }, { legs: 'man', body: 'stalk', w: 26, l: 24, h: 14, hip: 17, x: [] }),
  C('flenser', 'Flenser', 'N', 50, 94, 2200, { torso: .1 }, 'The Skulk was the child.',
    { RA: 'N', LA: 'N', CT: 'N', RT: 'N' }, { RA: ['claws'], LA: ['claws'], CT: ['tail'], RT: ['gland'] }, { legs: 'man', body: 'stalk', w: 37, l: 34, h: 20, hip: 25, x: ['crest'] }),
  C('roc', 'Pallbearer', 'N', 45, 116, 2300, { arm: .12 }, 'A bird the size of a chapel. It hangs over battlefields without landing, and crosses water, lava and low walls.',
    { CT: 'NN', LT: 'N', RT: 'N' }, { CT: ['claws', 'shriek'], LT: ['quills'], RT: ['quills'] }, { legs: 'hover', body: 'bird', w: 54, l: 40, h: 16, hip: 34, x: [] }),
  C('glut', 'Glut', 'N', 70, 54, 2700, { arm: .15 }, 'It has no parts to shoot off, only less of it. There is a cockpit in there somewhere, still transmitting.',
    { CT: 'N', LT: 'N', RT: 'N', LA: 'N', RA: 'N' }, { RA: ['lash'], LA: ['lash'], LT: ['gland'], RT: ['gland'] }, { legs: 'ooze', body: 'blob', w: 50, l: 48, h: 32, hip: 8, x: [] }),
  C('pede', 'Thousandfold', 'N', 60, 86, 2500, { spd: .05 }, 'Each segment was somebody\'s idea of a separate animal.',
    { CT: 'N', LT: 'N', RT: 'N' }, { CT: ['jaws'], LT: ['quills'], RT: ['quills'] }, { legs: 'many', body: 'pede', w: 36, l: 54, h: 15, hip: 12, x: [] }),
  C('tun', 'Tun', 'N', 75, 50, 3300, { arm: .22 }, 'Eight fat legs, a small round mouth and a cannon that grew out of its back. Hurt it badly and it curls up hard, once, and heals.',
    { CT: 'N', RA: 'N', LA: 'N' }, { CT: ['dorsal'], RA: ['claws'], LA: ['claws'] }, { legs: 'many', body: 'tun', w: 46, l: 60, h: 30, hip: 12, x: [] }),
  C('lantern', 'Lantern', 'N', 35, 78, 1900, { cool: .1 }, 'It drifts over water, lava and low walls with its lights on. People follow it. That is what the lights are for.',
    { CT: 'N', RA: 'N', LA: 'N' }, { CT: ['sting'], RA: ['lash'], LA: ['sting'] }, { legs: 'hover', body: 'bell', w: 40, l: 38, h: 22, hip: 38, x: [] }),
  C('squatter', 'Squatter', 'N', 65, 56, 2900, { arm: .2 }, 'Something soft that found a dead mech and moved in. It has kept the gun, and most of the paint.',
    { RA: 'N', LA: 'N', LT: 'N', RT: 'N' }, { RA: ['pincer'], LA: ['claws'], LT: ['relic'], RT: ['relic'] }, { legs: 'many', body: 'crab', w: 48, l: 44, h: 32, hip: 12, x: [] }),
  C('stilt', 'Stilt', 'N', 28, 112, 1500, { rng: .05 }, 'Mostly legs. It steps over low walls, stands a long way off, and thinks about you.',
    { CT: 'N', HD: 'N' }, { CT: ['probe'], HD: ['quills'] }, { legs: 'many', body: 'stilt', w: 27, l: 26, h: 14, hip: 44, x: [] }),
  C('urmaw', 'Ur-Maw', 'N', 130, 34, 4900, { arm: .08 }, 'The hunger came first. The rest grew around it.',
    { CT: 'N', LT: 'N', RT: 'N', LA: 'N', RA: 'N' }, { CT: ['jaws'], LT: ['bile'], RT: ['bile'], LA: ['lash'], RA: ['lash'] }, { legs: 'quad', body: 'maw', w: 64, l: 50, h: 42, hip: 20, x: [] }),
].forEach(c => CHASSIS[c.id] = c);
for (const c of Object.values(CHASSIS)) if (c.cls === 'N') c.flesh = true;
CHASSIS.roc.fly = CHASSIS.lantern.fly = CHASSIS.tun.curl = CHASSIS.stilt.tall = CHASSIS.glut.amorph = CHASSIS.cantor.hack = CHASSIS.cantor.menu = CHASSIS.apiary.brood = CHASSIS.apiary.drones = CHASSIS.apiary.menu = CHASSIS.matriarch.menu = true;
// Cantor programs. t: seconds to upload, hold: how long it lasts, trace: how far the enemy gets toward finding you. At 100 it bites back.
const HACK = { rng: 290, max: 100, decay: 5, lesser: 45, ice: 10 };
const HACKS = {
  jam: { name: 'Jam guns', cost: 26, t: 1.5, hold: 6, d: 'Weapons off, 6 s' },
  seize: { name: 'Seize legs', cost: 20, t: 1.2, hold: 5, d: 'Immobile, 5 s' },
  flood: { name: 'Flood reactor', cost: 34, t: 2, hold: 0, d: 'Overheats it' },
  puppet: { name: 'Take over', cost: 58, t: 3, hold: 13, d: 'Fights for you, 13 s' },
};
CHASSIS.anchorite.siege = 1.3; CHASSIS.basilica.siege = 2; CHASSIS.orrery.siege = 1.5;
// Squads a Matriarch builds. cost is alloy (100 held, slowly regained); build and cd are seconds.
const ALLOY = { max: 100, start: 70, gain: 5, wreck: 35, squads: 4 };
// Apiary drones stay with their mech and share its power cells. one: only one of the kind at a time.
const DRONES = {
  dgun: { name: 'Gun drone', cost: 25, build: 1, cd: 5, d: 'Autogun' },
  dflame: { name: 'Flamer drone', cost: 30, build: 1.2, cd: 7, d: 'Burns, overheats' },
  dweld: { name: 'Engineer drone', cost: 45, build: 2, cd: 30, one: true, d: 'Repairs you, allies' },
  dshield: { name: 'Shield drone', cost: 40, build: 1.8, cd: 24, one: true, d: 'Takes half your hits' },
  dspot: { name: 'Spotter drone', cost: 20, build: 1, cd: 10, one: true, d: 'Sees far, +20% damage' },
};
const KIT = ch => ch.drones ? DRONES : BROOD;
const BROOD = {
  skitters: { name: 'Skitters', cost: 20, build: 1, cd: 4, d: 'Fast, weak' },
  lancers: { name: 'Lancers', cost: 35, build: 2.5, cd: 8.8, d: 'Long reach' },
  breakers: { name: 'Breakers', cost: 65, build: 4.5, cd: 17.6, d: 'Slow, heavy' },
  burrs: { name: 'Burrs', cost: 30, build: 1.5, cd: 9.6, d: 'Run in, explode' },
  menders: { name: 'Menders', cost: 45, build: 2.5, cd: 14.4, d: 'Repair you' },
};
Object.entries({ apiary: 'M', cantor: 'M', skulk: 'L', flenser: 'M', roc: 'M', glut: 'H', pede: 'H', tun: 'H', lantern: 'M', squatter: 'H', stilt: 'L', urmaw: 'S', orrery: 'H', matriarch: 'H', mote: 'L', watcher: 'M', brood: 'H', monolith: 'S' }).forEach(([k, w]) => CHASSIS[k].wc = w);
const QTXT = { spd: 'speed', torso: 'gun tracking', arm: 'armour', cool: 'cooling', rng: 'weapon range', dmg: 'all damage', dB: 'ballistic damage', dE: 'energy damage', dM: 'missile damage', dX: 'melee damage', dZ: 'xeno damage' };

const PAINTS = [
  ['Oxblood', '#7c2424', '#a98a4c'], ['Iron', '#5f6670', '#8f2f28'], ['Bone', '#a89c80', '#6e2323'], ['Ash green', '#4d5b41', '#b08c46'],
  ['Midnight', '#34435f', '#a9a9a4'], ['Soot', '#3c3837', '#b5542a'], ['Verdigris', '#3d6b66', '#a07843'], ['Hazard', '#a87d28', '#33302f'],
];
// Trinkets: cosmetic only, one per spot. Bought once, then free to wear on any mech. Cost in thousands.
const SPOTS = { back: 'Back', head: 'Head', shoulder: 'Shoulders', chest: 'Chest', arms: 'Arms' };
const TRINKETS = {};
[
  ['flag', 'War flag', 'back', 25, 'Flies in your paint colours.'],
  ['banner', 'Company banner', 'back', 60, 'A skull on red cloth. The company is mostly you.'],
  ['pennants', 'Twin pennants', 'back', 40, 'Two forked streamers, bone and black.'],
  ['colours', 'Tattered colours', 'back', 15, 'From a regiment nobody admits to losing.'],
  ['pikes', 'Trophy pikes', 'back', 90, 'Three skulls, three stories, one of them true.'],
  ['plume', 'Crimson plume', 'head', 20, 'Dyed twice a year. Do not ask with what.'],
  ['laurel', 'Gilded laurel', 'head', 75, 'For a victory, or for the price of one.'],
  ['candles', 'Votive candles', 'head', 35, 'They never seem to go out.'],
  ['oaths', 'Oath strips', 'shoulder', 18, 'Wax and parchment. The words have weathered off.'],
  ['tassels', 'Gold tassels', 'shoulder', 45, 'Parade fringe, cut from a dead general\'s curtains.'],
  ['rings', 'Kill ribbons', 'shoulder', 30, 'One black strip for each. You stopped counting.'],
  ['star', 'Iron star', 'chest', 12, 'Given to everyone who came back.'],
  ['medals', 'Medal row', 'chest', 55, 'Three campaigns, two of them survived in good order.'],
  ['sunburst', 'Grand sunburst', 'chest', 150, 'The highest honour of a state that no longer exists.'],
  ['sash', 'Officer\'s sash', 'chest', 28, 'Blue silk, one careful owner.'],
  ['red', 'Red ribbons', 'arms', 8, 'Tied on before the first fight, for luck.'],
  ['white', 'Mourning ribbons', 'arms', 8, 'Tied on after it.'],
  ['chains', 'Penitent chains', 'arms', 24, 'They drag. That is the point.'],
].forEach(([id, name, at, cost, d]) => TRINKETS[id] = { id, name, at, cost, d });
const DIFF = {
  easy: { name: 'Easy', err: .17, lead: .2, think: .7, dmg: .36, arm: .72, torso: .7, heat: .6, pay: .7, trig: .55, d: 'Green pilots, thin plate.' },
  medium: { name: 'Medium', err: .09, lead: .6, think: .45, dmg: .7, arm: 1, torso: .9, heat: .75, pay: 1, trig: .85, d: 'Trained crews who lead their shots.' },
  hard: { name: 'Hard', err: .045, lead: .9, think: .3, dmg: .95, arm: 1.12, torso: 1.05, heat: .85, pay: 1.6, trig: 1, d: 'Veterans. They focus fire and manage heat.' },
  impossible: { name: 'Impossible', err: .014, lead: 1, think: .18, dmg: 1.3, arm: 1.4, torso: 1.35, heat: .92, pay: 2.5, trig: 1, d: 'Heavier plate, faster guns, no mercy.' },
};
// Weather multiplies cool, sens and speed; beam: energy weapon damage. wind pushes shots and flyers (pixels per second at full gust).
// eat: armour lost per section per second, never below half. strike: what falls from the sky. fx: colour, sideways, down, width, height, density, tint.
const WEATHER = {
  clear: { name: 'Clear', d: 'Nothing but the war.' },
  snow: { name: 'Blizzard', amb: 'amb-wind', cool: 1.25, sens: .75, speed: .92, wind: 14, fx: ['#ffffff', 60, 80, 2, 2, 3, '#c8d8e814'], d: 'Cooling +25%, sensors -25%, everyone walks 8% slower.' },
  gale: { name: 'Gale', amb: 'amb-wind', wind: 62, fx: ['#d8d0c0', 420, 26, 9, 1, 1.4, '#a0a8b00c'], d: 'Shells, bolts and above all missiles drift with the gusts. Beams do not.' },
  sand: { name: 'Sandstorm', amb: 'amb-wind', cool: .9, sens: .55, beam: .85, wind: 26, fx: ['#e0a870', 330, 14, 8, 1, 5, '#b0703a30'], d: 'Sensors -45%, energy weapons -15%, cooling -10%.' },
  ember: { name: 'Firestorm', cool: .8, wind: 16, strike: 'fire', fx: ['#ff9a40', 90, 44, 2, 2, 2.4, '#c0401c20'], d: 'Cooling -20%. Burning debris falls, lights fires and heats reactors.' },
  acid: { name: 'Acid rain', amb: 'amb-rain', sens: .9, eat: .4, fx: ['#a8d850', -20, 230, 1, 6, 2.6, '#5a801c1c'], d: 'Slowly eats armour, down to half. Structure and flesh are spared.' },
  storm: { name: 'Thunderstorm', amb: 'amb-rain', cool: 1.15, sens: .9, wind: 14, strike: 'bolt', fx: ['#9ab0c8', 30, 270, 1, 7, 2.6, '#10183838'], d: 'Cooling +15%. Lightning looks for the tallest thing nearby.' },
  fog: { name: 'Dead fog', sens: .5, fx: ['#c8c8d0', 9, 2, 2, 1, .5, '#8a8c9830'], d: 'Sensors halved. Everyone finds each other late.' },
  meteor: { name: 'Meteor shower', strike: 'rock', fx: ['#ffb060', -60, 90, 1, 3, .5, '#40181820'], d: 'Rocks fall from orbit. Watch the ground for the ring and move.' },
};
const BIOMES = {
  city: { wx: 'clear acid storm fog gale', amb: 'amb-factory', name: 'City', cool: 1, d: 'Gothic hab-blocks and fuel tanks. Normal cooling, tight firing lanes.' },
  forest: { wx: 'clear storm fog ember gale', name: 'Forest', cool: 1, d: 'Dense pines that burn. Wading the river slows you and cools you.' },
  arctic: { wx: 'clear snow gale fog', name: 'Arctic', cool: 1.3, d: 'Cooling +30%. Frozen lakes give your feet no grip.' },
  beach: { wx: 'clear storm gale fog', name: 'Beach', cool: .9, d: 'Cooling -10% on the sand. The surf slows you and cools you.' },
  waste: { wx: 'clear sand ember meteor', name: 'Red Waste', cool: .8, sens: 1.3, d: 'Cooling -20%, sensors +30%. Open desert with nowhere to hide.' },
  mire: { wx: 'clear acid fog storm', name: 'Mire', cool: 1.1, sens: .75, d: 'Sensors -25% in the murk. Bog pools slow you and cool you.' },
  necro: { wx: 'clear fog storm acid', amb: 'amb-factory', name: 'Necropolis', cool: 1, d: 'Soft grave soil slows you. Paved avenues do not, and everyone knows it.' },
  caldera: { wx: 'clear ember meteor acid', name: 'Caldera', cool: .85, molten: true, d: 'Cooling -15%. Lava heats your reactor and eats your legs.' },
  foundry: { wx: 'clear ember acid fog', amb: 'amb-factory', name: 'Foundry', cool: .95, molten: true, d: 'Molten channels. Steam hides you until you fire, and heats you.' },
  hive: { wx: 'clear acid fog ember', name: 'Hive', cool: 1, d: 'Slime slows machines, not xenoids. Blisters burst into acid.' },
  salt: { wx: 'clear gale sand ember', amb: 'amb-wind', name: 'Salt Flats', cool: 1, sens: 1.15, rng: 1.2, d: 'Range +20%, sensors +15%. Thin crust breaks under heavy mechs.' },
  orbit: { wx: 'clear meteor', amb: 'amb-factory', name: 'Orbital Wreck', cool: .6, push: 1, d: 'Cooling -40%. Blasts throw mechs. Legs stop at the breaches.' },
  yard: { wx: 'clear acid fog gale', amb: 'amb-factory', name: 'Breakers\' Yard', cool: 1, pull: .45, d: 'Magnet cranes pull missiles off course. Oil has no grip and burns hotter.' },
  glass: { wx: 'clear storm sand meteor', amb: 'amb-wind', name: 'Glasslands', cool: .9, lens: 1.2, d: 'Energy weapons hit 20% harder, cooling -10%. Crystals burst into shards.' },
  fungal: { wx: 'clear fog acid', name: 'Fungal Deep', cool: 1, sens: .6, d: 'Sensors -40%. Puffballs burst into spores that blind them.' },
};
const SELL = .4; // resale fraction of list price
const K$ = n => (n * 1000);

// ---------- loadout maths ----------
const maxArmour = (ch, c) => Math.round((ch.tons * 9.8 + 35) * COMP[c].arm / 5) * 5;
const structOf = (ch, c) => Math.round(maxArmour(ch, c) * .5 + 4);
const CRATE = 160, ARM_PER_TON = 56;
// Special ammunition: a mech carries one load per type. loaded(d, load) is the weapon as that load makes it. Fields: raze (structures), ap (share past the plate), burn, far.
const LOADS = { he: 'HE', ap: 'AP', inc: 'Fire', long: 'HV' }, loadMemo = {};
function loaded(d, L) {
  if (!L || !d.au) return d; const k = d.id + L; if (loadMemo[k]) return loadMemo[k]; const o = { ...d, load: L }, lob = d.kind === 'shell', b = d.blast || 0;
  if (L === 'he') { o.dmg *= .9; o.raze = 2; o.blast = lob ? b * 1.35 : Math.max(b * 1.6, d.cd < .2 || d.n > 6 ? 9 : 9 + d.g * 4); }
  if (L === 'ap') { o.ap = .5; o.raze = .6; if (lob) { o.dmg *= 1.25; o.blast = b * .7; } }
  if (L === 'inc') { o.dmg *= .8; o.burn = .4; }
  if (L === 'long') { o.dmg *= .95; o.rng *= 1.25; o.v *= 1.3; if (d.turn) o.turn *= 1.5; o.far = true; }
  return loadMemo[k] = o;
}
const loadIds = (lo, t) => COMPS.flatMap(c => lo.items[c]).filter(i => ITEMS[i.id].ammo === t).map(i => i.id);
function calc(ch, lo) {
  const k = CLS[WC(ch)], q = ch.q, e = ITEMS[lo.eng];
  const r = { max: ch.tons, tons: ch.tons * .1 + e.t, armour: 0, ammoB: 0, ammoM: 0, cap: 40, diss: e.diss, torso: k.torso, legs: 1, rng: 1 + (q.rng || 0), dmg: 1 + (q.dmg || 0), sens: 170 + ch.tons * 2.4, alpha: 0, dps: 0, hps: 0, weapons: 0, shield: 0 };
  let ts = 1 + (q.torso || 0);
  for (const c of COMPS) {
    r.armour += lo.arm[c]; r.tons += lo.arm[c] / ARM_PER_TON;
    for (const it of lo.items[c]) {
      const d = ITEMS[it.id]; r.tons += d.t;
      if (d.diss) r.diss += d.diss; if (d.cap) r.cap += d.cap; if (d.shield) r.shield = d.shield; if (d.ammo) { r['ammo' + d.ammo] += CRATE; r['load' + d.ammo] = d.load; }
      if (d.torso) ts += d.torso; if (d.legs) r.legs += d.legs / 2; if (d.sens) r.sens *= 1 + d.sens; if (d.rng && !d.weapon) r.rng += d.rng; if (d.dmg && !d.weapon) r.dmg += d.dmg;
    }
  }
  for (const c of COMPS) for (const it of lo.items[c]) {
    const w = ITEMS[it.id]; if (!w.weapon) continue; const d = loaded(w, r['load' + w.type]);
    const a = d.dmg * d.n * (r.dmg + (q['d' + d.type] || 0)), cyc = d.cd + (d.dur || 0);
    r.weapons++; r.alpha += d.cd < .2 ? a * 5 : a; r.dps += a / cyc; r.hps += d.heat / cyc;
  }
  r.torso *= ts; r.diss *= 1 + (q.cool || 0);
  r.speed = ch.spd * e.mult * (1 + (q.spd || 0));
  r.tons = Math.round(r.tons * 100) / 100;
  return r;
}
const slotsUsed = (lo, c) => lo.items[c].reduce((n, i) => n + ITEMS[i.id].s, 0);
const hpCount = (ch, c, t) => [...(ch.hp[c] || '')].filter(x => x === t).length;
// Returns '' when the item fits, otherwise the reason it does not.
function whyNot(ch, lo, c, id) {
  const d = ITEMS[id];
  if (!fitsCls(d, ch)) return `Not built for ${CLS[ch.cls].name.toLowerCase()} mechs`;
  if (d.siege && !ch.siege) return 'Needs outriggers';
  const over = calc(ch, lo).tons - (d.engine ? ITEMS[lo.eng].t : 0) + d.t - ch.tons, heavy = over > .001 ? `${over.toFixed(1)}t too heavy` : '';
  if (d.engine) return heavy;
  if (d.weapon) {
    const have = hpCount(ch, c, d.type);
    if (!have) return `No ${TYPES[d.type].toLowerCase()} mount here`;
    if (lo.items[c].filter(i => ITEMS[i.id].type === d.type).length >= have) return `${TYPES[d.type]} mounts full`;
  }
  if (d.ammo) { const o = loadIds(lo, d.ammo).find(i => i !== id); if (o) return `Loaded with ${ITEMS[o].name.toLowerCase()}`; }
  if (d.only && !d.only.includes(c)) return 'Legs only';
  if (d.max && COMPS.reduce((n, k) => n + lo.items[k].filter(i => i.id === id).length, 0) >= d.max) return `Limit ${d.max} per mech`;
  if (d.shield && COMPS.some(k => lo.items[k].some(i => ITEMS[i.id].shield))) return 'One shield per mech';
  if (d.gad && COMPS.some(k => lo.items[k].some(i => ITEMS[i.id].gad))) return 'One gadget per mech';
  if (slotsUsed(lo, c) + d.s > COMP[c].slots) return 'No free slots';
  return heavy;
}
// A loadout thrown together at random: legal, armed and supplied with ammunition, but not planned. have: parts at hand by id; budget: credits it may spend; price(id).
// Returns { lo: { eng, arm, items }, have: what is left over, cost }, or null if no weapon can be fitted.
// A loadout with a shield in place of heat sinks and, where they do not weigh enough, plate. null if it cannot carry one.
function withShield(ch, from, id) {
  const d = ITEMS[id], lo = { ...from, arm: { ...from.arm }, items: Object.fromEntries(COMPS.map(c => [c, [...from.items[c]]])) }, keep = c => lo.items[c].filter(i => i.id !== 'hs'), c = ['LT', 'RT', 'CT', 'LL', 'RL', 'LA', 'RA'].find(c => keep(c).reduce((n, i) => n + ITEMS[i.id].s, 0) + d.s <= COMP[c].slots); if (!c) return null; lo.items[c] = keep(c);
  for (let k = 0; k < 400 && whyNot(ch, lo, c, id); k++) for (const q of COMPS) if (lo.arm[q] >= 5 && calc(ch, lo).tons + d.t > ch.tons) lo.arm[q] -= 5; if (whyNot(ch, lo, c, id)) return null; lo.items[c].push({ id }); return lo;
}
// Which computer mechs carry a shield: none on Easy, more the harder it is, heavy ones sooner than light ones, fewer when they already outnumber you. a and b are dice from 0 to 1.
const SHIELDED = { easy: 0, medium: .15, hard: .35, impossible: .55 };
function enemyShield(ch, diff, odds, a, b) { if (ch.unit || ch.npc || ch.flesh || ch.brood || a >= (SHIELDED[diff] || 0) * ({ L: .6, S: 1.3 }[WC(ch)] || 1) * odds) return ''; const big = 'HS'.includes(WC(ch)); return b < .6 ? big ? 'aegis' : 'veil' : big ? 'dome' : 'glass'; }
function randomFit(ch, have, budget, price) {
  const any = a => a[Math.random() * a.length | 0], mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]), all = Object.values(ITEMS);
  for (let go = 0; go < 30; go++) {
    const left = { ...have }, lo = { eng: '', arm: {}, items: {} }; let cost = 0; for (const c of COMPS) { lo.arm[c] = Math.floor(maxArmour(ch, c) * .4 / 5) * 5; lo.items[c] = []; }
    const can = id => left[id] > 0 || cost + price(id) <= budget, take = id => { if (left[id] > 0) { if (!--left[id]) delete left[id]; } else cost += price(id); };
    const base = calc(ch, { ...lo, eng: 'eng' + WC(ch) + 0 }).tons - ITEMS['eng' + WC(ch) + 0].t, en = all.filter(d => d.engine && d.cls === WC(ch) && can(d.id)), ok = en.filter(d => base + d.t < ch.tons * .82), e = any(ok.length ? ok : en.sort((a, b) => a.t - b.t).slice(0, 1)); if (!e) return null; lo.eng = e.id; take(e.id);
    const put = (id, cs) => { const c = mix(cs).find(c => !whyNot(ch, lo, c, id)); if (!c || !can(id)) return ''; take(id); lo.items[c].push({ id }); return c; };
    let guns = 0; const fed = {}; for (const [c, t] of mix(COMPS.flatMap(c => [...(ch.hp[c] || '')].map(t => [c, t])))) {
      if (guns && Math.random() < .15) continue; const d = any(all.filter(d => d.weapon && d.type === t && can(d.id) && !whyNot(ch, lo, c, d.id))); if (!d) continue; const was = { ...left }, w0 = cost, it = { id: d.id, g: t === 'M' ? 3 : t === 'E' ? 2 : 1 }; take(d.id); lo.items[c].push(it);
      if (d.au && !fed[t]) { const cr = mix(all.filter(x => x.ammo === t && can(x.id))); for (const x of cr) if (put(x.id, COMPS)) { fed[t] = x.id; break; } } if (d.au && !fed[t]) { lo.items[c].pop(); for (const k in left) delete left[k]; Object.assign(left, was); cost = w0; continue; } if (!d.siege) guns++;
    }
    if (!guns) continue; const I = COMPS.flatMap(c => lo.items[c]).filter(i => i.g); if (!I.some(i => i.g === 1)) { const g = Math.min(...I.map(i => i.g)); for (const i of I) if (i.g === g) i.g = 1; }
    for (const t in fed) if (Math.random() < .7) put(fed[t], COMPS); const odd = all.filter(d => !d.weapon && !d.engine && !d.ammo); for (let n = 3 + Math.random() * 9 | 0; n > 0; n--) put(Math.random() < .6 ? 'hs' : any(odd).id, COMPS);
    const goal = {}; for (const c of COMPS) goal[c] = Math.max(lo.arm[c], Math.floor(maxArmour(ch, c) * (.6 + Math.random() * .4) / 5) * 5); for (let q = COMPS; q.length;) { q = q.filter(c => lo.arm[c] < goal[c] && calc(ch, lo).tons + 5 / ARM_PER_TON <= ch.tons); if (q.length) lo.arm[any(q)] += 5; }
    return { lo, have: left, cost };
  }
  return null;
}
function stock(id) {
  if (CHASSIS[id].unit) { const ch = CHASSIS[id], lo = { eng: 'eng' + ch.cls + 0, arm: {}, items: {}, paint: 0 }; for (const c of COMPS) { lo.arm[c] = ch.arm[c] || 0; lo.items[c] = (ch.w[c] || []).map(id => ({ id, g: 1 })); } return lo; }
  const ch = CHASSIS[id], lo = { eng: 'eng' + WC(ch) + (ch.bare ? 0 : 1), arm: {}, items: {}, paint: 0 };
  for (const c of COMPS) { lo.arm[c] = Math.floor(maxArmour(ch, c) * (ch.bare ? .75 : .8) / 5) * 5; lo.items[c] = []; }
  let need = { B: 0, M: 0 };
  for (const c in ch.w) for (const w of ch.w[c]) {
    const d = ITEMS[w];
    lo.items[c].push({ id: w, g: d.type === 'B' || (d.type === 'N' && d.kind === 'melee') ? 1 : d.type === 'M' ? 3 : 2 });
    if (d.au) need[d.type] += 100 / (d.cd / d.au) ;
  }
  if (!COMPS.some(c => lo.items[c].some(i => i.g === 1))) for (const c of COMPS) for (const i of lo.items[c]) if (i.g === 2) i.g = 1;
  if (calc(ch, lo).tons > ch.tons - 2) lo.eng = 'eng' + WC(ch) + 0;
  const put = (x, cs) => { for (const c of cs) if (!whyNot(ch, lo, c, x)) { lo.items[c].push({ id: x }); return true; } return false; };
  for (const a of ['B', 'M']) for (let n = need[a] ? Math.max(1, Math.min(5, Math.round(need[a] / 100))) : 0; n > 0; n--) put('ammo' + a, ['LL', 'RL', 'LT', 'RT', 'LA', 'RA']);
  if (ch.bare) return lo;
  for (let n = 0; n < 4 + CLS[WC(ch)].i * 2; n++) put('hs', ['CT', 'RT', 'LT', 'LA', 'RA']);
  for (const c of COMPS) while (lo.arm[c] < maxArmour(ch, c) && calc(ch, lo).tons + 5 / ARM_PER_TON <= ch.tons) lo.arm[c] += 5;
  while (put('hs', ['LT', 'RT', 'CT', 'LA', 'RA'])) if (calc(ch, lo).tons > ch.tons - 1) break;
  return lo;
}
