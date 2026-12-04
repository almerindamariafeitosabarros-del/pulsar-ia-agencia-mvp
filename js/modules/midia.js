/* Módulo 4 — Criador de Vídeos e Imagens (renderização generativa em Canvas + conectores de API) */
(function () {
  const { esc, $, $$, ago } = P.ui;
  const FORMATS = {
    '9:16': { w: 360, h: 640, nome: 'Stories / Reels / TikTok', real: '1080×1920' },
    '1:1': { w: 420, h: 420, nome: 'Feed quadrado', real: '1080×1080' },
    '4:5': { w: 400, h: 500, nome: 'Feed retrato', real: '1080×1350' },
    '16:9': { w: 640, h: 360, nome: 'YouTube / LinkedIn', real: '1920×1080' }
  };
  const PALETTES = {
    pulsar: ['#2a1a8f', '#7c5cff', '#22d3ee', '#ffffff'],
    sunset: ['#7a1f3d', '#f43f5e', '#f59e0b', '#ffffff'],
    ocean: ['#0c3a5b', '#0ea5e9', '#34d399', '#ffffff'],
    clinic: ['#e6f4f1', '#5eead4', '#0f766e', '#073b3a']
  };
  const APIS = {
    local: { nome: 'Motor generativo local (Canvas)', mock: false },
    imagen: { nome: 'Google Imagen / Gemini (via API)', mock: true, endpoint: 'POST https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict' },
    sd: { nome: 'Stable Diffusion (Replicate)', mock: true, endpoint: 'POST https://api.replicate.com/v1/predictions' },
    runway: { nome: 'Runway Gen-4 (vídeo)', mock: true, endpoint: 'POST https://api.dev.runwayml.com/v1/image_to_video' }
  };
  let anim = null, cfg = null, playing = false, t0 = 0;

  P.views.midia = {
    leave() { cancelAnimationFrame(anim); playing = false; },
    render(app, params) {
      const s = P.store.s;
      const copy = params.copy ? P.store.copy(params.copy) : null;
      const lines = copy ? copy.texto.split('\n').map(x => x.trim()).filter(Boolean) : [];
      const bullets = lines.filter(l => /^(✅|•|-)/.test(l)).map(l => l.replace(/^(✅|•|-)\s*/, '')).slice(0, 3);
      app.innerHTML = `
      <div class="page-head">
        <div><div class="eyebrow">Módulo 4 · Mídia & Vídeo</div><h1>Produção visual automatizada</h1>
        <p>Configure formato, proporção, duração e o objetivo da peça no funil. Conecte a uma IA generativa (Imagen, Stable Diffusion, Runway) ou use o motor local — clique em <b>Criar</b> para gerar a peça.</p></div>
      </div>
      <div class="grid g-2" style="grid-template-columns: minmax(0,1fr) minmax(0,1.1fr);align-items:start">
        <div class="card">
          <div class="field"><label>Tipo de peça</label><div class="seg" id="m-tipo"><button type="button" data-v="imagem" class="${params.tipo === 'video' ? '' : 'on'}">🖼️ Imagem</button><button type="button" data-v="video" class="${params.tipo === 'video' ? 'on' : ''}">🎬 Vídeo</button></div></div>
          <div class="field"><label>Formato e proporção</label><div class="chips" data-single id="m-fmt">${Object.entries(FORMATS).map(([k, f], i) => `<span class="chip ${i === 0 ? 'on' : ''}" data-v="${k}"><b>${k}</b> · ${f.nome}</span>`).join('')}</div></div>
          <div class="field" id="dur-field"><label>Duração do vídeo</label><div class="seg" id="m-dur"><button type="button" data-v="15" class="on">15s</button><button type="button" data-v="30">30s</button><button type="button" data-v="60">60s</button></div></div>
          <div class="field"><label>Objetivo da peça no funil</label><div class="chips" data-single id="m-obj">
            <span class="chip on" data-v="topo">🧲 Topo · atração</span><span class="chip" data-v="meio">💡 Meio · retenção</span><span class="chip" data-v="fundo">💰 Fundo · conversão</span></div></div>
          <div class="field"><label for="m-copy">Copy da biblioteca (Módulo 3)</label><select id="m-copy"><option value="">— Escrever manualmente —</option>${s.copies.map(c => `<option value="${c.id}" ${copy && copy.id === c.id ? 'selected' : ''}>${esc(c.titulo.slice(0, 60))}</option>`).join('')}</select></div>
          <div class="field"><label for="m-head">Título / gancho</label><input type="text" id="m-head" value="${esc(copy ? lines[0] : 'Seu sorriso de volta em poucas sessões')}" /></div>
          <div class="field"><label for="m-bul">Benefícios (um por linha)</label><textarea id="m-bul" rows="3">${esc(bullets.length ? bullets.join('\n') : 'Avaliação gratuita com especialista\nMais de 500 pacientes atendidos\nParcele em 3x sem juros')}</textarea></div>
          <div class="row">
            <div class="field"><label for="m-price">Preço / oferta</label><input type="text" id="m-price" value="${esc(copy?.preco || 'R$ 99')}" /></div>
            <div class="field"><label for="m-cta">CTA</label><input type="text" id="m-cta" value="${esc(copy?.cta ? copy.cta.replace(/[.!]$/, '').slice(0, 32) : 'Agende pelo WhatsApp')}" /></div>
          </div>
          <div class="row">
            <div class="field"><label for="m-brand">Marca</label><select id="m-brand">${s.clients.map(c => `<option value="${c.id}" ${copy && copy.clienteId === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
            <div class="field"><label for="m-pal">Paleta</label><select id="m-pal"><option value="pulsar">Pulsar (roxo/ciano)</option><option value="sunset">Sunset (quente)</option><option value="ocean">Ocean (frio)</option><option value="clinic">Clínica (claro)</option></select></div>
          </div>
          <div class="field"><label for="m-api">Conexão com IA / API</label><select id="m-api">${Object.entries(APIS).map(([k, a]) => `<option value="${k}">${a.nome}${a.mock ? ' — simulação (mock)' : ''}</option>`).join('')}</select></div>
          <button class="btn btn-primary btn-block btn-lg" id="m-create">✦ Criar peça</button>
        </div>

        <div>
          <div class="card">
            <div class="flex between mb"><h3 style="margin:0">Pré-visualização</h3><span class="badge b-gray" id="m-info">aguardando</span></div>
            <div class="preview-stage" id="stage"><div class="empty" style="border:0">Clique em <b>Criar peça</b> para gerar o criativo.</div></div>
            <div id="m-api-log" class="hidden mt"></div>
            <div class="flex mt hidden" id="m-actions">
              <button class="btn btn-sm hidden" id="m-play">⏸ Pausar</button>
              <button class="btn btn-sm" id="m-dl">⬇ Baixar</button>
              <button class="btn btn-sm" id="m-save">💾 Salvar na biblioteca</button>
              <button class="btn btn-sm btn-primary" id="m-camp">🚀 Usar em campanha</button>
            </div>
          </div>
          <div class="card mt" id="cr-lib"></div>
        </div>
      </div>`;
      P.ui.bindChips(app);
      const renderLib = () => {
        $('#cr-lib').innerHTML = `<h3>Biblioteca de criativos <small class="muted">${s.creatives.length}</small></h3>
          ${s.creatives.length ? `<div class="lib-grid">${s.creatives.slice().reverse().slice(0, 8).map(c => `<div class="lib-item">${c.thumb ? `<img src="${c.thumb}" alt="">` : '<div class="empty" style="padding:20px">🎞️</div>'}<b style="color:var(--text)">${c.tipo === 'video' ? '🎬 ' + c.duracao + 's' : '🖼️'} ${c.formato}</b><br>${esc(c.objetivo)} · ${ago(c.t)}</div>`).join('')}</div>` : '<div class="empty">Nenhum criativo salvo.</div>'}`;
      };
      renderLib();
      const syncDur = () => $('#dur-field').classList.toggle('hidden', P.ui.chipVal($('#m-tipo')) !== 'video');
      $('#m-tipo').addEventListener('change', syncDur); syncDur();
      if (copy) $('#m-pal').value = copy.clienteId === 'C1' || copy.clienteId === 'C9' ? 'clinic' : 'pulsar';
      $('#m-copy').onchange = (e) => { location.hash = '#/midia' + (e.target.value ? '?copy=' + e.target.value : ''); };

      $('#m-create').onclick = async () => {
        cancelAnimationFrame(anim); playing = false;
        const c = P.store.client($('#m-brand').value);
        cfg = {
          tipo: P.ui.chipVal($('#m-tipo')), formato: P.ui.chipVal($('#m-fmt')), duracao: +P.ui.chipVal($('#m-dur')), objetivo: P.ui.chipVal($('#m-obj')),
          head: $('#m-head').value.trim(), bullets: $('#m-bul').value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 3),
          price: $('#m-price').value.trim(), cta: $('#m-cta').value.trim(), marca: c.nome, clienteId: c.id, pal: $('#m-pal').value, api: $('#m-api').value,
          copyId: $('#m-copy').value || null
        };
        const api = APIS[cfg.api];
        const log = $('#m-api-log');
        const btn = $('#m-create'); btn.disabled = true;
        if (api.mock) {
          const payload = buildPayload(cfg);
          log.classList.remove('hidden');
          const steps = ['Autenticando na API…', 'Enviando prompt e parâmetros…', 'Modelo gerando a peça…', 'Recebendo e pós-processando…'];
          for (let i = 0; i < steps.length; i++) {
            log.innerHTML = `<div class="prompt-box">${esc(api.endpoint)}\n${esc(JSON.stringify(payload, null, 2))}</div><p class="mt-s"><b>${steps[i]}</b></p><div class="bar"><span style="width:${(i + 1) * 25}%"></span></div>`;
            await new Promise(r => setTimeout(r, 450));
          }
          log.innerHTML = `<div class="prompt-box">${esc(api.endpoint)}\n${esc(JSON.stringify(payload, null, 2))}</div><p class="mt-s" style="font-size:.82rem"><span class="badge b-amber">simulação</span> Requisição montada no formato da API real; a renderização é feita localmente pelo motor generativo (mock) — para produção, basta inserir a chave e trocar o retorno.</p>`;
        } else { log.classList.add('hidden'); await new Promise(r => setTimeout(r, 300)); }
        btn.disabled = false;
        mountCanvas();
      };

      function mountCanvas() {
        const f = FORMATS[cfg.formato];
        const stage = $('#stage');
        stage.innerHTML = `<div class="${cfg.formato === '9:16' ? 'phone' : ''}"><canvas id="cv" width="${f.w * 2}" height="${f.h * 2}" style="width:${f.w}px;aspect-ratio:${f.w}/${f.h}"></canvas></div>`;
        const cv = $('#cv'), ctx = cv.getContext('2d');
        ctx.scale(2, 2);
        $('#m-info').textContent = `${cfg.tipo === 'video' ? 'Vídeo ' + cfg.duracao + 's' : 'Imagem'} · ${cfg.formato} (${f.real}) · ${cfg.objetivo}`;
        $('#m-info').className = 'badge b-purple';
        $('#m-actions').classList.remove('hidden');
        $('#m-play').classList.toggle('hidden', cfg.tipo !== 'video');
        $('#m-dl').textContent = cfg.tipo === 'video' ? '⬇ Exportar .webm' : '⬇ Baixar PNG';
        if (cfg.tipo === 'video') {
          playing = true; t0 = performance.now(); $('#m-play').textContent = '⏸ Pausar';
          let pausedAt = 0;
          const loop = (now) => {
            if (!playing) return;
            const t = ((now - t0) / 1000) % cfg.duracao;
            draw(ctx, f.w, f.h, cfg, t);
            anim = requestAnimationFrame(loop);
          };
          anim = requestAnimationFrame(loop);
          $('#m-play').onclick = () => {
            if (playing) { playing = false; pausedAt = performance.now(); $('#m-play').textContent = '▶ Reproduzir'; }
            else { playing = true; t0 += performance.now() - pausedAt; $('#m-play').textContent = '⏸ Pausar'; anim = requestAnimationFrame(loop); }
          };
        } else draw(ctx, f.w, f.h, cfg, null);

        $('#m-dl').onclick = () => cfg.tipo === 'video' ? exportVideo(cv) : download(cv.toDataURL('image/png'), 'pulsar-criativo.png');
        const save = () => {
          const th = document.createElement('canvas'); th.width = 160; th.height = 160;
          const tc = th.getContext('2d'); const sc = Math.max(160 / cv.width, 160 / cv.height);
          tc.drawImage(cv, (160 - cv.width * sc) / 2, (160 - cv.height * sc) / 2, cv.width * sc, cv.height * sc);
          const item = { id: P.store.uid('CR'), t: Date.now(), tipo: cfg.tipo, formato: cfg.formato, duracao: cfg.duracao, objetivo: cfg.objetivo, head: cfg.head, clienteId: cfg.clienteId, copyId: cfg.copyId, api: APIS[cfg.api].nome, thumb: th.toDataURL('image/jpeg', 0.6) };
          s.creatives.push(item); P.store.log(`Criativo ${item.tipo} ${item.formato} (${item.objetivo}) salvo.`); P.store.save();
          return item;
        };
        $('#m-save').onclick = () => { save(); P.ui.toast('Criativo salvo na biblioteca.', 'success'); renderLib(); };
        $('#m-camp').onclick = () => { const it = save(); location.hash = `#/gestor?novo=1&criativo=${it.id}${cfg.copyId ? '&copy=' + cfg.copyId : ''}`; };
      }

      function exportVideo(cv) {
        if (!cv.captureStream || typeof MediaRecorder === 'undefined') return P.ui.toast('Seu navegador não suporta exportação de vídeo.', 'error');
        const stream = cv.captureStream(30);
        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4e6 });
        const chunks = [];
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        rec.onstop = () => { download(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })), 'pulsar-video.webm'); P.ui.toast('Vídeo exportado!', 'success'); };
        t0 = performance.now(); if (!playing) $('#m-play').click();
        rec.start();
        P.ui.toast(`Gravando ${cfg.duracao}s de vídeo… aguarde.`, 'info', cfg.duracao * 1000);
        setTimeout(() => rec.stop(), cfg.duracao * 1000);
      }
    }
  };

  function download(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }

  function buildPayload(c) {
    const prompt = `Criativo publicitário ${c.formato} para ${c.marca}, objetivo ${c.objetivo} de funil. Título: "${c.head}". Estilo moderno, alto contraste, paleta ${c.pal}, espaço para texto, sem pessoas reais identificáveis, sem crianças.`;
    if (c.api === 'imagen') return { instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio: c.formato, personGeneration: 'dont_allow' } };
    if (c.api === 'sd') return { version: 'stability-ai/sdxl', input: { prompt, aspect_ratio: c.formato, negative_prompt: 'texto ilegível, marcas d\'água, rostos reais' } };
    return { model: 'gen4_turbo', promptText: prompt, ratio: c.formato === '9:16' ? '720:1280' : '1280:720', duration: Math.min(10, c.duracao) };
  }

  // ---------------- Motor de renderização ----------------
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/); const out = []; let line = '';
    words.forEach(w => { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test; });
    if (line) out.push(line);
    return out;
  }
  function textBlock(ctx, text, x, y, maxW, size, weight, color, align = 'center', lh = 1.15, maxLines = 4) {
    ctx.font = `${weight} ${size}px Inter, Segoe UI, Arial, sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top';
    let lines = wrap(ctx, text, maxW);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] += '…'; }
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * size * lh));
    return y + lines.length * size * lh;
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  function background(ctx, W, H, pal, t) {
    const [a, b, c] = PALETTES[pal];
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const k = t == null ? 0 : t;
    ctx.globalAlpha = .35;
    [[.85, .12, .45], [.1, .85, .55], [.6, .6, .25]].forEach(([x, y, r], i) => {
      const rg = ctx.createRadialGradient(W * x + Math.sin(k + i) * 20, H * y + Math.cos(k * .8 + i) * 20, 0, W * x, H * y, Math.max(W, H) * r);
      rg.addColorStop(0, c); rg.addColorStop(1, 'transparent'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    });
    ctx.globalAlpha = 1;
  }
  function brandTag(ctx, W, H, c, fg) {
    ctx.font = `700 ${Math.max(11, W * 0.032)}px Inter, Arial`; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = fg;
    ctx.globalAlpha = .9; ctx.fillText('● ' + c.marca, W * 0.06, H * 0.05 + (c.tipo === 'video' ? 10 : 0)); ctx.globalAlpha = 1;
  }
  function ctaButton(ctx, W, y, label, pal, scale = 1) {
    const [, , acc, fg] = PALETTES[pal];
    const fs = Math.max(12, W * 0.045) * scale;
    ctx.font = `800 ${fs}px Inter, Arial`;
    const tw = Math.min(W * 0.84, ctx.measureText(label).width + fs * 2.4), th = fs * 2.4;
    roundRect(ctx, (W - tw) / 2, y, tw, th, th / 2); ctx.fillStyle = pal === 'clinic' ? '#0f766e' : '#ffffff'; ctx.fill();
    ctx.fillStyle = pal === 'clinic' ? '#ffffff' : PALETTES[pal][0]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label + ' →', W / 2, y + th / 2 + 1);
    return y + th;
  }

  function draw(ctx, W, H, c, t) {
    const pal = c.pal, fg = PALETTES[pal][3], acc = PALETTES[pal][2];
    ctx.clearRect(0, 0, W, H);
    background(ctx, W, H, pal, t);
    const m = W * 0.08, maxW = W - m * 2, base = Math.min(W, H);
    if (t == null) return drawStatic(ctx, W, H, c, m, maxW, base, fg, acc);

    // ---- Vídeo: 4 cenas ----
    const D = c.duracao, scenes = c.objetivo === 'topo' ? [0.3, 0.3, 0.2, 0.2] : c.objetivo === 'meio' ? [0.2, 0.4, 0.2, 0.2] : [0.2, 0.25, 0.2, 0.35];
    let acc0 = 0, idx = 0, local = 0;
    for (let i = 0; i < 4; i++) { const len = scenes[i] * D; if (t < acc0 + len || i === 3) { idx = i; local = (t - acc0) / len; break; } acc0 += len; }
    // barras de progresso estilo Stories
    const bw = (W - m * 2 - 9) / 4;
    for (let i = 0; i < 4; i++) {
      roundRect(ctx, m + i * (bw + 3), 10, bw, 3, 2); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
      const fill = i < idx ? 1 : i === idx ? Math.min(1, local) : 0;
      if (fill) { roundRect(ctx, m + i * (bw + 3), 10, bw * fill, 3, 2); ctx.fillStyle = fg; ctx.fill(); }
    }
    brandTag(ctx, W, H, c, fg);
    const inA = ease(local * 3.5), slide = (1 - inA) * 30;
    ctx.globalAlpha = inA;
    const cy = H * 0.3;
    if (idx === 0) {
      const sc = 1 + 0.06 * Math.sin(local * Math.PI);
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -H / 2);
      textBlock(ctx, c.objetivo === 'fundo' ? '⚡ OFERTA' : c.objetivo === 'meio' ? '💡 VOCÊ SABIA?' : '👀 PARE TUDO', W / 2, cy - base * .1 + slide, maxW, base * 0.05, 800, acc);
      textBlock(ctx, c.head, W / 2, cy + slide, maxW, base * 0.085, 900, fg, 'center', 1.12, 5);
      ctx.restore();
    } else if (idx === 1) {
      textBlock(ctx, 'Por que escolher a gente', W / 2, H * 0.2, maxW, base * 0.055, 800, fg);
      c.bullets.forEach((b, i) => {
        const a = ease((local - i * 0.2) * 3); ctx.globalAlpha = a;
        const y = H * 0.34 + i * base * 0.2;
        roundRect(ctx, m, y + (1 - a) * 20, maxW, base * 0.16, 14); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
        textBlock(ctx, '✓  ' + b, m + 16, y + (1 - a) * 20 + base * 0.045, maxW - 32, base * 0.045, 700, fg, 'left', 1.15, 2);
      });
    } else if (idx === 2) {
      textBlock(ctx, '★★★★★', W / 2, H * 0.3 + slide, maxW, base * 0.09, 900, '#fbbf24');
      textBlock(ctx, '“Atendimento incrível, recomendo de olhos fechados!”', W / 2, H * 0.3 + base * 0.14 + slide, maxW, base * 0.055, 600, fg, 'center', 1.2, 4);
      textBlock(ctx, 'Nota 4,9 no Google', W / 2, H * 0.62, maxW, base * 0.04, 700, acc);
    } else {
      let y = textBlock(ctx, c.head, W / 2, H * 0.22, maxW, base * 0.06, 800, fg, 'center', 1.15, 3);
      if (c.price) {
        const pulse = 1 + 0.05 * Math.sin(t * 6);
        ctx.save(); ctx.translate(W / 2, y + base * 0.16); ctx.scale(pulse, pulse);
        textBlock(ctx, c.price, 0, -base * 0.07, maxW, base * 0.15, 900, acc); ctx.restore();
        y += base * 0.3;
      }
      ctaButton(ctx, W, Math.min(H * 0.8, y + 10), c.cta, pal);
    }
    ctx.globalAlpha = 1;
    // legenda de duração
    ctx.font = `600 10px Inter, Arial`; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillText(`${Math.floor(t)}s / ${D}s · Cena ${idx + 1}/4`, W - m, H - 10);
  }

  function drawStatic(ctx, W, H, c, m, maxW, base, fg, acc) {
    brandTag(ctx, W, H, c, fg);
    const wide = W > H;
    if (c.objetivo === 'topo') {
      textBlock(ctx, '👀', W / 2, H * 0.16, maxW, base * 0.14, 400, fg);
      let y = textBlock(ctx, c.head, W / 2, H * 0.36, maxW, base * (wide ? 0.09 : 0.1), 900, fg, 'center', 1.1, 5);
      textBlock(ctx, c.bullets[0] || '', W / 2, y + 14, maxW * 0.9, base * 0.045, 500, fg, 'center', 1.25, 2);
      textBlock(ctx, 'Arraste para o lado →', W / 2, H * 0.88, maxW, base * 0.038, 700, acc);
    } else if (c.objetivo === 'meio') {
      let y = textBlock(ctx, c.head, wide ? m : W / 2, H * 0.14, wide ? maxW * 0.6 : maxW, base * 0.075, 900, fg, wide ? 'left' : 'center', 1.12, 3);
      y = Math.max(y + 16, wide ? H * 0.14 : y + 16);
      c.bullets.forEach((b, i) => {
        const bx = wide ? W * 0.55 : m, bwid = wide ? W * 0.37 : maxW, yy = wide ? H * 0.16 + i * base * 0.24 : y + i * base * 0.17;
        roundRect(ctx, bx, yy, bwid, base * (wide ? 0.2 : 0.14), 14); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
        textBlock(ctx, `${i + 1}. ${b}`, bx + 14, yy + base * 0.035, bwid - 28, base * 0.042, 700, fg, 'left', 1.15, 2);
      });
      ctaButton(ctx, W, H - base * 0.2, 'Saiba mais', c.pal, 0.85);
    } else {
      roundRect(ctx, W - m - base * 0.34, H * 0.08 + 18, base * 0.34, base * 0.08, 10); ctx.fillStyle = '#ef4444'; ctx.fill();
      textBlock(ctx, 'TEMPO LIMITADO', W - m - base * 0.17, H * 0.08 + 18 + base * 0.024, base * 0.32, base * 0.032, 900, '#fff');
      let y = textBlock(ctx, c.head, W / 2, H * (wide ? 0.25 : 0.24), maxW, base * 0.07, 900, fg, 'center', 1.12, 3);
      if (c.price) { textBlock(ctx, 'por apenas', W / 2, y + 12, maxW, base * 0.04, 600, fg); y = textBlock(ctx, c.price, W / 2, y + 12 + base * 0.05, maxW, base * 0.16, 900, acc) + 6; }
      if (!wide) c.bullets.slice(0, 2).forEach((b, i) => { y = textBlock(ctx, '✓ ' + b, W / 2, y + 6, maxW, base * 0.038, 600, fg, 'center', 1.2, 1); });
      ctaButton(ctx, W, Math.min(H - base * 0.2, y + 18), c.cta, c.pal);
    }
  }
})();
