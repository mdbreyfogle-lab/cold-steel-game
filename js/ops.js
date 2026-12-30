// Cold Steel: operations and second acts, both optional, only in The Mercenary. A mission played without them is step for step what it was.
// Ops.ACTS[i] goes on where mission i + 1 would have ended (cfg.act = i): begin once, tick like a mission's, giving 'win' or 'loss'. The contract is already met then, so a loss there still counts as won, without the salvage (B.act2.fell; B.fell belongs to missions).
// Ops.LIST: missions in a row with one mech whose damage stays. The run is S.camp.op = {k operation, at part, id mech, h hull in percent (a armour, s structure, m ammunition), fix the repair chosen}.
const Ops = (() => {
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), near = (B, o, r) => B.mechs.some(e => e.side && !e.dead && far(e, o) < r);
  const ACTS = {
    1: {
      n: 'Both Hands Up', won: 'Wren is aboard', d: 'Somebody in the raiders\' camp wants to change sides, and the others have noticed.',
      begin(B, A) {
        const v = B.van, W = A.w = B.join('crutch', 0, Math.max(260, v.x - 980), MAPH / 2 + (B.me.y > MAPH / 2 ? -190 : 190), { pal: RAG_PAL[1], name: 'Old Wren', hp: 3 }); W.ai.passive = true; W.ai.goal = [W.x, W.y]; A.to = [v.x - 60, v.y + 70]; v.ai.goal = null;
        B.say('Old Wren', 'Do not shoot. Old machine, both hands up, back at the last bend. I am done with this road.'); B.say('Quill', 'There are hovercraft coming who disagree. Go and fetch that pilot, {n}. The crawler can wait.');
      },
      tick(B, A) {
        const W = A.w, m = B.me, d = far(W, m); if (W.dead) { B.say('Old Wren', 'Legs are gone. I can walk the rest. I have walked worse.'); return 'loss'; }
        if (!A.met && d < 150) { A.met = true; B.say('Old Wren', 'You are smaller than the noise you make. Stay close, this leg only turns left.'); }
        if (A.t > 7 && B.once('2a')) B.wave(['gull', 'gull'], 400, W, { dir: Math.PI });
        if (A.met && W.x > A.to[0] - 620 && B.once('2b')) { B.say('Vagrant', 'Wren! You taught us this road, you old thief!'); B.wave(['whippet', 'rifles', 'rockets'], 380, W); }
        W.ai.goal = A.met && d < 300 && !near(B, W, 190) ? A.to : [W.x, W.y]; if (A.met && d > 340 && B.once('2far')) B.say('Old Wren', 'I am not walking this alone. I have seen who lives here.');
        return A.met && Math.hypot(W.x - A.to[0], W.y - A.to[1]) < 90 && !B.foes() ? 'win' : '';
      },
      goal: (B, A) => !A.met ? 'Go back and find Old Wren' : B.foes() && near(B, A.w, 260) ? 'Protect Old Wren' : 'Walk Wren to the crawler', marks: (B, A) => [A.w, ...A.met ? [{ x: A.to[0], y: A.to[1] }] : []],
    },
    2: {
      n: 'The Timetable', won: 'The guns have stopped', d: 'Sorrel is dead and the masts are down, so nobody can tell the battery to stop. It fires by the clock.',
      begin(B, A) {
        const e = B.me.x < MAPW / 2, x = e ? 1560 : 230, y = B.me.y < MAPH / 2 ? 930 : 420; A.dir = e ? 1 : -1; A.o = B.erect('works', x, y, 150, 62); A.next = 6; for (const [id, a, b] of [['anvil', -110, -80], ['rifles', -90, 90]]) B.post(id, x + a * A.dir, y + b, { hp: .7, pal: ENEMY_PAL[1] });
        B.say('Quill', 'Something is falling on the beach in straight lines, {n}. That is a battery, and it is shooting by timetable.'); B.say('Old Wren', 'Sorrel wrote that timetable. There is always a gap in the row. Find the gap, then find the fire post.');
      },
      tick(B, A) {
        const m = B.me; if (A.o.hp > 0 && (A.next -= 1 / 60) < 0) {
          // A row across the way there, with one gap near the walker, never twice in the same place.
          A.next = A.n > 5 ? 4.4 : 5.2; A.n = (A.n || 0) + 1; const D = Math.sign(A.o.x - m.x) || 1, x = clamp(m.x + D * (30 + m.st.speed * .8), 60, MAPW - 60), g = A.g = pick([-2, -1, 1, 2].filter(v => v !== A.g)); for (let i = -4; i <= 4; i++) { const y = m.y + i * 58; if (i !== g && y > 50 && y < MAPH - 30) B.sky.push({ x: x + $rand(-6, 6), y, t: 1.3 + Math.abs(i) * .05, k: 'fire' }); }
        }
        if (Math.hypot(A.o.x - m.x, A.o.y - m.y) < 520 && B.once('2a')) { B.say('Fire post', 'We have our orders. They are on the wall. There is nobody left to ask.'); B.wave(['gull', 'rockets'], 400, m); }
        if (A.o.hp <= 0 && B.once('2b')) { B.sky.length = 0; B.say('Quill', 'The row that was due is not coming. Finish the guards.'); } return A.o.hp <= 0 && !B.foes() ? 'win' : '';
      },
      goal: (B, A) => A.o.hp > 0 ? `Destroy the fire post, next row in ${Math.max(1, Math.ceil(A.next))}s` : 'Destroy the guards', marks: (B, A) => A.o.hp > 0 ? [A.o] : [],
    },
    3: {
      n: 'They Bury It', won: 'The guns are quiet', d: 'The officers cannot have the hole, so they mean to close it, with the crawler in it.',
      begin(B, A) {
        const O = { pal: ENEMY_PAL[0], diff: crew(.4, .65) }; A.hold = 1; A.at = 3; A.g = [[1500, 280], [1440, 1080]].map(([x, y]) => { const g = B.post('anvil', x, y, { ...O, name: 'Siege gun' }); B.post('rifles', x - 60, y + 50, O); return g; });
        B.say('Crawler', 'We are through! Give us two minutes to lift it out.'); B.say('Quill', 'They have stopped trying to take it. That is worse. Two guns in the east, and they are ranging on the hole.'); B.say('Quill', 'The crawler cannot move and you can, {n}. Go and find them.');
      },
      tick(B, A) {
        const v = B.van, n = A.g.filter(g => !g.dead).length; if (v.dead) return 'loss';
        if (n) {
          A.hold -= n / 2 / 150 / 60; if ((A.at -= 1 / 60) < 0) { A.at = n > 1 ? 2.6 : 4.4; const a = Math.random() * TAU, r = $rand(46, 130), x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r * .8; B.boom(x, y, 26, '#f0a030'); B.scorch(x, y, 15); B.smoke(x, y, 6, 14); if (far(B.me, { x, y }) < 420) { Snd.play('boom', .5, .8); B.shake = Math.max(B.shake, 3); } }
          if (A.hold < .5 && B.once('2h')) B.say('Crawler', 'That one took the crane! We hold half as long as I said, {n}.'); if (A.hold <= 0) { B.say('Crawler', 'We are leaving with what we have! Cut the cable, cut it!'); return 'loss'; }
        }
        if (n < 2 && B.once('2a')) { B.say('Crawler', 'One gun less. I can count between them now.'); B.wave(['gull', 'gull'], 420, B.me, { pal: ENEMY_PAL[0] }); }
        if (!n && B.once('2b')) B.say('Quill', 'Both quiet. Finish whoever is still standing there.');
        return n || B.foes() ? '' : 'win';
      },
      goal: (B, A) => { const n = A.g.filter(g => g.dead).length; return n < 2 ? `Siege guns ${n}/2, crawler ${Math.max(1, Math.ceil(A.hold * 100))}%` : 'Destroy the stragglers'; }, marks: (B, A) => A.g.filter(g => !g.dead),
    },
    4: {
      n: 'Last Words', won: 'You heard all of it', d: 'Ashlock is alive in the wreck, and wants to talk. The General\'s own crews would rather nobody listened.',
      begin(B, A) { const q = B.boss; A.p = { x: q.x, y: q.y }; A.v = 0; A.i = 0; B.say('Quill', 'The Bastion is still transmitting. Short range, no power behind it. You will have to stand next to it, {n}.'); },
      tick(B, A) {
        const S = ['You dug it up. Then you have earned this. We did not shoot Vane over the pay.', 'It was down there before the Foundry. The Foundry was built to sit on it.', 'At supper Vane said it was going back under the ice, and passed the salt.', 'Drume had already sold it by then. You did not think Drume pays by the ton for scrap?', 'Somebody wrote to us so that we would be angry in time. I will give you the name. Come closer.'];
        if (far(B.me, A.p) < 150) A.v = Math.min(1, A.v + 1 / 60 / 62); while (A.i < S.length && A.v >= A.i * .235 + .01) B.say('Ashlock', S[A.i++]); if (A.v > 0 && far(B.me, A.p) > 210 && B.once('2far')) B.say('Quill', 'I am losing the voice. Go back to the wreck.');
        const O = { wear: 0, pal: ENEMY_PAL[2] }; if (A.t > 9 && B.once('2a')) { B.say('Tank crew', 'The General is talking. The General must not be talking.'); B.wave(['whippet', 'rifles'], 420, A.p, O); }
        if (A.v > .38 && B.once('2b')) B.wave(['gull', 'gull', 'rockets'], 430, A.p, { ...O, dir: Math.PI }); if (A.v > .7 && B.once('2c')) B.wave(['anvil', 'rifles'], 430, A.p, O);
        if (A.v >= 1 && B.once('2d')) B.say('Quill', 'I have the name. I wish I did not. Clear a way out of there.'); return A.v >= 1 && !B.foes() ? 'win' : '';
      },
      goal: (B, A) => A.v >= 1 ? 'Destroy the last of them' : `${far(B.me, A.p) < 150 ? 'Listen' : 'Go to the wreck'} ${Math.round(A.v * 100)}%`, marks: (B, A) => A.v < 1 ? [A.p] : [],
    },
    8: {
      n: 'The Fourth Mast', won: 'It has said all of it', d: 'There were three masts on the map. Quill hears a fourth one, and it is walking.',
      begin(B, A) {
        A.way = [[1420, 330], [1040, 640], [640, 340], [360, 820], [820, 1040], [1300, 880]]; A.i = 0; A.v = 0; const W = A.w = B.join('watcher', 0, 1560, 420, { pal: palOf('#4a5248', '#a89a78', 'gGreen'), name: 'The Long Watcher', hp: 1.6 }); W.ai.passive = true; W.ai.goal = [W.x, W.y]; W.st.speed = Math.min(W.st.speed, B.me.st.speed) * .72;
        B.say('Quill', 'Wait. There is a fourth one, and it is not on the map because it is walking. The hatch is open. I do not see anybody in it.'); B.say('Quill', 'It has the rest of the message. Walk with it, {n}, inside the ring. And do not let anything pull it down.');
      },
      tick(B, A) {
        const W = A.w, near_ = far(W, B.me) < 165; if (W.dead) { B.say('Quill', 'It is down, in the middle of a word. We will have to live with half a sentence.'); return 'loss'; }
        if (A.v < 1) { if (Math.hypot(W.x - A.way[A.i][0], W.y - A.way[A.i][1]) < 60) A.i = (A.i + 1) % A.way.length; W.ai.goal = A.way[A.i]; if (near_) A.v = Math.min(1, A.v + 1 / 60 / 55); else if (A.v > 0 && far(W, B.me) > 260 && B.once('2far')) B.say('Quill', 'It does not wait for you, {n}. I doubt it knows you are there.'); } else W.ai.goal = [W.x, W.y];
        const O = { wear: 0, dir: Math.random() * TAU, pal: palOf('#3d4a35', '#8a6f86', 'gGreen') }; for (const [v, ids, who, t] of [[.04, ['skitters', 'lancers'], 'The mast', 'I am not finished. I went out to look. I am not finished.'], [.36, ['skitters', 'breakers'], 'The mast', 'They came to my table and I was glad, because I could not have held the door alone.'], [.7, ['lancers', 'skitters', 'breakers'], 'The mast', 'Whoever hears this, there is a chair.']]) if (A.v >= v && B.once('2w' + v)) { B.say(who, t); B.wave(ids, 330, W, O); }
        if (A.v >= 1 && B.once('2e')) B.say('Quill', 'That is the end of it. It is kneeling down. {n}, clear the water around it, please.'); return A.v >= 1 && !B.foes() ? 'win' : '';
      },
      goal: (B, A) => A.v >= 1 ? 'Clear the water around it' : `${far(A.w, B.me) < 165 ? 'Listening' : 'Stay beside the Watcher'} ${Math.round(A.v * 100)}%`, marks: (B, A) => A.v < 1 ? [A.w] : [], paint: (B, x, A) => { if (A.v < 1 && !A.w.dead) ringAt(B, x, A.w.x, A.w.y, 165, 118, A.v, '#8fd05a'); },
    },
    9: {
      n: 'A Seat for Everyone', won: 'All of them are sitting', d: 'Vane is down. The people he had supper with have heard him call, and they do not stay down when they fall.',
      begin(B, A) {
        A.p = palOf('#4a4a44', '#6f7a5a', 'gGreen'); A.s = [['templar', 'Capt. Sorrel', -1], ['bastion', 'Gen. Ashlock', 1], ['tatters', 'The Cook', 0]].map(([id, name, d], i) => ({ id, name, d, r: 0, n: 0, wait: 3 + i * 9 })); B.say('Vane', 'Everyone is standing. Why is everyone standing?'); B.say('Quill', 'Sorrel. Ashlock. We have their machines in the hold, {n}, so what are they wearing? They get up again as long as the nest is in the seat. Stand on the wreck and burn it out.');
      },
      // Each guest falls like any machine, but rises after a while unless you stand on the wreck until the nest is burnt.
      tick(B, A) {
        const m = B.me, V = B.vault, up = (q, hp) => { const x = q.m ? q.m.x : V.x + q.d * 330, y = q.m ? q.m.y : V.y + (q.d ? 40 : 330); if (q.m) B.wrecks = B.wrecks.filter(w => w.m !== q.m); q.m = B.join(q.id, 1, x, y, { name: q.name, hp, pal: A.p, diff: crew(.5, .75) }); q.t = 17; q.r = 0; B.burst(q.m.x, q.m.y, 30, '#5e5862', 90, 100, 4); Snd.play('warn'); };
        for (const q of A.s) if (!q.done) {
          if (!q.m) { if ((q.wait -= 1 / 60) < 0) { up(q, q.id === 'tatters' ? 1 : .5); if (q.id === 'tatters') B.say('The Cook', 'It is getting cold. It has been getting cold for years.'); } continue; } if (!q.m.dead) continue;
          for (const w of B.wrecks) if (w.m === q.m) w.done = true; if (Math.hypot(q.m.x - m.x, q.m.y - m.y) < 72) { q.r += 1 / 60 / 3.5; if (B.t % .12 < 1 / 60) B.part(q.m.x + $rand(-16, 16), q.m.y + $rand(-9, 9), 4, .6, 'fire', 5, '#f0a030', 0, 0, 24); if (q.r >= 1) { q.done = true; for (const w of B.wrecks) if (w.m === q.m) w.done = false; B.toast(q.name + ' is sitting down', '#8fd05a'); Snd.play('ok'); } continue; }
          if ((q.t -= 1 / 60) < 0) { q.n++; up(q, .4); B.toast(q.name + ' stands up', '#e8553a'); if (B.once('2r')) B.say('Quill', 'I said burn it out, {n}. I did not say it for the poetry.'); }
        }
        const n = A.s.filter(q => q.done).length; if (n === 2 && B.once('2n')) B.say('Vane', 'Thank you. It was a good supper, until the end.'); return n > 2 && !B.foes() ? 'win' : '';
      },
      goal: (B, A) => { const n = A.s.filter(q => q.done).length, d = A.s.filter(q => q.m?.dead && !q.done).sort((a, b) => b.r - a.r || a.t - b.t)[0]; return n > 2 ? 'Put the rest back down' : d ? d.r > 0 ? `Burning the nest, ${Math.min(99, d.r * 100 | 0)}%` : `Stand on ${d.name}, ${Math.ceil(d.t)}s` : `Put the guests down for good ${n}/3`; }, marks: (B, A) => { const L = A.s.filter(q => q.m && !q.done), d = L.filter(q => q.m.dead); return (d.length ? d : L).map(q => q.m); }, paint: (B, x, A) => { for (const q of A.s) if (q.m?.dead && !q.done) ringAt(B, x, q.m.x, q.m.y, 62, 42, q.r, '#f0a030'); },
    },
    10: {
      n: 'Everybody Out', won: 'Everyone is off the mountain', d: 'The Door was standing on something, and now it is not. The caldera is coming up.',
      begin(B, A) {
        const m = B.me; A.x = m.x > MAPW / 2 ? 90 : MAPW - 90; A.y = MAPH / 2; A.left = Math.ceil(9 + Math.hypot(A.x - m.x, A.y - m.y) / m.st.speed * 1.3); A.hot = 2; A.pals = B.mechs.filter(e => !e.side && !e.dead && e !== m); for (const e of A.pals) e.st.speed = Math.max(e.st.speed, m.st.speed * .95); B.shake = 9; Snd.play('boom', 1, .6);
        B.say('Quill', 'The slab was a plug. {n}, the whole mountain is coming up after it. Leave. Leave now.'); B.say(A.pals.length ? 'Old Wren' : 'Quill', 'The crawler is on the far rim. It will not wait, and it is right.');
      },
      tick(B, A) {
        const m = B.me, dt = 1 / 60; A.left -= dt; for (const e of A.pals) if (!e.dead && !e.out) { e.ai.goal = [A.x, A.y + (e.id_ ||= $rand(-70, 70))]; e.ai.tgt = null; e.ai.passive = true; }
        if ((A.hot -= dt) < 0) { A.hot = A.left < 15 ? .55 : .85; const lead = 1.25; for (const [x, y, k] of [[m.x + m.vx * lead + $rand(-50, 50), m.y + m.vy * lead + $rand(-50, 50), Math.random() < .3 ? 'rock' : 'fire'], [m.x + $rand(-330, 330), m.y + $rand(-210, 210), 'fire']]) B.sky.push({ x: clamp(x, 40, MAPW - 40), y: clamp(y, 60, MAPH - 40), t: 1.3, k }); if (Math.random() < .3) B.shake = Math.max(B.shake, 3); }
        if (Math.abs(m.x - A.x) < 900 && B.once('2a')) { B.say('The Door', 'Left open. Left open. Left'); B.wave(['skitters', 'mote'], 300, m, { wear: 0, dir: A.x > m.x ? 0 : Math.PI, pal: B.pale }); } if (A.left < 20 && B.once('2b')) B.say('Crawler', 'Twenty seconds, {n}! The road is on fire and it is a stone road!');
        if (A.left <= 0) { B.say('Crawler', 'We are going! Get to the high ground and we will come back for whatever is left of you!'); return 'loss'; } return Math.hypot(m.x - A.x, m.y - A.y) < 120 ? 'win' : '';
      },
      goal: (B, A) => `Get to the crawler, ${Math.ceil(A.left)}s`, marks: (B, A) => [{ x: A.x, y: A.y }], paint: (B, x, A) => ringAt(B, x, A.x, A.y, 70, 48, 0, '#ffe0a0'),
    },
    11: {
      n: 'It Follows', won: 'It is aboard, and awake', d: 'The last one did not attack you. It wants to see everything, and Drume has sent people with nets.',
      begin(B, A) {
        const q = B.pods.at(-1) || B.me, W = A.w = B.join('skulk', 0, q.x, q.y, { pal: palOf('#7a6a5e', '#c8b88a', 'gAmber'), name: 'The Fifth', hp: 4 }); W.ai.passive = true; W.st.speed = Math.max(W.st.speed, B.me.st.speed * 1.25); A.n = 0; A.wait = 9; A.spot = null; B.say('Quill', 'Do not fire. That one is not running at you, {n}. It is running to you. I think you are its mother.'); B.say('Quill', 'The crawler needs a while to come round. Stay with it, and fetch it back when it wanders off.');
      },
      tick(B, A) {
        const W = A.w, m = B.me, O = { pal: ENEMY_PAL[0], wear: 0 }; if (W.dead) { B.say('Quill', 'Oh. Oh, no. Come home, {n}.'); return 'loss'; }
        if (A.spot) {
          W.ai.goal = [A.spot.x, A.spot.y]; const there = Math.hypot(W.x - A.spot.x, W.y - A.spot.y) < 60; if (there && !A.spot.did) { A.spot.did = true; const k = A.n; if (k === 1) B.say('Quill', 'It has found a helmet. It is trying to put it on the wrong end.'); if (k === 2) { B.say('Catcher', 'There it is. Alive, he said. He did not say which parts.'); B.wave(['rifles', 'whippet'], 330, W, O); } if (k === 3) { B.say('Quill', 'It is looking up. Why is it looking up? {n}, get it out of there!'); for (let i = 0; i < 4; i++) B.sky.push({ x: W.x + $rand(-70, 70), y: W.y + $rand(-50, 50), t: 4.2 + i * .5, k: 'rock' }); } if (k === 4) { B.say('Catcher', 'Nets! No, the big nets!'); B.wave(['jackal', 'gull', 'rifles'], 350, W, O); } }
          if (there && far(W, m) < 85) { A.spot = null; A.wait = A.n > 3 ? 1e9 : 7; B.float(W.x, W.y - W.hgt - 8, 'Found you', '#8fd05a'); Snd.play('ok'); }
        } else {
          W.ai.goal = far(W, m) > 70 ? [m.x, m.y] : null; if (A.n < 4 && (A.wait -= 1 / 60) < 0 && !near(B, W, 260)) { A.n++; let x, y, i = 0; do { const a = $rand(0, TAU), r = $rand(330, 480); x = m.x + Math.cos(a) * r; y = m.y + Math.sin(a) * r; } while (i++ < 30 && (x < 100 || y < 120 || x > MAPW - 100 || y > MAPH - 100 || B.propAt(x, y))); A.spot = { x: clamp(x, 100, MAPW - 100), y: clamp(y, 120, MAPH - 100) }; B.toast('The Fifth has seen something', '#f0c876'); if (A.n === 1) B.say('Quill', 'Where is it going? Go after it. You will have to touch it before it turns round.'); }
        }
        if (A.n > 3 && !A.spot && !B.foes()) { if (B.once('2e')) B.say('Crawler', 'We are here. What is that? No. Not in the forward hold. Oh, it is in the forward hold.'); return 'win'; } return '';
      },
      goal: (B, A) => A.spot ? `Fetch the Fifth back ${A.n}/4` : near(B, A.w, 300) ? 'Protect the Fifth' : A.n > 3 ? 'Destroy the last catchers' : `Stay with the Fifth ${A.n}/4`, marks: (B, A) => A.n > 3 && !A.spot ? [] : [A.w],
    },
  };
  // Runs after the mission's own tick, only with cfg.act.
  function after(B, r) {
    const X = ACTS[B.cfg.act]; if (!X) return r;
    if (!B.act2) {
      if (r !== 'win') return r; const A = B.act2 = { t: 0 }, M = B.cfg.mission, m = B.me; B.cfg.mission = Object.assign(Object.create(M), { won: X.won, unmarked: true, tick: () => X.tick(B, A), goal: () => X.goal(B, A), marks: () => X.marks(B, A), ...X.paint && { paint: (b, x) => { M.paint?.(b, x); X.paint(B, x, A); } } });
      // What the crawler has to spare: a third of the ammunition, a fifth of the plate where a section still stands.
      for (const t in m.ammoX) m.ammo[t] = Math.min(m.ammoX[t], m.ammo[t] + m.ammoX[t] * .35); for (const c of COMPS) if (m.str[c] > 0) m.arn[c] = Math.min(m.arx[c], m.arn[c] + m.arx[c] * .2);
      B.comms.length = 0; Snd.play('win'); B.toast('Contract met', '#e8c36a'); B.toast('Second act: ' + X.n, '#e8c36a'); B.toast('Plates patched, ammunition topped up'); X.begin(B, A); return '';
    }
    B.act2.t += 1 / 60; if (r !== 'loss') return r; B.act2.fell = true; B.loot.length = 0; B.cfg.mission.won = 'The contract still counts'; return 'win';
  }
  // ----- operations -----
  const LIST = [{ n: 'The Road to the Shore', at: 1, len: 2 }, { n: 'What the Ice Kept', at: 3, len: 3 }, { n: 'A Dead Man\'s Errand', at: 7, len: 3 }, { n: 'Three Nights Falling', at: 11, len: 3 }], JOBS = { a: ['Armor', 'New plates all round'], s: ['Frame', 'Limbs, joints and everything under the plates'], m: ['Ammunition', 'Every rack and bin filled'] }, MIN = { a: 80, s: 75, m: 60 };
  const now = op => LIST[op.k].at + op.at, mean = L => Math.round(L.reduce((n, v) => n + v, 0) / L.length);
  function hull(B) { const m = B.me, q = (v, n, f) => Math.round(clamp(n ? v / n : 1, f / 100, 1) * 100); return { a: COMPS.map(c => q(m.arn[c], m.arx[c], MIN.a)), s: COMPS.map(c => q(m.str[c], m.stx[c], MIN.s)), m: ['B', 'M'].map(t => q(m.ammo[t], m.ammoX[t], MIN.m)) }; }
  const ready = op => op.at === 0 || !!op.fix, state = op => op.h && { ...op.h, ...op.fix ? { [op.fix]: op.h[op.fix].map(() => 100) } : {} };
  // Puts the damage on the mech, at the start of a battle (cfg.worn).
  function worn(B, h) { const m = B.me; COMPS.forEach((c, i) => { m.arn[c] = m.arx[c] * h.a[i] / 100; m.str[c] = m.stx[c] * h.s[i] / 100; }); ['B', 'M'].forEach((t, i) => { m.ammo[t] = m.ammoX[t] * h.m[i] / 100; }); }
  // A finished mission: on to the next part, or the end. Gives what Quill says about it.
  function book(c, mi, win, B, id) {
    const op = c.op; if (!op || !win || now(op) !== mi) return null; const L = LIST[op.k]; if (op.at + 1 >= L.len) { c.ops |= 1 << op.k; c.op = null; return ['Quill', `That was all of ${L.n}, in one machine. The welders want to shake your hand and then never see you again.`]; }
    c.op = { k: op.k, at: op.at + 1, id, h: hull(B), fix: '' }; return ['Quill', 'No time for the yard. The welders can do one job before we are over the next one. Choose it.'];
  }
  function clean(v) { if (!v || typeof v !== 'object' || !Number.isInteger(v.k) || !LIST[v.k] || !Number.isInteger(v.at) || v.at < 0 || v.at >= LIST[v.k].len) return null; if (!v.at) return { k: v.k, at: 0, id: '', h: null, fix: '' }; const ok = (L, n, f) => Array.isArray(L) && L.length === n && L.every(q => Number.isFinite(q) && q >= f && q <= 100), h = v.h; if (!h || !ok(h.a, COMPS.length, MIN.a) || !ok(h.s, COMPS.length, MIN.s) || !ok(h.m, 2, MIN.m) || !Object.hasOwn(CHASSIS, v.id)) return null; return { k: v.k, at: v.at, id: v.id, h: { a: [...h.a], s: [...h.s], m: [...h.m] }, fix: JOBS[v.fix] && Object.hasOwn(JOBS, v.fix) ? v.fix : '' }; }
  // What the pages of The Mercenary offer for mission sel.
  function html(c, sel) {
    const X = ACTS[sel], op = c.op, L = op && LIST[op.k], k = LIST.findIndex(q => q.at === sel), h = op && state(op); let s = '';
    if (op && now(op) === sel) s += `<h3>${L.n}, part ${op.at + 1} of ${L.len}</h3>${h ? `<div class="bill">${Object.entries(JOBS).map(([j, q]) => `<span>${q[0]}</span><b class="${op.fix === j ? 'brass' : ''}">${mean(h[j])}%</b>`).join('')}</div><p class="dim">${op.fix ? 'One job is all there was time for.' : 'The welders have time for one job:'}</p><div class="row">${Object.entries(JOBS).map(([j, q]) => `<button data-a="opfix" data-v="${j}" class="${op.fix === j ? 'on' : ''}" aria-pressed="${op.fix === j}" title="${q[1]}">${q[0]}</button>`).join('')}</div>` : `<p class="dim">Missions ${L.at + 1} to ${L.at + L.len} in one machine. Damage stays on it, and aboard there is time for one repair.</p>`}<button data-a="opend" style="margin-top:6px">Leave the operation</button>`;
    else if (op) s += `<p class="dim">An operation is waiting: ${L.n}, part ${op.at + 1} of ${L.len}.</p><button data-a="mission" data-v="${now(op)}">Go on with it</button>`;
    else if (k >= 0) s += `<h3>Operation: ${LIST[k].n}</h3><p class="dim">Missions ${sel + 1} to ${sel + LIST[k].len} one after another in the same mech. Damage stays, with one repair between two missions.${c.ops >> k & 1 ? ' You have done it before.' : ''}</p><button data-a="opgo" data-v="${k}">Start the operation</button>`;
    if (X) s += `<label style="margin-top:8px">Second act: ${X.n}<input type="checkbox" data-a="oplong" ${c.long ? 'checked' : ''}></label><p class="dim">${X.d} The contract is safe before it starts; fall there and you only lose the salvage.</p>`; return s ? `<div class="ops">${s}</div>` : '';
  }
  return { ACTS, LIST, after, worn, book, clean, html, now, ready, state, hull };
})();
