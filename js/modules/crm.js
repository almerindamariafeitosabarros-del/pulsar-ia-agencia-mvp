/* Módulo 2 — CRM com IA e Dashboard analítico (dados simulados + modelo preditivo) */
(function () {
  const { esc, $, $$, num, money, pct, dt, ago } = P.ui;
  const PAGE = 10;
  const ui = { q: '', estagio: 'abertos', canal: '', page: 0, sel: null, sort: 'score' };
  const OPEN = ['Novo', 'Qualificado', 'Proposta'];
  const NEXT = { Novo: 'Qualificado', Qualificado: 'Proposta', Proposta: 'Fechado' };

  const withAction = (l) => P.model.applyAction(l);

  P.views.crm = {
    kpis() {
      const s = P.store.s, m = P.model;
      const hist = s.leads.filter(l => l.estagio === 'Fechado' || l.estagio === 'Perdido');
      const fechados = hist.filter(l => l.estagio === 'Fechado').length;
      const open = s.leads.filter(l => OPEN.includes(l.estagio));
      const convHist = fechados / Math.max(1, hist.length);
      const convProj = open.reduce((a, l) => a + m.predict(withAction(l)), 0) / Math.max(1, open.length);
      const convBase = open.reduce((a, l) => a + m.predict(l), 0) / Math.max(1, open.length);
      const inv = s.campaigns.reduce((a, c) => a + c.investimento, 0);
      const rec = s.campaigns.reduce((a, c) => a + c.receita, 0);
      const churn = s.clients.reduce((a, c) => a + m.churn(c), 0) / s.clients.length;
      const auditadas = s.campaigns.filter(c => ['liberada', 'desfavoravel', 'sem-aceite'].includes(P.audit.status(c).k)).length;
      return { leads: s.leads.length, open: open.length, convHist, convProj, convBase, inv, rec, roi: inv ? (rec - inv) / inv : 0, churn, fechados, campanhas: s.campaigns.length, auditadas };
    },

    render(app, params) {
      const s = P.store.s, m = P.model;
      if (params.lead) { ui.sel = params.lead; ui.estagio = ''; }
      const k = this.kpis();
      const hist = s.leads.filter(l => l.estagio === 'Fechado' || l.estagio === 'Perdido');

      // ---- Insight preditivo: efeito de +3 interações em vídeo ----
      const rate = (arr) => arr.filter(l => l.estagio === 'Fechado').length / Math.max(1, arr.length);
      const rV = rate(hist.filter(l => l.video > 3)), rN = rate(hist.filter(l => l.video <= 3));
      const lift = rN ? (rV / rN - 1) : 0;
      const byChan = P.CHANNELS.map(c => ({ c, r: rate(hist.filter(l => l.canal === c)), n: s.leads.filter(l => l.canal === c).length, f: hist.filter(l => l.canal === c && l.estagio === 'Fechado').length }));
      const best = [...byChan].sort((a, b) => b.r - a.r)[0];
      const clientsRisk = s.clients.map(c => ({ ...c, risk: m.churn(c) })).sort((a, b) => b.risk - a.risk);
      const consult = s.leads.filter(l => OPEN.includes(l.estagio) && l.video > 3 && l.servico === 'Consultoria de Tráfego');

      // ---- Séries semanais ----
      const weeks = Array.from({ length: 12 }, (_, i) => i + 1);
      const leadsW = weeks.map(w => s.leads.filter(l => l.semana === w).length);
      const convW = weeks.map(w => s.leads.filter(l => l.semana === w && l.estagio === 'Fechado').length);
      const stages = P.STAGES.map(st => ({ k: st, v: s.leads.filter(l => l.estagio === st).length }));
      const stageColors = { Novo: '#22d3ee', Qualificado: '#7c5cff', Proposta: '#f59e0b', Fechado: '#22c55e', Perdido: '#ef4444' };
      const funnel = [
        ['Leads', s.leads.length], ['Qualificados', s.leads.filter(l => l.estagio !== 'Novo').length],
        ['Proposta', s.leads.filter(l => ['Proposta', 'Fechado'].includes(l.estagio)).length], ['Fechados', k.fechados]
      ];
      const met = m.metrics;

      app.innerHTML = `
      <div class="page-head">
        <div><div class="eyebrow">Módulo 2 · CRM-IA</div><h1>Dados e predição</h1>
        <p>Relacionamento centralizado e inteligência preditiva alimentada por métricas operacionais das campanhas. Modelo de regressão logística treinado no navegador com ${num(met.n)} leads históricos (acurácia ${pct(met.acc)}, AUC ${met.auc.toFixed(2).replace('.', ',')}).</p></div>
        <div class="flex"><button class="btn" id="retrain">🔁 Re-treinar modelo</button><a class="btn btn-primary" href="#/copy">✍️ Criar campanha</a></div>
      </div>

      <div class="grid g-5">
        ${kpi('Aquisição', num(k.leads), 'Leads qualificados capturados no funil recente', '▲ 12% vs. mês anterior', 'up')}
        ${kpi('Retenção', pct(k.churn), 'Risco de churn estimado via modelo preditivo', clientsRisk[0].risk > 0.2 ? '⚠ 1 cliente em risco alto' : 'Carteira saudável', clientsRisk[0].risk > 0.2 ? 'down' : 'up')}
        ${kpi('Conversão', pct(k.convProj), 'Taxa projetada com suporte de recomendação IA', `Hoje ${pct(k.convBase)} → +${((k.convProj - k.convBase) * 100).toFixed(1).replace('.', ',')} p.p. com IA`, 'up')}
        ${kpi('Investimento', money(k.inv), 'Mídia paga acumulada nas campanhas', `${s.campaigns.filter(c => c.status === 'ativa').length} campanhas ativas`, '')}
        ${kpi('ROI', pct(k.roi, 0), `Receita atribuída: ${money(k.rec)}`, k.roi > 0 ? '▲ retorno positivo' : '▼ retorno negativo', k.roi > 0 ? 'up' : 'down')}
      </div>

      <div class="grid g-3 mt">
        <div class="card insight span-2">
          <span class="ai-tag">✦ Insight preditivo do assistente IA</span>
          <p class="big">Público com mais de 3 interações em vídeo apresenta probabilidade <span class="grad-text" style="font-size:1.3rem;font-weight:900">${Math.round(lift * 100)}% maior</span> de conversão imediata (${pct(rV)} vs. ${pct(rN)}).</p>
          <p class="muted" style="font-size:.9rem">Há <b>${consult.length}</b> leads abertos interessados em <b>consultoria de tráfego</b> com esse perfil — recomenda-se oferta direta via WhatsApp. O canal com maior taxa de fechamento é <b>${best.c}</b> (${pct(best.r)}). ${clientsRisk[0].risk > 0.15 ? `Atenção: <b>${esc(clientsRisk[0].nome)}</b> tem risco de churn de ${pct(clientsRisk[0].risk)}.` : ''}</p>
          <div class="flex mt-s">
            <button class="btn btn-sm btn-primary" id="ins-filter">Ver os ${consult.length} leads</button>
            <a class="btn btn-sm" href="#/copy?gatilhos=prova,urgencia&objetivo=conversao&produto=Consultoria%20de%20Tr%C3%A1fego&publico=Leads%20engajados%20com%20v%C3%ADdeo">Gerar copy para esse público</a>
          </div>
        </div>
        <div class="card">
          <h3>Pesos do modelo <small class="muted">log-odds</small></h3>
          <p class="sub">O que mais influencia a conversão</p>
          ${m.FEATURES.map((f, j) => ({ n: f.nome, w: m.w[j] })).sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).map(x => contribBar(x.n, x.w, 3)).join('')}
        </div>
      </div>

      <div class="grid g-3 mt">
        <div class="card span-2"><h3>Leads x conversões por semana</h3><p class="sub">Últimas 12 semanas</p>
          ${P.ui.lineChart([{ name: 'Leads', data: leadsW, color: '#7c5cff' }, { name: 'Conversões', data: convW, color: '#22c55e' }], weeks.map(w => 'S' + w))}
          <div class="legend"><span><i style="background:#7c5cff"></i>Leads</span><span><i style="background:#22c55e"></i>Conversões</span></div></div>
        <div class="card"><h3>Pipeline por estágio</h3><p class="sub">Distribuição atual dos leads</p>
          ${P.ui.donut(stages.map(st => ({ ...st, color: stageColors[st.k] })), { center: num(k.leads) })}
          <div class="legend" style="justify-content:center">${stages.map(st => `<span><i style="background:${stageColors[st.k]}"></i>${st.k} ${st.v}</span>`).join('')}</div></div>
      </div>

      <div class="grid g-3 mt">
        <div class="card span-2"><h3>Leads e fechamentos por canal</h3><p class="sub">Comparativo de aquisição</p>
          ${P.ui.barChart(byChan.map(b => ({ k: b.c.replace(' Ads', ''), v: b.n, v2: b.f })), { series2: true, w: 760, h: 230 })}
          <div class="legend"><span><i style="background:#7c5cff"></i>Leads</span><span><i style="background:#22c55e"></i>Fechados</span></div></div>
        <div class="card"><h3>Funil de vendas</h3><p class="sub">Comportamento do usuário até a compra</p>
          ${funnel.map(([l, v]) => `<div class="funnel-row"><span class="f-label">${l}</span><div class="f-bar" style="width:${Math.max(18, (v / funnel[0][1]) * 100)}%">${num(v)}</div></div>`).join('')}
          <p class="muted mt" style="font-size:.82rem">Taxa histórica de fechamento: <b>${pct(k.convHist)}</b></p></div>
      </div>

      <div class="card mt" id="sim">
        <h3>🧪 Simulador de decisão <span class="badge b-purple">what-if com o modelo</span></h3>
        <p class="sub">Teste cenários antes de investir: o modelo recalcula a projeção para os ${num(k.open)} leads abertos.</p>
        <div class="grid g-3">
          <div><label>Leads que recebem vídeo-case: <b id="sv-v">50%</b></label><input type="range" id="s-video" min="0" max="100" value="50" /></div>
          <div><label>Verba extra de mídia: <b id="sv-b">R$ 2.000</b></label><input type="range" id="s-budget" min="0" max="10000" step="500" value="2000" /></div>
          <div><label class="check" style="margin-top:22px"><input type="checkbox" id="s-recontato" checked /> Recontato em até 48h (zera a recência)</label></div>
        </div>
        <div class="grid g-4 mt" id="sim-out"></div>
      </div>

      <div class="grid g-3 mt">
        <div class="card span-2">
          <h3>Leads <small class="muted" id="lead-count"></small></h3>
          <div class="row mb">
            <input type="search" id="f-q" placeholder="Buscar nome, segmento ou ID…" value="${esc(ui.q)}" />
            <select id="f-est"><option value="">Todos os estágios</option><option value="abertos">Abertos (Novo/Qualif./Proposta)</option>${P.STAGES.map(x => `<option>${x}</option>`).join('')}</select>
            <select id="f-canal"><option value="">Todos os canais</option>${[...P.CHANNELS, 'Site Pulsar'].map(x => `<option>${x}</option>`).join('')}</select>
            <select id="f-sort"><option value="score">Ordenar: score IA</option><option value="valor">Ordenar: valor</option><option value="recente">Ordenar: mais recentes</option></select>
          </div>
          <div class="table-wrap"><table><thead><tr><th>ID</th><th>Lead</th><th>Canal</th><th>Interesse</th><th>Vídeo</th><th>Estágio</th><th>Score IA</th></tr></thead><tbody id="lead-rows"></tbody></table></div>
          <div class="flex between mt"><small class="muted" id="pg-info"></small><div class="flex"><button class="btn btn-sm" id="pg-prev">← Anterior</button><button class="btn btn-sm" id="pg-next">Próxima →</button></div></div>
        </div>
        <div class="card" id="decision"></div>
      </div>

      <div class="grid g-2 mt">
        <div class="card"><h3>Campanhas</h3><p class="sub">Métricas operacionais que alimentam o CRM</p>
          <div class="table-wrap"><table><thead><tr><th>Campanha</th><th>Rede</th><th>Invest.</th><th>Leads</th><th>CPL</th><th>ROI</th><th>Status</th></tr></thead><tbody>
          ${s.campaigns.map(c => { const roi = c.investimento ? (c.receita - c.investimento) / c.investimento : null; const st = P.audit.status(c); return `<tr class="clickable" data-camp="${c.id}"><td><b>${esc(c.nome)}</b><br><small>${esc(P.store.client(c.clienteId)?.nome || '')}</small></td><td>${P.NETWORKS[c.rede].curto} · ${c.tipo === 'pago' ? 'Pago' : 'Orgânico'}</td><td>${money(c.investimento)}</td><td>${num(c.leads)}</td><td>${c.leads && c.investimento ? money(c.investimento / c.leads) : '—'}</td><td class="${roi > 0 ? 'up' : roi < 0 ? 'down' : ''}">${roi == null ? '—' : pct(roi, 0)}</td><td><span class="badge ${c.status === 'ativa' ? 'b-green' : 'b-gray'}">${c.status === 'ativa' ? 'Ativa' : 'Pausada'}</span><br><span class="badge ${st.cls}" style="margin-top:4px">${st.label}</span></td></tr>`; }).join('')}
          </tbody></table></div></div>
        <div class="card"><h3>Clientes da agência · risco de churn</h3><p class="sub">Modelo considera NPS, chamados, último acesso e tempo de casa</p>
          <div class="table-wrap"><table><thead><tr><th>Cliente</th><th>Plano</th><th>NPS</th><th>Últ. acesso</th><th>Risco</th><th></th></tr></thead><tbody>
          ${clientsRisk.map(c => `<tr><td><b>${esc(c.nome)}</b><br><small>${esc(c.setor)} · ${c.meses} meses</small></td><td>${P.PLANS.find(p => p.id === c.plano).nome}</td><td>${c.nps}</td><td>${c.ultimoAcesso} d</td><td><div class="bar" style="width:80px"><span style="width:${Math.min(100, c.risk * 100 * 2)}%;background:${c.risk > 0.2 ? '#ef4444' : c.risk > 0.08 ? '#f59e0b' : '#22c55e'}"></span></div><small>${pct(c.risk)}</small></td><td><button class="btn btn-sm" data-retain="${c.id}">Reter</button></td></tr>`).join('')}
          </tbody></table></div></div>
      </div>

      <div class="card mt"><h3>Atividade recente</h3><ul class="timeline">${s.activity.slice(0, 8).map(a => `<li><time>${ago(a.t)}</time>${esc(a.txt)}</li>`).join('')}</ul></div>`;

      // ---- Eventos ----
      $('#f-est').value = ui.estagio; $('#f-canal').value = ui.canal; $('#f-sort').value = ui.sort;
      $('#f-q').oninput = (e) => { ui.q = e.target.value; ui.page = 0; renderLeads(); };
      $('#f-est').onchange = (e) => { ui.estagio = e.target.value; ui.page = 0; renderLeads(); };
      $('#f-canal').onchange = (e) => { ui.canal = e.target.value; ui.page = 0; renderLeads(); };
      $('#f-sort').onchange = (e) => { ui.sort = e.target.value; renderLeads(); };
      $('#pg-prev').onclick = () => { ui.page = Math.max(0, ui.page - 1); renderLeads(); };
      $('#pg-next').onclick = () => { ui.page++; renderLeads(); };
      $('#ins-filter').onclick = () => { ui.q = ''; ui.estagio = 'abertos'; ui.canal = ''; ui.page = 0; ui.special = 'consult'; $('#f-q').value = ''; $('#f-est').value = 'abertos'; renderLeads(); $('#lead-rows').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      $('#retrain').onclick = () => {
        const mt = P.model.train(s.leads); P.model.computeMean(s.leads);
        P.store.log(`Modelo preditivo re-treinado com ${mt.n} leads históricos (acurácia ${pct(mt.acc)}).`); P.store.save();
        P.ui.toast(`Modelo re-treinado: ${mt.n} amostras · acurácia ${pct(mt.acc)} · AUC ${mt.auc.toFixed(2)}`, 'success');
        this.render(app, {});
      };
      $$('[data-camp]', app).forEach(r => r.onclick = () => location.hash = '#/gestor?camp=' + r.dataset.camp);
      $$('[data-retain]', app).forEach(b => b.onclick = () => {
        const c = s.clients.find(x => x.id === b.dataset.retain);
        const r = m.churn(c);
        const acts = [];
        if (c.nps < 7) acts.push('Ligação do gerente de conta + pesquisa de satisfação');
        if (c.tickets > 2) acts.push(`Resolver ${c.tickets} chamados abertos com prioridade`);
        if (c.ultimoAcesso > 14) acts.push('Enviar relatório de resultados personalizado (último acesso há ' + c.ultimoAcesso + ' dias)');
        if (c.plano !== 'pro') acts.push('Oferecer upgrade com 1º mês de desconto');
        acts.push('Agendar reunião de performance quinzenal');
        P.ui.modal(`<h2>Plano de retenção — ${esc(c.nome)}</h2><p class="muted">Risco de churn atual: <b>${pct(r)}</b></p>
          <ol>${acts.map(a => `<li style="margin-bottom:6px">${esc(a)}</li>`).join('')}</ol>
          <div class="modal-foot"><button class="btn" data-close>Cancelar</button><button class="btn btn-primary" id="apply-ret">Aplicar plano</button></div>`, (el, close) => {
          el.querySelector('#apply-ret').onclick = () => {
            c.nps = Math.min(10, c.nps + 2); c.tickets = 0; c.ultimoAcesso = 0;
            P.store.log(`Plano de retenção aplicado a ${c.nome}: risco ${pct(r)} → ${pct(m.churn(c))}.`); P.store.save();
            P.ui.toast(`Retenção aplicada. Risco de ${esc(c.nome)}: ${pct(r)} → <b>${pct(m.churn(c))}</b>`, 'success');
            close(); this.render(app, {});
          };
        });
      });

      // Simulador
      const sim = () => {
        const fv = +$('#s-video').value / 100, budget = +$('#s-budget').value, rec = $('#s-recontato').checked;
        $('#sv-v').textContent = Math.round(fv * 100) + '%'; $('#sv-b').textContent = money(budget);
        const open = s.leads.filter(l => OPEN.includes(l.estagio));
        const base = open.reduce((a, l) => a + m.predict(l), 0);
        let proj = 0;
        open.forEach((l, i) => {
          let x = { ...l };
          if ((i % 100) / 100 < fv) x.video = Math.min(8, x.video + 2);
          if (rec) x.recencia = 0;
          proj += m.predict(x);
        });
        const paid = s.campaigns.filter(c => c.investimento > 0);
        const cpl = paid.reduce((a, c) => a + c.investimento, 0) / Math.max(1, paid.reduce((a, c) => a + c.leads, 0));
        const extraLeads = budget / Math.max(1, cpl) * 0.85; // retorno decrescente
        const extraConv = extraLeads * (base / Math.max(1, open.length));
        const ticket = s.leads.reduce((a, l) => a + l.valor, 0) / s.leads.length;
        const conv = proj + extraConv, receita = conv * ticket;
        const campConv = s.campaigns.reduce((a, c) => a + c.conversoes, 0);
        const campTicket = s.campaigns.reduce((a, c) => a + c.receita, 0) / Math.max(1, campConv);
        const roiSim = (extraConv * campTicket - budget) / Math.max(1, budget);
        $('#sim-out').innerHTML = [
          ['Conversões previstas', num(conv), `${num(base)} sem ações (+${num(conv - base)})`],
          ['Taxa projetada', pct(conv / (open.length + extraLeads)), `base ${pct(base / open.length)}`],
          ['Receita projetada', money(receita), `ticket médio ${money(ticket)}`],
          ['Leads extras com verba', num(extraLeads), budget ? `CPL médio ${money(cpl)} · ROI da verba ${pct(roiSim, 0)} (ticket campanhas ${money(campTicket)})` : 'sem verba extra']
        ].map(([l, v, d]) => `<div class="card kpi" style="background:var(--bg-2)"><div class="label">${l}</div><div class="value">${v}</div><div class="delta muted">${d}</div></div>`).join('');
      };
      ['s-video', 's-budget', 's-recontato'].forEach(id => $('#' + id).oninput = sim);
      sim();

      function filtered() {
        const q = ui.q.trim().toLowerCase();
        let arr = s.leads.filter(l =>
          (!ui.estagio || (ui.estagio === 'abertos' ? OPEN.includes(l.estagio) : l.estagio === ui.estagio)) &&
          (!ui.canal || l.canal === ui.canal) &&
          (!q || (l.nome + ' ' + l.segmento + ' ' + l.id + ' ' + l.servico).toLowerCase().includes(q)) &&
          (ui.special !== 'consult' || (l.video > 3 && l.servico === 'Consultoria de Tráfego')));
        const sc = (l) => m.predict(l);
        if (ui.sort === 'score') arr = arr.map(l => [l, sc(l)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
        if (ui.sort === 'valor') arr = [...arr].sort((a, b) => b.valor - a.valor);
        if (ui.sort === 'recente') arr = [...arr].sort((a, b) => b.semana - a.semana || a.recencia - b.recencia);
        return arr;
      }
      function renderLeads() {
        const arr = filtered();
        const pages = Math.max(1, Math.ceil(arr.length / PAGE));
        ui.page = Math.min(ui.page, pages - 1);
        const slice = arr.slice(ui.page * PAGE, ui.page * PAGE + PAGE);
        if (!ui.sel || !s.leads.find(l => l.id === ui.sel)) ui.sel = slice[0]?.id || null;
        $('#lead-count').textContent = `${num(arr.length)} encontrados${ui.special === 'consult' ? ' · filtro do insight IA' : ''}`;
        $('#lead-rows').innerHTML = slice.map(l => {
          const p = m.predict(l);
          return `<tr class="clickable ${l.id === ui.sel ? 'sel' : ''}" data-lead="${l.id}"><td><small>${l.id}</small></td><td><b>${esc(l.nome)}</b><br><small>${esc(l.segmento)}</small></td><td>${esc(l.canal)}</td><td>${esc(l.servico)}</td><td>${l.video}x</td><td>${stageBadge(l.estagio)}</td>
          <td><div class="flex" style="flex-wrap:nowrap"><div class="bar" style="width:60px"><span style="width:${p * 100}%;background:${p >= .65 ? '#22c55e' : p >= .35 ? '#f59e0b' : '#ef4444'}"></span></div><b>${Math.round(p * 100)}</b></div></td></tr>`;
        }).join('') || `<tr><td colspan="7"><div class="empty">Nenhum lead com esses filtros.</div></td></tr>`;
        $('#pg-info').textContent = `Página ${ui.page + 1} de ${pages}`;
        $('#pg-prev').disabled = ui.page === 0; $('#pg-next').disabled = ui.page >= pages - 1;
        $$('[data-lead]').forEach(r => r.onclick = () => { ui.sel = r.dataset.lead; renderLeads(); if (innerWidth < 900) $('#decision').scrollIntoView({ behavior: 'smooth' }); });
        renderDecision();
      }
      $('#f-q').addEventListener('input', () => { ui.special = null; });
      $('#f-est').addEventListener('change', () => { ui.special = null; });

      function renderDecision() {
        const box = $('#decision');
        const l = s.leads.find(x => x.id === ui.sel);
        if (!l) { box.innerHTML = '<div class="empty">Selecione um lead para ver a análise.</div>'; return; }
        const p = m.predict(l), a = m.action(p, l), pAfter = m.predict(withAction(l));
        const ex = m.explain(l).sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
        box.innerHTML = `
          <h3>Fluxo de decisão IA <small class="muted">${l.id}</small></h3>
          <div class="flex" style="flex-wrap:nowrap;align-items:center">${P.ui.gauge(p, 'prob. conversão')}
            <div><b style="font-size:1.05rem">${esc(l.nome)}</b><br><small>${esc(l.segmento)} · ${esc(l.canal)}</small><br>${stageBadge(l.estagio)}<br><small>Valor potencial: <b>${money(l.valor)}</b></small></div></div>
          <div class="divider"></div>
          <b style="font-size:.85rem">Por que este score?</b>
          <div class="mt-s">${ex.slice(0, 4).map(e => contribBar(e.nome, e.v, 1.5)).join('')}</div>
          <div class="divider"></div>
          <span class="badge ${a.cor}">Próxima melhor ação</span>
          <p style="margin:8px 0 4px"><b>${a.t}</b></p><p class="muted" style="font-size:.85rem">${a.d}</p>
          ${OPEN.includes(l.estagio) ? `<p style="font-size:.85rem">Com vídeo-case + recontato: <b class="up">${Math.round(p * 100)}% → ${Math.round(pAfter * 100)}%</b></p>` : ''}
          <div class="flex mt-s">
            ${OPEN.includes(l.estagio) ? `<button class="btn btn-sm btn-primary" id="d-apply">Aplicar ação</button><button class="btn btn-sm btn-green" id="d-adv">Avançar → ${NEXT[l.estagio]}</button><button class="btn btn-sm" id="d-lost">Perdido</button>` : ''}
            <a class="btn btn-sm" href="#/copy?produto=${encodeURIComponent(l.servico)}&publico=${encodeURIComponent(l.segmento + 's de Teresina')}&objetivo=conversao&gatilhos=${p >= .65 ? 'urgencia,garantia' : 'prova,autoridade'}">✍️ Copy p/ perfil</a>
          </div>
          ${l.historico && l.historico.length ? `<div class="divider"></div><b style="font-size:.85rem">Histórico</b><ul class="timeline mt-s">${l.historico.slice(-4).reverse().map(h => `<li><time>${dt(h.t)}</time>${esc(h.txt)}</li>`).join('')}</ul>` : ''}`;
        const push = (txt) => { l.historico = l.historico || []; l.historico.push({ t: Date.now(), txt }); };
        const apply = $('#d-apply', box), adv = $('#d-adv', box), lost = $('#d-lost', box);
        if (apply) apply.onclick = () => {
          const before = p; l.video = Math.min(8, l.video + 2); l.recencia = 0; l.emails += 1;
          push(`Ação IA aplicada: "${a.t}" (score ${Math.round(before * 100)} → ${Math.round(m.predict(l) * 100)}).`);
          P.store.log(`Ação "${a.t}" aplicada ao lead ${l.nome}.`); P.store.save();
          P.ui.toast(`Ação aplicada a <b>${esc(l.nome)}</b>. Novo score: <b>${Math.round(m.predict(l) * 100)}</b>`, 'success'); renderLeads();
        };
        if (adv) adv.onclick = () => {
          const from = l.estagio; l.estagio = NEXT[from]; push(`Estágio: ${from} → ${l.estagio}.`);
          P.store.log(`Lead ${l.nome} avançou para ${l.estagio}.`); P.store.save();
          P.ui.toast(l.estagio === 'Fechado' ? `🎉 Venda fechada com <b>${esc(l.nome)}</b> (${money(l.valor)})!` : `Lead movido para <b>${l.estagio}</b>.`, 'success'); renderLeads();
        };
        if (lost) lost.onclick = () => { push(`Marcado como perdido (estava em ${l.estagio}).`); l.estagio = 'Perdido'; P.store.save(); P.ui.toast('Lead marcado como perdido.', 'warn'); renderLeads(); };
      }
      renderLeads();
    }
  };

  function kpi(label, value, desc, delta, cls) {
    return `<div class="card kpi"><div class="label">${label}</div><div class="value">${value}</div><div class="muted" style="font-size:.82rem">${desc}</div><div class="delta ${cls} mt-s">${delta}</div></div>`;
  }
  function stageBadge(st) {
    const c = { Novo: 'b-blue', Qualificado: 'b-purple', Proposta: 'b-amber', Fechado: 'b-green', Perdido: 'b-red' }[st];
    return `<span class="badge ${c}">${st}</span>`;
  }
  function contribBar(name, v, scale) {
    const w = Math.min(50, (Math.abs(v) / scale) * 50);
    const pos = v >= 0;
    return `<div class="contrib"><span class="c-name">${esc(name)}</span><div class="c-track"><span class="mid"></span><span style="${pos ? 'left:50%' : `left:${50 - w}%`};width:${w}%;background:${pos ? '#22c55e' : '#ef4444'}"></span></div><small style="width:40px;text-align:right">${pos ? '+' : ''}${v.toFixed(2).replace('.', ',')}</small></div>`;
  }
})();
