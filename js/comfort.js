// Cold Steel: comfort. Color sets, larger text and assist mode; the Options button Comfort (comfortDlg in ui.js). Kept in S.opt: eye, big, hurt, pace, cool, ammo, aim. All off by default.
// Colors: EYE maps the signal colors (good, warning, bad, yours, theirs) to another set. text() asks eyed() itself; Comfort.eyes puts the same map in front of fillStyle of the two canvases, so new drawing needs nothing. The style sheet follows by body.eye-*.
// While a set is on, enemies also carry a mark by shape: a wedge over the bar, a cross on the map.
// Assist: B.aid = { hurt, cool, ammo, aim }, only for the player's own mech, null online and in the weekly hunt (its times are compared). Comfort.pace the speed of the battle.
const Comfort = (() => {
  const set = (good, fair, warn, hot, bad, mine, foe) => ({ '#8fd05a': good, '#8fb86a': good, '#74d85a': good, '#a6dc8c': good, '#9ad83a': good, '#a8f0c8': good, '#8fc45a': good, '#7f9a78': good, '#a8a060': fair, '#d8a030': warn, '#f0a030': warn, '#f0b94a': warn, '#d8641e': hot, '#c02a1c': bad, '#b0381c': bad, '#58b6e8': mine, '#58b0c4': mine, '#e8553a': foe, '#ff5a3c': foe, '#e8391f': foe, '#ff4a2c': foe, '#ff6a4a': foe, '#ff8a68': foe, '#e2604c': foe });
  const SETS = { rg: set('#7ab8ff', '#a8c8e0', '#fff08a', '#ff9a30', '#c24a00', '#58b6e8', '#ff8a1c'), by: set('#2ad0c0', '#a8d8d0', '#ffd8e4', '#ff86a4', '#c8143c', '#2ad0c0', '#ff4468') }, NAMES = { '': 'Standard', rg: 'Red and green look alike', by: 'Blue and yellow look alike' }, BIG = [1, 1.15, 1.3], HURT = [1, .75, .5, .25], PACE = [1, .85, .7, .55];
  const own = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'fillStyle');
  function eyes(k, list) { EYE = SETS[k] || null; for (const c of ['rg', 'by']) document.body.classList.toggle('eye-' + c, k === c); for (const x of list) if (EYE) Object.defineProperty(x, 'fillStyle', { configurable: true, get() { return own.get.call(this); }, set(v) { own.set.call(this, EYE?.[v] || v); } }); else delete x.fillStyle; }
  const pick = (v, l, d) => l.includes(v) ? v : d, clean = o => ({ eye: SETS[o.eye] ? o.eye : '', big: pick(o.big, BIG, 1), hurt: pick(o.hurt, HURT, 1), pace: pick(o.pace, PACE, 1), cool: o.cool === true, ammo: o.ammo === true, aim: o.aim === true });
  const fair = B => !B.net && !B.guest && !B.cfg.hunt?.week, on = o => o.hurt < 1 || o.pace < 1 || o.cool || o.ammo || o.aim;
  const aid = (B, o) => { B.aid = fair(B) && on(o) ? { hurt: o.hurt, cool: o.cool, ammo: o.ammo, aim: o.aim } : null; };
  // How dangerous it is, 0 to 3, for the music. Up at once, down after six quiet seconds.
  function danger(B) {
    const m = B.me, foes = B.mechs.filter(e => e.side && !e.dead && !e.empty && !e.asleep && e.vis), near = foes.filter(e => Math.hypot(e.x - m.x, e.y - m.y) < 520); let v = 0; if (near.length || B.t < B.alert) v = 1; if (near.length > 2 || B.t - (B.hurtT ?? -99) < 4) v = 2;
    if (v && (B.war || near.includes(B.boss) || footWorn(m) < .5) || v > 1 && near.length > 4) v = 3; if (B.over || m.dead) v = 0; if (v >= (B.mood || 0)) { B.mood = v; B.moodT = B.t; } else if (B.over || B.t - B.moodT > 6) { B.mood--; B.moodT = B.t; } return B.mood || 0;
  }
  return { SETS, NAMES, BIG, HURT, PACE, eyes, clean, aid, fair, on, danger, pace: (B, o) => fair(B) && o.pace || 1 };
})();
