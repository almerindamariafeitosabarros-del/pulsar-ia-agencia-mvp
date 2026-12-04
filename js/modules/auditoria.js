/* Módulo 6 — Auditoria de conformidade legal e ética digital */
(function () {
  const { esc, $, $$, dt, pct } = P.ui;
  let selected = null;

  const FIXES = [
    [/(sabemos|vimos|notamos) que voc[eê] est[aá] insatisfeit[ao] com suas manchas\.?/gi, 'Quer cuidar da sua pele com segurança?'],
    [/(sabemos|vimos|notamos) que voc[eê][^.!?]*[.!?]?/gi, 'Que tal dar o próximo passo?'],
    [/resultado 100% garantido|100% garantido|resultado garantido|garantia de resultado/gi, 'Resultados variam de pessoa para pessoa'],
    [/sem nenhum risco|sem riscos?/gi, 'com acompanhamento profissional'],
    [/em uma única sessão|única sessão/gi, 'com plano de sessões personalizado'],
    [/ei,? crian[çc]a!?/gi, 'Pais e responsáveis:'],
    [/pe[çc]a (para|pros|aos) seus pais (te )?matricularem agora/gi, 'matriculem seus filhos'],
    [/pe[çc]a (para|pros|aos) seus pais/gi, 'converse com sua família'],
    [/ganhe um brinquedo exclusivo/gi, 'ganhe o material didático incluso'],
    [/s[oó] hoje!?|somente hoje!?|acaba hoje!?|[uú]ltima chance!?/gi, 'Condição válida até 15/12.'],
    [/\bcura(r)?\b/gi, 'tratamento'],
    [/\bmilagr(e|oso)\b/gi, 'eficaz']
  ];

  P.views.auditoria = {
    render(app, params) {
      const s = P.store.s, sess = P.store.session();
      if (params.camp) selected = params.camp;
      if (!selected || !P.store.campaign(selected)) selected = s.campaigns[0]?.id;
      const c = P.store.campaign(selected);
      const st = c ? P.audit.status(c) : null;
      const counts = { ok: 0, bad: 0, pend: 0 };
      s.campaigns.forEach(x => { const k = P.audit.status(x).k; if (k === 'liberada') counts.ok++; else if (k === 'desfavoravel') counts.bad++; else counts.pend++; });

      app.innerHTML = `
      <div class="page-head">
        <div><div class="eyebrow">Módulo 6 · Auditoria</div><h1>Ética e compliance</h1>
        <p>Varredura automática de cada campanha contra a <b>LGPD</b>, o <b>ECA Digital</b>, normas contra práticas abusivas (stalking, invasão de privacidade, publicidade enganosa) e as diretrizes das plataformas — com parecer, alertas e registro de aceite antes de ir ao ar.</p></div>
      </div>

      <div class="grid g-4">
        <div class="card kpi"><div class="label">Liberadas</div><div class="value up">${counts.ok}</div><div class="muted" style="font-size:.82rem">selo verde + aceite</div></div>
        <div class="card kpi"><div class="label">Bloqueadas</div><div class="value down">${counts.bad}</div><div class="muted" style="font-size:.82rem">selo vermelho</div></div>
        <div class="card kpi"><div class="label">Pendentes</div><div class="value" style="color:var(--amber)">${counts.pend}</div><div class="muted" style="font-size:.82rem">sem auditoria, desatualizadas ou sem aceite</div></div>
        <div class="card kpi"><div class="label">Regras ativas</div><div class="value">${P.audit.RULES.length}</div><div class="muted" style="font-size:.82rem">LGPD · ECA · CDC · anti-stalking · plataformas</div></div>
      </div>

      <div class="grid g-3 mt" style="align-items:start">
        <div class="card">
          <h3>Campanhas</h3><p class="sub">Selecione para auditar</p>
          ${s.campaigns.map(x => { const t = P.audit.status(x); return `<div class="rule ${x.id === selected ? 'ok' : ''}" style="cursor:pointer;${x.id === selected ? 'border-color:var(--primary)' : ''}" data-sel="${x.id}"><div class="r-body"><b>${esc(x.nome)}</b><br><small class="muted">${P.NETWORKS[x.rede].curto} · ${x.tipo === 'pago' ? 'Pago' : 'Orgânico'}</small><br><span class="badge ${t.cls} mt-s">${t.label}</span></div></div>`; }).join('')}
          <div class="divider"></div>
          <h3>Leis e diretrizes verificadas</h3>
          <ul style="padding-left:18px;font-size:.82rem;color:var(--muted);margin:0">
            <li><b>LGPD</b> (Lei 13.709/2018): base legal, dados sensíveis, finalidade, retenção, direitos do titular.</li>
            <li><b>ECA Digital</b> (Lei 15.211/2025) e ECA: proteção de crianças e adolescentes; vedação de perfilamento publicitário.</li>
            <li><b>CONANDA 163/2014</b>: publicidade abusiva dirigida à criança.</li>
            <li><b>CDC</b> arts. 37 e 39: publicidade enganosa/abusiva e práticas abusivas.</li>
            <li><b>Lei 14.132/2021</b> (art. 147-A CP): perseguição/stalking — geolocalização e frequência.</li>
            <li><b>CONAR</b> e políticas de anúncios Meta, Google, TikTok e LinkedIn.</li>
          </ul>
          <p class="muted mt" style="font-size:.75rem">Ferramenta educacional de apoio à decisão — não substitui parecer jurídico.</p>
        </div>

        <div class="span-2">
          ${c ? `
          <div class="card">
            <div class="flex between"><div><h3 style="margin:0">${esc(c.nome)}</h3><small class="muted">${esc(P.store.client(c.clienteId)?.nome || '')} · ${P.NETWORKS[c.rede].nome} · ${c.tipo === 'pago' ? 'Pago' : 'Orgânico'} · público ${c.publico.idadeMin}–${c.publico.idadeMax} anos · raio ${String(c.publico.raioKm).replace('.', ',')} km · freq. ${c.publico.freq}/sem</small></div>
              <div class="flex"><a class="btn btn-sm" href="#/gestor?camp=${c.id}">Ver no Gestor</a><button class="btn btn-primary" id="a-run">🔍 Executar varredura</button></div></div>
            <div class="copy-out mt" style="font-size:.88rem">${esc(c.texto)}</div>
          </div>
          <div id="a-result" class="mt"></div>` : '<div class="empty">Nenhuma campanha cadastrada.</div>'}

          <div class="card mt">
            <h3>🧾 Registro de aceites</h3><p class="sub">Trilha de auditoria dos termos de responsabilidade assinados pelos operadores</p>
            <div class="table-wrap"><table><thead><tr><th>Protocolo</th><th>Campanha</th><th>Operador</th><th>Data/hora</th><th>Score</th></tr></thead><tbody>
            ${s.acceptances.slice().reverse().map(a => `<tr><td><code>${a.protocolo}</code></td><td>${esc(P.store.campaign(a.campanhaId)?.nome || '(excluída)')}</td><td>${esc(a.operador)}</td><td>${dt(a.data)}</td><td><span class="badge b-green">${a.score}</span></td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">Nenhum aceite registrado.</div></td></tr>'}
            </tbody></table></div>
          </div>

          <div class="card mt">
            <h3>✍️ Verificar texto avulso</h3><p class="sub">Cole qualquer copy para uma pré-checagem rápida antes de criar a campanha</p>
            <textarea id="a-free" rows="3" placeholder="Ex.: Sabemos que você está acima do peso! Emagreça 10 kg com resultado garantido, só hoje!"></textarea>
            <button class="btn btn-sm mt-s" id="a-free-run">Verificar</button>
            <div id="a-free-out" class="mt-s"></div>
          </div>
        </div>
      </div>`;

      $$('[data-sel]').forEach(el => el.onclick = () => { selected = el.dataset.sel; history.replaceState(null, '', '#/auditoria?camp=' + selected); this.render(app, {}); });
      $('#a-free-run').onclick = () => {
        const r = P.audit.run({ texto: $('#a-free').value, tipo: 'pago', dias: 7, publico: { idadeMin: 18, interesses: [], sensiveis: [], raioKm: 5, freq: 3 }, lgpd: { consentimento: true, optout: true, finalidade: 'x', retencaoMeses: 12 } });
        const bad = r.results.filter(x => x.sev !== 'ok');
        $('#a-free-out').innerHTML = bad.length ? bad.map(ruleHtml).join('') : '<span class="badge b-green">✓ Nenhum problema encontrado no texto.</span>';
      };
      if (!c) return;
      $('#a-run').onclick = () => scan();
      if (st.audit && st.k !== 'desatualizada') showResult(st.audit, false);
      else if (st.k === 'desatualizada') $('#a-result').innerHTML = `<div class="card" style="border-color:var(--amber)"><span class="badge b-amber">⚠ Auditoria desatualizada</span><p class="mt-s muted">A campanha foi alterada após o último parecer (${dt(st.audit.data)}). Execute uma nova varredura.</p></div>`;
      else $('#a-result').innerHTML = `<div class="card"><div class="empty">Esta campanha ainda não foi auditada. Clique em <b>Executar varredura</b>.</div></div>`;

      const self = this;
      async function scan() {
        const box = $('#a-result');
        $('#a-run').disabled = true;
        const res = P.audit.run(c);
        box.innerHTML = `<div class="card"><b>🔍 Varredura automática em andamento…</b><div class="scan-line mt"></div><div id="scan-list" class="mt"></div></div>`;
        for (const r of res.results) {
          $('#scan-list').insertAdjacentHTML('beforeend', ruleHtml(r));
          await new Promise(ok => setTimeout(ok, 110));
        }
        await new Promise(ok => setTimeout(ok, 250));
        const audit = { id: P.store.uid('AU'), campanhaId: c.id, data: Date.now(), parecer: res.parecer, score: res.score, alta: res.alta, media: res.media, assinatura: res.assinatura, results: res.results, auditor: sess.nome };
        s.audits.push(audit);
        P.store.log(`Auditoria de "${c.nome}": parecer ${res.parecer.toUpperCase()} (score ${res.score}).`);
        if (res.parecer === 'desfavoravel' && c.status === 'ativa') { c.status = 'pausada'; P.store.log(`Tráfego de "${c.nome}" bloqueado pela auditoria.`); }
        P.store.save();
        $('#a-run').disabled = false;
        showResult(audit, true);
      }

      function showResult(a, fresh) {
        const box = $('#a-result');
        const ok = a.parecer === 'favoravel';
        const ac = P.store.acceptance(a.id);
        const alerts = a.results.filter(r => r.sev !== 'ok');
        const passed = a.results.filter(r => r.sev === 'ok');
        box.innerHTML = `
          <div class="seal ${ok ? 'ok' : 'bad'}">
            <div class="icon">${ok ? '✓' : '✕'}</div>
            <div style="flex:1"><small style="font-weight:800;letter-spacing:.1em">${ok ? 'SELO VERDE' : 'SELO VERMELHO'} · SCORE ${a.score}/100</small>
              <h2>Parecer ${ok ? 'FAVORÁVEL' : 'DESFAVORÁVEL'}</h2>
              <p style="margin:0">${ok ? (alerts.length ? 'Campanha em conformidade ética e legal, com ressalvas abaixo. Liberada para veiculação após o aceite do operador.' : 'Campanha em conformidade ética e legal, liberada para veiculação imediata após o aceite do operador.') : `Inconformidade detectada (${a.alta} crítica(s), ${a.media} moderada(s)). <b>Tráfego bloqueado</b> até a readequação dos dados sensíveis e do conteúdo.`}</p>
              <small class="muted">Auditado por ${esc(a.auditor || 'sistema')} em ${dt(a.data)} · assinatura do conteúdo <code>${a.assinatura}</code></small></div>
          </div>
          ${alerts.length ? `<div class="card mt"><h3>⚠ Avisos de risco <span class="badge ${ok ? 'b-amber' : 'b-red'}">${alerts.length}</span></h3>${alerts.map(ruleHtml).join('')}
            ${!ok ? `<div class="flex mt"><button class="btn btn-primary" id="a-fix">✦ Readequar com IA (aplicar sugestões)</button><a class="btn" href="#/gestor?camp=${c.id}">Editar manualmente</a></div>` : ''}</div>` : ''}
          <details class="card mt" ${fresh && ok && !alerts.length ? 'open' : ''}><summary style="cursor:pointer;font-weight:700">✓ Verificações aprovadas (${passed.length})</summary><div class="mt">${passed.map(ruleHtml).join('')}</div></details>
          ${ok ? `<div class="card mt" id="accept-box">
            ${ac ? `<div class="flex between"><div><span class="badge b-green">✓ Aceite registrado</span><p class="mt-s" style="margin-bottom:0">Protocolo <code>${ac.protocolo}</code> · ${esc(ac.operador)} · ${dt(ac.data)}</p></div><a class="btn btn-green" href="#/gestor?camp=${c.id}">Ir ativar no Gestor →</a></div>` : `
            <h3>📝 Termo de responsabilidade do operador</h3>
            <label class="check"><input type="checkbox" class="acc"> Declaro que revisei o parecer e os avisos de risco desta campanha.</label>
            <label class="check"><input type="checkbox" class="acc"> Confirmo que os dados dos leads serão tratados conforme a LGPD (finalidade, consentimento, retenção e direitos do titular).</label>
            <label class="check"><input type="checkbox" class="acc"> Assumo não direcionar a campanha a crianças/adolescentes nem a indivíduos específicos por geolocalização (anti-stalking).</label>
            <div class="row mt-s"><div class="field" style="flex:2"><label>Assinatura (nome completo do operador)</label><input type="text" id="acc-name" value="${esc(sess.papel === 'operador' ? sess.nome : '')}"></div>
            <div class="field" style="display:flex;align-items:flex-end"><button class="btn btn-green btn-block" id="acc-btn">Registrar aceite</button></div></div>`}
          </div>` : ''}`;

        const fix = $('#a-fix');
        if (fix) fix.onclick = () => {
          let txt = c.texto; FIXES.forEach(([re, rep]) => { txt = txt.replace(re, rep); });
          c.texto = txt.replace(/\s{2,}/g, ' ').trim();
          c.publico.sensiveis = [];
          c.publico.interesses = c.publico.interesses.filter(i => !/sa[uú]de|religi|pol[ií]tic|games|desenhos/i.test(i));
          if (!c.publico.interesses.length) c.publico.interesses = ['Bem-estar'];
          if (c.publico.idadeMin < 18) { c.publico.idadeMin = 25; c.publico.idadeMax = Math.max(45, c.publico.idadeMax); c.nome = c.nome.includes('(pais)') ? c.nome : c.nome + ' (pais)'; }
          if (c.publico.raioKm > 0 && c.publico.raioKm < 3) { c.publico.raioKm = 5; c.publico.geo = 'Teresina - PI (raio 5 km)'; }
          if (c.publico.freq > 5) c.publico.freq = 4;
          c.lgpd.consentimento = true; c.lgpd.optout = true; if (c.lgpd.retencaoMeses > 24) c.lgpd.retencaoMeses = 12;
          if (!c.lgpd.finalidade) c.lgpd.finalidade = 'Contato comercial sobre o serviço anunciado';
          if (c.tipo === 'organico' && c.parceria && !/#publi/i.test(c.texto)) c.texto += ' #publi';
          P.store.log(`Readequação automática aplicada em "${c.nome}".`); P.store.save();
          P.ui.toast('Sugestões aplicadas: texto, segmentação e privacidade readequados. Reexecutando a varredura…', 'success');
          self.render(app, {}); setTimeout(() => $('#a-run').click(), 300);
        };
        const btn = $('#acc-btn');
        if (btn) btn.onclick = () => {
          if (sess.papel !== 'operador') return P.ui.toast('Apenas operadores podem assinar o termo de responsabilidade.', 'error');
          if ($$('.acc').some(x => !x.checked)) return P.ui.toast('Marque todas as declarações do termo.', 'warn');
          const nome = $('#acc-name').value.trim();
          if (nome.length < 5) return P.ui.toast('Informe o nome completo para assinar.', 'warn');
          const rec = { id: P.store.uid('AC'), auditId: a.id, campanhaId: c.id, operador: nome, email: sess.email, data: Date.now(), score: a.score };
          rec.protocolo = 'PLS-' + P.ui.hash(rec.id + a.assinatura + nome + rec.data);
          s.acceptances.push(rec);
          P.store.log(`Aceite ${rec.protocolo} registrado por ${nome} para "${c.nome}".`); P.store.save();
          P.ui.toast(`✅ Aceite registrado (protocolo <b>${rec.protocolo}</b>). Campanha liberada para veiculação.`, 'success');
          self.render(app, {});
        };
      }
    }
  };

  function ruleHtml(r) {
    const icon = { ok: '✓', alta: '!', media: '!', baixa: 'i' }[r.sev];
    return `<div class="rule ${r.sev}"><div class="r-icon">${icon}</div><div class="r-body"><div class="r-law">${esc(r.lei)}${r.sev !== 'ok' ? ` · risco ${r.sev === 'alta' ? 'ALTO' : r.sev === 'media' ? 'MODERADO' : 'BAIXO'}` : ''}</div><b>${esc(r.titulo)}</b><br>${esc(r.msg)}${r.fix ? `<div class="r-fix">→ ${esc(r.fix)}</div>` : ''}</div></div>`;
  }
})();
