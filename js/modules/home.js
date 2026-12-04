/* Módulo 1 — Home, catálogo de produtos/serviços e captura de leads */
(function () {
  const { esc, money, num, $, $$ } = P.ui;

  const MODULES = [
    { n: 2, r: 'crm', icon: '📊', t: 'CRM-IA', d: 'Dashboard de leads, conversão e ROI com modelo preditivo de conversão e churn.' },
    { n: 3, r: 'copy', icon: '✍️', t: 'Copy & Story', d: 'Gerador de copy, roteiros e anúncios com gatilhos mentais, oferta e prompt de IA.' },
    { n: 4, r: 'midia', icon: '🎬', t: 'Mídia & Vídeo', d: 'Criativos 9:16, 1:1 e 4:5 para Stories, Reels e Feed, alinhados ao funil.' },
    { n: 5, r: 'gestor', icon: '🚀', t: 'Gestor de Ads', d: 'Orgânico ou pago, contas Meta/Google/TikTok/LinkedIn e chave On/Off de veiculação.' },
    { n: 6, r: 'auditoria', icon: '🛡️', t: 'Auditoria', d: 'Varredura LGPD, ECA Digital e anti-stalking com parecer e registro de aceite.' }
  ];

  P.views.home = {
    public: true,
    render(app) {
      const s = P.store.s;
      const k = P.views.crm.kpis();
      const plans = P.PLANS.map(p => `
        <div class="card plan ${p.destaque ? 'featured' : ''}">
          ${p.destaque ? '<span class="ribbon">MAIS VENDIDO</span>' : ''}
          <small>${esc(p.tag)}</small>
          <h3 style="font-size:1.3rem;margin-top:4px">${esc(p.nome)}</h3>
          <div class="price">${money(p.preco)}<small>/mês</small></div>
          <ul>${p.itens.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
          <button class="btn ${p.destaque ? 'btn-primary' : ''} btn-block" data-plan="${p.id}">Quero o ${esc(p.nome)}</button>
        </div>`).join('');

      app.innerHTML = `
      <section class="hero">
        <div class="container hero-grid">
          <div>
            <span class="badge b-purple">✦ Agência de marketing digital movida a IA · Teresina-PI</span>
            <h1 style="margin-top:16px">Marketing que <span class="grad-text">pensa, cria</span> e cumpre a lei.</h1>
            <p class="lead">A Pulsar IA une estratégia humana e inteligência artificial para negócios locais — clínicas, comércio e serviços — venderem mais com <b>CRM preditivo</b>, <b>copy e vídeos gerados por IA</b>, <b>tráfego multicanal</b> e <b>auditoria LGPD/ECA Digital</b> antes de cada campanha ir ao ar.</p>
            <div class="ctas">
              <button class="btn btn-primary btn-lg" data-cta="diagnostico">Quero meu diagnóstico grátis →</button>
              <a class="btn btn-lg" href="#catalogo" data-scroll>Ver planos</a>
            </div>
            <div class="trust"><span>✅ Sem fidelidade</span><span>🛡️ 100% LGPD</span><span>⚡ Campanha no ar em 72h</span></div>
          </div>
          <div class="hero-card">
            <div class="flex between"><b>Painel ao vivo · CRM-IA</b><span class="badge b-green"><span class="dot pulse"></span> online</span></div>
            <div class="mini-kpi"><span class="muted">Leads qualificados</span><b>${num(k.leads)}</b></div>
            <div class="mini-kpi"><span class="muted">Taxa de conversão projetada</span><b class="up">${P.ui.pct(k.convProj)}</b></div>
            <div class="mini-kpi"><span class="muted">Risco de churn</span><b>${P.ui.pct(k.churn)}</b></div>
            <div class="mini-kpi"><span class="muted">Campanhas auditadas</span><b>${k.auditadas}/${k.campanhas}</b></div>
            <a class="btn btn-sm btn-block mt" href="#/crm">Abrir o CRM-IA →</a>
          </div>
        </div>
      </section>

      <section class="section alt" id="modulos">
        <div class="container">
          <div class="section-head"><span class="badge b-blue">Plataforma</span><h2 class="mt-s">6 módulos integrados, um fluxo só</h2>
          <p>Do primeiro clique ao relatório de ROI: cada módulo alimenta o próximo. A copy vira criativo, o criativo vira campanha, a campanha só vai ao ar com parecer de conformidade e os resultados voltam para o CRM.</p></div>
          <div class="grid g-5">${MODULES.map(m => `
            <a class="card module-card" href="#/${m.r}"><div class="m-icon">${m.icon}</div><div class="m-num">MÓDULO ${m.n}</div><h3>${m.t}</h3><p class="muted" style="font-size:.88rem">${m.d}</p></a>`).join('')}
          </div>
        </div>
      </section>

      <section class="section" id="catalogo">
        <div class="container">
          <div class="section-head"><span class="badge b-purple">Catálogo</span><h2 class="mt-s">Pacotes para cada fase do seu negócio</h2><p>Escolha o plano, receba o diagnóstico gratuito e tenha sua primeira campanha auditada no ar em até 72 horas.</p></div>
          <div class="grid g-3">${plans}</div>
          <h3 class="mt" style="margin-top:44px;text-align:center">Serviços avulsos</h3>
          <div class="grid g-4 mt">${P.EXTRAS.map(x => `
            <div class="card service-item"><span class="s-icon">${x.icon}</span><div><b>${esc(x.nome)}</b><p class="muted" style="font-size:.85rem;margin:4px 0">${esc(x.desc)}</p><small class="up">${esc(x.preco)}</small><br><button class="btn btn-sm btn-ghost mt-s" data-extra="${esc(x.nome)}">Contratar</button></div></div>`).join('')}
          </div>
        </div>
      </section>

      <section class="section alt">
        <div class="container">
          <div class="section-head"><h2>Quem já pulsa com a gente</h2></div>
          <div class="grid g-3">
            ${[['A agenda da clínica lotou em 3 semanas. E o melhor: tudo dentro da LGPD e das normas do CFO.', 'Dra. Renata', 'Clínica Sorriso Pleno'],
          ['O score de leads mostrou quem estava pronto para comprar. Paramos de gastar com quem só curtia.', 'Marcelo', 'Academia Força Total'],
          ['A auditoria barrou um anúncio nosso que poderia dar problema. Ajustamos e o resultado veio melhor.', 'Júlia', 'Bella Pele Estética']]
          .map(([t, n, e]) => `<div class="card testimonial">“${t}”<div class="who"><span class="avatar">${n[0]}</span><div><b>${n}</b><br><small>${e}</small></div></div></div>`).join('')}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container grid g-2" style="align-items:start">
          <div class="faq">
            <h2>Perguntas frequentes</h2>
            <details><summary>Como a IA é usada nas campanhas?</summary><p>Usamos IA para prever quais leads vão comprar (CRM-IA), gerar variações de copy e roteiros, criar criativos e auditar textos e segmentações. Toda peça passa por revisão humana.</p></details>
            <details><summary>Meus dados e dos meus clientes estão seguros?</summary><p>Sim. Seguimos a LGPD: coleta com consentimento, finalidade definida, retenção limitada e canal de revogação. Nunca segmentamos por dados sensíveis.</p></details>
            <details><summary>Atendem público infantil?</summary><p>Campanhas de produtos infantis são direcionadas aos pais/responsáveis, conforme o ECA Digital (Lei 15.211/2025) e a Resolução CONANDA 163/2014.</p></details>
            <details><summary>Existe fidelidade?</summary><p>Não. Os planos são mensais e você pode cancelar quando quiser.</p></details>
          </div>
          <div class="card" id="form-lead">
            <h3>Diagnóstico gratuito em 24h</h3>
            <p class="sub">Responda em 30 segundos — o lead cai direto no nosso CRM-IA.</p>
            <form id="lead-form">
              <div class="field"><label for="lf-nome">Nome</label><input id="lf-nome" type="text" required placeholder="Seu nome" /></div>
              <div class="row">
                <div class="field"><label for="lf-tel">WhatsApp</label><input id="lf-tel" type="tel" required placeholder="(86) 9 9999-9999" /></div>
                <div class="field"><label for="lf-seg">Segmento</label><select id="lf-seg"><option>Clínica</option><option>Academia</option><option>Restaurante</option><option>Loja de moda</option><option>Pet shop</option><option>Imobiliária</option><option>Escola</option><option>Outro</option></select></div>
              </div>
              <div class="field"><label for="lf-plano">Interesse</label><select id="lf-plano">${P.PLANS.map(p => `<option value="${p.id}">${p.nome} — ${money(p.preco)}/mês</option>`).join('')}${P.EXTRAS.map(x => `<option>${esc(x.nome)}</option>`).join('')}</select></div>
              <label class="check"><input type="checkbox" id="lf-lgpd" required /> <span>Autorizo a Pulsar IA a usar meus dados para contato comercial sobre este serviço, conforme a <a href="#" id="lnk-priv">Política de Privacidade</a> (LGPD). Posso revogar a qualquer momento.</span></label>
              <button class="btn btn-primary btn-block" type="submit">Quero meu diagnóstico</button>
            </form>
          </div>
        </div>
      </section>

      <section class="section" style="padding-top:0">
        <div class="container cta-band">
          <div><h2>Pronto para fazer sua marca pulsar?</h2><p>Operadores e clientes acessam o painel completo pela área restrita.</p></div>
          <a class="btn btn-lg" href="#/login">Acessar a plataforma →</a>
        </div>
      </section>

      <footer class="footer"><div class="container">
        <span>© 2026 Pulsar IA — Agência de Marketing Digital com IA · Projeto acadêmico UNI-CET · Engenharia da Computação com IA</span>
        <span>Encarregado (DPO): privacidade@pulsar.ia · <a href="#" id="lnk-priv2">Política de Privacidade</a></span>
      </div></footer>`;

      const goForm = (plano) => {
        if (plano) { const sel = $('#lf-plano'); const opt = $$('option', sel).find(o => o.value === plano || o.textContent === plano); if (opt) sel.value = opt.value; }
        $('#form-lead').scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => $('#lf-nome').focus(), 500);
      };
      $$('[data-plan]', app).forEach(b => b.onclick = () => goForm(b.dataset.plan));
      $$('[data-extra]', app).forEach(b => b.onclick = () => goForm(b.dataset.extra));
      $('[data-cta]', app).onclick = () => goForm();
      $('[data-scroll]', app).onclick = (e) => { e.preventDefault(); $('#catalogo').scrollIntoView({ behavior: 'smooth' }); };
      $$('#lnk-priv, #lnk-priv2', app).forEach(a => a.onclick = (e) => { e.preventDefault(); privacy(); });

      $('#lead-form').onsubmit = (e) => {
        e.preventDefault();
        const nome = $('#lf-nome').value.trim();
        if (!$('#lf-lgpd').checked) return P.ui.toast('É preciso consentir com o uso dos dados (LGPD).', 'warn');
        const planoSel = $('#lf-plano');
        const lead = {
          id: 'L' + String(s.leads.length + 1).padStart(4, '0'), nome, segmento: $('#lf-seg').value, canal: 'Site Pulsar',
          servico: planoSel.options[planoSel.selectedIndex].text.split(' — ')[0], video: 0, visitas: 1, emails: 0, recencia: 0,
          estagio: 'Novo', semana: 12, valor: P.PLANS.find(p => p.id === planoSel.value)?.preco || 800,
          consentimento: { em: Date.now(), finalidade: 'Contato comercial — diagnóstico gratuito' },
          historico: [{ t: Date.now(), txt: 'Lead capturado pelo formulário da Home com consentimento LGPD.' }]
        };
        s.leads.push(lead);
        P.store.log(`Novo lead "${nome}" capturado pela Home (${lead.servico}).`);
        P.store.save();
        e.target.reset();
        P.ui.modal(`<h2>🎉 Recebemos seus dados, ${esc(nome.split(' ')[0])}!</h2>
          <p class="muted">Seu diagnóstico gratuito será enviado pelo WhatsApp em até 24h. Protocolo <code>${lead.id}</code>.</p>
          <p class="muted" style="font-size:.85rem">Este lead já está no CRM-IA (filtre por canal "Site Pulsar"), com registro de consentimento LGPD.</p>
          <div class="modal-foot"><button class="btn" data-close>Fechar</button><a class="btn btn-primary" href="#/crm" data-close>Ver no CRM-IA</a></div>`);
      };
    }
  };

  function privacy() {
    P.ui.modal(`<h2>Política de Privacidade (resumo)</h2>
      <p class="muted" style="font-size:.9rem"><b>Controlador:</b> Pulsar IA. <b>Finalidade:</b> contato comercial e envio do diagnóstico solicitado. <b>Base legal:</b> consentimento (LGPD, art. 7º, I). <b>Retenção:</b> 12 meses ou até a revogação. <b>Compartilhamento:</b> não vendemos dados; operadores (plataformas de anúncios/CRM) seguem contratos com cláusulas LGPD. <b>Direitos:</b> acesso, correção, eliminação, portabilidade e revogação pelo e-mail privacidade@pulsar.ia. <b>Menores:</b> não coletamos dados de crianças e adolescentes.</p>
      <div class="modal-foot"><button class="btn btn-primary" data-close>Entendi</button></div>`);
  }
})();
