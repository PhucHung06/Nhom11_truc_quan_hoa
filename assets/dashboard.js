const state = {
  mode: 'part1', // 'part1' | 'part2' | 'part3'
  mono: false,
  mapZoom: 'fig134',
  selectedTopic: null,
  p3Granularity: 'weekly',
  dowMode: 'total',
  p3RangeStart: 0,
  p3RangeEnd: 0,
  p3RangePreset: 'all',
  p3TopN: 5,
  p3SelectedTopic: null,
  p3MapMode: 'bubble',
  p3MapZoom: 'world',
  p3CountryExpanded: false,
  p3CityView: 'bar'
};

const MAP_PRESETS = {
  fig134: { x: 25, y: 55, w: 645, h: 485 },
  world:  { x: 0,  y: 30, w: 1000, h: 520 },
  us:     { x: 110, y: 120, w: 230, h: 170 },
  eu:     { x: 440, y: 85, w: 175, h: 135 }
};
let currentVB = { ...MAP_PRESETS.fig134 };
let isDragging = false, dragStart = null;

function setMode(m) {
  state.mode = m;
  state.selectedTopic = null;
  renderAll();
}

function toggleMono() {
  state.mono = !state.mono;
  document.documentElement.classList.toggle('mono', state.mono);
  renderAll();
}

function selectTopic(idx) {
  state.selectedTopic = (state.selectedTopic === idx) ? null : idx;
  renderTopicsP2();
}

function updateButtons() {
  const p1 = document.getElementById('btn-part1');
  const p2 = document.getElementById('btn-part2');
  const p3 = document.getElementById('btn-part3');
  const act = 'bg-slate-800 text-white';
  const inact = 'text-slate-600 hover:text-slate-900';
  p1.className = `px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${state.mode === 'part1' ? act : inact}`;
  p2.className = `px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${state.mode === 'part2' ? act : inact}`;
  p3.className = `px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${state.mode === 'part3' ? act : inact}`;

  document.getElementById('view-part1').classList.toggle('hidden', state.mode !== 'part1');
  document.getElementById('view-part2').classList.toggle('hidden', state.mode !== 'part2');
  document.getElementById('view-part3').classList.toggle('hidden', state.mode !== 'part3');

  document.getElementById('mono-dot').style.background = state.mono ? '#9ca3af' : '#d9e03f';
  document.getElementById('mono-label').textContent = state.mono
    ? 'Đang bật: Không màu (Hình 13.5)'
    : 'Phiên bản không màu (Hình 13.5)';

  ['fig134', 'world', 'us', 'eu'].forEach(z => {
    const el = document.getElementById(`zoom-${z}`);
    if (el) {
      const isAct = state.mapZoom === z;
      el.style.background = isAct ? 'var(--accent)' : 'transparent';
      el.style.color = isAct ? '#1f2937' : 'var(--text-main)';
      el.style.borderColor = 'var(--grid-line)';
    }
  });

  const styleToggle = (id, active) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.background = active ? 'var(--accent)' : 'transparent';
    el.style.color = active ? '#1f2937' : 'var(--text-main)';
  };
  styleToggle('p3-ts-weekly', state.p3Granularity === 'weekly');
  styleToggle('dow-total', state.dowMode === 'total');
  styleToggle('dow-average', state.dowMode === 'average');
  styleToggle('p3-ts-daily', state.p3Granularity === 'daily');
  styleToggle('p3-rng-all', state.p3RangePreset === 'all');
  styleToggle('p3-rng-6m', state.p3RangePreset === '6m');
  styleToggle('p3-rng-3m', state.p3RangePreset === '3m');
  styleToggle('p3-rng-q1', state.p3RangePreset === 'q1');
  styleToggle('p3-top-5', state.p3TopN === 5);
  styleToggle('p3-top-10', state.p3TopN === 10);
  styleToggle('p3-top-11', state.p3TopN === 11);
  styleToggle('p3-map-bubble', state.p3MapMode === 'bubble');
  styleToggle('p3-map-density', state.p3MapMode === 'density');
  styleToggle('p3-city-bar', state.p3CityView === 'bar');
  styleToggle('p3-city-treemap', state.p3CityView === 'treemap');
  ['world', 'us', 'eu', 'asia'].forEach(z => {
    const el = document.getElementById(`p3-zoom-${z}`);
    if (el) {
      const isAct = state.p3MapZoom === z;
      el.style.background = isAct ? 'var(--accent)' : 'transparent';
      el.style.color = isAct ? '#1f2937' : 'var(--text-main)';
      el.style.borderColor = 'var(--grid-line)';
    }
  });
}

function renderDOW() {
  const container = document.getElementById('dow-chart');
  const w = 520, h = 92;
  const padL = 6, padR = 6, padT = 8, padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVal = Math.max(1, ...dowData.map(d => d.views));
  const barW = plotW / dowData.length;

  let svg = `<svg viewBox="0 0 ${w} ${h}" class="w-full h-auto">`;
  dowData.forEach((d, i) => {
    const bh = (d.views / maxVal) * plotH;
    const x = padL + i * barW + 4;
    const bw = barW - 8;
    const y = padT + (plotH - bh);

    svg += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}"
      fill="var(--dow-fill)" stroke="var(--dow-stroke)" stroke-width="1.3"
      class="cursor-pointer"
      onmouseenter="this.setAttribute('stroke', state.mono ? '#111827' : '#ffffff'); this.setAttribute('stroke-width', '2');"
      onmouseleave="this.setAttribute('stroke', 'var(--dow-stroke)'); this.setAttribute('stroke-width', '1.3');"
      onmousemove="showDowTooltip(event, ${i})" onmouseout="hideTooltip('dow-tooltip')" />`;
    svg += `<text x="${x + bw / 2}" y="${h - 4}" text-anchor="middle" fill="var(--text-muted)">${d.label}</text>`;
  });
  svg += `</svg>`;
  container.innerHTML = svg;
}

function showDowTooltip(e, idx) {
  const d = dowData[idx];
  const tip = document.getElementById('dow-tooltip');
  const rect = document.getElementById('dow-chart').getBoundingClientRect();
  tip.innerHTML = `<div class="font-semibold">${d.full}</div><div>Lượt xem trang: <span class="font-bold tabular-nums">${d.views.toLocaleString('vi-VN')}</span></div>`;
  tip.style.opacity = '1';
  tip.style.left = `${Math.min(rect.width - 155, e.clientX - rect.left + 10)}px`;
  tip.style.top = `${Math.max(0, e.clientY - rect.top + 8)}px`;
}

// Hình 13.1: Daily Bar Chart with single 1K gridline + trendline
function renderTimeSeries() {
  const container = document.getElementById('ts-chart');
  const w = 700, h = 155;
  const padL = 32, padR = 16, padT = 12, padB = 24;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const dailySeries = period.daily;
  const maxVal = Math.max(1000, ...dailySeries.map(d => d.val));

  let svg = `<svg viewBox="0 0 ${w} ${h}" class="w-full h-auto">`;
  const y1k = padT + plotH - (1000 / maxVal) * plotH;
  svg += `<line x1="${padL}" y1="${y1k}" x2="${w - padR}" y2="${y1k}" stroke="var(--grid-line)" stroke-width="0.8" />`;
  svg += `<text x="${padL - 5}" y="${y1k + 4}" text-anchor="end" fill="var(--text-muted)">1K</text>`;
  svg += `<line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="var(--grid-line)" stroke-width="0.8" />`;

  const step = plotW / dailySeries.length;
  const bw = Math.max(1.1, step - 0.55);
  dailySeries.forEach((d, idx) => {
    const bh = (d.val / maxVal) * plotH;
    const x = padL + idx * step;
    const y = padT + plotH - bh;
    svg += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="var(--accent)"
      class="cursor-pointer hover:opacity-75"
      onmousemove="showTsTooltip(event, '${d.date}', ${d.val})"
      onmouseout="hideTooltip('ts-tooltip')" />`;
  });

  const fit = Analytics.trend(dailySeries);
  if (fit) {
    const [y0,y1] = fit.map(v => padT + plotH * (1 - Math.max(0, v) / maxVal));
    svg += `<line x1="${padL + step/2}" y1="${y0}" x2="${w-padR-step/2}" y2="${y1}" stroke="var(--trend-line)" stroke-width="1.5" />`;
  }
  const ticks = Math.min(6, dailySeries.length);
  for (let i=0; i<ticks; i++) {
    const idx = Math.round(i * (dailySeries.length-1) / Math.max(1,ticks-1));
    const anchor = i===0 ? 'start' : i===ticks-1 ? 'end' : 'middle';
    svg += `<text x="${padL+(idx+0.5)*step}" y="${h-4}" text-anchor="${anchor}" fill="var(--text-muted)">${dailySeries[idx].date}</text>`;
  }
  svg += `</svg>`;
  container.innerHTML = svg;
}

function showTsTooltip(e, date, val) {
  const tip = document.getElementById('ts-tooltip');
  const rect = document.getElementById('ts-chart').getBoundingClientRect();
  tip.innerHTML = `<div class="font-semibold">Ngày ${date}</div><div>Lượt xem trang: <span class="font-bold tabular-nums">${val.toLocaleString('vi-VN')}</span></div>`;
  tip.style.opacity = '1';
  tip.style.left = `${Math.max(4, Math.min(rect.width - 155, e.clientX - rect.left - 50))}px`;
  tip.style.top = `4px`;
}

function renderTopics(targetId, interactive) {
  const container = document.getElementById(targetId);
  const maxViews = Math.max(1, topicsData[0]?.views || 0);

  let html = '';
  topicsData.forEach((t, idx) => {
    const widthPct = (t.views / maxViews) * 100;
    const isSel = interactive && state.selectedTopic === idx;
    html += `
      <div ${interactive ? `onclick="selectTopic(${idx})"` : ''}
        class="grid grid-cols-12 items-center gap-2 text-xs ${interactive ? 'cursor-pointer rounded px-1 py-0.5 hover:bg-black/15' : ''} ${isSel ? 'ring-1 ring-[var(--accent)] bg-black/20' : ''}">
        <div class="col-span-5 text-right pr-1 truncate" style="color: var(--text-muted);" title="${esc(t.name)}">
          ${esc(t.name)}
        </div>
        <div class="col-span-7 flex items-center gap-2">
          <div class="flex-1 h-4 overflow-hidden">
            <div class="h-full" style="width: ${widthPct}%; background: var(--accent);"></div>
          </div>
          <span class="tabular-nums shrink-0 w-12 text-left" style="color: var(--text-main);">
            ${t.views.toLocaleString('vi-VN')}
          </span>
        </div>
      </div>
    `;
  });
  container.innerHTML = html || 'Kỳ này chưa có lượt xem thuộc các chủ đề trong workbook.';

  if (interactive) {
    const detailBox = document.getElementById('topic-detail');
    if (state.selectedTopic !== null && topicsData[state.selectedTopic]) {
      const sel = topicsData[state.selectedTopic];
      detailBox.classList.remove('hidden');
      detailBox.innerHTML = `
        <div class="flex items-center justify-between font-semibold">
          <span>Trang đích thuộc chủ đề ${esc(sel.name)}</span>
          <button onclick="selectTopic(${state.selectedTopic})" class="underline font-normal">Đóng</button>
        </div>
        <ul class="list-disc pl-5 space-y-1">
          ${sel.articles.map(articleDetail).join('')}
        </ul>
      `;
    } else {
      detailBox.classList.add('hidden');
    }
  }
}

function renderTopicsP2() {
  renderTopics('topics-chart-p2', true);
}

function setMapZoom(z) {
  state.mapZoom = z;
  if (MAP_PRESETS[z]) currentVB = { ...MAP_PRESETS[z] };
  renderMap();
  updateButtons();
}

function applyViewBox(svg) {
  svg.setAttribute('viewBox', `${currentVB.x.toFixed(1)} ${currentVB.y.toFixed(1)} ${currentVB.w.toFixed(1)} ${currentVB.h.toFixed(1)}`);
}

function handleMapWheel(e) {
  e.preventDefault();
  const svg = document.getElementById('world-svg');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  const mx = (e.clientX - rect.left) / rect.width;
  const my = (e.clientY - rect.top) / rect.height;
  const factor = e.deltaY > 0 ? 1.18 : 0.84;
  const newW = Math.max(45, Math.min(1000, currentVB.w * factor));
  const newH = newW * (currentVB.h / currentVB.w);
  currentVB.x += (currentVB.w - newW) * mx;
  currentVB.y += (currentVB.h - newH) * my;
  currentVB.w = newW;
  currentVB.h = newH;
  state.mapZoom = 'custom';
  applyViewBox(svg);
  updateButtons();
}

function startMapDrag(e) {
  if (e.target.tagName === 'circle') return;
  isDragging = true;
  dragStart = { cx: e.clientX, cy: e.clientY, vx: currentVB.x, vy: currentVB.y };
}

function moveMapDrag(e) {
  if (!isDragging || !dragStart) return;
  const svg = document.getElementById('world-svg');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  const dx = (e.clientX - dragStart.cx) * (currentVB.w / rect.width);
  const dy = (e.clientY - dragStart.cy) * (currentVB.h / rect.height);
  currentVB.x = dragStart.vx - dx;
  currentVB.y = dragStart.vy - dy;
  state.mapZoom = 'custom';
  applyViewBox(svg);
}

function endMapDrag() {
  isDragging = false;
  dragStart = null;
}

function hideTooltip(id) {
  document.getElementById(id).style.opacity = '0';
}

// ---------------- PART 3: GROUP IMPROVEMENTS (baocao.md) ----------------
const P3_PRESETS = {
  world: { x: 0, y: 30, w: 1000, h: 520 },
  us:    { x: 110, y: 120, w: 230, h: 170 },
  eu:    { x: 440, y: 85, w: 175, h: 135 },
  asia:  { x: 640, y: 165, w: 320, h: 310 }
};
let p3VB = { ...P3_PRESETS.world };
let p3Dragging = false, p3DragStart = null;

function setP3Granularity(g) { state.p3Granularity = g; updateButtons(); renderTimeSeriesP3(); }
function setP3TopN(n) { state.p3TopN = n; state.p3SelectedTopic = null; updateButtons(); renderTopicsP3(); }
function selectP3Topic(idx) { state.p3SelectedTopic = (state.p3SelectedTopic === idx) ? null : idx; renderTopicsP3(); }
function setP3MapMode(m) { state.p3MapMode = m; updateButtons(); renderMapP3(); }
function setP3MapZoom(z) { state.p3MapZoom = z; if (P3_PRESETS[z]) p3VB = { ...P3_PRESETS[z] }; updateButtons(); renderMapP3(); }
function toggleP3CountryExpand() { state.p3CountryExpanded = !state.p3CountryExpanded; renderCountryChartP3(); }
function setP3CityView(v) { state.p3CityView = v; updateButtons(); renderCityP3(); }

let p3DowGeom = { w: 520, bars: [] };
function setDowMode(mode) {
  state.dowMode = mode;
  updateButtons();
  renderDOWP3();
}
function renderDOWP3() {
  const container = document.getElementById('dow-chart-p3');
  const data = period.dow.map(d => ({...d, value: d.count
    ? (state.dowMode === 'average' ? d.views/d.count : d.views) : null}));
  const w = 520, h = 146;
  const padL = 8, padR = 8, padT = 48, padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const values = data.filter(d => d.count).map(d => d.value);
  const maxV = Math.max(...values), minV = Math.min(...values);
  const barW = plotW / data.length;
  p3DowGeom = { w, bars: [] };
  let svg = `<svg viewBox="0 0 ${w} ${h}" class="w-full h-auto">`;
  data.forEach((d, i) => {
    const bh = (d.value / (maxV || 1)) * plotH;
    const x = padL + i * barW + 5;
    const bw = barW - 10;
    const y = padT + (plotH - bh);
    p3DowGeom.bars.push({ cx: x + bw / 2, ...d });
    svg += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="2"
      fill="var(--accent)" fill-opacity="0.95" class="cursor-pointer"
      onmousemove="showDowTooltipP3(event, ${i})" onmouseout="hideTooltip('dow-tooltip-p3')" />`;
    if (!d.count || d.value === maxV || d.value === minV) {
      svg += `<text x="${x + bw / 2}" y="${y - 5}" text-anchor="middle" fill="var(--text-main)" font-weight="600">${d.count ? decimal(d.value) : '—'}</text>`;
    }
    svg += `<text x="${x + bw / 2}" y="${h - 4}" text-anchor="middle" fill="var(--text-muted)">${d.label}</text>`;
  });
  svg += `</svg>`;
  container.innerHTML = svg;
}

function showDowTooltipP3(e, idx) {
  const d = p3DowGeom.bars[idx];
  const tip = document.getElementById('dow-tooltip-p3');
  const rect = document.getElementById('dow-chart-p3').getBoundingClientRect();
  tip.innerHTML = `<span class="font-semibold">${d.full}</span> · <span class="font-bold tabular-nums">${fmt(d.views)}</span> lượt · ${d.count} ngày · TB ${d.count ? decimal(d.views / d.count) : "—"}/ngày`;
  tip.style.opacity = '1';
  const tw = tip.offsetWidth || 220;
  const cx = (d.cx / p3DowGeom.w) * rect.width;
  tip.style.left = `${Math.max(0, Math.min(rect.width - tw, cx - tw / 2))}px`;
  tip.style.top = `0px`; // [2a] luôn nằm trong dải phía trên mọi cột, không che cột nào
}

let p3TsPoints = [];
let p3TsGeom = { padL: 40, padR: 18, padT: 22, padB: 26, w: 700, h: 180 };

function renderTimeSeriesP3() {
  const container = document.getElementById('ts-chart-p3');
  const isWeekly = state.p3Granularity === 'weekly';
  const series = isWeekly ? Analytics.weekly(period.daily) : period.daily;
  const peaks = Analytics.peaks(series);
  const peakIndex = new Map(peaks.map((peak, i) => [peak.point, i+1]));
  const w = 700, h = 196;
  const padL = 18, padR = 18, padT = 46, padB = 26; // dải trên cùng dành cho tooltip
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  p3TsGeom = { padL, padR, padT, padB, w, h, plotW, plotH };

  const rawMax = Math.max(...series.map(d => d.val), isWeekly ? 3000 : 800);
  const stepY = isWeekly ? 1000 : 300;
  const maxVal = Math.ceil((rawMax * 1.12) / stepY) * stepY;

  const n = series.length;
  p3TsPoints = series.map((d, idx) => {
    const x = padL + (n === 1 ? plotW / 2 : (idx / (n - 1)) * plotW);
    const y = padT + plotH - (d.val / maxVal) * plotH;
    return { x, y, date: d.date, endDate: d.endDate, days: d.days, val: d.val, peak: peakIndex.get(d) };
  });

  const lineColor = state.mono ? '#475569' : 'var(--accent)';
  const areaColor = state.mono ? '#9ca3af' : '#d9e03f';

  let svg = `<svg viewBox="0 0 ${w} ${h}" class="w-full h-auto">`;
  svg += `<defs>
    <linearGradient id="p3-area-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${areaColor}" stop-opacity="0.28" />
      <stop offset="100%" stop-color="${areaColor}" stop-opacity="0.02" />
    </linearGradient>
  </defs>`;

  // [1b] Bỏ trục tung: xem số qua tooltip ở chấm đỏ + nhãn cố định tuần cao nhất/thấp nhất
  svg += `<line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="var(--grid-line)" stroke-width="0.8" />`;

  // Area + Line paths
  const lineD = p3TsPoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${p3TsPoints[p3TsPoints.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${p3TsPoints[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
  svg += `<path d="${areaD}" fill="url(#p3-area-grad)" />`;
  svg += `<path d="${lineD}" fill="none" stroke="${lineColor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`;

  // Dynamic least-squares trendline
  const fit = Analytics.trend(series);
  if (fit) {
    const [y0, y1] = fit.map(v => padT + plotH * (1 - Math.max(0,v) / maxVal));
    const tCol = state.mono ? '#0f172a' : '#ffffff';
    const tWidth = state.mono ? '2.4' : '1.4';
    svg += `<line x1="${padL}" y1="${y0.toFixed(1)}" x2="${w - padR}" y2="${y1.toFixed(1)}" stroke="${tCol}" stroke-width="${tWidth}" stroke-dasharray="5 3" />`;
  }

  // Chấm đỏ cho từng tuần (hoặc các điểm nổi bật khi xem theo ngày); nhãn cố định cho cao nhất, thấp nhất và đỉnh [1c]
  const dotCol = 'var(--week-dot)';
  const vMax = Math.max(...p3TsPoints.map(p => p.val));
  const vMin = Math.min(...p3TsPoints.map(p => p.val));
  const clampX = x => Math.min(w - padR - 30, Math.max(padL + 30, x));
  p3TsPoints.forEach(p => {
    const isMax = p.val === vMax, isMin = p.val === vMin;
    if (isWeekly || n <= 60 || isMax || isMin || p.peak) {
      svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="${dotCol}" stroke="var(--canvas-bg)" stroke-width="1" />`;
    }
    const valTxt = p.val.toLocaleString('vi-VN');
    if (isMax || p.peak) {
      const txt = [p.peak ? '('+p.peak+')' : '', isMax ? valTxt : ''].filter(Boolean).join(' ');
      svg += `<text x="${clampX(p.x)}" y="${p.y - 9}" text-anchor="middle" fill="var(--text-main)" style="font-size:10.5px; font-weight:600;">${txt}</text>`;
    }
    if (isMin && !isMax) {
      svg += `<text x="${clampX(p.x)}" y="${Math.min(p.y + 16, padT + plotH - 2)}" text-anchor="middle" fill="var(--text-main)" style="font-size:10.5px; font-weight:600;">${valTxt}</text>`;
    }
  });

  // Dynamic X-axis ticks (start/end anchored to prevent clipping)
  const tickCount = Math.min(6, n);
  for (let t = 0; t < tickCount; t++) {
    const idx = tickCount === 1 ? 0 : Math.round((t / (tickCount - 1)) * (n - 1));
    const p = p3TsPoints[idx];
    const anchor = t === 0 ? 'start' : (t === tickCount - 1 ? 'end' : 'middle');
    svg += `<text x="${p.x.toFixed(1)}" y="${h - 5}" text-anchor="${anchor}" fill="var(--text-muted)">${p.date}</text>`;
  }

  // Hover crosshair + active dot + transparent capture rect
  svg += `<line id="p3-ts-crosshair" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="var(--text-muted)" stroke-dasharray="2 2" stroke-width="1" opacity="0" />`;
  svg += `<circle id="p3-ts-dot" cx="0" cy="0" r="5.5" fill="var(--week-dot)" stroke="var(--text-main)" stroke-width="1.5" opacity="0" />`;
  svg += `<rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="transparent" class="cursor-crosshair"
    onmousemove="handleTsP3Hover(event)" onmouseout="hideTsP3Hover()" />`;
  svg += `</svg>`;

  container.innerHTML = svg;
  const notes = [];
  if (isWeekly) {
    const partial = series.filter(p=>p.days < 7).map(p=>`${p.date}–${p.endDate} (${p.days}/7 ngày)`);
    if (partial.length) notes.push('Tuần thiếu ngày: '+partial.join(', ')+'.');
  }
  peaks.forEach(({point, topic}, i) => {
    const when = isWeekly ? point.date+'–'+point.endDate : point.date;
    const contribution = topic ? `${topic.name} dẫn đầu trong Topic Areas (${fmt(topic.views)} lượt).` : 'Chưa có lượt thuộc Topic Areas.';
    notes.push(`(${i+1}) ${when} · ${fmt(point.val)} lượt. ${contribution}`);
  });
  byId('series-notes').innerHTML = notes.map(note=>`<p>${esc(note)}</p>`).join('');
  const titleEl = document.getElementById('p3-ts-title');
  if (titleEl) titleEl.textContent = isWeekly ? 'Lượt xem theo tuần' : 'Lượt xem theo ngày';
  const hintEl = document.getElementById('p3-ts-hint');
  if (hintEl) {
    hintEl.textContent = isWeekly
      ? `Di chuột vào ${state.mono ? 'chấm' : 'chấm đỏ'} để xem số lượt của từng tuần`
      : 'Di chuột lên đường để xem số lượt từng ngày';
  }

}

function handleTsP3Hover(e) {
  if (!p3TsPoints.length) return;
  const container = document.getElementById('ts-chart-p3');
  const rect = container.getBoundingClientRect();
  const svgX = ((e.clientX - rect.left) / rect.width) * p3TsGeom.w;

  let best = p3TsPoints[0], bestDist = Infinity;
  for (const p of p3TsPoints) {
    const d = Math.abs(p.x - svgX);
    if (d < bestDist) { bestDist = d; best = p; }
  }

  const ch = document.getElementById('p3-ts-crosshair');
  const dot = document.getElementById('p3-ts-dot');
  if (ch) { ch.setAttribute('x1', best.x.toFixed(1)); ch.setAttribute('x2', best.x.toFixed(1)); ch.setAttribute('opacity', '1'); }
  if (dot) { dot.setAttribute('cx', best.x.toFixed(1)); dot.setAttribute('cy', best.y.toFixed(1)); dot.setAttribute('opacity', '1'); }

  const tip = document.getElementById('ts-tooltip-p3');
  if (state.p3Granularity === 'weekly') {
    const partial = best.days && best.days < 7 ? ` (${best.days}/7 ngày trong kỳ)` : '';
    tip.innerHTML = `<span class="font-semibold">Tuần ${best.date} – ${best.endDate}</span> · <span class="font-bold tabular-nums">${best.val.toLocaleString('vi-VN')}</span> lượt${partial}`;
  } else {
    tip.innerHTML = `<span class="font-semibold">Ngày ${best.date}</span> · <span class="font-bold tabular-nums">${best.val.toLocaleString('vi-VN')}</span> lượt`;
  }
  tip.style.opacity = '1';
  const tw = tip.offsetWidth || 150;
  const px = (best.x / p3TsGeom.w) * rect.width;
  tip.style.left = `${Math.max(0, Math.min(rect.width - tw, px - tw / 2))}px`;
  tip.style.top = `0px`;
}

function hideTsP3Hover() {
  const ch = document.getElementById('p3-ts-crosshair');
  const dot = document.getElementById('p3-ts-dot');
  if (ch) ch.setAttribute('opacity', '0');
  if (dot) dot.setAttribute('opacity', '0');
  hideTooltip('ts-tooltip-p3');
}

function renderSparklineP3() {
  const el = document.getElementById('ts-sparkline-p3');
  if (!el) return;
  const w = 700, h = 40;
  const maxVal = Math.max(1, ...dailySeries.map(d => d.val));
  const n = dailySeries.length;
  const pts = dailySeries.map((d, i) => {
    const x = (i / (n - 1)) * w;
    const y = h - 4 - (d.val / maxVal) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const sx = (state.p3RangeStart / (n - 1)) * w;
  const ex = (state.p3RangeEnd / (n - 1)) * w;
  const lineCol = state.mono ? '#64748b' : 'var(--accent)';
  el.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="w-full h-full block">
      <polyline points="${pts.join(' ')}" fill="none" stroke="${lineCol}" stroke-width="1.2" stroke-opacity="0.7" />
      <rect x="0" y="0" width="${sx.toFixed(1)}" height="${h}" fill="rgba(15,23,42,0.52)" />
      <rect x="${ex.toFixed(1)}" y="0" width="${(w - ex).toFixed(1)}" height="${h}" fill="rgba(15,23,42,0.52)" />
      <rect x="${sx.toFixed(1)}" y="0.5" width="${Math.max(2, ex - sx).toFixed(1)}" height="${h - 1}" fill="none" stroke="${lineCol}" stroke-width="1.2" />
    </svg>
  `;
}

// Top Topics [3a, 3b]
function renderTopicsP3() {
  const container = document.getElementById('topics-chart-p3');
  const total = topicsData.reduce((a, b) => a + b.views, 0);
  const maxViews = Math.max(1, topicsData[0]?.views || 0);
  const shown = topicsData.slice(0, state.p3TopN);
  const rest = topicsData.slice(state.p3TopN);
  const restViews = rest.reduce((a, b) => a + b.views, 0);

  let html = '';
  shown.forEach((t, idx) => {
    const pct = (100*t.views/total).toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1});
    const w = (t.views / Math.max(maxViews,restViews)) * 100;
    const isTop3 = idx < 3;
    const barCol = isTop3 ? 'var(--accent)' : '#8e9394';
    const op = isTop3 ? '1' : '0.45';
    const isSel = state.p3SelectedTopic === idx;
    html += `
      <div onclick="selectP3Topic(${idx})"
        class="grid grid-cols-12 items-center gap-2 text-xs cursor-pointer rounded px-1 py-0.5 hover:bg-black/15 ${isSel ? 'ring-1 ring-[var(--accent)] bg-black/20' : ''}">
        <div class="col-span-5 text-right pr-1 truncate ${isTop3 ? 'font-semibold' : ''}" style="color: ${isTop3 ? 'var(--text-main)' : 'var(--text-muted)'};" title="${esc(t.name)}">
          ${esc(t.name)}
        </div>
        <div class="col-span-7 flex items-center gap-2">
          <div class="flex-1 h-4 overflow-hidden">
            <div class="h-full" style="width:${w}%; background:${barCol}; opacity:${op};"></div>
          </div>
          <span class="tabular-nums shrink-0 w-24 text-left">${t.views.toLocaleString('vi-VN')} <span style="color:var(--text-muted);">(${pct}%)</span></span>
        </div>
      </div>
    `;
  });

  if (restViews > 0) {
    const restPct = (100*restViews/total).toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1});
    const restW = 100 * restViews / Math.max(maxViews,restViews);
    html += `
      <div class="grid grid-cols-12 items-center gap-2 text-xs px-1 pt-1.5 mt-1 border-t" style="border-color: var(--grid-line);">
        <div class="col-span-5 text-right pr-1 italic" style="color: var(--text-muted);">Còn lại (${rest.length} chủ đề)</div>
        <div class="col-span-7 flex items-center gap-2">
          <div class="flex-1 h-4 overflow-hidden">
            <div class="h-full" style="width:${restW}%; background:#8e9394; opacity:0.35;"></div>
          </div>
          <span class="tabular-nums shrink-0 w-24 text-left">${restViews.toLocaleString('vi-VN')} <span style="color:var(--text-muted);">(${restPct}%)</span></span>
        </div>
      </div>
    `;
  }
  container.innerHTML = html || 'Kỳ này chưa có lượt xem thuộc các chủ đề trong workbook.';

  const detailBox = document.getElementById('topic-detail-p3');
  if (state.p3SelectedTopic !== null && topicsData[state.p3SelectedTopic]) {
    const sel = topicsData[state.p3SelectedTopic];
    detailBox.classList.remove('hidden');
    detailBox.innerHTML = `
      <div class="flex items-center justify-between font-semibold">
        <span>Trang đích thuộc chủ đề ${esc(sel.name)}</span>
        <button onclick="selectP3Topic(${state.p3SelectedTopic})" class="underline font-normal">Đóng</button>
      </div>
      <ul class="list-disc pl-5 space-y-1">
        ${sel.articles.map(articleDetail).join('')}
      </ul>
    `;
  } else {
    detailBox.classList.add('hidden');
  }
}

function handleMapWheelP3(e) {
  e.preventDefault();
  const svg = document.getElementById('world-svg-p3');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  const mx = (e.clientX - rect.left) / rect.width;
  const my = (e.clientY - rect.top) / rect.height;
  const factor = e.deltaY > 0 ? 1.18 : 0.84;
  const newW = Math.max(45, Math.min(1000, p3VB.w * factor));
  const newH = newW * (p3VB.h / p3VB.w);
  p3VB.x += (p3VB.w - newW) * mx;
  p3VB.y += (p3VB.h - newH) * my;
  p3VB.w = newW;
  p3VB.h = newH;
  state.p3MapZoom = 'custom';
  svg.setAttribute('viewBox', `${p3VB.x.toFixed(1)} ${p3VB.y.toFixed(1)} ${p3VB.w.toFixed(1)} ${p3VB.h.toFixed(1)}`);
  updateButtons();
}
function startMapDragP3(e) {
  if (e.target.tagName === 'circle') return;
  p3Dragging = true;
  p3DragStart = { cx: e.clientX, cy: e.clientY, vx: p3VB.x, vy: p3VB.y };
}
function moveMapDragP3(e) {
  if (!p3Dragging || !p3DragStart) return;
  const svg = document.getElementById('world-svg-p3');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  p3VB.x = p3DragStart.vx - (e.clientX - p3DragStart.cx) * (p3VB.w / rect.width);
  p3VB.y = p3DragStart.vy - (e.clientY - p3DragStart.cy) * (p3VB.h / rect.height);
  state.p3MapZoom = 'custom';
  svg.setAttribute('viewBox', `${p3VB.x.toFixed(1)} ${p3VB.y.toFixed(1)} ${p3VB.w.toFixed(1)} ${p3VB.h.toFixed(1)}`);
}
function endMapDragP3() { p3Dragging = false; p3DragStart = null; }


const byId = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('vi-VN');
const decimal = n => n.toLocaleString('vi-VN',{maximumFractionDigits:1});
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let source, period, fullPeriod, p3Period, comparison, dailySeries, dowData, topicsData;
let mapPoints = [];
const blogByLanding = new Map();

function articleDetail(page) {
  const article = blogByLanding.get(page.name);
  const info = article ? `<div>${esc(article.title)} · ${article.publication_date
    ? 'Ngày đăng theo tác giả: '+esc(article.publication_date) : 'Ngày đăng chưa xác minh'}</div>` : '';
  return `<li><span class="break-all">${esc(page.name)} · ${fmt(page.views)} lượt</span>${info}</li>`;
}


function setRange(start, end, preset) {
  state.p3RangeStart = start;
  state.p3RangeEnd = end;
  state.p3RangePreset = preset;
  state.selectedTopic = state.p3SelectedTopic = null;
  p3Period = Analytics.summarize(source, start, end);
  comparison = Analytics.previousPeriod(source, start, end);
  document.querySelectorAll('.tooltip-box').forEach(el => el.style.opacity = '0');
  byId('p3-range-start').value = start;
  byId('p3-range-end').value = end;
  byId('p3-range-label').textContent = `${dailySeries[start].date} – ${dailySeries[end].date}`;
  renderAll();
}

function onP3RangeInput(which, val) {
  const {p3RangeStart: start, p3RangeEnd: end} = state;
  if (which === 'start') setRange(Math.min(+val,end),end,'custom');
  else setRange(start,Math.max(+val,start),'custom');
}

function setP3RangePreset(preset) {
  const last = dailySeries.length - 1;
  if (preset === 'all') return setRange(0,last,preset);
  const idx = iso => dailySeries.findIndex(d => d.iso >= iso);
  if (preset === 'q1') return setRange(idx('2016-01-01'),idx('2016-04-01')-1,preset);
  const start = new Date(dailySeries[last].ms);
  start.setUTCMonth(start.getUTCMonth() - (preset === '6m' ? 6 : 3));
  start.setUTCDate(start.getUTCDate()+1);
  setRange(idx(start.toISOString().slice(0,10)),last,preset);
}

function renderKPIs() {
  const cards = [[period.views,'lượt xem trang','views','views'],[period.users,'tổng Users','users','users'],
    [period.pageCount,'trang đích được truy cập','pages','pageCount']];
  const html = cards.map(([val,label,key,metric]) => {
    byId('kpi-'+key).textContent = fmt(val);
    let delta = '';
    if (comparison.summary) {
      const base = comparison.summary[metric];
      const change = base ? 100*(val-base)/base : null;
      const sign = change > 0 ? '▲' : change < 0 ? '▼' : '=';
      const description = change === null ? 'Kỳ trước bằng 0 · chưa tính được %' : `${sign} ${decimal(Math.abs(change))}%`;
      delta = `<div class="text-xs font-semibold" style="color:var(--${change < 0 ? 'down' : 'up'})">${description}</div>`;
    }
    return `<div class="p-3 rounded border" style="border-color:var(--grid-line);background:rgba(0,0,0,.08)">
      <div class="text-2xl sm:text-3xl font-bold tabular-nums leading-none">${fmt(val)}</div>
      <div class="text-xs sm:text-sm mt-1 italic">${label}</div>${delta}</div>`;
  });
  const formatDay = ms => new Date(ms).toLocaleDateString('vi-VN',{timeZone:'UTC'});
  const dates = formatDay(comparison.from)+' – '+formatDay(comparison.to);
  const status = comparison.summary ? 'So với kỳ liền trước' : 'Chưa đủ dữ liệu đối chiếu với kỳ';
  byId('kpi-p3').innerHTML = html.join('')+`<div class="text-xs"><p>${status} ${dates}.</p>
    <p>Users cộng theo dòng. Thiếu ID để đếm người dùng duy nhất.</p>${period.unknownPage ? '<p>Trang đích chưa xác định: '+fmt(period.unknownPage)+' lượt.</p>' : ''}</div>`;
}

function ranking(id, rows, total, city=false) {
  const max = Math.max(1,...rows.map(r=>r.views));
  byId(id).innerHTML = rows.map(r=>{
    const label = city ? `${r.name} (${r.country})` : r.name;
    const pct = (100*r.views / (total||1)).toLocaleString('vi-VN',{maximumFractionDigits:1});
    return `<div class="grid grid-cols-12 items-center gap-2 text-xs" title="${esc(label)} · ${fmt(r.views)} lượt">
      <div class="col-span-5 truncate">${esc(label)}</div><div class="col-span-2 text-right tabular-nums">${fmt(r.views)}</div>
      <div class="col-span-5 flex items-center gap-2"><div class="flex-1 h-3"><div class="h-full" style="width:${r.views*100/max}%;background:var(--accent)"></div></div><span class="w-12 text-right">${pct}%</span></div></div>`;
  }).join('') || 'Kỳ này chưa có địa danh xác định.';
}

function renderCountryChartP3() {
  const list=period.countries;
  byId('p3-country-btn').textContent=state.p3CountryExpanded?'Thu gọn':`Xem tất cả (${list.length})`;
  ranking('country-chart-p3',state.p3CountryExpanded?list:Analytics.topWithRest(list,10),period.views);
}

function tip(event, container, id, message) {
  const el=byId(id), rect=byId(container).getBoundingClientRect();
  el.textContent=message;
  el.style.opacity='1';
  el.style.left=Math.max(0,Math.min(rect.width-el.offsetWidth,event.clientX-rect.left+8))+'px';
  el.style.top=Math.max(0,event.clientY-rect.top-el.offsetHeight-4)+'px';
}

// Recursively divide each rectangle by the summed weights of its two children.
function tile(items, box, draw) {
  if (!items.length) return;
  if (items.length===1) return draw(items[0],box);
  const total=items.reduce((s,r)=>s+r.views,0);
  let split=1, weight=items[0].views;
  while (split<items.length-1 && Math.abs(total/2-weight-items[split].views)<Math.abs(total/2-weight)) {
    weight+=items[split++].views;
  }
  const [x,y,w,h]=box, share=weight/total;
  if(w>=h) {
    tile(items.slice(0,split),[x,y,w*share,h],draw);
    tile(items.slice(split),[x+w*share,y,w*(1-share),h],draw);
  } else {
    tile(items.slice(0,split),[x,y,w,h*share],draw);
    tile(items.slice(split),[x,y+h*share,w,h*(1-share)],draw);
  }
}

function lerpColor(c1, c2, t) {
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
  return `rgb(${r},${g},${b})`;
}

function renderTreemap(p3=false) {
  const id=p3?'city-container-p3':'treemap-container', tipId=p3?'treemap-tooltip-p3':'treemap-tooltip';
  const groups=new Map();
  for(const c of period.cities.filter(c=>c.views>0)) {
    if(!groups.has(c.country)) groups.set(c.country,[]);
    groups.get(c.country).push(c);
  }
  const countries=Array.from(groups,([name,cities])=>({name,cities,views:cities.reduce((s,c)=>s+c.views,0)}))
    .sort((a,b)=>b.views-a.views);
  const leaves=[];
  const el=byId(id);

  if (!p3) {
    let svg='<svg viewBox="0 0 760 400" class="w-full h-auto" aria-label="Diện tích theo lượt xem của thành phố trong từng quốc gia">';
    tile(Analytics.topWithRest(countries,12),[0,0,760,400],(country,box)=>{
      const [gx,gy,gw,gh]=box;
      const list=country.cities?Analytics.topWithRest(country.cities,14):[{name:'Các quốc gia còn lại',views:country.views}];
      tile(list,box,(c,[x,y,w,h])=>{
        const label=country.cities?`${c.name} (${country.name})`:c.name;
        const idx=leaves.push(`${label} · ${fmt(c.views)} lượt`)-1;
        svg+=`<g data-leaf="${idx}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--accent)" fill-opacity=".8" stroke="var(--canvas-bg)" stroke-width=".6"/>`;
        if(w>48 && h>18) {
          const chars=Math.floor((w-8)/7);
          const text=c.name.length>chars?c.name.slice(0,chars-1)+'…':c.name;
          svg+=`<text x="${x+4}" y="${y+14}" fill="#17212b">${esc(text)}</text>`;
          if(h>34) svg+=`<text x="${x+4}" y="${y+29}" fill="#17212b">${fmt(c.views)}</text>`;
        }
        svg+='</g>';
      });
      svg+=`<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" fill="none" stroke="var(--text-main)" stroke-width="2" pointer-events="none"/>`;
      if(gw>115 && gh>75) {
        svg+=`<text x="${gx+gw-4}" y="${gy+gh-5}" text-anchor="end" fill="#17212b" stroke="var(--accent)" stroke-width="3" paint-order="stroke" pointer-events="none">${esc(country.name)}</text>`;
      }
    });
    el.innerHTML=leaves.length?svg+'</svg>':'Kỳ này chưa có thành phố xác định.';
  } else {
    // Part 3: Scientific hierarchical treemap [8b, 8c]
    const totalMapped = countries.reduce((s,c)=>s+c.views, 0) || 1;
    const topCountries = Analytics.topWithRest(countries, 6);
    const maxCityViews = Math.max(1, ...period.cities.map(c=>c.views));
    const logMax = Math.log1p(maxCityViews);
    const cLow = state.mono ? [203,213,225] : [111,119,84];
    const cHigh = state.mono ? [71,85,105] : [217,224,63];
    const restFill = state.mono ? '#e2e8f0' : '#646a6c';
    const restText = state.mono ? '#334155' : '#e2e8f0';
    const hdrFill = state.mono ? '#334155' : 'rgba(15,23,42,0.82)';

    let defs = '<defs>', body = '';
    let clipSeq = 0;

    tile(topCountries, [0, 0, 760, 400], (country, box) => {
      const [gx, gy, gw, gh] = box;
      const px = gx + 1.5, py = gy + 1.5, pw = Math.max(0, gw - 3), ph = Math.max(0, gh - 3);
      if (pw < 4 || ph < 4) return;

      const isOtherCountry = !country.cities;
      const showHeader = pw >= 55 && ph >= 36;
      const headerH = showHeader ? 18 : 0;

      body += `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="3" fill="${state.mono ? '#cbd5e1' : '#3f4345'}" stroke="${state.mono ? '#94a3b8' : '#2e3133'}" stroke-width="0.8"/>`;

      if (showHeader) {
        const hdrId = `tm-hdr-${clipSeq++}`;
        defs += `<clipPath id="${hdrId}"><rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${headerH}"/></clipPath>`;
        body += `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${headerH}" rx="2" fill="${hdrFill}"/>`;
        const cLabel = isOtherCountry ? country.name : (pw >= 145 ? `${country.name} · ${fmt(country.views)}` : country.name);
        body += `<text x="${(px + 5).toFixed(1)}" y="${(py + 12.5).toFixed(1)}" fill="#ffffff" clip-path="url(#${hdrId})" style="font-size:10.5px;font-weight:600;">${esc(cLabel)}</text>`;
      }

      const area = pw * ph;
      const cityLimit = area > 55000 ? 7 : (area > 20000 ? 4 : 2);
      const list = isOtherCountry
        ? [{name: 'Các quốc gia khác', views: country.views, isRest: true}]
        : Analytics.topWithRest(country.cities, cityLimit).map(c => ({
            ...c,
            isRest: !country.cities.includes(c)
          }));

      const innerBox = [px + 1, py + headerH + 1, Math.max(1, pw - 2), Math.max(1, ph - headerH - 2)];
      tile(list, innerBox, (c, [x, y, w, h]) => {
        if (w < 1.5 || h < 1.5) return;
        const pct = decimal((c.views / totalMapped) * 100);
        const label = isOtherCountry ? c.name : `${c.name} (${country.name})`;
        const idx = leaves.push(`${label} · ${fmt(c.views)} lượt (${pct}%)`) - 1;

        let fill, txtCol, strokeDash = '';
        if (c.isRest) {
          fill = restFill;
          txtCol = restText;
          strokeDash = 'stroke-dasharray="2 2"';
        } else {
          const t = Math.max(0.12, Math.min(1, Math.log1p(c.views) / logMax));
          fill = lerpColor(cLow, cHigh, t);
          txtCol = state.mono ? (t > 0.55 ? '#f8fafc' : '#0f172a') : (t >= 0.45 ? '#111827' : '#f8fafc');
        }

        const cid = `tm-c-${clipSeq++}`;
        defs += `<clipPath id="${cid}"><rect x="${(x + 1).toFixed(1)}" y="${(y + 1).toFixed(1)}" width="${Math.max(0, w - 2).toFixed(1)}" height="${Math.max(0, h - 2).toFixed(1)}"/></clipPath>`;
        body += `<g data-leaf="${idx}" class="cursor-pointer hover:opacity-90">
          <rect x="${(x + 0.5).toFixed(1)}" y="${(y + 0.5).toFixed(1)}" width="${Math.max(0, w - 1).toFixed(1)}" height="${Math.max(0, h - 1).toFixed(1)}" rx="2" fill="${fill}" stroke="var(--canvas-bg)" stroke-width="0.9" ${strokeDash}/>`;
        if (w >= 46 && h >= 20) {
          const maxChars = Math.max(3, Math.floor((w - 8) / 6.2));
          const displayName = c.name.length > maxChars ? c.name.slice(0, maxChars - 1) + '…' : c.name;
          body += `<text x="${(x + 5).toFixed(1)}" y="${(y + 13.5).toFixed(1)}" fill="${txtCol}" clip-path="url(#${cid})" style="font-size:10.5px;font-weight:${c.isRest ? '400' : '600'};">${esc(displayName)}</text>`;
          if (h >= 34) {
            body += `<text x="${(x + 5).toFixed(1)}" y="${(y + 26.5).toFixed(1)}" fill="${txtCol}" fill-opacity="0.88" clip-path="url(#${cid})" style="font-size:9.5px;">${fmt(c.views)} (${pct}%)</text>`;
          }
        }
        body += '</g>';
      });
    });

    defs += '</defs>';
    const gradStart = state.mono ? '#cbd5e1' : '#6f7754';
    const gradEnd = state.mono ? '#475569' : '#d9e03f';
    const legend = `<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] mb-1.5" style="color:var(--text-muted);">
      <span class="flex items-center gap-1.5">Diện tích &amp; độ sáng = lượt xem:
        <span>Ít</span>
        <span class="inline-block w-14 h-2.5 rounded-sm" style="background:linear-gradient(90deg,${gradStart},${gradEnd});"></span>
        <span>Nhiều</span>
      </span>
      <span class="flex items-center gap-1.5">
        <span class="inline-block w-3 h-2.5 rounded-sm border border-dashed" style="background:${restFill};border-color:var(--text-muted);"></span>
        Nhóm “Còn lại”
      </span>
    </div>`;
    el.innerHTML = leaves.length
      ? `${legend}<svg viewBox="0 0 760 400" class="w-full h-auto rounded" aria-label="Diện tích theo lượt xem của thành phố trong từng quốc gia">${defs}${body}</svg>`
      : 'Kỳ này chưa có thành phố xác định.';
  }

  el.onmousemove=e=>{
    const leaf=e.target.closest('[data-leaf]');
    if(leaf) tip(e,id,tipId,leaves[leaf.dataset.leaf]);
    else hideTooltip(tipId);
  };
  el.onmouseleave=()=>hideTooltip(tipId);
}

function renderCityP3() {
  if(state.p3CityView==='treemap') renderTreemap(true);
  else {
    byId('city-container-p3').onmousemove=null;
    ranking('city-container-p3',period.cities.slice(0,10),period.views,true);
  }
  byId('city-note').textContent=`Thành phố chưa xác định: ${fmt(period.unknownCity)} lượt.`;
}

function renderMap() { drawMap(false); }
function renderMapP3() { drawMap(true); }

function drawMap(p3) {
  const suffix=p3?'-p3':'', id='map-container'+suffix, tipId='map-tooltip'+suffix;
  hideTooltip(tipId);
  const search=byId('city-search'+suffix).value.trim().toLocaleLowerCase();
  const points=search?mapPoints.filter(p=>p.name.toLocaleLowerCase().includes(search)):mapPoints;
  let box=p3?p3VB:currentVB;
  if(search && points.length && byId(id).dataset.search!==search) {
    const first=points[0];
    box={x:first.x-95,y:first.y-72,w:190,h:144};
    if(p3) { p3VB=box; state.p3MapZoom='custom'; }
    else { currentVB=box; state.mapZoom='custom'; }
    updateButtons();
  }
  byId(id).dataset.search=search;
  const f=p3?'P3':'';
  let svg=`<svg id="world-svg${suffix}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" class="w-full h-64 sm:h-80 cursor-grab"
    onmousedown="startMapDrag${f}(event)" onmousemove="moveMapDrag${f}(event)" onmouseup="endMapDrag${f}()" onmouseleave="endMapDrag${f}()">
    <path d="${WORLD_PATH_D}" fill="var(--map-land)" stroke="var(--map-stroke)" stroke-width=".7" vector-effect="non-scaling-stroke"/>`;
  const messages=[];
  const density=p3 && state.p3MapMode==='density';
  if (p3) byId('density-legend').hidden = !density;
  if(density) {
    const cells=new Map(), size=8;
    for(const p of points) {
      const x=Math.floor(p.x/size)*size,y=Math.floor(p.y/size)*size;
      const key=x+','+y;
      if(!cells.has(key)) cells.set(key,{x,y,views:0});
      cells.get(key).views+=p.views;
    }
    const max=Math.max(1,...Array.from(cells.values(),c=>c.views));
    const opacity = views => .12+.88*Math.sqrt(views/max);
    const legendValues = [...new Set([1, Math.max(1, Math.round(max/4)), max])];
    byId('density-legend').innerHTML = cells.size ? 'Lượt xem/ô · '+legendValues.map(views =>
      `<span style="display:inline-block;width:10px;height:10px;background:var(--accent);opacity:${opacity(views)}"></span> ${fmt(views)}`
    ).join('　') : 'Chưa có ô khớp.';
    for(const c of cells.values()) {
      const i=messages.push(`Ô mật độ · ${fmt(c.views)} lượt`)-1;
      svg+=`<rect x="${c.x}" y="${c.y}" width="${size}" height="${size}" data-point="${i}" fill="var(--accent)" fill-opacity="${opacity(c.views)}"/>`;
    }
  } else {
    const max=points[0]?.views||1;
    for(const p of [...points].reverse()) {
      const i=messages.push(`${p.name}, ${p.country} · ${fmt(p.views)} lượt`)-1;
      const radius=(p3?9*Math.sqrt(p.views/max):1.7)*Math.max(.42,box.w/1000);
      svg+=`<circle cx="${p.x}" cy="${p.y}" r="${radius}" data-point="${i}" fill="var(--accent)" fill-opacity=".8"/>`;
    }
    if(p3) for(const p of points.slice(0,3)) {
      svg+=`<text x="${p.x+5}" y="${p.y-3}" fill="var(--text-main)" stroke="var(--canvas-bg)" stroke-width="2" paint-order="stroke" pointer-events="none">${esc(p.name)}</text>`;
    }
  }
  const el=byId(id);
  el.innerHTML=svg+'</svg>';
  el.firstElementChild.addEventListener('wheel',p3?handleMapWheelP3:handleMapWheel,{passive:false});
  el.onmousemove=e=>{
    if(e.target.dataset.point!==undefined) tip(e,id,tipId,messages[e.target.dataset.point]);
    else hideTooltip(tipId);
  };
  el.onmouseleave=()=>hideTooltip(tipId);
  const info=search?`${fmt(points.length)} vị trí khớp. `:'';
  byId('map-note'+suffix).textContent=info+(density?'Ô đậm hơn có nhiều lượt xem hơn. ':'')+`${fmt(period.unmapped)} lượt thiếu vị trí vẫn được tính trong tổng kỳ.`;
}

function renderAll() {
  period = state.mode === 'part3' ? p3Period : fullPeriod;
  if(!period) return;
  dowData = period.dow;
  topicsData = period.topics;
  mapPoints = period.points.map(p => {
    const [x,y] = project(p.lon,p.lat);
    return {...p,x,y};
  });
  updateButtons();
  renderKPIs();
  if(state.mode==='part1') {
    renderDOW(); renderTimeSeries(); renderTopics('topics-chart-p1',false); renderMap();
  } else if(state.mode==='part2') {
    ranking('country-chart',Analytics.topWithRest(period.countries,20),period.views);
    renderTopicsP2(); renderTreemap();
    const c=period.cities[0];
    byId('city-leader').textContent=c?`${c.name} (${c.country}) dẫn đầu với ${fmt(c.views)} lượt`:'';
  } else {
    renderSparklineP3(); renderDOWP3(); renderTimeSeriesP3(); renderTopicsP3(); renderMapP3(); renderCountryChartP3(); renderCityP3();
  }
}

async function initialize() {
  try {
    const response=await fetch('data/analytics.json');
    if(!response.ok) throw Error(String(response.status));
    source=await response.json();
    dailySeries=source.days.map(([iso,val])=>({iso,val,ms:Date.parse(iso),date:new Date(iso).toLocaleDateString('vi-VN',{timeZone:'UTC'})}));
    const last=dailySeries.length-1;
    fullPeriod = Analytics.summarize(source, 0, last);
    byId('p3-range-start').max=byId('p3-range-end').max=last;
    setRange(0,last,'all');
    byId('load-status').hidden=true;
    document.querySelectorAll('button,input').forEach(el=>el.disabled=false);
  } catch(error) {
    byId('load-status').textContent='Không tải được dashboard. Mở bằng máy chủ HTTP theo README và kiểm tra data/analytics.json.';
    console.error(error);
    return;
  }
  try {
    const response = await fetch('data/blog_matches.json');
    if (!response.ok) return;
    const metadata = await response.json();
    const articles = new Map(metadata.articles.map(a => [a.url,a]));
    for (const match of metadata.matches) {
      if (articles.has(match.article_url)) blogByLanding.set(match.landing_page, articles.get(match.article_url));
    }
    if (state.mode === 'part2') renderTopicsP2();
    if (state.mode === 'part3') renderTopicsP3();
  } catch {
    // Verified article details are optional; all analytics come from the extract.
  }
}
document.querySelectorAll('button,input').forEach(el=>el.disabled=true);
initialize();
