/**
 * ProcessOS — Scheduling Algorithms Engine
 * Author: Abdallah Shaban (@abdallahshaban0)
 *
 * Implements: FCFS, SJF, SRTF, Round Robin, Priority, LJF
 */

"use strict";

class Scheduler {

  /**
   * First Come First Served (Non-Preemptive)
   */
  static fcfs(processes) {
    const procs = processes.map(p => ({ ...p })).sort((a, b) => a.arrival - b.arrival);
    const timeline = [];
    let time = 0;

    for (const p of procs) {
      if (time < p.arrival) {
        timeline.push({ pid: 'IDLE', start: time, end: p.arrival });
        time = p.arrival;
      }
      p.start = time;
      p.finish = time + p.burst;
      p.waiting = p.start - p.arrival;
      p.turnaround = p.finish - p.arrival;
      p.response = p.start - p.arrival;
      timeline.push({ pid: p.pid, start: time, end: p.finish, colorIdx: p.colorIdx });
      time = p.finish;
    }

    return { processes: procs, timeline };
  }

  /**
   * Shortest Job First (Non-Preemptive)
   */
  static sjf(processes) {
    const procs = processes.map(p => ({ ...p }));
    const done = [];
    const timeline = [];
    let time = 0;
    let remaining = [...procs];

    while (remaining.length > 0) {
      const available = remaining.filter(p => p.arrival <= time);

      if (available.length === 0) {
        const next = remaining.reduce((a, b) => a.arrival < b.arrival ? a : b);
        timeline.push({ pid: 'IDLE', start: time, end: next.arrival });
        time = next.arrival;
        continue;
      }

      available.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
      const p = available[0];
      remaining = remaining.filter(x => x.pid !== p.pid);

      p.start = time;
      p.finish = time + p.burst;
      p.waiting = p.start - p.arrival;
      p.turnaround = p.finish - p.arrival;
      p.response = p.start - p.arrival;
      timeline.push({ pid: p.pid, start: time, end: p.finish, colorIdx: p.colorIdx });
      time = p.finish;
      done.push(p);
    }

    return { processes: done, timeline };
  }

  /**
   * Shortest Remaining Time First (Preemptive SJF)
   */
  static srtf(processes) {
    const procs = processes.map(p => ({ ...p, remaining: p.burst, started: false }));
    const timeline = [];
    let time = 0;
    const totalBurst = procs.reduce((s, p) => s + p.burst, 0);
    const maxTime = procs.reduce((mx, p) => Math.max(mx, p.arrival), 0) + totalBurst;
    let lastPid = null;
    let segStart = 0;

    while (procs.some(p => p.remaining > 0)) {
      const available = procs.filter(p => p.arrival <= time && p.remaining > 0);

      if (available.length === 0) {
        if (lastPid !== 'IDLE') {
          if (lastPid !== null) timeline.push({ pid: lastPid, start: segStart, end: time, colorIdx: procs.find(p => p.pid === lastPid)?.colorIdx });
          segStart = time;
          lastPid = 'IDLE';
        }
        time++;
        continue;
      }

      available.sort((a, b) => a.remaining - b.remaining || a.arrival - b.arrival);
      const p = available[0];

      if (!p.started) { p.start = time; p.response = time - p.arrival; p.started = true; }

      if (p.pid !== lastPid) {
        if (lastPid !== null) {
          timeline.push({ pid: lastPid, start: segStart, end: time, colorIdx: lastPid !== 'IDLE' ? procs.find(x => x.pid === lastPid)?.colorIdx : undefined });
        }
        segStart = time;
        lastPid = p.pid;
      }

      p.remaining--;
      time++;

      if (p.remaining === 0) {
        p.finish = time;
        p.turnaround = p.finish - p.arrival;
        p.waiting = p.turnaround - p.burst;
      }
    }

    if (lastPid !== null) {
      timeline.push({ pid: lastPid, start: segStart, end: time, colorIdx: lastPid !== 'IDLE' ? procs.find(x => x.pid === lastPid)?.colorIdx : undefined });
    }

    return { processes: procs, timeline };
  }

  /**
   * Round Robin (Preemptive)
   */
  static roundRobin(processes, quantum) {
    const procs = processes.map(p => ({ ...p, remaining: p.burst, started: false }));
    const timeline = [];
    let time = 0;
    const queue = [];
    const enqueued = new Set();
    let remaining = [...procs].sort((a, b) => a.arrival - b.arrival);

    // Enqueue arrivals at time 0
    remaining.filter(p => p.arrival <= time).forEach(p => { queue.push(p); enqueued.add(p.pid); });
    remaining = remaining.filter(p => !enqueued.has(p.pid));

    while (queue.length > 0 || remaining.length > 0) {
      if (queue.length === 0) {
        const next = remaining[0];
        timeline.push({ pid: 'IDLE', start: time, end: next.arrival });
        time = next.arrival;
        remaining.filter(p => p.arrival <= time).forEach(p => { if (!enqueued.has(p.pid)) { queue.push(p); enqueued.add(p.pid); } });
        remaining = remaining.filter(p => !enqueued.has(p.pid));
        continue;
      }

      const p = queue.shift();
      if (!p.started) { p.start = time; p.response = time - p.arrival; p.started = true; }

      const execTime = Math.min(quantum, p.remaining);
      const end = time + execTime;

      timeline.push({ pid: p.pid, start: time, end, colorIdx: p.colorIdx });

      // Enqueue arrivals during this slice
      const newArrivals = remaining.filter(x => x.arrival > time && x.arrival <= end);
      newArrivals.forEach(x => { if (!enqueued.has(x.pid)) { enqueued.add(x.pid); } });
      remaining = remaining.filter(x => !enqueued.has(x.pid) || newArrivals.includes(x));

      time = end;
      p.remaining -= execTime;

      // Add newly arrived processes
      const arrived = [...procs].filter(x => x.arrival > (time - execTime) && x.arrival <= time && !enqueued.has(x.pid));
      arrived.forEach(x => { queue.push(x); enqueued.add(x.pid); remaining = remaining.filter(r => r.pid !== x.pid); });

      if (p.remaining > 0) {
        queue.push(p);
      } else {
        p.finish = time;
        p.turnaround = p.finish - p.arrival;
        p.waiting = p.turnaround - p.burst;
      }
    }

    return { processes: procs, timeline };
  }

  /**
   * Priority Scheduling (Non-Preemptive, lower number = higher priority)
   */
  static priority(processes) {
    const procs = processes.map(p => ({ ...p }));
    const done = [];
    const timeline = [];
    let time = 0;
    let remaining = [...procs];

    while (remaining.length > 0) {
      const available = remaining.filter(p => p.arrival <= time);

      if (available.length === 0) {
        const next = remaining.reduce((a, b) => a.arrival < b.arrival ? a : b);
        timeline.push({ pid: 'IDLE', start: time, end: next.arrival });
        time = next.arrival;
        continue;
      }

      available.sort((a, b) => (a.priority || 1) - (b.priority || 1) || a.arrival - b.arrival);
      const p = available[0];
      remaining = remaining.filter(x => x.pid !== p.pid);

      p.start = time;
      p.finish = time + p.burst;
      p.waiting = p.start - p.arrival;
      p.turnaround = p.finish - p.arrival;
      p.response = p.start - p.arrival;
      timeline.push({ pid: p.pid, start: time, end: p.finish, colorIdx: p.colorIdx });
      time = p.finish;
      done.push(p);
    }

    return { processes: done, timeline };
  }

  /**
   * Longest Job First (Non-Preemptive)
   */
  static ljf(processes) {
    const procs = processes.map(p => ({ ...p }));
    const done = [];
    const timeline = [];
    let time = 0;
    let remaining = [...procs];

    while (remaining.length > 0) {
      const available = remaining.filter(p => p.arrival <= time);

      if (available.length === 0) {
        const next = remaining.reduce((a, b) => a.arrival < b.arrival ? a : b);
        timeline.push({ pid: 'IDLE', start: time, end: next.arrival });
        time = next.arrival;
        continue;
      }

      available.sort((a, b) => b.burst - a.burst || a.arrival - b.arrival);
      const p = available[0];
      remaining = remaining.filter(x => x.pid !== p.pid);

      p.start = time;
      p.finish = time + p.burst;
      p.waiting = p.start - p.arrival;
      p.turnaround = p.finish - p.arrival;
      p.response = p.start - p.arrival;
      timeline.push({ pid: p.pid, start: time, end: p.finish, colorIdx: p.colorIdx });
      time = p.finish;
      done.push(p);
    }

    return { processes: done, timeline };
  }

  /**
   * Run specified algorithm
   */
  static run(algo, processes, options = {}) {
    if (!processes || processes.length === 0) return null;
    switch (algo) {
      case 'fcfs':     return this.fcfs(processes);
      case 'sjf':      return this.sjf(processes);
      case 'srtf':     return this.srtf(processes);
      case 'rr':       return this.roundRobin(processes, options.quantum || 2);
      case 'priority': return this.priority(processes);
      case 'ljf':      return this.ljf(processes);
      default:         return this.fcfs(processes);
    }
  }

  /**
   * Compute metrics from results
   */
  static metrics(processes, timeline) {
    const n = processes.length;
    const avgWait = processes.reduce((s, p) => s + (p.waiting || 0), 0) / n;
    const avgTAT  = processes.reduce((s, p) => s + (p.turnaround || 0), 0) / n;
    const totalTime = Math.max(...timeline.map(t => t.end));
    const idleTime = timeline.filter(t => t.pid === 'IDLE').reduce((s, t) => s + (t.end - t.start), 0);
    const cpuUtil = ((totalTime - idleTime) / totalTime * 100).toFixed(1);
    const throughput = (n / totalTime).toFixed(3);

    return { avgWait: avgWait.toFixed(2), avgTAT: avgTAT.toFixed(2), cpuUtil, throughput };
  }
}

// Expose globally
window.Scheduler = Scheduler;
