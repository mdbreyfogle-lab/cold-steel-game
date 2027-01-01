// Cold Steel: the Tenants, a race without bodies (storyboard: the owner's private page). They move into wrecks and put the light on.
// Only where one of them is on the field (B.ten is set): skirmishes and the sandbox, never in missions, modes or online.
// In some skirmishes they come by themselves (cfg.knock): ten.quiet until the first fitting wreck, ten.goal that wreck, ten.visit for the whole battle.
// ch.ten the four kinds; m.ten a machine somebody has moved into; m.ins how many can still get out of it; w.on seconds since somebody moved into a wreck, it stands at TEN.up;
// w.slag used up; w.hold what it takes to break it; w.thr the Landlord whose thread pulls it. The replay gets tenUp, tenArm, tenSlag and tenState (net.js).
const TEN = { up: 4, burn: 3, brk: 45, wait: 14, hulks: 3, reach: 900, air: 6, fly: 140, odds: .2, late: 8, me: [.6, .75] };
CHASSIS.lodger = C('lodger', 'Lodger', 'M', 50, 72, 0, {}, 'A wreck that has got up again. It uses whatever guns still work, and it is missing what you shot off.', { RA: 'BE', LA: 'EEX', RT: 'M', LT: 'M', CT: 'E' }, { RA: ['ac5'], LA: ['las', 'las'], LT: ['srm'] }, { legs: 'man', hull: 'knight', w: 34, l: 18, h: 17, hip: 18, head: 'helm', x: [], ten: 9 });
CHASSIS.quilt = C('quilt', 'Quilt', 'H', 65, 66, 0, { arm: .1 }, 'Sewn from three machines. Shoot an arm off and it goes to fetch another.', { RA: 'BB', LA: 'EE', RT: 'BM', LT: 'EM', CT: 'EE' }, { RA: ['ac10'], LA: ['las', 'las'], LT: ['srm'], RT: ['ac2'] }, { legs: 'man', hull: 'quilt', w: 42, l: 24, h: 21, hip: 20, head: 'helm', x: [], ten: 5 });
CHASSIS.landlord = C('landlord', 'Landlord', 'S', 105, 36, 0, { arm: .12 }, 'A house on legs with a dozen of them in it. It pulls wrecks along on threads of light and sets them down beside you.', { RA: 'BB', LA: 'EEX', RT: 'BM', LT: 'EM', CT: 'EE' }, { RA: ['ac10'], LA: ['hlas', 'las'], RT: ['lrm', 'stub'] }, { legs: 'man', hull: 'house', w: 58, l: 36, h: 33, hip: 25, x: [], ten: 3 });
for (const k of ['lodger', 'quilt', 'landlord']) CHASSIS[k].npc = true;
U('caller', 'Caller', 'L', 6, 96, 'men', { CT: 4 }, {}, { w: 14, l: 14, h: 6, hip: 16, r: 8, legs: 'hover', bot: 'caller' }); Object.assign(CHASSIS.caller, { size: 1, fly: true, d: 'One of them without a body. It is looking for a wreck to live in.' });
for (const k of ['caller', 'lodger', 'quilt', 'landlord']) CHASSIS[k].ten = k;
// Their talk: rude, and written in a script of their own, one symbol for one letter, always the same (letters U+E000 and up in GL). The strings stay plain; rune() is used only where they are drawn.
const TEN_ABC = 'ehlhe 4aha4 llv44 va4av v0e0v eae46 v1thv h4e4h vhhll 4el4v oc6co rh0hr ha44e fogof goc63 l0l0l v4l44 vhlhv kkn55 74kks lv0v0 id4di eha4e hvhvh 40e04 fjlpu'.split(' ');
TEN_ABC.forEach((g, i) => { GL[String.fromCharCode(0xE000 + i)] = '5' + g; });
const rune = s => String(s).toUpperCase().replace(/[A-Z]/g, c => String.fromCharCode(0xE000 + c.charCodeAt(0) - 65)), TEN_WHO = /^(Caller|Lodger|Quilt|Landlord)$/;
const TEN_SAY = {
  taunt: ['Your mother was a forklift.', 'You aim like a broken lamp.', 'Hold still. We are choosing curtains.', 'We would not rent you as a shed.', 'Nice armour. It will look better on us.', 'You smell of fear and cheap coolant.', 'Shoot again. We were nearly awake.', 'Even your wreck will be ugly.', 'We have met corpses with better reflexes.', 'Is that your gun or are you just sad to see us?', 'Small cockpit. Small pilot.', 'Go home. We will be there first.'],
  come: ['Ooh. A vacancy.', 'Nice smoke. Is the flat still free?', 'We heard a bang. We brought boxes.', 'Do not clean up, meat. We like it filthy.', 'Hands off. We saw it first.'],
  call: ['Knock knock, meat.', 'Dibs on this heap.', 'Move over, dead man.', 'What a dump. We will take it.'],
  up: ['We drive it better than you did.', 'The last pilot was rubbish too.', 'Look who is up, loser.', 'Miss us?'],
  own: ['This was yours? No wonder it died.', 'You left it a mess. Typical.'],
  let_: ['Special delivery, idiot.', 'Here. A friend you can lose to.', 'Meet the neighbours. They hate you.'],
  sew: ['Thanks for the trim. The new one is bigger.', 'It was the ugly arm anyway.'],
  kill: ['One down. He was the clever one.', 'Your friend is a lovely two-room flat now.'],
  gone: ['What a dump. We are leaving. You stink.']
}, TEN_QUILL = ['Decoder says: ', 'It says, and I quote: ', 'Translation: '], TEN_HUSH = ['I am not reading that one out.', 'That was about your mother again.', 'The decoder blushed. Keep shooting.'];
const TEN_HEAR = ['Tenants on the decoder. They want that wreck. Strip it, burn it or shoot them.', 'Lamps at the edge of the field. Tenants. Strip that wreck or they move in.', 'Somebody heard that one fall. Tenants, coming for the wreck. Be quicker.'], TEN_LATE = ['They have seen that it is taken. They are turning round.', 'Nothing left to live in. They are swearing, but they are leaving.'];
// Whether they come by themselves in the skirmish with this seed. It takes no random number from the battle.
const tenCalls = seed => hash(seed % 9973, 5, 91) < TEN.odds;
const tenSign = (x, X, Y, c) => { x.fillStyle = '#0d0708'; x.fillRect(X - 5, Y - 5, 11, 12); x.fillStyle = c; x.fillRect(X, Y - 4, 1, 1); x.fillRect(X - 1, Y - 3, 3, 1); x.fillRect(X - 2, Y - 2, 5, 1); x.fillRect(X - 3, Y - 1, 7, 6); x.fillStyle = '#0d0708'; x.fillRect(X - 1, Y + 2, 2, 3); };
// Lit windows on a machine, n of ten, over whatever hull it has. (gfx.js, at the end of meshMech)
function tenLights(L, k, n, gone, tz, a) {
  const { w, l, h } = L, f = (HULL_WEAR[L.hull]?.[3] || .56) * l, s = 2.1 * k; G.at(a, 0, 0, tz);
  [['CT', f, -.1, .34], ['CT', f, .1, .34], ['LT', l * .5, -.3, .62], ['CT', f * .8, 0, .7], ['RT', l * .5, .33, .4], ['LT', 0, -.36, .95], ['CT', -l * .6, .1, .5], ['RT', 0, .34, .95], ['CT', -l * .6, -.12, .7], ['CT', f, 0, .08]].slice(0, n).forEach(([c, x, y, z], i) => { if (!gone(c)) { G.box(x, y * w, z * h, s, s * 1.2, s * 1.5, MAT.dark); G.box(x + Math.sign(x || 1) * s * .4, y * w, z * h + s * .2, s, s * .9, s * 1.1, i % 3 ? MAT.gAmber : MAT.gWhite); } });
}
{
  const { box, limb, tube } = G, P = (a, b) => palOf(a, b, 'gAmber'), red = P('#7a3630', '#c8a868'), grey = P('#6e6a72', '#3a4a6a'), only = (o, L, p) => ({ ...o, A: p ? p.a : o.A, B: p ? p.b : o.B, part: (c, d, r) => { if (L.includes(c)) o.part(c, d, r); } });
  // Quilt: the chest of a Templar between the shoulders of a Bastion and a Leviathan, and the seams between them.
  HULLS.quilt = o => { const { w, l, h } = o; HULLS.knight(only(o, ['CT', 'HD'])); HULLS.gate(only(o, ['LT'], red)); HULLS.turret(only(o, ['RT'], grey)); for (const s of [-1, 1]) o.part(s < 0 ? 'LT' : 'RT', () => { for (let i = 0; i < 4; i++) limb([l * .5, s * w * (.14 + i % 2 * .03), h * (.05 + i * .24)], [l * .5, s * w * (.24 - i % 2 * .03), h * (.12 + i * .24)], 1.3, 1.3, MAT.gAmber); }); };
  // Landlord: four floors, a roof, a chimney and an aerial.
  HULLS.house = ({ w, l, h, k, A, B, g, part }) => {
    part('CT', () => { box(0, 0, -h * .12, l * 1.02, w * .46, h * .92, A, 'w', .97, .97); for (const z of [.12, .4, .68]) box(0, 0, h * z, l * 1.08, w * .48, h * .035, B); box(l * .52, 0, -h * .1, 2.4, w * .1, h * .2, MAT.dark); box(l * .55, 0, h * .11, 3.4, w * .16, 1.6, B); });
    part('HD', () => { limb([-l * .1, -w * .25, h * .82], [-l * .1, w * .25, h * .82], l * .9, h * .34, MAT.rust, 't', .9, .9); box(l * .3, 0, h * .8, l * .3, w * .14, h * .26, A, 0, .9, .9); box(l * .45, 0, h * .85, 1.6, w * .09, h * .13, g); box(-l * .32, w * .13, h * .95, l * .16, w * .07, h * .5, MAT.rust, 'h'); limb([-l * .1, -w * .14, h * 1], [-l * .1, -w * .14, h * 1.5], 1.2, 1.2, MAT.metal); for (const z of [1.26, 1.42]) limb([-l * .1, -w * .22, h * z], [-l * .1, -w * .06, h * z], 1, 1, MAT.metal); });
    for (const [s, c] of [[-1, 'LT'], [1, 'RT']]) part(c, () => { const y = s * w * .33; box(0, y, 0, l * .8, w * .18, h * .66, A, 'w', .95, .95); limb([0, y - w * .1, h * .7], [0, y + w * .1, h * .7], l * .8, h * .12, MAT.rust, 't'); for (const z of [.1, .38]) { box(l * .46, y, h * z, l * .16, w * .15, 1.6, B); box(l * .53, y, h * z, 1.2, w * .15, h * .1, MAT.metal); } });
  };
  LIMBS.quilt = ['tower', 'bell', 'sole', 'fist']; LIMBS.house = ['tower', 'plate', 'hoof']; HULL_WEAR.quilt = [.08, 0, .9, .57]; HULL_WEAR.house = [.3, 1.08, 0, .56];
}
// A Caller: a small lamp with a tail of sparks. (gfx.js, meshUnit)
const meshCaller = (ph, wd) => { const z = 18 + Math.sin(wd) * 2; G.box(0, 0, z - 3, 6, 6, 6, MAT.gAmber); G.box(0, 0, z - 1.6, 7, 3.4, 3.2, MAT.gWhite); G.box(0, 0, z - 1.6, 3.4, 7, 3.2, MAT.gWhite); for (let i = 1; i < 5; i++) G.box(-4 - i * 3.4, Math.sin(wd + i) * 1.8, z - 1 + Math.sin(wd * 1.3 + i * .9) * 1.6, 2.6 - i * .4, 2.6 - i * .4, 2.6 - i * .4, MAT.gAmber); };
// Any standard machine for a Lodger on the roster.
const tenHouse = r => { const L = Object.values(CHASSIS).filter(c => !c.npc && !c.camp && !c.wc && !c.siege); return L[r * L.length | 0].id; };
const isTen = m => !!(m.ten || m.ch.ten);

Object.assign(Battle.prototype, {
  tenSetup() {
    const T = this.ten = { t: 0, tip: false }, H = this.cfg.box ? 0 : TEN.hulks, sd = (this.seed ?? 1) % 9973, bad = (x, y) => ['lava', 'deep', 'water', 'brine'].includes(this.terr(x, y));
    for (let i = 0, n = 0; n < H && i < 40; i++) { const x = MAPW * (.3 + hash(sd, i, 61) * .5), y = MAPH * (.18 + hash(sd, i, 62) * .66); if (bad(x, y) || bad(x + 30, y) || bad(x - 30, y) || this.propAt(x, y)?.p.solid || this.wrecks.some(w => Math.hypot(w.x - x, w.y - y) < 230) || this.mechs.some(m => Math.hypot(m.x - x, m.y - y) < 180)) continue; this.hulk(['templar', 'jackal', 'bastion', 'harrow'][hash(sd, n, 63) * 4 | 0], x, y); const w = this.wrecks.at(-1); w.loot = ['las']; w.done = false; w.hold = TEN.brk; n++; }
    for (const m of [...this.mechs]) if (isTen(m)) this.tenJoin(m); return T;
  },
  // Uninvited, in a skirmish without them: nothing shows until the first enemy wreck somebody could live in, and nothing at all against a single enemy.
  tenKnock() { const c = this.cfg, n = c.slots.filter(s => !s.ally).length; if (n > 1 && c.live && !(c.mode || c.mission || c.own || c.cq || c.box || c.hunt || c.guest || c.duel || c.ten)) this.ten = { t: 0, tip: false, visit: true, quiet: true, goal: null }; },
  // Did somebody hear this wreck fall? Not if it was the last enemy: who has won has won.
  tenHear(e, w) {
    const T = this.ten, c = e.ch; if (T.heard || this.over || !e.side || c.unit || c.flesh || c.solo || !this.mechs.some(m => m !== e && !m.dead && (m.ctrl ? m.ctrl.side : m.side))) return false;
    T.heard = T.told = true; T.quiet = false; T.goal = w; T.wait = TEN.late; const L = this.comms, n = L.length; this.say('Quill', pick(TEN_HEAR)); this.say('Caller', pick(TEN_SAY.come)); L.splice(Math.min(1, n), 0, ...L.splice(n)); /* before anything else that waits */ this.airT = this.t + 9; this.toast('A Tenant is coming for the ' + c.name, '#ffce6a'); Snd.play('lodge', this.vol(w), 1.5); return true;
  },
  // One comes in at the nearest edge that leaves time to shoot, for one machine, and it aims one step below the battle (tenDiff): more cost the player's side too much. A wreck that is gone by then turns it round.
  tenVisit(dt) {
    const T = this.ten, w = T.goal; if (!this.tenFree(w) || !this.wrecks.includes(w)) { T.goal = null; if (T.wait > 0 && !w.on) { T.quiet = true; this.say('Quill', pick(TEN_LATE)); } return; } if (!(T.wait > 0) || (T.wait -= dt) > 0) return;
    const [x, y] = [[30, w.y], [MAPW - 30, w.y], [w.x, 40], [w.x, MAPH - 30]].map(p => [...p, Math.hypot(p[0] - w.x, p[1] - w.y)]).filter(p => p[2] > 300).sort((a, b) => a[2] - b[2])[0]; this.tenCaller(x, y, 1, 0); T.came = true;
  },
  // Somebody new of theirs: from the roster or put down in the sandbox.
  tenJoin(m, one) {
    if (!this.ten) this.tenSetup(); if (m.proud) return; m.proud = true; m.ins = m.ch.ten === 'landlord' ? 5 : 1; if (m.ten) { if (!m.kept) m.name = 'Lodger'; this.tenWorn(m, hash(m.x | 0, m.y | 0, 7)); }
    if (m.ch.ten === 'caller' && !one && !m.player) for (const s of [-1, 1]) { const q = this.tenCaller(m.x + 24, m.y + s * 34, m.side, 1); q.pal = m.pal; if (m.ai?.passive) q.ai.passive = true; }
  },
  tenDiff(side) { return side && this.horde ? tenWave(this.horde.w) : side && !this.cfg.box ? this.ten.visit ? DIFF[{ medium: 'easy', hard: 'medium', impossible: 'hard' }[this.cfg.diff]] || this.diff : this.diff : DIFF.medium; },
  tenCaller(x, y, side, ins) { const d = this.tenDiff(side), m = new Mech(CHASSIS.caller, stock('caller'), side, x, y, (side ? ENEMY_PAL : ALLY_PAL)[0], null); m.proud = true; m.ins = ins; this.brain(m, d); this.mechs.push(m); return m; },
  // Half the plate, half the frame, and what was shot off stays off. Something to stand on and something to shoot with is always left.
  tenWorn(m, r) {
    if (r !== undefined) { const L = ['LA', 'RA', 'LT', ''], c = L[r * 4 | 0]; if (c && m.w.some(w => w.comp !== c && w.comp !== c[0] + 'A')) { m.str[c] = 0; if (c[1] === 'T') m.str[c[0] + 'A'] = 0; } }
    if (m.str.LL <= 0 && m.str.RL <= 0) m.str.LL = m.str.RL = 1; if (m.w.length && !m.w.some(w => m.str[w.comp] > 0)) { const c = m.w[0].comp; m.str[c] = 1; if (c[1] === 'A' && m.str[c[0] + 'T'] <= 0) m.str[c[0] + 'T'] = 1; }
    for (const c of COMPS) { const on = m.str[c] > 0 || c === 'CT' || c === 'HD'; m.str[c] = on ? m.stx[c] * (m.lv ? TEN.me[1] : .65) : 0; m.arn[c] = on ? m.arx[c] * (m.lv ? TEN.me[0] : .5) : 0; } for (const t of ['B', 'M']) m.ammo[t] *= .6; m.gad = null;
  },
  tenSay(k, who, p) {
    if (this.over || this.comms.length || this.t < (this.airT || 0) || Math.random() > p) return; const T = this.ten, L = TEN_SAY[k].filter(q => q !== T.last), q = pick(L.length ? L : TEN_SAY[k]); T.last = q; this.airT = this.t + 9; this.say(who, q);
    // Quill has a decoder: the first line always, then about one in three.
    if (!T.told || Math.random() < .34) { this.say('Quill', T.told && Math.random() < .3 ? pick(TEN_HUSH) : pick(TEN_QUILL) + q); T.told = true; }
  },
  // Can somebody live there?
  tenFree(w, m) { const c = w.m.ch; if (w.key && w.key !== m && !w.key.dead) return false; return !w.done && !w.slag && !w.on && !c.unit && !c.flesh && !c.solo; },
  // A fresh wreck: a house, or the ashes of one. Whoever is left inside gets out.
  tenWreck(e, w) {
    if (this.ten.quiet && this.net !== 'guest' && !this.tenHear(e, w)) return;
    w.hold = TEN.brk; if (isTen(e)) { w.slag = true; if (e.ten && e.tenLoot) w.loot = e.tenLoot; w.done = !w.loot?.length; } else if (!e.ch.unit && !e.ch.flesh) { w.loot ||= []; w.done = false; }
    if (this.net !== 'guest' && !e.side && !isTen(e) && !e.player) { const q = this.mechs.find(m => m.side && isTen(m) && !m.dead && !m.nest); if (q) this.tenSay('kill', q.name, 1); }
    if (this.net !== 'guest' && e.ins > 0) { for (let i = 0; i < e.ins; i++) { const a = Math.random() * TAU; this.tenCaller(e.x + Math.cos(a) * 20, e.y + Math.sin(a) * 20, e.ctrl ? e.ctrl.side : e.side, 0); } e.ins = 0; if (e.ch.ten === 'landlord') this.toast('All the windows open', '#ffce6a'); }
  },
  tenRedo(w) { w.cv = mechSprite(null, w.m.ch, w.m.mts, w.pal, w.st); },
  // Used up, burnt out or broken.
  tenSlag(w, why) { w.slag = true; w.on = 0; w.thr = null; w.loot = []; w.done = true; w.pal = palOf('#1e1a1a', '#2a2422', 'gRed'); w.st = { ...w.st, ten: 0, dmg: { HD: 2, CT: .95, LT: .95, RT: .95, LA: 2, RA: .95, LL: .95, RL: .95 } }; this.tenRedo(w); if (why) this.float(w.x, w.y - 30, why, '#a09888'); },
  // It stands up: a new machine in place of the wreck. In a replay m is already there.
  tenUp(w, m) {
    const o = w.m; if (this.net === 'guest') { const q = new Mech(o.ch, o.lo, m.side, m.x, m.y, o.pal, null); for (const k of ['lo', 'mts', 'w', 'st', 'ammo', 'ammoX', 'rig', 'sh', 'gad']) m[k] = q[k]; m.tuned = false; this.tune(m); m.key = ''; } m.pal = o.gaveUp ? w.pal : o.pal; m.ten = 1; m.name = 'Lodger'; m.leg = o.leg; m.torso = o.torso; m.crouch = 5; o.gaveUp = false;
    this.wrecks = this.wrecks.filter(q => q !== w); if (this.near_ === w) this.near_ = null; for (let i = 0; i < 8; i++) this.dust(m.x + $rand(-m.r, m.r), m.y + $rand(-m.r, m.r) * .6); Snd.play('lodge', this.vol(m));
  },
  tenRise(c, w) {
    const o = w.m, d = c.lv ? null : this.tenDiff(c.side), m = new Mech(o.ch, o.lo, c.side, w.x, w.y, o.pal, d); for (const k of COMPS) if (o.str[k] <= 0 && k !== 'CT' && k !== 'HD') m.str[k] = 0;
    m.proud = true; m.ins = c.ins; m.tenLoot = w.loot || []; if (c.lv) { m.lv = m.ten = 1; m.ins = 0; } this.tenWorn(m); if (!c.lv) this.brain(m, d); if (c.ai?.passive) { m.ai.passive = true; } m.met = true; this.mechs.push(m); this.tenUp(w, m); if (c.lv) return this.tenHome(c, m); c.dead = c.paid = true; c.nest = null; if (this.horde) m.ai.goal = [this.horde.core.x, this.horde.core.y]; const own = o === (this.ride0 || this.me);
    if (own) this.toast('Your old machine has got up', '#ffce6a'); else if (m.side) this.toast('A wreck has got up', '#ffce6a'); this.tenSay(own ? 'own' : 'up', 'Lodger', own ? 1 : .5);
  },
  tenGone(c) { if (c.nest) { c.nest.on = 0; c.nest = null; } if (c.player && !c.dead) { this.toast('Nobody home', '#e8553a'); this.ui.phase('dead'); } this.burst(c.x, c.y, 14, '#ffce6a', 60, 60, 14); if (!c.dead) { c.dead = c.paid = true; c.v = c.vx = c.vy = 0; } },
  // Callers fly in a straight line to the nearest empty wreck. Without one they drift away from you, and in the end they leave.
  tenFly(m, dt) {
    m.flash = Math.max(0, m.flash - dt * 8); m.phase += dt * 5; m.stride = 1; const px = m.x, py = m.y, w = m.nest;
    if (w) {
      if (w.done || w.slag || !this.wrecks.includes(w)) { m.nest = null; if (w.done) return this.tenGone(m); } else { m.x = w.x; m.y = w.y; m.vx = m.vy = m.v = 0; m.r = w.r; w.on += dt; const n = Math.min(10, Math.ceil(w.on / TEN.up * 10)); if (n !== w.st.ten) { w.st.ten = n; this.tenRedo(w); } if (w.on >= TEN.up) this.tenRise(m, w); return; }
    }
    m.r = 8; m.kx = m.ky = 0; if (m.lv) return this.tenSteer(m, dt); if (m.ai.passive || m.stun > 0) return; if (!(m.to_ && this.tenFree(m.to_) && this.wrecks.includes(m.to_)) || (m.seek = (m.seek || 0) - dt) < 0) { m.seek = 1; let b = 1e9; m.to_ = null; for (const q of this.wrecks) if (this.tenFree(q)) { const D = Math.hypot(q.x - m.x, q.y - m.y) + (this.mechs.some(e => e !== m && !e.dead && e.to_ === q) ? 160 : 0); if (D < b) { b = D; m.to_ = q; } } }
    let a, v = m.st.spd || 96; const q = m.to_; if (q) { m.wait_ = 0; const D = Math.hypot(q.x - m.x, q.y - m.y); if (D < 7) { q.on = .01; q.thr = null; m.nest = q; Snd.play('knock', this.vol(m)); if (!this.ten.tip && m.side) { this.ten.tip = true; this.toast('Somebody moves into a wreck. Shoot it or strip it', '#ffce6a'); } this.tenSay('call', 'Caller', .7); return; } a = Math.atan2(q.y - m.y, q.x - m.x) + Math.sin(this.t * 2.3 + m.phase * .2) * Math.min(.5, D / 200); }
    else { if ((m.wait_ = (m.wait_ || 0) + dt) > TEN.wait && !this.cfg.box) { this.tenSay('gone', 'Caller', 1); return this.tenGone(m); } let e = null, b = 1e9; for (const o of this.mechs) if (o.side !== m.side && !o.dead) { const D = Math.hypot(o.x - m.x, o.y - m.y); if (D < b) { b = D; e = o; } } a = e && b < 260 ? Math.atan2(m.y - e.y, m.x - e.x) + .8 : this.t * .5 + m.phase * .01; v *= .6; }
    m.x = clamp(m.x + Math.cos(a) * v * dt, 30, MAPW - 30); m.y = clamp(m.y + Math.sin(a) * v * dt, 40, MAPH - 30); m.leg = m.torso = a; m.vx = (m.x - px) / dt; m.vy = (m.y - py) / dt; m.v = v;
  },
  // A Quilt without an arm fetches one. True while it is busy with that.
  tenThink(m, dt) {
    if (m.ch.ten === 'caller') { m.ai.tgt = null; return true; } if (m.ch.ten !== 'quilt' || m.ai.passive) return false; const A = m.ai, c = ['RA', 'LA'].find(c => m.str[c] <= 0 && m.str[c[0] + 'T'] > 0); if (!c) { m.sew = null; return false; }
    if (!m.sew || !this.tenFree(m.sew) || !this.wrecks.includes(m.sew)) { if ((m.sewT = (m.sewT || 0) - dt) > 0) return false; m.sewT = 1.5; m.sew = this.wrecks.filter(w => this.tenFree(w) && Math.hypot(w.x - m.x, w.y - m.y) < TEN.reach).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0] || null; m.sewN = 0; A.path = []; A.think = 0; if (!m.sew) return false; if (m.vis) this.toast('The Quilt is going for a new arm', '#ffce6a'); }
    const w = m.sew, D = Math.hypot(w.x - m.x, w.y - m.y); if (D < w.r + m.r + 10) { m.ix = m.iy = 0; if (Math.random() < dt * 14) this.burst(w.x + $rand(-9, 9), w.y, 2, '#ffce6a', 50, 50, 14); if ((m.sewN += dt) > 1.6) { const L = ['RA', 'LA'].flatMap(k => w.m.lo.items[k]).filter(i => ITEMS[i.id].weapon && !ITEMS[i.id].flesh).slice(0, 2).map(i => i.id); m.sew = null; this.tenArm(m, c, L.length ? L : ['las'], w); this.tenSay('sew', 'Quilt', 1); } }
    else { if ((A.think -= dt) < 0) { A.think = .8; A.path = this.path(m, w.x, w.y); } A.mx = w.x - m.x; A.my = w.y - m.y; this.follow(m); if (m.v < 5) { if ((A.stuck += dt) > 5) { A.stuck = 0; m.sew = null; m.sewT = 12; return false; } } else A.stuck = 0; m.ix = A.mx; m.iy = A.my; }
    // It still shoots while it walks.
    const e = A.tgt; if (e && !e.dead && e.vis) { m.aimA = Math.atan2(e.y - m.y, e.x - m.x); m.aimD = Math.hypot(e.x - m.x, e.y - m.y); if (!this.los(m.x, m.y, e.x, e.y)) this.auto(m, e, A.d.heat, A.d.trig * dt * 5); } else m.aimA = m.leg; return true;
  },
  tenArm(m, c, ids, w) {
    if (w) this.tenSlag(w, 'Taken'); const cd = m.w.map(q => [q.comp, q.cd]), lo = m.lo = JSON.parse(JSON.stringify(m.lo)); lo.items[c] = ids.filter(i => ITEMS[i]?.weapon).map(id => ({ id })); m.str[c] = m.stx[c] * .7; m.arn[c] = m.arx[c] * .6; m.mts = mounts(m.ch, lo);
    m.w = m.mts.map((q, i) => ({ m: q, i, d: loaded(q.d, m.st['load' + q.d.type]), comp: q.comp, g: q.it.g || 1, cd: 1, beam: 0, kick: 0, on: true })); m.w.forEach(q => { const o = cd.find(z => z && z[0] === q.comp); if (o && q.comp !== c) q.cd = Math.max(0, o[1]); }); for (const t of ['B', 'M']) if (m.w.some(q => q.d.type === t)) { m.ammoX[t] = Math.max(m.ammoX[t], 40); m.ammo[t] = Math.max(m.ammo[t], 30); } m.key = ''; this.burst(m.x, m.y, 14, '#ffce6a', 70, 70, 22); Snd.play('knock', this.vol(m), .7);
  },
  // A Landlord pulls a wreck to its enemy and puts it down half awake.
  tenLet(m, dt) {
    if ((m.letT ??= 6) > 0) m.letT -= dt; const w = m.let_; if (w && (w.thr !== m || !this.wrecks.includes(w))) { m.let_ = null; return; }
    if (!w) { const e = m.ai?.tgt || (m.player ? this.mechs.find(q => q.side !== m.side && !q.dead && q.vis) : null); if (m.letT > 0 || !(m.ins > 0) || !e || e.dead || m.ai?.passive || Math.hypot(e.x - m.x, e.y - m.y) > 620) return; const q = this.wrecks.filter(w => this.tenFree(w) && !w.thr && Math.hypot(w.x - m.x, w.y - m.y) < TEN.reach).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0]; if (!q) { m.letT = 3; return; } q.thr = m; m.let_ = q; m.letE = e; m.letN = 0; this.toast('The Landlord throws a thread. Cut it', '#ffce6a'); Snd.play('lodge', this.vol(m), 1.6); return; }
    const e = m.letE, a = Math.atan2(w.y - e.y, w.x - e.x), X = clamp(e.x + Math.cos(a) * 125, 70, MAPW - 70), Y = clamp(e.y + Math.sin(a) * 125, 90, MAPH - 70), D = Math.hypot(X - w.x, Y - w.y); m.letN += dt; if (D > 8 && m.letN < 9 && !e.dead) { const v = Math.min(D, 95 * dt); w.x += (X - w.x) / D * v; w.y += (Y - w.y) / D * v; if (Math.random() < dt * 10) this.dust(w.x, w.y + 6); }
    else { w.thr = null; m.let_ = null; m.letT = 13; m.ins--; this.clearAt(w.x, w.y, 30); const c = this.tenCaller(w.x, w.y, m.side, 0); c.nest = w; w.on = TEN.up * .45; Snd.play('knock', this.vol(w)); this.tenSay('let_', 'Landlord', .8); return; }
    // Fire across the thread, or somebody walking through it, cuts it.
    const near = (x, y, r) => { const dx = w.x - m.x, dy = w.y - m.y, l = dx * dx + dy * dy || 1, u = clamp(((x - m.x) * dx + (y - m.y) * dy) / l, 0, 1); return u > .12 && Math.hypot(m.x + dx * u - x, m.y + dy * u - y) < r; }, seg = b => { for (let i = 1; i < 12; i++) if (near(b.x + (b.X - b.x) * i / 12, b.y + (b.Y - b.y) * i / 12, 9)) return true; };
    if (this.mechs.some(q => q.side !== m.side && !q.dead && q.ch.id !== 'caller' && near(q.x, q.y, q.r)) || this.shots.some(s => s.side !== m.side && !(s.wait > 0) && near(s.x, s.y, 9)) || this.beams.some(b => b.zap && Number.isFinite(b.X) && seg(b)) || this.mechs.some(q => q.side !== m.side && !q.dead && q.w.some(z => z.beam > 0 && z.vis && seg(z.vis)))) { w.thr = null; m.let_ = null; m.letT = 13; this.float(w.x, w.y - 34, 'Thread cut', '#ffce6a'); this.burst(w.x, w.y, 10, '#ffce6a', 80, 60, 14); }
  },
  // Every step: threads, and wrecks that burn or break before anybody moves in.
  tenTick(dt) {
    if (this.ten.quiet) return; if (this.ten.goal && !this.over) this.tenVisit(dt); this.tenPull(dt); if (this.over && !this.cfg.box) return; if ((this.ten.tauntT = (this.ten.tauntT ?? 7) - dt) < 0) { this.ten.tauntT = $rand(10, 17); const L = this.mechs.filter(m => isTen(m) && !m.dead && !m.player && !m.nest && m.vis && Math.hypot(m.x - this.me.x, m.y - this.me.y) < 480); if (L.length) this.tenSay('taunt', pick(L).name, 1); } for (const m of [...this.mechs]) if (m.ch.ten === 'landlord' && !m.dead && !m.down) this.tenLet(m, dt);
    const F = this.shots.filter(s => s.D.kind === 'flame' && !(s.wait > 0)); for (const w of this.wrecks) { if (w.on && !this.mechs.some(c => c.nest === w && !c.dead)) { w.on = 0; w.st.ten = 0; w.moved = true; this.tenRedo(w); } if (w.done && !w.loot?.length || w.slag || w.on) continue; const hot = F.some(s => Math.hypot(s.x - w.x, s.y - w.y) < w.r + 6) || this.gHot?.some(h => Math.hypot(h.x - w.x, h.y - w.y) < 26); if (hot) { w.fireT = (w.fireT || 0) + dt; if (Math.random() < dt * 20) this.part(w.x + $rand(-12, 12), w.y + $rand(-6, 6), $rand(4, 20), .5, 'fire', $rand(3, 6), '', 0, 0, 34); if (w.fireT > TEN.burn) this.tenSlag(w, 'Burnt out'); } }
    if (this.ten.came && !this.mechs.some(m => isTen(m) && !m.dead)) { this.ten.goal = null; this.ten.quiet = true; } // the one visitor is gone: an ordinary battle again
  },
  tenBlast(x, y, r, dmg) { if (this.ten.quiet) return; for (const w of this.wrecks) if (w.hold > 0 && !w.slag && !w.on) { const d = Math.hypot(w.x - x, w.y - y) - w.r; if (d < r && (w.hold -= dmg * (1 - Math.max(0, d) / r)) <= 0) this.tenSlag(w, 'Broken'); } },
  // For a replay: which wrecks are lit or on their way.
  tenState() { return this.ten ? this.wrecks.filter(w => w.on || w.thr || w.moved).map(w => { w.moved = !!w.thr; return [w.m.nid, n1(w.x), n1(w.y), n1(w.on || 0), w.thr ? w.thr.nid : -1]; }) : 0; },
  tenTake(L, by) { if (!this.ten || !Array.isArray(L)) return; for (const w of this.wrecks) { const q = L.find(q => q[0] === w.m.nid); w.on = q ? fin(q[3], 0, 9) : 0; w.thr = q && by.get(q[4]) || null; if (q) { w.x = fin(q[1], 0, MAPW, w.x); w.y = fin(q[2], 0, MAPH, w.y); } const n = w.slag ? 0 : Math.min(10, Math.ceil(w.on / TEN.up * 10)); if (n !== (w.st.ten || 0)) { w.st.ten = n; this.tenRedo(w); } } },
  // Light over both views, and an arrow at the edge to a wreck that is about to stand.
  tenPaint(x) {
    const at = (X, Y, z) => this.scr(X, Y, z), glow = (p, r, a, c = '#ffb648') => { if (p[0] < -99 || p[1] < -99 || p[0] > this.lw + 99 || p[1] > this.lh + 99) return; const q = r | 0; x.globalAlpha = a; x.drawImage(puff(c, q), p[0] - q | 0, p[1] - q | 0, q * 2, q * 2); }, eye = (X, Y) => this.spec || this.eyes().some(e => (e.x - X) ** 2 + (e.y - Y) ** 2 < (e.st.sens + 20) ** 2);
    x.save(); x.globalCompositeOperation = 'lighter'; const u = .85 + Math.sin(this.t * 5) * .15; for (const m of this.mechs) if (!m.dead && isTen(m) && (m.vis || this.spec || !m.side)) { if (m.nest || this.fp && !this.pic && m === this.me) continue; const c = m.ch.ten === 'caller'; glow(at(m.x, m.y, c ? 18 : m.hgt * .7), c ? 15 : m.r * 1.5, (c ? .5 : .16) * u); if (c) glow(at(m.x, m.y, 18), 6, .7, '#ffe9b8'); }
    for (const w of this.wrecks) { if (w.on && eye(w.x, w.y)) glow(at(w.x, w.y, 12), w.r * 1.6, (.12 + w.on * .07) * u); const m = w.thr; if (m && !m.dead && (eye(w.x, w.y) || m.vis)) { x.fillStyle = '#ffce6a'; for (let i = 0; i <= 44; i++) { const f = i / 44, p = at(m.x + (w.x - m.x) * f, m.y + (w.y - m.y) * f, lerp(m.hgt * .8, 10, f) - Math.sin(f * Math.PI) * 8); x.globalAlpha = (i + this.t * 12 | 0) % 6 ? .5 : 1; x.fillRect(p[0] | 0, p[1] | 0, 2, 2); } } }
    x.restore(); if (this.pic) return; if (this.me.lv && !this.spec && !this.me.dead) this.tenSigns(x, at); const G = this.over ? null : this.ten.goal; if (G) { const p = at(G.x, G.y, 34); if (p[0] > 6 && p[1] > 8 && p[0] < this.lw - 6 && p[1] < this.lh - 8) tenSign(x, p[0] | 0, p[1] | 0, Math.sin(this.t * 6) > 0 ? '#ffe9b8' : '#ffce6a'); } if (this.fp) return; x.fillStyle = Math.sin(this.t * 9) > 0 ? '#ffce6a' : '#ff9a30'; for (const w of this.wrecks) if (w.on || w === G) { const p = at(w.x, w.y, 10), W = this.lw, H = this.lh; if (p[0] > 8 && p[1] > 8 && p[0] < W - 8 && p[1] < H - 8) continue; const dx = p[0] - W / 2, dy = p[1] - H / 2, k = Math.min((W / 2 - 14) / Math.abs(dx || 1), (H / 2 - 14) / Math.abs(dy || 1)), X = W / 2 + dx * k | 0, Y = H / 2 + dy * k | 0; x.fillRect(X - 3, Y - 3, 7, 7); x.fillRect(X - 1, Y - 5, 3, 11); x.fillRect(X - 5, Y - 1, 11, 3); }
  },
  // ----- playing as one: m.lv is a player who is a Tenant, in whatever body. Works for both players online: always go through m, never this.me. -----
  tenTell(m, s) { if (m.player) this.toast(s, '#ffce6a'); else if (m.human) this.tell?.(s, '#ffce6a'); },
  // The start: your own mech, but as a wreck that has got up.
  tenSeat(m) { if (m.ch.flesh || m.ch.unit) return; const g = m.gad; m.ten = m.lv = 1; m.proud = true; m.ins = 0; this.tenWorn(m); m.gad = g; },
  // From one body into the next: the seat, the count, the gadget and the key go along.
  tenSwap(o, m) {
    Object.assign(m, { lv: 1, name: o.name, tag: o.tag, met: true, aimA: o.aimA, aimD: o.aimD, gad: o.gad || null, key_: o.key_ || null, safe: this.t + 1 }); if (m.gad) m.gad.c = 'CT'; if (m.key_) m.key_.key = m; if (!this.mechs.includes(m)) this.mechs.push(m); o.trig = 0; for (const w of o.w) w.beam = 0; for (const e of this.mechs) if (e.ctrl?.by === o) this.release(e);
    if (this.me === o) { this.ride0 ||= o; o.player = false; m.player = true; this.footMe(m); } else if (o.human) { Object.assign(m, { human: true, stat: o.stat, inp: o.inp, inN: o.inN }); o.human = false; this.guest = m; this.tune(m); }
  },
  // Out of a body that is dead or given up: a Caller with six seconds, or straight into the wreck behind the second key.
  tenOut(o) {
    if (this.net === 'guest') return null; const c = new Mech(CHASSIS.caller, stock('caller'), o.side, o.x, o.y, o.pal, null); c.proud = true; c.ins = 0; c.leg = c.torso = o.torso; c.end = this.t + TEN.air; this.tenSwap(o, c); const w = c.key_; if (w && this.tenFree(w, c) && this.wrecks.includes(w)) this.tenIn(c, w, .6); else this.tenTell(c, 'Out of the house. Find a wreck'); return c;
  },
  tenIn(c, w, f) { if (w.key) { w.key = null; c.key_ = null; } w.thr = null; w.on = TEN.up * f; c.nest = w; c.x = w.x; c.y = w.y; Snd.play('knock', this.vol(w)); },
  tenNear(m, r = 26) { return this.wrecks.filter(w => this.tenFree(w, m) && Math.hypot(w.x - m.x, w.y - m.y) < w.r + m.r + r).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]; },
  // The button: leave this body and take the wreck beside it.
  tenAsk(m) { if (m.dead || m.ch.ten === 'caller' || this.over === 'loss') return false; const w = this.tenNear(m); if (!w) { this.tenTell(m, 'No empty wreck beside you'); return false; } return this.tenGo(m, w); },
  tenGo(m, w) { const c = this.tenOut(m); if (c.nest !== w) { if (c.nest) { c.nest.on = 0; c.nest = null; } this.tenIn(c, w, .6); } if (!m.dead) { m.dead = true; m.v = m.vx = m.vy = 0; this.leaveWreck(m); } return true; },
  tenHome(c, m) { if (m.tenLoot.length && !m.side && !this.cfg.duel) this.loot.push(...m.tenLoot); m.tenLoot = []; c.dead = true; c.nest = null; m.aimA = m.torso; this.tenSwap(c, m); this.tenTell(m, `The ${m.ch.name} is home now`); if (Math.random() < .5) this.tenSay('up', 'Lodger', 1); },
  // Six seconds in the open. Touch an empty wreck and you are in.
  tenSteer(m, dt) {
    const l = Math.hypot(m.ix || 0, m.iy || 0), px = m.x, py = m.y; if (l > .1) { m.leg = m.torso = Math.atan2(m.iy, m.ix); const v = TEN.fly * Math.min(1, l) * dt; m.x = clamp(m.x + Math.cos(m.leg) * v, 30, MAPW - 30); m.y = clamp(m.y + Math.sin(m.leg) * v, 40, MAPH - 30); } m.vx = (m.x - px) / dt; m.vy = (m.y - py) / dt; m.v = Math.hypot(m.vx, m.vy);
    if (m.end && this.t > m.end && !this.over && !this.cfg.box) return this.tenGone(m); const w = this.tenNear(m, -8); if (w) this.tenIn(m, w, .5);
  },
  // ----- their four gadgets. Returns the seconds until the next use, or 0. -----
  tenGad(m, k) {
    const no = s => { this.tenTell(m, s); return 0; }; if (m.ch.ten === 'caller') return 0;
    if (k === 'key') { const w = m.key_; if (w && this.wrecks.includes(w) && this.tenFree(w, m)) { this.tenGo(m, w); return 25; } const q = this.tenNear(m, 40); if (!q) return no('No empty wreck beside you'); q.key = m; m.key_ = q; Snd.play('knock', this.vol(m)); this.tenTell(m, 'This one is kept for you'); return 3; }
    if (k === 'porch') { const a = m.aimA, D = clamp(m.aimD || 150, 60, 150); this.gadDecoy(m); const e = this.mechs.at(-1); for (let d = D; d > 20; d -= 10) if (this.gadFree(e, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d)) { e.x = m.x + Math.cos(a) * d; e.y = m.y + Math.sin(a) * d; break; } e.ten = 1; e.end = this.t + GADS.porch.life; e.ai.goal = [e.x, e.y]; e.still = true; m.jamT = this.t + GADS.porch.life; this.senT = 0; this.tenTell(m, 'The light is on over there'); return 40; }
    if (k === 'line') { const off = q => Math.abs(angDiff(Math.atan2(q.y - m.y, q.x - m.x), m.aimA)), D = q => Math.hypot(q.x - m.x, q.y - m.y), e = this.mechs.filter(q => q.side !== m.side && !q.dead && !q.ch.unit && !q.fake && !q.ch.war && WC(q.ch) === 'L' && D(q) < 260 && off(q) < .5).sort((a, b) => off(a) - off(b))[0], w = !e && this.wrecks.filter(q => this.tenFree(q, m) && !q.thr && D(q) < 460 && D(q) > m.r + q.r + 20).sort((a, b) => off(a) * 200 + D(a) - off(b) * 200 - D(b))[0]; if (!e && !w) return no('Nothing to pull'); m.pull = { e, w, t: 0 }; if (w) w.thr = m; Snd.play('lodge', this.vol(m), 1.6); return 16; }
    const L = this.mechs.filter(q => q.side !== m.side && !q.dead && !isTen(q) && !q.ch.flesh && !q.ch.war && !q.fake && Math.hypot(q.x - m.x, q.y - m.y) < 320); if (!L.length) return no('Nobody near enough to listen'); for (const q of L) { q.jam = Math.max(q.jam || 0, 3); for (const w of q.w) w.beam = 0; } this.comms.length = 0; this.say('Dead Pilot', pick(['Hold fire. Hold fire, that is an order.', 'Check your targets. That one is ours.', 'All units, cease fire. It is me. It is only me.'])); Snd.play('radio'); return 40;
  },
  tenPull(dt) {
    for (const m of this.mechs) { const P = m.pull; if (!P) continue; const q = P.e || P.w, D = Math.hypot(q.x - m.x, q.y - m.y), end = () => { m.pull = null; if (P.w) { P.w.thr = null; P.w.moved = true; } }; P.t += dt; if (m.dead || P.t > 4 || D < m.r + q.r + 10 || (P.e ? q.dead : !this.wrecks.includes(q) || q.on)) { end(); continue; }
      const v = Math.min(D, 130 * dt), x = q.x + (m.x - q.x) / D * v, y = q.y + (m.y - q.y) / D * v; if (P.e && !this.gadFree(q, x, y)) { end(); continue; } q.x = x; q.y = y; if (P.e && Math.random() < dt * 40) { const f = Math.random(); this.burst(lerp(m.x, x, f), lerp(m.y, y, f), 1, '#ffce6a', 8, 8, 14); } if (Math.random() < dt * 10) this.dust(x, y + 6); }
  },
  // For the player who is one: a little house over every empty wreck, and the time that is left outside.
  tenSigns(x, at) {
    const m = this.me, out = m.ch.ten === 'caller', L = this.wrecks.filter(w => this.tenFree(w, m)), W = this.lw, H = this.lh, u = Math.sin(this.t * 6) > 0; let b = null, s = 1e9; for (const w of L) { const D = Math.hypot(w.x - m.x, w.y - m.y); if (D < s) { s = D; b = w; } }
    const house = (X, Y, c) => tenSign(x, X, Y, c);
    for (const w of L) { const p = at(w.x, w.y, 34); if (p[0] > 6 && p[1] > 8 && p[0] < W - 6 && p[1] < H - 8) house(p[0] | 0, p[1] | 0, w.key ? '#a8f0c8' : w === b && u ? '#ffe9b8' : '#ffce6a'); else if (w === b && out && !this.fp) { const dx = p[0] - W / 2, dy = p[1] - H / 2, k = Math.min(1, Math.min(W, H) * .3 / Math.hypot(dx, dy)); house(W / 2 + dx * k | 0, H / 2 + dy * k | 0, u ? '#ffe9b8' : '#ffce6a'); } }
    if (out && m.end && !m.nest && !this.over) text(x, (L.length ? 'Find a wreck ' : 'No wreck left ') + Math.max(0, Math.ceil(m.end - this.t)), W / 2, H * .5 | 0, '#ffce6a', .5);
  }
});

// ----- Last Stand -----
// Only with cfg.tens (a switch on the page, with records of its own). Before every wave somebody puts old machines out in front of the hearth; then lamps come with the xenoids and want them.
// cost in the wave's budget, first wave, scrap for a kill, as in HIVE.
const TENS = { caller: [14, 1, 3], lodger: [45, 3, 10], quilt: [85, 6, 20], landlord: [190, 9, 50] }, tenWave = w => crew(.19 + w * .011, .3 + w * .02);
function tenCrowd(L, w) {
  let b = (28 + 24 * w + 1.7 * w * w) * .28, n = L.length; const o = [], ids = Object.keys(TENS).filter(k => TENS[k][1] <= w); while (n && b > 0) b -= HIVE[L[--n]]?.[0] || 0; L = L.slice(0, n); b = (28 + 24 * w + 1.7 * w * w) * .5;
  if (w >= 9 && w % 3 === 0) { o.push('landlord', 'caller', 'caller'); b -= TENS.landlord[0]; } while (b >= 14 && o.length < 14) { const can = ids.filter(k => k !== 'landlord' && TENS[k][0] <= b), k = o.filter(q => q === 'caller').length < 2 ? 'caller' : pick(can); o.push(k); b -= TENS[k][0]; } if (!o.length) o.push('caller');
  for (const k of o) L.splice(Math.random() * (L.length + 1) | 0, 0, k); return L;
}
Object.assign(Battle.prototype, {
  tenStand() { this.ten = { t: 0, tip: false }; this.tenLots(); },
  // Old machines for the next wave: two at first, later more, never over six free ones. Strip them, burn them or leave them.
  tenLots() {
    const z = this.horde, c = z.core, free = this.wrecks.filter(w => this.tenFree(w)).length; let n = Math.min(6 - free, 2 + Math.floor(z.w / 4)), g = 0; for (; n > 0 && g < 60; g++) { const a = Math.random() * TAU, r = $rand(230, 400), x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (x < 80 || y < 100 || x > MAPW - 80 || y > MAPH - 80 || ['lava', 'deep', 'water', 'brine'].includes(this.terr(x, y)) || this.propAt(x, y)?.p.solid || this.wrecks.some(w => Math.hypot(w.x - x, w.y - y) < 90) || this.mechs.some(m => !m.dead && Math.hypot(m.x - x, m.y - y) < 80)) continue; this.hulk(pick(z.w < 4 ? ['jackal', 'templar'] : z.w < 9 ? ['jackal', 'templar', 'harrow', 'bastion'] : ['harrow', 'bastion', 'cathedral']), x, y); this.wrecks.at(-1).hold = TEN.brk; n--; }
    this.toast('Somebody has put old machines out. Strip them or burn them', '#ffce6a');
  }
});
