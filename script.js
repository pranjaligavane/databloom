/* ============================================================
   DATABLOOM — script.js
   Full CSV parsing, statistics, dynamic charts & analysis
   ============================================================ */

// ── PASTEL CHART COLORS ──
const PASTEL_COLORS = [
  'rgba(255,181,200,0.85)', // pink
  'rgba(200,181,255,0.85)', // lavender
  'rgba(181,255,217,0.85)', // mint
  'rgba(255,217,181,0.85)', // peach
  'rgba(181,232,255,0.85)', // sky
  'rgba(255,240,181,0.85)', // yellow
  'rgba(220,181,255,0.85)', // violet
  'rgba(181,255,240,0.85)', // teal
];
const PASTEL_BORDERS = [
  'rgba(232,132,155,1)',
  'rgba(156,127,224,1)',
  'rgba(109,217,168,1)',
  'rgba(232,180,109,1)',
  'rgba(109,180,220,1)',
  'rgba(220,196,109,1)',
  'rgba(170,109,220,1)',
  'rgba(109,220,196,1)',
];

// ── STOPWORDS (English) ──
const STOPWORDS = new Set([
  'the','a','an','is','in','it','of','to','and','or','but','for',
  'on','at','by','up','as','be','we','he','she','they','you','i',
  'this','that','with','from','are','was','were','been','have','has',
  'had','do','did','does','will','would','could','should','may','might',
  'not','no','nor','so','yet','both','either','neither','each'
]);

// ── SAMPLE DATA ──
const SAMPLE_CSV = `Name,Age,Score,Grade,City,Salary
Alice,23,88,A,Mumbai,45000
Bob,31,72,B,Delhi,62000
Carol,27,95,A,Bangalore,58000
Diana,24,65,C,Chennai,41000
Ethan,35,80,B,Mumbai,71000
Fiona,29,91,A,Pune,54000
George,22,58,C,Delhi,38000
Hannah,33,84,B,Bangalore,66000
Ivan,28,77,B,Mumbai,52000
Julia,26,93,A,Chennai,49000
Kevin,30,69,C,Pune,57000
Laura,25,87,A,Delhi,44000
Mike,38,74,B,Bangalore,78000
Nina,21,96,A,Mumbai,37000
Oscar,34,61,C,Delhi,63000
Paula,27,82,B,Chennai,50000
Quinn,32,88,A,Pune,60000
Ryan,29,75,B,Mumbai,55000
Sara,24,90,A,Delhi,43000
Tom,36,67,C,Bangalore,70000`;

// ── STATE ──
let parsedData = [];
let columns = [];
let activeCharts = {};
let activeColTab = null;

// ── DOM ELEMENTS ──
const dropZone        = document.getElementById('drop-zone');
const fileInput       = document.getElementById('file-input');
const browseBtn       = document.getElementById('browse-btn');
const sampleBtn       = document.getElementById('sample-btn');
const resetBtn        = document.getElementById('reset-btn');
const fileInfoBar     = document.getElementById('file-info-bar');
const fileNameDisplay = document.getElementById('file-name-display');
const rowCountEl      = document.getElementById('row-count');
const colCountEl      = document.getElementById('col-count');
const resultsSection  = document.getElementById('results-section');
const summaryCards    = document.getElementById('summary-cards');
const tableHead       = document.getElementById('table-head');
const tableBody       = document.getElementById('table-body');
const colTabs         = document.getElementById('col-tabs');
const colAnalysisPanel= document.getElementById('col-analysis-panel');
const chartGallery    = document.getElementById('chart-gallery');

// ── EVENT LISTENERS ──
browseBtn.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('click', (e) => {
  if (e.target !== browseBtn) fileInput.click();
});
fileInput.addEventListener('change', (e) => {
  if (e.target.files[0]) loadFile(e.target.files[0]);
});
sampleBtn.addEventListener('click', () => loadCSVString(SAMPLE_CSV, 'sample_students.csv'));
resetBtn.addEventListener('click', resetAll);

// Drag & Drop
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.name.endsWith('.csv')) loadFile(file);
  else alert('Please drop a valid .csv file!');
});

// ── LOAD FILE ──
function loadFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => loadCSVString(e.target.result, file.name);
  reader.readAsText(file);
}

// ── LOAD CSV STRING ──
function loadCSVString(csvString, filename) {
  const result = Papa.parse(csvString.trim(), {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });
  if (!result.data || result.data.length === 0) {
    alert('Could not parse this CSV. Please check the file format.');
    return;
  }
  parsedData = result.data;
  columns = Object.keys(parsedData[0]);
  displayData(filename);
}

// ── DISPLAY DATA ──
function displayData(filename) {
  // Show file info bar
  fileNameDisplay.textContent = filename;
  rowCountEl.textContent = parsedData.length;
  colCountEl.textContent = columns.length;
  fileInfoBar.classList.remove('hidden');

  // Hide upload, show results
  document.getElementById('upload-section').classList.add('hidden');
  resultsSection.classList.remove('hidden');

  // Build everything
  buildSummaryCards();
  buildTable();
  buildColTabs();
  buildChartGallery();

  // Auto-click first tab
  const firstTab = document.querySelector('.col-tab');
  if (firstTab) firstTab.click();
}

// ── SUMMARY CARDS ──
function buildSummaryCards() {
  const numericCols = columns.filter(c => isNumeric(getColumnValues(c)));
  const catCols = columns.filter(c => !isNumeric(getColumnValues(c)));

  const totalCells = parsedData.length * columns.length;
  let missingCells = 0;
  parsedData.forEach(row => {
    columns.forEach(col => {
      if (row[col] === '' || row[col] === null || row[col] === undefined) missingCells++;
    });
  });
  const completeness = ((1 - missingCells / totalCells) * 100).toFixed(1);

  const cardDefs = [
    { icon: '📋', label: 'Total Rows', value: parsedData.length.toLocaleString() },
    { icon: '🗂️', label: 'Columns', value: columns.length },
    { icon: '🔢', label: 'Numeric Columns', value: numericCols.length },
    { icon: '🏷️', label: 'Categorical Columns', value: catCols.length },
    { icon: '✅', label: 'Completeness', value: completeness + '%' },
  ];

  summaryCards.innerHTML = cardDefs.map(card => `
    <div class="stat-card">
      <div class="stat-icon">${card.icon}</div>
      <div class="stat-label">${card.label}</div>
      <div class="stat-value" data-target="${card.value}">${card.value}</div>
    </div>
  `).join('');

  // Animate number count-up
  summaryCards.querySelectorAll('.stat-value').forEach(el => {
    const raw = el.dataset.target;
    const num = parseFloat(raw.replace(/[^0-9.]/g, ''));
    if (!isNaN(num) && num > 1) {
      animateCount(el, num, raw);
    }
  });
}

function animateCount(el, target, formatted) {
  let start = 0;
  const duration = 800;
  const step = (timestamp) => {
    if (!start) start = timestamp;
    const progress = Math.min((timestamp - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const current = Math.floor(eased * target);
    // Re-apply units/suffix
    const suffix = formatted.replace(/[\d,]/g, '').trim();
    el.textContent = current.toLocaleString() + suffix;
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = formatted;
  };
  requestAnimationFrame(step);
}

// ── DATA TABLE ──
function buildTable() {
  // Header
  tableHead.innerHTML = `<tr>${columns.map(c => `<th>${c}</th>`).join('')}</tr>`;
  // First 10 rows
  const rows = parsedData.slice(0, 10);
  tableBody.innerHTML = rows.map(row =>
    `<tr>${columns.map(c => `<td>${row[c] ?? '—'}</td>`).join('')}</tr>`
  ).join('');
}

// ── COLUMN TABS ──
function buildColTabs() {
  colTabs.innerHTML = columns.map((col, i) => {
    const vals = getColumnValues(col);
    const type = isNumeric(vals) ? 'numeric' : 'categorical';
    const badge = type === 'numeric' ? '123' : 'ABC';
    return `
      <button class="col-tab ${type}" data-col="${col}" data-index="${i}">
        ${col}
        <span class="type-badge">${badge}</span>
      </button>
    `;
  }).join('');

  colTabs.querySelectorAll('.col-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      colTabs.querySelectorAll('.col-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeColTab = tab.dataset.col;
      showColAnalysis(tab.dataset.col, parseInt(tab.dataset.index));
    });
  });
}

// ── COLUMN ANALYSIS ──
function showColAnalysis(colName, colorIndex) {
  const vals = getColumnValues(colName);
  const numeric = isNumeric(vals);
  const color = PASTEL_COLORS[colorIndex % PASTEL_COLORS.length];
  const border = PASTEL_BORDERS[colorIndex % PASTEL_BORDERS.length];

  // Destroy previous chart if any
  if (activeCharts['colPanel']) {
    activeCharts['colPanel'].destroy();
    delete activeCharts['colPanel'];
  }

  if (numeric) {
    const numVals = vals.map(Number).filter(v => !isNaN(v));
    const stats = calcStats(numVals);

    colAnalysisPanel.innerHTML = `
      <div class="col-panel-header">
        <span class="col-panel-name">📊 ${colName}</span>
        <span class="col-type-tag numeric">Numeric</span>
      </div>
      <div class="stats-row">
        <div class="mini-stat">
          <div class="mini-stat-label">Mean</div>
          <div class="mini-stat-value">${stats.mean}</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-label">Median</div>
          <div class="mini-stat-value">${stats.median}</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-label">Std Dev</div>
          <div class="mini-stat-value">${stats.std}</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-label">Min</div>
          <div class="mini-stat-value">${stats.min}</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-label">Max</div>
          <div class="mini-stat-value">${stats.max}</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-label">Missing</div>
          <div class="mini-stat-value">${stats.missing}</div>
        </div>
      </div>
      <div class="panel-chart-container">
        <canvas id="col-panel-chart"></canvas>
      </div>
    `;

    // Histogram
    const { labels, counts } = buildHistogram(numVals, 8);
    const ctx = document.getElementById('col-panel-chart').getContext('2d');
    activeCharts['colPanel'] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Frequency',
          data: counts,
          backgroundColor: color,
          borderColor: border,
          borderWidth: 2,
          borderRadius: 8,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { title: (items) => `Range: ${items[0].label}` } }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { family: 'Nunito', weight: '700' }, color: '#7a6a8a', maxRotation: 30 }
          },
          y: {
            grid: { color: '#f0e0f0' },
            ticks: { font: { family: 'Nunito', weight: '700' }, color: '#7a6a8a' }
          }
        }
      }
    });

  } else {
    // Categorical analysis
    const freq = calcFrequency(vals);
    const topEntries = Object.entries(freq).sort((a,b) => b[1]-a[1]).slice(0, 10);
    const uniqueCount = Object.keys(freq).length;
    const mostCommon = topEntries[0];

    colAnalysisPanel.innerHTML = `
      <div class="col-panel-header">
        <span class="col-panel-name">🏷️ ${colName}</span>
        <span class="col-type-tag categorical">Categorical</span>
      </div>
      <div class="stats-row">
        <div class="mini-stat">
          <div class="mini-stat-label">Unique Values</div>
          <div class="mini-stat-value">${uniqueCount}</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-label">Most Common</div>
          <div class="mini-stat-value">${mostCommon[0]}</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-label">Top Frequency</div>
          <div class="mini-stat-value">${mostCommon[1]}</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-label">Missing</div>
          <div class="mini-stat-value">${vals.filter(v => !v || v === '').length}</div>
        </div>
      </div>
      <div class="panel-chart-container">
        <canvas id="col-panel-chart"></canvas>
      </div>
    `;

    const ctx = document.getElementById('col-panel-chart').getContext('2d');
    activeCharts['colPanel'] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: topEntries.map(e => e[0]),
        datasets: [{
          label: 'Count',
          data: topEntries.map(e => e[1]),
          backgroundColor: topEntries.map((_, i) => PASTEL_COLORS[i % PASTEL_COLORS.length]),
          borderColor: topEntries.map((_, i) => PASTEL_BORDERS[i % PASTEL_BORDERS.length]),
          borderWidth: 2,
          borderRadius: 8,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: {
            grid: { color: '#f0e0f0' },
            ticks: { font: { family: 'Nunito', weight: '700' }, color: '#7a6a8a' }
          },
          y: {
            grid: { display: false },
            ticks: { font: { family: 'Nunito', weight: '700' }, color: '#7a6a8a' }
          }
        }
      }
    });
  }
}

// ── CHART GALLERY ──
function buildChartGallery() {
  // Destroy old charts
  Object.keys(activeCharts).forEach(key => {
    if (key !== 'colPanel') { activeCharts[key].destroy(); delete activeCharts[key]; }
  });
  chartGallery.innerHTML = '';

  const numericCols = columns.filter(c => isNumeric(getColumnValues(c)));

  if (numericCols.length === 0) {
    chartGallery.innerHTML = '<p style="color:var(--text-muted);font-weight:600;padding:1rem;">No numeric columns found for chart generation.</p>';
    return;
  }

  numericCols.forEach((col, i) => {
    const vals = getColumnValues(col).map(Number).filter(v => !isNaN(v));
    const color = PASTEL_COLORS[i % PASTEL_COLORS.length];
    const border = PASTEL_BORDERS[i % PASTEL_BORDERS.length];
    const stats = calcStats(vals);

    const cardId = `chart-${i}`;
    const card = document.createElement('div');
    card.className = 'chart-card';
    card.innerHTML = `
      <div class="chart-card-title">📈 ${col}</div>
      <div class="chart-card-sub">Mean: ${stats.mean} · Min: ${stats.min} · Max: ${stats.max}</div>
      <div class="chart-card-canvas"><canvas id="${cardId}"></canvas></div>
    `;
    chartGallery.appendChild(card);

    // Line chart showing values across rows
    const labels = parsedData.map((_, idx) => `#${idx + 1}`);
    const ctx = document.getElementById(cardId).getContext('2d');
    activeCharts[cardId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: col,
          data: vals,
          borderColor: border,
          backgroundColor: color,
          borderWidth: 2.5,
          pointRadius: vals.length > 50 ? 0 : 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.4,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            display: false,
            grid: { display: false }
          },
          y: {
            grid: { color: '#f0e0f0' },
            ticks: { font: { family: 'Nunito', weight: '700' }, color: '#7a6a8a', maxTicksLimit: 5 }
          }
        }
      }
    });
  });
}

// ── RESET ──
function resetAll() {
  parsedData = [];
  columns = [];
  activeColTab = null;

  // Destroy all charts
  Object.values(activeCharts).forEach(c => c.destroy());
  activeCharts = {};

  // Reset DOM
  fileInfoBar.classList.add('hidden');
  resultsSection.classList.add('hidden');
  document.getElementById('upload-section').classList.remove('hidden');
  summaryCards.innerHTML = '';
  tableHead.innerHTML = '';
  tableBody.innerHTML = '';
  colTabs.innerHTML = '';
  colAnalysisPanel.innerHTML = '';
  chartGallery.innerHTML = '';
  fileInput.value = '';
}

// ── UTILITY FUNCTIONS ──

function getColumnValues(col) {
  return parsedData.map(row => row[col] ?? '');
}

function isNumeric(values) {
  const nonEmpty = values.filter(v => v !== '' && v !== null && v !== undefined);
  if (nonEmpty.length === 0) return false;
  return nonEmpty.every(v => !isNaN(Number(v)));
}

function calcStats(numVals) {
  if (numVals.length === 0) return { mean:0, median:0, std:0, min:0, max:0, missing:0 };
  const n = numVals.length;
  const mean = numVals.reduce((a,b) => a+b, 0) / n;
  const sorted = [...numVals].sort((a,b) => a-b);
  const median = n % 2 === 0
    ? (sorted[n/2 - 1] + sorted[n/2]) / 2
    : sorted[Math.floor(n/2)];
  const variance = numVals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / n;
  const std = Math.sqrt(variance);
  const allVals = getColumnValues(activeColTab || Object.keys(parsedData[0])[0]);
  const missing = allVals.filter(v => v === '' || v === null || v === undefined).length;
  return {
    mean:   +mean.toFixed(2),
    median: +median.toFixed(2),
    std:    +std.toFixed(2),
    min:    +sorted[0].toFixed(2),
    max:    +sorted[n-1].toFixed(2),
    missing
  };
}

function buildHistogram(vals, bins) {
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const binSize = (max - min) / bins || 1;
  const counts = new Array(bins).fill(0);
  vals.forEach(v => {
    let idx = Math.floor((v - min) / binSize);
    if (idx >= bins) idx = bins - 1;
    counts[idx]++;
  });
  const labels = Array.from({ length: bins }, (_, i) => {
    const lo = (min + i * binSize).toFixed(1);
    const hi = (min + (i+1) * binSize).toFixed(1);
    return `${lo}–${hi}`;
  });
  return { labels, counts };
}

function calcFrequency(vals) {
  const freq = {};
  vals.forEach(v => {
    const key = String(v).trim() || '(empty)';
    freq[key] = (freq[key] || 0) + 1;
  });
  return freq;
}
