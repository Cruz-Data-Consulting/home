document.getElementById('year').textContent = new Date().getFullYear();

/* ===== Painéis Apps Script — dados fictícios, apenas visual ===== */
(() => {
  const ACC = '#22d3ee';
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fmt = (n, d = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const mi = n => n >= 1e6 ? fmt(n / 1e6, 1) + ' mi' : n >= 1e3 ? fmt(n / 1e3, 0) + ' mil' : fmt(n);
  const brl = n => 'R$ ' + mi(n);
  const pct = n => fmt(n, 1) + '%';
  const kpi = (l, v, d) => `<div class="kpi"><span>${l}</span><strong>${v}</strong>${d != null ? `<em class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${pct(Math.abs(d))} vs período ant.</em>` : ''}</div>`;

  /* ---------- gráficos SVG ---------- */
  function line(vals, labels, fmtV) {
    const W = 520, H = 190, L = 44, B = 22, T = 8, max = Math.max(...vals) * 1.1;
    const x = i => L + i * (W - L - 8) / (vals.length - 1), y = v => T + (H - T - B) * (1 - v / max);
    const pts = vals.map((v, i) => `${x(i)},${y(v)}`).join(' ');
    let g = '';
    for (let k = 0; k <= 3; k++) { const v = max * k / 3; g += `<line class="gridline" x1="${L}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${mi(v)}</text>`; }
    const step = Math.ceil(vals.length / 6);
    labels.forEach((l, i) => { if (i % step === 0) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${l}</text>`; });
    const hits = vals.map((v, i) => `<rect x="${x(i) - (W - L) / vals.length / 2}" y="${T}" width="${(W - L) / vals.length}" height="${H - T - B}" fill="transparent" data-tip="${labels[i]}: ${fmtV(v)}" data-x="${x(i)}" data-y="${y(v)}"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="ln">${g}
      <polygon points="${L},${y(0)} ${pts} ${x(vals.length - 1)},${y(0)}" fill="${ACC}" opacity=".08"/>
      <polyline points="${pts}" fill="none" stroke="${ACC}" stroke-width="2" stroke-linejoin="round"/>
      <circle class="dot" r="4" fill="${ACC}" stroke="#0b1224" stroke-width="2" opacity="0"/>${hits}</svg>`;
  }
  function hbars(rows, fmtV) {
    const W = 360, rowH = 26, L = 78, max = Math.max(...rows.map(r => r[1]));
    const H = rows.length * rowH;
    return `<svg viewBox="0 0 ${W} ${H}">` + rows.map(([l, v], i) => {
      const w = Math.max(4, (W - L - 60) * v / max), yy = i * rowH;
      return `<text x="${L - 8}" y="${yy + 16}" text-anchor="end">${l}</text>
        <rect x="${L}" y="${yy + 5}" width="${w}" height="14" rx="4" fill="${ACC}" opacity="${0.45 + 0.55 * v / max}" data-tip="${l}: ${fmtV(v)}"/>
        <text x="${L + w + 6}" y="${yy + 16}">${fmtV(v)}</text>`;
    }).join('') + '</svg>';
  }
  function vbars(vals, labels, fmtV) {
    const W = 520, H = 190, L = 44, B = 22, T = 8, max = Math.max(...vals) * 1.1, bw = (W - L - 8) / vals.length;
    const y = v => T + (H - T - B) * (1 - v / max);
    let g = '';
    for (let k = 0; k <= 3; k++) { const v = max * k / 3; g += `<line class="gridline" x1="${L}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${mi(v)}</text>`; }
    return `<svg viewBox="0 0 ${W} ${H}">${g}` + vals.map((v, i) => {
      const x0 = L + i * bw + 2, h = y(0) - y(v);
      return `<path d="M${x0},${y(0)} v${-(h - 4)} q0,-4 4,-4 h${bw - 12} q4,0 4,4 v${h - 4} z" fill="${ACC}" opacity="${i === vals.length - 1 ? 1 : .55}" data-tip="${labels[i]}: ${fmtV(v)}"/>
        <text x="${x0 + (bw - 4) / 2}" y="${H - 6}" text-anchor="middle">${labels[i]}</text>`;
    }).join('') + '</svg>';
  }

  /* ---------- Painel CRM ---------- */
  const dias = Array.from({ length: 30 }, (_, i) => { const d = new Date(2026, 10, 1 + i); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); });
  const gmvDia = dias.map((_, i) => 260e3 + 90e3 * Math.sin(i / 3) + rnd() * 80e3 + (i % 7 === 4 ? 120e3 : 0));
  const canais = [['Push', 5.8e6, 3.1], ['E-mail', 3.9e6, 2.4], ['WhatsApp', 0.9e6, 9.6], ['SMS', 1.2e6, 1.8], ['Web push', 0.4e6, 1.2], ['Onsite', 2.6e6, 4.4]];
  const pesoCanal = canais.map(([c, e, t]) => e * t * (0.9 + rnd() * 0.5));
  const somaPeso = pesoCanal.reduce((a, b) => a + b);
  const gmvCanal = canais.map((c, i) => [c[0], 9.6e6 * pesoCanal[i] / somaPeso]);
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const gmvMes = meses.map((_, i) => 6.2e6 + i * 0.35e6 + rnd() * 1.4e6 + (i === 10 ? 3.5e6 : 0));
  const campanhas = [
    ['Black Friday — Esquenta', 'Push', 2.1e6, 4.2, 1.42e6], ['Carrinho abandonado', 'E-mail', 0.86e6, 6.8, 0.98e6],
    ['Ofertas do dia', 'WhatsApp', 0.41e6, 11.3, 0.77e6], ['Recompra eletro', 'Push', 1.3e6, 2.9, 0.51e6],
    ['Boas-vindas app', 'Onsite', 0.95e6, 5.1, 0.39e6], ['Cupom aniversário', 'SMS', 0.33e6, 2.2, 0.21e6]];
  const analises = {
    dia: ['O dia fechou com GMV atribuído de R$ 412 mil, 9% acima da média dos últimos 7 dias. Push respondeu por 46% das vendas, puxado pela campanha "Ofertas do dia". A taxa de clique de e-mail caiu 0,4 p.p., concentrada em envios após as 20h.',
      'GMV de R$ 398 mil no dia (+6% vs. média semanal). WhatsApp teve a maior conversão (9,8%) mesmo com volume baixo; vale ampliar a régua. SMS segue abaixo da meta de clique pelo terceiro dia seguido.'],
    mes: ['O mês está em 82% da meta com 73% dos dias corridos, um ritmo que projeta 112% no fechamento. A semana da Black Friday concentrou 31% do GMV do mês. Atenção para a queda de sessões no fim de semana.',
      'Ritmo de 1,08x a meta. Push e Onsite crescem acima do mês anterior; e-mail estável. Se o ritmo das últimas duas semanas se mantiver, o mês fecha em R$ 12,7 mi.'],
    periodo: ['No período filtrado, as jornadas automáticas (carrinho abandonado e recompra) geraram 38% do GMV com 12% dos envios: o melhor retorno por disparo. Sugestão: revisar a frequência das campanhas de oferta em massa, que mostram fadiga após o 3º envio na semana.',
      'Diagnóstico: a conversão caiu 0,3 p.p. por causa do aumento de envios em massa, não de piora nas jornadas. Separando por canal, apenas SMS piorou de fato.']
  };
  let crmTab = 'diaria', crmMidia = 'Todas', ver = { dia: 0, mes: 0, periodo: 0 };

  function crmDash(full) {
    const f = crmMidia === 'Todas' ? 1 : 0.18 + (crmMidia.length % 4) * 0.08;
    const tabs = `<div class="tabs">${[['diaria', 'Diária (d-1)'], ['mensal', 'Mensal'], ['agente', 'Análise do Agente']].map(([k, l]) => `<button data-crm-tab="${k}" class="${k === crmTab ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const filt = `<div class="filters">${['Todas', 'Push', 'E-mail', 'WhatsApp', 'SMS'].map(m => `<button data-crm-midia="${m}" class="${m === crmMidia ? 'on' : ''}">${m}</button>`).join('')}<button>Período: 01/11 – 30/11</button><button>Atribuição: click-through</button></div>`;
    let body;
    if (!full || crmTab === 'diaria') {
      body = `<div class="kpis">${kpi('Envios', mi(14.8e6 * f), 6.2)}${kpi('Taxa de clique', pct(3.8), 0.4)}${kpi('Sessões', mi(512e3 * f), 3.1)}${kpi('Pedidos', mi(19.4e3 * f), -1.2)}${kpi('GMV atribuído', brl(9.6e6 * f), 8.7)}${kpi('Conversão', pct(3.79), -0.2)}</div>
        <div class="dash-grid"><div class="box"><h4>GMV atribuído por dia</h4>${line(gmvDia.map(v => v * f), dias, brl)}</div>
        <div class="box"><h4>GMV por canal</h4>${hbars(gmvCanal.map(([c, v]) => [c, v * f]), brl)}</div></div>`;
      if (full) body += `<div class="box" style="margin-top:12px"><h4>Top campanhas</h4><table class="tbl"><thead><tr><th>Campanha</th><th>Canal</th><th class="n">Envios</th><th class="n">CTR</th><th class="n">GMV</th></tr></thead><tbody>${campanhas.filter(c => crmMidia === 'Todas' || c[1] === crmMidia).map(c => `<tr><td>${c[0]}</td><td><span class="pill">${c[1]}</span></td><td class="n">${mi(c[2])}</td><td class="n">${pct(c[3])}</td><td class="n">${brl(c[4])}</td></tr>`).join('') || '<tr><td colspan="5">Sem campanhas para esse canal no período.</td></tr>'}</tbody></table></div>`;
    } else if (crmTab === 'mensal') {
      body = `<div class="kpis">${kpi('GMV no ano', brl(gmvMes.reduce((a, b) => a + b) * f), 14.3)}${kpi('Meta do mês', '82%')}${kpi('Projeção do mês', '112%')}${kpi('Clientes impactados', mi(8.4e6 * f), 5.5)}</div>
        <div class="dash-grid"><div class="box"><h4>GMV atribuído por mês (2026)</h4>${vbars(gmvMes.map(v => v * f), meses, brl)}</div>
        <div class="box"><h4>Taxa de clique por canal</h4>${hbars(canais.map(c => [c[0], c[2]]), pct)}</div></div>`;
    } else {
      const card = (k, t) => `<div class="box"><header><h4>${t}</h4><button data-regen="${k}">↻ Gerar de novo</button></header><p>${analises[k][ver[k]]}</p></div>`;
      body = `<div class="agent">${card('dia', 'Resumo do dia')}${card('mes', 'Semana e ritmo do mês')}${card('periodo', 'Diagnóstico do período selecionado')}</div>
        <p class="note">Textos gerados por IA (Power Automate + AI Builder chamado pelo Apps Script), com cache por combinação de filtros.</p>`;
    }
    return `<div class="dash">${full ? tabs + filt : ''}${body}</div>`;
  }

  /* ---------- Backlog DREAM ---------- */
  const blocos = ['Fundação', 'Plataforma', 'Negócio'], fases = ['Fase 1', 'Fase 2', 'Fase 3', 'Fase 4'];
  const pilares = ['Data', 'Relationship', 'Experience', 'Analytics', 'Martech'];
  const acoes = ['Unificar ID de cliente', 'Golden record', 'Consentimento LGPD centralizado', 'Catálogo de dados', 'Jornada de boas-vindas', 'Régua de carrinho', 'Score de propensão', 'Painel de CRM', 'Integração CDP', 'Testes A/B padronizados', 'Atribuição multicanal', 'Recomendação personalizada', 'Governança de eventos', 'Segmentos em tempo real', 'NPS transacional', 'Orquestração omnichannel', 'Monitoramento de qualidade', 'Modelo de churn'];
  const backlog = Array.from({ length: 34 }, (_, i) => ({
    id: i + 1, acao: acoes[i % acoes.length] + (i >= acoes.length ? ' (v2)' : ''),
    bloco: blocos[i < 12 ? 0 : i < 24 ? 1 : 2], fase: fases[Math.floor(rnd() * 4)],
    pilar: pilares[Math.floor(rnd() * 5)], quick: rnd() < 0.27, status: ['Não iniciado', 'Em andamento', 'Concluído'][Math.floor(rnd() * 3)]
  }));
  let blFiltro = 'Todos';

  function blDash(full) {
    const rows = backlog.filter(r => blFiltro === 'Todos' || r.bloco === blFiltro);
    const cnt = (b, f) => rows.filter(r => r.bloco === b && r.fase === f).length;
    const max = Math.max(1, ...blocos.flatMap(b => fases.map(f => cnt(b, f))));
    const heat = `<div class="heat" style="grid-template-columns:90px repeat(4,1fr)"><div class="h"></div>${fases.map(f => `<div class="h">${f}</div>`).join('')}
      ${blocos.map(b => `<div class="h" style="text-align:right">${b}</div>` + fases.map(f => { const c = cnt(b, f), a = c / max; return `<div style="background:rgba(34,211,238,${0.06 + a * 0.6});color:${a > .55 ? '#020617' : '#e2e8f0'}" data-tip="${b} · ${f}: ${c} iniciativas">${c}</div>`; }).join('')).join('')}</div>`;
    const porPilar = pilares.map(p => [p, rows.filter(r => r.pilar === p).length]);
    const filt = `<div class="filters">${['Todos', ...blocos].map(b => `<button data-bl="${b}" class="${b === blFiltro ? 'on' : ''}">${b}</button>`).join('')}</div>`;
    let h = `<div class="dash">${full ? filt : ''}<div class="kpis">${kpi('Iniciativas', rows.length)}${kpi('Quick wins', rows.filter(r => r.quick).length)}${kpi('Em andamento', rows.filter(r => r.status === 'Em andamento').length)}${kpi('Concluídas', rows.filter(r => r.status === 'Concluído').length)}</div>
      <div class="dash-grid"><div class="box"><h4>Matriz bloco × fase</h4>${heat}</div><div class="box"><h4>Iniciativas por pilar DREAM</h4>${hbars(porPilar, v => fmt(v))}</div></div>`;
    if (full) h += `<div class="box" style="margin-top:12px"><h4>Backlog</h4><table class="tbl"><thead><tr><th>#</th><th>Iniciativa</th><th>Bloco</th><th>Pilar</th><th>Fase</th><th>Status</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r.id}</td><td>${r.acao}${r.quick ? ' <span class="pill">⚡ quick win</span>' : ''}</td><td>${r.bloco}</td><td>${r.pilar}</td><td>${r.fase}</td><td>${r.status}</td></tr>`).join('')}</tbody></table></div>`;
    return h + '</div>';
  }

  /* ---------- montagem ---------- */
  const PAINEIS = [
    { id: 'crm', titulo: 'Painel de Performance de CRM', url: 'script.google.com/.../painel-crm', render: crmDash,
      desc: 'Dashboard diário de CRM unindo disparos (push, e-mail, SMS, WhatsApp, onsite), navegação e pedidos atribuídos. Três abas: visão diária (d-1), mensal com ritmo da meta e uma aba de Análise do Agente, em que uma IA escreve o resumo do dia e o diagnóstico do período filtrado.',
      chips: ['Apps Script', 'BigQuery', 'SQL', 'HTML/JS', 'Power Automate', 'IA generativa'],
      impacto: 'Report diário que era montado à mão passou a abrir em segundos, com cache por filtro e narrativa gerada automaticamente.' },
    { id: 'backlog', titulo: 'Matriz de Backlog Martech', url: 'script.google.com/.../backlog-martech', render: blDash,
      desc: 'Painel do backlog de iniciativas de um assessment de Martech, classificado em Fundação, Plataforma e Negócio. Mostra a matriz bloco × fase, a distribuição pelos pilares e a lista completa com filtros e quick wins.',
      chips: ['Apps Script', 'BigQuery', 'Python', 'HTML/JS'],
      impacto: 'Liderança acompanha o roadmap por um link único, sempre atualizado a partir da carga no BigQuery.' }
  ];
  const list = document.getElementById('paineis');
  if (!list) return;
  list.innerHTML = PAINEIS.map(p => `
    <article class="card showcase">
      <div class="preview" data-open="${p.id}" title="Abrir demonstração">
        <div class="win-bar"><div class="win-dots"><i></i><i></i><i></i></div>${p.url}</div>
        ${p.render(false)}
      </div>
      <div>
        <span class="card-label">Google Apps Script · Web App</span>
        <h3>${p.titulo}</h3>
        <p>${p.desc}</p>
        <div class="chips">${p.chips.map(c => `<span>${c}</span>`).join('')}</div>
        <div class="impact"><strong>Impacto</strong><p>${p.impacto}</p></div>
        <div class="actions"><button class="btn btn-accent" data-open="${p.id}" style="cursor:pointer;font-family:inherit">Abrir demonstração</button></div>
      </div>
    </article>`).join('');

  const modal = document.getElementById('painel-modal'), mBody = document.getElementById('modal-body'), mTitle = document.getElementById('modal-title');
  let atual = null;
  const draw = () => { mBody.innerHTML = atual.render(true) + '<p class="note">Dados fictícios — demonstração apenas do visual.</p>'; };
  const abrir = id => { atual = PAINEIS.find(p => p.id === id); mTitle.textContent = atual.titulo + ' · demonstração'; draw(); modal.hidden = false; document.body.style.overflow = 'hidden'; };
  const fechar = () => { modal.hidden = true; document.body.style.overflow = ''; };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-open],[data-crm-tab],[data-crm-midia],[data-regen],[data-bl],.modal-close');
    if (e.target === modal) return fechar();
    if (!t) return;
    if (t.dataset.open) return abrir(t.dataset.open);
    if (t.classList.contains('modal-close')) return fechar();
    if (t.dataset.crmTab) crmTab = t.dataset.crmTab;
    if (t.dataset.crmMidia) crmMidia = t.dataset.crmMidia;
    if (t.dataset.regen) ver[t.dataset.regen] = (ver[t.dataset.regen] + 1) % 2;
    if (t.dataset.bl) blFiltro = t.dataset.bl;
    draw();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) fechar(); });

  /* tooltip */
  const tip = document.getElementById('tip');
  document.addEventListener('mousemove', e => {
    const el = e.target.closest('[data-tip]');
    const svg = e.target.closest('svg.ln'), dot = svg && svg.querySelector('.dot');
    document.querySelectorAll('svg.ln .dot').forEach(d => { if (d !== dot) d.setAttribute('opacity', 0); });
    if (!el || !modal.contains(el)) { tip.style.opacity = 0; return; }
    tip.textContent = el.dataset.tip; tip.style.opacity = 1;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (e.clientY - 34) + 'px';
    if (dot && el.dataset.x) { dot.setAttribute('cx', el.dataset.x); dot.setAttribute('cy', el.dataset.y); dot.setAttribute('opacity', 1); }
  });
})();
