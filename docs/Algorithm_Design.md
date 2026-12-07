# Algorithm Design, Dry Run, Proof & Viva Guide — Forest Sensor Placement

**Case Study No. 78** | **CO2: Tree Dynamic Programming**

---

## 1. Tree DP Mathematical Formulation

Root the undirected tree $T = (V, E)$ at vertex `1`. For any node $u \in V$, let $T_u$ denote the subtree rooted at $u$, and let $C(u)$ denote the set of direct children of $u$.

We define two DP states for every vertex $u$:

### State 1: `dpSelected[u]`
**Definition:** Maximum total monitoring benefit achievable within subtree $T_u$ **when site $u$ IS selected**.

$$\text{dpSelected}[u] = \text{benefit}[u] + \sum_{v \in C(u)} \text{dpNotSelected}[v]$$

**Plain-Language Meaning:**  
If we place a sensor at site $u$, we earn `benefit[u]`. Because no two adjacent sites can both have sensors, **every direct child $v$ of $u$ is forbidden from being selected**. Thus, each child subtree $T_v$ contributes its best *unselected* score, `dpNotSelected[v]`.

### State 2: `dpNotSelected[u]`
**Definition:** Maximum total monitoring benefit achievable within subtree $T_u$ **when site $u$ is NOT selected**.

$$\text{dpNotSelected}[u] = \sum_{v \in C(u)} \max\big(\text{dpSelected}[v],\; \text{dpNotSelected}[v]\big)$$

**Plain-Language Meaning:**  
If we skip site $u$, we earn `0` from $u$, and we impose **no restriction** on any child $v$. Each child $v$ is free to either hold a sensor (`dpSelected[v]`) or not (`dpNotSelected[v]`), so we take whichever yields the higher benefit in $T_v$.

### Base Case (Leaf Nodes)
For any leaf node $u$, $C(u) = \emptyset$ (zero children). An empty sum evaluates to `0`, giving:
- $\text{dpSelected}[u] = \text{benefit}[u] + 0 = \text{benefit}[u]$
- $\text{dpNotSelected}[u] = 0$

### Global Optimal Answer
At the root (`1`), the maximum achievable benefit across the entire tree is:

$$\text{MaxBenefit} = \max\big(\text{dpSelected}[1],\; \text{dpNotSelected}[1]\big)$$

### Why Two States Are Sufficient
When solving subtree $T_u$, the only edge connecting $T_u$ to the rest of the tree above $u$ is the single edge $(u, \text{parent}[u])$. Whether ancestors outside $T_u$ can be selected depends **only** on whether $u$ itself is chosen (`dpSelected[u]` vs. `dpNotSelected[u]`). Grandchildren and deeper descendants inside $T_u$ have no edges to $\text{parent}[u]$ because a tree has no cycles. Therefore, two states per node completely summarize the subtree.

---

## 2. Manual Dry Run (3-Node Chain Example)

### Problem Instance
- **Number of nodes:** $V = 3$
- **Site benefits:** Node `1` = `5`, Node `2` = `4`, Node `3` = `6`
- **Edges:** `1 — 2`, `2 — 3`
- **Root:** Node `1`

### Step 1: Rooted Tree Structure & Traversal Order
Rooting at Node `1`:
- `1` (root, `parent = 0`) $\rightarrow$ child `2`
- `2` (`parent = 1`) $\rightarrow$ child `3`
- `3` (`parent = 2`) $\rightarrow$ leaf (`children = []`)

Pre-order `traversalOrder` = `[1, 2, 3]`.  
Reverse order for bottom-up DP = `[3, 2, 1]`.

### Step 2: Leaf-Node Base Case & DP Calculation for Node 3
Node `3` has no children (`children[3] = []`):
- $\text{dpSelected}[3] = \text{benefit}[3] + 0 = 6$
- $\text{dpNotSelected}[3] = 0$

### Step 3: DP Calculation for Node 2
Node `2` has one child (`3`):
- $\text{dpSelected}[2] = \text{benefit}[2] + \text{dpNotSelected}[3] = 4 + 0 = 4$
- $\text{dpNotSelected}[2] = \max(\text{dpSelected}[3],\; \text{dpNotSelected}[3]) = \max(6,\; 0) = 6$

### Step 4: DP Calculation for Node 1 (Root)
Node `1` has one child (`2`):
- $\text{dpSelected}[1] = \text{benefit}[1] + \text{dpNotSelected}[2] = 5 + 6 = 11$
- $\text{dpNotSelected}[1] = \max(\text{dpSelected}[2],\; \text{dpNotSelected}[2]) = \max(4,\; 6) = 6$

### Step 5: Complete DP State Table

| Node | Selected DP (`dpSelected[u]`) | Not Selected DP (`dpNotSelected[u]`) |
|------|-------------------------------|--------------------------------------|
| 3 (leaf) | 6 | 0 |
| 2 | 4 | 6 |
| 1 (root) | 11 | 6 |

### Step 6: Final Comparison of Root States
$$\max(\text{dpSelected}[1],\; \text{dpNotSelected}[1]) = \max(11,\; 6) = 11$$

### Step 7: Top-Down Reconstruction of Selected Nodes
Process in forward `traversalOrder` = `[1, 2, 3]`:
1. **Node 1:** Not blocked by parent, and `dpSelected[1] (11) > dpNotSelected[1] (6)` $\implies$ **Select Node 1**. Mark child `2` as `blockedByParent[2] = true`.
2. **Node 2:** `blockedByParent[2]` is `true` $\implies$ **Do NOT select Node 2**. (Child `3` remains unblocked.)
3. **Node 3:** Not blocked by parent, and `dpSelected[3] (6) > dpNotSelected[3] (0)` $\implies$ **Select Node 3**.

### Step 8: Final Maximum Benefit & Conflict Explanation
- **Selected sites:** `{1, 3}`
- **Maximum benefit:** `5 + 6 = 11`
- **Why Node 2 cannot be selected with Nodes 1 and 3:** Edge `(1, 2)` makes Node `2` adjacent to Node `1`, and edge `(2, 3)` makes Node `2` adjacent to Node `3`. Selecting Node `2` alongside either `1` or `3` violates the non-adjacency rule. Choosing `{2}` alone gives `4`, whereas `{1, 3}` gives `11`.

---

## 3. Formal Correctness Proof (Structural Induction)

**Claim:** For every vertex $u \in V$:
1. $\text{dpSelected}[u]$ equals the maximum weight of an independent set in subtree $T_u$ that **includes** $u$.
2. $\text{dpNotSelected}[u]$ equals the maximum weight of an independent set in subtree $T_u$ that **excludes** $u$.

### Proof by Structural Induction on the Height of $T_u$

1. **Base Case (Leaf Node, height $0$):**  
   If $u$ is a leaf, $T_u = \{u\}$ has no edges. There are only two subsets of $\{u\}$:
   - Including $u$: $\{u\}$ is independent with weight $\text{benefit}[u] = \text{dpSelected}[u]$.
   - Excluding $u$: $\emptyset$ is independent with weight $0 = \text{dpNotSelected}[u]$.  
   Thus, the claim holds for all leaves.

2. **Inductive Hypothesis:**  
   Assume the claim holds for every direct child $v \in C(u)$ of an internal node $u$: $\text{dpSelected}[v]$ and $\text{dpNotSelected}[v]$ are the exact optimal independent-set weights in $T_v$ when $v$ is included and excluded, respectively.

3. **Inductive Step (Internal Node $u$):**  
   Because $T$ is a tree, the subtrees $\{T_v : v \in C(u)\}$ are pairwise vertex-disjoint and have **no edges between them**. Any edge in $T_u$ incident to $u$ connects $u$ only to a direct child $v \in C(u)$.
   - **Case A ($u$ is selected):** To remain an independent set in $T_u$, no child $v \in C(u)$ may be selected. For each $v$, we may independently pick any valid independent set in $T_v$ excluding $v$. By the inductive hypothesis, the maximum weight in $T_v$ excluding $v$ is $\text{dpNotSelected}[v]$. Summing over all $v \in C(u)$ plus $\text{benefit}[u]$ gives $\text{dpSelected}[u]$.
   - **Case B ($u$ is not selected):** There is no adjacency constraint between $u$ and its children $v \in C(u)$. Hence, in each disjoint subtree $T_v$, we may choose the best valid independent set (either including $v$ or excluding $v$). By the inductive hypothesis, this maximum for $T_v$ is $\max(\text{dpSelected}[v], \text{dpNotSelected}[v])$. Summing over all $v \in C(u)$ gives $\text{dpNotSelected}[u]$.

4. **Root Conclusion:**  
   At root $r = 1$, $T_r = T$ is the entire tree. Every independent set $S \subseteq V$ either contains $r$ or does not contain $r$. Therefore, the global maximum weight independent set has weight $\max(\text{dpSelected}[r], \text{dpNotSelected}[r])$.

5. **Reconstruction Validity:**  
   During top-down reconstruction:
   - Whenever a node $u$ is selected, its children $v \in C(u)$ are marked `blockedByParent[v] = true` and cannot be selected. Since every edge in a rooted tree connects a parent to a child, no two adjacent vertices can ever both be selected.
   - Whenever $u$ is selected, it achieves `dpSelected[u]`, and its children are forced into their `dpNotSelected[v]` branch. Whenever $u$ is skipped, each child $v$ takes `selected` iff `dpSelected[v] > dpNotSelected[v]`, achieving `max(dpSelected[v], dpNotSelected[v])`. By induction top-down, the sum of weights of the reconstructed set equals $\max(\text{dpSelected}[r], \text{dpNotSelected}[r])$. $\blacksquare$

---

## 4. Advanced-Level Explanation (Viva & Design Deep Dive)

1. **Difference between Tree DP and ordinary Dynamic Programming:**  
   Ordinary DP typically operates over linear arrays or grids indexed by integer positions $(i, j)$ in a fixed loop order. Tree DP operates over a hierarchical acyclic graph where subproblems are subtrees $T_u$, transitions aggregate results across variable-degree children $v \in C(u)$, and evaluation order must follow bottom-up topological dependency (children before parents).
2. **Difference between DFS and BFS:**  
   DFS explores deeply along a branch before backtracking (using a stack/recursion) and naturally produces pre-order/post-order subtree sequences. BFS explores level by level (using a queue) by shortest hop distance from the root. Notice that **either** BFS level-order in reverse or DFS pre-order in reverse puts every child after its parent! Our code uses iterative DFS (`ArrayDeque` stack) for both validation and rooting.
3. **Why reverse traversal order is used:**  
   In forward pre-order DFS (`traversalOrder`), every parent $u$ is appended when popped, *before* its children $v$ are popped. Reversing `traversalOrder` guarantees every child $v$ is evaluated **before** its parent $u$ — mimicking post-order DP without recursion.
4. **Why two states are necessary:**  
   One state per node (`dp[u]` = best in $T_u$) is insufficient because when computing `dp[parent]`, we need to know whether the optimal solution in $T_u$ used node $u$ or not; if it used $u$, we cannot select `parent`. Two states (`dpSelected[u]`, `dpNotSelected[u]`) break this dependency cleanly.
5. **Why greedy algorithms can fail:**  
   A greedy rule makes an irreversible local choice (e.g., picking the highest-weight vertex). Picking one high-weight node can block multiple neighbors whose combined weight exceeds the single node (as shown in Test Case 2, the Star Tree: center `10` vs. four leaves `3+4+2+5 = 14`).
6. **Why adjacency lists are preferred over adjacency matrices:**  
   A tree has $E = V - 1$ edges. An adjacency matrix uses $\Theta(V^2)$ space and $\Theta(V^2)$ neighbor-scan time (wasting >99% zeros for large $V$). An `ArrayList` adjacency list uses $\Theta(V + E) = \Theta(V)$ space and $\Theta(V)$ traversal time.
7. **How reconstruction works:**  
   Reconstruction walks top-down in forward `traversalOrder`. A boolean flag `blockedByParent[v]` enforces the parent-selected constraint. If `u` is unblocked and `dpSelected[u] > dpNotSelected[u]`, `u` is added to the solution and all its children are blocked.
8. **What happens when two DP states have equal values:**  
   Because we check strict inequality `dpSelected[u] > dpNotSelected[u]`, an equality `dpSelected[u] == dpNotSelected[u]` chooses **not** to select `u`. This deterministic tie-breaking achieves the exact same maximum benefit while deploying fewer sensors (see Test Case 6).
9. **How the implementation handles large trees:**  
   - Uses an **iterative** `ArrayDeque` stack instead of JVM call-stack recursion, avoiding `StackOverflowError` on skewed trees with depth $10^5+$.
   - Uses 64-bit `long` for benefits and DP sums to prevent 32-bit `int` overflow.
   - Runs in $O(V)$ memory and $O(V)$ core DP time.
10. **What would change if the graph were not a tree:**  
    If the graph contained cycles, child subtrees would no longer be disjoint — removing $u$ would not separate the rest of the graph, and a node could have multiple paths to the root. General-graph Maximum Weight Independent Set is **NP-hard**, meaning no known polynomial-time algorithm exists (unlike $O(V)$ on trees).

---

## 5. Viva Preparation (26 Questions & Detailed Answers)

### Fundamentals & Modeling (Q1–Q10)

**Q1. What is a tree in graph theory?**  
A tree is a connected, undirected, acyclic graph. A tree with $V$ vertices always has exactly $V - 1$ edges, and there is a unique simple path between any pair of vertices.

**Q2. What is an Independent Set?**  
An independent set of a graph $G = (V, E)$ is a subset of vertices $S \subseteq V$ such that no two vertices in $S$ are connected by an edge in $E$.

**Q3. What is the Maximum Weight Independent Set (MWIS) problem?**  
Given vertex weights $w(u)$, MWIS seeks an independent set $S \subseteq V$ that maximizes $\sum_{u \in S} w(u)$.

**Q4. How does Forest Sensor Placement map to MWIS on a Tree?**  
Monitoring sites are vertices, site monitoring scores are vertex weights, adjacency links are tree edges, and prohibiting sensors on adjacent sites is the independent-set constraint.

**Q5. Why is the empty set $\emptyset$ considered a valid solution?**  
Because $\emptyset$ contains zero pairs of adjacent vertices, it trivially satisfies the non-adjacency condition with total benefit `0`. When all site benefits are negative, $\emptyset$ is optimal.

**Q6. What happens if we root the tree at a different vertex, say vertex `3` instead of vertex `1`?**  
The maximum benefit stays identical because the underlying undirected tree and independent-set constraint are unchanged. Individual node DP arrays (`dpSelected[u]`, `dpNotSelected[u]`) depend on the chosen root's orientation, while the global optimum at the chosen root remains the same.

**Q7. What are the two DP states and their recurrence relations?**  
$\text{dpSelected}[u] = \text{benefit}[u] + \sum_{v \in C(u)} \text{dpNotSelected}[v]$ and $\text{dpNotSelected}[u] = \sum_{v \in C(u)} \max(\text{dpSelected}[v], \text{dpNotSelected}[v])$.

**Q8. What is the base case of the Tree DP recurrence?**  
At a leaf node $u$ ($C(u) = \emptyset$), `dpSelected[u] = benefit[u]` and `dpNotSelected[u] = 0`.

**Q9. Why do we compute `dpSelected` and `dpNotSelected` bottom-up?**  
A parent's DP values depend on its children's DP values. Processing leaves first and working upward to the root ensures child states are already finalized when needed.

**Q10. How do we obtain the final maximum benefit once the DP table is filled?**  
It is $\max(\text{dpSelected}[\text{root}], \text{dpNotSelected}[\text{root}])$.

### Complexity, Greedy Comparison & Implementation Decisions (Q11–Q21)

**Q11. What is the time complexity of Tree DP for this problem?**  
$O(V + E)$, which simplifies to $O(V)$ because a tree has $E = V - 1$ edges.

**Q12. What is the space complexity and why?**  
$O(V)$, because the adjacency list stores $2(V - 1)$ entries and all state arrays (`parent`, `dpSelected`, `dpNotSelected`, `traversalOrder`, `isSelected`) are linear in $V$.

**Q13. Compare Tree DP against Brute Force enumeration.**  
Brute force checks all $2^V$ subsets in $O(V \cdot 2^V)$ time; Tree DP solves the problem optimally in $O(V)$ time by exploiting optimal substructure over disjoint subtrees.

**Q14. Why does a greedy strategy fail to solve this problem optimally?**  
Picking the highest-benefit node can block multiple adjacent neighbors whose sum of benefits is strictly greater (e.g., star graph center `10` vs. leaves `3, 4, 2, 5` summing to `14`).

**Q15. Why did you use `ArrayList` adjacency lists instead of a 2D adjacency matrix?**  
A 2D matrix takes $O(V^2)$ space and time, whereas an `ArrayList` adjacency list takes $O(V)$ space and time for sparse trees ($E = V - 1$).

**Q16. Why did you use `long` instead of `int` for benefit values and DP states?**  
Summing large site benefits (e.g., $10^9$ across many sites) overflows 32-bit `int` ($\approx 2.14 \times 10^9$). `long` provides 64-bit signed range up to $\approx 9.22 \times 10^{18}$.

**Q17. Why did you implement iterative DFS instead of recursive DFS?**  
Recursive DFS on a skewed chain tree of $V = 50{,}000$ nodes exhausts the JVM call stack and throws `StackOverflowError`. An iterative `ArrayDeque` uses heap memory and safely handles deep trees.

**Q18. How do you verify that the input is a valid tree?**  
We check `V >= 1`, `E == V - 1`, vertex IDs in `[1, V]`, no self-loops or duplicate edges, and then run iterative DFS from vertex `1` to verify both connectivity (`visitedCount == V`) and acyclicity (no visited neighbor other than `parent[u]`).

**Q19. How does top-down reconstruction work?**  
Traversing in forward `traversalOrder`, if node `u` is not blocked by a selected parent and `dpSelected[u] > dpNotSelected[u]`, we select `u` and block all children of `u`.

**Q20. How are ties handled when `dpSelected[u] == dpNotSelected[u]`?**  
Strict `>` prefers not selecting `u`, making reconstruction deterministic and preferring fewer sensors when total benefit is tied.

**Q21. What is the boundary case `V = 1`?**  
A single node has `0` edges. `dpSelected[1] = benefit[1]`, `dpNotSelected[1] = 0`. If `benefit[1] > 0`, site `1` is selected; otherwise `[]` is selected with benefit `0`.

### 5 Challenging Faculty Viva Questions (Q22–Q26)

**Q22. [Challenge] Suppose you check `E == V - 1` and verify no self-loops or duplicate edges. Is checking connectivity alone theoretically sufficient, or do you also need an explicit cycle check?**  
For a *simple* undirected graph (no self-loops, no parallel edges) with $|E| = V - 1$, graph theory proves that any two of the three properties (*connected*, *acyclic*, *exactly $V - 1$ edges*) imply the third. However, keeping an explicit `v != parent[u]` cycle check in `validateTree` is good defensive engineering: it immediately pinpoints the exact offending cycle edge `(u, v)` in the error message rather than only reporting a disconnected component.

**Q23. [Challenge] In your iterative DFS, why is pushing neighbors onto `ArrayDeque` in reverse sorted order not breaking correctness, and what does it achieve?**  
Because `ArrayDeque` is LIFO (Last-In, First-Out), pushing neighbors `[2, 3]` in reverse (`3` then `2`) ensures `2` is popped first, producing natural ascending pre-order traversal (`[1, 2, 3]`). Even without sorting or reversing, any valid DFS pre-order satisfies the invariant that every parent precedes its children, which is all bottom-up DP requires.

**Q24. [Challenge] Why could a naive bug happen during reconstruction if you wrote `if (dpSelected[u] >= dpNotSelected[u])` when `parent` was skipped, or forgot `blockedByParent`?**  
First, forgetting `blockedByParent` could select a child `v` whose `dpSelected[v] > dpNotSelected[v]` even though `u` was already selected (violating non-adjacency!). Second, using `>=` vs `>` changes tie-breaking: `>` strictly avoids selecting zero-gain nodes, whereas `>=` would unnecessarily place sensors that contribute `0` net benefit.

**Q25. [Challenge] Can this algorithm run on a forest (multiple disconnected trees), and how would you modify your code if disconnected components were allowed?**  
Yes! In a forest, connected components are independent. Removing the single-component restriction (dropping `E == V - 1` and `visitedCount == V` checks) and running the exact same Tree DP from an unvisited root in each connected component, then summing `max(dpSelected[root_i], dpNotSelected[root_i])` across components, solves MWIS on any forest in $O(V + E)$ time.

**Q26. [Challenge] Your `readInput` sorts each adjacency list. Does that change the worst-case asymptotic time complexity?**  
Great catch: sorting neighbor lists takes $\sum_{u=1}^V d(u)\log d(u)$. On a star graph where root `1` has degree $V - 1$, sorting takes $O(V \log V)$. All Tree DP phases themselves (`validateTree`, `rootTreeIterative`, bottom-up DP, and `reconstructSelection`) remain strictly $O(V)$. Removing `Collections.sort` makes the entire program strictly $O(V)$ end-to-end, while keeping it gives deterministic sorted output.
