// Cold Steel: Training. One short mission in a borrowed Templar that teaches walking, shooting, targeting, heat, parts and salvage by doing them. Nothing is earned or lost.
// LESSONS: go(B) starts one, goal(B) the line at the top, done(B) ends it, marks(B) where the arrows point. B.cfg.teach(what) names the control on the device in use.
const TRX = 560, TRY = 672;
const trSay = (B, s) => { B.comms.length = 0; B.say('Hask', s); }, trDummy = B => B.trD && !B.trD.dead ? [B.trD] : [];
const LESSONS = [
  { go(B) { B.trR = [[TRX - 125, TRY - 15], [TRX + 20, TRY - 70]]; trSay(B, `I am Hask. I teach people to stay alive in these. Use ${B.cfg.teach('walk')} and walk into the ring.`); },
    goal: B => `Walk into the ring. ${2 - B.trR.length} of 2`, marks: B => B.trR.slice(0, 1).map(([x, y]) => ({ x, y })), done(B) { const m = B.me, r = B.trR[0]; if (r && Math.hypot(r[0] - m.x, r[1] - m.y) < 38) { B.trR.shift(); Snd.play('ok'); if (B.trR.length) trSay(B, 'The legs turn slower than the guns. Give them time. Now the next one.'); } return !B.trR.length; } },
  { go(B) { const m = B.me; B.trP = [[-70, -80, 'crate'], [115, -35, 'fuel'], [-120, 25, 'crate']].map(([x, y, k]) => B.erect(k, m.x + x, clamp(m.y + y, 100, MAPH - 60), 24, 20)); trSay(B, `Now the guns. Aim with ${B.cfg.teach('aim')}. ${B.cfg.teach('fire')} Break all three. The red drum bites back, so keep off it.`); },
    goal: B => `Shoot the targets. ${B.trP.filter(o => o.hp <= 0).length} of 3`, marks: B => B.trP.filter(o => o.hp > 0), done: B => B.trP.every(o => o.hp <= 0) },
  { go(B) { const m = B.me, x = m.x > MAPW / 2 ? m.x - 170 : m.x + 170, y = clamp(m.y, 200, MAPH - 200), d = B.trD = B.join('jackal', 1, x, y, { name: 'Dummy' }); d.ai.passive = d.met = true; d.dm = 0; d.fix = [d.x, d.y]; d.leg = d.torso = Math.atan2(m.y - d.y, m.x - d.x); B.pickT = null; trSay(B, `An empty Jackal on a tow line. ${B.cfg.teach('target')} Your guns then follow it while it is in sight.`); },
    goal: () => 'Target the Jackal', marks: trDummy, done: B => B.pickT === B.trD || B.fp && B.me.tgt === B.trD },
  { go(B) { B.me.st.diss = B.trDiss * .15; trSay(B, `Every shot makes heat. I have shut your heat sinks. ${B.cfg.teach('all')} Do it until the heat gauge is two thirds full.`); },
    goal: B => `Fire until the heat reaches 65%. Now ${Math.min(99, Math.round(B.me.heat / B.me.st.cap * 100))}%`, marks: trDummy, done(B) { const m = B.me; m.st.diss = B.trDiss * .15; return m.heat > m.st.cap * .65 || !!m.down; } },
  { go(B) { B.me.st.diss = B.trDiss; B.pickT = null; trSay(B, B.cfg.teach('cool') + (B.me.down ? 'And that is a shutdown. Full gauge, dead machine, until it cools. In a fight you would be scrap.' : 'At a full gauge the reactor shuts down and you stand there like a gift.')); },
    goal: B => `Hold fire until the heat is under 30%. Now ${Math.round(B.me.heat / B.me.st.cap * 100)}%`, marks: () => [], done: B => !B.me.down && B.me.heat < B.me.st.cap * .3 },
  { go(B) { const d = B.trD; for (const c of COMPS) d.arn[c] *= .4; trSay(B, `${B.cfg.teach('target')} Every part has its own plate. Lose an arm and its gun goes. Lose the legs and it crawls. Break the chest or the cockpit and it is over. Finish it.`); },
    goal: () => 'Bring down the Jackal', marks: trDummy, done: B => B.trD.dead },
  { go(B) { const w = B.trW = B.wrecks.at(-1); if (w) { w.loot = ['las']; w.done = false; } trSay(B, `A wreck is money, parts, ammunition and a little plate. ${B.cfg.teach('salv')}`); },
    goal: () => 'Strip the wreck', marks: B => B.trW ? [B.trW] : [], done: B => !B.trW || B.trW.done },
  { go(B) { B.trMend(); B.wave(['tatters', 'rifles'], 330, B.me, { dir: B.me.x > MAPW / 2 ? Math.PI : 0 }); trSay(B, 'Vagrants, and these shoot back. Keep moving, keep the target, watch the heat. Walk over the men on foot if you like.'); },
    goal: B => `Win the fight. ${B.mechs.filter(m => m.side && !m.dead).length} left`, marks: () => [], done: B => !B.foes() },
];
const TRAIN = {
  title: 'Training', train: true, foe: crew(.35, .6), won: 'Training complete', goal: B => LESSONS[B.trN]?.goal(B) || '', marks: B => LESSONS[B.trN]?.marks(B) || [],
  setup(B) {
    const m = B.me; for (let x = TRX - 270; x < TRX + 400; x += 90) for (let y = TRY - 180; y < TRY + 200; y += 90) B.clearAt(x, y, 46); m.x = TRX; m.y = TRY; m.leg = m.torso = m.aimA = 0; B.cam.x = m.x; B.cam.y = m.y; B.trDiss = m.st.diss; B.trN = 0;
    B.trMend = () => { whole(m); for (const t of ['B', 'M']) m.ammo[t] = m.ammoX[t]; }; LESSONS[0].go(B);
  },
  tick(B) {
    const m = B.me, d = B.trD, n = B.trN; if (d && !d.dead) { [d.x, d.y] = d.fix; d.v = d.vx = d.vy = 0; if (n < 5) whole(d); }
    if (n < 7) for (const t of ['B', 'M']) m.ammo[t] = Math.max(m.ammo[t], m.ammoX[t] * .5);
    // Nobody fails the last lesson for one bad minute: the instructor patches the machine up twice.
    if (n === 7 && health(m) < .4 && (B.trFix = B.trFix || 0) < 2) { B.trFix++; B.trMend(); B.say('Hask', 'That went badly. I have patched you up. Do not stand still.'); }
    if (LESSONS[n].done(B)) { if (n === LESSONS.length - 1) { trSay(B, 'You will do. The rest you learn from people who want you dead.'); return 'win'; } Snd.play('loot'); B.trN++; LESSONS[B.trN].go(B); } return '';
  },
  paint(B, x) { const r = B.trN === 0 && !B.over && B.trR[0]; if (!r) return; const L = []; for (let i = 0; i <= 32; i++) L.push([r[0] + Math.cos(i / 32 * TAU) * 38, r[1] + Math.sin(i / 32 * TAU) * 38]); x.save(); x.strokeStyle = '#f0c876'; x.lineWidth = 2; x.globalAlpha = .6 + Math.sin(B.t * 5) * .3; x.beginPath(); B.outline(L).forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); x.restore(); },
};
