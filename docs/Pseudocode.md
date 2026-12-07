# Language-Independent Pseudocode — Forest Sensor Placement

This document presents clean, academic, language-independent pseudocode for each phase of the Tree Dynamic Programming solution, matching the iterative Java implementation in `src/ForestSensorPlacement.java`.

---

## 1. Tree Construction & Input Validation

```text
ALGORITHM BuildAndValidateTree()
INPUT:  Standard input stream
OUTPUT: Validated number of sites V, benefit[1..V], adjacencyList[1..V], edges

1.  READ V
2.  IF V < 1 THEN
        ERROR "Invalid number of sensor sites"
3.  FOR i ← 1 TO V DO
        READ benefit[i]
4.  READ E
5.  IF E ≠ V - 1 THEN
        ERROR "Incorrect edge count; expected V - 1"

6.  Initialize adjacencyList[1..V] as empty lists
7.  Initialize seenEdges as empty set
8.  FOR k ← 1 TO E DO
        READ u, v
        IF u < 1 OR u > V OR v < 1 OR v > V THEN
            ERROR "Invalid vertex number"
        IF u = v THEN
            ERROR "Self-loop detected (cycle)"
        pair ← (min(u, v), max(u, v))
        IF pair ∈ seenEdges THEN
            ERROR "Duplicate edge detected (cycle)"
        ADD pair TO seenEdges
        APPEND v TO adjacencyList[u]
        APPEND u TO adjacencyList[v]
        APPEND (u, v) TO edges

9.  FOR i ← 1 TO V DO
        SORT adjacencyList[i] in ascending order

    // Iterative DFS to verify connectivity and acyclicity
10. Initialize visited[1..V] ← FALSE, parent[1..V] ← 0
11. Initialize stack ← empty stack
12. visited[1] ← TRUE
13. PUSH 1 ONTO stack
14. visitedCount ← 0

15. WHILE stack IS NOT EMPTY DO
        u ← POP(stack)
        visitedCount ← visitedCount + 1
        FOR EACH v IN adjacencyList[u] DO
            IF NOT visited[v] THEN
                visited[v] ← TRUE
                parent[v] ← u
                PUSH v ONTO stack
            ELSE IF v ≠ parent[u] THEN
                ERROR "Cycle detected in graph"

16. IF visitedCount ≠ V THEN
        ERROR "Graph is disconnected"

17. RETURN (V, benefit, adjacencyList, edges)
```

### Step-by-Step Explanation
- **Steps 1–5:** Enforce valid site count ($V \ge 1$) and the fundamental tree edge identity ($|E| = V - 1$).
- **Steps 6–9:** Construct an undirected adjacency list while rejecting out-of-range vertex IDs, self-loops, and parallel edges. Sorting each adjacency list guarantees deterministic traversal.
- **Steps 10–16:** Run an iterative DFS from root `1`. Any already-visited neighbor other than `parent[u]` indicates a cycle; fewer than $V$ visited vertices indicates a disconnected graph.

---

## 2. Rooting the Tree (Iterative Pre-Order Traversal)

```text
ALGORITHM RootTreeIterative(adjacencyList, V, root = 1)
INPUT:  adjacencyList[1..V], V, root
OUTPUT: parent[1..V], children[1..V], traversalOrder

1.  Initialize parent[1..V] ← 0
2.  Initialize children[1..V] as empty lists
3.  Initialize traversalOrder as empty list
4.  Initialize stack ← empty stack
5.  PUSH root ONTO stack

6.  WHILE stack IS NOT EMPTY DO
        u ← POP(stack)
        APPEND u TO traversalOrder

        FOR EACH v IN adjacencyList[u] DO
            IF v ≠ parent[u] THEN
                parent[v] ← u
                APPEND v TO children[u]

        FOR i ← LENGTH(adjacencyList[u]) - 1 DOWNTO 0 DO
            v ← adjacencyList[u][i]
            IF v ≠ parent[u] THEN
                PUSH v ONTO stack

7.  RETURN (parent, children, traversalOrder)
```

### Step-by-Step Explanation
- Converts the undirected adjacency list into a directed rooted hierarchy (`parent` and `children` pointers) without recursion.
- Pushing neighbors in reverse sorted order ensures the explicit stack pops smaller-numbered children first.
- Every parent node is guaranteed to appear **before** all of its descendants in `traversalOrder`.

---

## 3. Bottom-Up Tree DP State Calculation

```text
ALGORITHM ComputeTreeDP(V, benefit, children, traversalOrder)
INPUT:  V, benefit[1..V], children[1..V], traversalOrder
OUTPUT: dpSelected[1..V], dpNotSelected[1..V]

1.  Initialize dpSelected[1..V] ← 0
2.  Initialize dpNotSelected[1..V] ← 0

    // Reverse traversalOrder processes every child before its parent
3.  FOR idx ← LENGTH(traversalOrder) - 1 DOWNTO 0 DO
        u ← traversalOrder[idx]
        selectedSum ← benefit[u]
        notSelectedSum ← 0

        FOR EACH v IN children[u] DO
            selectedSum ← selectedSum + dpNotSelected[v]
            notSelectedSum ← notSelectedSum + MAX(dpSelected[v], dpNotSelected[v])

        dpSelected[u] ← selectedSum
        dpNotSelected[u] ← notSelectedSum

4.  RETURN (dpSelected, dpNotSelected)
```

### Step-by-Step Explanation
- Iterates backward through `traversalOrder` so leaf nodes are evaluated first, followed by their parents, all the way up to `root = 1`.
- For leaf nodes (`children[u]` is empty), the inner loop does zero iterations, establishing the base case `dpSelected[leaf] = benefit[leaf]` and `dpNotSelected[leaf] = 0`.
- For internal nodes, selecting `u` forces `dpNotSelected[v]` on every child `v`, whereas skipping `u` accumulates the best of both states from each child `v`.

---

## 4. Top-Down Reconstruction of Selected Sites

```text
ALGORITHM ReconstructSelection(V, children, traversalOrder, dpSelected, dpNotSelected)
INPUT:  V, children[1..V], traversalOrder, dpSelected[1..V], dpNotSelected[1..V]
OUTPUT: isSelected[1..V], selectedSites

1.  Initialize isSelected[1..V] ← FALSE
2.  Initialize blockedByParent[1..V] ← FALSE
3.  Initialize selectedSites as empty list

    // Forward traversalOrder processes every parent before its children
4.  FOR EACH u IN traversalOrder DO
        IF (NOT blockedByParent[u]) AND (dpSelected[u] > dpNotSelected[u]) THEN
            isSelected[u] ← TRUE
            FOR EACH v IN children[u] DO
                blockedByParent[v] ← TRUE
        ELSE
            isSelected[u] ← FALSE

5.  FOR i ← 1 TO V DO
        IF isSelected[i] THEN
            APPEND i TO selectedSites

6.  RETURN (isSelected, selectedSites)
```

### Step-by-Step Explanation
- Processes nodes in forward `traversalOrder` (top-down from root to leaves).
- If `u`'s parent was selected (`blockedByParent[u] = TRUE`), `u` must be skipped to maintain independence.
- Otherwise, `u` is selected if and only if `dpSelected[u] > dpNotSelected[u]`. Using strict inequality (`>`) implements deterministic tie-breaking: whenever both states give equal benefit, the algorithm prefers not selecting `u`.

---

## 5. Final Maximum Benefit Calculation & Verification

```text
ALGORITHM FinalizeResult(dpSelected, dpNotSelected, edges, isSelected, root = 1)
INPUT:  dpSelected, dpNotSelected, edges, isSelected, root
OUTPUT: maxBenefit, isValidIndependentSet

1.  maxBenefit ← MAX(dpSelected[root], dpNotSelected[root])
2.  isValidIndependentSet ← TRUE

3.  FOR EACH (u, v) IN edges DO
        IF isSelected[u] AND isSelected[v] THEN
            isValidIndependentSet ← FALSE
            BREAK

4.  RETURN (maxBenefit, isValidIndependentSet)
```

### Step-by-Step Explanation
- The global optimum for the entire forest is the larger of the two root states: $\max(\text{dpSelected}[1], \text{dpNotSelected}[1])$.
- An explicit $O(E)$ verification pass confirms that no edge connects two selected sites.
