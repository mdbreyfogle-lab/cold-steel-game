// Cold Steel: The Inquest, the seventh campaign, told from the last day to the first. A day is not won by fighting but by matching the record: every line of it must be true when you leave.
// S.inquest: st missions done, sc scenes seen, bad lines that were wrong on each day (one is allowed and becomes a contradiction), end bits of endings seen (later). Storyboard: https://claude.ai/artifact/ApJexKJPrXpZN3FS1K8RSd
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
];
