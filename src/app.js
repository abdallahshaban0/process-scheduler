/**
 * ProcessOS — Application Controller
 * Author: Abdallah Shaban (@abdallahshaban0)
 */

"use strict";

const ALGO_INFO = {
  fcfs:     { name: 'First Come First Served', desc: 'Processes are executed in the order they arrive. Simple, non-preemptive. Best for batch systems.' },
  sjf:      { name: 'Shortest Job First', desc: 'Selects the process with the smallest burst time next. Non-preemptive. Minimizes average waiting time but can cause starvation.' },
  srtf:     { name: 'Shortest Remaining Time First', desc: 'Preemptive version of SJF. The running process is preempted if a new arrival has shorter remaining time. Optimal average waiting time.' },
  rr:       { name: 'Round Robin', desc: 'Each process is given a fixed time quantum in circular order. Preemptive, fair, and designed for time-sharing systems.' },
  priority: { name: 'Priority Scheduling', desc: 'Processes are scheduled based on priority value (lower = higher priority). Non-preemptive. Can cause indefinite starvation of low-priority processes.' },
  ljf:      { name: 'Longest Job First', desc: 'Selects the process with the longest burst time. Non-preemptive. Tends to maximize average waiting time — useful for analysis contrast.' }
};

const PROCESS_COLORS = ['#00e5ff','#7b61ff','#ff6b6b','#00ff9d','#ffd166','#ff9f43','#a29bfe','#fd79a8'];
const COLORS_DARK = ['#000','#fff','#000','#000','#000','#000','#000','#000'];

let processes = [];
let currentAlgo = 'fcfs';
let pidCounter = 1;
let animationQueue = [];
let animRunning = false;

// ── DOM REFS ──────────────────────────────────────────
const $ = id => document.getElementById(id);
const $pid       = $('pid');
const $arrival   = $('arrival');
const $burst     = $('burst');
const $priority  = $('priority');
const $quantum   = $('quantum');
const $addBtn    = $('add-btn');
const $randomBtn = $('random-btn');
const $runBtn    = $('run-btn');
const $clearBtn  = $('clear-btn');
const $tbody     = $('process-tbody');
const $emptyState = $('empty-state');
const $rrOptions = $('rr-options');
const $priField  = $('priority-field');
const $priCol    = $('pri-col');
const $speed     = $('speed');

// ── ALGORITHM SELECTION ──────────────────────────────
document.querySelectorAll('.algo-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.algo-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentAlgo = btn.dataset.algo;

    $('viz-algo-name').textContent = ALGO_INFO[currentAlgo].name;
    $('algo-desc').textContent = ALGO_INFO[currentAlgo].desc;

    $rrOptions.classList.toggle('hidden', currentAlgo !== 'rr');
    const isPri = currentAlgo === 'priority';
    $priField.style.display = isPri ? '' : 'none';
    $priCol.style.display = isPri ? '' : 'none';
    renderTable();
  });
});

// ── ADD PROCESS ──────────────────────────────────────
$addBtn.addEventListener('click', addProcess);

[$pid, $arrival, $burst, $priority].forEach(el => {
  el?.addEventListener('keydown', e => { if (e.key === 'Enter') addProcess(); });
});

function addProcess() {
  const pid     = $pid.value.trim() || `P${pidCounter}`;
  const arrival = parseInt($arrival.value) || 0;
  const burst   = parseInt($burst.value);
  const pri     = parseInt($priority.value) || 1;

  if (!burst || burst < 1) { showToast('Burst time must be ≥ 1', 'error'); return; }
  if (arrival < 0) { showToast('Arrival time must be ≥ 0', 'error'); return; }
  if (processes.find(p => p.pid === pid)) { showToast(`PID "${pid}" already exists`, 'error'); return; }
  if (processes.length >= 12) { showToast('Maximum 12 processes allowed', 'error'); return; }

  const colorIdx = processes.length % 8;
  processes.push({ pid, arrival, burst, priority: pri, colorIdx });
  pidCounter++;

  $pid.value = `P${pidCounter}`;
  $arrival.value = '';
  $burst.value = '';
  $priority.value = '';
  $burst.focus();

  renderTable();
  showToast(`Process ${pid} added`, 'success');
}

// ── RANDOM PROCESS GEN ───────────────────────────────
$randomBtn.addEventListener('click', () => {
  if (processes.length >= 12) { showToast('Maximum 12 processes', 'error'); return; }
  const pid = `P${pidCounter}`;
  const arrival = Math.floor(Math.random() * 10);
  const burst = Math.floor(Math.random() * 9) + 1;
  const pri = Math.floor(Math.random() * 5) + 1;
  const colorIdx = processes.length % 8;
  processes.push({ pid, arrival, burst, priority: pri, colorIdx });
  pidCounter++;
  $pid.value = `P${pidCounter}`;
  renderTable();
  showToast(`Random process ${pid} added`, 'success');
});

// ── CLEAR ────────────────────────────────────────────
$clearBtn.addEventListener('click', () => {
  processes = [];
  pidCounter = 1;
  $pid.value = 'P1';
  renderTable();
  clearResults();
  showToast('All processes cleared');
});

// ── DELETE PROCESS ───────────────────────────────────
function deleteProcess(pid) {
  processes = processes.filter(p => p.pid !== pid);
  // Re-assign color indices
  processes.forEach((p, i) => p.colorIdx = i % 8);
  renderTable();
}

// ── RENDER PROCESS TABLE ──────────────────────────────
function renderTable() {
  const isPri = currentAlgo === 'priority';

  if (processes.length === 0) {
    $tbody.innerHTML = '';
    $emptyState.style.display = '';
    return;
  }

  $emptyState.style.display = 'none';
  $tbody.innerHTML = processes.map(p => `
    <tr>
      <td class="pid-cell">
        <span style="
          display:inline-block;
          width:8px;height:8px;
          border-radius:50%;
          background:${PROCESS_COLORS[p.colorIdx]};
          margin-right:6px;
        "></span>${p.pid}
      </td>
      <td>${p.arrival}</td>
      <td>${p.burst}</td>
      ${isPri ? `<td>${p.priority}</td>` : ''}
      <td>
        <button class="delete-btn" onclick="deleteProcess('${p.pid}')">✕</button>
      </td>
    </tr>
  `).join('');
}

// ── RUN SIMULATION ────────────────────────────────────
$runBtn.addEventListener('click', runSimulation);

function runSimulation() {
  if (processes.length === 0) { showToast('Add at least one process', 'error'); return; }

  const quantum = parseInt($quantum.value) || 2;
  const result = Scheduler.run(currentAlgo, processes, { quantum });
  if (!result) return;

  const { processes: resultProcs, timeline } = result;
  const metrics = Scheduler.metrics(resultProcs, timeline);

  updateStats(metrics);
  renderResultTable(resultProcs);
  renderGantt(timeline);
  renderTimeline(resultProcs, timeline);

  showToast(`Simulation complete — ${resultProcs.length} processes`, 'success');
}

// ── UPDATE STATS ──────────────────────────────────────
function updateStats(m) {
  $('avg-wait').textContent = m.avgWait + ' u';
  $('avg-tat').textContent  = m.avgTAT + ' u';
  $('cpu-util').textContent  = m.cpuUtil + '%';
  $('throughput').textContent = m.throughput + '/u';
}

// ── RENDER RESULT TABLE ───────────────────────────────
function renderResultTable(procs) {
  const placeholder = $('result-placeholder');
  if (placeholder) placeholder.remove();

  const tbody = $('result-tbody');
  tbody.innerHTML = procs.map((p, i) => `
    <tr style="animation-delay:${i * 0.05}s">
      <td class="pid-col" style="color:${PROCESS_COLORS[p.colorIdx]}">${p.pid}</td>
      <td>${p.arrival}</td>
      <td>${p.burst}</td>
      <td>${p.start ?? '—'}</td>
      <td>${p.finish ?? '—'}</td>
      <td class="warn-cell">${p.waiting ?? '—'}</td>
      <td class="highlight-cell">${p.turnaround ?? '—'}</td>
      <td>${p.response ?? '—'}</td>
    </tr>
  `).join('');
}

// ── RENDER GANTT CHART ────────────────────────────────
function renderGantt(timeline) {
  const container = $('gantt-container');
  const timelineEl = $('gantt-timeline');
  container.innerHTML = '';
  timelineEl.innerHTML = '';

  if (!timeline || timeline.length === 0) return;

  const maxTime = Math.max(...timeline.map(t => t.end));
  const speed = parseInt($speed.value) || 600;

  // Build single row
  const row = document.createElement('div');
  row.className = 'gantt-row';

  const labelEl = document.createElement('div');
  labelEl.className = 'gantt-label';
  labelEl.textContent = 'CPU';
  row.appendChild(labelEl);

  const track = document.createElement('div');
  track.className = 'gantt-track';
  row.appendChild(track);

  container.appendChild(row);

  // Animate blocks
  timeline.forEach((seg, i) => {
    setTimeout(() => {
      const block = document.createElement('div');
      block.className = 'gantt-block';
      const pct_left  = (seg.start / maxTime * 100).toFixed(2);
      const pct_width = ((seg.end - seg.start) / maxTime * 100).toFixed(2);
      block.style.left  = pct_left + '%';
      block.style.width = pct_width + '%';
      block.style.animationDelay = '0s';

      if (seg.pid === 'IDLE') {
        block.style.background = 'rgba(30,45,69,0.7)';
        block.style.color = '#5a7090';
        block.innerHTML = `<span class="block-label">IDLE</span>`;
      } else {
        const colorIdx = seg.colorIdx ?? 0;
        block.style.background = PROCESS_COLORS[colorIdx];
        block.style.color = COLORS_DARK[colorIdx];
        block.innerHTML = `<span class="block-label">${seg.pid}</span>`;
      }

      block.title = `${seg.pid}: ${seg.start} → ${seg.end} (${seg.end - seg.start} units)`;
      track.appendChild(block);
    }, i * (speed / timeline.length * 0.8));
  });

  // Timeline ticks
  const step = Math.ceil(maxTime / 20);
  for (let t = 0; t <= maxTime; t += step) {
    const tick = document.createElement('div');
    tick.className = 'timeline-tick';
    tick.style.flex = step;
    tick.textContent = t;
    timelineEl.appendChild(tick);
  }
  // Ensure last tick
  const lastTick = document.createElement('div');
  lastTick.className = 'timeline-tick';
  lastTick.style.flex = 0;
  lastTick.textContent = maxTime;
  timelineEl.appendChild(lastTick);
}

// ── RENDER TIMELINE VIEW ──────────────────────────────
function renderTimeline(procs, timeline) {
  const wrap = $('timeline-wrap');
  wrap.innerHTML = '';

  if (!timeline || timeline.length === 0) return;

  const maxTime = Math.max(...timeline.map(t => t.end));
  const UNIT_W = Math.max(24, Math.floor(800 / maxTime));

  const rows = document.createElement('div');
  rows.className = 'timeline-rows';
  rows.style.minWidth = (maxTime * UNIT_W + 40) + 'px';

  const speed = parseInt($speed.value) || 600;

  procs.forEach(p => {
    const row = document.createElement('div');
    row.className = 'tl-row';

    const lbl = document.createElement('div');
    lbl.className = 'tl-label';
    lbl.style.color = PROCESS_COLORS[p.colorIdx];
    lbl.textContent = p.pid;
    row.appendChild(lbl);

    const track = document.createElement('div');
    track.className = 'tl-track';

    for (let t = 0; t < maxTime; t++) {
      const seg = document.createElement('div');
      seg.className = 'tl-segment';
      seg.style.width = UNIT_W + 'px';
      seg.style.animationDelay = (t * speed / maxTime / 1000) + 's';

      const isActive = timeline.some(s => s.pid === p.pid && s.start <= t && s.end > t);
      if (isActive) {
        seg.classList.add('active');
        seg.style.background = PROCESS_COLORS[p.colorIdx];
      } else {
        seg.classList.add('idle');
      }
      track.appendChild(seg);
    }

    row.appendChild(track);
    rows.appendChild(row);
  });

  wrap.appendChild(rows);
}

// ── CLEAR RESULTS ─────────────────────────────────────
function clearResults() {
  $('gantt-container').innerHTML = '<div class="gantt-placeholder">Run simulation to see Gantt chart</div>';
  $('gantt-timeline').innerHTML = '';
  $('result-tbody').innerHTML = '';
  if (!$('result-placeholder')) {
    const ph = document.createElement('div');
    ph.id = 'result-placeholder';
    ph.className = 'result-placeholder';
    ph.textContent = 'Results will appear here after simulation';
    $('result-table-wrap').appendChild(ph);
  }
  $('timeline-wrap').innerHTML = '<div class="timeline-placeholder">Run simulation to see process timeline</div>';
  ['avg-wait','avg-tat','cpu-util','throughput'].forEach(id => $( id).textContent = '—');
}

// ── TOAST ─────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = '') {
  const toast = $('toast');
  toast.textContent = msg;
  toast.className = 'toast show' + (type ? ' ' + type : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = 'toast'; }, 2500);
}

// ── KEYBOARD SHORTCUT ─────────────────────────────────
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') runSimulation();
});

// ── INIT ──────────────────────────────────────────────
$('viz-algo-name').textContent = ALGO_INFO[currentAlgo].name;
$('algo-desc').textContent = ALGO_INFO[currentAlgo].desc;
$pid.value = 'P1';
renderTable();

// Expose deleteProcess globally for inline onclick
window.deleteProcess = deleteProcess;
