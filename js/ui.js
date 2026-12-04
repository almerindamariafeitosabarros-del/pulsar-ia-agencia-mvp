/* Utilitários de interface: formatação, toasts, modais e gráficos SVG */
(function () {
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = new Intl.NumberFormat('pt-BR');
  const cf = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  P.ui = {
    esc,
    $: (sel, root = document) => root.querySelector(sel),
    $$: (sel, root = document) => Array.from(root.querySelectorAll(sel)),
    num: (n) => nf.format(Math.round(n)),
    money: (n) => cf.format(n || 0),
    pct: (n, d = 1) => (n * 100).toFixed(d).replace('.', ',') + '%',
    dt: (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    ago(t) {
      const m = Math.round((Date.now() - t) / 60000);
      if (m < 1) return 'agora';
      if (m < 60) return `há ${m} min`;
      const h = Math.round(m / 60);
      if (h < 24) return `há ${h} h`;
      return `há ${Math.round(h / 24)} d`;
    },
    // Hash FNV-1a (protocolo de aceite)
    hash(str) {
      let h = 0x811c9dc5;
      for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
      return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
    },

    toast(msg, type = 'info', ms = 3800) {
      const box = document.getElementById('toasts');
      const el = document.createElement('div');
      el.className = 'toast ' + type;
      el.innerHTML = msg;
      box.appendChild(el);
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = '.3s'; setTimeout(() => el.remove(), 300); }, ms);
    },

    modal(html, onMount) {
      const back = document.createElement('div');
      back.className = 'modal-back';
      back.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
      document.body.appendChild(back);
      const close = () => back.remove();
      back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
      const onKey = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } };
      document.addEventListener('keydown', onKey);
      if (onMount) onMount(back.querySelector('.modal'), close);
      return close;
    },

    // Liga grupos de chips (multi ou único) e segmentados
    bindChips(root) {
      P.ui.$$('.chips[data-multi]', root).forEach(g => g.addEventListener('click', e => {
        const c = e.target.closest('.chip'); if (!c) return; c.classList.toggle('on'); g.dispatchEvent(new Event('change'));
      }));
      P.ui.$$('.chips[data-single], .seg', root).forEach(g => g.addEventListener('click', e => {
        const c = e.target.closest('.chip, button'); if (!c || !g.contains(c)) return;
        P.ui.$$('.on', g).forEach(x => x.classList.remove('on')); c.classList.add('on'); g.dispatchEvent(new Event('change'));
      }));
    },
    chipVals: (g) => P.ui.$$('.on', g).map(c => c.dataset.v),
    chipVal: (g) => { const o = g.querySelector('.on'); return o ? o.dataset.v : null; },

    // ---------- Gráficos SVG ----------
    barChart(data, { w = 520, h = 220, color = '#7c5cff', color2 = '#22d3ee', fmt = (v) => P.ui.num(v), series2 } = {}) {
      const pad = { l: 40, r: 10, t: 16, b: 30 };
      const max = Math.max(1, ...data.map(d => d.v), ...(series2 ? data.map(d => d.v2 || 0) : []));
      const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
      const bw = iw / data.length;
      let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img"><defs><linearGradient id="gb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color2}"/><stop offset="1" stop-color="${color}"/></linearGradient></defs>`;
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + ih - (ih * i) / 4;
        s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" stroke="#2a3060" stroke-dasharray="3 4"/><text x="${pad.l - 6}" y="${y + 4}" text-anchor="end">${fmt((max * i) / 4)}</text>`;
      }
      data.forEach((d, i) => {
        const x = pad.l + i * bw;
        const inner = series2 ? bw * 0.36 : bw * 0.62;
        const bh = (d.v / max) * ih;
        s += `<rect x="${x + (bw - (series2 ? inner * 2 + 4 : inner)) / 2}" y="${pad.t + ih - bh}" width="${inner}" height="${bh}" rx="5" fill="url(#gb)"><title>${esc(d.k)}: ${fmt(d.v)}</title></rect>`;
        if (series2) {
          const bh2 = ((d.v2 || 0) / max) * ih;
          s += `<rect x="${x + (bw - (inner * 2 + 4)) / 2 + inner + 4}" y="${pad.t + ih - bh2}" width="${inner}" height="${bh2}" rx="5" fill="#22c55e"><title>${esc(d.k)}: ${fmt(d.v2)}</title></rect>`;
        }
        s += `<text x="${x + bw / 2}" y="${h - 10}" text-anchor="middle">${esc(d.k)}</text>`;
      });
      return s + '</svg>';
    },

    lineChart(series, labels, { w = 620, h = 230, fmt = (v) => P.ui.num(v) } = {}) {
      const pad = { l: 40, r: 14, t: 16, b: 28 };
      const all = series.flatMap(s => s.data);
      const max = Math.max(1, ...all) * 1.1;
      const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
      const X = (i) => pad.l + (iw * i) / Math.max(1, labels.length - 1);
      const Y = (v) => pad.t + ih - (v / max) * ih;
      let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img">`;
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + ih - (ih * i) / 4;
        s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" stroke="#2a3060" stroke-dasharray="3 4"/><text x="${pad.l - 6}" y="${y + 4}" text-anchor="end">${fmt((max * i) / 4)}</text>`;
      }
      labels.forEach((l, i) => { if (labels.length < 14 || i % 2 === 0) s += `<text x="${X(i)}" y="${h - 8}" text-anchor="middle">${esc(l)}</text>`; });
      series.forEach((se, k) => {
        const pts = se.data.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
        if (k === 0) s += `<polygon points="${pad.l},${pad.t + ih} ${pts} ${X(se.data.length - 1)},${pad.t + ih}" fill="${se.color}" opacity=".12"/>`;
        s += `<polyline points="${pts}" fill="none" stroke="${se.color}" stroke-width="2.5" stroke-linejoin="round" ${se.dashed ? 'stroke-dasharray="6 5"' : ''}/>`;
        se.data.forEach((v, i) => { s += `<circle cx="${X(i)}" cy="${Y(v)}" r="3" fill="${se.color}"><title>${esc(labels[i])} — ${esc(se.name)}: ${fmt(v)}</title></circle>`; });
      });
      return s + '</svg>';
    },

    donut(parts, { size = 170, thick = 26, center = '' } = {}) {
      const total = parts.reduce((a, p) => a + p.v, 0) || 1;
      const r = (size - thick) / 2, c = 2 * Math.PI * r;
      let off = 0;
      let s = `<svg class="chart" viewBox="0 0 ${size} ${size}" style="max-width:${size}px;margin:auto">`;
      s += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#1c2142" stroke-width="${thick}"/>`;
      parts.forEach(p => {
        const len = (p.v / total) * c;
        s += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${p.color}" stroke-width="${thick}" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${size / 2} ${size / 2})"><title>${esc(p.k)}: ${P.ui.num(p.v)}</title></circle>`;
        off += len;
      });
      s += `<text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" style="fill:#e9ebff;font-size:20px;font-weight:800">${esc(center)}</text>`;
      return s + '</svg>';
    },

    gauge(p, label) {
      const size = 120, r = 48, c = 2 * Math.PI * r;
      const color = p >= 0.65 ? '#22c55e' : p >= 0.35 ? '#f59e0b' : '#ef4444';
      return `<svg class="score-ring" viewBox="0 0 ${size} ${size}">
        <circle cx="60" cy="60" r="${r}" fill="none" stroke="#1c2142" stroke-width="12"/>
        <circle cx="60" cy="60" r="${r}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 60 60)"/>
        <text x="60" y="58" text-anchor="middle" style="fill:#fff;font-size:24px;font-weight:900">${Math.round(p * 100)}%</text>
        <text x="60" y="78" text-anchor="middle" style="fill:#9aa0c8;font-size:10px">${esc(label || '')}</text></svg>`;
    }
  };
})();
