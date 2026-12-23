// Online saves. The game works the same without them: opened as a file or with no server, everything stays on this device.
(() => {
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', KEY = 'hash-empire-code', NOPE = 'The save server did not answer, try again';
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  window.HECloud = { create({ read, apply, change }) {
    const web = /^https?:$/.test(location.protocol) && window.top === window, me = get(KEY) || { code: '', name: '', rev: 0, off: false }, keep = () => put(KEY, me);
    let busy = false, last = '';
    const st = { state: web && !me.off ? 'wait' : 'off', web, rank: 0, board: [] };
    const set = s => { st.state = s; change(); };
    const post = async (path, body, alive) => { const r = await fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: !!alive }); const j = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, ...j }; };
    const norm = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const api = {
      st, get code() { return me.code.replace(/(.{4})(?=.)/g, '$1-'); }, get name() { return me.name; }, get nick() { return me.nick || ''; }, get known() { return !!me.code; },
      async start() {
        if (st.state === 'off') return;
        if (!me.code) { me.code = [...crypto.getRandomValues(new Uint8Array(16))].map(b => ABC[b & 31]).join(''); keep(); return api.save(true); }
        try { const r = await post('load', { code: me.code }); if (r.status === 404) { me.rev = 0; return api.save(true); } if (!r.ok) return set('err'); if (r.rev > me.rev && (r.save.sec || 0) > (read().sec || 0)) apply(r.save); me.rev = r.rev; keep(); set('ok'); } catch (e) { set('err'); }
      },
      // force: this device wins, used after "start over"
      async save(force, alive) {
        if (st.state === 'off' || busy || !me.code) return; const save = read(), s = JSON.stringify(save); if (!force && s === last) return; busy = true;
        try {
          let r = await post('save', { code: me.code, name: me.name, rev: me.rev, force: !!force, save }, alive);
          if (r.status === 409) { if ((r.save.sec || 0) > (save.sec || 0)) { me.rev = r.rev; keep(); apply(r.save); return set('ok'); } r = await post('save', { code: me.code, name: me.name, rev: r.rev, save }); }
          if (!r.ok) return set('err'); me.rev = r.rev; st.rank = r.rank || 0; st.taken = !!r.taken; st.id = r.id; last = s; keep(); set('ok');
        } catch (e) { set('err'); } finally { busy = false; }
      },
      async use(code) { // continue a game from another device
        const c = norm(code); if (c.length !== 16) return 'A save code has 16 letters and numbers'; try { const r = await post('load', { code: c }); if (r.status === 404) return 'No save found for that code'; if (!r.ok) return 'The save server did not answer, try again'; Object.assign(me, { code: c, rev: r.rev, name: r.name || '', nick: '', off: false }); keep(); last = ''; apply(r.save); set('ok'); return ''; } catch (e) { return 'The save server did not answer, try again'; }
      },
      // an account is a nickname and a password that open the same save anywhere. Each returns '' or what went wrong
      async join(nick, pass) { if (!me.code || st.state === 'off') { me.off = false; st.state = 'wait'; await api.start(); } if (st.state !== 'ok') return NOPE; try { const r = await post('account', { do: 'join', code: me.code, nick, pass }); if (!r.ok) return r.status < 500 && r.error || NOPE; me.nick = me.name = r.nick; keep(); await api.save(true); return ''; } catch (e) { return NOPE; } },
      async login(nick, pass) { try { const r = await post('account', { do: 'login', nick, pass }); if (!r.ok) return r.status < 500 && r.error || NOPE; const e = await api.use(r.code); if (e) return e; me.nick = r.nick; if (!me.name) me.name = ''; keep(); return ''; } catch (e) { return NOPE; } },
      async password(pass) { try { const r = await post('account', { do: 'pass', code: me.code, pass }); return r.ok ? '' : r.status < 500 && r.error || NOPE; } catch (e) { return NOPE; } },
      // only once the newest save is online, because this device forgets the game
      async logout() { last = ''; await api.save(); if (st.state !== 'ok') return false; Object.assign(me, { code: '', name: '', nick: '', rev: 0, off: false }); keep(); return true; },
      async rename(n) { me.name = n.trim().slice(0, 14); keep(); await api.save(true); await api.top(); },
      async forget() { try { const r = await post('forget', { code: me.code }); if (!r.ok) return false; } catch (e) { return false; } Object.assign(me, { code: '', name: '', nick: '', rev: 0, off: true }); keep(); st.board = []; st.rank = 0; set('off'); return true; },
      async on() { me.off = false; keep(); st.state = 'wait'; await api.start(); },
      async visit(id) { if (!web || !me.code) return null; try { const r = await post('visit', { code: me.code, id }); return r.ok ? r.rig : null; } catch (e) { return null; } },
      // trades with friends: do is new, see, take, check or cancel. Returns null when the server cannot be reached
      async swap(b) { if (!web || me.off || !me.code) return null; try { const r = await post('swap', { code: me.code, name: me.name, ...b }); return r.status === 500 || r.status === 429 || r.status === 503 ? null : r; } catch (e) { return null; } },
      async top() { if (st.state === 'off') return; try { const r = await post('top', { code: me.code }); if (r.ok) { st.board = r.rows; change(); } } catch (e) {} }
    };
    return api;
  } };
})();
