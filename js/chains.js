'use strict';
// Small campaigns of the Workshop: up to five maps, played one after the other. A chain is { n name, l the maps as text, c damage carried on, e last words, st maps won, h the hull so far as [armour, structure] per section }, kept in S.ws.sets.
// Its text begins with CSM3 and holds name, carry, last words and the maps; st and h stay on the device. Like everything in the Workshop it pays nothing.
const Chain = (() => {
  const MOST = 5, KEEP = 5, LONG = 60000, LOW = .5; let run = null, pend = null, edit = -1;
  const b64 = o => btoa(o.reduce((s, c) => s + String.fromCharCode(c), '')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), sum = o => o.reduce((s, v) => (s * 31 + v) % 251, 7);
  const enc = c => { const o = [...new TextEncoder().encode([c.n, c.c ? 1 : 0, c.e, ...c.l].join('|'))]; o.push(sum(o)); return 'CSM3.' + b64(o); };
  const make = (n, l, c, e) => ({ n: Shop.name(n), l: l.map(Shop.dec).filter(Boolean).slice(0, MOST).map(Shop.enc), c: !!c, e: Orders.words(e, 140), st: 0, h: null });
  function dec(s) {
    try { s = String(s).replace(/\s/g, ''); if (!s.startsWith('CSM3.') || s.length > LONG) return null; const o = [...atob(s.slice(5).replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0)), k = o.pop(); if (sum(o) !== k) return null; const [n, c, e, ...l] = new TextDecoder().decode(new Uint8Array(o)).split('|'); if (!l.length || l.length > MOST) return null; const q = make(n, l, c === '1', e); return q.l.length === l.length ? q : null; } catch (e) { return null; }
  }
  const clean = a => (Array.isArray(a) ? a : []).slice(0, KEEP).map(r => { if (!r || !Array.isArray(r.l)) return null; const c = make(r.n, r.l.filter(t => typeof t === 'string').slice(0, MOST), r.c, r.e); c.st = clamp(Number.isInteger(r.st) ? r.st : 0, 0, c.l.length); if (c.c && c.st && Array.isArray(r.h) && r.h.length === COMPS.length && r.h.every(p => Array.isArray(p) && p.length === 2 && p.every(v => v >= LOW && v <= 1))) c.h = r.h.map(p => [p[0], p[1]]); return c; }).filter(Boolean);
  const ours = () => make('The Long Way Home', ['quiet', 'flags', 'bridge', 'crust', 'trucks'].map(k => Shop.enc(Shop.EX[k]())), true, 'Everybody who left is home, and two who did not leave with us.');
  // ----- the dialogs -----
  const G = () => Shop.g, sets = () => G().S().ws.sets, nm = t => Shop.dec(t)?.n || 'Map', btn = (v, c, t, o = '') => `<button data-a="ws" data-v="${v}" data-c="${c}" ${o}>${t}</button>`;
  function list(say = '') {
    const e = G().esc, L = sets(); G().dlg(`<h2>Small campaigns</h2><p style="margin-top:10px">Up to five of your maps, one after the other. Win one and the next opens.</p>${say ? `<p class="hot">${say}</p>` : ''}${L.map((c, k) => { const n = c.l.length; return `<div class="chn"><h3>${e(c.n)}</h3><p class="dim">${n} ${n === 1 ? 'map' : 'maps'}, ${c.st >= n && n ? 'finished' : c.st ? `${c.st} won` : 'not begun'}${c.c ? ', damage stays' : ''}</p><div class="row">${btn('chplay', k, c.st >= n && n ? 'Play again' : c.st ? 'Go on' : 'Begin', n ? 'class="go"' : 'disabled')}${btn('chedit', k, 'Change')}${btn('chshare', k, 'Share', n ? '' : 'disabled')}</div></div>`; }).join('')}<div class="stack">${L.length < KEEP ? btn('chnew', '', 'New campaign') + (L.some(c => c.n === 'The Long Way Home') ? '' : btn('chours', '', 'Add one of ours: The Long Way Home')) : `<p class="dim">All ${KEEP} places are used.</p>`}<button data-a="close">Close</button></div>`);
  }
  function editor(say = '') {
    const c = sets()[edit], e = G().esc; if (!c) return list(); const all = Shop.list(G().S());
    G().dlg(`<h2>Change the campaign</h2><label style="margin-top:12px">Name<input id="chN" maxlength="24" autocomplete="off" value="${e(c.n)}"></label><h3 style="margin-top:14px">The maps in order</h3>${c.l.map((t, i) => `<div class="row sp chn"><span>${i + 1}. ${e(nm(t))}</span><span class="row">${i ? btn('chup', i, 'Earlier', `aria-label="${e(nm(t))} earlier"`) : ''}${btn('chdrop', i, 'Take out', `aria-label="Take out ${e(nm(t))}"`)}</span></div>`).join('') || '<p class="dim">None yet.</p>'}${c.l.length < MOST ? `<label style="margin-top:10px">Add a map<select id="chA" data-a="ws" data-v="chadd"><option value="">Choose</option>${all.map(([k, n]) => `<option value="${k}">${e(n)}</option>`).join('')}</select></label>` : ''}<p class="dim">The campaign keeps its own copy of a map. If you change the map later, take it out and add it again.</p>
      <label style="margin-top:10px">Damage<select data-a="ws" data-v="chcarry"><option value="">Repaired</option><option value="1" ${c.c ? 'selected' : ''}>Stays</option></select></label><p class="dim">Damage that stays goes with you to the next map, but never below half.</p><label style="margin-top:10px">Words at the very end<input id="chE" maxlength="140" autocomplete="off" value="${e(c.e)}"></label>${say ? `<p class="hot">${say}</p>` : ''}<div class="stack">${btn('chlist', '', 'Done', 'class="go"')}${btn('chdel', edit, 'Delete the campaign')}</div>`);
    const N = document.querySelector('#chN'), E = document.querySelector('#chE'); N.onchange = () => { c.n = Shop.name(N.value); N.value = c.n; G().save(); }; E.onchange = () => { c.e = Orders.words(E.value, 140); E.value = c.e; G().save(); };
  }
  // What waits on the next map, with the machine to take.
  function brief(k) {
    const c = sets()[k], S = G().S(), e = G().esc; if (!c?.l.length) return list(); if (c.st >= c.l.length) { c.st = 0; c.h = null; G().save(); } const i = c.st, q = Shop.dec(c.l[i]), w = Shop.check(q, S.act), hp = c.h ? Math.round(c.h.reduce((n, p) => n + p[0] + p[1], 0) / c.h.length * 50) : 100;
    G().dlg(`<p class="dim">${e(c.n)}, ${i + 1} of ${c.l.length}</p><h2>${e(q.n)}</h2>${q.o?.br ? `<p style="margin-top:10px">${e(q.o.br)}</p>` : ''}<p class="brass" style="margin-top:10px">${q.o ? Orders.goal(q.o) : 'Destroy everyone'}.</p>${c.c && i ? `<p class="${hp < 75 ? 'hot' : 'dim'}">Your machine starts at ${hp} percent.</p>` : ''}<label style="margin-top:10px">Your mech<select data-a="ws" data-v="chmech" data-c="${k}">${Object.keys(S.mechs).map(id => `<option value="${id}" ${id === S.act ? 'selected' : ''}>${CHASSIS[id].name}</option>`).join('')}</select></label>${w.ok ? '' : `<p class="hot">${e(w.t)}</p>`}<div class="stack">${btn('chgo', k, i ? 'Go on' : 'Begin', `class="go" ${w.ok ? '' : 'disabled'}`)}${btn('chlist', '', 'Not yet')}</div>`);
  }
  function act(v, c, e) {
    const L = sets(), k = +c, own = L[edit], fresh = () => { own.st = 0; own.h = null; G().save(); };
    ({
      chlist: () => list(), chplay: () => brief(k), chedit() { edit = k; editor(); }, chnew() { if (L.length >= KEEP) return; L.push(make('New campaign', [], false, '')); edit = L.length - 1; G().save(); editor(); }, chours() { if (L.length < KEEP) { L.push(ours()); G().save(); } list(); },
      chshare() { const q = L[k]; if (!q?.l.length) return; const t = enc(q); if (t.length > LONG) return list('This campaign is too large to share. Take a map out.'); Shop.share(q.n, t); },
      chadd() { const t = Shop.list(G().S()).find(q => q[0] === e.value)?.[2]; if (!own || !t || own.l.length >= MOST) return; own.l.push(t); fresh(); editor(); }, chup() { if (!own || !(k > 0)) return; [own.l[k - 1], own.l[k]] = [own.l[k], own.l[k - 1]]; fresh(); editor(); }, chdrop() { if (!own) return; own.l.splice(k, 1); fresh(); editor(); }, chcarry() { if (!own) return; own.c = !!e.value; fresh(); },
      chdel() { G().dlg(`<h2>Delete ${G().esc(L[k]?.n || '')}?</h2><p style="margin-top:10px">Your maps stay. Only the campaign goes.</p><div class="stack">${btn('chgone', k, 'Delete it', 'class="go"')}${btn('chlist', '', 'Keep it')}</div>`); }, chgone() { L.splice(k, 1); edit = -1; G().save(); list(); },
      chmech() { G().S().act = e.value; G().save(); brief(k); }, chgo() { const q = L[k], m = q && Shop.dec(q.l[q.st]); if (!m || !Shop.check(m, G().S().act).ok) return; run = { k, i: q.st }; G().save(); G().close(); G().fight(m, { hull: q.c && q.h || null }); }
    })[v]?.();
  }
  // Back from the battle: true when it belonged to a campaign.
  function back(r, quit, B) {
    if (!run) return false; const { k, i } = run, c = sets()[k]; run = null; pend = null; if (quit || !c) return true;
    if (r.win) { c.st = i + 1; const m = B.ride0 || B.me; c.h = c.c && c.st < c.l.length ? COMPS.map(q => [m.arn[q] / m.arx[q], m.str[q] / m.stx[q]].map(v => clamp(Math.round((v || 0) * 100) / 100, LOW, 1))) : null; } G().save(); pend = { k, i, r }; return true;
  }
  function after() {
    if (!pend) return; const { k, i, r } = pend, c = sets()[k], e = G().esc, q = Shop.dec(c.l[i]), end = r.win && c.st >= c.l.length, w = q.o?.[r.win ? 'won' : 'lost']; pend = null;
    G().dlg(`<p class="dim">${e(c.n)}, ${i + 1} of ${c.l.length}</p><h2>${end ? 'The end' : r.win ? 'On to the next' : 'Not this time'}</h2><p style="margin-top:10px">${e(w || (r.win ? 'It is done.' : 'It is not done.'))}</p>${end && c.e ? `<p class="brass" style="margin-top:10px">${e(c.e)}</p>` : ''}<p class="dim">${e(q.n)}, ${r.win ? 'won in' : 'lost after'} ${Orders.clock(r.time | 0)}.</p><div class="stack">${end ? btn('chlist', '', 'Close', 'class="go"') : btn('chplay', k, r.win ? 'Go on' : 'Try again', 'class="go"') + btn('chlist', '', 'Later')}</div>`);
  }
  const add = q => { const L = sets(); if (L.length >= KEEP) return false; L.push(q); G().save(); list(); return true; };
  return { MOST, KEEP, LOW, enc, dec, make, clean, ours, list, act, back, after, add, get on() { return !!run; } };
})();
