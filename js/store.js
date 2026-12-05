/* Estado global + persistência leve em LocalStorage */
(function () {
  // Armazenamento seguro: usa LocalStorage e cai para memória se o navegador bloquear
  const mem = {};
  let ls = null;
  try { ls = window.localStorage; const k = '__pulsar_test'; ls.setItem(k, '1'); ls.removeItem(k); } catch (e) { ls = null; }
  const localStorage = {
    getItem: (k) => { try { return ls ? ls.getItem(k) : (k in mem ? mem[k] : null); } catch (e) { return k in mem ? mem[k] : null; } },
    setItem: (k, v) => { mem[k] = String(v); if (ls) ls.setItem(k, v); },
    removeItem: (k) => { delete mem[k]; try { if (ls) ls.removeItem(k); } catch (e) { } }
  };
  const KEY = 'pulsar-ia-state-v3';
  const SKEY = 'pulsar-ia-session';
  let state = null;
  let saveTimer = null;
  const listeners = [];

  P.store = {
    init() {
      try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
      if (!state || state.version !== 3) { state = P.seed(); this.fresh = true; this.saveNow(); }
      return state;
    },
    get s() { return state; },
    save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => this.saveNow(), 250); listeners.forEach(fn => fn()); },
    saveNow() {
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch (e) {
        // Se estourar a cota, descarta miniaturas antigas
        state.creatives.forEach((c, i) => { if (i < state.creatives.length - 4) c.thumb = null; });
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e2) { console.warn('LocalStorage cheio', e2); }
      }
    },
    onChange(fn) { listeners.push(fn); },
    reset() { localStorage.removeItem(KEY); state = P.seed(); this.fresh = true; this.saveNow(); },
    log(txt) { state.activity.unshift({ t: Date.now(), txt }); state.activity = state.activity.slice(0, 60); },
    uid(prefix) { return prefix + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1000); },

    // ---- Sessão (login simulado com expiração) ----
    session() {
      try {
        const s = JSON.parse(localStorage.getItem(SKEY));
        if (s && s.exp > Date.now()) return s;
      } catch (e) { }
      return null;
    },
    login(email, senha) {
      const u = P.USERS.find(x => x.email.toLowerCase() === String(email).trim().toLowerCase() && x.senha === String(senha).trim().toLowerCase());
      if (!u) return null;
      const s = { email: u.email, nome: u.nome, papel: u.papel, exp: Date.now() + 8 * 3600000, token: Math.random().toString(36).slice(2) };
      try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) { }
      this.log(`Login de ${u.nome} (${u.papel}).`);
      this.save();
      return s;
    },
    logout() { localStorage.removeItem(SKEY); },

    // ---- Helpers de domínio ----
    client(id) { return state.clients.find(c => c.id === id); },
    campaign(id) { return state.campaigns.find(c => c.id === id); },
    copy(id) { return state.copies.find(c => c.id === id); },
    creative(id) { return state.creatives.find(c => c.id === id); },
    lastAudit(campId) { return state.audits.filter(a => a.campanhaId === campId).sort((a, b) => b.data - a.data)[0]; },
    acceptance(auditId) { return state.acceptances.find(a => a.auditId === auditId); }
  };
})();
