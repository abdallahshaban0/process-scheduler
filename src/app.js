/**
 * ProcessOS — Application Controller
 * Author: Abdallah Shaban (@abdallahshaban0)
 */
"use strict";

// ════════════════════════════════════════════════════════════
//  ALGORITHM METADATA — info for UI, banners, and learn tab
// ════════════════════════════════════════════════════════════
const ALGO_META = {
  fcfs: {
    name: 'First Come First Served', code: 'FCFS',
    category: 'General Purpose',
    desc: 'The simplest scheduling algorithm. Processes are executed in the order they arrive — whoever requests the CPU first gets it first.',
    type: 'Non-preemptive', complexity: 'O(n log n)',
    pros: ['Simple to implement', 'No starvation', 'Fair in arrival order'],
    cons: ['Convoy effect — long process blocks short ones', 'Poor average waiting time'],
    formula: 'Waiting Time = Start Time − Arrival Time\nTurnaround = Finish Time − Arrival Time',
    pills: [{ text: 'Non-preemptive', cls: 'green' }, { text: 'No starvation', cls: 'blue' }]
  },
  sjf: {
    name: 'Shortest Job First', code: 'SJF',
    category: 'General Purpose',
    desc: 'Associates each process with the length of its next CPU burst. The process with the smallest burst time is scheduled next. Optimal for average waiting time among non-preemptive algorithms.',
    type: 'Non-preemptive', complexity: 'O(n²)',
    pros: ['Minimum average waiting time (provably optimal)', 'High throughput for short jobs'],
    cons: ['Starvation of long processes', 'Burst time must be known in advance (impractical in real OSes)'],
    formula: 'Selection: min(burst_time) among arrived processes\nWaiting Time = Start − Arrival',
    pills: [{ text: 'Non-preemptive', cls: 'green' }, { text: 'Starvation possible', cls: 'red' }]
  },
  srtf: {
    name: 'Shortest Remaining Time First', code: 'SRTF',
    category: 'General Purpose',
    desc: 'The preemptive version of SJF. If a new process arrives with a shorter remaining time than the current process, the CPU is preempted and given to the new process. Globally optimal average waiting time.',
    type: 'Preemptive', complexity: 'O(n²)',
    pros: ['Optimal average waiting time', 'Highly responsive to short processes'],
    cons: ['High context-switch overhead', 'Starvation of long processes', 'Requires knowing remaining burst times'],
    formula: 'Preempt if: new_arrival.burst < current.remaining\nWaiting = Turnaround − Burst',
    pills: [{ text: 'Preemptive', cls: 'blue' }, { text: 'Globally optimal', cls: 'green' }, { text: 'Starvation possible', cls: 'red' }]
  },
  priority: {
    name: 'Priority Scheduling', code: 'PRI',
    category: 'General Purpose',
    desc: 'Each process is assigned a priority number. The CPU is allocated to the process with the highest priority (lowest number). Equal priority processes are served FCFS.',
    type: 'Non-preemptive', complexity: 'O(n log n)',
    pros: ['Models real-world importance', 'Flexible for real-time tasks'],
    cons: ['Starvation — low-priority processes may never run', 'Solution: aging (gradually increase priority of waiting processes)'],
    formula: 'Selection: min(priority) among arrived processes\nAging: priority -= 1 for every N time units waited',
    pills: [{ text: 'Non-preemptive', cls: 'green' }, { text: 'Starvation risk', cls: 'red' }]
  },
  rr: {
    name: 'Round Robin', code: 'RR',
    category: 'General Purpose',
    desc: 'Designed for time-sharing systems. Each process gets a small time quantum (e.g. 4ms). After the quantum expires, the process is preempted and added to the end of the ready queue.',
    type: 'Preemptive', complexity: 'O(n × T/q)',
    pros: ['Completely fair — every process gets equal CPU slices', 'No starvation', 'Low response time for short processes'],
    cons: ['Higher average waiting time than SJF', 'Performance depends heavily on quantum size', 'High context-switch overhead for small quantums'],
    formula: 'Each process gets exactly q time units per turn\nIf quantum too small → FCFS; too large → overhead',
    pills: [{ text: 'Preemptive', cls: 'blue' }, { text: 'No starvation', cls: 'green' }, { text: 'Time-sharing', cls: 'blue' }]
  },
  mlq: {
    name: 'Multilevel Queue', code: 'MLQ',
    category: 'General Purpose',
    desc: 'The ready queue is partitioned into several separate queues, often based on process properties. Each queue has its own scheduling algorithm. High-priority queues always run before lower ones.',
    type: 'Multi-queue', complexity: 'O(n log n)',
    pros: ['Different policies per process type', 'Low-overhead classification'],
    cons: ['Processes cannot move between queues (inflexible)', 'Lower queues can starve if upper queues are always busy'],
    formula: 'if Queue[1] non-empty → serve Queue[1]\nelse if Queue[2] non-empty → serve Queue[2] ...',
    pills: [{ text: 'Multi-queue', cls: 'purple' }, { text: 'Fixed assignment', cls: 'blue' }]
  },
  mlfq: {
    name: 'Multilevel Feedback Queue', code: 'MLFQ',
    category: 'Advanced',
    desc: 'Unlike standard MLQ, this allows processes to MOVE between queues based on CPU usage. CPU-bound processes (using full quantum) are demoted to lower-priority queues. I/O-bound processes stay high.',
    type: 'Adaptive', complexity: 'O(n × levels)',
    pros: ['Adapts to process behavior automatically', 'Best of RR and FCFS combined', 'No prior knowledge of burst times needed'],
    cons: ['Complex to implement and tune', 'Starvation possible in lower queues', 'Many parameters to configure'],
    formula: 'Q0: quantum q (highest priority)\nQ1: quantum 2q\nQ2: FCFS (lowest)\nDemotion: used full quantum → move down',
    pills: [{ text: 'Adaptive', cls: 'purple' }, { text: 'Dynamic demotion', cls: 'blue' }, { text: 'Starvation risk', cls: 'red' }]
  },
  rms: {
    name: 'Rate Monotonic Scheduling', code: 'RMS',
    category: 'Real-Time',
    desc: 'A static-priority real-time algorithm. Priorities are assigned inversely to task period: shorter period = higher priority. A process running every 5ms preempts one running every 20ms.',
    type: 'Real-time (Static)', complexity: 'O(n log n) per hyperperiod',
    pros: ['Simple static assignment', 'Predictable and analyzable', 'Provably optimal among fixed-priority algorithms'],
    cons: ['CPU utilization bound ≈ 69% (for many tasks)', 'Cannot use 100% CPU even if feasible', 'Deadline misses if utilization too high'],
    formula: 'Priority: shorter period → higher priority\nSchedulable if: Σ(Ci/Ti) ≤ n(2^(1/n) − 1)\nAs n→∞ bound → ln(2) ≈ 0.693',
    pills: [{ text: 'Real-time', cls: 'purple' }, { text: 'Static priority', cls: 'blue' }, { text: 'Periodic tasks', cls: 'green' }]
  },
  edf: {
    name: 'Earliest Deadline First', code: 'EDF',
    category: 'Real-Time',
    desc: 'A dynamic real-time algorithm. The process with the closest (earliest) absolute deadline always runs first. Priority is recalculated at every tick as deadlines approach.',
    type: 'Real-time (Dynamic)', complexity: 'O(n) per tick',
    pros: ['Optimal for uniprocessor scheduling — can use 100% CPU', 'Guarantees all deadlines if Σ(Ci/Ti) ≤ 1.0', 'Dynamic — adapts to changing deadlines'],
    cons: ['Higher runtime overhead than RMS', 'Complex to implement in hardware', 'Catastrophic failure mode if overloaded'],
    formula: 'Selection: min(absolute_deadline) among ready tasks\nSchedulable if: Σ(Ci/Ti) ≤ 1.0\n(Optimal — better than RMS bound of 0.693)',
    pills: [{ text: 'Real-time', cls: 'purple' }, { text: 'Dynamic priority', cls: 'blue' }, { text: 'Optimal utilization', cls: 'green' }]
  }
};

// Process colors
const COLORS  = ['#4fffb0','#00c2ff','#b16bff','#ff6b6b','#ffd166','#ff9f43','#54d8ff','#f8a5c2','#a3cb7a','#ea8685','#778ca3','#fd9644'];
const COLORSD = ['#000','#000','#fff','#000','#000','#000','#000','#000','#000','#000','#fff','#000'];

// ── STATE ────────────────────────────────────────────────────
let processes   = [];
let currentAlgo = 'fcfs';
let pidCounter  = 1;
let lastResult  = null;

// ── DOM HELPERS ──────────────────────────────────────────────
const $  = id => document.getElementById(id);
const el = (tag, cls, html='') => { const e = document.createElement(tag); if(cls) e.className=cls; if(html) e.innerHTML=html; return e; };

// ── INIT ─────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupAlgoBtns();
  setupForm();
  setupRunBtn();
  buildLearnTab();
  updateBanner();
  updateAlgoOptions();
  renderQueue();
  $('f-pid').value = 'P1';
});

// ── TABS ─────────────────────────────────────────────────────
function setupTabs() {
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      $('tab-' + btn.dataset.tab).classList.add('active');
      if (btn.dataset.tab === 'learn') buildLearnTab();
    });
  });
  // Compare tab buttons
  $('compare-run-btn').addEventListener('click', runComparison);
  $('compare-random-btn').addEventListener('click', () => { generateRandom(5); runComparison(); });
}

// ── ALGORITHM SELECTION ───────────────────────────────────────
function setupAlgoBtns() {
  document.querySelectorAll('.algo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.algo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentAlgo = btn.dataset.algo;
      updateBanner();
      updateAlgoOptions();
      updateFormFields();
      updateQueueHeaders();
    });
  });
}

function updateBanner() {
  const m = ALGO_META[currentAlgo] || {};
  $('banner-code').textContent = m.code || currentAlgo.toUpperCase();
  $('banner-name').textContent = m.name || '';
  $('banner-desc').textContent = m.desc || '';
  const metaEl = $('banner-meta');
  metaEl.innerHTML = (m.pills || []).map(p => `<span class="meta-pill ${p.cls}">${p.text}</span>`).join('');
}

function updateAlgoOptions() {
  const container = $('algo-options');
  container.innerHTML = '';

  if (currentAlgo === 'rr' || currentAlgo === 'mlfq') {
    const row = el('div', 'opt-row');
    row.innerHTML = `<span class="opt-label">Time Quantum</span><input class="opt-input" type="number" id="opt-quantum" value="2" min="1" max="20"/>`;
    container.appendChild(row);
  }
  if (currentAlgo === 'mlq') {
    const row = el('div', 'opt-row');
    row.innerHTML = `<span class="opt-label">Number of Queues</span><input class="opt-input" type="number" id="opt-queues" value="3" min="2" max="5"/>`;
    container.appendChild(row);
  }
  if (currentAlgo === 'rms' || currentAlgo === 'edf') {
    const row = el('div', 'opt-row');
    row.innerHTML = `<span class="opt-label">Sim Length (units)</span><input class="opt-input" type="number" id="opt-simlen" value="40" min="10" max="200"/>`;
    container.appendChild(row);
  }
}

function updateFormFields() {
  const showIf = (id, show) => $(id).classList.toggle('hidden', !show);
  showIf('f-priority-wrap', ['priority'].includes(currentAlgo));
  showIf('f-period-wrap',   ['rms', 'edf'].includes(currentAlgo));
  showIf('f-deadline-wrap', ['edf'].includes(currentAlgo));
  showIf('f-queue-wrap',    ['mlq'].includes(currentAlgo));
}

function updateQueueHeaders() {
  const isPri = currentAlgo === 'priority';
  const isRT  = ['rms','edf'].includes(currentAlgo);
  const isQ   = currentAlgo === 'mlq';
  const thead = $('queue-thead');
  const cols  = ['PID','AT','BT'];
  if (isPri) cols.push('PRI');
  if (isRT)  cols.push('PERIOD');
  if (currentAlgo === 'edf') cols.push('DL');
  if (isQ)   cols.push('Q#');
  cols.push('');
  thead.innerHTML = `<tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr>`;
}

// ── FORM / ADD PROCESS ────────────────────────────────────────
function setupForm() {
  $('add-btn').addEventListener('click', addProcess);
  $('random-btn').addEventListener('click', () => addRandom(1));
  $('clear-btn').addEventListener('click', clearAll);
  [$('f-pid'),$('f-arrival'),$('f-burst'),$('f-priority'),$('f-period'),$('f-deadline'),$('f-queue')]
    .forEach(inp => inp?.addEventListener('keydown', e => { if(e.key==='Enter') addProcess(); }));

  updateFormFields();
  updateQueueHeaders();
}

function addProcess() {
  const pid      = $('f-pid').value.trim()  || `P${pidCounter}`;
  const arrival  = parseInt($('f-arrival').value) || 0;
  const burst    = parseInt($('f-burst').value);
  const priority = parseInt($('f-priority').value) || 1;
  const period   = parseInt($('f-period').value)   || 10;
  const deadline = parseInt($('f-deadline').value) || arrival + period;
  const queue    = Math.min(Math.max(parseInt($('f-queue').value)||1, 1), 5);

  if (!burst || burst < 1) { toast('Burst time must be ≥ 1', 'err'); return; }
  if (arrival < 0)          { toast('Arrival time must be ≥ 0', 'err'); return; }
  if (processes.find(p => p.pid === pid)) { toast(`PID "${pid}" already exists`, 'err'); return; }
  if (processes.length >= 12) { toast('Maximum 12 processes', 'err'); return; }

  const colorIdx = processes.length % COLORS.length;
  processes.push({ pid, arrival, burst, priority, period, deadline, queueLevel: queue, colorIdx });
  pidCounter++;

  $('f-pid').value      = `P${pidCounter}`;
  $('f-arrival').value  = '';
  $('f-burst').value    = '';
  $('f-priority').value = '';
  $('f-period').value   = '';
  $('f-deadline').value = '';
  $('f-burst').focus();

  renderQueue();
  toast(`Process ${pid} added`, 'ok');
}

function addRandom(n=1) {
  for (let i=0; i<n; i++) {
    if (processes.length >= 12) break;
    const pid      = `P${pidCounter}`;
    const arrival  = Math.floor(Math.random() * 8);
    const burst    = Math.floor(Math.random() * 7) + 1;
    const priority = Math.floor(Math.random() * 5) + 1;
    const period   = (Math.floor(Math.random() * 4) + 2) * 5;  // 10,15,20,25
    const deadline = arrival + period;
    const queue    = Math.ceil(Math.random() * 3);
    const colorIdx = processes.length % COLORS.length;
    processes.push({ pid, arrival, burst, priority, period, deadline, queueLevel: queue, colorIdx });
    pidCounter++;
  }
  $('f-pid').value = `P${pidCounter}`;
  renderQueue();
  toast(`${n} random process${n>1?'es':''} added`, 'ok');
}

function generateRandom(n=5) {
  processes = []; pidCounter = 1;
  addRandom(n);
}

function clearAll() {
  processes = []; pidCounter = 1;
  $('f-pid').value = 'P1';
  renderQueue();
  clearResults();
  toast('Cleared');
}

window.deleteProcess = pid => {
  processes = processes.filter(p => p.pid !== pid);
  processes.forEach((p,i) => p.colorIdx = i % COLORS.length);
  renderQueue();
};

// ── RENDER QUEUE TABLE ────────────────────────────────────────
function renderQueue() {
  const tbody  = $('queue-tbody');
  const badge  = $('queue-badge');
  const empty  = $('empty-msg');
  const isPri  = currentAlgo === 'priority';
  const isRT   = ['rms','edf'].includes(currentAlgo);
  const isQ    = currentAlgo === 'mlq';
  const isEDF  = currentAlgo === 'edf';

  badge.textContent = processes.length;

  if (processes.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = '';
    return;
  }
  empty.style.display = 'none';

  tbody.innerHTML = processes.map(p => `
    <tr>
      <td><span class="pid-dot" style="background:${COLORS[p.colorIdx]}"></span>${p.pid}</td>
      <td>${p.arrival}</td>
      <td>${p.burst}</td>
      ${isPri  ? `<td>${p.priority}</td>` : ''}
      ${isRT   ? `<td>${p.period}</td>`   : ''}
      ${isEDF  ? `<td>${p.deadline}</td>` : ''}
      ${isQ    ? `<td>Q${p.queueLevel}</td>` : ''}
      <td><button class="del-btn" onclick="deleteProcess('${p.pid}')">✕</button></td>
    </tr>
  `).join('');
}

// ── RUN SIMULATION ────────────────────────────────────────────
function setupRunBtn() {
  $('run-btn').addEventListener('click', runSim);
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey||e.metaKey) && e.key === 'Enter') runSim();
  });
}

function getOptions() {
  return {
    quantum:    parseInt($('opt-quantum')?.value) || 2,
    numQueues:  parseInt($('opt-queues')?.value)  || 3,
    simLength:  parseInt($('opt-simlen')?.value)  || null,
  };
}

function runSim() {
  if (processes.length === 0) { toast('Add at least one process first', 'err'); return; }

  const result = Scheduler.run(currentAlgo, processes, getOptions());
  if (!result) { toast('Simulation failed', 'err'); return; }

  lastResult = result;
  const m = Scheduler.metrics(result.processes, result.timeline);

  updateStats(m, result.extra);
  renderGantt(result.timeline, result.extra);
  renderResultTable(result.processes, result.extra);
  renderTimeline(result.processes, result.timeline);
  renderQueueLevels(result.extra);

  toast(`Done — ${result.processes.length} processes`, 'ok');
}

// ── STATS ─────────────────────────────────────────────────────
function updateStats(m, extra) {
  $('s-wait').textContent  = m.avgWait  !== '—' ? m.avgWait  + ' u' : '—';
  $('s-tat').textContent   = m.avgTAT   !== '—' ? m.avgTAT   + ' u' : '—';
  $('s-util').textContent  = m.cpuUtil  !== '—' ? m.cpuUtil  + '%'  : '—';
  $('s-thru').textContent  = m.throughput;
  $('s-resp').textContent  = m.avgResp  !== '—' ? m.avgResp  + ' u' : '—';
  $('s-total').textContent = m.totalTime !== '—' ? m.totalTime + ' u' : '—';

  // Real-time extras
  if (extra?.utilization) {
    $('s-util').textContent = (extra.utilization * 100).toFixed(1) + '%';
  }
}

// ── GANTT CHART ───────────────────────────────────────────────
function renderGantt(timeline, extra) {
  const rows  = $('gantt-rows');
  const axis  = $('gantt-axis');
  rows.innerHTML = '';
  axis.innerHTML = '';

  if (!timeline?.length) return;

  const maxT  = Math.max(...timeline.map(t => t.end));
  const speed = parseInt($('speed-range').value) || 500;
  const pct   = t => (t / maxT * 100).toFixed(3) + '%';

  // Single CPU row (for non-multilevel algos)
  const useLevels = ['mlq','mlfq'].includes(currentAlgo) && extra?.queues;

  if (useLevels) {
    // Draw one row per queue level
    extra.queues.forEach(q => {
      const row = el('div','gantt-row');
      const lbl = el('div','gantt-row-label', q.label.split(' ')[0]);
      const trk = el('div','gantt-track');
      row.append(lbl, trk);

      q.segments.forEach((seg, i) => {
        const blk = makeGanttBlock(seg, pct, i, speed, q.segments.length);
        trk.appendChild(blk);
      });
      rows.appendChild(row);
    });
  } else {
    // Single CPU row
    const row = el('div','gantt-row');
    const lbl = el('div','gantt-row-label','CPU');
    const trk = el('div','gantt-track');
    row.append(lbl, trk);

    timeline.forEach((seg, i) => {
      const blk = makeGanttBlock(seg, pct, i, speed, timeline.length);
      trk.appendChild(blk);
    });
    rows.appendChild(row);
  }

  // Time axis ticks
  const step = Math.ceil(maxT / 20);
  for (let t = 0; t <= maxT; t += step) {
    const tick = el('div','axis-tick', t);
    tick.style.flex = step;
    axis.appendChild(tick);
  }
  const last = el('div','axis-tick', maxT);
  last.style.flex = '0';
  axis.appendChild(last);
}

function makeGanttBlock(seg, pct, idx, speed, total) {
  const blk = el('div','gantt-block');
  blk.style.left  = pct(seg.start);
  blk.style.width = pct(seg.end - seg.start);
  blk.style.animationDelay = (idx * speed / total / 1000 * 0.6) + 's';

  if (seg.pid === 'IDLE') {
    blk.style.background = 'rgba(22,28,44,0.8)';
    blk.style.color = '#4a6080';
    blk.innerHTML = '<span>IDLE</span>';
  } else {
    const ci = seg.colorIdx ?? 0;
    blk.style.background = COLORS[ci];
    blk.style.color = COLORSD[ci];
    blk.innerHTML = `<span>${seg.pid}</span>`;
  }
  blk.title = `${seg.pid}: ${seg.start} → ${seg.end} (${seg.end - seg.start} units)`;
  return blk;
}

// ── QUEUE LEVELS CARD ─────────────────────────────────────────
function renderQueueLevels(extra) {
  const card = $('queue-levels-card');
  const view = $('queue-levels-view');
  if (!extra?.queues || !['mlq','mlfq'].includes(currentAlgo)) {
    card.style.display = 'none'; return;
  }
  card.style.display = '';
  view.innerHTML = '';

  const maxT = Math.max(...extra.queues.flatMap(q => q.segments.map(s => s.end)), 1);
  const pct  = t => (t / maxT * 100).toFixed(3) + '%';

  extra.queues.forEach(q => {
    const row = el('div','queue-level-row');
    const lbl = el('div','queue-level-label', q.label);
    const trk = el('div','gantt-track');
    trk.style.height = '24px';

    q.segments.forEach(seg => {
      const ci = seg.colorIdx ?? 0;
      const blk = el('div','gantt-block');
      blk.style.left = pct(seg.start);
      blk.style.width = pct(seg.end - seg.start);
      blk.style.background = COLORS[ci];
      blk.style.color = COLORSD[ci];
      blk.style.animationDelay = '0s';
      blk.innerHTML = `<span>${seg.pid}</span>`;
      trk.appendChild(blk);
    });

    row.append(lbl, trk);
    view.appendChild(row);
  });
}

// ── RESULT TABLE ──────────────────────────────────────────────
function renderResultTable(procs, extra) {
  const placeholder = $('result-placeholder');
  if (placeholder) placeholder.remove();

  const isRT = ['rms','edf'].includes(currentAlgo);
  const thead = $('result-thead');
  const tbody = $('result-tbody');

  const cols = ['PID','Arrival','Burst','Start','Finish','Waiting','Turnaround','Response'];
  if (isRT) cols.push('Deadlines Met');

  thead.innerHTML = `<tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr>`;

  tbody.innerHTML = procs.map((p, i) => `
    <tr style="animation-delay:${i*0.04}s">
      <td class="cell-pid" style="color:${COLORS[p.colorIdx]}">${p.pid}</td>
      <td>${p.arrival ?? '—'}</td>
      <td>${p.burst}</td>
      <td class="cell-info">${p.start ?? '—'}</td>
      <td class="cell-info">${p.finish ?? '—'}</td>
      <td class="cell-warn">${p.waiting ?? '—'}</td>
      <td class="cell-good">${p.turnaround ?? '—'}</td>
      <td>${p.response ?? '—'}</td>
      ${isRT ? `<td class="cell-good">${p.deadlinesMet ?? '—'}</td>` : ''}
    </tr>
  `).join('');

  // Extra info for real-time
  if (extra?.utilization) {
    const note = el('div','', `
      <div style="padding:10px 16px;font-size:0.72rem;color:var(--muted);border-top:1px solid var(--border)">
        CPU Utilization: <span style="color:var(--neon);font-family:var(--mono)">${(extra.utilization*100).toFixed(1)}%</span>
        ${extra.bound ? `&nbsp;·&nbsp; Schedulability bound: <span style="color:var(--neon2);font-family:var(--mono)">${(extra.bound*100).toFixed(1)}%</span>` : ''}
        &nbsp;·&nbsp; <span style="color:${extra.schedulable?'var(--neon)':'var(--neon4)'}">${extra.schedulable ? '✓ Schedulable' : '✗ May miss deadlines'}</span>
        ${extra.hyperperiod ? `&nbsp;·&nbsp; Hyperperiod: ${extra.hyperperiod} units` : ''}
      </div>
    `);
    document.querySelector('.result-table-wrap').appendChild(note);
  }
}

// ── TIMELINE ──────────────────────────────────────────────────
function renderTimeline(procs, timeline) {
  const wrap = $('timeline-scroll');
  wrap.innerHTML = '';

  if (!timeline?.length) return;

  const maxT   = Math.max(...timeline.map(t => t.end));
  const unitW  = Math.max(20, Math.min(36, Math.floor(720 / maxT)));
  const rows   = el('div','tl-rows');
  rows.style.minWidth = (maxT * unitW + 50) + 'px';

  procs.forEach(p => {
    const row = el('div','tl-row');
    const lbl = el('div','tl-label', p.pid);
    lbl.style.color = COLORS[p.colorIdx];
    const trk = el('div','tl-track');

    for (let t = 0; t < maxT; t++) {
      const seg   = el('div','tl-seg');
      seg.style.width = unitW + 'px';
      const active = timeline.some(s => s.pid === p.pid && s.start <= t && s.end > t);
      if (active) {
        seg.classList.add('busy');
        seg.style.background = COLORS[p.colorIdx];
      } else {
        seg.classList.add('idle');
      }
      seg.title = `${p.pid} t=${t}: ${active ? 'running' : 'idle'}`;
      trk.appendChild(seg);
    }

    row.append(lbl, trk);
    rows.appendChild(row);
  });

  wrap.appendChild(rows);
}

// ── CLEAR RESULTS ─────────────────────────────────────────────
function clearResults() {
  $('gantt-rows').innerHTML = '<div class="viz-placeholder">Run simulation to see the Gantt chart</div>';
  $('gantt-axis').innerHTML = '';
  $('result-thead').innerHTML = '';
  $('result-tbody').innerHTML = '';
  const ph = el('div','viz-placeholder','Results will appear after simulation');
  ph.id = 'result-placeholder';
  $('result-table-wrap')?.appendChild(ph);
  $('timeline-scroll').innerHTML = '<div class="viz-placeholder">Run simulation to see the timeline</div>';
  $('queue-levels-card').style.display = 'none';
  ['s-wait','s-tat','s-util','s-thru','s-resp','s-total'].forEach(id => $(id).textContent = '—');
}

// ── COMPARE TAB ───────────────────────────────────────────────
const COMPARE_ALGOS = ['fcfs','sjf','srtf','priority','rr','mlq','mlfq'];

function runComparison() {
  if (processes.length === 0) { toast('Add processes first (Simulator tab)', 'err'); return; }

  const results = {};
  COMPARE_ALGOS.forEach(algo => {
    try {
      const r = Scheduler.run(algo, processes, { quantum: 2, numQueues: 3 });
      if (r) results[algo] = Scheduler.metrics(r.processes, r.timeline);
    } catch(e) { /* skip */ }
  });

  renderCompareTable(results);
  renderCompareCharts(results);
}

function renderCompareTable(results) {
  const wrap = $('compare-table-wrap');
  const algos = Object.keys(results);
  if (algos.length === 0) { wrap.innerHTML = '<div class="viz-placeholder">No results</div>'; return; }

  // Find best values
  const best = {
    avgWait: Math.min(...algos.map(a => parseFloat(results[a].avgWait)||999)),
    avgTAT:  Math.min(...algos.map(a => parseFloat(results[a].avgTAT)||999)),
    cpuUtil: Math.max(...algos.map(a => parseFloat(results[a].cpuUtil)||0)),
    throughput: Math.max(...algos.map(a => parseFloat(results[a].throughput)||0))
  };

  wrap.innerHTML = `
    <table class="compare-tbl">
      <thead><tr>
        <th>Algorithm</th><th>Avg Waiting</th><th>Avg Turnaround</th>
        <th>Avg Response</th><th>CPU Util %</th><th>Throughput</th><th>Total Time</th>
      </tr></thead>
      <tbody>${algos.map(a => {
        const r = results[a];
        const m = ALGO_META[a];
        return `<tr>
          <td class="algo-cell">
            <span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--neon);margin-right:6px"></span>
            ${m?.code || a.toUpperCase()} <span style="font-weight:300;color:var(--muted);font-size:0.7rem"> — ${m?.name||''}</span>
          </td>
          <td class="${parseFloat(r.avgWait)===best.avgWait?'best':''}"> ${r.avgWait} u</td>
          <td class="${parseFloat(r.avgTAT)===best.avgTAT?'best':''}"> ${r.avgTAT} u</td>
          <td>${r.avgResp || '—'} ${r.avgResp !== '—' ? 'u' : ''}</td>
          <td class="${parseFloat(r.cpuUtil)===best.cpuUtil?'best':''}"> ${r.cpuUtil}%</td>
          <td class="${parseFloat(r.throughput)===best.throughput?'best':''}"> ${r.throughput}</td>
          <td>${r.totalTime} u</td>
        </tr>`;
      }).join('')}</tbody>
    </table>
    <div style="font-size:0.65rem;color:var(--muted);padding:8px 4px"><span style="color:var(--neon);font-weight:700">Green</span> = best value in that column</div>
  `;
}

function renderCompareCharts(results) {
  const wrap = $('compare-chart-wrap');
  const algos = Object.keys(results);

  const makeChart = (title, key, unit='u', higherBetter=false) => {
    const vals = algos.map(a => parseFloat(results[a][key]) || 0);
    const max  = Math.max(...vals) || 1;
    const best = higherBetter ? Math.max(...vals) : Math.min(...vals);

    return `<div class="chart-card">
      <div class="chart-title">${title}</div>
      <div class="bar-chart">
        ${algos.map((a, i) => {
          const v = vals[i];
          const w = (v / max * 100).toFixed(1);
          const isBest = v === best;
          const color = isBest ? '#4fffb0' : '#00c2ff';
          return `<div class="bar-row">
            <div class="bar-algo">${ALGO_META[a]?.code||a}</div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${w}%;background:${color}">${v}${unit}</div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  };

  wrap.innerHTML =
    makeChart('Average Waiting Time', 'avgWait', 'u', false) +
    makeChart('Average Turnaround', 'avgTAT', 'u', false) +
    makeChart('CPU Utilization', 'cpuUtil', '%', true) +
    makeChart('Throughput', 'throughput', '/u', true);
}

// ── LEARN TAB ─────────────────────────────────────────────────
function buildLearnTab() {
  const page = $('learn-page');
  if (page.children.length > 0) return; // already built

  page.innerHTML = `<h2 style="font-family:var(--display);font-size:2rem;letter-spacing:0.05em;margin-bottom:4px">Scheduling Algorithms</h2>
    <p style="color:var(--muted);font-size:0.8rem;margin-bottom:16px">Click any card to expand the full explanation.</p>`;

  Object.entries(ALGO_META).forEach(([key, m]) => {
    const card = el('div','learn-card');
    card.innerHTML = `
      <div class="learn-card-header" onclick="toggleLearn(this)">
        <div class="learn-algo-code">${m.code}</div>
        <div>
          <div class="learn-algo-name">${m.name}</div>
          <div class="learn-algo-sub">${m.category} · ${m.type}</div>
        </div>
        <div class="learn-toggle">▾</div>
      </div>
      <div class="learn-card-body">
        <div>
          <div class="learn-section-label">How it works</div>
          <div class="learn-text">${m.desc}</div>
        </div>
        <div>
          <div class="learn-section-label">Key Formulas</div>
          <pre class="learn-formula">${m.formula}</pre>
        </div>
        <div>
          <div class="learn-section-label">Strengths & Weaknesses</div>
          <div class="learn-tags">
            ${m.pros.map(p => `<span class="learn-tag pro">✓ ${p}</span>`).join('')}
            ${m.cons.map(c => `<span class="learn-tag con">✗ ${c}</span>`).join('')}
          </div>
        </div>
      </div>
    `;
    page.appendChild(card);
  });
}

window.toggleLearn = header => {
  const card = header.parentElement;
  card.classList.toggle('open');
};

// ── TOAST ─────────────────────────────────────────────────────
let toastTimer;
function toast(msg, type='') {
  const el = $('toast');
  el.textContent = msg;
  el.className   = 'toast show' + (type ? ' '+type : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.className='toast', 2400);
}
