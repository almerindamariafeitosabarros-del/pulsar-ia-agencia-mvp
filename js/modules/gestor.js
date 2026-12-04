/* Módulo 5 — Gestor de campanhas: orgânico e pago, credenciais das redes e gerenciador de Ads */
(function () {
  const { esc, $, $$, num, money, pct, ago } = P.ui;
  let filter = 'todos', ticker = null;
  const SENSITIVE = ['Condição de saúde', 'Religião', 'Orientação sexual', 'Origem racial ou étnica', 'Opinião política', 'Filiação sindical'];

  P.views.gestor = {
    leave() { clearInterval(ticker); },
    render(app, params) {
      const s = P.store.s;
      const sess = P.store.session();
      const list = s.campaigns.filter(c => filter === 'todos' || c.tipo === filter).sort((a, b) => (b.status === 'ativa') - (a.status === 'ativa') || b.criadoEm - a.criadoEm);
      const ativas = s.campaigns.filter(c => c.status === 'ativa');
      const invDia = ativas.filter(c => c.tipo === 'pago').reduce((a, c) => a + c.orcamentoDia, 0);

      app.innerHTML = `
      <div class="page-head">
        <div><div class="eyebrow">Módulo 5 · Gestor de Ads</div><h1>Campanhas e tráfego</h1>
        <p>Orquestre a publicação orgânica e os anúncios pagos com controle visual multicanal. Uma campanha só pode ser ativada com <b>conta conectada</b> e <b>parecer favorável + aceite</b> da Auditoria.</p></div>
        <button class="btn btn-primary" id="g-new">＋ Nova campanha</button>
      </div>

      <div class="grid g-4">
        <div class="card kpi"><div class="label">No ar agora</div><div class="value">${ativas.length}</div><div class="muted" style="font-size:.82rem">${ativas.filter(c => c.tipo === 'pago').length} pagas · ${ativas.filter(c => c.tipo === 'organico').length} orgânicas</div></div>
        <div class="card kpi"><div class="label">Verba diária ativa</div><div class="value">${money(invDia)}</div><div class="muted" style="font-size:.82rem">soma dos orçamentos/dia</div></div>
        <div class="card kpi"><div class="label">Impressões totais</div><div class="value" id="g-imp">${num(s.campaigns.reduce((a, c) => a + c.impressoes, 0))}</div><div class="muted" style="font-size:.82rem"><span class="dot pulse up"></span> atualizando em tempo real</div></div>
        <div class="card kpi"><div class="label">Contas conectadas</div><div class="value">${Object.values(s.networks).filter(n => n.conectado).length}/4</div><div class="muted" style="font-size:.82rem">Meta · Google · TikTok · LinkedIn</div></div>
      </div>

      <div class="card mt">
        <h3>🔐 Credenciais das redes</h3><p class="sub">Conecte as contas de anúncio (OAuth simulado). Tokens não são armazenados — apenas o ID mascarado da conta.</p>
        <div class="grid g-4">${Object.entries(P.NETWORKS).map(([k, n]) => {
          const st = s.networks[k];
          return `<div class="net"><div class="n-logo" style="background:${n.cor}">${n.sigla}</div><div class="n-info"><b>${n.curto}</b>${st.conectado ? `<span class="badge b-green"><span class="dot"></span> Conectado</span><br><small>${esc(st.conta)} · ${ago(st.desde)}</small>` : '<span class="badge b-gray">Desconectado</span>'}</div>
            <button class="btn btn-sm ${st.conectado ? 'btn-ghost' : 'btn-primary'}" data-net="${k}">${st.conectado ? 'Desconectar' : 'Conectar'}</button></div>`;
        }).join('')}</div>
      </div>

      <div class="flex between mt mb">
        <div class="seg" id="g-filter"><button data-v="todos" class="${filter === 'todos' ? 'on' : ''}">Todas</button><button data-v="organico" class="${filter === 'organico' ? 'on' : ''}">🌱 Orgânico</button><button data-v="pago" class="${filter === 'pago' ? 'on' : ''}">💳 Pago (Ads)</button></div>
        <small class="muted">${list.length} campanha(s)</small>
      </div>
      <div class="grid g-2" id="g-list">${list.map(card).join('') || '<div class="empty span-2">Nenhuma campanha neste filtro.</div>'}</div>`;

      P.ui.bindChips(app);
      $('#g-filter').addEventListener('change', () => { filter = P.ui.chipVal($('#g-filter')); this.render(app, {}); });
      $('#g-new').onclick = () => openForm(null, { tipo: filter === 'todos' ? 'pago' : filter });
      $$('[data-net]').forEach(b => b.onclick = () => network(b.dataset.net));
      $$('[data-toggle]').forEach(inp => inp.onchange = () => toggle(inp));
      $$('[data-edit]').forEach(b => b.onclick = () => openForm(P.store.campaign(b.dataset.edit)));
      $$('[data-del]').forEach(b => b.onclick = () => {
        const c = P.store.campaign(b.dataset.del);
        P.ui.modal(`<h2>Excluir campanha?</h2><p class="muted">"${esc(c.nome)}" será removida do gerenciador.</p><div class="modal-foot"><button class="btn" data-close>Cancelar</button><button class="btn btn-red" id="cf-del">Excluir</button></div>`, (el, close) => {
          el.querySelector('#cf-del').onclick = () => { s.campaigns = s.campaigns.filter(x => x !== c); P.store.log(`Campanha "${c.nome}" excluída.`); P.store.save(); close(); this.render(app, {}); };
        });
      });

      if (params.novo) {
        const cp = params.copy ? P.store.copy(params.copy) : null;
        const cr = params.criativo ? P.store.creative(params.criativo) : null;
        history.replaceState(null, '', '#/gestor');
        openForm(null, { copy: cp, creative: cr, tipo: cp && cp.tipo !== 'anuncio' ? 'organico' : 'pago' });
      }
      if (params.camp) { const el = document.getElementById('camp-' + params.camp); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.style.outline = '2px solid var(--primary)'; } }

      // Simulação de veiculação ao vivo
      clearInterval(ticker);
      ticker = setInterval(() => {
        let changed = false;
        s.campaigns.filter(c => c.status === 'ativa').forEach(c => {
          const imp = Math.round((c.tipo === 'pago' ? c.orcamentoDia : 15) * (0.6 + Math.random()));
          const cl = Math.random() < 0.5 ? Math.round(imp * (0.015 + Math.random() * 0.02)) : 0;
          const ld = Math.random() < 0.12 ? 1 : 0;
          c.impressoes += imp; c.cliques += cl; c.leads += ld;
          if (c.tipo === 'pago') c.investimento = +(c.investimento + c.orcamentoDia / 2880).toFixed(2);
          if (ld && Math.random() < 0.25) { c.conversoes++; c.receita += 300; }
          const el = document.getElementById('camp-' + c.id);
          if (el) {
            el.querySelector('[data-m=imp]').textContent = num(c.impressoes);
            el.querySelector('[data-m=cli]').textContent = num(c.cliques);
            el.querySelector('[data-m=ctr]').textContent = pct(c.cliques / Math.max(1, c.impressoes), 2);
            el.querySelector('[data-m=lead]').textContent = num(c.leads);
          }
          changed = true;
        });
        const gi = document.getElementById('g-imp'); if (gi) gi.textContent = num(s.campaigns.reduce((a, c) => a + c.impressoes, 0));
        if (changed) P.store.save();
      }, 2000);

      // ---------- helpers ----------
      const self = this;
      function card(c) {
        const st = P.audit.status(c), n = P.NETWORKS[c.rede], on = c.status === 'ativa';
        const cr = c.criativoId ? P.store.creative(c.criativoId) : null;
        return `<div class="card camp-card ${on ? 'is-on' : ''}" id="camp-${c.id}">
          <div class="camp-top">
            <div class="flex" style="flex-wrap:nowrap;align-items:flex-start">${cr && cr.thumb ? `<img src="${cr.thumb}" alt="" style="width:52px;height:52px;border-radius:10px;object-fit:cover">` : `<div class="n-logo" style="width:44px;height:44px;border-radius:10px;display:grid;place-items:center;background:${n.cor};color:#fff;font-weight:900;flex-shrink:0">${n.sigla}</div>`}
              <div><b>${esc(c.nome)}</b><br><small>${esc(P.store.client(c.clienteId)?.nome || '')} · ${n.curto} · ${({ trafego: 'Tráfego', conversao: 'Conversão', engajamento: 'Engajamento' })[c.objetivo]}</small></div></div>
            <div class="right"><span class="badge ${c.tipo === 'pago' ? 'b-purple' : 'b-blue'}">${c.tipo === 'pago' ? '💳 Pago' : '🌱 Orgânico'}</span><br><a href="#/auditoria?camp=${c.id}" class="badge ${st.cls}" style="margin-top:6px">${st.k === 'liberada' ? '🟢' : st.k === 'desfavoravel' ? '🔴' : '🟡'} ${st.label}</a></div>
          </div>
          <p class="muted" style="font-size:.85rem;margin:0">${esc(c.texto.slice(0, 140))}${c.texto.length > 140 ? '…' : ''}</p>
          <div class="camp-metrics">
            <div><b data-m="imp">${num(c.impressoes)}</b><small class="muted">impressões</small></div>
            <div><b data-m="cli">${num(c.cliques)}</b><small class="muted">cliques</small></div>
            <div><b data-m="ctr">${pct(c.cliques / Math.max(1, c.impressoes), 2)}</b><small class="muted">CTR</small></div>
            <div><b data-m="lead">${num(c.leads)}</b><small class="muted">leads</small></div>
          </div>
          <div class="camp-foot">
            <small class="muted">${c.tipo === 'pago' ? `${money(c.orcamentoDia)}/dia · ${c.dias} dias · investido ${money(c.investimento)}` : `Publicação ${c.agendamento ? 'agendada p/ ' + esc(c.agendamento.replace('T', ' ')) : 'contínua'} · ${c.dias} dias`}</small>
            <div class="flex">
              <button class="btn btn-sm btn-ghost" data-edit="${c.id}">Editar</button>
              <a class="btn btn-sm btn-ghost" href="#/auditoria?camp=${c.id}">Auditar</a>
              <button class="btn btn-sm btn-ghost" data-del="${c.id}" title="Excluir">🗑</button>
              <label class="activate"><span style="color:${on ? 'var(--green)' : 'var(--muted)'}">${on ? (c.tipo === 'pago' ? 'Veiculando' : 'Publicado') : 'Ativar'}</span><span class="switch"><input type="checkbox" data-toggle="${c.id}" ${on ? 'checked' : ''} aria-label="Ativar campanha"><span class="slider"></span></span></label>
            </div>
          </div>
        </div>`;
      }

      function toggle(inp) {
        const c = P.store.campaign(inp.dataset.toggle);
        if (!inp.checked) {
          c.status = 'pausada'; P.store.log(`Campanha "${c.nome}" pausada.`); P.store.save();
          P.ui.toast(`⏸ "${esc(c.nome)}" pausada.`, 'warn'); return self.render(app, {});
        }
        const block = (msg, link) => {
          inp.checked = false;
          P.ui.modal(`<h2>🚫 Ativação bloqueada</h2><p>${msg}</p><div class="modal-foot"><button class="btn" data-close>Fechar</button>${link || ''}</div>`);
        };
        if (sess.papel !== 'operador') return block('Somente <b>operadores</b> da agência podem ativar campanhas. O perfil cliente tem acesso de visualização.');
        if (!s.networks[c.rede].conectado) return block(`A conta <b>${P.NETWORKS[c.rede].nome}</b> não está conectada. Conecte a credencial da rede antes de veicular.`);
        const st = P.audit.status(c);
        if (st.k !== 'liberada') {
          const why = { pendente: 'A campanha ainda <b>não passou pela Auditoria de conformidade</b>.', desatualizada: 'A campanha foi alterada depois da última auditoria — é preciso <b>auditar novamente</b>.', desfavoravel: 'A auditoria emitiu <b>parecer DESFAVORÁVEL (selo vermelho)</b>. O tráfego está bloqueado até a readequação.', 'sem-aceite': 'Parecer favorável, mas falta o <b>registro de aceite</b> dos termos de responsabilidade do operador.' }[st.k];
          return block(why, `<a class="btn btn-primary" href="#/auditoria?camp=${c.id}" data-close>Ir para a Auditoria →</a>`);
        }
        c.status = 'ativa';
        if (c.tipo === 'pago' && !c.inicio) c.inicio = new Date().toISOString().slice(0, 10);
        P.store.log(`Campanha "${c.nome}" ATIVADA em ${P.NETWORKS[c.rede].curto} (${c.tipo}).`); P.store.save();
        P.ui.toast(`🚀 <b>${esc(c.nome)}</b> está no ar em ${P.NETWORKS[c.rede].curto}! ${c.tipo === 'pago' ? 'Veiculação iniciada.' : 'Publicação confirmada.'}`, 'success');
        self.render(app, {});
      }

      function network(k) {
        const st = s.networks[k], n = P.NETWORKS[k];
        if (st.conectado) {
          s.networks[k] = { conectado: false };
          s.campaigns.filter(c => c.rede === k && c.status === 'ativa').forEach(c => { c.status = 'pausada'; });
          P.store.log(`Conta ${n.curto} desconectada — campanhas da rede pausadas.`); P.store.save();
          P.ui.toast(`${n.curto} desconectado. Campanhas dessa rede foram pausadas.`, 'warn');
          return self.render(app, {});
        }
        if (sess.papel !== 'operador') return P.ui.toast('Somente operadores podem conectar contas.', 'error');
        P.ui.modal(`<div class="flex"><div class="n-logo" style="width:44px;height:44px;border-radius:10px;display:grid;place-items:center;background:${n.cor};color:#fff;font-weight:900">${n.sigla}</div><div><h2 style="margin:0">Conectar ${n.nome}</h2><small class="muted">Autorização OAuth 2.0 (simulada)</small></div></div>
          <form id="net-form" class="mt">
            <div class="field"><label>ID da conta de anúncios</label><input type="text" id="nf-id" required placeholder="${k === 'meta' ? 'act_123456789' : k === 'google' ? '123-456-7890' : 'ID da conta'}" /></div>
            <div class="field"><label>Token de acesso</label><input type="password" id="nf-tok" required placeholder="••••••••••••" /><small class="muted">Usado só para validar a conexão nesta demo e descartado em seguida.</small></div>
            <label class="check"><input type="checkbox" checked disabled> Gerenciar anúncios e campanhas</label>
            <label class="check"><input type="checkbox" checked disabled> Ler métricas de desempenho</label>
            <label class="check"><input type="checkbox" id="nf-ok" required> Declaro ser administrador desta conta e autorizo a Pulsar IA a operá-la.</label>
            <div class="modal-foot"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-primary" type="submit">Autorizar</button></div>
          </form>`, (el, close) => {
          el.querySelector('#net-form').onsubmit = (e) => {
            e.preventDefault();
            const id = el.querySelector('#nf-id').value.trim();
            const masked = id.length > 6 ? id.slice(0, 4) + '•••' + id.slice(-4) : id + '•••';
            s.networks[k] = { conectado: true, conta: masked, desde: Date.now() };
            P.store.log(`Conta ${n.curto} conectada (${masked}).`); P.store.save();
            close(); P.ui.toast(`✅ ${n.curto} conectado com sucesso.`, 'success'); self.render(app, {});
          };
        });
      }

      function openForm(c, pre = {}) {
        const isNew = !c;
        const cp = pre.copy, cr = pre.creative;
        c = c || {
          nome: cp ? cp.titulo.slice(0, 50) : '', clienteId: cp?.clienteId || cr?.clienteId || s.clients[0].id, rede: 'meta', tipo: pre.tipo || 'pago',
          objetivo: cp?.objetivo || 'conversao', orcamentoDia: 40, dias: 15, texto: cp ? cp.texto : '', criativoId: cr?.id || null, copyId: cp?.id || null,
          publico: { idadeMin: 25, idadeMax: 55, interesses: [], sensiveis: [], geo: 'Teresina - PI', raioKm: 10, freq: 3 },
          lgpd: { consentimento: true, optout: true, retencaoMeses: 12, finalidade: 'Contato comercial sobre o serviço anunciado' }, parceria: false
        };
        P.ui.modal(`<h2>${isNew ? 'Nova campanha' : 'Editar campanha'}</h2>
          <form id="cf">
            <div class="row"><div class="field" style="flex:2"><label>Nome da campanha</label><input type="text" id="cf-nome" required value="${esc(c.nome)}"></div>
              <div class="field"><label>Cliente</label><select id="cf-cli">${s.clients.map(x => `<option value="${x.id}" ${x.id === c.clienteId ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></div></div>
            <div class="row">
              <div class="field"><label>Tipo de tráfego</label><div class="seg" id="cf-tipo"><button type="button" data-v="organico" class="${c.tipo === 'organico' ? 'on' : ''}">🌱 Orgânico</button><button type="button" data-v="pago" class="${c.tipo === 'pago' ? 'on' : ''}">💳 Pago</button></div></div>
              <div class="field"><label>Rede</label><select id="cf-rede">${Object.entries(P.NETWORKS).map(([k, n]) => `<option value="${k}" ${k === c.rede ? 'selected' : ''}>${n.curto}${s.networks[k].conectado ? '' : ' (desconectada)'}</option>`).join('')}</select></div>
              <div class="field"><label>Objetivo</label><select id="cf-obj"><option value="trafego">Tráfego</option><option value="conversao">Conversão</option><option value="engajamento">Engajamento</option></select></div>
            </div>
            <div class="field"><label>Texto / copy ${s.copies.length ? `<select id="cf-copy" style="width:auto;display:inline-block;padding:4px 8px;margin-left:8px"><option value="">importar da biblioteca…</option>${s.copies.map(x => `<option value="${x.id}">${esc(x.titulo.slice(0, 40))}</option>`).join('')}</select>` : ''}</label><textarea id="cf-texto" rows="4" required>${esc(c.texto)}</textarea></div>
            <div class="row">
              <div class="field"><label>Criativo (Módulo 4)</label><select id="cf-cr"><option value="">— sem criativo —</option>${s.creatives.map(x => `<option value="${x.id}" ${x.id === c.criativoId ? 'selected' : ''}>${x.tipo === 'video' ? '🎬' : '🖼️'} ${x.formato} · ${esc(x.head.slice(0, 30))}</option>`).join('')}</select></div>
              <div class="field pago-only"><label>Orçamento/dia (R$)</label><input type="number" id="cf-orc" min="5" value="${c.orcamentoDia || 40}"></div>
              <div class="field"><label>Duração (dias)</label><input type="number" id="cf-dias" min="1" value="${c.dias}"></div>
              <div class="field org-only"><label>Agendar publicação</label><input type="datetime-local" id="cf-ag" value="${c.agendamento || ''}" style="width:100%;padding:9px;border-radius:10px;border:1px solid var(--line);background:var(--bg-2);color:var(--text)"></div>
            </div>
            <div class="divider"></div><b style="font-size:.9rem">🎯 Público e segmentação</b>
            <div class="row mt-s">
              <div class="field"><label>Idade mín.</label><input type="number" id="cf-imin" min="0" max="99" value="${c.publico.idadeMin}"></div>
              <div class="field"><label>Idade máx.</label><input type="number" id="cf-imax" min="0" max="99" value="${c.publico.idadeMax}"></div>
              <div class="field"><label>Raio (km)</label><input type="number" id="cf-raio" step="0.1" min="0" value="${c.publico.raioKm}"></div>
              <div class="field"><label>Frequência máx./semana</label><input type="number" id="cf-freq" min="1" value="${c.publico.freq}"></div>
            </div>
            <div class="row"><div class="field"><label>Localização</label><input type="text" id="cf-geo" value="${esc(c.publico.geo)}"></div><div class="field"><label>Interesses (separe por vírgula)</label><input type="text" id="cf-int" value="${esc(c.publico.interesses.join(', '))}"></div></div>
            <div class="field"><label>Segmentação por dados sensíveis (LGPD art. 11)</label><div class="chips" data-multi id="cf-sens">${SENSITIVE.map(x => `<span class="chip ${c.publico.sensiveis.includes(x) ? 'on' : ''}" data-v="${x}">${x}</span>`).join('')}</div></div>
            <div class="divider"></div><b style="font-size:.9rem">🛡️ Dados e privacidade</b>
            <div class="mt-s">
              <label class="check"><input type="checkbox" id="cf-cons" ${c.lgpd.consentimento ? 'checked' : ''}> Formulário de leads coleta consentimento LGPD</label>
              <label class="check"><input type="checkbox" id="cf-opt" ${c.lgpd.optout ? 'checked' : ''}> Mensagens têm opção de descadastro (opt-out)</label>
              <label class="check org-only"><input type="checkbox" id="cf-parc" ${c.parceria ? 'checked' : ''}> Post em parceria paga com influenciador</label>
            </div>
            <div class="row"><div class="field" style="flex:2"><label>Finalidade do tratamento de dados</label><input type="text" id="cf-fin" value="${esc(c.lgpd.finalidade)}"></div><div class="field"><label>Retenção (meses)</label><input type="number" id="cf-ret" min="1" value="${c.lgpd.retencaoMeses}"></div></div>
            <div class="modal-foot"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${isNew ? 'Criar e enviar para auditoria' : 'Salvar alterações'}</button></div>
          </form>`, (el, close) => {
          el.style.maxWidth = '820px';
          P.ui.bindChips(el);
          el.querySelector('#cf-obj').value = c.objetivo;
          const syncTipo = () => { const t = P.ui.chipVal(el.querySelector('#cf-tipo')); $$('.pago-only', el).forEach(x => x.classList.toggle('hidden', t !== 'pago')); $$('.org-only', el).forEach(x => x.classList.toggle('hidden', t !== 'organico')); };
          el.querySelector('#cf-tipo').addEventListener('change', syncTipo); syncTipo();
          const imp = el.querySelector('#cf-copy');
          if (imp) imp.onchange = () => { const x = P.store.copy(imp.value); if (x) { el.querySelector('#cf-texto').value = x.texto; c.copyId = x.id; if (!el.querySelector('#cf-nome').value) el.querySelector('#cf-nome').value = x.titulo.slice(0, 50); } };
          el.querySelector('#cf').onsubmit = (e) => {
            e.preventDefault();
            const v = (id) => el.querySelector('#' + id).value;
            const data = {
              nome: v('cf-nome').trim(), clienteId: v('cf-cli'), tipo: P.ui.chipVal(el.querySelector('#cf-tipo')), rede: v('cf-rede'), objetivo: v('cf-obj'),
              texto: v('cf-texto').trim(), criativoId: v('cf-cr') || null, orcamentoDia: +v('cf-orc') || 0, dias: +v('cf-dias') || 1, agendamento: v('cf-ag') || null,
              publico: { idadeMin: +v('cf-imin'), idadeMax: +v('cf-imax'), raioKm: +v('cf-raio'), freq: +v('cf-freq'), geo: v('cf-geo'), interesses: v('cf-int').split(',').map(x => x.trim()).filter(Boolean), sensiveis: P.ui.chipVals(el.querySelector('#cf-sens')) },
              lgpd: { consentimento: el.querySelector('#cf-cons').checked, optout: el.querySelector('#cf-opt').checked, finalidade: v('cf-fin').trim(), retencaoMeses: +v('cf-ret') },
              parceria: el.querySelector('#cf-parc').checked
            };
            if (data.tipo === 'organico') data.orcamentoDia = 0;
            if (isNew) {
              const nc = { id: P.store.uid('CP'), ...data, copyId: c.copyId, investimento: 0, impressoes: 0, cliques: 0, leads: 0, conversoes: 0, receita: 0, status: 'pausada', criadoEm: Date.now() };
              s.campaigns.push(nc); P.store.log(`Campanha "${nc.nome}" criada (${nc.tipo}, ${P.NETWORKS[nc.rede].curto}).`); P.store.save();
              close(); P.ui.toast('Campanha criada! Agora ela precisa passar pela Auditoria.', 'success');
              location.hash = '#/auditoria?camp=' + nc.id;
            } else {
              const before = P.audit.signature(c);
              Object.assign(c, data);
              let msg = 'Campanha atualizada.';
              if (P.audit.signature(c) !== before && c.status === 'ativa') { c.status = 'pausada'; msg = 'Conteúdo alterado: campanha <b>pausada</b> até nova auditoria.'; }
              P.store.log(`Campanha "${c.nome}" editada.`); P.store.save();
              close(); P.ui.toast(msg, 'warn'); self.render(app, {});
            }
          };
        });
      }
    }
  };
})();
