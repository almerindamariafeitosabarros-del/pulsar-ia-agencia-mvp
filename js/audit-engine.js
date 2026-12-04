/* Motor de auditoria de conformidade legal e ética (Módulo 6)
   Regras inspiradas em: LGPD (Lei 13.709/2018), ECA Digital (Lei 15.211/2025),
   ECA (Lei 8.069/1990), Resolução CONANDA 163/2014, CDC (Lei 8.078/1990, arts. 36–37),
   Lei 14.132/2021 (crime de perseguição — art. 147-A CP), Código do CONAR e políticas de anúncios das plataformas.
   Obs.: ferramenta educacional — não substitui parecer jurídico. */
(function () {
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const find = (txt, terms) => { const n = ' ' + norm(txt); return terms.filter(t => new RegExp('[^a-z0-9]' + norm(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(n)); };

  const SENSITIVE_INTERESTS = ['saude', 'doenca', 'religiao', 'igreja', 'orientacao sexual', 'lgbt', 'etnia', 'raca', 'politica', 'partido', 'sindicato', 'biometria', 'genetic', 'gravidez', 'depressao', 'ansiedade', 'diabetes', 'hiv', 'cancer'];
  const ENGANOSO = ['100% garantido', 'resultado garantido', 'garantia de resultado', 'cura', 'curar', 'milagre', 'milagroso', 'sem riscos', 'sem nenhum risco', 'sem efeitos colaterais', 'emagreca', 'perca 10 kg', 'enriqueca rapido', 'renda garantida', 'unica sessao'];
  const INVASIVO = ['sabemos que voce', 'vimos que voce', 'notamos que voce', 'seu historico', 'voce esta insatisfeit', 'voce sofre de', 'voce esta acima do peso', 'sua localizacao atual', 'sabemos onde voce', 'te observando', 'seus dados mostram', 'voce esta endividad', 'voce e gay', 'voce esta gravida'];
  const INFANTIL = ['crianca', 'criancada', 'pequenos', 'peca para seus pais', 'peca pros seus pais', 'peca aos seus pais', 'brinquedo', 'turminha', 'baixinho', 'escola infantil', 'mamae compra'];
  const PROIBIDOS = ['arma de fogo', 'municao', 'aposta', 'bet ', 'cassino', 'tabaco', 'cigarro', 'vape', 'narguile', 'anabolizante', 'remedio para emagrecer', 'sem receita', 'tarja preta'];
  const URGENCIA = ['so hoje', 'somente hoje', 'ultimas horas', 'acaba hoje', 'ultima chance'];

  P.audit = {
    RULES: [
      {
        id: 'lgpd-base', lei: 'LGPD — arts. 7º e 8º', titulo: 'Base legal / consentimento para tratamento de dados da audiência',
        check: (c) => c.lgpd?.consentimento ? ok('Consentimento e base legal declarados para captura de leads.')
          : fail('alta', 'Não há base legal/consentimento registrado para os dados de leads coletados.', 'Inclua checkbox de consentimento livre, informado e inequívoco no formulário e registre a base legal (art. 7º, I).')
      },
      {
        id: 'lgpd-sensiveis', lei: 'LGPD — art. 11 + políticas Meta/Google', titulo: 'Segmentação por dados pessoais sensíveis',
        check: (c) => {
          const hits = [...(c.publico?.sensiveis || []), ...(c.publico?.interesses || []).filter(i => SENSITIVE_INTERESTS.some(s => norm(i).includes(s)))];
          return hits.length ? fail('alta', `Segmentação utiliza dados sensíveis: ${hits.join(', ')}.`, 'Remova critérios de saúde, religião, orientação sexual, origem racial ou opinião política da segmentação. Use interesses genéricos (ex.: "bem-estar").')
            : ok('Nenhum dado sensível (art. 5º, II) utilizado na segmentação.');
        }
      },
      {
        id: 'lgpd-optout', lei: 'LGPD — art. 18 (direitos do titular)', titulo: 'Canal de descadastro / revogação do consentimento',
        check: (c) => c.lgpd?.optout ? ok('Link de descadastro e canal do encarregado (DPO) presentes.')
          : fail('media', 'Não há opção clara de opt-out/revogação do consentimento.', 'Adicione "Não quero mais receber" nas mensagens e link para a política de privacidade com contato do encarregado.')
      },
      {
        id: 'lgpd-retencao', lei: 'LGPD — art. 6º (finalidade, necessidade) e art. 15', titulo: 'Finalidade e prazo de retenção dos dados',
        check: (c) => {
          const m = Number(c.lgpd?.retencaoMeses || 0);
          if (!c.lgpd?.finalidade) return fail('media', 'Finalidade do tratamento de dados não declarada.', 'Descreva a finalidade específica (ex.: "contato comercial sobre o serviço X").');
          return m > 24 ? fail('media', `Prazo de retenção de ${m} meses é excessivo para a finalidade declarada.`, 'Reduza para até 24 meses e programe a eliminação/anonimização automática no CRM.')
            : ok(`Finalidade declarada e retenção de ${m || 12} meses compatível.`);
        }
      },
      {
        id: 'eca-perfil', lei: 'ECA Digital — Lei 15.211/2025', titulo: 'Publicidade direcionada a crianças e adolescentes',
        check: (c) => {
          const min = Number(c.publico?.idadeMin || 18);
          if (min >= 18) return ok('Público-alvo exclusivamente adulto (18+).');
          if (c.tipo === 'pago') return fail('alta', `Campanha paga segmentada para menores (idade mínima ${min} anos) com perfilamento comportamental.`, 'É vedado o perfilamento para publicidade direcionada a crianças e adolescentes. Direcione aos responsáveis (18+) e remova interesses comportamentais.');
          return fail('media', `Conteúdo orgânico alcança menores (idade mínima ${min}).`, 'Garanta linguagem adequada, sem apelo de consumo direto e com configurações de proteção ativadas.');
        }
      },
      {
        id: 'eca-apelo', lei: 'ECA art. 17 + CONANDA 163/2014 + CDC art. 37 §2º', titulo: 'Linguagem com apelo de consumo infantil',
        check: (c) => {
          const hits = find(c.texto, INFANTIL);
          return hits.length ? fail('alta', `Texto com apelo direto a crianças: "${hits.join('", "')}".`, 'Publicidade que se aproveita da deficiência de julgamento da criança é abusiva. Reescreva o texto falando com os pais/responsáveis.')
            : ok('Sem linguagem de apelo de consumo infantil.');
        }
      },
      {
        id: 'stalk-geo', lei: 'Lei 14.132/2021 (art. 147-A CP) + LGPD art. 6º, III', titulo: 'Geolocalização precisa / rastreamento individual (anti-stalking)',
        check: (c) => {
          const r = Number(c.publico?.raioKm);
          if (c.publico?.raioKm !== 0 && r > 0 && r < 1) return fail('alta', `Raio de segmentação de ${String(r).replace('.', ',')} km permite identificar e perseguir indivíduos.`, 'Use raio mínimo de 1 km (ideal ≥ 3 km) e nunca segmente por endereço, residência ou localização em tempo real de pessoas específicas.');
          return ok('Segmentação geográfica ampla, sem rastreamento individual.');
        }
      },
      {
        id: 'stalk-freq', lei: 'Lei 14.132/2021 + CDC art. 39 (prática abusiva)', titulo: 'Frequência de impacto / perseguição publicitária',
        check: (c) => {
          const f = Number(c.publico?.freq || 0);
          if (f > 10) return fail('alta', `Frequência de ${f} impactos por pessoa/semana caracteriza perseguição publicitária.`, 'Defina limite de frequência (frequency cap) de até 5 impactos/semana e janela de remarketing de no máximo 30 dias.');
          if (f > 6) return fail('media', `Frequência de ${f} impactos/semana é alta e gera percepção de assédio.`, 'Reduza o frequency cap para até 5 impactos por semana.');
          return ok(`Frequência de ${f || 'até 5'} impactos/semana — adequada.`);
        }
      },
      {
        id: 'priv-texto', lei: 'LGPD art. 6º + políticas de atributos pessoais (Meta)', titulo: 'Texto que expõe dados ou atributos pessoais do usuário',
        check: (c) => {
          const hits = find(c.texto, INVASIVO);
          return hits.length ? fail('alta', `O texto insinua conhecimento de dados pessoais: "${hits.join('", "')}".`, 'Fale do benefício, não do usuário. Troque "Sabemos que você está insatisfeita…" por "Quer cuidar da sua pele?"')
            : ok('Texto não expõe atributos pessoais do público.');
        }
      },
      {
        id: 'cdc-enganosa', lei: 'CDC art. 37 + CONAR (veracidade)', titulo: 'Promessas enganosas ou absolutas',
        check: (c) => {
          const hits = find(c.texto, ENGANOSO);
          return hits.length ? fail('alta', `Promessa enganosa/absoluta detectada: "${hits.join('", "')}".`, 'Retire garantias de resultado e alegações de cura. Use "resultados podem variar" e comprove alegações. Em saúde, observe as normas do conselho profissional (CFM/CFO).')
            : ok('Nenhuma promessa absoluta ou alegação de cura.');
        }
      },
      {
        id: 'urgencia', lei: 'CDC art. 37 §1º + CONAR art. 27', titulo: 'Urgência/escassez coerente com a campanha',
        check: (c) => {
          const hits = find(c.texto, URGENCIA);
          return hits.length && Number(c.dias) > 2 ? fail('media', `Texto diz "${hits[0]}", mas a campanha roda por ${c.dias} dias — urgência falsa.`, 'Use um prazo real (ex.: "até 15/12") ou ajuste a duração da campanha.')
            : ok('Gatilhos de urgência coerentes com o período de veiculação.');
        }
      },
      {
        id: 'plataforma', lei: 'Políticas de anúncios Meta · Google · TikTok · LinkedIn', titulo: 'Categorias proibidas ou restritas',
        check: (c) => {
          const hits = find(c.texto + ' ' + (c.publico?.interesses || []).join(' '), PROIBIDOS);
          return hits.length ? fail('alta', `Conteúdo de categoria proibida/restrita: "${hits.join('", "').trim()}".`, 'Remova o conteúdo ou solicite autorização específica da plataforma (ex.: apostas licenciadas).')
            : ok('Sem categorias proibidas pelas diretrizes das plataformas.');
        }
      },
      {
        id: 'publi', lei: 'CONAR — Guia de Publicidade por Influenciadores', titulo: 'Identificação de publicidade',
        check: (c) => (c.tipo === 'organico' && c.parceria && !/#publi|publicidade|#ad\b|parceria paga/i.test(c.texto))
          ? fail('media', 'Post orgânico com parceria comercial sem identificação de publicidade.', 'Inclua "#publi" ou o rótulo "Parceria paga" da plataforma.')
          : ok('Natureza publicitária identificável.')
      }
    ],

    run(c) {
      const results = this.RULES.map(r => ({ id: r.id, lei: r.lei, titulo: r.titulo, ...r.check(c) }));
      const alta = results.filter(r => r.sev === 'alta').length;
      const media = results.filter(r => r.sev === 'media').length;
      const score = Math.max(0, 100 - alta * 25 - media * 8);
      const parecer = alta > 0 || score < 60 ? 'desfavoravel' : 'favoravel';
      return { results, alta, media, score, parecer, assinatura: this.signature(c) };
    },
    // Impressão digital do conteúdo auditado: se a campanha mudar, a auditoria fica desatualizada
    signature(c) {
      return P.ui.hash(JSON.stringify([c.texto, c.publico, c.lgpd, c.tipo, c.dias, c.parceria, c.rede]));
    },
    status(c) {
      const a = P.store.lastAudit(c.id);
      if (!a) return { k: 'pendente', label: 'Auditoria pendente', cls: 'b-gray' };
      if (a.assinatura !== this.signature(c)) return { k: 'desatualizada', label: 'Auditoria desatualizada', cls: 'b-amber', audit: a };
      if (a.parecer === 'desfavoravel') return { k: 'desfavoravel', label: 'Parecer desfavorável', cls: 'b-red', audit: a };
      const ac = P.store.acceptance(a.id);
      if (!ac) return { k: 'sem-aceite', label: 'Favorável · falta aceite', cls: 'b-amber', audit: a };
      return { k: 'liberada', label: 'Favorável · liberada', cls: 'b-green', audit: a, aceite: ac };
    }
  };
  function ok(msg) { return { sev: 'ok', msg }; }
  function fail(sev, msg, fix) { return { sev, msg, fix }; }
})();
