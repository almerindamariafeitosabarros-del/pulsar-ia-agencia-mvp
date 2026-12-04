/* Módulo 3 — Copy, Story e Ideias de Anúncios com IA */
(function () {
  const { esc, $, $$, ago } = P.ui;
  let last = null, cur = 0;

  P.views.copy = {
    render(app, params) {
      const s = P.store.s;
      const gat = (params.gatilhos || 'escassez,prova').split(',');
      const hasKey = P.gemini.available();
      const cli = s.clients[0];
      app.innerHTML = `
      <div class="page-head">
        <div><div class="eyebrow">Módulo 3 · Copy & Story</div><h1>Gerador de persuasão</h1>
        <p>Escolha o tipo de texto, o objetivo, os gatilhos mentais e a oferta. Gere um <b>prompt estruturado</b> para qualquer IA ou clique em <b>Criar</b> para receber 3 variações prontas para teste A/B.</p></div>
        <span class="badge ${hasKey ? 'b-green' : 'b-gray'}">${hasKey ? '● Gemini API conectada' : '○ Motor local (sem chave de API)'}</span>
      </div>
      <div class="grid g-2" style="align-items:start">
        <form class="card" id="copy-form">
          <div class="field"><label>Tipo de texto</label>
            <div class="seg" id="c-tipo">${[['post', '📝 Post orgânico'], ['reels', '🎬 Roteiro Reels'], ['anuncio', '📣 Anúncio'], ['story', '📱 Stories']].map(([v, t], i) => `<button type="button" data-v="${v}" class="${i === (params.tipo === 'reels' ? 1 : params.tipo === 'anuncio' ? 2 : 0) ? 'on' : ''}">${t}</button>`).join('')}</div></div>
          <div class="field"><label>Objetivo</label>
            <div class="seg" id="c-obj">${[['trafego', 'Tráfego'], ['conversao', 'Conversão'], ['engajamento', 'Engajamento']].map(([v, t]) => `<button type="button" data-v="${v}" class="${(params.objetivo || 'conversao') === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>
          <div class="row">
            <div class="field"><label for="c-marca">Cliente / marca</label><select id="c-marca">${s.clients.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</select></div>
            <div class="field"><label for="c-tom">Tom de voz</label><select id="c-tom"><option value="profissional">Profissional</option><option value="descontraido">Descontraído</option><option value="inspirador">Inspirador</option><option value="urgente">Urgente</option></select></div>
          </div>
          <div class="field"><label for="c-prod">Produto / serviço</label><input type="text" id="c-prod" value="${esc(params.produto || 'Avaliação odontológica completa')}" /></div>
          <div class="row">
            <div class="field"><label for="c-pub">Público-alvo</label><input type="text" id="c-pub" value="${esc(params.publico || 'Adultos de 30 a 55 anos em Teresina')}" /></div>
            <div class="field"><label for="c-ben">Principal benefício</label><input type="text" id="c-ben" value="${esc(params.beneficio || 'Voltar a sorrir com confiança')}" /></div>
          </div>
          <div class="field"><label>Gatilhos mentais</label>
            <div class="chips" data-multi id="c-gat">${Object.entries(P.TRIGGERS).map(([k, t]) => `<span class="chip ${gat.includes(k) ? 'on' : ''}" data-v="${k}">${t.nome}</span>`).join('')}</div></div>
          <div class="field"><label>Oferta</label>
            <div class="row">
              <input type="text" id="c-preco" placeholder="Preço (ex.: R$ 99)" value="R$ 99" />
              <input type="text" id="c-de" placeholder="Preço 'de' (ancoragem)" value="R$ 180" />
              <input type="text" id="c-prazo" placeholder="Prazo (ex.: 15/12)" value="15/12" />
            </div>
            <div class="row mt-s">
              <input type="text" id="c-cond" placeholder="Condições (ex.: 3x sem juros)" value="Parcele em 3x sem juros" />
              <input type="text" id="c-gar" placeholder="Garantia" value="Sem fidelidade" />
            </div></div>
          <div class="field"><label for="c-engine">Motor de IA</label><select id="c-engine"><option value="local">Motor estruturado Pulsar (offline)</option><option value="gemini" ${hasKey ? 'selected' : 'disabled'}>Google Gemini API ${hasKey ? '' : '(configure a chave em ⚙)'}</option></select></div>
          <div class="flex"><button type="button" class="btn" id="c-prompt">🧠 Gerar prompt</button><button type="submit" class="btn btn-primary" id="c-create">✦ Criar</button></div>
          <div id="prompt-wrap" class="hidden mt"><div class="flex between mb"><b style="font-size:.9rem">Prompt estruturado</b><button type="button" class="btn btn-sm" id="cp-prompt">Copiar</button></div><div class="prompt-box" id="prompt-box"></div></div>
        </form>

        <div>
          <div class="card" id="out-card"><div class="empty">✦ Preencha o briefing e clique em <b>Criar</b>.<br><small>As 3 variações aparecem aqui, com pré-checagem ética automática.</small></div></div>
          <div class="card mt" id="lib-card"></div>
        </div>
      </div>`;
      P.ui.bindChips(app);
      const renderLib = () => {
        $('#lib-card').innerHTML = `<h3>Biblioteca de copies <small class="muted">${s.copies.length}</small></h3>
          ${s.copies.length ? s.copies.slice().reverse().slice(0, 6).map(c => `<div class="rule ok" style="align-items:center"><div class="r-body"><b>${esc(c.titulo)}</b><br><small>${esc(P.store.client(c.clienteId)?.nome || '')} · ${c.tipo} · ${ago(c.t)}</small></div><a class="btn btn-sm" title="Criar mídia" href="#/midia?copy=${c.id}">🎬</a><a class="btn btn-sm" title="Usar em campanha" href="#/gestor?novo=1&copy=${c.id}">🚀</a></div>`).join('') : '<div class="empty">Nenhuma copy salva ainda.</div>'}`;
      };
      renderLib();
      $('#c-marca').value = params.cliente || cli.id;

      const form = () => {
        const c = P.store.client($('#c-marca').value);
        return {
          tipo: P.ui.chipVal($('#c-tipo')), objetivo: P.ui.chipVal($('#c-obj')), marca: c.nome, clienteId: c.id, segmento: c.setor,
          produto: $('#c-prod').value.trim(), publico: $('#c-pub').value.trim(), beneficio: $('#c-ben').value.trim(),
          gatilhos: P.ui.chipVals($('#c-gat')), preco: $('#c-preco').value.trim(), precoDe: $('#c-de').value.trim(),
          prazo: $('#c-prazo').value.trim(), condicoes: $('#c-cond').value.trim(), garantiaTxt: $('#c-gar').value.trim(), tom: $('#c-tom').value
        };
      };
      $('#c-prompt').onclick = () => {
        $('#prompt-box').textContent = P.copyEngine.buildPrompt(form());
        $('#prompt-wrap').classList.remove('hidden');
      };
      $('#cp-prompt').onclick = () => { navigator.clipboard?.writeText($('#prompt-box').textContent); P.ui.toast('Prompt copiado — cole no Gemini, ChatGPT ou Claude.', 'success'); };

      $('#copy-form').onsubmit = async (e) => {
        e.preventDefault();
        const f = form();
        const btn = $('#c-create'); btn.disabled = true; btn.textContent = 'Gerando…';
        $('#out-card').innerHTML = '<b>✦ A IA está escrevendo…</b><div class="scan-line mt"></div>';
        await new Promise(r => setTimeout(r, 650));
        let out;
        if ($('#c-engine').value === 'gemini') {
          try {
            const txt = await P.gemini.generate(P.copyEngine.buildPrompt(f));
            out = { fonte: 'Google Gemini API (' + s.settings.geminiModel + ')', variants: [{ titulo: f.produto || 'Copy gerada', corpo: txt, cta: '', hashtags: '' }] };
          } catch (err) {
            P.ui.toast('Falha na Gemini API (' + esc(err.message) + '). Usando o motor local.', 'warn');
            out = P.copyEngine.generate(f);
          }
        } else out = P.copyEngine.generate(f);
        last = { f, out }; cur = 0;
        btn.disabled = false; btn.textContent = '✦ Criar';
        showOut();
      };

      function showOut() {
        const { f, out } = last;
        const v = out.variants[cur];
        const full = `${v.titulo}\n\n${v.corpo}${v.hashtags ? '\n\n' + v.hashtags : ''}`;
        const pre = P.audit.run({ texto: full, tipo: f.tipo === 'anuncio' ? 'pago' : 'organico', dias: 7, publico: { idadeMin: 18, interesses: [], sensiveis: [], raioKm: 5, freq: 3 }, lgpd: { consentimento: true, optout: true, finalidade: 'x', retencaoMeses: 12 } });
        const issues = pre.results.filter(r => r.sev !== 'ok');
        $('#out-card').innerHTML = `
          <div class="flex between mb"><h3 style="margin:0">Resultado</h3><small class="muted">${esc(out.fonte)}</small></div>
          ${out.variants.length > 1 ? `<div class="variant-tabs">${out.variants.map((_, i) => `<button class="btn btn-sm ${i === cur ? 'btn-primary' : ''}" data-var="${i}">Variação ${'ABC'[i]}</button>`).join('')}</div>` : ''}
          <div class="copy-out" id="copy-text" contenteditable="true" spellcheck="false"><h4>${esc(v.titulo)}</h4>${esc(v.corpo)}${v.hashtags ? '\n\n<span style="color:var(--cyan)">' + esc(v.hashtags) + '</span>' : ''}</div>
          <small class="muted">✎ Você pode editar o texto acima antes de salvar.</small>
          <div class="mt">${issues.length ? `<span class="badge b-red">⚠ Pré-checagem ética: ${issues.length} alerta(s)</span>${issues.map(r => `<div class="rule ${r.sev} mt-s"><div class="r-icon">!</div><div class="r-body"><div class="r-law">${esc(r.lei)}</div>${esc(r.msg)}</div></div>`).join('')}` : '<span class="badge b-green">✓ Pré-checagem ética: nenhum alerta no texto</span>'}</div>
          <div class="flex mt">
            <button class="btn btn-sm" id="o-copy">📋 Copiar</button>
            <button class="btn btn-sm" id="o-save">💾 Salvar</button>
            <button class="btn btn-sm" id="o-media">🎬 Criar mídia</button>
            <button class="btn btn-sm btn-primary" id="o-camp">🚀 Usar em campanha</button>
          </div>`;
        $$('[data-var]').forEach(b => b.onclick = () => { cur = +b.dataset.var; showOut(); });
        const getText = () => $('#copy-text').innerText.trim();
        const save = () => {
          const lines = getText().split('\n');
          const item = { id: P.store.uid('CO'), t: Date.now(), titulo: lines[0].slice(0, 90), texto: getText(), cta: v.cta, tipo: f.tipo, objetivo: f.objetivo, clienteId: f.clienteId, produto: f.produto, preco: f.preco, gatilhos: f.gatilhos, fonte: out.fonte };
          s.copies.push(item); P.store.log(`Copy "${item.titulo}" salva na biblioteca.`); P.store.save();
          return item;
        };
        $('#o-copy').onclick = () => { navigator.clipboard?.writeText(getText()); P.ui.toast('Copy copiada!', 'success'); };
        $('#o-save').onclick = () => { save(); P.ui.toast('Copy salva na biblioteca.', 'success'); renderLib(); };
        $('#o-media').onclick = () => { const it = save(); location.hash = '#/midia?copy=' + it.id; };
        $('#o-camp').onclick = () => { const it = save(); location.hash = '#/gestor?novo=1&copy=' + it.id; };
      }
      if (last && params.keep) showOut();
    }
  };
})();
