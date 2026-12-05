# ✦ Pulsar IA — Agência de Marketing Digital com IA (MVP)

> Projeto Prático Final · Marketing Digital (Optativa) · Engenharia da Computação com IA · Turma EC2026.2 (Modulado) · UNI-CET · Prof. Me. Juaceli Soares da Costa Junior

**Pulsar IA** é uma agência de marketing digital movida a Inteligência Artificial, focada em **negócios locais de Teresina e do Nordeste** (clínicas, academias, comércio e serviços).
**Proposta de valor:** *“Marketing que pensa, cria e cumpre a lei.”* A plataforma prevê quem vai comprar, gera copy e criativos, gerencia o tráfego orgânico e pago e **só deixa uma campanha ir ao ar depois de passar pela auditoria LGPD/ECA Digital**.

---

## 🚀 Como rodar

**🌐 Site publicado:** https://pulsar-ia.netlify.app

Não precisa instalar nada nem compilar.

- **Local:** abra o `index.html` no navegador (Chrome, Edge ou Firefox).
- **Publicado:** ative o GitHub Pages (Settings → Pages → *Deploy from a branch* → `main` → `/ (root)`). Também funciona arrastando a pasta para o Netlify (app.netlify.com/drop) ou com `vercel` na raiz.

**Contas de demonstração** (também têm botão de acesso rápido na tela de login):

| Perfil | E-mail | Senha | Permissões |
|---|---|---|---|
| Operador da agência | `operador@pulsar.ia` | `pulsar123` | Acesso total: ativa campanhas, conecta redes, assina aceites |
| Cliente | `cliente@pulsar.ia` | `cliente123` | Vê tudo; não pode ativar campanhas nem assinar aceites |

> ⚙ **Gemini API (opcional):** no ícone ⚙ do topo, cole uma chave gratuita do Google AI Studio para gerar copy com um LLM real. Sem chave, um motor estruturado local gera respostas que mudam conforme os filtros. Em ⚙ também dá para **resetar os dados demo**.

---

## 🧭 Arquitetura

```
                ┌──────────── Módulo 0: Login (sessão simulada, 8h, 2 perfis) ────────────┐
                │                                                                         │
 Módulo 1 ──▶ Módulo 2 ◀───────────── métricas das campanhas ─────────────┐               │
 Home &       CRM-IA                                                      │               │
 Catálogo     (dashboard + modelo preditivo)                              │               │
 (captura        │ insight / lead → "gerar copy para este perfil"         │               │
  de leads)      ▼                                                        │               │
             Módulo 3 ──── copy ───▶ Módulo 4 ──── criativo ───▶ Módulo 5 ─┘               │
             Copy & Story            Mídia & Vídeo              Gestor de Ads              │
                                                                   │  ▲                    │
                                                    "Ativar" só se │  │ parecer + aceite   │
                                                                   ▼  │                    │
                                                                Módulo 6 Auditoria ────────┘
```

**Stack:** HTML5 + CSS3 + JavaScript puro (SPA com roteamento por hash), sem dependências externas.
**Persistência:** LocalStorage (estado da agência + sessão). **Gráficos:** SVG gerado em JS. **Mídia:** Canvas 2D + MediaRecorder (exporta `.webm`). **IA:** regressão logística treinada no navegador + motor de copy estruturado + Google Gemini API opcional.

```
index.html               app shell (topo, menu lateral, área principal)
css/styles.css           design system (tema escuro, responsivo)
js/data.js               seed determinístico: 1.240 leads, 12 clientes, 6 campanhas, planos
js/store.js              estado global, LocalStorage, sessão/login
js/ui.js                 formatação, toasts, modais, gráficos SVG (barras, linhas, rosca, gauge)
js/ai.js                 modelo preditivo, motor de copy, cliente Gemini API
js/audit-engine.js       13 regras de conformidade (LGPD, ECA Digital, CDC, anti-stalking…)
js/modules/*.js          um arquivo por módulo (home, login, crm, copy, midia, gestor, auditoria)
js/app.js                roteador, proteção de rotas, configurações
```

### Os 6 módulos (+ login)

| # | Módulo | O que tem |
|---|---|---|
| 0 | **Login** | Autenticação simulada com sessão de 8 h, 2 perfis, rotas internas protegidas (redireciona e volta para a página pedida). |
| 1 | **Home & Catálogo** | Landing page com proposta de valor, os 6 módulos, 3 pacotes (Pulso Start/Growth/Pro IA), serviços avulsos, depoimentos, FAQ e formulário de diagnóstico **com consentimento LGPD**. O lead captado entra direto no CRM. |
| 2 | **CRM-IA & Dashboard** | KPIs (leads, churn, conversão projetada, investimento, ROI), gráficos semanais, por canal, pipeline e funil. **Regressão logística treinada no navegador** (acurácia/AUC visíveis, botão re-treinar), pesos do modelo, **insight preditivo calculado dos dados** (“+3 interações em vídeo → X% mais conversão”), **simulador de cenários**, tabela de leads com score IA e **fluxo de decisão** (explica o score, recomenda a próxima ação, aplica a ação, avança o estágio), risco de churn por cliente com plano de retenção, campanhas e atividade. |
| 3 | **Copy & Story** | Tipo (post, roteiro de Reels, anúncio, Stories), objetivo (tráfego/conversão/engajamento), 8 gatilhos mentais, oferta (preço, ancoragem, condições, garantia, prazo), tom de voz. **Gerar prompt** (estruturado, com regras éticas) e **Criar** (3 variações A/B/C, editáveis), pré-checagem ética do texto, biblioteca e envio para Mídia/Gestor. |
| 4 | **Mídia & Vídeo** | Imagem ou vídeo, proporções 9:16, 1:1, 4:5 e 16:9, duração de 15/30/60 s, objetivo de funil (topo/meio/fundo, cada um com seu layout), paletas, conexão com IA/API (motor local ou payloads reais para Imagen, Stable Diffusion e Runway em modo mock). Gera a peça em Canvas, vídeo animado em 4 cenas no estilo Stories, download em PNG e exportação em **.webm**. |
| 5 | **Gestor de Ads** | Alternância orgânico/pago, credenciais de Meta, Google, TikTok e LinkedIn (OAuth simulado, só guarda o ID mascarado), criação e edição de campanhas com segmentação e privacidade, **chave On/Off “Ativar”** com status visual e métricas de veiculação em tempo real. A ativação é **bloqueada** sem conta conectada ou sem parecer favorável com aceite. Editar uma campanha no ar pausa a campanha até ela ser auditada de novo. |
| 6 | **Auditoria & Ética** | Varredura automática de 13 regras: LGPD (base legal, dados sensíveis, opt-out, finalidade/retenção), ECA Digital (perfilamento de menores), CONANDA 163 (apelo infantil), anti-stalking (Lei 14.132/2021: geolocalização precisa e frequência), invasão de privacidade no texto, CDC/CONAR (promessa enganosa, urgência falsa, identificação de publi) e categorias proibidas pelas plataformas. Emite **selo verde (favorável)** ou **selo vermelho (desfavorável, tráfego bloqueado)**, mostra os avisos com a correção sugerida, faz a **readequação automática com IA**, registra o **aceite** do operador (termo + assinatura + protocolo com hash) e verifica textos avulsos. |

---

## 🎬 Roteiro de demonstração (8–10 min)

Roteiro completo, com as falas de cada integrante, tempos, plano B e perguntas da banca: [`docs/ROTEIRO-APRESENTACAO.md`](docs/ROTEIRO-APRESENTACAO.md). Versão resumida em tabela: [`docs/PITCH.md`](docs/PITCH.md). Fluxo ponta a ponta:
1. Home → plano Growth → formulário com consentimento → lead criado.
2. Login como operador → **CRM-IA**: KPIs, insight preditivo, simulador, lead → explicação do score → aplicar ação → avançar estágio.
3. “Gerar copy para esse público” → **Copy**: gatilhos e oferta → Gerar prompt → Criar → variação B → Criar mídia.
4. **Mídia**: vídeo 9:16, 15 s, fundo de funil, Runway (mock) → Criar → Usar em campanha.
5. **Gestor**: campanha pré-preenchida → criar → enviada para a Auditoria.
6. **Auditoria**: varredura → selo verde → aceite. Abrir “Pele perfeita garantida” → selo vermelho → readequar com IA → selo verde.
7. Voltar ao **Gestor** → tentar ativar “Rodízio de Domingo” (bloqueada, sem auditoria) → ativar a nova campanha → métricas ao vivo.

---

## 👥 Equipe

| Integrante | Papel no projeto |
|---|---|
| **Almerinda Barros** | Módulo 1 (Home & Catálogo) e Login: proposta de valor, planos, captura de leads com LGPD e UI/UX |
| **João Henrique** | Módulo 2 (CRM-IA): dashboard, modelo preditivo, simulador e fluxo de decisão |
| **Pedro Henrique** | Módulos 3 e 4 (Copy & Story e Mídia & Vídeo): gerador de copy, prompts, integração Gemini e criativos |
| **José Mauricio Paraíba** | Módulos 5 e 6 (Gestor de Ads e Auditoria): campanhas, credenciais das redes, regras LGPD/ECA Digital e pareceres |

## ⚠️ Observações

- Todos os dados (leads, clientes, campanhas e métricas) são **simulados** e gerados por seed determinístico. Integrações com as redes e com as APIs de mídia são **mocks** que já montam requisições no formato real.
- A auditoria é uma **ferramenta educacional** de apoio à decisão e não substitui um parecer jurídico.
