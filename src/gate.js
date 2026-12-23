// The page before the game: make a character, log in, or carry on. The character stands in the player's own room.
window.HEGate = { create(T, { app, cam, corner, blob, cloud, state, line, tapTx, sfx, touch, calm, prop, onEnter, onLogout, summary }) {
  const el = document.createElement('div'); el.id = 'gate'; app.append(el); const q = s => el.querySelector(s), F = window.HEPeople.FACE, hex = c => '#' + c.toString(16).padStart(6, '0');
  const TABS = [['Face', [['s', 'Skin'], ['n', 'Nose'], ['h', 'Hair'], ['c', 'Hair colour']]], ['Clothes', [['o', 'Outfit'], ['t', 'Top'], ['a', 'Accent'], ['p', 'Trousers']]], ['Extras', [['r', 'Gear'], ['b', 'Face'], ['z', 'Size']]]];
  // where the character stands and where the camera is, in each place
  const SPOT = [[-.55, -.35, .75, 2.35], [.2, -.3, 1.5, 2.5], [0, 1.9, .9, 5.2], [0, 4, 1, 7.3]];
  let g = null, look = null, tab = 0, yaw = 0, spin = 0, wave = 0, time = 0, view = '', nick = '', drag = null, busy = false, first = true;
  const S = state, api = { on: false }, account = () => !!cloud.nick;
  const body = () => { if (g) { g.parent && g.parent.remove(g); corner.drop(g); } g = corner.person(2, 0, look); g.add(blob(.8)); if (prop) { prop.position.set(-.16, .2, .36); prop.rotation.set(-.12, .12, .16); g.userData.body.add(prop); } api.scene.add(g); };
  const wear = o => { look = o; body(); };
  // ---- the panel
  const err = m => { const e = q('.er'); if (e) e.textContent = m || ''; }, wait = (b, t) => { busy = !!t; el.querySelectorAll('button, input').forEach(x => x.disabled = busy); if (t) { b._t = b.textContent; b.textContent = t; } else if (b && b._t) b.textContent = b._t; };
  const page = (name, html) => { view = name; el.dataset.v = name; q('.pan').innerHTML = html; }, tabs = k => cloud.st.web ? `<div class="tb"><button data-t="new" class="${k === 'new' ? 'on' : ''}">New player</button><button data-t="in" class="${k === 'in' ? 'on' : ''}">Log in</button></div>` : '', wireTabs = () => el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { sfx.ui(); keepNick(); b.dataset.t === 'in' ? login() : make(); });
  const keepNick = () => { const n = q('.nk'); if (n) nick = n.value; };
  const pass = (id, auto) => `<label>Password<div class="pw"><input class="ps" type="password" minlength="6" maxlength="100" autocomplete="${auto}"><button type="button" class="eye" aria-label="Show password">Show</button></div></label>`, wireEye = () => { const b = q('.eye'), i = q('.ps'); b.onclick = () => { const s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.textContent = s ? 'Hide' : 'Show'; i.focus(); }; };
  const name = () => nick.replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);

  function home() {
    page('home', `<h2></h2><p class="sm"></p><button class="play">Play</button><div class="two"><button class="lk">Change look</button>${cloud.st.web ? `<button class="lg">${account() ? 'Log out' : 'Log in'}</button>` : ''}</div>${cloud.st.web && !account() ? '<div class="nt"><p>Add a password, then your nickname opens this game on any device.</p><button class="mk">Create an account</button></div>' : ''}<p class="er" role="alert"></p>`);
    q('h2').textContent = S.nick || cloud.name || 'Player'; q('.sm').textContent = summary(); q('.play').onclick = enter; q('.lk').onclick = () => { sfx.ui(); make(true); }; const m = q('.mk'); if (m) m.onclick = () => { sfx.ui(); nick = S.nick || cloud.name; secure(true); };
    const w = q('.lg'); if (w) w.onclick = async () => { sfx.ui(); if (!account()) return login(); wait(w, 'Saving'); const ok = await cloud.logout(); wait(w); if (!ok) return err('Your last progress is not online yet. Try again in a moment'); onLogout(); look = null; nick = ''; api.open(); login(); };
    if (!touch) q('.play').focus({ preventScroll: true });
  }
  // edit: only the look of somebody who already plays
  function make(edit) {
    page('make', (edit ? '<h2 class="s">Change look</h2>' : tabs('new')) + '<form><label>Nickname<input class="nk" maxlength="14" autocomplete="username" spellcheck="false" placeholder="Pick a nickname" aria-label="Nickname"></label><div class="tb in">' + TABS.map((t, i) => `<button type="button" data-p="${i}">${t[0]}</button>`).join('') + '<button type="button" class="rnd">Surprise me</button></div><div class="opt"></div><p class="er" role="alert"></p><button class="play">' + (edit ? 'Done' : cloud.st.web ? 'Next' : 'Play') + '</button></form>');
    const n = q('.nk'); n.value = edit ? S.nick || cloud.name : nick; if (edit && account()) n.disabled = true; wireTabs(); q('.rnd').onclick = () => { sfx.ui(); wear(window.HEPeople.random()); spin = calm ? 0 : 7; opts(); };
    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { tab = +b.dataset.p; sfx.ui(); opts(); }); opts();
    q('form').onsubmit = e => { e.preventDefault(); if (busy) return; nick = n.value; const v = name(); if (v.length < 3) { err('A nickname needs 3 letters or more'); return n.focus(); } S.me = { ...look }; if (edit) { if (!account()) S.nick = v; sfx.goal(); wave = 2; api.save(); return home(); } if (!cloud.st.web) { S.nick = v; return enter(); } sfx.goal(); wave = 2; secure(); };
    if (!touch && !edit) n.focus({ preventScroll: true });
  }
  function opts() {
    el.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', +b.dataset.p === tab)); const sw = k => typeof F[k][0] === 'number';
    q('.opt').innerHTML = TABS[tab][1].map(([k, t]) => `<div class="o ${sw(k) ? 'cl' : ''}"><span>${t}</span><div role="group" aria-label="${t}">` + (k === 'b' ? ['b', 'g'].map(x => `<button type="button" data-x="${x}" aria-pressed="${!!look[x]}">${F[x][1]}</button>`).join('') : F[k].map((v, i) => `<button type="button" data-k="${k}" data-i="${i}" aria-pressed="${look[k] === i}" ${sw(k) ? `style="--c:${hex(v)}" aria-label="${t} ${i + 1}"` : ''}>${sw(k) ? '' : v}</button>`).join('')) + '</div></div>').join('');
    q('.opt').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const x = b.dataset.x; look = { ...look, [x]: +!look[x] }; sfx.ui(); body(); b.setAttribute('aria-pressed', !!look[x]); }); q('.opt').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (look[k] === +b.dataset.i) return; look = { ...look, [k]: +b.dataset.i }; sfx.ui(); body(); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  }
  function secure(back) {
    page('safe', `<h2></h2><p class="sm">Set a password and this nickname opens your game on any device. There is no email, so nobody can send you a forgotten password.</p><form><input class="hid" autocomplete="username" tabindex="-1" aria-hidden="true">${pass('p', 'new-password')}<p class="er" role="alert"></p><button class="play">Create account</button></form><div class="two"><button class="bk">Back</button>${back ? '' : '<button class="gs">Play without one</button>'}</div><p class="fine">Accounts show their nickname and rig on the Top rigs board.</p>`);
    q('h2').textContent = 'Keep it safe, ' + name(); q('.hid').value = name(); wireEye(); q('.bk').onclick = () => { sfx.ui(); back ? home() : make(); }; if (!back) q('.gs').onclick = () => { S.nick = name(); enter(); };
    q('form').onsubmit = async e => { e.preventDefault(); if (busy) return; const p = q('.ps').value, b = q('.play'); if (p.length < 6) return err('A password needs 6 characters or more'); err(); const was = S.nick; S.nick = name(); api.save(); wait(b, 'Creating'); const m = await cloud.join(S.nick, p); wait(b); if (m) { S.nick = was; if (/nickname/.test(m)) { nick = name(); make(back); } return err(m); } S.nick = cloud.nick; enter(); }; if (!touch) q('.ps').focus({ preventScroll: true });
  }
  function login() {
    const risk = !account() && S.goal > 4; page('in', tabs('in') + `<form><label>Nickname<input class="nk" maxlength="14" autocomplete="username" spellcheck="false"></label>${pass('p', 'current-password')}${risk ? '<p class="fine">Logging in replaces the game on this device. Create an account first if you want to keep it.</p>' : ''}<p class="er" role="alert"></p><button class="play">Log in</button></form><div class="two">${S.me ? '<button class="bk">Back</button>' : ''}<button class="cd">Use a save code</button></div>`);
    if (S.me) { q('.tb').remove(); q('.pan').insertAdjacentHTML('afterbegin', '<h2 class="s">Log in</h2>'); q('.bk').onclick = () => { sfx.ui(); home(); }; } q('.nk').value = S.me ? '' : nick; wireTabs(); wireEye(); q('.cd').onclick = () => { sfx.ui(); keepNick(); code(); };
    q('form').onsubmit = async e => { e.preventDefault(); if (busy) return; const b = q('.play'); keepNick(); err(); wait(b, 'Logging in'); const m = await cloud.login(name(), q('.ps').value); wait(b); if (m) return err(m); arrived(); }; if (!touch) q('.nk').focus({ preventScroll: true });
  }
  function code() {
    page('in', '<h2 class="s">Use a save code</h2><p class="sm">For games without an account. The code is on the Save page of the computer.</p><form><label>Save code<input class="nk" maxlength="24" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></label><p class="er" role="alert"></p><button class="play">Load</button></form><div class="two"><button class="bk">Back</button></div>'); q('.bk').onclick = () => { sfx.ui(); login(); };
    q('form').onsubmit = async e => { e.preventDefault(); if (busy) return; const b = q('.play'); err(); wait(b, 'Loading'); const m = await cloud.use(q('.nk').value); wait(b); if (m) return err(m); arrived(); }; if (!touch) q('.nk').focus({ preventScroll: true });
  }
  function arrived() { sfx.goal(); nick = cloud.nick || S.nick || cloud.name; if (cloud.nick) S.nick = cloud.nick; if (S.me) { wear(window.HEPeople.clean(S.me)); wave = 2.5; home(); } else { wear(window.HEPeople.random()); make(); } }

  // ---- in and out
  function enter() { if (!api.on || busy) return; S.me ||= { ...look }; api.on = false; app.classList.remove('gate'); el.classList.remove('on'); cam.clearViewOffset(); if (g) { g.parent.remove(g); corner.drop(g); g = null; } api.save(); onEnter(first); first = false; }
  api.save = () => {}; api.open = () => { api.on = true; app.classList.add('gate'); el.classList.add('on'); el.innerHTML = '<div class="logo">Hash Empire</div><div class="pan"></div>'; wave = 1.6; yaw = 0; look = S.me ? window.HEPeople.clean(S.me) : look || window.HEPeople.random(); nick ||= S.nick || cloud.name || ''; body(); S.me ? home() : make(); };
  // the save changed underneath, for example a newer one came from the server
  api.fresh = () => { if (!api.on || busy) return; if (S.me) { wear(window.HEPeople.clean(S.me)); home(); } else body(); };
  api.leave = () => enter();
  el.addEventListener('pointerdown', e => { if (e.target !== el) return; el.setPointerCapture(e.pointerId); drag = e.clientX; spin = 0; }); el.addEventListener('pointermove', e => { if (drag === null) return; yaw += (e.clientX - drag) * .011; drag = e.clientX; }); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => drag = null);
  api.step = (dt, stage) => { time += dt; if (!g) return; if (wave > 0) wave -= dt; if (spin) { yaw += spin * dt; spin *= Math.exp(-dt * 2.4); if (spin < .5) { spin = 0; } } if (drag === null && !spin) { yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); yaw *= Math.exp(-dt * .7); }
    const [x, z, cx, cz] = SPOT[stage]; g.position.set(x, 0, z); g.rotation.y = Math.atan2(cx - x, cz - z) + yaw; g.userData.wv = (g.userData.wv || 0) + ((wave > .3 ? 1 : 0) - (g.userData.wv || 0)) * Math.min(1, dt * 7); corner.pose(g, time, { wave: g.userData.wv, look: -yaw * .5, hold: prop ? 1 : 0 }); };
  api.view = stage => { const [x, z, cx, cz] = SPOT[stage], w = app.clientWidth, h = app.clientHeight, p = q('.pan'), pw = p ? p.offsetWidth + (w - p.offsetLeft - p.offsetWidth) : 0; cam.position.set(cx, 1.42, cz); cam.fov = 45; cam.aspect = w / h; cam.lookAt(x, .98, z); cam.setViewOffset(w, h, w > pw * 1.4 ? pw / 2 : 0, 0, w, h); cam.updateMatrixWorld(); };
  return api;
} };
