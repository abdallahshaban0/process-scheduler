# CPU Scheduling Algorithms — Reference Guide

> Author: Abdallah Shaban (@abdallahshaban0)

---

## 1. FCFS — First Come First Served

**Type:** Non-preemptive  
**Complexity:** O(n log n) for sorting, O(n) for scheduling

### How it works
Processes are added to a queue in the order they arrive. The CPU is assigned to the first process in the queue and runs it to completion before moving to the next.

### Advantages
- Simple to implement and understand
- No starvation — every process eventually runs

### Disadvantages
- Poor average waiting time (Convoy Effect)
- Not suitable for interactive systems

### Example
| PID | AT | BT | WT | TAT |
|-----|----|----|----|-----|
| P1  |  0 |  4 |  0 |  4  |
| P2  |  1 |  3 |  3 |  6  |
| P3  |  2 |  2 |  5 |  7  |

---

## 2. SJF — Shortest Job First

**Type:** Non-preemptive  
**Complexity:** O(n²) worst case

### How it works
At each scheduling point, the scheduler picks the available process with the smallest burst time. If two processes have equal burst times, FCFS tiebreaker applies.

### Advantages
- Provably optimal average waiting time among non-preemptive algorithms
- Reduces overall waiting time

### Disadvantages
- Can cause **starvation** of long processes
- Burst time must be known in advance (in practice, estimated)

---

## 3. SRTF — Shortest Remaining Time First

**Type:** Preemptive (Preemptive SJF)  
**Complexity:** O(n²) worst case

### How it works
Like SJF but preemptive. Whenever a new process arrives, if its burst time is less than the remaining time of the current process, the CPU is preempted and given to the new process.

### Advantages
- Optimal average waiting time overall
- Highly responsive for short processes

### Disadvantages
- High overhead from frequent context switches
- Starvation of long processes
- Requires continuous monitoring

---

## 4. Round Robin

**Type:** Preemptive  
**Complexity:** O(n) per time unit

### How it works
Each process gets a fixed time slot called the **time quantum**. After the quantum expires, the process is moved to the back of the ready queue. This continues cyclically.

### Time Quantum Selection
- **Too small:** High context-switch overhead → degrades to FCFS-like behavior but with high overhead
- **Too large:** System becomes less responsive
- **Rule of thumb:** Quantum ≈ 80% of CPU burst time distribution

### Advantages
- Fair CPU allocation
- Good for time-sharing systems
- Low response time for short processes

### Disadvantages
- Higher average waiting time than SJF
- Performance depends heavily on quantum size

---

## 5. Priority Scheduling

**Type:** Non-preemptive (in this implementation)  
**Complexity:** O(n log n)

### How it works
Each process is assigned a priority. The CPU selects the highest priority (lowest number) available process. In case of tie, arrival time is used as tiebreaker.

### Advantages
- Flexible — can model real-world importance
- Suitable for real-time systems

### Disadvantages
- **Starvation** of low-priority processes
- Solution: **Aging** (incrementally increase priority of waiting processes)

---

## 6. LJF — Longest Job First

**Type:** Non-preemptive  
**Complexity:** O(n log n)

### How it works
The opposite of SJF. The process with the longest remaining burst time is chosen next. Mainly used for analysis and contrast.

### When is LJF used?
- Rarely in practice for CPU scheduling
- Used in some disk scheduling scenarios
- Academic comparison against SJF

### Disadvantages
- Maximizes average waiting time
- Short processes starve

---

## Complexity Summary

| Algorithm | Time Complexity | Space | Preemptive |
|-----------|----------------|-------|------------|
| FCFS      | O(n log n)     | O(n)  | No         |
| SJF       | O(n²)          | O(n)  | No         |
| SRTF      | O(n²)          | O(n)  | Yes        |
| RR        | O(n × T/q)     | O(n)  | Yes        |
| Priority  | O(n log n)     | O(n)  | No         |
| LJF       | O(n log n)     | O(n)  | No         |

*where T = total burst time, q = quantum*
