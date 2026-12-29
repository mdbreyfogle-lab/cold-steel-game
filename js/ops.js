// Cold Steel: operations and second acts, both optional, only in The Mercenary. A mission played without them is step for step what it was.
// Ops.ACTS[i] goes on where mission i + 1 would have ended (cfg.act = i): begin once, tick like a mission's, giving 'win' or 'loss'. The contract is already met then, so a loss there still counts as won, without the salvage (B.fell).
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
  };
  // Runs after the mission's own tick, only with cfg.act.
  function after(B, r) {
    const X = ACTS[B.cfg.act]; if (!X) return r;
    if (!B.act2) {
      if (r !== 'win') return r; const A = B.act2 = { t: 0 }, M = B.cfg.mission, m = B.me; B.cfg.mission = Object.assign(Object.create(M), { won: X.won, unmarked: true, tick: () => X.tick(B, A), goal: () => X.goal(B, A), marks: () => X.marks(B, A) });
      // What the crawler has to spare: a third of the ammunition, a fifth of the plate where a section still stands.
      for (const t in m.ammoX) m.ammo[t] = Math.min(m.ammoX[t], m.ammo[t] + m.ammoX[t] * .35); for (const c of COMPS) if (m.str[c] > 0) m.arn[c] = Math.min(m.arx[c], m.arn[c] + m.arx[c] * .2);
      B.comms.length = 0; Snd.play('win'); B.toast('Contract met', '#e8c36a'); B.toast('Second act: ' + X.n, '#e8c36a'); B.toast('Plates patched, ammunition topped up'); X.begin(B, A); return '';
    }
    B.act2.t += 1 / 60; if (r !== 'loss') return r; B.fell = true; B.loot.length = 0; B.cfg.mission.won = 'The contract still counts'; return 'win';
  }
  // ----- operations -----
  const LIST = [{ n: 'The Road to the Shore', at: 1, len: 2 }, { n: 'What the Ice Kept', at: 3, len: 3 }], JOBS = { a: ['Armor', 'New plates all round'], s: ['Frame', 'Limbs, joints and everything under the plates'], m: ['Ammunition', 'Every rack and bin filled'] }, MIN = { a: 80, s: 75, m: 60 };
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
