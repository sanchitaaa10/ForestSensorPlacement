# Complexity Analysis — Forest Sensor Placement (Case Study No. 78)

**Algorithm:** Iterative Tree Dynamic Programming  
**Representation:** 1-based `ArrayList` Adjacency List  

---

## 1. Phase-by-Phase Time Complexity

Let $V$ be the number of sensor sites and $E$ be the number of tree edges. For any valid tree, $E = V - 1$.

| Phase | Method in `ForestSensorPlacement.java` | Operations Performed | Time Complexity |
|-------|----------------------------------------|----------------------|-----------------|
| **1. Building Adjacency List** | `readInput(Scanner)` | Reads $V$ benefits and $E$ edges; inserts each edge twice into `adjacencyList`; checks duplicates in $O(1)$ expected time via `HashSet`. Sorting neighbor lists takes $\sum_{u=1}^V d(u)\log d(u) \le O(V \log V)$ worst-case (or $O(V)$ without sorting; see note below). | $O(V + E)$ for insertion; $O(V \log V)$ if neighbor lists are sorted for deterministic output |
| **2. Validating the Graph** | `validateTree(TreeInput)` | Iterative DFS starts at root `1`, pushes/pops each vertex at most once, and inspects each undirected edge twice (once from each endpoint). | $O(V + E) = O(V)$ |
| **3. Rooting the Tree** | `rootTreeIterative(...)` | Iterative DFS visits every vertex once and checks each neighbor once to assign `parent[v]` and `children[u]`. | $O(V + E) = O(V)$ |
| **4. Computing DP States** | `solveTreeDP(TreeInput)` | Reverse iteration over `traversalOrder` visits each node $u$ once and iterates over its `children[u]`. Because $\sum_{u=1}^V |\text{children}[u]| = V - 1$, total inner-loop work is $V - 1$. | $O(V)$ |
| **5. Reconstructing Solution** | `reconstructSelection(...)` & `verifyNoAdjacentSelected(...)` | Forward iteration over `traversalOrder` touches each node and child once; verification scans $E = V - 1$ edges once. | $O(V + E) = O(V)$ |

> **Note on Neighbor Sorting:** Sorting `adjacencyList[i]` is purely for deterministic display order (`Site 1 -> [2, 3]`). On a star graph, sorting one list of size $V - 1$ takes $O(V \log V)$, whereas on bounded-degree trees it takes $O(V)$. The core Tree DP algorithm (`validateTree`, `rootTreeIterative`, DP computation, and `reconstructSelection`) runs in strict **$O(V + E) = O(V)$** time without requiring sorted neighbors.

### Why Every Node and Edge Is Processed a Constant Number of Times

In Tree DP:
- Every vertex $u \in V$ enters the DFS stack **at most once**, appears in `traversalOrder` **exactly once**, is evaluated in the bottom-up DP loop **exactly once**, and is inspected in reconstruction **exactly once**.
- Every edge $(u, v) \in E$ has exactly two directed adjacency entries (`u -> v` and `v -> u`), so across the entire graph, the sum of vertex degrees is $\sum_{u \in V} \deg(u) = 2|E| = 2(V - 1)$.

Hence, the total algorithmic time is:

$$T(V, E) = O(V + E) = O(V + (V - 1)) = O(V)$$

---

## 2. Space Complexity Analysis

| Data Structure | Purpose | Memory Usage |
|----------------|---------|--------------|
| `adjacencyList` | Stores $2E = 2(V - 1)$ neighbor references across $V$ lists | $O(V + E) = O(V)$ |
| `edges` | Stores $E = V - 1$ edge pairs for verification | $O(V)$ |
| `benefit`, `dpSelected`, `dpNotSelected` | Three `long[]` arrays of size $V + 1$ | $O(V)$ |
| `parent`, `visited`, `isSelected`, `blockedByParent` | `int[]` / `boolean[]` arrays of size $V + 1$ | $O(V)$ |
| `children` | Directed child lists totaling $V - 1$ entries | $O(V)$ |
| `traversalOrder` & `ArrayDeque` stack | Stores up to $V$ node IDs (on heap, not JVM call stack) | $O(V)$ |

**Total Space Complexity:** **$O(V)$** (linear in the number of sites).  
Because `ArrayDeque` is allocated on the heap, even a skewed chain tree of $V = 100{,}000$ nodes will not trigger a `StackOverflowError`.

---

## 3. Comparison: Tree DP vs. Brute Force Enumeration & Adjacency Matrix

| Aspect | Tree DP (Adjacency List) | Brute Force Enumeration | Tree DP (Adjacency Matrix) |
|--------|--------------------------|-------------------------|----------------------------|
| **Time Complexity** | **$O(V)$** | $O(V \cdot 2^V)$ | $O(V^2)$ |
| **Space Complexity** | **$O(V)$** | $O(V)$ | $O(V^2)$ |
| **$V = 10$** | ~10 operations | ~10,240 operations | ~100 cells |
| **$V = 30$** | ~30 operations | $> 3 \times 10^{10}$ operations (minutes) | ~900 cells |
| **$V = 10{,}000$** | ~10,000 operations (< 5 ms) | $2^{10000}$ (physically impossible) | $10^8$ cells (~100–400 MB wasted) |

### Practical Advantage of Tree DP
1. **Exponential-to-Linear Speedup:** Brute force checks every subset $S \subseteq V$ ($2^V$ subsets), verifying edge non-adjacency for each. Tree DP eliminates redundant subproblem recomputation by reusing optimal subtree states, turning $O(2^V)$ into $O(V)$.
2. **Adjacency List vs. Adjacency Matrix:** A tree is a sparse graph ($E = V - 1$). An adjacency matrix requires $O(V^2)$ memory and $O(V^2)$ time just to scan neighbors, whereas an `ArrayList` adjacency list stores only the $2(V - 1)$ actual edges in $O(V)$ memory and $O(V)$ traversal time.
