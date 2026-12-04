/* Camada de IA da Pulsar:
   1) Modelo preditivo (regressão logística treinada no navegador) para o CRM-IA
   2) Motor estruturado de copy (fallback sem chave de API)
   3) Integração opcional com Google Gemini API */
(function () {
  const sigmoid = (z) => 1 / (1 + Math.exp(-z));

  // ================= 1. Modelo preditivo =================
  const FEATURES = [
    { k: 'video', nome: 'Interações em vídeo', f: (l) => l.video / 8 },
    { k: 'visitas', nome: 'Visitas ao site', f: (l) => l.visitas / 10 },
    { k: 'emails', nome: 'E-mails abertos', f: (l) => l.emails / 7 },
    { k: 'recencia', nome: 'Dias sem interação', f: (l) => l.recencia / 45 },
    { k: 'quente', nome: 'Canal quente (WhatsApp/Indicação)', f: (l) => (l.canal === 'WhatsApp' || l.canal === 'Indicação') ? 1 : 0 },
    { k: 'video3', nome: '+3 interações em vídeo', f: (l) => l.video > 3 ? 1 : 0 }
  ];

  P.model = {
    FEATURES,
    w: null, b: 0, trained: false, metrics: null,
    vec: (l) => FEATURES.map(ft => ft.f(l)),

    train(leads) {
      const hist = leads.filter(l => l.estagio === 'Fechado' || l.estagio === 'Perdido');
      const X = hist.map(this.vec), y = hist.map(l => l.estagio === 'Fechado' ? 1 : 0);
      let w = new Array(FEATURES.length).fill(0), b = 0;
      const lr = 0.8, epochs = 400, n = X.length;
      for (let ep = 0; ep < epochs; ep++) {
        const gw = new Array(w.length).fill(0); let gb = 0;
        for (let i = 0; i < n; i++) {
          let z = b; for (let j = 0; j < w.length; j++) z += w[j] * X[i][j];
          const e = sigmoid(z) - y[i];
          for (let j = 0; j < w.length; j++) gw[j] += e * X[i][j];
          gb += e;
        }
        for (let j = 0; j < w.length; j++) w[j] -= lr * (gw[j] / n + 0.001 * w[j]);
        b -= lr * gb / n;
      }
      this.w = w; this.b = b; this.trained = true;
      // Métricas: acurácia e AUC
      const preds = X.map(x => this._p(x));
      const acc = preds.filter((p, i) => (p >= 0.5 ? 1 : 0) === y[i]).length / n;
      const pos = preds.filter((p, i) => y[i] === 1), neg = preds.filter((p, i) => y[i] === 0);
      let auc = 0; pos.forEach(pp => neg.forEach(pn => { auc += pp > pn ? 1 : pp === pn ? 0.5 : 0; }));
      auc /= Math.max(1, pos.length * neg.length);
      this.metrics = { n, acc, auc, base: y.reduce((a, v) => a + v, 0) / n };
      return this.metrics;
    },
    _p(x) { let z = this.b; for (let j = 0; j < x.length; j++) z += this.w[j] * x[j]; return sigmoid(z); },
    predict(lead) { return this._p(this.vec(lead)); },
    explain(lead) {
      const x = this.vec(lead);
      // contribuição relativa ao lead médio (log-odds)
      return FEATURES.map((ft, j) => ({ nome: ft.nome, v: this.w[j] * (x[j] - (this.mean ? this.mean[j] : 0)) }));
    },
    computeMean(leads) {
      const m = new Array(FEATURES.length).fill(0);
      leads.forEach(l => this.vec(l).forEach((v, j) => m[j] += v));
      this.mean = m.map(v => v / leads.length);
    },
    // Intervenção recomendada pela IA aplicada ao lead (usada nas projeções)
    applyAction(l) {
      const p = this.predict(l);
      if (p >= 0.65) return { ...l, recencia: 0 };
      if (p >= 0.25) return { ...l, video: Math.min(8, l.video + 2), recencia: Math.min(l.recencia, 7) };
      return { ...l, video: Math.min(8, l.video + 1) };
    },
    action(p, lead) {
      if (lead.estagio === 'Fechado') return { t: 'Upsell / fidelização', d: 'Cliente convertido: oferecer plano superior e pedir depoimento (prova social).', cor: 'b-green' };
      if (lead.estagio === 'Perdido') return { t: 'Reativação em 90 dias', d: 'Inserir em fluxo de remarketing orgânico com conteúdo educativo.', cor: 'b-gray' };
      if (p >= 0.65) return { t: 'Oferta de fechamento', d: 'Alta probabilidade: enviar proposta personalizada pelo WhatsApp em até 24h.', cor: 'b-green' };
      if (p >= 0.25) return { t: 'Nutrir com vídeo-case', d: 'Probabilidade média: enviar case em vídeo (leads com +3 views de vídeo convertem mais).', cor: 'b-amber' };
      return { t: 'Remarketing de topo', d: 'Baixa probabilidade: manter em público de remarketing com conteúdo de atração.', cor: 'b-red' };
    },
    churn(c) {
      const z = -5.0 + 0.5 * c.tickets + 0.06 * c.ultimoAcesso - 0.28 * (c.nps - 7) - 0.04 * c.meses;
      return sigmoid(z);
    }
  };

  // ================= 2. Motor estruturado de copy =================
  const TRIGGERS = {
    escassez: { nome: 'Escassez', frases: ['Vagas limitadas para {mes}.', 'Restam poucas unidades desta condição.', 'Apenas {qtd} vagas nesta turma.'] },
    urgencia: { nome: 'Urgência', frases: ['Condição válida até {prazo}.', 'Garanta hoje — a oferta encerra em {prazo}.', 'Últimos dias para aproveitar.'] },
    prova: { nome: 'Prova social', frases: ['Mais de {num} clientes em Teresina já aprovaram.', 'Nota 4,9 no Google com centenas de avaliações.', 'Quem experimentou, recomenda.'] },
    autoridade: { nome: 'Autoridade', frases: ['Equipe especialista com mais de 10 anos de mercado.', 'Referência em {segmento} no Piauí.', 'Método validado por profissionais certificados.'] },
    reciprocidade: { nome: 'Reciprocidade', frases: ['Ganhe um diagnóstico gratuito, sem compromisso.', 'Baixe grátis nosso guia completo.', 'Primeira avaliação por nossa conta.'] },
    garantia: { nome: 'Garantia', frases: ['Satisfação garantida ou seu dinheiro de volta em 7 dias.', 'Sem fidelidade: cancele quando quiser.', 'Garantia por escrito em contrato.'] },
    preco: { nome: 'Preço / ancoragem', frases: ['De {de} por apenas {preco}.', 'Tudo isso por {preco}.', 'Menos de {dia} por dia.'] },
    novidade: { nome: 'Novidade', frases: ['Novo em Teresina!', 'Lançamento exclusivo.', 'Chegou a nova forma de {beneficio}.'] }
  };
  P.TRIGGERS = TRIGGERS;

  const HOOKS = {
    trafego: ['Você sabia que {beneficio} pode ser mais simples do que parece?', 'Descubra como {beneficio} sem complicação.', '{publico}: isto foi feito pra você.'],
    conversao: ['{produto}: {beneficio} começa hoje.', 'Chegou a hora de {beneficio}.', 'Pare de adiar: {beneficio} com {produto}.'],
    engajamento: ['Qual destes é o seu caso? 👇', 'Salve este post: {beneficio} em 3 passos.', 'Conta pra gente nos comentários: você já tentou {beneficio}?']
  };
  const CTAS = {
    trafego: ['Toque em "Saiba mais" e conheça.', 'Clique no link e descubra.', 'Acesse e veja os detalhes.'],
    conversao: ['Chame no WhatsApp e garanta a sua.', 'Agende agora pelo link.', 'Clique em "Comprar" e aproveite.'],
    engajamento: ['Comente "EU QUERO" que a gente te responde!', 'Marque quem precisa ver isso.', 'Salve e compartilhe com um amigo.']
  };
  const TONES = {
    profissional: (t) => t,
    descontraido: (t) => t.replace(/\.$/, '! 😉'),
    inspirador: (t) => '✨ ' + t,
    urgente: (t) => t.toUpperCase().slice(0, 1) + t.slice(1).replace(/\.$/, '!')
  };

  function fill(t, ctx) {
    return t.replace(/\{(\w+)\}/g, (_, k) => ctx[k] != null && ctx[k] !== '' ? ctx[k] : ({ mes: 'este mês', qtd: '20', prazo: 'domingo', num: '500', segmento: 'atendimento', de: 'R$ 199', dia: 'R$ 5', beneficio: 'ter resultados', publico: 'Você', produto: 'nossa solução' }[k] || ''));
  }
  function rot(arr, i) { return arr[((i % arr.length) + arr.length) % arr.length]; }

  P.copyEngine = {
    buildPrompt(f) {
      const trig = f.gatilhos.map(g => TRIGGERS[g].nome).join(', ') || 'nenhum';
      const tipoTxt = { post: 'post orgânico para feed', reels: 'roteiro de Reels/TikTok (até 30s) com cenas e falas', anuncio: 'anúncio pago (título, texto principal e CTA)', story: 'sequência de 3 Stories' }[f.tipo];
      return `Você é um copywriter sênior de uma agência de marketing digital brasileira.
Crie um(a) ${tipoTxt} em português do Brasil.

• Produto/serviço: ${f.produto || '(não informado)'}
• Empresa: ${f.marca || '(não informado)'}
• Público-alvo: ${f.publico || '(geral)'}
• Principal benefício: ${f.beneficio || '(não informado)'}
• Objetivo da campanha: ${({ trafego: 'tráfego', conversao: 'conversão', engajamento: 'engajamento' })[f.objetivo]}
• Gatilhos mentais: ${trig}
• Oferta: preço ${f.preco || '-'}${f.precoDe ? ` (de ${f.precoDe})` : ''}; condições: ${f.condicoes || '-'}; garantia: ${f.garantiaTxt || '-'}; prazo: ${f.prazo || '-'}
• Tom de voz: ${f.tom}

Regras obrigatórias: não prometa resultado garantido, não use dados pessoais do leitor ("sabemos que você..."), não direcione a crianças, respeite LGPD, CDC art. 37 e o Código do CONAR. Entregue 3 variações (A/B/C) com: Título, Texto, CTA e 5 hashtags.`;
    },

    generate(f) {
      const ctx = {
        produto: f.produto || 'nossa solução', marca: f.marca, publico: f.publico || 'Você', beneficio: (f.beneficio || 'ter resultados').replace(/^./, c => c.toLowerCase()),
        preco: f.preco, de: f.precoDe, prazo: f.prazo, segmento: f.segmento || 'atendimento', mes: new Date().toLocaleString('pt-BR', { month: 'long' }),
        dia: f.preco ? 'R$ ' + (parseFloat(String(f.preco).replace(/[^\d,]/g, '').replace(',', '.')) / 30 || 5).toFixed(2).replace('.', ',') : null
      };
      const seed = Math.floor(Math.random() * 100);
      const tags = ['#' + (f.marca || 'pulsar').replace(/\s+/g, '').toLowerCase(), '#teresina', '#piaui', '#' + ({ trafego: 'conheca', conversao: 'oferta', engajamento: 'dicas' })[f.objetivo], '#' + (f.produto || 'novidade').split(' ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
      const variants = [0, 1, 2].map(v => {
        const i = seed + v;
        const hook = TONES[f.tom](fill(rot(HOOKS[f.objetivo], i), ctx));
        const trig = f.gatilhos.map((g, k) => fill(rot(TRIGGERS[g].frases, i + k), ctx));
        const cta = fill(rot(CTAS[f.objetivo], i), ctx);
        const oferta = [f.preco ? (f.precoDe ? `De ${f.precoDe} por ${f.preco}` : `Investimento: ${f.preco}`) : '', f.condicoes, f.garantiaTxt].filter(Boolean).join(' • ');
        let corpo;
        if (f.tipo === 'reels') {
          corpo = `🎬 CENA 1 (0–3s) — Gancho na tela:\n"${hook}"\n\n🎬 CENA 2 (3–12s) — Problema + solução:\nMostre ${ctx.publico.toLowerCase()} no dia a dia. Narração: "${f.produto ? f.produto + ' ajuda você a ' + ctx.beneficio : 'Nós ajudamos você a ' + ctx.beneficio}."\n\n🎬 CENA 3 (12–22s) — Gatilhos:\n${trig.map(t => '• ' + t).join('\n') || '• Mostre bastidores e resultados reais.'}\n\n🎬 CENA 4 (22–30s) — Oferta + CTA:\n${oferta ? oferta + '\n' : ''}"${cta}"\n\n🎵 Áudio sugerido: trend em alta, 110–125 BPM. Legendas sempre ativas.`;
        } else if (f.tipo === 'story') {
          corpo = `STORY 1 — ${hook}\n(enquete: "Você já passou por isso?" Sim / Não)\n\nSTORY 2 — ${trig[0] || 'Mostre o benefício principal com antes/depois do processo.'}${trig[1] ? '\n' + trig[1] : ''}\n\nSTORY 3 — ${oferta || 'Apresente a oferta.'}\n👉 ${cta} (figurinha de link)`;
        } else {
          corpo = `${f.produto ? f.produto + (f.marca ? ' da ' + f.marca : '') + ' foi pensado para quem quer ' + ctx.beneficio + '.' : 'Feito para quem quer ' + ctx.beneficio + '.'}\n\n${trig.map(t => '✅ ' + t).join('\n')}${oferta ? '\n\n💰 ' + oferta : ''}\n\n👉 ${cta}`;
        }
        const titulo = f.tipo === 'anuncio' ? fill(rot(['{produto}: {beneficio}', '{beneficio} com quem entende', 'Oferta especial: {produto}'], i), ctx) : hook;
        return { titulo: titulo.charAt(0).toUpperCase() + titulo.slice(1), corpo, cta, hashtags: tags.join(' ') };
      });
      return { fonte: 'Motor estruturado Pulsar (local)', variants };
    }
  };

  // ================= 3. Gemini API (opcional) =================
  P.gemini = {
    available() { return !!(P.store.s.settings.geminiKey || '').trim(); },
    async generate(prompt) {
      const { geminiKey, geminiModel } = P.store.s.settings;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel || 'gemini-2.5-flash')}:generateContent`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey.trim() },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, maxOutputTokens: 1400 } })
      });
      if (!res.ok) throw new Error('Gemini HTTP ' + res.status);
      const data = await res.json();
      const txt = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
      if (!txt) throw new Error('Resposta vazia');
      return txt;
    }
  };
})();
