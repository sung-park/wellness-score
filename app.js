// === Wellness Score Simulator — main app ===

const STATE = {
  personaId: 'mungmung',
  algorithmId: 'default',
  rangeDays: 60,
  showBreakdown: true,
  showBaseline: false,
  days: null,
  scores: null,
  selectedDaysAgo: null
};

let chart = null;

function $(s) { return document.querySelector(s); }
function $$(s) { return document.querySelectorAll(s); }

const DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
function dayName(d) { return DAY_KO[d.getDay()]; }
function fmtDate(d) { return `${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function fmtFullDate(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

function init() {
  renderPersonaList();
  renderAlgorithmSelect();
  setupEvents();
  loadAndRender();
}

function renderPersonaList() {
  const container = $('#persona-list');
  container.innerHTML = '';
  PERSONAS.forEach(p => {
    const el = document.createElement('div');
    el.className = 'persona-item' + (p.id === STATE.personaId ? ' active' : '');
    el.dataset.id = p.id;
    el.innerHTML = `
      <span class="emoji">${p.emoji}</span>
      <div>
        <div class="name">${p.name}</div>
        <div class="meta">${p.breed} · ${p.age}세</div>
      </div>
    `;
    el.addEventListener('click', () => {
      STATE.personaId = p.id;
      STATE.selectedDaysAgo = null;
      $$('.persona-item').forEach(e => e.classList.remove('active'));
      el.classList.add('active');
      loadAndRender();
    });
    container.appendChild(el);
  });
}

function renderAlgorithmSelect() {
  const sel = $('#algorithm-select');
  sel.innerHTML = '';
  Object.values(ALGORITHMS).forEach(a => {
    const opt = document.createElement('option');
    opt.value = a.id; opt.textContent = a.name;
    sel.appendChild(opt);
  });
  sel.value = STATE.algorithmId;
  sel.addEventListener('change', () => {
    STATE.algorithmId = sel.value;
    loadAndRender();
  });
}

function setupEvents() {
  $$('.range-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.range-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.rangeDays = parseInt(btn.dataset.range);
      const persona = PERSONAS.find(p => p.id === STATE.personaId);
      renderPersonaHeader(persona);
      renderChart();
      renderTable();
    });
  });
  $('#show-breakdown').addEventListener('change', e => {
    STATE.showBreakdown = e.target.checked;
    renderChart();
  });
  $('#show-baseline').addEventListener('change', e => {
    STATE.showBaseline = e.target.checked;
    renderChart();
  });
}

function loadAndRender() {
  const persona = PERSONAS.find(p => p.id === STATE.personaId);
  STATE.days = generateAllDays(persona);
  const algo = ALGORITHMS[STATE.algorithmId];
  STATE.scores = STATE.days.map((d, daysAgo) => algo.compute(d, STATE.days, daysAgo));
  renderPersonaHeader(persona);
  renderChart();
  renderTable();
  renderDayDetail();
}

function renderPersonaHeader(persona) {
  $('#persona-avatar').textContent = persona.emoji;
  $('#persona-name').textContent = `${persona.name} (${persona.breed}, ${persona.age}세, ${persona.weightKg}kg)`;
  $('#persona-desc').textContent = persona.profile;
  $('#persona-test-case').textContent = persona.testCase;

  const window = STATE.scores.slice(0, STATE.rangeDays).filter(s => s !== null);
  const finals = window.map(s => s.final);
  const avg = finals.reduce((a, b) => a + b, 0) / finals.length;
  const min = Math.min(...finals);
  const max = Math.max(...finals);
  const todayScore = STATE.scores[0]?.final ?? '-';
  const floorHits = finals.filter(v => v <= 40).length;

  $('#persona-stats').innerHTML = `
    <div class="stat"><div class="stat-label">오늘</div><div class="stat-value score-color">${todayScore}</div></div>
    <div class="stat"><div class="stat-label">평균(${STATE.rangeDays}일)</div><div class="stat-value">${avg.toFixed(1)}</div></div>
    <div class="stat"><div class="stat-label">최저 / 최고</div><div class="stat-value">${min} / ${max}</div></div>
    <div class="stat"><div class="stat-label">Floor 도달</div><div class="stat-value">${floorHits}일</div></div>
  `;

  $('#score-summary').innerHTML = `최근 ${STATE.rangeDays}일 평균 <strong>${avg.toFixed(1)}점</strong> · 최저 <strong>${min}점</strong> · 최고 <strong>${max}점</strong> · 페널티 발생 <strong>${window.filter(s => s.penalty > 0).length}일</strong>`;
}

function renderChart() {
  const ctx = $('#chart').getContext('2d');
  const N = STATE.rangeDays;

  const days = [];
  for (let i = N - 1; i >= 0; i--) days.push({ daysAgo: i, data: STATE.days[i], score: STATE.scores[i] });

  const labels = days.map(d => fmtDate(d.data.date));
  const wellnessData = days.map(d => d.score?.final ?? null);
  const activityData = days.map(d => d.score?.activityScore ?? null);
  const sleepData = days.map(d => d.score?.sleepScore ?? null);
  const penaltyPoints = days.map(d => (d.score && d.score.penalty > 0) ? d.score.final : null);

  const datasets = [
    {
      label: 'Wellness Score', data: wellnessData,
      borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.08)',
      tension: 0.25, pointRadius: 2.5, pointHoverRadius: 6, borderWidth: 2.5, fill: true, order: 1
    }
  ];

  if (STATE.showBreakdown) {
    datasets.push({
      label: '활동량 점수', data: activityData,
      borderColor: '#16a34a', borderDash: [5, 3], tension: 0.25,
      pointRadius: 0, pointHoverRadius: 4, borderWidth: 1.5, fill: false, order: 2
    });
    datasets.push({
      label: '수면 점수', data: sleepData,
      borderColor: '#9333ea', borderDash: [5, 3], tension: 0.25,
      pointRadius: 0, pointHoverRadius: 4, borderWidth: 1.5, fill: false, order: 3
    });
  }

  if (STATE.showBaseline) {
    // Show baseline-steps relative to recent — instead, show a horizontal reference at 85 (good zone)
    datasets.push({
      label: '양호 기준선 (85)', data: days.map(() => 85),
      borderColor: '#94a3b8', borderDash: [2, 4], tension: 0,
      pointRadius: 0, borderWidth: 1, fill: false, order: 5
    });
    datasets.push({
      label: '주의 기준선 (55)', data: days.map(() => 55),
      borderColor: '#cbd5e1', borderDash: [2, 4], tension: 0,
      pointRadius: 0, borderWidth: 1, fill: false, order: 6
    });
  }

  datasets.push({
    label: '페널티 발생', data: penaltyPoints,
    borderColor: 'transparent', backgroundColor: '#dc2626',
    pointStyle: 'triangle', pointRadius: 7, pointHoverRadius: 9,
    showLine: false, order: 0
  });

  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      onClick: (e, els) => {
        if (els.length > 0) {
          const idx = els[0].index;
          const daysAgo = N - 1 - idx;
          STATE.selectedDaysAgo = daysAgo;
          renderDayDetail();
          renderTable();
        }
      },
      scales: {
        y: { min: 30, max: 105, ticks: { stepSize: 10 }, grid: { color: '#f3f4f6' } },
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 15, font: { size: 10 } } }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => {
              const idx = items[0].dataIndex;
              const d = days[idx].data.date;
              return `${fmtFullDate(d)} (${dayName(d)})`;
            },
            label: (item) => {
              const v = item.parsed.y;
              if (v === null) return null;
              return `${item.dataset.label}: ${v.toFixed(1)}`;
            }
          }
        }
      }
    }
  });
}

function renderTable() {
  const tbody = $('#data-table tbody');
  tbody.innerHTML = '';
  const N = STATE.rangeDays;
  for (let daysAgo = 0; daysAgo < N; daysAgo++) {
    const d = STATE.days[daysAgo];
    const s = STATE.scores[daysAgo];
    const tr = document.createElement('tr');
    if (STATE.selectedDaysAgo === daysAgo) tr.classList.add('selected');
    tr.dataset.daysAgo = daysAgo;
    const scoreClass = s ? (s.final >= 75 ? 's-high' : s.final >= 55 ? 's-mid' : 's-low') : '';
    const scoreText = s ? s.final.toFixed(1) : '-';

    const manualTags = [];
    if (d.vomitCount > 0) manualTags.push(`<span class="tag tag-bad">구토×${d.vomitCount}</span>`);
    if (d.foodStatus !== 'normal') manualTags.push(`<span class="tag tag-warn">식사:${labelFood(d.foodStatus)}</span>`);
    if (d.stoolStatus !== 'normal') manualTags.push(`<span class="tag tag-warn">배변:${labelStool(d.stoolStatus)}</span>`);
    for (const obs of d.observations) manualTags.push(`<span class="tag tag-info">${labelObs(obs)}</span>`);

    tr.innerHTML = `
      <td>${fmtFullDate(d.date)}</td>
      <td>${dayName(d.date)}</td>
      <td>${d.steps.toLocaleString()}</td>
      <td>${d.activityMinutes}분</td>
      <td>${d.sleepHours.toFixed(1)}h</td>
      <td>${d.restlessCount}</td>
      <td>${d.scratchCount}</td>
      <td>${d.lickCount}</td>
      <td>${d.vomitCount}</td>
      <td>${manualTags.join(' ') || '-'}</td>
      <td class="score-cell ${scoreClass}">${scoreText}</td>
    `;
    tr.addEventListener('click', () => {
      STATE.selectedDaysAgo = daysAgo;
      renderDayDetail();
      renderTable();
    });
    tbody.appendChild(tr);
  }
}

function renderDayDetail() {
  const container = $('#day-detail');
  if (STATE.selectedDaysAgo === null) {
    container.innerHTML = '<p class="empty-state">차트의 점 또는 표의 행을 클릭하면 점수 계산 내역을 보여드립니다.</p>';
    return;
  }
  const idx = STATE.selectedDaysAgo;
  const d = STATE.days[idx];
  const s = STATE.scores[idx];
  if (!s) {
    container.innerHTML = '<p class="empty-state">베이스라인 데이터가 부족합니다.</p>';
    return;
  }

  const fmtRate = (r) => {
    if (!isFinite(r)) return `<span class="rate pos">+∞</span>`;
    const pct = (r * 100).toFixed(1);
    const cls = r >= 0.05 ? 'pos' : r <= -0.05 ? 'neg' : 'neutral';
    const sign = r >= 0 ? '+' : '';
    return `<span class="rate ${cls}">${sign}${pct}%</span>`;
  };
  const fmtDed = (v) => `<span class="deduction ${v === 0 ? 'zero' : ''}">${v === 0 ? '0' : '-' + v}</span>`;

  const det = s.details;
  const bl = s.baseline;

  container.innerHTML = `
    <div class="detail-grid">
      <div class="detail-section">
        <h4>A. 활동량 (60%)</h4>
        <div class="detail-row"><span class="label">걸음수</span><span class="value">${d.steps.toLocaleString()} / ${Math.round(bl.steps).toLocaleString()}</span>${fmtRate(det.stepsRate)}${fmtDed(det.stepsDed)}</div>
        <div class="detail-row"><span class="label">활동시간</span><span class="value">${d.activityMinutes} / ${Math.round(bl.activityMinutes)}분</span>${fmtRate(det.actRate)}${fmtDed(det.actDed)}</div>
        <div class="detail-row"><span class="label">소계</span><span class="value">걸음 ×0.8 + 시간 ×0.2</span><span></span><span class="value">${s.activityScore}점</span></div>
      </div>
      <div class="detail-section">
        <h4>B. 수면 (40%)</h4>
        <div class="detail-row"><span class="label">수면시간</span><span class="value">${d.sleepHours.toFixed(1)}h / ${bl.sleepHours.toFixed(1)}h</span>${fmtRate(det.sleepRate)}${fmtDed(det.sleepTimeDed)}</div>
        <div class="detail-row"><span class="label">뒤척임</span><span class="value">${d.restlessCount} / ${bl.restlessCount.toFixed(1)}회</span>${fmtRate(det.restRate)}${fmtDed(det.restDed)}</div>
        <div class="detail-row"><span class="label">소계</span><span class="value">시간 ×0.8 + 뒤척임 ×0.2</span><span></span><span class="value">${s.sleepScore}점</span></div>
      </div>
    </div>
    <div class="detail-section" style="margin-top: 16px;">
      <h4>C. 페널티 (절대 감점)</h4>
      ${s.penaltyItems.length === 0
        ? '<div class="penalty-list"><div class="pi">감점 없음</div></div>'
        : '<div class="penalty-list">' + s.penaltyItems.map(p => `<div class="pi"><span class="pi-name">${p.name}</span><span class="pi-pts">-${p.pts}</span></div>`).join('') + '</div>'
      }
    </div>
    <div class="detail-summary">
      <div class="item"><div class="item-label">활동량 ×0.6</div><div class="item-value">${(s.activityScore * 0.6).toFixed(1)}</div></div>
      <div class="item"><div class="item-label">수면 ×0.4</div><div class="item-value">${(s.sleepScore * 0.4).toFixed(1)}</div></div>
      <div class="item"><div class="item-label">페널티</div><div class="item-value penalty">-${s.penalty}</div></div>
      <div class="item"><div class="item-label">최종 (floor 40)</div><div class="item-value score">${s.final}</div></div>
    </div>
    <div style="margin-top: 12px; font-size: 12px; color: #6b7280; text-align: center;">
      ${fmtFullDate(d.date)} (${dayName(d.date)}) · 베이스라인: 지난 ${bl.n}일 평균
    </div>
  `;
}

window.addEventListener('DOMContentLoaded', init);
