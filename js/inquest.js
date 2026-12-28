// Cold Steel: The Inquest, the seventh campaign, told from the last day to the first. A day is not won by fighting but by matching the record: every line of it must be true when you leave.
// S.inquest: st missions done, sc scenes seen, bad lines that were wrong on each day (one is allowed and becomes a contradiction), end bits of endings seen, who fired first on day four (1 Rook, 2 you), way what was done at the gate (bit 1 let them go, 2 shut it). Storyboard: https://claude.ai/artifact/ApJexKJPrXpZN3FS1K8RSd
// A mission has record: lines [text(B) or text, state(B)] where state is 1 true, 0 still open, -1 can no longer come true; hull: the machine that morning, [armour, structure] left per section, 0 is gone; rounds in the left arm.
const INQ_PREMISE = 'Fifty-one trucks left a yard with two mechs to guard them. Nine days later you walked out of the ice alone. Three officers want to know what happened, and they want it in order, starting with the end.';
const INQ_ROOK = palOf('#e4ddcc', '#8a3a30', 'gRed'), INQ_AU = 2.4, INQ_LEAVE = 2.5, INQ_PIER = 5;
// The witness's Bastion: a cannon in the right arm, the field gun in the left, both from the same crates, and a small laser that needs no ammunition.
const inqLo = () => { const lo = { ...stock('bastion'), paint: 3 }; lo.items = Object.fromEntries(COMPS.map(c => [c, []])); lo.items.RA = [{ id: 'ac10', g: 1 }]; lo.items.LA = [{ id: 'ac5', g: 1 }]; lo.items.CT = [{ id: 'needle', g: 1 }, { id: 'ammoB', g: 1 }, { id: 'ammoB', g: 1 }]; lo.items.LT = [{ id: 'hs', g: 1 }, { id: 'hs', g: 1 }]; lo.items.RT = [{ id: 'hs', g: 1 }, { id: 'hs', g: 1 }]; return lo; };
const iqRounds = B => Math.round(B.me.ammo.B / INQ_AU), iqBad = B => B.cfg.mission.record.filter(([, f]) => f(B) !== 1).length;
function iqSetup(B, x, y) {
  const m = B.me, M = B.cfg.mission; for (const c of COMPS) { const [a, s] = M.hull[c] || M.hull.all; m.arn[c] *= a; m.str[c] *= s; } m.ammo.B = M.rounds * INQ_AU; m.x = x; m.y = y; m.leg = m.torso = m.aimA = -Math.PI / 2; B.clearAt(x, y, 60); B.cam.x = x; B.cam.y = y; B.away = 0;
}
// The day ends when you stand at the northern edge for a moment. free: whether you may go at all; the first visit names what is still open.
function iqLeave(B, free) {
  const m = B.me; if (m.dead || m.y > 118) { B.away = 0; return ''; } if (!free) { if (B.t > (B.nagT || 0)) { B.nagT = B.t + 6; B.toast('You did not leave yet', '#e8553a'); } return ''; }
  const n = iqBad(B); if (!B.away) { B.toast(n ? `${n} line${n > 1 ? 's' : ''} of the record not true. Stay to leave anyway` : 'The record is true. Stay to leave', n ? '#e8553a' : '#a8f0c8'); Snd.play(n ? 'warn' : 'ok'); } if ((B.away += 1 / 60) < INQ_LEAVE) return ''; B.bad = n; B.file = B.cfg.mission.record.map(([, f], i) => [B.cfg.mission.lines[i], f(B) === 1]); if (n > 1) { B.fail = 'Two lines or more were wrong'; return 'loss'; } return 'win';
}
// The bridge falls: open water where it was, and nobody left on it.
function iqDrop(B) {
  const b = B.plan.bridge[0], mid = MAPW / 2; for (const m of [...B.mechs]) if (!m.dead && B.trench(m.x, m.y) === 'bridge') B.kill(m, null); B.plan.bridge = [-9999];
  for (let y = (b - 88) >> 2; y < (b + 88) >> 2; y++) for (let x = (mid - 330) >> 2; x < (mid + 330) >> 2; x++) { const X = x * 4 + 2, Y = y * 4 + 2; if (B.trench(X, Y) !== 'deep') continue; const q = B.layPaint(X, Y, hash(x, y, 5)); if (!q) continue; const C = GROUND[q[0]] || GROUND.water; B.gx.fillStyle = C[clamp(Math.round(2 + q[1] + hash(x, y, 9) - .5), 0, C.length - 1)]; B.gx.fillRect(x * 4, y * 4, 4, 4); }
  B.mini(); B.navDirty = true; B.shake = 12; for (let i = 0; i < 7; i++) B.boom(mid + $rand(-80, 80), b + $rand(-50, 50), $rand(24, 44)); for (let i = 0; i < 40; i++) B.part(mid + $rand(-80, 80), b + $rand(-60, 60), $rand(4, 40), $rand(1, 2), 'smoke', $rand(10, 22), '#9ab8b8', $rand(-20, 20), 0, $rand(20, 60)); Snd.play('crash'); Snd.play('boom'); B.fallen = true; B.toast('The bridge is down', '#a8f0c8');
}
// Rook, on your left. iqWalk keeps that place; in a fight the computer pilot does what it does.
function iqRook(B, x, y) { const r = B.rook = B.join('templar', 0, x, y, { pal: INQ_ROOK, name: 'Tamsin Rook', hp: 1.25 }); r.leg = r.torso = -Math.PI / 2; return r; }
function iqWalk(B) { const m = B.me, r = B.rook; if (r.dead) return; const x = clamp(m.x + Math.sin(m.leg) * 95, 80, MAPW - 80), y = clamp(m.y - Math.cos(m.leg) * 95, 100, MAPH - 80); r.ai.goal = Math.hypot(m.x - r.x, m.y - r.y) > 190 ? [x, y] : null; }
// A pack comes from somewhere around the player and goes for one machine first.
function iqPack(B, ids, at, hp) { const a0 = $rand(0, TAU); ids.forEach((id, j) => { const a = a0 + j * 1.1, x = clamp(B.me.x + Math.cos(a) * 520, 90, MAPW - 90), y = clamp(B.me.y + Math.sin(a) * 520, 110, MAPH - 90), e = B.join(id, 1, x, y, { pal: ENEMY_PAL[j], name: 'Hunter', hp }); e.ai.order = at; e.ai.goal = [at.x, at.y]; e.iq = at; B.pack.push(e); }); for (const e of B.pack) if (!e.dead && e.iq) e.ai.goal = [e.iq.x, e.iq.y]; Snd.play('warn'); }
// Day four: who breaks the white flag, 1 Rook, 2 you.
function iqFirst(B, who) { B.who = who; B.whoT = B.t; for (const e of B.pack) e.ai.passive = false; B.rook.ai.passive = false; B.toast(who > 1 ? 'You fired first' : 'Rook fired first', '#e8553a'); Snd.play('warn'); if (who < 2) { B.shot = true; const e = B.pack[0]; B.wound(e, 12, 0, -1, e.x, e.y, B.rook); B.burst(e.x, e.y, 14, '#f0c060', 90, 70, 20); } B.say('Tamsin Rook', who > 1 ? '{n}! What did you do that for?' : 'I am sorry. I am sorry. They were so close to you.'); }
// Day three: a shell on the hospital truck. From the one place it cuts the coupling, from anywhere else it does not.
function iqWard(B) { if (B.struck) return; B.struck = true; const h = B.hosp; if (B.lamp) { B.eased = true; B.vGone(h); B.boom(h.x, h.y, 26); B.toast('The pin is out. The road is open', '#a8f0c8'); B.say('Nurse', 'We are moving! We are in the ditch and we are fine! Tell them to drive!'); if (B.afloat > 15) B.say('Examiner', `The file says fifteen. I count ${B.afloat}. How very inconvenient.`); } else { B.boom(h.x, h.y, 60); B.ignite?.(h); B.toast('Not from here', '#e8553a'); B.say('Tamsin Rook', '{n}. {n}, that was the side with the beds.'); } }
// Day two: thirty mechs have their reason.
function iqSpring(B, why) { B.fail = why; B.sprung = B.t + 3; for (const e of B.pack) e.ai.passive = false; B.shake = 8; B.toast('They have a reason now', '#e8553a'); Snd.play('warn'); }
// Who sits in the trucks of day five.
const INQ_WHO = ['Six of us and a stove. The stove is lit.', 'The schoolteacher here. Nineteen, and they are all being very good.', 'It is only the paymaster. I have the box. Do you want the box?', 'Nobody in here but the dogs and me.', 'Water. This is the water truck. I just think you should know that.', 'Two brothers. We are not speaking, but we would like to go on not speaking.', 'The band. We still have the drum.', 'Three old people and a door. It was a good door.', 'I am the one who sold you the bad oil. I know. I know.', 'Bakers. We have been up since three.', 'A bride. Do not ask. There is a groom in truck four, or there was a dog.', 'Records. The parish records. Everybody who was ever born there.', 'The clerk. I have been writing all this down for the court.', 'Eleven miners. We can dig, if it comes to that.', 'It is just me. Go to somebody else, if there is somebody else.'];
Object.assign(PROPS, {
  iqflag: { w: 12, d: 12, h: 66, hp: 130, hard: 9, rub: 'wood', draw() { G.box(0, 0, 0, 10, 10, 3, MAT.stone); G.tube([0, 0, 3], [0, 0, 64], 1.2, 1, MAT.wood, 6); G.box(11, 0, 44, 20, 1.4, 16, INQ_ROOK.a, 0, .96, .96); } },
  iqward: { w: 92, d: 40, h: 34, hp: 400, hard: 9, rub: 'rust', draw() { for (const x of [-34, -20, 18, 34]) for (const y of [-15, 15]) G.box(x, y, 0, 10, 5, 9, MAT.dark); G.box(-8, 0, 7, 62, 32, 24, MAT.bone, 'p'); G.box(36, 0, 6, 20, 28, 17, MAT.rust, 'p'); for (const y of [-16.4, 16.4]) { G.box(-8, y, 14, 14, .8, 4, MAT.gRed); G.box(-8, y, 9, 4, .8, 14, MAT.gRed); } G.box(-8, 0, 31, 16, 5, .6, MAT.gRed); G.box(-8, 0, 31, 5, 16, .6, MAT.gRed); } },
});
const INQ = [
  {
    title: 'The Last of It', day: 'Day nine', biome: 'arctic', weather: 'clear', won: 'And that was the end', dark: 'Broken', foe: crew(.36, .7), rounds: 11,
    hull: { all: [.35, .85], CT: [.55, 1], HD: [.6, 1], LA: [.5, 1], RA: [0, 0], LL: [.4, 1], RL: [.4, 1] },
    brief: 'The court begins with the end. Day nine, northern ice. You have one arm, no map and eleven rounds. A Templar with white paint and a red shoulder stands in the road. It has been waiting for you, and it does not fire first.',
    after: 'The Examiner wrote it down and blotted it. "And who was that?" the Examiner asked. You said you would rather come to that in its place. "Very well," the Examiner said. "The day before."',
    lines: ['The Templar does not get up', 'You walk north'],
    record: [['The Templar does not get up', B => B.rook.dead ? 1 : 0], ['You walk north', B => B.rook.dead && B.me.y <= 118 ? 1 : 0]],
    setup(B) {
      iqSetup(B, 900, 1130); B.gone = { map: 1 }; const r = B.rook = B.post('templar', 900, 560, { pal: INQ_ROOK, name: 'White Templar', hp: .9, diff: this.foe }); r.torso = r.leg = Math.PI / 2; r.ai.passive = true; for (const c of COMPS) { r.arn[c] *= .35; r.str[c] *= .65; } r.full = wear(r); for (const [x, y] of [[700, 480], [1120, 520], [760, 820], [1060, 860]]) B.erect('ice', x, y, 90, 40);
      B.say('Examiner', 'Eleven rounds, one arm. Those are your own words. Go on.');
    },
    tick(B) {
      const r = B.rook, m = B.me; if (r.ai?.passive && !r.dead) { r.aimA = r.torso = Math.atan2(m.y - r.y, m.x - r.x); r.vis = Math.hypot(m.x - r.x, m.y - r.y) < 420 || r.vis; if (B.t > 14 && B.once('a')) B.say('White Templar', 'You took your time.'); if (B.t > 34 && B.once('b')) B.say('White Templar', 'I am not going to start it. You know that.'); if (wear(r) > r.full + .004) { r.ai.passive = false; r.ai.goal = null; r.ai.order = m; B.toast('It fires back', '#e8553a'); Snd.play('warn'); B.say('White Templar', 'All right. All right, then.'); } }
      if (!r.ai?.passive && !r.dead) r.ai.goal = Math.hypot(m.x - r.x, m.y - r.y) > 220 ? [m.x, m.y] : null;
      if (!iqRounds(B) && !r.dead && B.once('dry')) { B.say('Examiner', 'And after the eleventh?'); B.toast('No rounds. The small laser still works', '#f0c876'); } if (r.dead && B.once('end')) { B.say('White Templar', 'Tell them it was the snow.'); } return iqLeave(B, r.dead);
    },
    goal: B => B.rook.dead ? 'Walk north' : `Day nine. Rounds ${iqRounds(B)}`, marks: B => B.rook.dead ? [{ x: B.me.x, y: 60 }] : [B.rook],
  },
  {
    title: 'Eleven Rounds', day: 'Day eight', biome: 'arctic', weather: 'snow', won: 'Eleven rounds', foe: crew(.2, .5), rounds: 90,
    hull: { all: [.6, .95], CT: [.8, 1], HD: [.9, 1], RA: [0, 0] },
    brief: 'Day eight, a pass in the northern ice, in a blizzard. Six hunters followed you in and none came out. You began with ninety rounds. The next morning you had eleven. The court has counted the cases in the snow and would like the number to be right.',
    after: '"Seventy-nine," the Examiner said. "For six machines." You said that some of it was for company. It is very quiet in a blizzard.',
    lines: ['Nobody else leaves the pass', 'Eleven rounds remain'],
    record: [['Nobody else leaves the pass', B => B.pack.every(e => e.dead) && !B.due ? 1 : 0], [B => `Eleven rounds remain: ${iqRounds(B)}`, B => { const n = iqRounds(B); return n === 11 ? 1 : n > 11 ? 0 : -1; }]],
    setup(B) { iqSetup(B, 900, 1180); B.pack = []; B.due = 3; B.next = 9; B.say('Examiner', 'Ninety that morning. Eleven the next. Nobody is accusing you of anything. Yet.'); },
    tick(B) {
      if (B.due && (B.t > B.next || B.t > 5 && B.pack.length && B.pack.every(e => e.dead))) { const i = 3 - B.due--; B.next = B.t + 50; [['jackal', 'jackal'], ['harrow', 'jackal'], ['templar', 'jackal']][i].forEach((id, j) => { const a = -Math.PI / 2 + (j * 2 - 1) * (.9 + i * .5), x = clamp(B.me.x + Math.cos(a) * 520, 100, MAPW - 100), y = clamp(B.me.y + Math.sin(a) * 520, 110, MAPH - 90), e = B.join(id, 1, x, y, { pal: ENEMY_PAL[i], name: 'Hunter', hp: .55 }); for (const c of COMPS) e.str[c] *= .6; e.ai.order = B.me; B.pack.push(e); }); B.toast(['Something in the snow', 'Two more behind it', 'The last two'][i], '#e8553a'); Snd.play('warn'); }
      for (const e of B.pack) if (!e.dead) e.ai.goal = [B.me.x, B.me.y]; const n = iqRounds(B), done = !B.due && B.pack.every(e => e.dead); if (n <= 20 && n > 11 && B.once('n')) B.toast('Twenty rounds. Eleven of them are for tomorrow', '#f0c876'); if (n < 11 && B.once('low')) { B.toast('Too few rounds for tomorrow', '#e8553a'); B.say('Examiner', 'That does not agree with your earlier statement.'); }
      if (done && B.once('done')) B.say('Quill', n > 11 ? `That was the last one, {n}. The file says eleven, and you have ${n}. The snow does not mind being shot at.` : 'That was the last one, {n}. Go north while it is quiet.'); return iqLeave(B, done);
    },
    goal: B => { const k = B.pack.filter(e => e.dead).length, n = iqRounds(B); return !B.due && k === 6 ? n > 11 ? `Fire ${n - 11} more rounds, then go north` : 'Go north' : `Day eight. Hunters ${k}/6`; }, marks: B => { const a = B.pack.filter(e => !e.dead); return a.length ? a : B.due ? [] : [{ x: B.me.x, y: 60 }]; },
  },
  {
    title: 'The Right Arm', day: 'Day seven', biome: 'forest', weather: 'clear', map: 'cross', spans: 1, seed: 70007, won: 'You are on the wrong side', foe: crew(.2, .5), rounds: 110,
    hull: { all: [.85, 1] },
    brief: 'Day seven, the pines. Nine trucks cross the last bridge, and nobody has seen them since. The bridge falls behind them, and only the cannon in your right arm can do that. By evening the arm is gone, and nothing else you will need tomorrow. Hold the bridge, break its tower, then find somebody to take the arm off. Turn your right side to them.',
    after: '"You destroyed the bridge from this side," the Examiner said. You said yes. "So the trucks were over there, and you were over here." You said yes, that was how bridges worked. Nobody laughed, except Quill, once.',
    lines: ['Nine trucks are across', 'The bridge is down', 'The right arm is gone', 'Both legs work'],
    record: [[B => `Nine trucks are across: ${B.over9}`, B => B.over9 === 9 ? 1 : B.lost9 || B.fallen ? -1 : 0], ['The bridge is down', B => B.fallen ? 1 : B.me.str.RA <= 0 ? -1 : 0], [B => B.me.str.RA > 0 ? `The right arm is gone: ${Math.ceil((B.me.arn.RA + B.me.str.RA) / (B.me.arx.RA + B.me.stx.RA) * 100)}% left` : 'The right arm is gone', B => B.me.str.RA <= 0 ? 1 : 0], ['Both legs work', B => B.me.str.LL > 0 && B.me.str.RL > 0 ? 1 : -1]],
    setup(B) {
      const y = B.plan.bridge[0], mid = MAPW / 2; iqSetup(B, 560, clamp(y - 150, 160, MAPH - 160)); B.over9 = B.lost9 = 0; let px = mid - 330; while (px < mid && !B.trench(px + 40, y - 90)) px += 8; B.pier = B.erect('gantry', px, y - 92, 1e5, 30); B.pier.keep = true; B.pier.n = INQ_PIER; B.bas = 0;
      B.van = Array.from({ length: 9 }, (_, i) => { const v = B.join('crawler', 0, 330 - (i / 3 | 0) * 110, y + (i % 3 - 1) * 52, { pal: ALLY_PAL[i % 2], name: 'Truck ' + (i + 1), hp: 1.7 }); v.ai.passive = true; v.st.speed *= 1.5; return v; }); B.say('Quill', 'Nine trucks, one bridge, {n}. Keep them off the wheels until the last one is over.');
    },
    fired(B, m, D) { if (m === B.me && D.id === 'ac10') B.big = B.t; },
    tick(B) {
      const y = B.plan.bridge[0], mid = MAPW / 2, m = B.me, P = B.pier;
      B.van.forEach((v, i) => { if (v.gone) return; if (v.dead) { v.gone = true; B.lost9++; B.toast(v.name + ' is lost', '#e8553a'); return; } v.ai.goal = B.t > 4 + (i / 3 | 0) * 4 && !B.fallen ? [MAPW - 70, y > 0 ? y : v.y] : [v.x, v.y]; if (v.x > mid + 250 && !v.over) { v.over = true; B.over9++; if (B.over9 === 9) { B.say('Quill', 'That is nine. Now the tower, {n}. The big gun.'); Snd.play('ok'); } } if (v.x > MAPW - 150) { v.gone = true; B.mechs.splice(B.mechs.indexOf(v), 1); } });
      for (const [i, t, ids, dy] of [[0, 6, ['jackal', 'rockets'], -1], [1, 20, ['jackal', 'whippet'], 1], [2, 36, ['jackal', 'rockets'], -1]]) if (B.t > t && B.once('r' + i)) { ids.forEach((id, j) => { const e = B.join(id, 1, 200 + j * 110, dy < 0 ? 110 : MAPH - 90, { pal: ENEMY_PAL[i] }); e.ai.goal = [420, y > 0 ? y : m.y]; }); B.toast('Raiders on the road', '#e8553a'); }
      // Only a hit from the big gun counts at the tower; everything else is put right again.
      if (!B.fallen) { const d = 1e5 - P.hp; P.hp = 1e5; if (d > 14 && B.t - (B.big ?? -9) < 1.6 && B.t > (B.pierT || 0)) { B.pierT = B.t + .5; P.n--; B.burst(P.x, P.y, 14, '#f0c060', 90, 70, 20); B.toast(P.n ? `The tower gives: ${INQ_PIER - P.n} of ${INQ_PIER}` : 'The tower goes', '#f0c876'); if (!P.n) { P.hp = 1; B.hurt(P, 9, m); iqDrop(B); B.say('Quill', B.over9 === 9 ? 'They are over there and you are over here, {n}. I hope you had a reason.' : 'It is down. There were still people on this side of it.'); } } else if (d > 4 && B.t > (B.pierS || 0)) { B.pierS = B.t + 8; B.toast('Too light. The right arm has the gun for this', '#f0c876'); } }
      // Somebody to take the arm off: as many as it needs, one at a time.
      const on = m.str.RA > 0; if ((B.over9 + B.lost9 === 9 || B.fallen || B.t > 75) && on && B.bas < 4 && (!B.gun || B.gun.dead) && B.t > (B.gunT ||= B.t + 5)) { B.gunT = 0; B.bas++; const e = B.gun = B.join('bastion', 1, 120, clamp(m.y + (m.y > MAPH / 2 ? -330 : 330), 120, MAPH - 100), { pal: ENEMY_PAL[0], name: 'Hunter', diff: crew(.42, .8) }); e.ai.order = m; e.ai.goal = [m.x, m.y]; B.toast('A Bastion comes down the road', '#e8553a'); Snd.play('warn'); if (B.once('gun')) B.say('Examiner', 'And this is the machine that took your arm. The right one. Only the right one.'); }
      if (B.gun && !B.gun.dead) B.gun.ai.goal = [m.x, m.y]; if (!on && B.once('arm')) { B.say('Quill', B.fallen ? 'Your arm is in a tree, {n}. Go north. Please go north.' : 'That was the arm with the gun in it, {n}. How will you do the bridge now?'); } return iqLeave(B, !on || B.bas > 3 && B.gun.dead);
    },
    goal: B => { const m = B.me; return m.str.RA <= 0 ? 'Go north' : B.over9 + B.lost9 < 9 && !B.fallen ? 'Day seven. Guard the trucks' : !B.fallen ? `Shoot the bridge tower with the right arm ${INQ_PIER - B.pier.n}/${INQ_PIER}` : 'Turn your right side to the Bastion'; },
    marks: B => { const m = B.me; if (m.str.RA <= 0) return [{ x: m.x, y: 60 }]; if (B.over9 + B.lost9 < 9 && !B.fallen) return B.van.filter(v => !v.dead && !v.gone).slice(-1); return B.fallen ? B.gun && !B.gun.dead ? [B.gun] : [] : [B.pier]; },
  },
  {
    title: 'Who Was Driving', day: 'Day six', biome: 'forest', weather: 'storm', map: 'open', seed: 60006, night: '#06101c78', won: 'Rook went north', foe: crew(.2, .4), rounds: 130,
    hull: { all: [.9, 1] },
    brief: 'Day six, the pines, rain, night. The white Templar walks on your left. The pilot is called Tamsin Rook, talks too much, and has covered that side of you since the yard. Hunters are coming for the pair of you. The record says that Rook lived through the night, and that Rook went north without you. Rook has not heard about the second part.',
    after: '"So you knew the machine," the Examiner said. You said you knew the machine. The Examiner waited. Rain ran down the inside of the window. "Shall we go on?" the Examiner said, in quite a different voice.',
    lines: ['Rook is alive', 'Rook is not with you'],
    record: [['Rook is alive', B => B.rook.dead ? -1 : 1], [B => B.off ? 'Rook is not with you' : 'Rook is still with you', B => B.off ? 1 : B.rook.dead ? -1 : 0]],
    act: () => 'Order',
    use(B) { if (B.off || B.rook.dead) return; if (!B.quiet) return B.say('Tamsin Rook', 'Later! They are in the trees!'); const L = ['North? Alone? No.', 'You have one good side, {n}, and I am standing on the other one. No.', 'Ask me again in the morning. The answer is no, but I like the company.'], i = B.asked = (B.asked || 0) + 1; B.say('Tamsin Rook', L[Math.min(i, 3) - 1]); if (i === 3) B.say('Quill', 'Orders will not do it, {n}. Rook would have to believe that you mean it. Rook would have to see the front end of your gun.'); },
    setup(B) { iqSetup(B, 900, 980); iqRook(B, 790, 1000); B.pack = []; B.due = 4; B.next = 7; B.shown = 0; B.say('Tamsin Rook', 'Left side is mine, {n}. Did I tell you about the goat? I will tell you about the goat.'); },
    fired(B, m) {
      const r = B.rook; if (m !== B.me || !B.quiet || r.dead || B.shown > 2 || B.t < (B.showT || 0) || Math.hypot(r.x - m.x, r.y - m.y) > 430 || Math.abs(angDiff(m.torso, Math.atan2(r.y - m.y, r.x - m.x))) > .3) return;
      B.showT = B.t + 1.1; B.shown++; B.wound(r, 7, Math.cos(m.torso), Math.sin(m.torso), r.x, r.y, null); B.burst(r.x, r.y, 10, '#f0c060', 80, 60, 20); B.say('Tamsin Rook', ['Careful! That was nearly me.', '{n}? {n}, put it down.', 'All right. All right, then.'][B.shown - 1]); if (B.shown === 3) { r.ai.goal = [r.x, 70]; B.toast('Rook turns north', '#f0c876'); }
    },
    tick(B) {
      const m = B.me, r = B.rook; if (B.due && (B.t > B.next || B.t > 12 && B.pack.every(e => e.dead))) { const i = 4 - B.due--; B.next = B.t + 34; iqPack(B, [['jackal', 'harrow'], ['templar', 'jackal'], ['harrow', 'harrow'], ['templar', 'harrow']][i], r, .62); B.toast(i < 3 ? 'Hunters in the trees. They want Rook' : 'The last two', '#e8553a'); }
      if (!B.quiet && !B.due && B.pack.every(e => e.dead)) { B.quiet = true; if (!r.dead) { B.say('Tamsin Rook', 'That is all of them. Now, the goat.'); B.say('Quill', 'The file says Rook went north alone, {n}. Ask nicely.'); } }
      // An empty gun cannot be shown: Rook leaves a few shells rather than let the day hang.
      if (B.quiet && !r.dead && B.shown < 3 && B.me.ammo.B < 4 * INQ_AU && B.me.str.LA > 0) { B.me.ammo.B = 8 * INQ_AU; if (B.once('spare')) B.say('Tamsin Rook', 'You are dry. Here, take eight of mine. You will only waste them.'); }
      if (!r.dead && !B.off) { if (B.shown > 2) { r.ai.goal = [r.x, 70]; r.ai.passive = true; r.ai.tgt = null; if (r.y < 112) { B.off = true; B.mechs.splice(B.mechs.indexOf(r), 1); B.say('Tamsin Rook', 'It was a good goat.'); } } else iqWalk(B); }
      return iqLeave(B, B.quiet && (B.off || r.dead));
    },
    goal: B => { const r = B.rook; return !B.quiet ? `Day six. Protect Rook, ${B.pack.filter(e => e.dead).length}/8` : B.off || r.dead ? 'Go north' : B.shown > 2 ? 'Let Rook go' : (B.asked || 0) > 2 || B.shown ? `Show Rook the gun ${B.shown}/3` : 'Make Rook go'; },
    marks: B => !B.quiet ? [B.rook] : B.off || B.rook.dead ? [{ x: B.me.x, y: 60 }] : [B.rook],
  },
  {
    title: 'Nine Trucks', day: 'Day five', biome: 'waste', weather: 'sand', map: 'open', seed: 50005, won: 'Nine by dark', foe: crew(.12, .42), rounds: 130,
    hull: { all: [.94, 1] },
    brief: 'Day five, the Red Waste, dust. Fifteen trucks this morning, nine by dark. The record gives the number and not the names. Each truck will tell you over the radio who is in it. You can reach most of them. You are not supposed to.',
    after: '"How did you choose?" the Examiner asked. It was the first question that was not written down in front of them. You said that some of them had very quiet radios.',
    lines: ['Nine trucks reach the pines', 'Rook is alive'],
    record: [[B => `Nine trucks reach the pines: ${15 - B.gone5} left`, B => { const n = 15 - B.gone5, k = B.left + B.van.filter(v => v.hunt).length; return n < 9 || n - k > 9 ? -1 : k || B.van.some(v => !v.over && !v.gone) ? 0 : 1; }], ['Rook is alive', B => B.rook.dead ? -1 : 1]],
    setup(B) {
      const y = B.lane = MAPH / 2; for (let x = 40; x < MAPW; x += 50) B.clearAt(x, y, 62); iqSetup(B, 620, y + 110); iqRook(B, 540, y + 150); B.gone5 = 0; B.left = 10; B.next = 12;
      B.van = Array.from({ length: 15 }, (_, i) => { const v = B.join('crawler', 0, 300 - (i / 3 | 0) * 58, y + (i % 3 - 1) * 48, { pal: ALLY_PAL[i % 2], name: 'Truck ' + (i + 1), hp: 40 }); v.no = i; v.ai.passive = true; v.st.speed *= 1.25; return v; }); B.say('Examiner', 'Fifteen in the morning. Nine in the evening. Take your time.');
    },
    tick(B) {
      const m = B.me; for (const v of [...B.van]) {
        if (v.over || v.gone) continue; if (v.dead) { v.gone = true; B.gone5++; for (const e of v.hunt?.pack || []) { e.ai.order = null; e.ai.passive = true; e.flee = true; } v.hunt = null; B.toast(`${v.name} is gone. ${15 - B.gone5} left`, '#e8553a'); continue; } const H = v.hunt; v.ai.goal = H || B.t < 3 + v.no * 6 ? [v.x, v.y] : [MAPW - 60, B.lane];
        if (H) { for (const e of H.pack) { const near = Math.hypot(e.x - m.x, e.y - m.y) < 270; e.ai.order = near ? m : v; } if (H.pack.every(e => e.dead)) { v.hunt = null; v.safe = true; B.say(v.name, pick(['Still here. Still here!', 'You came. We had a bet on it.', 'Thank you. Thank you. Drive, you idiot.'])); continue; } if (H.pack.some(e => !e.dead && Math.hypot(e.x - v.x, e.y - v.y) < 240) && (H.k -= 1 / 60 / 15) <= 0) { v.hunt = null; v.gone = true; B.gone5++; for (const e of H.pack) if (!e.dead) { e.ai.order = null; e.ai.passive = true; e.flee = true; } B.kill(v, null); B.toast(`${v.name} is gone. ${15 - B.gone5} left`, '#e8553a'); } }
        else if (v.x > MAPW - 140) { v.over = true; B.mechs.splice(B.mechs.indexOf(v), 1); }
      }
      for (const e of [...B.mechs]) if (e.flee && !e.dead) { e.ai.tgt = null; e.ai.goal = [e.x, e.y < B.lane ? 90 : MAPH - 70]; if (e.y < 125 || e.y > MAPH - 110) B.mechs.splice(B.mechs.indexOf(e), 1); }
      if (B.left && B.t > B.next) { const c = B.van.filter(v => !v.gone && !v.over && !v.hunt && !v.safe && v.x > 420 && v.x < MAPW - 330), v = c.length && pick(c); if (v) { B.next = B.t + 9.5; const up = B.left-- & 1 ? -1 : 1; v.hunt = { k: 1, pack: ['jackal', B.left % 3 ? 'jackal' : 'harrow'].map((id, j) => { const e = B.join(id, 1, v.x + j * 90 - 45, B.lane + up * 330, { pal: ENEMY_PAL[j], hp: .6, name: 'Raider' }); e.ai.order = v; return e; }) }; B.say(v.name, INQ_WHO[v.no]); Snd.play('warn', .6); } else if (!B.van.some(v => !v.gone && !v.over && !v.safe)) B.left = 0; }
      iqWalk(B); if (B.gone5 === 6 && B.left && B.once('six')) B.toast('Nine left. Lose no more', '#f0c876'); return iqLeave(B, !B.left && !B.van.some(v => !v.gone && !v.over));
    },
    paintOver(B, x) { for (const v of B.van) if (v.hunt && !v.dead) vBar(B, x, v.x, v.y, 34, v.hunt.k); },
    goal: B => !B.left && !B.van.some(v => !v.gone && !v.over) ? 'Go north' : `Day five. Attacks to come ${B.left}`, marks: B => { const a = B.van.filter(v => v.hunt); return a.length ? a : !B.left && !B.van.some(v => !v.gone && !v.over) ? [{ x: B.me.x, y: 60 }] : [B.van.find(v => !v.gone && !v.over) || B.rook]; },
  },
  {
    title: 'Adjourned', day: 'Today', biome: 'city', wet: true, weather: 'clear', map: 'open', seed: 66066, won: 'The court will hear day four', dark: 'Dismissed', foe: crew(.12, .3), rounds: 0,
    hull: { all: [.3, .8], CT: [.5, 1], HD: [.6, 1], RA: [0, 0] }, record: [], lines: ['Nothing. This has not happened yet'], scenery: [['car', 26], ['wall', 22], ['statue', 4]],
    brief: 'The hearing, today. Somebody has sent four mechs to the courthouse, so that you do not get to day four. They wheeled your wreck in on the first morning, as evidence: one arm, no ammunition, tag on the left leg. Nothing here has happened yet. There is no record to match, and nobody to tell you what to do.',
    after: 'The Examiner climbs out from under the bench and looks for the pencil. "Let the record show," the Examiner says, and stops, because it cannot yet. Then: "Who would not want us to reach the fourth day?" You have an idea. So does Quill, who has not said a word all afternoon.',
    setup(B) {
      const x = 896, y = 660; iqSetup(B, x, y + 120); B.clearAt(x, y, 150); B.court = B.vSet('chapel', x, y - 20, 1e6); B.court.hold = 1; B.pack = [];
      B.ex = [['Exhibit A. One arm, right', -330, -40], ['Exhibit B. Shells, unspent', 330, -70], ['Exhibit C. Plate, white', 40, 330]].map(([n, a, b], i) => { B.clearAt(x + a, y + b, 60); const o = B.vSet('crate', x + a, y + b, 1e6); return Object.assign(o, { n, i, k2: 0 }); });
      B.say('Examiner', 'We will adjourn. Under the tables, I think.');
    },
    tick(B) {
      const m = B.me; if (B.t > 7 && B.once('four')) { [['jackal', -1, -.6], ['jackal', 1, -.5], ['harrow', -1, .7], ['templar', 1, .8]].forEach(([id, a, b]) => { const e = B.join(id, 1, 896 + a * 800, 660 + b * 560, { pal: ENEMY_PAL[2], name: 'Nobody', hp: .7 }); B.pack.push(e); }); B.toast('Four mechs, no markings', '#e8553a'); Snd.play('warn'); }
      for (const e of B.pack) if (!e.dead) { e.ai.goal = [B.court.x, B.court.y + 70]; if (Math.hypot(e.x - B.court.x, e.y - B.court.y) < 190) { B.court.hold -= 1 / 60 / 85; if (Math.random() < .02) B.burst(B.court.x + $rand(-40, 40), B.court.y, 8, '#d8ccb0', 80, 60, 40); if (B.once('hit')) B.say('Examiner', 'They are hitting the building. Is that allowed?'); } }
      for (const o of B.ex) if (!o.got) { if (Math.hypot(m.x - o.x, m.y - o.y) < 66) { if ((o.k2 += 1 / 60 / 2.2) >= 1) { o.got = true; Snd.play('ok'); if (o.i === 0) { m.str.RA = m.stx.RA * .9; m.arn.RA = m.arx.RA * .8; B.toast('Your right arm, with the tag still on it', '#a8f0c8'); } if (o.i === 1) { m.ammo.B = 90 * INQ_AU; B.toast('Ninety shells', '#a8f0c8'); } if (o.i === 2) { for (const c of COMPS) if (m.str[c] > 0) m.arn[c] = Math.max(m.arn[c], m.arx[c] * .75); B.toast('White plate. It fits', '#a8f0c8'); B.say('Quill', 'That is off the other machine, {n}. I am sorry. It fits.'); } B.vGone(o); if (B.once('ex')) B.say('Examiner', 'Is the witness removing the evidence?'); } } else o.k2 = Math.max(0, o.k2 - .01); }
      if (B.t > 26 && !B.ex.some(o => o.got) && B.once('tip')) B.say('Quill', 'They kept everything, {n}. It is all in the yard with labels on.'); if (B.court.hold <= 0) { B.fail = 'There is no courthouse any more, and so there is no record'; B.boom(B.court.x, B.court.y, 80); B.vGone(B.court); return 'loss'; } if (B.pack.length && B.pack.every(e => e.dead)) { B.bad = 0; return 'win'; } return '';
    },
    paintOver(B, x) { for (const o of B.ex) if (!o.got) { const p = B.scr(o.x, o.y, 44); if (p[0] > -99 && Math.hypot(B.me.x - o.x, B.me.y - o.y) < 260) text(x, o.n, p[0] - textW(o.n) / 2 | 0, p[1] | 0, '#ece6d6'); if (o.k2 > .02) vBar(B, x, o.x, o.y, 34, o.k2); } if (B.court.hold > 0 && B.court.hold < 1) vBar(B, x, B.court.x, B.court.y, 124, B.court.hold); },
    goal: () => 'The hearing is adjourned', marks: B => B.cue.tip ? B.ex.filter(o => !o.got) : [B.court],
  },
  {
    title: 'Two Statements', day: 'Day four', biome: 'salt', weather: 'clear', map: 'open', seed: 40004, calm: B => !B.who, won: 'The talks failed', foe: crew(.18, .4), rounds: 130,
    hull: { all: [1, 1] }, scenery: [['bow', 2], ['stack', 12], ['drift', 20], ['srk', 6]],
    brief: 'Day four, the salt. Both sides under a white flag, talking. Quill has given a statement: you fired first. There is also a letter, found in the snow: "It was me. They had walked right up to {n} and I could not bear it." Both cannot be true. Whichever one you play becomes what happened, and the other one becomes a lie.',
    after: 'The Examiner put the two statements side by side and squared the edges. "One of these people is trying to protect you," the Examiner said, "and one of them is not." You asked which. The Examiner said that was what the court had been hoping to hear from you.',
    lines: ['The talks fail', 'Rook fired first, or you did', 'The flag is still standing', 'Rook is alive'],
    record: [['The talks fail', B => B.who ? 1 : 0], [B => ['Rook fired first, or you did', 'Rook fired first', 'You fired first'][B.who], B => B.who ? 1 : 0], ['The flag is still standing', B => B.flag.hp > 0 ? 1 : -1], ['Rook is alive', B => B.rook.dead ? -1 : 1]],
    setup(B) {
      const x = 896, y = 640; B.clearAt(x, y, 300); iqSetup(B, x, y + 250); iqRook(B, x - 90, y + 262); B.rook.ai.passive = true; B.who = 0; B.nerve = 0; B.flag = B.vSet('iqflag', x, y, 130); B.pack = [['templar', -130], ['harrow', -45], ['bastion', 45], ['jackal', 130]].map(([id, a]) => { const e = B.post(id, x + a, y - 210, { pal: ENEMY_PAL[1], name: 'Envoy', hp: .75 }); e.leg = e.torso = Math.PI / 2; e.ai.passive = true; e.vis = true; return e; });
      B.say('Quill', 'I will say it was you, {n}. I saw your gun go up.'); B.say('Tamsin Rook', 'If they come any closer to you I am going to do something stupid.');
    },
    fired(B, m) { if (m === B.me && !B.who) iqFirst(B, 2); },
    tick(B) {
      const m = B.me, r = B.rook; if (!B.who) {
        for (const e of B.pack) { e.aimA = e.torso = Math.atan2(m.y - e.y, m.x - e.x); e.vis = true; } const D = Math.min(...B.pack.map(e => Math.hypot(e.x - m.x, e.y - m.y))); B.nerve = clamp(B.nerve + (D < 170 ? 1 / 60 / 8 : -1 / 60 / 14), 0, 1); r.aimA = r.torso = -Math.PI / 2 + Math.sin(B.t * 9) * .05 * B.nerve;
        if (B.nerve > .35 && B.once('n1')) B.say('Tamsin Rook', '{n}? Come back a bit. Come back.'); if (B.nerve > .75 && B.once('n2')) B.say('Tamsin Rook', 'They are right on top of you.'); if (B.nerve >= 1) iqFirst(B, 1);
        if (B.t > 45 && B.once('tk')) B.toast('The talks are going well', '#e8553a'); if (B.t > 75) { B.fail = 'They shook hands, folded the flag and went home. Everybody would have liked that'; return 'loss'; } return '';
      }
      if (B.t > B.whoT + 14 && B.once('more')) { iqPack(B, ['harrow', 'jackal'], m, .8); B.toast('Two more from the wrecks', '#e8553a'); } for (const e of B.pack) if (!e.dead) e.ai.goal = [m.x, m.y]; iqWalk(B); return iqLeave(B, B.cue.more && B.pack.every(e => e.dead));
    },
    paintOver(B, x) { if (!B.who && B.nerve > .02) vBar(B, x, B.rook.x, B.rook.y, B.rook.hgt / .72 + 16, B.nerve); },
    goal: B => !B.who ? 'Day four. Somebody has to fire first' : B.cue.more && B.pack.every(e => e.dead) ? 'Go north' : `Envoys ${B.pack.filter(e => e.dead).length}/6`, marks: B => !B.who ? [B.flag] : B.cue.more && B.pack.every(e => e.dead) ? [{ x: B.me.x, y: 60 }] : B.pack.filter(e => !e.dead),
  },
  {
    title: 'Friendly Fire', day: 'Day three', biome: 'mire', weather: 'fog', map: 'open', seed: 30003, won: 'Fifteen came out', foe: crew(.24, .5), rounds: 130,
    hull: { all: [1, 1] }, scenery: [['gnarl', 60], ['spore', 16], ['dead', 26], ['rock', 8], ['logs', 8]],
    brief: 'Day three, the bog, fog. Fifty-one trucks went in and fifteen came out. One line in the file is yours: a shell from your gun hit the hospital truck. The record does not say why. It lies across the only road, with everybody else behind it, sinking. Walk around it. Find the one place to stand where the shot is the right thing to do. Then ask yourself when.',
    after: '"You shot the pin out of the coupling," the Examiner said slowly. "In fog." The clerk stopped writing. "Why did you not say so on the first day?" You said nobody had asked about the third day on the first day.',
    lines: ['Your shell hits the hospital truck', 'Fifteen trucks leave the bog'],
    record: [['Your shell hits the hospital truck', B => B.struck ? 1 : 0], [B => B.eased ? `Trucks that leave the bog: ${B.afloat}` : B.struck ? 'Nobody leaves the bog' : `Fifteen trucks leave the bog: ${B.afloat} afloat`, B => B.eased ? B.afloat === 15 ? 1 : -1 : B.struck || B.afloat < 15 ? -1 : 0]],
    setup(B) {
      const x = 1170, y = B.lane = 680; for (let i = 160; i < MAPW; i += 50) B.clearAt(i, y, 60); B.clearAt(x, y, 190); iqSetup(B, 1010, y + 170); iqRook(B, 930, y + 190); B.afloat = 51; B.sinkT = 4; B.pack = []; B.pinA = pick([-2.1, -1.3, -.45, .5, 1.25, 2.05]);
      const h = B.hosp = B.vSet('iqward', x, y, 1e6), H = B.hurt; B.hurt = function (o, d, src) { if (o !== h) return H.call(this, o, d, src); if (src === this.me && this.t - (this.big ?? -9) < 2) iqWard(this); };
      B.van = Array.from({ length: 15 }, (_, i) => { const v = B.join('crawler', 0, x - 105 - i * 62, y + (i & 1 ? 14 : -14), { pal: ALLY_PAL[i % 2], name: 'Truck', hp: 6 }); v.ai.passive = true; v.ai.goal = [v.x, v.y]; v.leg = v.torso = 0; v.st.speed *= 1.4; return v; });
      B.say('Nurse', 'We are across the road and we cannot move. There is a lamp on the coupling. If you can see the lamp, you can see the pin.');
    },
    fired(B, m, D) { if (m === B.me && D.au) B.big = B.t; },
    tick(B) {
      const m = B.me, h = B.hosp, D = Math.hypot(m.x - h.x, m.y - h.y), off = Math.abs(angDiff(Math.atan2(m.y - h.y, m.x - h.x), B.pinA)); B.lamp = !B.struck && off < .3 && D < 340;
      if (!B.struck && B.t > B.sinkT) { B.afloat--; B.sinkT = B.t + (B.afloat > 15 ? 2.5 : B.afloat === 15 ? 45 : 4); if (B.afloat === 40) B.say('Tamsin Rook', 'The back of the column is going under, {n}. I can hear the horns stop.'); if (B.afloat === 15) { B.toast('Fifteen afloat', '#f0c876'); Snd.play('warn'); } if (B.afloat < 15) { const v = B.van.findLast(v => !v.dead && !v.gone); if (v) { v.gone = true; B.smoke(v.x, v.y, 6, 12, '#4a5030'); B.mechs.splice(B.mechs.indexOf(v), 1); } B.toast(`${B.afloat} afloat`, '#e8553a'); } if (!B.afloat) { B.fail = 'The road is empty'; return 'loss'; } }
      if (!B.struck && D < 330 && B.t > (B.hint || 9)) { B.hint = B.t + 9; if (!B.lamp) B.say('Nurse', off > 1.7 ? 'I can hear you. You are on the side with the beds.' : off > .8 ? 'I can see your lights now. You will not see the pin from there.' : 'Nearly. A little further round.'); else if (B.once('lamp')) B.say('Nurse', B.afloat > 15 ? 'That is the lamp. That is it. Say when.' : 'That is the lamp. Now. Please.'); }
      for (const [i, t, ids] of [[0, 18, ['jackal', 'jackal']], [1, 55, ['harrow', 'jackal']], [2, 92, ['templar', 'jackal']]]) if (B.t > t && B.once('p' + i)) { iqPack(B, ids, m, .75); B.toast('Hunters in the fog', '#e8553a'); }
      if (B.eased) for (const v of B.van) if (!v.gone && !v.dead) { v.ai.goal = [MAPW - 60, B.lane]; if (v.x > MAPW - 140) { v.gone = true; B.mechs.splice(B.mechs.indexOf(v), 1); } } iqWalk(B); if (B.rook.dead) { B.fail = 'Rook was alive the next day'; return 'loss'; } return iqLeave(B, B.struck && !B.van.some(v => B.eased && !v.gone && !v.dead));
    },
    paintOver(B, x) { if (!B.lamp) return; const h = B.hosp, p = B.scr(h.x + Math.cos(B.pinA) * 24, h.y + Math.sin(B.pinA) * 14, 14), r = 3 + Math.sin(B.t * 6); if (p[0] < -99) return; x.globalAlpha = .35; x.fillStyle = '#ffd060'; x.fillRect(p[0] - r * 2 | 0, p[1] - r * 2 | 0, r * 4 | 0, r * 4 | 0); x.globalAlpha = 1; x.fillStyle = '#fff4c0'; x.fillRect(p[0] - 1 | 0, p[1] - 1 | 0, 3, 3); },
    goal: B => B.struck ? B.eased && B.van.some(v => !v.gone && !v.dead) ? 'See them out' : 'Go north' : B.lamp ? B.afloat > 15 ? 'The lamp. Fifteen, the file says' : 'Shoot the pin' : 'Day three. Find the lamp on the coupling', marks: B => B.struck ? B.eased && B.van.some(v => !v.gone && !v.dead) ? [] : [{ x: B.me.x, y: 60 }] : [B.hosp],
  },
  {
    title: 'In Good Order', day: 'Day two', biome: 'necro', wet: true, weather: 'clear', map: 'open', seed: 20002, calm: () => true, night: '#080a2438', won: 'Nothing to report', foe: crew(1, 1), rounds: 130,
    hull: { all: [1, 1] }, scenery: [['tomb', 26], ['wall', 8]],
    brief: 'Day two, the old city, rain. Everything works. Everybody is alive. Thirty mechs are waiting along the avenue for somebody to give them a reason, and the log for this day says "nothing to report". Lead the column through. Do not walk close to them, do not point your gun at them, and do not walk into your own trucks. It is the strongest machine you will ever have, and you may not use it.',
    after: '"Nothing to report," the Examiner read. "Thirty mechs." You said they had not reported anything either. For a moment the three officers looked like people who had also, once, walked very quietly past something.',
    lines: ['No shots', 'No damage', 'Fifty-one trucks'],
    record: [['No shots', B => B.loud ? -1 : 1], ['No damage', B => wear(B.me) > .002 ? -1 : 1], ['Fifty-one trucks', B => B.col.some(v => v.dead) ? -1 : 1]],
    setup(B) {
      for (const o of [...B.props]) if (o.x > 260 && o.x < 1530) B.clearAt(o.x, o.y, 20); iqSetup(B, 900, 1235); B.me.leg = B.me.torso = B.me.aimA = 0; B.steps = []; for (let i = 0; i <= 240; i++) B.steps.push([900 - i * 4, 1235]); B.col = []; iqRook(B, 850, 1235); B.rook.ai.passive = true; B.col.push(B.rook);
      for (let i = 0; i < 17; i++) { const v = B.join('crawler', 0, 900 - 100 - i * 44, 1235, { pal: ALLY_PAL[i % 2], name: 'Truck', hp: 1 }); v.ai.passive = true; B.col.push(v); } for (const y of [250, 450, 650, 850, 1050, 1210]) for (const x of [268, 1524]) B.vSet('crypt', x, y, 1e6);
      B.pack = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const y = 1060 - r * 190, x = r & 1 ? 1440 - i * 165 : 350 + i * 165, e = B.post(['templar', 'harrow', 'bastion', 'jackal'][(r + i) % 4], x, y, { pal: ENEMY_PAL[(r + i) % 3], name: 'Waiting' }); e.leg = e.torso = e.aimA = Math.PI / 2; e.ai.passive = true; e.al = 0; e.at0 = [x, y]; B.pack.push(e); if (i < 5) B.vSet('bunker', x + (r & 1 ? -82 : 82), y, 1e6); }
      B.say('Tamsin Rook', 'I count thirty. They are not shooting. Why are they not shooting?'); B.say('Quill', 'Because nobody has given them a reason, {n}. Slowly. Look at the road.');
    },
    fired(B, m) { if (m === B.me && !B.loud) { B.loud = true; iqSpring(B, 'There is a shot in the log now'); } },
    tick(B) {
      const m = B.me, T = B.steps, p = T[0]; if (B.sprung) { if (B.t > B.sprung) return 'loss'; return ''; } for (const e of B.pack) { e.x = e.at0[0]; e.y = e.at0[1]; e.v = 0; }
      if (Math.hypot(m.x - p[0], m.y - p[1]) >= 4) { T.unshift([m.x, m.y]); if (T.length > 420) T.length = 420; }
      B.col.forEach((v, i) => { if (v.dead) return; let d = 58 + i * 44, k = 0; while (k < T.length - 1 && (d -= Math.hypot(T[k][0] - T[k + 1][0], T[k][1] - T[k + 1][1])) > 0) k++; const q = T[k], u = T[Math.max(0, k - 3)], mv = Math.hypot(q[0] - v.x, q[1] - v.y); if (mv > .4) v.phase += mv * .12; v.x += clamp(q[0] - v.x, -2.4, 2.4); v.y += clamp(q[1] - v.y, -2.4, 2.4); v.vx = v.vy = v.v = 0; v.ai.goal = null; if (k > 0 && (u[0] !== q[0] || u[1] !== q[1])) v.leg = v.torso = v.aimA = Math.atan2(u[1] - q[1], u[0] - q[0]); if (i > 3 && Math.hypot(v.x - m.x, v.y - m.y) < 27 && B.t > (B.hornT || 0)) { B.hornT = B.t + 2.5; for (const e of B.pack) e.al += Math.hypot(e.x - v.x, e.y - v.y) < 420 ? .35 : 0; B.toast('Somebody leans on the horn', '#e8553a'); Snd.play('warn'); } });
      for (const e of B.pack) { const D = Math.hypot(e.x - m.x, e.y - m.y), a = Math.atan2(e.y - m.y, e.x - m.x), near = D < 82, gun = D < 185 && Math.abs(angDiff(m.torso, a)) < .24; e.al = clamp(e.al + (near ? 1.1 : gun ? .55 : -.22) / 60, 0, 1); if (e.al > .3) { e.aimA = a + Math.PI; if (B.once('w')) B.toast(near ? 'Too close' : 'Your gun is on it', '#e8553a'); } else e.aimA = Math.PI / 2; if (e.al >= 1) { iqSpring(B, near ? 'You walked too close to one of them' : 'You pointed a gun at one of them'); return ''; } }
      if (m.y < 700 && B.once('half')) B.say('Tamsin Rook', 'I want to hum something. I am not going to. I want it noted.'); return iqLeave(B, true);
    },
    paintOver(B, x) { for (const e of B.pack) if (e.al > .03) vBar(B, x, e.x, e.y, e.hgt / .72 + 14, e.al); },
    goal: () => 'Day two. Lead them through in good order', marks: B => [{ x: B.me.x, y: 60 }],
  },
  {
    title: 'The Convoy Set Out', day: 'Day one', biome: 'yard', weather: 'clear', map: 'open', seed: 10001, night: '#1c100838', won: 'Day one', foe: crew(.24, .4), rounds: 130,
    hull: { all: [1, 1] }, scenery: [['heap', 6], ['cubes', 9], ['car', 14], ['crate', 6]],
    brief: 'Day one, the yard, before light. Lamps, engines, Rook handing round coffee. In your pocket is a sealed order, and by now you know what it says. There is one line on the record. Your mech is whole, the gate is open, and for the first time you could simply break it.',
    after: '"Thank you," said the Examiner. "That is the whole of it, I think." The pencil went down. It was still, somehow, the first day.',
    lines: ['The convoy set out'], record: [['The convoy set out', B => B.shut ? -1 : B.me.y <= 118 ? 1 : 0]],
    act: () => 'Order', use(B) { B.opened = true; B.say('The order', 'The column is to be lost by the tenth day. All of it. The second pilot has not been told. Burn this.'); B.toast('There is a wheel beside the gate', '#f0c876'); },
    setup(B) {
      const G = B.gx0 = 896; for (let y = 120; y < 1180; y += 60) B.clearAt(G, y, 150); iqSetup(B, G, 420); iqRook(B, G - 100, 440); B.rook.ai.passive = true; for (let x = 33; x < MAPW; x += 67) if (Math.abs(x - G) > 95) { B.clearAt(x, 190, 36); B.vSet('bunker', x, 190, 1e6); } B.clearAt(G + 150, 300, 50); B.wheelP = B.vSet('dish', G + 150, 290, 1e6); B.turn_ = 0; B.pack = [];
      B.van = Array.from({ length: 18 }, (_, i) => { const v = B.join('crawler', 0, G + (i % 3 - 1) * 66, 560 + (i / 3 | 0) * 84, { pal: ALLY_PAL[i % 2], name: 'Truck', hp: 5 }); v.ai.passive = true; v.ai.goal = [v.x, v.y]; v.leg = v.torso = -Math.PI / 2; return v; });
      B.say('Tamsin Rook', 'Morning, {n}. Coffee. It is mostly coffee.'); B.say('Quill', 'They go when you go. It is only a gate.');
    },
    tick(B) {
      const m = B.me, w = B.wheelP; if (!B.shut) {
        if (Math.hypot(m.x - w.x, m.y - w.y) < 72) { if (B.once('wh')) B.toast('Stay to shut the gate', '#f0c876'); if ((B.turn_ += 1 / 60 / 3) >= 1) { B.shut = B.t; for (const d of [-67, 0, 67]) { B.clearAt(B.gx0 + d, 190, 20); B.vSet('bunker', B.gx0 + d, 190, 1e6); } B.rook.ai.passive = false; B.shake = 9; Snd.play('crash'); B.toast('The gate is shut', '#a8f0c8'); B.say('Examiner', 'That is not what happened.'); B.say('Tamsin Rook', '{n}? Whose side are we on? Never mind. Left is mine.'); } } else B.turn_ = Math.max(0, B.turn_ - .01);
        if (m.y < 330) B.van.forEach((v, i) => { if (B.t > (B.rollT ||= B.t) + (i / 3 | 0) * 1.2) v.ai.goal = [B.gx0 + (i % 3 - 1) * 40, 80]; }); const r = iqLeave(B, true); if (r === 'win') B.way = 1; return r;
      }
      const W = [['jackal', 'harrow', 'harrow'], ['templar', 'templar', 'jackal'], ['bastion', 'templar', 'harrow']], i = B.wave_ || 0; if (i < 3 && B.t > B.shut + 5 && (!i || B.pack.every(e => e.dead) || B.t > B.waveT)) { B.wave_ = i + 1; B.waveT = B.t + 45; W[i].forEach((id, j) => { const e = B.join(id, 1, B.gx0 + (j - 1) * 420, MAPH - 80, { pal: ALLY_PAL[0], name: 'The Foundry', hp: .85 }); B.pack.push(e); }); B.toast(['Your own side comes through the back', 'They have been told', 'The last of them'][i], '#e8553a'); Snd.play('warn'); }
      for (const e of B.pack) if (!e.dead) e.ai.goal = [m.x, m.y]; iqWalk(B); if (B.wave_ === 3 && B.pack.every(e => e.dead)) { B.bad = 1; B.way = 2; B.file = [['The convoy set out', false]]; return 'win'; } return '';
    },
    paintOver(B, x) { if (!B.shut && B.turn_ > .02) vBar(B, x, B.wheelP.x, B.wheelP.y, 74, B.turn_); },
    goal: B => B.shut ? `Hold the yard. ${B.pack.filter(e => e.dead).length}/9` : 'Day one. Lead them out of the gate', marks: B => B.shut ? B.pack.filter(e => !e.dead) : B.opened ? [{ x: B.gx0, y: 60 }, B.wheelP] : [{ x: B.gx0, y: 60 }],
  },
];
// The third ending: the last day again, and nobody is writing.
const INQ_X = {
  title: 'Struck from the Record', day: 'Day nine', biome: 'arctic', weather: 'snow', map: 'open', won: 'Two', dark: 'Again', foe: crew(.36, .7), rounds: 11, hull: INQ[0].hull, record: [], lines: ['Nothing'], calm: () => true, brief: '', after: '',
  setup(B) { iqSetup(B, 900, 1130); B.gone = { map: 1 }; const r = B.rook = B.post('templar', 900, 560, { pal: INQ_ROOK, name: 'Tamsin Rook', hp: .9 }); r.torso = r.leg = Math.PI / 2; r.ai.passive = true; B.calmT = 0; B.say('Tamsin Rook', 'You took your time.'); },
  fired(B, m) { if (m === B.me) B.again = true; },
  tick(B) { const r = B.rook, m = B.me; if (B.again) { B.fail = 'It happened again'; return 'loss'; } r.vis = true; r.aimA = r.torso = Math.atan2(m.y - r.y, m.x - r.x); if (B.t > 12 && B.once('a')) B.say('Tamsin Rook', 'I am not going to start it. You know that.'); if (m.y < 420) { B.fail = 'You walked past'; return 'loss'; } if (Math.hypot(m.x - r.x, m.y - r.y) < 95) { if (B.once('b')) B.say('Tamsin Rook', 'All right. All right, then. Did I ever finish about the goat?'); if ((B.calmT += 1 / 60) > 6) { B.bad = 0; return 'win'; } } return ''; },
  goal: () => '', marks: B => [B.rook],
};
const INQ_ENDS = [
  ['As It Happened', c => c.way & 1 && sum(c.bad) < 3, 'You let the trucks go.', 'The court thanks you for your patience, and closes the file. The order is not mentioned, because you do not mention it. The Examiner looks at you for some time, and then at Quill, and then at the clock. Outside it has started to snow.', 'Lead them out of the gate, with fewer than three contradictions in the file.'],
  ['Perjury', c => c.way & 2, 'You shut the gate and held it.', 'None of it happens. There is no bog, no bridge, no road with somebody standing in it. In a yard with the gate shut fifty-one engines tick as they cool, and Rook is telling someone about a goat. In the courthouse three officers are listening to an empty chair. The clerk writes down every word.', 'On day one, find the wheel beside the gate.'],
  ['Struck from the Record', c => sum(c.bad) >= 3, 'They no longer believe a word. The last day is played once more, and nobody is writing.', 'Two machines come down out of the northern ice, three arms between them. Nobody has written down who was in front. The court has lost interest. One of the pilots will not stop talking.', 'Three contradictions, and the court stops believing you.'],
];
for (const M of [...INQ, INQ_X]) if (M.night || M.wet || M.paintOver) M.paint = (B, x) => { if (M.night) { x.fillStyle = M.night; x.fillRect(0, 0, B.lw, B.lh); } if (M.wet) { x.fillStyle = '#9ab0c850'; for (let i = 0; i < B.lw * B.lh / 1800; i++) x.fillRect((hash(i, 1, 4) * B.lw - B.t * 40 + i * B.lw) % B.lw | 0, (hash(i, 2, 4) + B.t * (1.1 + hash(i, 3, 4) * .5)) % 1 * B.lh | 0, 1, 6); } M.paintOver?.(B, x); };
