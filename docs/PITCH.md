# 🎤 Pitch Pulsar IA: roteiro de 8 a 10 minutos

**Divisão:** A = integrante 1 · B = integrante 2 (cada um fala ~50%).
> Roteiro completo, com as falas: [`ROTEIRO-APRESENTACAO.md`](ROTEIRO-APRESENTACAO.md).

**Antes de começar:** abra o site, clique em ⚙ e depois em **Resetar dados demo**, e saia da conta.

| Tempo | Quem | Tela | Fala / ação |
|---|---|---|---|
| 0:00–1:00 | A | Home | **Problema:** o negócio local investe em anúncio sem saber quem vai comprar e corre risco jurídico (LGPD, ECA Digital). **Solução:** a Pulsar IA, “marketing que pensa, cria e cumpre a lei”. Mostrar a proposta de valor e o painel ao vivo. |
| 1:00–2:00 | A | Catálogo + formulário | Os 3 pacotes com ancoragem no “Mais vendido”. Clicar em “Quero o Pulso Growth” e preencher o formulário. **Destacar o checkbox de consentimento LGPD.** Abrir “Ver no CRM-IA”. |
| 2:00–2:30 | A | Login | Rota protegida → login. Explicar os 2 perfis (operador × cliente) e a sessão com expiração. |
| 2:30–4:30 | B | CRM-IA | KPIs (aquisição 1.240+, churn, conversão projetada, ROI). **Modelo de regressão logística treinado no navegador**: acurácia, AUC e pesos. **Insight preditivo** do vídeo. **Simulador**: mexer nos sliders. Tabela → lead → por que esse score → **Aplicar ação** → **Avançar**. Clientes em risco → **Reter**. |
| 4:30–5:30 | B | Copy & Story | “Gerar copy para esse público” → gatilhos e oferta → **Gerar prompt** (mostrar as regras éticas no prompt) → **Criar** → variações A/B/C → pré-checagem ética. (Com chave: trocar para Gemini.) → **Criar mídia**. |
| 5:30–6:30 | A | Mídia & Vídeo | Vídeo, 9:16, 15 s, **fundo de funil**, Runway (mock) → **Criar**: mostrar o payload real da API e o vídeo em 4 cenas. Trocar para imagem 1:1 topo. → **Usar em campanha**. |
| 6:30–7:30 | A | Gestor de Ads | Formulário pré-preenchido com copy e criativo; segmentação e privacidade → criar. Mostrar as credenciais das redes e conectar o TikTok. |
| 7:30–9:00 | B | Auditoria | Varredura → **selo verde** → assinar o **termo de aceite** (protocolo). Abrir “Pele perfeita garantida” → **selo vermelho**: dados de saúde, raio de 0,5 km (stalking), “sabemos que você…”, “100% garantido” → **Readequar com IA** → selo verde. |
| 9:00–9:40 | B | Gestor | Tentar ativar “Rodízio de Domingo” → **bloqueada (sem auditoria)**. Ativar a nova campanha → “Veiculando” e métricas ao vivo. |
| 9:40–10:00 | A+B | Home | Fechamento: 6 módulos integrados, IA real no CRM, compliance como diferencial. Próximos passos: APIs reais (Meta Marketing API, Imagen) e backend (Supabase). |

## Perguntas prováveis

- **“A IA é de verdade?”** O CRM usa uma regressão logística treinada por gradiente descendente no próprio navegador, com 756 leads históricos; acurácia, AUC e pesos aparecem na tela. O copy pode usar a Gemini API (real) ou um motor estruturado que muda conforme os filtros.
- **“Como a auditoria decide?”** São 13 regras com severidade: qualquer risco alto, ou score abaixo de 60, dá parecer desfavorável. O parecer fica preso a uma assinatura (hash) do conteúdo, então se a campanha mudar, a auditoria fica desatualizada e a campanha é pausada.
- **“E a LGPD da própria plataforma?”** O formulário pede consentimento com finalidade, a política de privacidade traz o DPO, os tokens das redes não são guardados e a retenção é limitada.
- **“Por que Teresina e negócios locais?”** Ticket médio acessível, muita concorrência no Instagram e WhatsApp e pouca maturidade em dados e compliance, que é justamente a lacuna que a Pulsar ocupa.
