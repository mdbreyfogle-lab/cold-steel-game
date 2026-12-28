// Cold Steel: one war. What happened in the seven campaigns turns up elsewhere. Storyboard: https://claude.ai/artifact/6iKWinu7LzhqQ9DJQWcotd; this is stage 1 (Conquest, Last Stand, Quarters, Hangar).
// S.past: on the switch, t the ending that counts per campaign (index), seen the endings known so far as bits (a new one becomes the true one), kin the wave of Last Stand in which the other hatchling died, photo the mech with the photograph.
// Everything is asked through Past.has(S, id), which is false with the switch off, so nothing changes for a save without a history. A Conquest run keeps the past it began with: C.past from conq(S), Last Stand gets cfg.past from stand(S).
const Past = (() => {
  const CAMP = { twenty: ['Twenty', () => ENDS, () => TWENTY], debt: ['Debt', () => DEBT_ENDS, () => DEBT], echo: ['The Long Echo', () => ECHO_ENDS, () => ECHO], passenger: ['Passenger', () => PASS_ENDS, () => PASS], vesper: ['The Walking Cathedral', () => VESP_ENDS, () => VESP], inquest: ['The Inquest', () => INQ_ENDS, () => INQ] };
  const start = () => ({ on: true, t: {}, seen: {}, kin: 0, photo: '' }), sum = a => a.reduce((x, y) => x + y, 0);
  const clean = (r, num) => { const o = start(); if (!r || typeof r !== 'object') return o; o.on = r.on !== false; for (const k in CAMP) { const s = num(r.seen?.[k], 0, 0, 7) | 0, t = r.t?.[k]; if (s) o.seen[k] = s; if ([0, 1, 2].includes(t)) o.t[k] = t; } o.kin = num(r.kin, 0, 0, 999) | 0; if (typeof r.photo === 'string' && Object.hasOwn(CHASSIS, r.photo)) o.photo = r.photo; return o; };
  // New endings since the last look; the last one reached is the true one until the player says otherwise.
  function sync(S) { const p = S.past; for (const k in CAMP) { const e = S[k].end, n = e & ~(p.seen[k] || 0); if (n) for (const i of [0, 1, 2]) if (n >> i & 1) p.t[k] = i; if (!(e >> p.t[k] & 1)) delete p.t[k]; if (e) p.seen[k] = e; else delete p.seen[k]; } if (told(S, 'passenger') === 1 && !S.mechs[p.photo] && S.mode === 'free') p.photo = S.act; }
  const told = (S, k) => S.past.t[k] ?? -1, done = (S, k) => S[k].st >= CAMP[k][2]().length, towns = S => done(S, 'vesper') ? TOWNS.length - vespLate(S.vesper) : 0;
  const IS = {
    kin: S => done(S, 'twenty') && S.twenty.kin === 2 && !S.past.kin, door: S => done(S, 'twenty') && S.twenty.door === 2, hunger: S => told(S, 'twenty') === 0,
    paid: S => told(S, 'debt') === 0, desk: S => told(S, 'debt') === 1, ash: S => told(S, 'debt') === 2, cup: S => told(S, 'echo') === 0,
    hush: S => told(S, 'passenger') === 0, photo: S => told(S, 'passenger') === 1, choir: S => told(S, 'passenger') === 2,
    towns: S => towns(S) > 1, sea: S => told(S, 'vesper') === 0, fell: S => told(S, 'vesper') === 1, doubt: S => done(S, 'inquest') && sum(S.inquest.bad) >= 3,
  };
  const has = (S, k) => S.past.on && IS[k](S), low = S => (has(S, 'towns') ? towns(S) >> 1 : 0) + (has(S, 'sea') ? 1 : 0);
  // What follows, in the player's words: [where, text, the thread].
  const SAY = {
    twenty: S => [IS.door(S) && ['Galactic Conquest', 'You left the Door standing. Nests spread from week twelve, not week eight.', 'door'], S.twenty.kin === 2 && done(S, 'twenty') && ['Last Stand', S.past.kin ? `The other hatchling died in wave ${S.past.kin}. It bit something much too big.` : 'The other hatchling is alive. It finds you in wave five.', 'kin'], IS.hunger(S) && ['Last Stand', 'You are the Hunger now. In wave twenty it comes for the hearth, in your second skin.', 'hunger']],
    debt: S => [IS.paid(S) && ['Galactic Conquest', 'The Tithe House leaves your places alone for four weeks. Out of respect, it says.', 'paid'], IS.desk(S) && ['Galactic Conquest', 'The desk is yours, so you may lend yourself 120,000 credits, once. You want 150,000 back.', 'desk'], IS.ash(S) && ['Galactic Conquest', 'Half the papers are ash. Buying up the debts of the Tithe House costs a quarter less.', 'ash'], IS.ash(S) && ['Quarters', 'Somebody has left soup on the bench.', 'ash']],
    echo: S => [IS.cup(S) && ['Quarters', 'A second cup stands by the window. It is always warm.', 'cup']],
    passenger: S => [IS.hush(S) && ['Quarters', 'Once an evening every radio goes quiet for thirteen seconds.', 'hush'], IS.photo(S) && ['Hangar', 'One of your mechs has a photograph on the dashboard.', 'photo'], IS.choir(S) && ['Quarters', 'There is a new station on the radio.', 'choir']],
    vesper: S => [IS.towns(S) && ['Galactic Conquest', `${towns(S)} of ${TOWNS.length} boat towns still stand, and they talk. Free towns ask ${towns(S) >> 1} influence less to join you.`, 'towns'], IS.sea(S) && ['Galactic Conquest', 'It lies in the sea, and everybody by the water knows who put it there. Free towns ask 1 influence less.', 'sea'], IS.fell(S) && ['Galactic Conquest', 'Orrin\'s forges lie flat. The keep there is one step weaker, and its places pay 6,000 credits, not 9,000.', 'fell']],
    inquest: S => [IS.doubt(S) && ['Galactic Conquest', 'The court stopped believing you, and word gets round. Every truce costs 3 influence more.', 'doubt']],
  };
  const says = (S, k) => SAY[k](S).filter(Boolean), conq = S => { const o = {}; if (!S.past.on) return null; for (const k of ['door', 'paid', 'desk', 'ash', 'fell', 'doubt']) if (IS[k](S)) o[k] = 1; const n = low(S); if (n) o.low = n; return Object.keys(o).length ? o : null; };
  const cleanC = (r, num) => { if (!r || typeof r !== 'object') return null; const o = {}; for (const k of ['door', 'paid', 'desk', 'ash', 'fell', 'doubt']) if (r[k]) o[k] = 1; const n = num(r.low, 0, 0, 3) | 0; if (n) o.low = n; return Object.keys(o).length ? o : null; };
  // The first page of a run says what it brings along.
  function begin(S) { const C = S.conq, p = C.past = conq(S); if (!p) return; if (p.fell) { const i = Conq.P.findIndex(q => q.n === 'Orrin Keep'); C.lv[i] = Math.max(1, C.lv[i] - 1); } for (const k in CAMP) for (const [w, t] of says(S, k)) if (w === 'Galactic Conquest') C.rep.push([t, '']); }
  const stand = S => { const o = {}; if (has(S, 'kin')) o.kin = 1; if (has(S, 'hunger')) o.hunger = S.twenty.body[0] || 'flenser'; return Object.keys(o).length ? o : null; };
  // Last Stand: called when a wave begins, and every step.
  function wave(B, w) {
    const p = B.cfg.past, z = B.horde, c = z.core; if (p.kin && w >= 5 && !z.pup) { const m = z.pup = B.join('hatch', 0, c.x - 60, c.y + 40, { name: 'The Other One', pal: HIVE_PAL[0], diff: { ...DIFF.medium, arm: 7, dmg: 1.4 } }); m.tag = 'The Other One'; B.say('Quill', 'Something small has come in under the wire. It is walking straight to you. Do not shoot.'); }
    if (p.hunger && w === 20) { const m = B.brood1(p.hunger); for (const k of COMPS) { m.arn[k] *= 2; m.arx[k] *= 2; m.str[k] *= 2; m.stx[k] *= 2; } m.name = m.tag = 'The Hunger'; m.big_ = true; B.say('Quill', 'I know that skin. You wore it, {n}. Who is in there now?'); }
  }
  function tick(B, dt) {
    const z = B.horde, m = z.pup, c = z.core, q = B.me; if (!m || z.lost) return; if (m.dead) { z.lost = z.w; B.toast('The other one is dead', '#e8553a'); B.say('Quill', 'Oh. No. I had a name for it.'); return; }
    let a = 0, b = 0; for (const k of COMPS) { a += m.arn[k] + m.str[k]; b += m.arx[k] + m.stx[k]; } if (a < b * .45) m.shy = true; else if (a > b * .9) m.shy = false; const [X, Y] = m.shy ? [c.x - 40, c.y + 34] : [q.x - Math.cos(q.leg) * 46, q.y - Math.sin(q.leg) * 46]; m.ai.passive = !!m.shy; m.ai.goal = Math.hypot(m.x - X, m.y - Y) > (m.shy ? 20 : 110) ? [X, Y] : null;
    if (m.shy && Math.hypot(m.x - c.x, m.y - c.y) < 110) for (const k of COMPS) { if (m.str[k] > 0) m.str[k] = Math.min(m.stx[k], m.str[k] + m.stx[k] * .06 * dt); if (m.str[k] > 0) m.arn[k] = Math.min(m.arx[k], m.arn[k] + m.arx[k] * .06 * dt); }
  }
  // The page. Quill writes; esc is ui.js's.
  function page(S, esc) {
    const c = S.camp, one = (n, st, all, k) => { const L = k ? says(S, k) : [], t = k ? told(S, k) : -1, E = k && CAMP[k][1](), seen = k ? [0, 1, 2].filter(i => S[k].end >> i & 1) : []; const open = st >= all;
      return `<div class="win"><h3>${n}</h3>${!open && !seen.length ? `<p class="dim">${st ? `${st} of ${all} missions. Quill has stopped writing in the middle of a word.` : 'Quill is waiting to hear.'}</p>` : k ? `${seen.length > 1 ? `<label>What is true<select data-a="pastis" data-v="${k}" id="p_${k}">${seen.map(i => `<option value="${i}" ${i === t ? 'selected' : ''}>${E[i][0]}</option>`).join('')}</select></label>` : ''}${t >= 0 ? `<p><b class="brass">${E[t][0]}.</b> ${E[t][3]}</p>` : '<p class="dim">It is over, but you have not said how it ends.</p>'}${L.length ? L.map(([w, s]) => `<p${S.past.on ? '' : ' class="dim"'}><b>${w}:</b> ${s}</p>`).join('') : t >= 0 ? '<p class="dim">So far nobody has brought it up.</p>' : ''}` : `<p>The signal is quiet. Quill asked who it should say on the contract, and you said${c?.name ? ': ' + esc(c.name) : ''}.</p>`}</div>`; };
    return `<div class="page"><div class="win"><h2>What Happened</h2><p style="margin:8px 0">It is all one war. How a campaign ended turns up in other places, and Quill writes down where. A run of Galactic Conquest keeps the past it began with.</p><label>Let the past matter<input type="checkbox" id="pastOn" data-a="paston" ${S.past.on ? 'checked' : ''}></label></div><div class="cols past">${one('The Mercenary', c?.st || 0, MISSIONS.length, '')}${Object.entries(CAMP).map(([k, q]) => one(q[0], S[k].st, q[2]().length, k)).join('')}</div></div>`;
  }
  return { start, clean, sync, has, told, says, conq, cleanC, begin, stand, wave, tick, page, IS, CAMP };
})();
