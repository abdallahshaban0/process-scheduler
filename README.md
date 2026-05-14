# ⬡ ProcessOS — CPU Scheduling Algorithm Visualizer

> An interactive, browser-based visualizer for **9 CPU scheduling algorithms** — from classic general-purpose methods to advanced real-time scheduling techniques.
> Built with pure HTML, CSS, and JavaScript. No dependencies, no build step.

**Author:** [Abdallah Shaban](https://github.com/abdallahshaban0)

---

## 🎯 Algorithms Implemented

### General Purpose
| Algorithm | Type | Preemptive | Key Feature |
|-----------|------|------------|-------------|
| **FCFS** — First Come First Served | Order-based | ❌ | Simplest, arrival order |
| **SJF** — Shortest Job First | Burst-based | ❌ | Optimal avg. waiting time |
| **SRTF** — Shortest Remaining Time | Burst-based | ✅ | Globally optimal |
| **Priority Scheduling** | Priority-based | ❌ | Real-world importance |
| **Round Robin** | Time-sliced | ✅ | Fair, time-sharing |
| **MLQ** — Multilevel Queue | Multi-queue | ❌ | Fixed process categories |

### Advanced / Real-Time
| Algorithm | Type | Preemptive | Key Feature |
|-----------|------|------------|-------------|
| **MLFQ** — Multilevel Feedback Queue | Adaptive | ✅ | Processes move between queues |
| **RMS** — Rate Monotonic Scheduling | Real-time static | ✅ | Period-based priority |
| **EDF** — Earliest Deadline First | Real-time dynamic | ✅ | Optimal utilization (100%) |

---

## 🚀 Features

- **3-tab interface:** Simulator, Algorithm Comparison, and Learn
- **Animated Gantt charts** with per-process color coding
- **Per-process execution timeline** visualization
- **Queue-level view** for MLQ and MLFQ
- **Real-time metrics:** Avg Waiting, Turnaround, Response, CPU Utilization, Throughput
- **Comparison tab:** Run all algorithms on the same data side-by-side with bar charts
- **Learn tab:** Full explanation, formulas, pros/cons for every algorithm
- **Deadline tracking** for RMS and EDF (deadlines met / missed)
- **Schedulability analysis** for real-time algorithms

---

## 🖥️ How to Run

```bash
# Clone
git clone https://github.com/abdallahshaban0/process-scheduler.git

# Open in browser
open index.html        # macOS
start index.html       # Windows
xdg-open index.html    # Linux
```

No installation required.

---

## 📁 Project Structure

```
process-scheduler/
├── index.html              # Main application entry point
├── src/
│   ├── style.css           # Full UI stylesheet (dark theme)
│   ├── scheduler.js        # All 9 scheduling algorithms + metrics
│   └── app.js              # UI controller, rendering, compare tab
├── docs/
│   └── algorithms.md       # Detailed algorithm reference
├── README.md
├── LICENSE
└── .gitignore
```

---

## ⌨️ Keyboard Shortcut

| Shortcut | Action |
|---|---|
| `Ctrl+Enter` | Run Simulation |

---

## 📐 Metrics Explained

| Metric | Formula |
|---|---|
| Waiting Time | Start − Arrival Time |
| Turnaround Time | Finish − Arrival Time |
| Response Time | First CPU Start − Arrival Time |
| CPU Utilization | (Total − Idle) ÷ Total × 100% |
| Throughput | Process Count ÷ Total Time |
| RMS Bound | n × (2^(1/n) − 1) → ~69% |
| EDF Bound | Σ(Ci/Ti) ≤ 1.0 → 100% |

---

## 📄 License

MIT License © 2024 [Abdallah Shaban](https://github.com/abdallahshaban0)

---

*Made with ❤️ by Abdallah Shaban (@abdallahshaban0)*
