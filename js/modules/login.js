/* Módulo 0 — Acesso / Login (autenticação simulada com sessão e expiração) */
(function () {
  const { $, esc } = P.ui;
  P.views.login = {
    public: true,
    render(app, params) {
      const next = params.next || 'crm';
      app.innerHTML = `
      <div class="login-wrap">
        <div class="login-side">
          <span class="brand-logo" style="width:56px;height:56px;font-size:1.6rem;margin-bottom:20px">✦</span>
          <h2>Área restrita da Pulsar IA</h2>
          <p style="opacity:.9;font-size:1.05rem">Operadores e clientes acessam o painel com os 5 módulos operacionais:</p>
          <ul style="opacity:.95">
            <li>📊 CRM-IA com dashboard e análise preditiva</li>
            <li>✍️ Gerador de copy, story e anúncios</li>
            <li>🎬 Criador de imagens e vídeos</li>
            <li>🚀 Gestor de campanhas orgânicas e pagas</li>
            <li>🛡️ Auditoria de conformidade e ética</li>
          </ul>
        </div>
        <div class="login-form">
          <div class="card">
            <h2>Entrar</h2>
            <p class="sub">Os dados de demonstração já estão preenchidos: é só clicar em <b>Entrar</b>.</p>
            <form id="login-form" autocomplete="on">
              <div class="field"><label for="lg-email">E-mail</label><input id="lg-email" type="email" value="operador@pulsar.ia" placeholder="voce@empresa.com" autocomplete="username" autocapitalize="none" spellcheck="false" /></div>
              <div class="field"><label for="lg-pass">Senha</label><input id="lg-pass" type="password" value="pulsar123" placeholder="Digite a senha" autocomplete="current-password" autocapitalize="none" /></div>
              <div id="lg-err" class="badge b-red hidden mb" style="white-space:normal">E-mail ou senha inválidos.</div>
              <button class="btn btn-primary btn-block" type="submit">Entrar na plataforma</button>
            </form>
            <div class="demo-accounts">
              <span class="muted">Acesso rápido (demo):</span><br>
              <button class="btn btn-sm" data-demo="0">👩‍💻 Operador da agência</button>
              <button class="btn btn-sm" data-demo="1">🏥 Cliente</button>
              <p class="muted mt-s" style="font-size:.78rem">operador@pulsar.ia / pulsar123 · cliente@pulsar.ia / cliente123<br>Sessão salva no navegador por 8 horas. O perfil <b>cliente</b> visualiza tudo, mas não ativa campanhas nem assina aceites.</p>
            </div>
          </div>
        </div>
      </div>`;
      const doLogin = (email, pass) => {
        const err = $('#lg-err');
        if (!String(email).trim() || !String(pass).trim()) { err.textContent = 'Preencha o e-mail e a senha, ou use um dos botões de acesso rápido abaixo.'; err.classList.remove('hidden'); return; }
        const s = P.store.login(email, pass);
        if (!s) { err.textContent = 'E-mail ou senha inválidos. Use operador@pulsar.ia / pulsar123 (tudo em minúsculas).'; err.classList.remove('hidden'); return; }
        P.ui.toast(`Bem-vindo(a), <b>${esc(s.nome)}</b>!`, 'success');
        location.hash = '#/' + next;
      };
      $('#login-form').onsubmit = (e) => { e.preventDefault(); doLogin($('#lg-email').value, $('#lg-pass').value); };
      app.querySelectorAll('[data-demo]').forEach(b => b.onclick = () => {
        const u = P.USERS[+b.dataset.demo];
        $('#lg-email').value = u.email; $('#lg-pass').value = u.senha;
        setTimeout(() => doLogin(u.email, u.senha), 250);
      });
    }
  };
})();
