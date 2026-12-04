/* Dados simulados (seed determinístico) da Pulsar IA */
window.P = window.P || {};
P.views = {};

(function () {
  // Gerador pseudoaleatório com semente — mesmos dados a cada reset
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const sigmoid = (z) => 1 / (1 + Math.exp(-z));

  P.CHANNELS = ['Instagram', 'Google Ads', 'TikTok', 'LinkedIn', 'WhatsApp', 'Indicação'];
  P.SERVICES = ['Tráfego Pago', 'Gestão de Redes', 'Consultoria de Tráfego', 'Produção de Vídeo', 'CRM-IA', 'Auditoria LGPD'];
  P.STAGES = ['Novo', 'Qualificado', 'Proposta', 'Fechado', 'Perdido'];

  P.NETWORKS = {
    meta: { nome: 'Meta (Instagram/Facebook)', curto: 'Meta', cor: '#1877F2', sigla: 'M' },
    google: { nome: 'Google Ads / YouTube', curto: 'Google', cor: '#EA4335', sigla: 'G' },
    tiktok: { nome: 'TikTok Ads', curto: 'TikTok', cor: '#111111', sigla: 'T' },
    linkedin: { nome: 'LinkedIn Ads', curto: 'LinkedIn', cor: '#0A66C2', sigla: 'in' }
  };

  P.PLANS = [
    {
      id: 'start', nome: 'Pulso Start', preco: 997, tag: 'Para começar a aparecer',
      itens: ['Gestão de 2 redes sociais', '12 posts/mês com copy gerada por IA', '4 Reels/Stories por mês', 'Relatório mensal no CRM-IA', 'Auditoria LGPD básica']
    },
    {
      id: 'growth', nome: 'Pulso Growth', preco: 2490, tag: 'Mais vendido', destaque: true,
      itens: ['Tudo do Start', 'Tráfego pago Meta + Google (até R$ 3 mil de verba)', 'CRM-IA com score preditivo de leads', '8 vídeos curtos/mês com IA', 'Auditoria LGPD + ECA Digital por campanha', 'Reunião quinzenal de performance']
    },
    {
      id: 'pro', nome: 'Pulso Pro IA', preco: 4990, tag: 'Operação completa',
      itens: ['Tudo do Growth', 'Multicanal: Meta, Google, TikTok e LinkedIn', 'Modelo preditivo de churn e conversão dedicado', 'Produção ilimitada de copy e criativos', 'Compliance contínuo com parecer jurídico-ético', 'Gerente de conta dedicado + WhatsApp prioritário']
    }
  ];

  P.EXTRAS = [
    { icon: '✍️', nome: 'Copy & Story com IA', preco: 'a partir de R$ 390', desc: 'Pacote de 20 copies persuasivas com gatilhos mentais e variações A/B.' },
    { icon: '🎬', nome: 'Produção de Reels/Stories', preco: 'a partir de R$ 690', desc: 'Roteiro, criativo 9:16 e edição com IA generativa.' },
    { icon: '🎯', nome: 'Consultoria de Tráfego', preco: 'R$ 1.200/sessão', desc: 'Diagnóstico de contas, estrutura de campanhas e plano de verba.' },
    { icon: '🛡️', nome: 'Auditoria LGPD & ECA Digital', preco: 'R$ 850/campanha', desc: 'Varredura de conformidade, parecer e plano de readequação.' }
  ];

  P.USERS = [
    { email: 'operador@pulsar.ia', senha: 'pulsar123', nome: 'Ana Operadora', papel: 'operador' },
    { email: 'cliente@pulsar.ia', senha: 'cliente123', nome: 'Carlos (Clínica Sorriso Pleno)', papel: 'cliente' }
  ];

  P.seed = function () {
    const r = mulberry32(20261205);
    const now = Date.now();
    const day = 86400000;

    const first = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabriela', 'Heitor', 'Isabela', 'João', 'Larissa', 'Marcos', 'Natália', 'Otávio', 'Paula', 'Rafael', 'Sofia', 'Tiago', 'Vitória', 'Wesley', 'Yasmin', 'Lucas', 'Mariana', 'Pedro', 'Beatriz', 'Gustavo', 'Letícia', 'Felipe', 'Camila', 'Rodrigo'];
    const last = ['Silva', 'Sousa', 'Oliveira', 'Lima', 'Carvalho', 'Araújo', 'Rocha', 'Moura', 'Castelo Branco', 'Nunes', 'Freitas', 'Barros', 'Mendes', 'Costa', 'Pereira', 'Rêgo', 'Leal', 'Portela'];
    const segs = ['Clínica', 'Academia', 'Restaurante', 'Loja de moda', 'Pet shop', 'Imobiliária', 'Escola', 'Ótica', 'Salão de beleza', 'Oficina'];

    // ---- Leads (1.240) ----
    const leads = [];
    const chanBonus = { 'Instagram': 0.25, 'Google Ads': 0.45, 'TikTok': 0.0, 'LinkedIn': 0.15, 'WhatsApp': 0.55, 'Indicação': 0.9 };
    for (let i = 0; i < 1240; i++) {
      const video = Math.floor(Math.pow(r(), 1.5) * 9); // 0–8 interações em vídeo
      const visitas = 1 + Math.floor(r() * 10);
      const emails = Math.floor(r() * 8);
      const recencia = Math.floor(r() * 45);
      const canal = pick(r, P.CHANNELS);
      const z = -2.05 + 0.075 * video + 0.05 * visitas + 0.06 * emails - 0.014 * recencia + chanBonus[canal] + (video > 3 ? 0.18 : 0);
      const p = sigmoid(z);
      const historico = r() < 0.62;
      let estagio;
      if (historico) estagio = r() < p ? 'Fechado' : 'Perdido';
      else estagio = pick(r, ['Novo', 'Novo', 'Qualificado', 'Qualificado', 'Proposta']);
      const semana = Math.min(12, 1 + Math.floor(Math.pow(r(), 0.75) * 12));
      leads.push({
        id: 'L' + String(i + 1).padStart(4, '0'),
        nome: pick(r, first) + ' ' + pick(r, last),
        segmento: pick(r, segs),
        canal, servico: pick(r, P.SERVICES),
        video, visitas, emails, recencia,
        estagio, semana,
        valor: Math.round((800 + r() * 4200) / 10) * 10,
        historico: []
      });
    }

    // ---- Clientes da agência ----
    const clientNames = [
      ['Clínica Sorriso Pleno', 'Saúde / Odontologia'], ['Academia Força Total', 'Fitness'], ['Restaurante Sabor do Parnaíba', 'Alimentação'],
      ['Ótica Visão Clara', 'Varejo'], ['Pet Shop Amigo Fiel', 'Pet'], ['Moda Cajuína', 'Moda'],
      ['Speak Up Idiomas', 'Educação'], ['Imobiliária Lar Piauí', 'Imobiliário'], ['Bella Pele Estética', 'Estética'],
      ['Padaria Pão Quente', 'Alimentação'], ['Auto Center Turbo', 'Automotivo'], ['Studio Fit Pilates', 'Fitness']
    ];
    const clients = clientNames.map(([nome, setor], i) => {
      const meses = 1 + Math.floor(r() * 22);
      const nps = Math.round(5 + r() * 5);
      const tickets = Math.floor(r() * 6);
      const ultimoAcesso = Math.floor(r() * 30);
      const plano = pick(r, ['start', 'growth', 'growth', 'pro']);
      return { id: 'C' + (i + 1), nome, setor, plano, meses, nps, tickets, ultimoAcesso, mrr: P.PLANS.find(p => p.id === plano).preco };
    });

    // ---- Campanhas ----
    const campaigns = [
      mk('Implante sem medo — Dezembro', 'C1', 'meta', 'pago', 'conversao', 120, 30, 0.8,
        'Seu sorriso de volta em poucas sessões. Avaliação gratuita com especialistas da Clínica Sorriso Pleno. Agende pelo WhatsApp — vagas de dezembro limitadas.',
        { idadeMin: 30, idadeMax: 65, interesses: ['Odontologia', 'Bem-estar'], sensiveis: [], geo: 'Teresina - PI (raio 12 km)', raioKm: 12, freq: 3 }, true),
      mk('Verão Força Total', 'C2', 'meta', 'pago', 'conversao', 90, 21, 1,
        'Matrícula com 50% OFF até 15/12. Treine com quem entende: 2.000 alunos já transformaram a rotina na Força Total.',
        { idadeMin: 18, idadeMax: 45, interesses: ['Academia', 'Fitness'], sensiveis: [], geo: 'Teresina - PI (raio 8 km)', raioKm: 8, freq: 4 }, true),
      mk('Rodízio de Domingo', 'C3', 'google', 'pago', 'trafego', 60, 30, 0.6,
        'O melhor rodízio às margens do Parnaíba. Reserve sua mesa para o almoço de domingo.',
        { idadeMin: 21, idadeMax: 70, interesses: ['Gastronomia'], sensiveis: [], geo: 'Teresina - PI (raio 15 km)', raioKm: 15, freq: 3 }, false),
      mk('Volta às aulas Speak Up', 'C7', 'tiktok', 'pago', 'engajamento', 50, 20, 0.4,
        'Ei, criança! Peça para seus pais te matricularem agora e ganhe um brinquedo exclusivo. Só hoje!',
        { idadeMin: 10, idadeMax: 16, interesses: ['Games', 'Desenhos'], sensiveis: [], geo: 'Teresina - PI (raio 10 km)', raioKm: 10, freq: 12 }, false),
      mk('Pele perfeita garantida', 'C9', 'meta', 'pago', 'conversao', 70, 14, 0.3,
        'Sabemos que você está insatisfeita com suas manchas. Resultado 100% garantido, sem riscos, em uma única sessão!',
        { idadeMin: 25, idadeMax: 55, interesses: ['Estética'], sensiveis: ['Condição de saúde (dermatológica)'], geo: 'Bairro Jóquei (raio 0,5 km)', raioKm: 0.5, freq: 9 }, false),
      mk('Dicas de pilates em casa', 'C12', 'meta', 'organico', 'engajamento', 0, 30, 0.9,
        '3 exercícios de pilates para aliviar a dor nas costas depois do expediente. Salve este post e marque quem precisa!',
        { idadeMin: 18, idadeMax: 65, interesses: ['Pilates', 'Bem-estar'], sensiveis: [], geo: 'Brasil', raioKm: 0, freq: 2 }, true)
    ];
    function mk(nome, cliente, rede, tipo, objetivo, orcDia, dias, perf, texto, publico, ativa) {
      const decorrido = Math.floor(dias * (0.4 + r() * 0.5));
      const invest = tipo === 'pago' ? orcDia * decorrido : 0;
      const impressoes = tipo === 'pago' ? Math.round(invest * (55 + r() * 25)) : Math.round(4000 + r() * 9000);
      const cliques = Math.round(impressoes * (0.006 + perf * 0.006));
      const leadsC = Math.round(cliques * (0.03 + perf * 0.04));
      const conv = Math.round(leadsC * (0.1 + perf * 0.1));
      const ticket = cliente === 'C1' ? 600 : cliente === 'C9' ? 350 : cliente === 'C2' ? 250 : 120;
      return {
        id: 'CP' + Math.floor(r() * 90000 + 10000), nome, clienteId: cliente, rede, tipo, objetivo,
        orcamentoDia: orcDia, dias, inicio: new Date(now - decorrido * day).toISOString().slice(0, 10),
        investimento: invest, impressoes, cliques, leads: leadsC, conversoes: conv, receita: conv * ticket,
        texto, publico,
        lgpd: { consentimento: nome !== 'Pele perfeita garantida', optout: nome !== 'Volta às aulas Speak Up' && nome !== 'Pele perfeita garantida', retencaoMeses: nome === 'Pele perfeita garantida' ? 60 : 12, finalidade: 'Captação de interessados no serviço anunciado' },
        parceria: false,
        status: ativa ? 'ativa' : 'pausada',
        criativoId: null, copyId: null,
        criadoEm: now - (decorrido + 2) * day
      };
    }

    const activity = [
      { t: now - 2 * 3600000, txt: 'Modelo preditivo re-treinado com a base de leads históricos.' },
      { t: now - 5 * 3600000, txt: 'Campanha "Verão Força Total" recebeu parecer FAVORÁVEL.' },
      { t: now - 26 * 3600000, txt: 'Conta Meta conectada pelo operador.' }
    ];

    return {
      version: 3,
      leads, clients, campaigns,
      copies: [], creatives: [], audits: [], acceptances: [],
      networks: {
        meta: { conectado: true, conta: 'act_2291•••4410', desde: now - 26 * 3600000 },
        google: { conectado: true, conta: '482-•••-9031', desde: now - 40 * day },
        tiktok: { conectado: false },
        linkedin: { conectado: false }
      },
      activity,
      settings: { geminiKey: '', geminiModel: 'gemini-2.5-flash' }
    };
  };
})();
