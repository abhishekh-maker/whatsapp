function barColorClass(cq) {
  if (cq >= 95) return 'bar-gold';
  if (cq >= 85) return 'bar-green';
  if (cq >= 75) return 'bar-orange';
  return 'bar-orange';
}
function pctColorClass(cq) {
  if (cq >= 95) return 'c-gold';
  if (cq >= 85) return 'c-green';
  return 'c-orange';
}

function renderHero() {
  const agentList = Object.values(AGENTS);
  const totalAudits = agentList.reduce((s, a) => s + a.audits, 0);
  const totalNcf = agentList.reduce((s, a) => s + a.ncf, 0);
  const teamCQ = Math.round(agentList.reduce((s, a) => s + a.cq * a.audits, 0) / totalAudits);

  const elAudits = document.getElementById('hero-audits');
  const elCQ = document.getElementById('hero-cq');
  const elNcf = document.getElementById('hero-ncf');
  const elSub = document.getElementById('hero-sub');
  if (elAudits) elAudits.setAttribute('data-countup', totalAudits);
  if (elCQ) { elCQ.setAttribute('data-countup', teamCQ); elCQ.setAttribute('data-suffix', '%'); }
  if (elNcf) elNcf.setAttribute('data-countup', totalNcf);
  if (elSub) elSub.textContent = `${totalAudits} audits · ${agentList.length} agents · Audited by Abhishek & Ishtiyaque`;

  return { totalAudits, totalNcf, teamCQ, agentCount: agentList.length };
}

function renderSummaryBanner(stats) {
  const el = document.getElementById('summary-banner-stats');
  if (!el) return;
  const agentList = Object.values(AGENTS);
  const aboveAvg = agentList.filter(a => a.cq >= stats.teamCQ).length;
  el.innerHTML = `
    <div class="tb-stat"><div class="tb-num gold">${stats.teamCQ}%</div><div class="tb-slbl">Team Avg</div></div>
    <div class="tb-stat"><div class="tb-num green">${aboveAvg}</div><div class="tb-slbl">At/Above Avg</div></div>
    <div class="tb-stat"><div class="tb-num red">${stats.totalNcf}</div><div class="tb-slbl">NCF Total</div></div>`;
}

function renderScoreTable(stats) {
  const tbody = document.getElementById('score-tbody');
  if (!tbody) return;
  const entries = Object.entries(AGENTS).sort((a, b) => b[1].cq - a[1].cq);
  let html = '';
  entries.forEach(([key, a], i) => {
    const rank = i + 1;
    const vsAvg = a.cq - stats.teamCQ;
    let tag;
    if (vsAvg > 1) tag = `<span class="ti ti-above">✓ Above avg</span>`;
    else if (vsAvg < -1) tag = `<span class="ti ti-below">Below avg</span>`;
    else tag = `<span class="ti ti-near">≈ At avg</span>`;
    html += `
      <tr onclick="openModal('${key}')">
        <td style="font-family:Georgia,serif;font-size:20px;font-weight:800;color:var(--gold);">${rank}</td>
        <td>
          <div class="agent-cell">
            <div class="agent-av" style="background:${a.color};">${a.initials}</div>
            <div>
              <div class="agent-nm">${a.name}</div>
              <div class="agent-hint">${a.audits} audits · ${a.ncf} NCF</div>
            </div>
          </div>
        </td>
        <td>${a.audits}</td>
        <td><span class="ncf-badge${a.ncf > 0 ? ' ncf-warn' : ''}">${a.ncf}</span></td>
        <td>
          <div class="bar-cell">
            <div class="bar-track"><div class="bar-fill ${barColorClass(a.cq)}" data-width="${a.cq}"></div></div>
            <span class="pct ${pctColorClass(a.cq)}">${a.cq}%</span>
          </div>
        </td>
        <td>${tag}</td>
      </tr>`;
  });
  // total row
  html += `
    <tr class="total-row">
      <td></td>
      <td class="total-nm">Team Total / Average</td>
      <td class="total-nm">${stats.totalAudits}</td>
      <td class="total-nm">${stats.totalNcf}</td>
      <td class="total-nm">${stats.teamCQ}%</td>
      <td></td>
    </tr>`;
  tbody.innerHTML = html;
}

function renderParamBlocks() {
  const container = document.getElementById('param-blocks');
  if (!container) return;
  const agentList = Object.entries(AGENTS);
  const paramKeys = Object.keys(PARAM_LABELS);
  let html = '';
  paramKeys.forEach(pk => {
    const rows = agentList
      .map(([key, a]) => ({ key, name: a.name, count: a.params[pk] || 0 }))
      .filter(r => r.count > 0)
      .sort((a, b) => b.count - a.count);

    if (rows.length === 0) {
      html += `
        <div class="param-block">
          <div class="param-hdr" style="cursor:default;opacity:.8;">
            <span class="param-hdr-name">${PARAM_LABELS[pk]}</span>
            <span style="font-size:12px;font-weight:700;color:#4ade80;">✓ 0 errors — Well done!</span>
          </div>
        </div>`;
      return;
    }

    const total = rows.reduce((s, r) => s + r.count, 0);
    html += `
      <div class="param-block">
        <div class="param-hdr" onclick="toggleParam('${pk}')">
          <span class="param-hdr-name">${PARAM_LABELS[pk]}</span>
          <div class="param-hdr-right">
            <span class="param-hdr-count">${total}</span>
            <span class="param-arrow" id="parr-${pk}">▾</span>
          </div>
        </div>
        <div class="param-body" id="pbody-${pk}">`;
    rows.forEach(r => {
      const cls = r.count >= 5 ? 'c5' : (r.count >= 4 ? 'c4' : (r.count >= 3 ? 'c3' : (r.count >= 2 ? 'c2' : 'c1')));
      html += `<div class="param-agent-row" onclick="event.stopPropagation(); openModal('${r.key}','${pk}')"><span class="par-name">${r.name}</span><span class="par-count ${cls}">${r.count}</span><button class="par-btn">View Cases</button></div>`;
    });
    html += `</div></div>`;
  });
  container.innerHTML = html;
}

document.addEventListener('DOMContentLoaded', () => {
  const stats = renderHero();
  renderSummaryBanner(stats);
  renderScoreTable(stats);
  renderParamBlocks();
});
