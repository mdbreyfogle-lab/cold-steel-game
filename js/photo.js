// Cold Steel: photo mode. Photo.open(B, host) stops the battle and lends you its camera: another view, a frame, a look, a caption, a pose for your own machine. Everything it touches is put back by close().
// Pictures only: enemies in the fog stay unseen, nothing is counted. host = { view(zoom) resizes the canvases, scale() CSS pixels per game pixel, back() after closing, words the two lines of the caption }.
// In battle B.pic is the open photo: draw and draw3 leave out bars and marks, and with B.fp the 3D camera stands anywhere (B.cam, B.eyeZ) in place of the cockpit.
const Photo = (() => {
  const $ = q => el.querySelector(q), FRAMES = { full: ['Whole screen', 0], wide: ['Wide, 16 to 9', 16 / 9], tall: ['Tall, 9 to 16', 9 / 16], square: ['Square', 1], card: ['Card, 4 to 5', 4 / 5] };
  // Layers of [color, blend mode, strength]: the names mean the same in CSS and on a canvas, so the screen shows what the file gets.
  const LOOKS = { none: ['As it is', []], ash: ['Ash', [['#000000', 'saturation', 1]]], rust: ['Rust', [['#000000', 'saturation', .45], ['#c86428', 'soft-light', .7]]], frost: ['Frost', [['#000000', 'saturation', .45], ['#3f8fd0', 'soft-light', .75]]], old: ['Old plate', [['#c89a5a', 'color', .85], ['#e8c890', 'soft-light', .35]]], night: ['Night eye', [['#000000', 'saturation', 1], ['#50e070', 'multiply', 1]]], blood: ['Red alarm', [['#000000', 'saturation', 1], ['#ff4a30', 'multiply', 1]]] };
  const set = { frame: 'full', look: 'none', edge: false, cap: false, light: 0 }, keys = new Set(), pts = new Map(); let el = null, tint = [], B = null, H = null, was = null, pose = null, W0 = '', url = '', blob = null, wide = true, capC = null, prev = null;
  const D = 180 / Math.PI, can = m => !m.dead && !m.ch.sail && !m.ch.war && !m.ch.unit, on = () => !!el;
  const cs = (id, n, L, v) => `<label>${n}<select id="${id}">${Object.entries(L).map(([k, q]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${q[0]}</option>`).join('')}</select></label>`, sl = (id, n, a, b, s, v) => `<label>${n}<input id="${id}" type="range" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;

  function mount(html) {
    el = document.createElement('div'); el.id = 'photo'; el.innerHTML = html; document.body.append(el); document.body.classList.add('pic');
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'mousedown']) el.addEventListener(n, e => e.stopPropagation()); el.addEventListener('contextmenu', e => { if (!e.target.closest('.shotbox')) e.preventDefault(); });
    addEventListener('keydown', key, true); addEventListener('keyup', unkey, true); addEventListener('blur', drop);
  }
  function unmount() { el?.remove(); el = null; for (const t of tint) t.remove(); tint = []; keys.clear(); pts.clear(); document.body.classList.remove('pic'); removeEventListener('keydown', key, true); removeEventListener('keyup', unkey, true); removeEventListener('blur', drop); if (url) URL.revokeObjectURL(url); url = ''; blob = null; }
  const drop = () => { keys.clear(); pts.clear(); };

  function open(b, host) {
    if (on() || b.net && !host.film || b.done) return false; B = b; H = host; prev = document.activeElement; const m = B.me; was = { cam: { ...B.cam }, vx: B.vx, vy: B.vy, yaw: B.yaw, pit: B.pit, fp: B.fp, one: B.one, tail: B.tail, level: B.level, spec: B.spec, zoom: B.zoom, mag: B.mag, eyeZ: B.eyeZ, shake: B.shake, m: [m, m.leg, m.torso, m.arm, m.phase, m.stride, m.crouch] };
    B.pic = Photo; B.shake = 0; B.tail = false; const film = H.film; pose = !film && can(m) ? { leg: 0, torso: 0, arm: 0, step: 0 } : null;
    mount(`<div class="catch"></div><div class="frame"><canvas></canvas></div><div class="win panel"><div class="row"><button class="go" id="phTake">Take picture</button><button id="phHide" aria-expanded="true">Hide</button><button id="phDone">Done</button></div><div class="set">${film ? film.extra() : ''}${B.v3 ? cs('phCam', 'Camera', { up: ['From above'], low: ['On the ground'], ...film ? { back: ['Behind a mech'] } : {} }, 'up') : ''}${cs('phFrame', 'Frame', FRAMES, set.frame)}${cs('phLook', 'Look', LOOKS, set.look)}<label>Dark edges<input id="phEdge" type="checkbox" ${set.edge ? 'checked' : ''}></label><label>Caption<input id="phCap" type="checkbox" ${set.cap ? 'checked' : ''}></label>${sl('phLight', 'Brighter', 0, 60, 5, set.light)}${B.v3 ? sl('phTurn', 'Turn camera', -180, 180, 2, 0) : ''}${sl('phZoom', 'Closer', 0, 100, 1, 50)}${B.v3 ? sl('phHigh', 'Camera height', 0, 100, 1, 40) : ''}${pose ? `<h3>Your machine</h3>${sl('phLeg', 'Turn', -180, 180, 5, 0)}${sl('phTorso', 'Look round', -120, 120, 5, 0)}${sl('phArm', 'Arms', -30, 30, 5, 0)}${sl('phStep', 'Stride', 0, 8, 1, 0)}` : ''}<p class="dim">${hint()}</p></div></div>${film ? film.html() : ''}<div class="shotbox" hidden></div>`);
    $('#phTake').onclick = take; $('#phDone').onclick = close; $('#phHide').onclick = () => fold(wide); fold(innerWidth <= 700 || !!film); el.classList.toggle('reeling', !!film); film?.bind();
    $('#phCam')?.addEventListener('change', e => low(e.target.value)); $('#phFrame').onchange = e => { set.frame = e.target.value; W0 = ''; }; $('#phLook').onchange = e => { set.look = e.target.value; W0 = ''; }; $('#phEdge').onchange = e => { set.edge = e.target.checked; W0 = ''; }; $('#phCap').onchange = e => { set.cap = e.target.checked; W0 = ''; };
    const S = (id, f) => $(id)?.addEventListener('input', e => { f(+e.target.value); strike(); }); S('#phLight', v => { set.light = v; }); S('#phTurn', v => { B.yaw = v / D; }); S('#phZoom', v => zoomTo(v / 100)); S('#phHigh', v => { if (B.fp) high = 5 + v * v / 100 * 1.75; else B.pit = .56 + v / 100 * .87; });
    if (pose) { S('#phLeg', v => { pose.leg = v / D; }); S('#phTorso', v => { pose.torso = v / D; }); S('#phArm', v => { pose.arm = v / D; }); S('#phStep', v => { pose.step = v; }); }
    const c = $('.catch'); c.addEventListener('pointerdown', e => { e.preventDefault(); document.activeElement?.blur?.(); pts.set(e.pointerId, [e.clientX, e.clientY]); try { c.setPointerCapture(e.pointerId); } catch (q) { } }); c.addEventListener('pointermove', drag); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => pts.delete(e.pointerId)); c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0015)); }, { passive: false });
    B.fp = false; B.one = false; B.mag = 1; if (film) { B.pit = clamp(B.pit, .56, 1.43); $('#flPlay').focus({ preventScroll: true }); B.zoom = 1; H.view(1); W0 = ''; step(0); gauge(); return true; } if (was.fp) { B.pit = Battle.prototype.pit; B.zoom = 1; } B.pit = clamp(B.pit, .56, 1.43); B.zoom = clamp(B.zoom, .3, 2); H.view(B.zoom); if (was.fp || was.tail) { B.cam.x = m.x; B.cam.y = m.y; } W0 = ''; step(0); gauge(); $('#phTake').focus({ preventScroll: true }); return true;
  }
  const hint = () => matchMedia('(pointer:coarse)').matches ? 'One finger moves the camera, on the ground it looks round. Two fingers move, zoom and turn.' : `Drag, or W A S D, to move. ${B.v3 ? 'Right button or Z and C to turn, Q and E for the height. ' : ''}Wheel to zoom, Enter to take the picture, H hides this box, Esc ends.${H.film ? ' Space plays and stops, comma and point jump five seconds.' : ''}`;
  function close() {
    if (!on()) return; const b = B, h = H; unmount(); if (!b) { prev?.focus?.({ preventScroll: true }); return; } const w = was, m = w.m[0]; for (const k of ['yaw', 'pit', 'fp', 'one', 'tail', 'level', 'spec', 'zoom', 'mag', 'eyeZ', 'shake', 'vx', 'vy']) b[k] = w[k]; b.cam.x = w.cam.x; b.cam.y = w.cam.y; [, m.leg, m.torso, m.arm, m.phase, m.stride, m.crouch] = w.m; b.pic = null; B = H = was = pose = null; h.view(b.zoom); b.vx = w.vx; b.vy = w.vy; h.back();
  }
  function fold(shut) { wide = !shut; $('.set').hidden = shut; const b = $('#phHide'); b.textContent = shut ? 'Settings' : 'Hide'; b.setAttribute('aria-expanded', !shut); }

  // ----- the camera -----
  let high = 20;
  // On the ground: in front of the machine, a little to one side, wherever nothing stands between.
  function low(yes) {
    if (yes === 'low') yes = true; else if (yes === 'up') yes = false; const film = H.film, back = yes === 'back'; if (film) film.F.at = null; if (film?.F.behind && !back) { film.behind(false); if (yes) { $('#phCam').value = 'low'; return; } } if (!B.v3 || !back && yes === !!B.fp) return; if (back) { B.fp = true; B.mag = B.zoom = 1; H.view(1); film.behind(true); $('#phCam').value = 'back'; step(0); return gauge(); } const m = film?.F.who || B.me; if (yes) { const r = 62 + m.hgt * 1.25; let a = m.torso + .25, best = null; for (const d of [.25, -.25, .9, -.9, 1.6, -1.6, 2.4, -2.4, 3.1]) { const x = m.x + Math.cos(m.torso + d) * r, y = m.y + Math.sin(m.torso + d) * r; if (x > 24 && y > 24 && x < MAPW - 24 && y < MAPH - 24 && !B.propAt(x, y) && !B.los(m.x, m.y, x, y)) { best = m.torso + d; break; } } a = best ?? a; B.cam.x = m.x + Math.cos(a) * r; B.cam.y = m.y + Math.sin(a) * r; B.yaw = a + Math.PI + Math.PI / 2; high = 16; B.pit = -.12; B.mag = 1; B.zoom = 1; B.fp = true; H.view(1); }
    else { B.fp = false; B.mag = 1; B.pit = Battle.prototype.pit; B.cam.x = m.x; B.cam.y = m.y; } $('#phCam').value = yes ? 'low' : 'up'; step(0); gauge();
  }
  // The sliders follow the hand.
  function gauge() { const v = (id, n) => { const e = $(id); if (e) e.value = n; }; if (!el || !B) return; v('#phTurn', Math.round(angDiff(B.yaw, 0) * D)); v('#phZoom', Math.round((B.fp ? Math.log(B.mag / .6) / Math.log(8) : 1 - Math.log(B.zoom / .3) / Math.log(2 / .3)) * 100)); v('#phHigh', Math.round(B.fp ? Math.sqrt(Math.max(0, high - 5) / 1.75 * 100) : (B.pit - .56) / .87 * 100)); }
  const strike = () => { if (B) step(0); };
  function zoomTo(f) { f = clamp(f, 0, 1); if (B.fp) B.mag = .6 * 8 ** f; else { B.zoom = .3 * (2 / .3) ** (1 - f); H.view(B.zoom); } }
  function zoom(k) { if (B.fp) B.mag = clamp(B.mag / k, .6, 4.8); else { B.zoom = clamp(B.zoom * k, .3, 2); H.view(B.zoom); } gauge(); }
  function pan(x, y) { const [a, b] = B.face(x, y); B.cam.x = clamp(B.cam.x + a, 10, MAPW - 10); B.cam.y = clamp(B.cam.y + b, 10, MAPH - 10); }
  function look(a, b) { if (!B.v3) return; B.yaw += a; B.pit = B.fp ? clamp(B.pit + b, -.9, 1.2) : clamp(B.pit + b, .56, 1.43); }
  function drag(e) {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], s = H.scale(), alt = !!(e.buttons & 6);
    if (pts.size > 1) { const o = [...pts].find(q => q[0] !== e.pointerId)[1], a = [p[0] - o[0], p[1] - o[1]], b = [e.clientX - o[0], e.clientY - o[1]], la = Math.hypot(...a), lb = Math.hypot(...b); if (la > 20 && lb > 20) { zoom(la / lb); if (B.v3 && !B.fp) look(-angDiff(Math.atan2(b[1], b[0]), Math.atan2(a[1], a[0])), 0); } pan(-dx / s / 2, -dy / s / 2); }
    else if (B.fp ? !alt : alt && B.v3) { const k = B.fp ? 1 / (B.lens()[0] * s) : .006; look((B.fp ? -dx : dx) * k, (B.fp ? -dy : dy) * k); } else pan(-dx / s, -dy / s); p[0] = e.clientX; p[1] = e.clientY; gauge();
  }
  // Called for every picture of the main loop while the battle stands still.
  function step(dt) {
    if (!B) return; if (H.film && !shown()) H.film.step(dt); if (B.fp && !B.v3) { B.fp = false; B.pit = Battle.prototype.pit; } if (!shown()) {
      const k = c => keys.has(c) ? 1 : 0, P = Pad.v, L = P?.lx || 0, M = P?.ly || 0, x = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + L, y = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp') + M, v = (B.fp ? 90 : 300 * B.zoom) * dt; if (x || y) pan(x * v, y * v); const a = k('KeyC') - k('KeyZ') + (P?.rx || 0), b = P?.ry || 0; if (a || b) look(a * 1.5 * dt / B.mag, b * dt / B.mag); const u = k('KeyE') - k('KeyQ'); if (u) { if (B.fp) high = clamp(high + u * 50 * dt, 5, 180); else look(0, u * dt); }
      const z = k('Minus') + k('NumpadSubtract') - k('Equal') - k('NumpadAdd') + (Pad.down.zl ? 1 : 0) - (Pad.down.zr ? 1 : 0); if (z) zoom(Math.exp(z * dt * 1.2)); if (a || b || u) gauge();
    }
    B.vx = B.cam.x - B.lw / 2; B.vy = B.cam.y - B.lh / 2; if (!B.v3) { B.vx = Math.round(B.vx); B.vy = Math.round(B.vy); } if (B.fp) B.eyeZ = B.land(B.cam.x, B.cam.y) + high;
    if (pose) { const m = B.me, o = was.m; m.leg = o[1] + pose.leg; m.torso = o[2] + pose.leg + pose.torso; m.arm = o[3] + pose.arm; if (pose.step) { m.stride = 1; m.phase = (pose.step - .5) / 8 * TAU; } else { m.stride = o[5]; m.phase = o[4]; } }
    const f = [innerWidth, innerHeight, set.frame, set.look, set.edge, set.cap, set.light].join(); if (f !== W0) { W0 = f; lay(); }
  }

  // For replays: another battle takes the place of this one under the same camera, the view changes between flat and 3D, how high the eye is, the finished clip.
  function swap(b, use) { const o = B; for (const k of ['yaw', 'pit', 'fp', 'one', 'tail', 'level', 'spec', 'zoom', 'mag', 'eyeZ', 'shake']) b[k] = o[k]; b.cam = { ...o.cam }; b.pic = Photo; o.pic = null; B = b; use(b); H.view(b.zoom); b.vx = b.cam.x - b.lw / 2; b.vy = b.cam.y - b.lh / 2; W0 = ''; }
  function turn(flip) { const b = B, h = H, w = $('#phHide').getAttribute('aria-expanded') === 'true'; unmount(); b.pic = null; b.fp = false; b.pit = Battle.prototype.pit; b.yaw = 0; B = H = was = pose = null; flip(); open(b, h); fold(!w); $('#fl3')?.focus({ preventScroll: true }); }
  const rise = v => { high = v; };
  function film(q) {
    if (!B) return; const b = $('.shotbox'), n = 'cold-steel-' + new Date().toISOString().slice(0, 19).replace(/\D/g, '') + (q.type.includes('mp4') ? '.mp4' : '.webm'); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(q); const file = window.File && new File([q], n, { type: q.type.split(';')[0] }); let share = false; try { share = !!(file && navigator.canShare?.({ files: [file] })); } catch (e) { }
    b.innerHTML = `<div class="win"><video src="${url}" controls loop playsinline></video><p class="dim">Your clip, ${(q.size / 1048576).toFixed(1)} MB.</p><div class="row"><button class="go" id="phSave">Save</button>${share ? '<button id="phShare">Share</button>' : ''}<button id="phBack">Back to the replay</button></div></div>`; b.hidden = false;
    $('#phSave').onclick = () => { const a = document.createElement('a'); a.href = url; a.download = n; a.click(); }; $('#phBack').onclick = unshow; if (share) $('#phShare').onclick = () => navigator.share({ files: [file] }).catch(() => { }); $('#phSave').focus({ preventScroll: true });
  }

  // ----- the frame on the screen -----
  const layers = () => { const g = Math.round(set.light * 2.55).toString(16).padStart(2, '0'); return [...set.light ? [['#' + g + g + g, 'color-dodge', 1]] : [], ...LOOKS[set.look][1]]; };
  function rect(W = innerWidth, h = innerHeight) { const r = FRAMES[set.frame][1]; if (!r) return [0, 0, W, h]; const w = Math.min(W, h * r), q = w / r; return [Math.round((W - w) / 2), Math.round((h - q) / 2), Math.round(w), Math.round(q)]; }
  function lay() {
    const [x, y, w, h] = rect(), f = $('.frame'); Object.assign(f.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', background: set.edge ? 'radial-gradient(ellipse at center,#0000 50%,#0d0708cc 100%)' : 'none' });
    for (const t of tint) t.remove(); tint = layers().map(([c, m, a]) => { const d = document.createElement('div'); d.className = 'tint'; Object.assign(d.style, { background: c, mixBlendMode: m, opacity: a }); document.body.insertBefore(d, el); return d; });
    const c = f.querySelector('canvas'); c.hidden = !set.cap; if (set.cap) { capC = plate(H.words); const k = capK(w, h); c.width = capC.width; c.height = capC.height; c.getContext('2d').drawImage(capC, 0, 0); Object.assign(c.style, { width: capC.width * k + 'px', height: capC.height * k + 'px', left: 6 * k + 'px', bottom: 6 * k + 'px' }); }
  }
  // Caption: two lines in the game's own letters.
  function plate([a, b]) { const wd = textW, W = Math.max(wd(a), wd(b)) + 12, c = mkCanvas(W, 23), x = c.getContext('2d'); x.fillStyle = '#0d0708'; x.fillRect(0, 0, W, 23); x.fillStyle = '#a57c3a'; x.fillRect(0, 0, 2, 23); text(x, a, 7, 4, '#f0c876', 0); text(x, b, 7, 13, '#c8bfa8', 0); return c; }
  const capK = (w, h) => Math.max(1, Math.min(w, h) / 260);

  // ----- the picture -----
  // k: pixels of the file for one pixel of the game, whole, so that the flat view stays sharp.
  function shoot() {
    const s = H.scale(), [X, Y, W, h] = rect().map(v => v / s), k = clamp(Math.floor(2560 / Math.max(W, h)), 1, 8), g = document.querySelector('#gl'), f = document.querySelector('#game'), c = mkCanvas(Math.round(W * k), Math.round(h * k)), x = c.getContext('2d'); step(0);
    if (B.v3) { const q = Math.min(k, 4096 / Math.max(B.lw, B.lh)); V3.size(Math.round(B.lw * q), Math.round(B.lh * q), f.style.width, f.style.height); }
    try { B.draw(f.getContext('2d')); x.imageSmoothingEnabled = false; if (B.v3) { const r = g.width / B.lw; x.drawImage(g, X * r, Y * r, W * r, h * r, 0, 0, c.width, c.height); } x.drawImage(f, X, Y, W, h, 0, 0, c.width, c.height); } finally { if (B.v3) H.view(B.zoom); }
    return finish(c, x);
  }
  // Look, dark edges and caption, on a picture or on one frame of a clip.
  function finish(c, x) {
    for (const [col, m, a] of layers()) { x.globalCompositeOperation = m; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    if (set.edge) { x.save(); x.translate(c.width / 2, c.height / 2); x.scale(c.width / 2 * Math.SQRT2, c.height / 2 * Math.SQRT2); const e = x.createRadialGradient(0, 0, 0, 0, 0, 1); e.addColorStop(0, '#0d070800'); e.addColorStop(.5, '#0d070800'); e.addColorStop(1, '#0d0708cc'); x.fillStyle = e; x.fillRect(-1, -1, 2, 2); x.restore(); }
    if (set.cap) { const p = plate(H.words), r = rect(), q = capK(r[2], r[3]) * c.width / r[2]; x.drawImage(p, 6 * q, c.height - (p.height + 6) * q, p.width * q, p.height * q); } return c;
  }
  // The picture on the screen as it is, cut to the frame.
  function copy(c, x) { const s = H.scale(), [X, Y, W, h] = rect().map(v => v / s), g = document.querySelector('#gl'), f = document.querySelector('#game'); x.imageSmoothingEnabled = false; if (B.v3) { const r = g.width / B.lw; x.drawImage(g, X * r, Y * r, W * r, h * r, 0, 0, c.width, c.height); } x.drawImage(f, X, Y, W, h, 0, 0, c.width, c.height); finish(c, x); }
  const shown = () => !!el && !$('.shotbox').hidden;
  function take() { if (shown()) return; H.film?.stop(); keys.clear(); pts.clear(); let c; try { c = shoot(); } catch (e) { console.error(e); return; } Snd.init(); Snd.play('ok'); show(c); }
  function show(c) {
    const b = $('.shotbox'), n = 'cold-steel-' + new Date().toISOString().slice(0, 19).replace(/\D/g, '') + '.png'; c.toBlob(q => {
      if (!on() || !q || b !== $('.shotbox')) return; blob = q; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(q); const file = window.File && new File([q], n, { type: 'image/png' }); let share = false; try { share = !!(file && navigator.canShare?.({ files: [file] })); } catch (e) { }
      b.innerHTML = `<div class="win"><img alt="Your picture" src="${url}"><p class="dim">${c.width} x ${c.height}. If Save does nothing here, hold a finger on the picture or click it with the right button.</p><div class="row"><button class="go" id="phSave">Save</button>${share ? '<button id="phShare">Share</button>' : ''}<button id="phBack">${B ? 'Back to the camera' : 'Close'}</button></div></div>`; b.hidden = false;
      $('#phSave').onclick = () => { const a = document.createElement('a'); a.href = url; a.download = n; a.click(); }; $('#phBack').onclick = unshow; if (share) $('#phShare').onclick = () => navigator.share({ files: [file] }).catch(() => { }); $('#phSave').focus({ preventScroll: true });
    }, 'image/png');
  }
  function unshow() { if (!B) return close(); const b = $('.shotbox'); b.hidden = true; b.innerHTML = ''; URL.revokeObjectURL(url); url = ''; blob = null; $('#phTake').focus({ preventScroll: true }); }
  // A picture of something that is already a canvas, such as the ship: enlarged in whole steps.
  function still(src) { if (on() || !src?.width) return; const k = clamp(Math.floor(1920 / Math.max(src.width, src.height)), 1, 8), c = mkCanvas(src.width * k, src.height * k), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, c.width, c.height); prev = document.activeElement; mount('<div class="shotbox"></div>'); Snd.play('ok'); show(c); }

  const MOVE = /^(Key[WASDZCQE]|Arrow(Up|Down|Left|Right)|Minus|Equal|NumpadAdd|NumpadSubtract)$/;
  const back = () => shown() ? unshow() : close();
  function key(e) {
    const a = document.activeElement, own = el.contains(a) && a.matches('button,input,select'); e.stopImmediatePropagation(); if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (c === 'Escape') { e.preventDefault(); if (!e.repeat) back(); return; } if (shown()) return;
    if (c === 'KeyH' && !e.repeat) return fold(wide); if (H.film && !(own && c === 'Space' && a.matches('button,select,[type=checkbox]')) && H.film.key(c)) { e.preventDefault(); return; } if ((c === 'Enter' || c === 'Space') && !(own && a.matches('button,select,[type=checkbox]'))) { e.preventDefault(); if (!e.repeat) take(); return; }
    if (MOVE.test(c)) { if (own && c.startsWith('Arrow') && !a.matches('button')) return; e.preventDefault(); keys.add(c); }
  }
  function unkey(e) { keys.delete(e.code); e.stopImmediatePropagation(); }
  return { FRAMES, LOOKS, set, open, close, back, step, swap, turn, rise, film, copy, drawn: () => H?.film?.drawn(), still, shoot, rect, get on() { return on(); }, get el() { return el; }, get shown() { return on() && shown(); }, low };
})();
