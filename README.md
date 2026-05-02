# ⬡ ProcessOS — CPU Scheduling Algorithm Visualizer

> An interactive, browser-based visualizer for classic CPU scheduling algorithms.
> Built with pure HTML, CSS, and JavaScript — no dependencies, no build step.

**Author:** [Abdallah Shaban](https://github.com/abdallahshaban0)

---

## 🎯 Features

- **6 Scheduling Algorithms:**
  - **FCFS** — First Come First Served
  - **SJF** — Shortest Job First (Non-Preemptive)
  - **SRTF** — Shortest Remaining Time First (Preemptive)
  - **RR** — Round Robin (configurable time quantum)
  - **Priority** — Priority Scheduling (Non-Preemptive)
  - **LJF** — Longest Job First

- **Real-time Gantt Chart** with animated block rendering
- **Per-process execution timeline** visualization
- **Detailed results table:** Arrival, Burst, Start, Finish, Waiting, Turnaround, Response times
- **Performance metrics:** Average Waiting Time, Average Turnaround, CPU Utilization, Throughput
- **Random process generator** for quick testing
- Adjustable **animation speed**
- Professional dark UI with a terminal/OS aesthetic

---

## 🚀 Getting Started

### Option 1 — Open directly in browser

```bash
# Clone the repository
git clone https://github.com/abdallahshaban0/process-scheduler.git

# Open index.html in your browser
open index.html        # macOS
start index.html       # Windows
xdg-open index.html    # Linux
```

### Option 2 — Serve locally (recommended for development)

```bash
# Using Python
python -m http.server 8080

# Using Node.js / npx
npx serve .

# Then open: http://localhost:8080
```

> **No installation, build steps, or dependencies required.**

---

## 📁 Project Structure

```
process-scheduler/
├── index.html          # Main application entry point
├── src/
│   ├── style.css       # Full UI stylesheet (dark theme)
│   ├── scheduler.js    # Scheduling algorithm engine
│   └── app.js          # UI controller & rendering logic
├── docs/
│   └── algorithms.md   # Algorithm explanations & complexity
└── README.md
```

---

## 📚 Algorithm Details

| Algorithm | Type         | Preemptive | Optimal For                    |
|-----------|--------------|------------|-------------------------------|
| FCFS      | Order-based  | ❌         | Simplicity, batch jobs         |
| SJF       | Burst-based  | ❌         | Minimizing avg. waiting time   |
| SRTF      | Burst-based  | ✅         | Optimal avg. waiting time      |
| RR        | Time-sliced  | ✅         | Fair CPU sharing, time-sharing |
| Priority  | Priority     | ❌         | Real-time task scheduling      |
| LJF       | Burst-based  | ❌         | Analysis & comparison          |

---

## 📊 Metrics Explained

- **Waiting Time** = Start Time − Arrival Time
- **Turnaround Time** = Finish Time − Arrival Time
- **Response Time** = First Start − Arrival Time
- **CPU Utilization** = (Total Time − Idle Time) / Total Time × 100%
- **Throughput** = Number of Processes / Total Time

---

## 🛠️ How to Use

1. **Select an algorithm** from the grid on the left panel
2. **Add processes** by entering PID, Arrival Time, and Burst Time
   - For Round Robin, set the **Time Quantum**
   - For Priority Scheduling, set the **Priority** value (lower = higher priority)
3. Click **▶ Run Simulation** (or press `Ctrl+Enter`)
4. Observe the **Gantt Chart**, **Timeline**, and **Results Table**
5. Adjust **Animation Speed** with the slider

---

## 💡 Keyboard Shortcut

| Shortcut     | Action         |
|--------------|----------------|
| `Ctrl+Enter` | Run Simulation |

---

## 🖥️ Browser Compatibility

Works in all modern browsers: Chrome, Firefox, Edge, Safari.
No Internet connection required after initial load (Google Fonts are loaded from CDN).

---

## 📄 License

MIT License © 2024 [Abdallah Shaban](https://github.com/abdallahshaban0)

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you'd like to change.

```bash
# Fork & clone
git clone https://github.com/abdallahshaban0/process-scheduler.git

# Create your branch
git checkout -b feature/your-feature

# Commit changes
git commit -m "Add: your feature description"

# Push & open PR
git push origin feature/your-feature
```

---

*Made with ❤️ by Abdallah Shaban*
