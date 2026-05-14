/**
 * ════════════════════════════════════════════════════════════
 *  ProcessOS — Scheduling Algorithms Engine
 *  Author: Abdallah Shaban (@abdallahshaban0)
 *
 *  Implements 9 CPU scheduling algorithms:
 *
 *  GENERAL PURPOSE:
 *    1. FCFS   — First Come First Served
 *    2. SJF    — Shortest Job First (Non-Preemptive)
 *    3. SRTF   — Shortest Remaining Time First (Preemptive SJF)
 *    4. PRI    — Priority Scheduling (Non-Preemptive)
 *    5. RR     — Round Robin
 *    6. MLQ    — Multilevel Queue
 *
 *  ADVANCED / REAL-TIME:
 *    7. MLFQ   — Multilevel Feedback Queue
 *    8. RMS    — Rate Monotonic Scheduling
 *    9. EDF    — Earliest Deadline First
 *
 *  Each algorithm returns:
 *    { processes: [...], timeline: [...], extra: {...} }
 * ════════════════════════════════════════════════════════════
 */

"use strict";

class Scheduler {

  // ══════════════════════════════════════════════════════
  //  HELPERS
  // ══════════════════════════════════════════════════════

  /**
   * Deep-clone process array so algorithms never mutate originals.
   * Also adds 'remaining' for preemptive algorithms.
   */
  static _clone(processes) {
    return processes.map(p => ({
      ...p,
      remaining: p.burst,  // mutable countdown for preemptive algos
      started: false        // has CPU touched this process yet?
    }));
  }

  /**
   * Find the earliest-arriving process in a list.
   * Used when the CPU is idle to jump the clock forward.
   */
  static _nextArrival(list) {
    return list.reduce((a, b) => a.arrival < b.arrival ? a : b);
  }

  /**
   * Push an IDLE gap segment into the timeline.
   */
  static _idle(timeline, start, end) {
    if (end > start) timeline.push({ pid: 'IDLE', start, end });
  }

  /**
   * Stamp the standard metrics onto a finished process.
   * Works for both preemptive and non-preemptive cases.
   */
  static _stamp(p, start, finish) {
    p.start      = start;
    p.finish     = finish;
    p.waiting    = p.start - p.arrival;
    p.turnaround = p.finish - p.arrival;
    p.response   = p.start - p.arrival;   // same as waiting for non-preemptive
  }


  // ══════════════════════════════════════════════════════
  //  1. FCFS — First Come First Served (Non-Preemptive)
  // ══════════════════════════════════════════════════════
  /**
   * HOW IT WORKS:
   *   Sort by arrival time → execute each process completely
   *   before moving to the next. If CPU becomes free before
   *   the next process arrives, record an IDLE gap.
   *
   * SELECTION RULE: earliest arrival time wins.
   * PREEMPTION: none — once started, runs to completion.
   */
  static fcfs(processes) {
    // Sort a cloned copy by arrival time (ascending)
    const procs = this._clone(processes).sort((a, b) => a.arrival - b.arrival);
    const timeline = [];
    let time = 0;

    for (const p of procs) {
      // Gap between last finish and this process's arrival → IDLE
      if (time < p.arrival) {
        this._idle(timeline, time, p.arrival);
        time = p.arrival;
      }

      // Run to completion
      this._stamp(p, time, time + p.burst);
      timeline.push({ pid: p.pid, start: time, end: p.finish, colorIdx: p.colorIdx });
      time = p.finish;
    }

    return { processes: procs, timeline };
  }


  // ══════════════════════════════════════════════════════
  //  2. SJF — Shortest Job First (Non-Preemptive)
  // ══════════════════════════════════════════════════════
  /**
   * HOW IT WORKS:
   *   Every time the CPU becomes free, look at all processes
   *   that have already arrived and choose the one with the
   *   SMALLEST burst time. Run it to completion.
   *
   * SELECTION RULE: smallest burst among arrived processes.
   * PREEMPTION: none.
   * KEY INSIGHT: Minimises average waiting time among all
   *              non-preemptive algorithms (provably optimal).
   */
  static sjf(processes) {
    const procs    = this._clone(processes);
    const timeline = [];
    let time       = 0;
    let pool       = [...procs];  // unscheduled processes
    const done     = [];

    while (pool.length > 0) {
      // Arrived processes available right now
      let ready = pool.filter(p => p.arrival <= time);

      if (ready.length === 0) {
        // Nothing has arrived yet — jump clock to next arrival
        const next = this._nextArrival(pool);
        this._idle(timeline, time, next.arrival);
        time = next.arrival;
        ready = pool.filter(p => p.arrival <= time);
      }

      // Pick shortest burst; break ties by arrival time (FCFS)
      ready.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
      const p = ready[0];
      pool = pool.filter(x => x.pid !== p.pid);

      this._stamp(p, time, time + p.burst);
      timeline.push({ pid: p.pid, start: time, end: p.finish, colorIdx: p.colorIdx });
      time = p.finish;
      done.push(p);
    }

    return { processes: done, timeline };
  }


  // ══════════════════════════════════════════════════════
  //  3. SRTF — Shortest Remaining Time First (Preemptive SJF)
  // ══════════════════════════════════════════════════════
  /**
   * HOW IT WORKS:
   *   Simulates the CPU one tick at a time. Every tick, check
   *   ALL arrived processes. The one with the LEAST remaining
   *   work preempts whatever was running.
   *
   * SELECTION RULE: smallest remaining burst at every tick.
   * PREEMPTION: yes — new short arrivals interrupt current process.
   * KEY INSIGHT: Produces the globally optimal average waiting
   *              time (optimal among all scheduling algorithms).
   *
   * IMPLEMENTATION:
   *   We merge consecutive ticks of the same process into one
   *   Gantt segment to keep the chart readable.
   */
  static srtf(processes) {
    const procs    = this._clone(processes);
    const timeline = [];
    let time       = 0;
    let lastPid    = null;   // PID currently "open" in Gantt
    let segStart   = 0;      // When the current segment started

    // Loop until every process is done
    while (procs.some(p => p.remaining > 0)) {
      const ready = procs.filter(p => p.arrival <= time && p.remaining > 0);

      if (ready.length === 0) {
        // Close any open segment, then go idle for one tick
        if (lastPid && lastPid !== 'IDLE') {
          timeline.push({
            pid: lastPid, start: segStart, end: time,
            colorIdx: procs.find(x => x.pid === lastPid)?.colorIdx
          });
        }
        segStart = time; lastPid = 'IDLE';
        time++; continue;
      }

      // Pick process with smallest remaining time; tie → earliest arrival
      ready.sort((a, b) => a.remaining - b.remaining || a.arrival - b.arrival);
      const p = ready[0];

      // First time this process gets the CPU
      if (!p.started) {
        p.start    = time;
        p.response = time - p.arrival;
        p.started  = true;
      }

      // Process switch → close old Gantt segment, open new one
      if (p.pid !== lastPid) {
        if (lastPid !== null) {
          timeline.push({
            pid: lastPid, start: segStart, end: time,
            colorIdx: lastPid !== 'IDLE' ? procs.find(x => x.pid === lastPid)?.colorIdx : undefined
          });
        }
        segStart = time;
        lastPid  = p.pid;
      }

      // Execute exactly one time unit
      p.remaining--;
      time++;

      // Process just completed
      if (p.remaining === 0) {
        p.finish     = time;
        p.turnaround = p.finish - p.arrival;
        // For preemptive: waiting = turnaround - actual burst (standard formula)
        p.waiting    = p.turnaround - p.burst;
      }
    }

    // Flush the last open Gantt segment
    if (lastPid !== null) {
      timeline.push({
        pid: lastPid, start: segStart, end: time,
        colorIdx: lastPid !== 'IDLE' ? procs.find(x => x.pid === lastPid)?.colorIdx : undefined
      });
    }

    return { processes: procs, timeline };
  }


  // ══════════════════════════════════════════════════════
  //  4. Priority Scheduling (Non-Preemptive)
  // ══════════════════════════════════════════════════════
  /**
   * HOW IT WORKS:
   *   Every time the CPU is free, pick the arrived process
   *   with the LOWEST priority number (= highest importance).
   *   Run it to completion.
   *
   * SELECTION RULE: smallest priority number among ready processes.
   * PREEMPTION: none.
   * STARVATION: possible for low-priority processes.
   *             Real OSes fix this with "aging" (gradually raise
   *             priority of processes that have waited a long time).
   */
  static priority(processes) {
    const procs    = this._clone(processes);
    const timeline = [];
    let time       = 0;
    let pool       = [...procs];
    const done     = [];

    while (pool.length > 0) {
      let ready = pool.filter(p => p.arrival <= time);

      if (ready.length === 0) {
        const next = this._nextArrival(pool);
        this._idle(timeline, time, next.arrival);
        time = next.arrival;
        ready = pool.filter(p => p.arrival <= time);
      }

      // Smallest priority number = highest importance; FCFS breaks ties
      ready.sort((a, b) => (a.priority || 1) - (b.priority || 1) || a.arrival - b.arrival);
      const p = ready[0];
      pool = pool.filter(x => x.pid !== p.pid);

      this._stamp(p, time, time + p.burst);
      timeline.push({ pid: p.pid, start: time, end: p.finish, colorIdx: p.colorIdx });
      time = p.finish;
      done.push(p);
    }

    return { processes: done, timeline };
  }


  // ══════════════════════════════════════════════════════
  //  5. Round Robin (Preemptive)
  // ══════════════════════════════════════════════════════
  /**
   * HOW IT WORKS:
   *   Maintain a circular ready queue. Each process gets exactly
   *   'quantum' time units. When the quantum expires the process
   *   is moved to the BACK of the queue, and the next one runs.
   *   If a process finishes before its quantum expires, the CPU
   *   moves on immediately.
   *
   * SELECTION RULE: FIFO queue order, fixed time slices.
   * PREEMPTION: yes — after every quantum.
   * KEY INSIGHT: Completely fair — no process waits more than
   *              (n-1) × quantum between its turns.
   *
   * ARRIVAL HANDLING:
   *   Processes that arrive DURING a running quantum are added to
   *   the back of the queue after the current slice completes.
   */
  static roundRobin(processes, quantum = 2) {
    const procs     = this._clone(processes);
    const timeline  = [];
    let time        = 0;
    const queue     = [];          // circular ready queue
    const enqueued  = new Set();   // prevent duplicate enqueue

    // Work list sorted by arrival (so we can detect new arrivals efficiently)
    let remaining = [...procs].sort((a, b) => a.arrival - b.arrival);

    // Pre-load processes arriving at t=0
    remaining.filter(p => p.arrival <= 0).forEach(p => {
      queue.push(p); enqueued.add(p.pid);
    });
    remaining = remaining.filter(p => !enqueued.has(p.pid));

    while (queue.length > 0 || remaining.length > 0) {

      // CPU is idle — advance to next arrival
      if (queue.length === 0) {
        const next = remaining[0];
        this._idle(timeline, time, next.arrival);
        time = next.arrival;
        remaining.filter(p => p.arrival <= time && !enqueued.has(p.pid)).forEach(p => {
          queue.push(p); enqueued.add(p.pid);
        });
        remaining = remaining.filter(p => !enqueued.has(p.pid));
        continue;
      }

      const p = queue.shift();  // Take from the FRONT

      // First CPU contact
      if (!p.started) {
        p.start    = time;
        p.response = time - p.arrival;
        p.started  = true;
      }

      // Run for min(quantum, remaining) units
      const exec = Math.min(quantum, p.remaining);
      const end  = time + exec;

      timeline.push({ pid: p.pid, start: time, end, colorIdx: p.colorIdx });

      // Enqueue processes that arrive during this slice
      remaining.filter(x => x.arrival > time && x.arrival <= end && !enqueued.has(x.pid))
        .forEach(x => { enqueued.add(x.pid); });

      time        = end;
      p.remaining -= exec;

      // Add newly arrived processes to back of queue
      const newlyArrived = procs.filter(
        x => x.arrival > (time - exec) && x.arrival <= time && !enqueued.has(x.pid)
      );
      newlyArrived.forEach(x => {
        queue.push(x);
        enqueued.add(x.pid);
        remaining = remaining.filter(r => r.pid !== x.pid);
      });
      remaining = remaining.filter(x => !enqueued.has(x.pid));

      if (p.remaining > 0) {
        // More work to do — goes to BACK of queue (the "round")
        queue.push(p);
      } else {
        // Done
        p.finish     = time;
        p.turnaround = p.finish - p.arrival;
        p.waiting    = p.turnaround - p.burst;
      }
    }

    return { processes: procs, timeline };
  }


  // ══════════════════════════════════════════════════════
  //  6. MLQ — Multilevel Queue Scheduling
  // ══════════════════════════════════════════════════════
  /**
   * HOW IT WORKS:
   *   The ready queue is divided into K fixed-priority levels
   *   (queues). Each process belongs to exactly ONE queue
   *   (based on its 'queueLevel' property, defaulting to 1).
   *
   *   Queue 1 (highest priority) is always served before
   *   Queue 2, Queue 2 before Queue 3, and so on.
   *
   *   Within each queue, FCFS ordering is used.
   *   Processes NEVER move between queues (unlike MLFQ).
   *
   * SELECTION RULE: highest-priority non-empty queue first → FCFS within.
   * PREEMPTION: in this implementation, non-preemptive within a queue.
   * TYPICAL USE: Separate interactive (high-priority) and
   *              batch (low-priority) processes permanently.
   */
  static mlq(processes, numQueues = 3) {
    const procs    = this._clone(processes);
    const timeline = [];
    let time       = 0;
    let pool       = [...procs];
    const done     = [];
    const extra    = { queues: [] };  // For the UI queue-level display

    // Initialise level metadata
    for (let i = 1; i <= numQueues; i++) {
      extra.queues.push({ level: i, label: `Q${i} (Priority ${i})`, segments: [] });
    }

    while (pool.length > 0) {
      const arrived = pool.filter(p => p.arrival <= time);

      // Idle if nothing ready
      if (arrived.length === 0) {
        const next = this._nextArrival(pool);
        this._idle(timeline, time, next.arrival);
        time = next.arrival;
        continue;
      }

      // Find the highest-priority non-empty queue (lowest level number)
      let chosen = null;
      for (let lvl = 1; lvl <= numQueues; lvl++) {
        const inQueue = arrived.filter(p => (p.queueLevel || 1) === lvl);
        if (inQueue.length > 0) {
          // FCFS within the queue
          inQueue.sort((a, b) => a.arrival - b.arrival);
          chosen = inQueue[0];
          break;
        }
      }

      if (!chosen) { time++; continue; }

      pool = pool.filter(x => x.pid !== chosen.pid);
      const level = chosen.queueLevel || 1;

      this._stamp(chosen, time, time + chosen.burst);
      const seg = { pid: chosen.pid, start: time, end: chosen.finish, colorIdx: chosen.colorIdx };
      timeline.push({ ...seg, queueLevel: level });

      // Track per-queue segments for the UI
      if (extra.queues[level - 1]) extra.queues[level - 1].segments.push(seg);

      time = chosen.finish;
      done.push(chosen);
    }

    return { processes: done, timeline, extra };
  }


  // ══════════════════════════════════════════════════════
  //  7. MLFQ — Multilevel Feedback Queue
  // ══════════════════════════════════════════════════════
  /**
   * HOW IT WORKS:
   *   Like MLQ but processes can MOVE BETWEEN queues based
   *   on their behavior (feedback).
   *
   *   Queue 0: highest priority, quantum = quantum (e.g. 2)
   *   Queue 1: medium priority,  quantum = quantum × 2
   *   Queue 2: lowest priority,  FCFS (runs to completion)
   *
   *   NEW PROCESSES start in Queue 0.
   *   If a process uses its FULL quantum without finishing,
   *   it is DEMOTED to the next lower queue.
   *   If a process finishes before its quantum expires,
   *   it stays conceptually where it is (and exits).
   *
   * SELECTION RULE: highest non-empty queue → RR within.
   * PREEMPTION: yes — quantum-based within each queue.
   * KEY INSIGHT: CPU-bound processes (long bursts) sink to lower
   *              queues. I/O-bound processes (short bursts) stay
   *              in high-priority queues. Best of both worlds.
   */
  static mlfq(processes, baseQuantum = 2) {
    const procs     = this._clone(processes);
    const LEVELS    = 3;
    const timeline  = [];
    const extra     = { queues: Array.from({length: LEVELS}, (_,i) => ({
      level: i, label: `Q${i} (q=${i===0?baseQuantum:i===1?baseQuantum*2:'∞'})`, segments: []
    })) };

    // Each process starts in queue 0
    procs.forEach(p => { p.queueLevel = 0; });

    // Queues: array of arrays indexed 0..LEVELS-1
    const queues  = Array.from({ length: LEVELS }, () => []);
    const inQueue = new Set();
    let time      = 0;
    let unstarted = [...procs].sort((a, b) => a.arrival - b.arrival);

    const quantumFor = (lvl) => lvl === 0 ? baseQuantum
                               : lvl === 1 ? baseQuantum * 2
                               : Infinity;  // Level 2: FCFS (no preemption)

    // Enqueue newly arrived processes into their starting queue
    const enqueueArrivals = () => {
      const arrived = unstarted.filter(p => p.arrival <= time && !inQueue.has(p.pid));
      arrived.forEach(p => {
        queues[0].push(p);
        inQueue.add(p.pid);
        p.queueLevel = 0;
      });
      unstarted = unstarted.filter(p => !inQueue.has(p.pid));
    };

    enqueueArrivals();

    const allEmpty = () => queues.every(q => q.length === 0);

    while (!allEmpty() || unstarted.length > 0) {

      // Handle idle
      if (allEmpty()) {
        const nextArrival = unstarted[0].arrival;
        this._idle(timeline, time, nextArrival);
        time = nextArrival;
        enqueueArrivals();
        continue;
      }

      // Find highest non-empty queue
      let lvl = -1;
      for (let i = 0; i < LEVELS; i++) {
        if (queues[i].length > 0) { lvl = i; break; }
      }

      const p = queues[lvl].shift();

      // First CPU contact
      if (!p.started) {
        p.start    = time;
        p.response = time - p.arrival;
        p.started  = true;
      }

      const q    = quantumFor(lvl);
      const exec = Math.min(q, p.remaining);
      const end  = time + exec;

      timeline.push({ pid: p.pid, start: time, end, colorIdx: p.colorIdx, queueLevel: lvl });
      extra.queues[lvl].segments.push({ pid: p.pid, start: time, end, colorIdx: p.colorIdx });

      time        = end;
      p.remaining -= exec;

      // Enqueue any new arrivals
      enqueueArrivals();

      if (p.remaining > 0) {
        // Used full quantum → DEMOTE to next queue (feedback!)
        const nextLvl = Math.min(lvl + 1, LEVELS - 1);
        p.queueLevel  = nextLvl;
        queues[nextLvl].push(p);
      } else {
        // Process completed
        p.finish     = time;
        p.turnaround = p.finish - p.arrival;
        p.waiting    = p.turnaround - p.burst;
      }
    }

    return { processes: procs.filter(p => p.finish), timeline, extra };
  }


  // ══════════════════════════════════════════════════════
  //  8. RMS — Rate Monotonic Scheduling (Real-Time)
  // ══════════════════════════════════════════════════════
  /**
   * HOW IT WORKS:
   *   A STATIC PRIORITY real-time algorithm.
   *   Each periodic task has a PERIOD (how often it runs).
   *   Priority is assigned inversely to the period:
   *     → Shorter period = higher priority (runs more often = more urgent)
   *
   *   The algorithm is PREEMPTIVE: a higher-priority task
   *   preempts a lower-priority one whenever it becomes ready.
   *
   *   We simulate one complete hyperperiod = LCM of all periods.
   *
   * SCHEDULABILITY TEST (Liu & Layland bound):
   *   n tasks are schedulable if: Σ(Ci/Ti) ≤ n(2^(1/n) − 1)
   *   where Ci = execution time, Ti = period.
   *   As n→∞ this bound → ln(2) ≈ 0.693.
   *
   * SELECTION RULE: shortest period = highest priority.
   * PREEMPTION: yes.
   */
  static rms(processes, simLength = null) {
    // Assign static priorities: shortest period → highest priority (lowest number)
    const sorted  = [...processes].sort((a, b) => (a.period||10) - (b.period||10));
    const prioMap = {};
    sorted.forEach((p, i) => { prioMap[p.pid] = i + 1; });

    // Compute hyperperiod = LCM of all periods
    const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
    const lcm  = (a, b) => a * b / gcd(a, b);
    const hyperperiod = processes.reduce((acc, p) => lcm(acc, p.period || 10), 1);
    const T = simLength || Math.min(hyperperiod, 60); // cap at 60 for display

    // Generate all job instances within the simulation window
    const jobs = [];
    processes.forEach(p => {
      for (let t = 0; t < T; t += (p.period || 10)) {
        jobs.push({
          pid:       p.pid,
          colorIdx:  p.colorIdx,
          arrival:   t,
          deadline:  t + (p.period || 10),
          period:    p.period || 10,
          burst:     p.burst,
          remaining: p.burst,
          priority:  prioMap[p.pid],
          jobId:     `${p.pid}@${t}`,
          started:   false,
          start:     null,
          finish:    null
        });
      }
    });

    const timeline = [];
    let time       = 0;
    let lastPid    = null;
    let segStart   = 0;
    let tick       = 0;
    const maxTick  = T;

    while (tick < maxTick) {
      const ready = jobs.filter(j => j.arrival <= tick && j.remaining > 0);

      if (ready.length === 0) {
        if (lastPid !== 'IDLE') {
          if (lastPid) timeline.push({ pid: lastPid, start: segStart, end: tick, colorIdx: jobs.find(j=>j.pid===lastPid)?.colorIdx });
          segStart = tick; lastPid = 'IDLE';
        }
        tick++; continue;
      }

      // Shortest period = highest priority
      ready.sort((a, b) => a.priority - b.priority || a.arrival - b.arrival);
      const j = ready[0];

      if (!j.started) { j.start = tick; j.started = true; }

      if (j.pid !== lastPid) {
        if (lastPid !== null) {
          timeline.push({ pid: lastPid, start: segStart, end: tick, colorIdx: lastPid !== 'IDLE' ? jobs.find(x=>x.pid===lastPid)?.colorIdx : undefined });
        }
        segStart = tick; lastPid = j.pid;
      }

      j.remaining--;
      tick++;

      if (j.remaining === 0) {
        j.finish = tick;
        // Check if deadline was missed
        j.deadlineMet = j.finish <= j.deadline;
      }
    }

    if (lastPid !== null) {
      timeline.push({ pid: lastPid, start: segStart, end: tick, colorIdx: lastPid !== 'IDLE' ? jobs.find(x=>x.pid===lastPid)?.colorIdx : undefined });
    }

    // Compute aggregate process metrics (average across all instances)
    const procResults = processes.map(p => {
      const myJobs = jobs.filter(j => j.pid === p.pid && j.finish);
      if (myJobs.length === 0) return { ...p, waiting: 0, turnaround: 0, response: 0, start: 0, finish: 0 };
      const avgWait = myJobs.reduce((s, j) => s + (j.start - j.arrival), 0) / myJobs.length;
      const avgTAT  = myJobs.reduce((s, j) => s + (j.finish - j.arrival), 0) / myJobs.length;
      const deadlines = myJobs.filter(j => j.finish).length;
      const met       = myJobs.filter(j => j.deadlineMet).length;
      return {
        ...p,
        start:      myJobs[0].start,
        finish:     myJobs[myJobs.length-1].finish || T,
        waiting:    +avgWait.toFixed(2),
        turnaround: +avgTAT.toFixed(2),
        response:   myJobs[0].start - myJobs[0].arrival,
        deadlinesMet: `${met}/${deadlines}`
      };
    });

    const utilization = processes.reduce((s, p) => s + p.burst / (p.period || 10), 0);
    const bound = processes.length * (Math.pow(2, 1/processes.length) - 1);
    const schedulable = utilization <= bound;

    return {
      processes: procResults, timeline,
      extra: { utilization: utilization.toFixed(3), bound: bound.toFixed(3), schedulable, hyperperiod: T }
    };
  }


  // ══════════════════════════════════════════════════════
  //  9. EDF — Earliest Deadline First (Real-Time, Dynamic)
  // ══════════════════════════════════════════════════════
  /**
   * HOW IT WORKS:
   *   A DYNAMIC PRIORITY real-time algorithm.
   *   At every scheduling decision point (including every tick),
   *   the process with the EARLIEST (soonest) absolute deadline
   *   is selected to run.
   *
   *   Unlike RMS (static priorities), EDF recalculates priority
   *   dynamically at every tick based on current deadlines.
   *
   *   For periodic tasks: each instance's deadline = arrival + period.
   *   For one-shot tasks: deadline is specified directly.
   *
   * SCHEDULABILITY:
   *   EDF is OPTIMAL for uniprocessor scheduling — it can achieve
   *   100% CPU utilization (Σ Ci/Ti ≤ 1.0) while guaranteeing
   *   all deadlines, which RMS cannot.
   *
   * SELECTION RULE: smallest absolute deadline at each tick.
   * PREEMPTION: yes — re-evaluated every tick.
   */
  static edf(processes, simLength = null) {
    // Generate job instances for periodic tasks (or single for one-shot)
    const jobs = [];
    processes.forEach(p => {
      const period   = p.period || (p.deadline ? p.deadline - p.arrival : p.burst * 2);
      const T        = simLength || Math.min(period * 3, 50);

      if (p.period) {
        // Periodic: spawn one instance per period
        for (let t = p.arrival || 0; t < T; t += period) {
          jobs.push({
            pid:       p.pid,
            colorIdx:  p.colorIdx,
            arrival:   t,
            deadline:  t + period,
            burst:     p.burst,
            remaining: p.burst,
            started:   false, start: null, finish: null,
            jobId:     `${p.pid}@${t}`
          });
        }
      } else {
        // One-shot task
        jobs.push({
          pid:       p.pid,
          colorIdx:  p.colorIdx,
          arrival:   p.arrival || 0,
          deadline:  p.deadline || (p.arrival || 0) + p.burst + 2,
          burst:     p.burst,
          remaining: p.burst,
          started:   false, start: null, finish: null,
          jobId:     `${p.pid}@${p.arrival || 0}`
        });
      }
    });

    const T        = simLength || Math.min(Math.max(...jobs.map(j => j.deadline)), 60);
    const timeline = [];
    let lastPid    = null;
    let segStart   = 0;

    for (let tick = 0; tick < T; tick++) {
      const ready = jobs.filter(j => j.arrival <= tick && j.remaining > 0);

      if (ready.length === 0) {
        // Close any open segment → IDLE
        if (lastPid !== 'IDLE') {
          if (lastPid) timeline.push({ pid: lastPid, start: segStart, end: tick, colorIdx: jobs.find(j=>j.pid===lastPid)?.colorIdx });
          segStart = tick; lastPid = 'IDLE';
        }
        continue;
      }

      // Dynamic priority: smallest deadline wins; tie → earliest arrival
      ready.sort((a, b) => a.deadline - b.deadline || a.arrival - b.arrival);
      const j = ready[0];

      if (!j.started) { j.start = tick; j.started = true; }

      // Segment management
      if (j.pid !== lastPid) {
        if (lastPid !== null) {
          timeline.push({ pid: lastPid, start: segStart, end: tick, colorIdx: lastPid !== 'IDLE' ? jobs.find(x=>x.pid===lastPid)?.colorIdx : undefined });
        }
        segStart = tick; lastPid = j.pid;
      }

      j.remaining--;

      if (j.remaining === 0) {
        j.finish      = tick + 1;
        j.deadlineMet = j.finish <= j.deadline;
      }
    }

    // Close final segment
    if (lastPid !== null) {
      timeline.push({ pid: lastPid, start: segStart, end: T, colorIdx: lastPid !== 'IDLE' ? jobs.find(x=>x.pid===lastPid)?.colorIdx : undefined });
    }

    // Aggregate per-process metrics
    const procResults = processes.map(p => {
      const myJobs  = jobs.filter(j => j.pid === p.pid && j.finish);
      if (myJobs.length === 0) return { ...p, waiting: 0, turnaround: 0, response: 0, start: 0, finish: T };
      const avgWait = myJobs.reduce((s, j) => s + (j.start - j.arrival), 0) / myJobs.length;
      const avgTAT  = myJobs.reduce((s, j) => s + (j.finish - j.arrival), 0) / myJobs.length;
      const met     = myJobs.filter(j => j.deadlineMet).length;
      return {
        ...p,
        start:        myJobs[0].start,
        finish:       myJobs[myJobs.length-1]?.finish || T,
        waiting:      +avgWait.toFixed(2),
        turnaround:   +avgTAT.toFixed(2),
        response:     myJobs[0].start - myJobs[0].arrival,
        deadlinesMet: `${met}/${myJobs.length}`
      };
    });

    const util = processes.reduce((s, p) => s + p.burst / (p.period || (p.deadline - (p.arrival||0))), 0);

    return {
      processes: procResults, timeline,
      extra: { utilization: util.toFixed(3), schedulable: util <= 1.0 }
    };
  }


  // ══════════════════════════════════════════════════════
  //  DISPATCHER — single entry point for app.js
  // ══════════════════════════════════════════════════════
  static run(algo, processes, options = {}) {
    if (!processes || processes.length === 0) return null;

    switch (algo) {
      case 'fcfs':     return this.fcfs(processes);
      case 'sjf':      return this.sjf(processes);
      case 'srtf':     return this.srtf(processes);
      case 'priority': return this.priority(processes);
      case 'rr':       return this.roundRobin(processes, options.quantum || 2);
      case 'mlq':      return this.mlq(processes, options.numQueues || 3);
      case 'mlfq':     return this.mlfq(processes, options.quantum || 2);
      case 'rms':      return this.rms(processes, options.simLength);
      case 'edf':      return this.edf(processes, options.simLength);
      default:         return this.fcfs(processes);
    }
  }


  // ══════════════════════════════════════════════════════
  //  METRICS — compute performance statistics
  // ══════════════════════════════════════════════════════
  /**
   * Returns six headline metrics shown in the stats cards.
   *
   *  avgWait    = average time in ready queue doing nothing
   *  avgTAT     = average time from arrival → completion
   *  avgResp    = average time from arrival → first CPU contact
   *  cpuUtil    = % of total time CPU was doing real work
   *  throughput = processes completed per time unit
   *  totalTime  = when the last process finishes
   */
  static metrics(processes, timeline) {
    const n = processes.length;
    if (n === 0 || timeline.length === 0) return { avgWait:'—', avgTAT:'—', avgResp:'—', cpuUtil:'—', throughput:'—', totalTime:'—' };

    const avgWait  = processes.reduce((s, p) => s + (p.waiting    || 0), 0) / n;
    const avgTAT   = processes.reduce((s, p) => s + (p.turnaround || 0), 0) / n;
    const avgResp  = processes.reduce((s, p) => s + (p.response   || 0), 0) / n;
    const total    = Math.max(...timeline.map(t => t.end));
    const idle     = timeline.filter(t => t.pid === 'IDLE').reduce((s,t) => s + t.end - t.start, 0);
    const cpuUtil  = ((total - idle) / total * 100).toFixed(1);
    const thru     = (n / total).toFixed(3);

    return {
      avgWait:    avgWait.toFixed(2),
      avgTAT:     avgTAT.toFixed(2),
      avgResp:    avgResp.toFixed(2),
      cpuUtil,
      throughput: thru,
      totalTime:  total
    };
  }
}

window.Scheduler = Scheduler;
