function initCharts() {
  const font = { family: "'Segoe UI',Arial,sans-serif" };
  const tooltip = {
    backgroundColor: '#1c2a3a',
    titleFont: { ...font, size: 12 },
    bodyFont:  { ...font, size: 11 },
    padding: 10,
    cornerRadius: 8
  };

  const agentList = Object.values(AGENTS).slice().sort((a, b) => b.cq - a.cq);
  const teamAvg = Math.round(agentList.reduce((s, a) => s + a.cq, 0) / agentList.length);

  // ── 1. CQ Score — sorted high to low, with team average reference line ──
  new Chart(document.getElementById('scoreChart'), {
    type: 'bar',
    data: {
      labels: agentList.map(a => a.name),
      datasets: [
        {
          label: 'CQ Score',
          data: agentList.map(a => a.cq),
          backgroundColor: agentList.map(a => a.color),
          borderRadius: 6,
          barPercentage: 0.58,
          categoryPercentage: 0.8,
          order: 2
        },
        {
          label: `Team Average ${teamAvg}%`,
          data: agentList.map(() => teamAvg),
          type: 'line', borderColor: '#dc2626', borderWidth: 2,
          borderDash: [6, 4], pointRadius: 0, fill: false, order: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1200, easing: 'easeOutQuart' },
      layout: { padding: { top: 16, bottom: 0 } },
      plugins: {
        tooltip,
        legend: {
          display: true, position: 'bottom',
          labels: { font: { ...font, size: 11 }, boxWidth: 12, padding: 12, usePointStyle: true }
        }
      },
      scales: {
        y: {
          min: 40, max: 100,
          ticks: { callback: v => v + '%', font: { ...font, size: 11 }, stepSize: 10 },
          grid: { color: 'rgba(128,128,128,.1)' }
        },
        x: { ticks: { font: { ...font, size: 11 }, maxRotation: 0 }, grid: { display: false } }
      }
    },
    plugins: [{
      id: 'barLabels',
      afterDatasetsDraw(chart) {
        const ctx = chart.ctx;
        const meta = chart.getDatasetMeta(0);
        ctx.save();
        meta.data.forEach((bar, i) => {
          const val = chart.data.datasets[0].data[i];
          if (bar.height < 14) return;
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 11px Segoe UI,Arial,sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(val + '%', bar.x, bar.y + bar.height * 0.5);
        });
        ctx.restore();
      }
    }]
  });

  // ── 2. Error Distribution Doughnut (dynamic parameter set) ──
  const paramKeys = Object.keys(PARAM_LABELS);
  const paramTotals = {};
  paramKeys.forEach(k => { paramTotals[k] = 0; });
  agentList.forEach(a => {
    paramKeys.forEach(k => { paramTotals[k] += (a.params[k] || 0); });
  });
  const activeParams = paramKeys.filter(k => paramTotals[k] > 0);

  new Chart(document.getElementById('errorChart'), {
    type: 'doughnut',
    data: {
      labels: activeParams.map(k => PARAM_LABELS[k]),
      datasets: [{
        data: activeParams.map(k => paramTotals[k]),
        backgroundColor: activeParams.map(k => PARAM_COLORS[k]),
        borderWidth: 2, borderColor: '#fff', hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { animateRotate: true, animateScale: true, duration: 1200, easing: 'easeOutQuart' },
      layout: { padding: { top: 4, bottom: 0 } },
      plugins: {
        tooltip,
        legend: {
          display: true, position: 'bottom',
          labels: { font: { ...font, size: 11 }, boxWidth: 12, padding: 10, usePointStyle: true }
        }
      },
      cutout: '60%'
    },
    plugins: [{
      id: 'doughnutLabels',
      afterDatasetsDraw(chart) {
        const ctx = chart.ctx;
        const meta = chart.getDatasetMeta(0);
        const total = chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
        ctx.save();
        meta.data.forEach((arc, i) => {
          const val = chart.data.datasets[0].data[i];
          const pct = Math.round((val / total) * 100);
          if (pct < 8) return;
          const angle = (arc.startAngle + arc.endAngle) / 2;
          const r = (arc.innerRadius + arc.outerRadius) / 2;
          const x = arc.x + r * Math.cos(angle);
          const y = arc.y + r * Math.sin(angle);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 11px Segoe UI,Arial,sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pct + '%', x, y);
        });
        ctx.restore();
      }
    }]
  });

  // ── 3. Errors per Agent — worst to best top to bottom ──
  const byErrors = agentList.slice().sort((a, b) => b.totalErrors - a.totalErrors);
  const maxErr = Math.max(4, ...byErrors.map(a => a.totalErrors));

  new Chart(document.getElementById('agentErrorChart'), {
    type: 'bar',
    data: {
      labels: byErrors.map(a => a.name),
      datasets: [{
        label: 'Total Errors',
        data: byErrors.map(a => a.totalErrors),
        backgroundColor: byErrors.map(a => a.color),
        borderRadius: 6,
        barPercentage: 0.58,
        categoryPercentage: 0.8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      animation: { duration: 1200, easing: 'easeOutQuart' },
      layout: { padding: { right: 24, top: 4, bottom: 0 } },
      plugins: { tooltip, legend: { display: false } },
      scales: {
        x: {
          min: 0, max: Math.ceil(maxErr / 4) * 4,
          ticks: { font: { ...font, size: 11 }, stepSize: Math.max(1, Math.ceil(maxErr / 4)) },
          grid: { color: 'rgba(128,128,128,.1)' }
        },
        y: { ticks: { font: { ...font, size: 11 } }, grid: { display: false } }
      }
    },
    plugins: [{
      id: 'hbarLabels',
      afterDatasetsDraw(chart) {
        const ctx = chart.ctx;
        const meta = chart.getDatasetMeta(0);
        ctx.save();
        meta.data.forEach((bar, i) => {
          const val = chart.data.datasets[0].data[i];
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 11px Segoe UI,Arial,sans-serif';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(val, bar.x - 6, bar.y);
        });
        ctx.restore();
      }
    }]
  });

  // ── 4. Heatmap ──
  buildHeatmap();
}

function buildHeatmap() {
  const container = document.getElementById('heatmapContainer');
  if (!container) return;

  const agentList = Object.values(AGENTS).slice().sort((a, b) => b.cq - a.cq);
  const paramKeys = Object.keys(PARAM_LABELS);
  const paramTotals = {};
  paramKeys.forEach(k => { paramTotals[k] = 0; });
  agentList.forEach(a => paramKeys.forEach(k => { paramTotals[k] += (a.params[k] || 0); }));
  const activeParamKeys = paramKeys.filter(k => paramTotals[k] > 0);

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  function cell(v) {
    if (v === 0) return isDark ? { bg: '#052e16', bd: '#166534', tx: '#4ade80' } : { bg: '#f0fdf4', bd: '#bbf7d0', tx: '#166534' };
    if (v <= 2)  return isDark ? { bg: '#422006', bd: '#a16207', tx: '#fde68a' } : { bg: '#fef9c3', bd: '#fde047', tx: '#713f12' };
    if (v <= 3)  return isDark ? { bg: '#431407', bd: '#c2410c', tx: '#fed7aa' } : { bg: '#fed7aa', bd: '#fb923c', tx: '#7c2d12' };
    if (v <= 4)  return isDark ? { bg: '#450a0a', bd: '#991b1b', tx: '#fca5a5' } : { bg: '#fca5a5', bd: '#ef4444', tx: '#7f1d1d' };
    return isDark ? { bg: '#7f1d1d', bd: '#dc2626', tx: '#fff' } : { bg: '#dc2626', bd: '#dc2626', tx: '#fff' };
  }

  const txP = isDark ? '#e8e4f0' : '#1c2a3a';
  const txS = isDark ? '#9c8a70' : '#8a7a60';
  const txH = isDark ? '#6a5a50' : '#b8a888';

  let h = `<div style="overflow-x:auto;"><table style="width:100%;border-collapse:separate;border-spacing:4px;min-width:340px;"><thead><tr>
    <th style="font-size:11px;font-weight:600;color:${txS};text-align:left;padding:2px 8px;white-space:nowrap;">Agent</th>`;
  activeParamKeys.forEach(k => {
    h += `<th style="font-size:10px;font-weight:600;color:${txS};text-align:center;padding:2px 4px;white-space:nowrap;">${PARAM_LABELS[k]}</th>`;
  });
  h += `</tr></thead><tbody>`;
  agentList.forEach(a => {
    h += `<tr><td style="font-size:12px;font-weight:600;padding:3px 8px;white-space:nowrap;color:${txP};">${a.name}</td>`;
    activeParamKeys.forEach(k => {
      const v = a.params[k] || 0;
      const c = cell(v);
      h += `<td style="padding:3px;"><div style="background:${c.bg};border:1px solid ${c.bd};border-radius:8px;padding:8px 2px;text-align:center;font-size:14px;font-weight:700;color:${c.tx};min-width:32px;">${v === 0 ? '✓' : v}</div></td>`;
    });
    h += `</tr>`;
  });
  h += `</tbody></table></div>`;

  const lbg = isDark ? ['#052e16', '#422006', '#431407', '#450a0a', '#7f1d1d'] : ['#f0fdf4', '#fef9c3', '#fed7aa', '#fca5a5', '#dc2626'];
  const lbd = isDark ? ['#166534', '#a16207', '#c2410c', '#991b1b', '#dc2626'] : ['#bbf7d0', '#fde047', '#fb923c', '#ef4444', '#dc2626'];
  h += `<div style="display:flex;align-items:center;gap:8px;margin-top:12px;justify-content:center;flex-wrap:wrap;">
    <span style="font-size:11px;color:${txS};">0</span>
    <div style="display:flex;gap:3px;">${lbg.map((bg, i) => `<div style="width:16px;height:16px;border-radius:3px;background:${bg};border:1px solid ${lbd[i]};"></div>`).join('')}</div>
    <span style="font-size:11px;color:${txS};">5+</span>
    <span style="font-size:10px;color:${txH};margin-left:4px;">✓ = zero errors &nbsp;·&nbsp; lower is better</span>
  </div>`;

  container.innerHTML = h;
}

document.addEventListener('DOMContentLoaded', () => {
  initCharts();
  new MutationObserver(() => buildHeatmap())
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
});
