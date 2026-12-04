/* App shell: roteamento por hash, controle de acesso, menus e configurações */
(function () {
  const { $, $$, esc } = P.ui;
  const PROTECTED = ['crm', 'copy', 'midia', 'gestor', 'auditoria'];
  const TITLES = { home: 'Home', login: 'Login', crm: 'CRM-IA', copy: 'Copy & Story', midia: 'Mídia & Vídeo', gestor: 'Gestor de Ads', auditoria: 'Auditoria' };
  let current = null;

  function boot() {
    P.store.init();
    const s = P.store.s;
    P.model.train(s.leads); P.model.computeMean(s.leads);
    if (P.store.fresh) seedAudits();
    window.addEventListener('hashchange', route);
    $('#hamburger').onclick = () => document.body.classList.toggle('menu-open');
    route();
  }

  // Campanhas ativas do seed já nascem auditadas e com aceite
  function seedAudits() {
    const s = P.store.s;
    s.campaigns.filter(c => c.status === 'ativa').forEach(c => {
      const r = P.audit.run(c);
      const a = { id: P.store.uid('AU'), campanhaId: c.id, data: Date.now() - 5 * 3600000, parecer: r.parecer, score: r.score, alta: r.alta, media: r.media, assinatura: r.assinatura, results: r.results, auditor: 'Ana Operadora' };
      s.audits.push(a);
      if (r.parecer === 'favoravel') {
        const ac = { id: P.store.uid('AC'), auditId: a.id, campanhaId: c.id, operador: 'Ana Operadora', email: 'operador@pulsar.ia', data: a.data + 60000, score: r.score };
        ac.protocolo = 'PLS-' + P.ui.hash(ac.id + a.assinatura);
        s.acceptances.push(ac);
      } else c.status = 'pausada';
    });
    P.store.fresh = false;
    P.store.saveNow();
  }

  function parse() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const params = {};
    new URLSearchParams(qs || '').forEach((v, k) => { params[k] = v; });
    return { name: path || 'home', params };
  }

  function route() {
    // âncoras internas da Home (#catalogo) não são rotas
    if (location.hash && !location.hash.startsWith('#/')) return;
    let { name, params } = parse();
    if (!P.views[name]) name = 'home';
    const sess = P.store.session();
    if (PROTECTED.includes(name) && !sess) {
      P.ui.toast('Faça login para acessar os módulos internos.', 'warn');
      location.hash = '#/login?next=' + name;
      return;
    }
    if (current && P.views[current].leave) P.views[current].leave();
    current = name;
    const app = $('#app');
    const isPublic = name === 'home' || name === 'login';
    document.body.classList.toggle('no-sidebar', isPublic);
    app.classList.toggle('public', isPublic);
    document.body.classList.remove('menu-open');
    $$('[data-route]').forEach(a => a.classList.toggle('active', a.dataset.route === name));
    document.title = `${TITLES[name]} · Pulsar IA`;
    renderTopbar(sess);
    try { P.views[name].render(app, params); }
    catch (e) { console.error(e); app.innerHTML = `<div class="card"><h3>Ops! Algo deu errado.</h3><p class="muted">${esc(e.message)}</p><button class="btn" onclick="location.reload()">Recarregar</button></div>`; }
    window.scrollTo(0, 0);
  }

  function renderTopbar(sess) {
    const box = $('#topbar-actions');
    if (!sess) {
      box.innerHTML = `<a class="btn btn-sm btn-ghost" href="#/login">Entrar</a><a class="btn btn-sm btn-primary" href="#/" onclick="setTimeout(()=>document.getElementById('form-lead')?.scrollIntoView({behavior:'smooth',block:'center'}),80)">Diagnóstico grátis</a>`;
      $('#side-foot').innerHTML = '';
      return;
    }
    box.innerHTML = `<button class="btn btn-sm btn-ghost" id="btn-settings" title="Configurações de IA">⚙</button>
      <button class="user-chip" id="btn-user"><span class="avatar">${esc(sess.nome[0])}</span><span class="uname">${esc(sess.nome.split(' ')[0])} · ${sess.papel}</span></button>`;
    $('#side-foot').innerHTML = `Logado como <b style="color:var(--text)">${esc(sess.nome)}</b><br>Perfil: ${sess.papel}<br><button class="btn btn-sm mt-s btn-block" id="side-logout">Sair</button>`;
    const logout = () => { P.store.logout(); P.ui.toast('Sessão encerrada.', 'info'); location.hash = '#/'; };
    $('#side-logout').onclick = logout;
    $('#btn-user').onclick = () => P.ui.modal(`<h2>${esc(sess.nome)}</h2><p class="muted">${esc(sess.email)} · perfil <b>${sess.papel}</b><br>Sessão válida até ${P.ui.dt(sess.exp)}</p>
      <div class="modal-foot"><button class="btn" data-close>Fechar</button><button class="btn btn-red" id="m-logout">Sair</button></div>`, (el, close) => { el.querySelector('#m-logout').onclick = () => { close(); logout(); }; });
    $('#btn-settings').onclick = settings;
  }

  function settings() {
    const st = P.store.s.settings;
    P.ui.modal(`<h2>⚙ Configurações de IA</h2>
      <p class="muted" style="font-size:.88rem">Opcional: conecte a <b>Google Gemini API</b> (camada gratuita em aistudio.google.com) para gerar copies com um LLM real. Sem chave, a plataforma usa o motor estruturado local. A chave fica apenas no LocalStorage deste navegador.</p>
      <div class="field"><label>Chave da Gemini API</label><input type="password" id="st-key" value="${esc(st.geminiKey)}" placeholder="AIza..." /></div>
      <div class="field"><label>Modelo</label><input type="text" id="st-model" value="${esc(st.geminiModel)}" /></div>
      <div class="flex"><button class="btn btn-sm" id="st-test">Testar conexão</button><span id="st-res" class="muted" style="font-size:.85rem"></span></div>
      <div class="divider"></div>
      <p class="muted" style="font-size:.85rem">Restaurar todos os dados de demonstração (leads, campanhas, auditorias, bibliotecas).</p>
      <button class="btn btn-sm btn-red" id="st-reset">Resetar dados demo</button>
      <div class="modal-foot"><button class="btn" data-close>Cancelar</button><button class="btn btn-primary" id="st-save">Salvar</button></div>`, (el, close) => {
      const save = () => { st.geminiKey = el.querySelector('#st-key').value.trim(); st.geminiModel = el.querySelector('#st-model').value.trim() || 'gemini-2.5-flash'; P.store.save(); };
      el.querySelector('#st-save').onclick = () => { save(); close(); P.ui.toast('Configurações salvas.', 'success'); route(); };
      el.querySelector('#st-test').onclick = async () => {
        save(); const r = el.querySelector('#st-res'); r.textContent = 'Testando…';
        try { const t = await P.gemini.generate('Responda apenas: OK'); r.innerHTML = '<span class="up">✓ Conectado: ' + esc(t.slice(0, 40)) + '</span>'; }
        catch (e) { r.innerHTML = '<span class="down">✕ ' + esc(e.message) + '</span>'; }
      };
      el.querySelector('#st-reset').onclick = (ev) => {
        const b = ev.currentTarget;
        if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Clique de novo para confirmar'; return; }
        P.store.reset(); P.model.train(P.store.s.leads); P.model.computeMean(P.store.s.leads); seedAudits();
        close(); P.ui.toast('Dados de demonstração restaurados.', 'success'); route();
      };
    });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
