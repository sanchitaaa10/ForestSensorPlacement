# Problem Analysis — Forest Sensor Placement (Case Study No. 78)

**Subject:** Data Structures and Algorithms III (B.Tech CSE, Semester V)  
**Category:** Tree Dynamic Programming (CO2)  
**Modeled Problem:** Maximum Weight Independent Set (MWIS) on a Tree  

---

## 1. Official Problem Statement, Objectives, and Outcomes

### Problem Statement
A conservation team wants to maximize monitoring benefit while preventing sensors on adjacent tree-network sites. Develop a Java program using Tree DP to solve the modeled problem and justify the choice of algorithm.

### Objectives
1. Accept tree edges and site monitoring benefit values.
2. Root the undirected tree at a designated root (vertex `1`).
3. Compute `selected` and `unselected` DP states for every site.
4. Reconstruct a valid non-adjacent set of selected sensor sites.

### Outcomes
1. Generate the exact set of selected sites and the maximum monitoring benefit.
2. Demonstrate correct results across normal, boundary, and invalid input cases.
3. Explain time and space complexity and compare Tree DP against straightforward alternatives.

---

## 2. Mathematical Model and Problem Formulation

We model the forest monitoring network as an undirected, weighted tree:

$$T = (V, E, w)$$

where:
- **Vertices ($V = \{1, 2, \dots, n\}$):** Each vertex $u \in V$ represents a candidate forest sensor installation site.
- **Edges ($E \subseteq V \times V$, with $|E| = n - 1$):** Each undirected edge $(u, v) \in E$ represents a direct connection (e.g., overlapping acoustic/radio range or shared corridor) between adjacent sites $u$ and $v$.
- **Weights ($w: V \to \mathbb{Z}$):** Each site $u$ has a numerical monitoring benefit $w(u) = \text{benefit}[u] \in \mathbb{Z}$.

### Optimization Formulation

Let $S \subseteq V$ denote the subset of sites chosen for sensor placement. We seek:

$$\max_{S \subseteq V} \sum_{u \in S} w(u)$$

subject to the **independence (non-adjacency) constraint**:

$$\forall (u, v) \in E, \quad \neg(u \in S \land v \in S)$$

Equivalently, using binary indicator variables $x_u \in \{0, 1\}$ for each $u \in V$:

$$\max \sum_{u=1}^{n} w(u)\, x_u \quad \text{subject to} \quad x_u + x_v \le 1 \;\; \forall (u, v) \in E.$$

### Core Graph Theory Concepts Explained

1. **What is an Independent Set?**  
   In a graph $G = (V, E)$, a subset of vertices $S \subseteq V$ is an *independent set* if no two vertices in $S$ are connected by an edge in $E$. In our forest scenario, no two selected sites may be neighbors.
2. **What is a Weighted Independent Set?**  
   When each vertex carries a weight $w(u)$, the weight of an independent set $S$ is $W(S) = \sum_{u \in S} w(u)$. The *Maximum Weight Independent Set (MWIS)* problem asks for an independent set $S^*$ whose total weight $W(S^*)$ is as large as possible.
3. **Why can this problem be represented as a tree?**  
   A connected, acyclic network of $n$ monitoring stations with $n - 1$ links forms a tree. In conservation networks, sparse hierarchical trail/ridge topologies without redundant loops naturally form trees.
4. **Why is selecting adjacent nodes prohibited?**  
   Sensors placed on directly connected adjacent sites cause radio/signal interference or redundant overlapping coverage, violating the conservation team's placement rule.
5. **Why is maximizing the sum of weights the objective?**  
   Each site provides a quantified ecological monitoring value (e.g., wildlife activity score or coverage gain). Maximizing $\sum_{u \in S} w(u)$ yields the highest total conservation value achievable within the non-adjacency rule.

---

## 3. Input Assumptions & Precision Decisions

| Aspect | Assumption / Design Decision | Rationale |
|--------|------------------------------|-----------|
| **Graph Structure** | Must be a valid connected, acyclic undirected graph ($V \ge 1$, $|E| = V - 1$). | Tree DP relies on parent-child subtree independence without cycles. Invalid inputs are explicitly rejected. |
| **Vertex Indexing** | 1-based integer IDs in $[1, V]$, rooted at site `1`. | Matches standard academic notation and problem statements. |
| **Negative Benefits** | Site benefits may be positive, zero, or negative integers. | A site with negative benefit represents net installation/maintenance cost exceeding monitoring value. |
| **Empty Selection ($\emptyset$)** | $S = \emptyset$ is always a valid independent set with total benefit `0`. | If every site has negative benefit, placing zero sensors yields benefit `0` rather than a loss. |
| **64-bit Arithmetic (`long`)** | Benefits and DP states use Java `long` (signed 64-bit). | Prevents silent 32-bit `int` overflow when summing large weights across many sites. |
| **Tie-Breaking Rule** | If `dpSelected[u] == dpNotSelected[u]`, prefer **not** selecting `u`. | Produces a unique, deterministic, minimal-sensor optimal placement. |

---

## 4. Algorithm Selection and Justification

### Comparison of Approaches

| Criterion | Brute Force Enumeration | Greedy Selection | Tree Dynamic Programming (Chosen) |
|-----------|-------------------------|------------------|-----------------------------------|
| **Strategy** | Test all $2^V$ subsets of vertices, filter valid independent sets, take max sum. | Sort sites by benefit descending (or pick leaves/highest degree) and greedily add non-adjacent sites. | Root tree, compute `dpSelected[u]` and `dpNotSelected[u]` bottom-up, reconstruct top-down. |
| **Optimality** | Optimal (checks everything) | **Not optimal** (fails on basic trees) | **Always optimal** |
| **Time Complexity** | $O(V \cdot 2^V)$ | $O(V \log V)$ | **$O(V + E) = O(V)$** |
| **Space Complexity** | $O(V)$ | $O(V)$ | **$O(V)$** |
| **Practical Limit** | Infeasible beyond $V \approx 25\text{–}30$ | Fast, but wrong answers | Easily handles $V = 10^5+$ in milliseconds |

### Why Greedy Selection Fails (Counterexample)

Consider a **Star Tree** with center Site `1` (`benefit = 10`) connected to four leaves `2, 3, 4, 5` with benefits `3, 4, 2, 5`:
- **Greedy by highest benefit:** Picks Site `1` (`10`) first, which blocks all four leaves (`2, 3, 4, 5`). Total benefit = **`10`**.
- **Optimal (Tree DP):** Skips Site `1` and selects all four leaves `{2, 3, 4, 5}`. Total benefit = `3 + 4 + 2 + 5` = **`14`**.

Similarly, consider a **3-node chain** `1 — 2 — 3` with benefits `6, 10, 6`:
- **Greedy:** Picks `2` (`10`), blocking `1` and `3`. Total = **`10`**.
- **Optimal (Tree DP):** Picks `{1, 3}`. Total = `6 + 6` = **`12`**.

### Why Tree DP Works Efficiently

1. **Optimal Substructure & Disjoint Subtrees:** Once a tree is rooted at vertex `1`, removing any node $u$ splits its subtree into **disjoint** child subtrees $T_{v_1}, T_{v_2}, \dots, T_{v_k}$ that have no edges between one another.
2. **Complete State Summary:** A child subtree's optimal decision depends **only** on whether its parent $u$ is selected or not. Storing just two numbers per node (`dpSelected[u]` and `dpNotSelected[u]`) completely captures all information needed from the subtree.
3. **Linear Complexity:** Every node and edge is processed a constant number of times, reducing an exponential $O(2^V)$ search space to linear $O(V)$ time.
