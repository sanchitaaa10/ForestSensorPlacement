# Forest Sensor Placement — DSA III Case Study No. 78

**Course:** B.Tech Computer Science and Engineering — Semester V  
**Subject:** Data Structures and Algorithms III (CO2: Tree DP)  
**Language:** Java (Standard Library only, zero external dependencies)  

---

## 1. Problem Statement

A conservation team wants to maximize monitoring benefit while preventing sensors from being placed on adjacent sites in a forest tree-network. This project models the problem as a **Maximum Weight Independent Set (MWIS) on a Tree** and solves it optimally in linear time using **Iterative Tree Dynamic Programming (Tree DP)**.

---

## 2. Objectives

1. Accept the number of sensor sites, per-site monitoring benefits, and undirected tree edges.
2. Validate that the input forms a connected, acyclic tree ($V \ge 1$, $|E| = V - 1$).
3. Root the tree at site `1` using iterative Depth-First Search (DFS).
4. Compute `dpSelected[u]` and `dpNotSelected[u]` states bottom-up using 64-bit `long` arithmetic.
5. Reconstruct a valid, deterministic, non-adjacent set of selected sensor sites and verify non-adjacency.

---

## 3. Technologies & Algorithm Used

- **Language:** Java (tested on OpenJDK 21; compatible with Java 8+)
- **Data Structures:** `ArrayList<List<Integer>>` adjacency list, `ArrayDeque<Integer>` iterative stack, `long[]` DP tables, `HashSet<Long>` duplicate-edge detector
- **Algorithm:** Iterative Bottom-Up Tree Dynamic Programming + Top-Down Solution Reconstruction

---

## 4. Mathematical Formulation

Given a tree $T = (V, E)$ rooted at vertex `1` with site benefits $w(u) = \text{benefit}[u]$, let $C(u)$ denote the children of $u$:

$$\text{dpSelected}[u] = \text{benefit}[u] + \sum_{v \in C(u)} \text{dpNotSelected}[v]$$

$$\text{dpNotSelected}[u] = \sum_{v \in C(u)} \max\big(\text{dpSelected}[v],\; \text{dpNotSelected}[v]\big)$$

- **Base Case (Leaf $u$):** $\text{dpSelected}[u] = \text{benefit}[u]$, $\text{dpNotSelected}[u] = 0$.
- **Global Maximum Benefit:** $\max(\text{dpSelected}[1],\; \text{dpNotSelected}[1])$.
- **Tie-Breaking Rule:** When $\text{dpSelected}[u] = \text{dpNotSelected}[u]$, reconstruction prefers **not** selecting $u$.

---

## 5. Project Structure

```text
ForestSensorPlacement/
│
├── src/
│   └── ForestSensorPlacement.java       # Complete iterative Tree DP Java application
│
├── docs/
│   ├── Problem_Analysis.md              # Mathematical model, assumptions, algorithm comparison
│   ├── Algorithm_Design.md              # Formulation, dry run, correctness proof, viva Q&A
│   ├── Pseudocode.md                    # Language-independent pseudocode & explanations
│   ├── Complexity_Analysis.md           # Time/space analysis vs brute force & adj. matrix
│   └── Test_Report.md                   # Verified execution report (6 valid + 5 invalid tests)
│
├── diagrams/
│   ├── Tree_Representation.png          # Example balanced tree with DP states & selection
│   ├── Tree_DP_Flowchart.png            # End-to-end algorithm pipeline & error handling
│   └── DP_State_Representation.png      # Parent-child transition diagram for both DP states
│
├── test-cases/
│   └── test-cases.txt                   # Curated valid, boundary, and invalid test inputs
│
└── README.md                            # Project overview and usage instructions
```

---

## 6. Installation Requirements

- **Java Development Kit (JDK):** JDK 8 or higher (`javac` and `java` on `PATH`). Tested with OpenJDK `21.0.13.1` on macOS.
- No external JARs, Maven/Gradle dependencies, or third-party libraries are required.

---

## 7. Compilation & Execution Instructions (macOS Terminal)

Navigate into the `ForestSensorPlacement` directory and run:

```bash
mkdir -p out
javac -d out src/ForestSensorPlacement.java
java -cp out ForestSensorPlacement
```

To run interactively or via piped input:

```bash
printf "3\n5 4 6\n2\n1 2\n2 3\n" | java -cp out ForestSensorPlacement
```

---

## 8. Sample Input & Output

### Sample Input (3-Node Chain)
```text
3
5 4 6
2
1 2
2 3
```

### Sample Output (Verified)
```text
=================================================================
   DSA III - Case Study No. 78: Forest Sensor Placement
   Algorithm: Iterative Tree Dynamic Programming (MWIS on Tree)
=================================================================

-----------------------------------------------------------------
PROJECT OUTPUT SUMMARY
-----------------------------------------------------------------
Project Title          : Forest Sensor Placement (Case Study No. 78)
Number of Sensor Sites : 3
Root Node              : 1

Input Tree Representation (Adjacency List):
  Site 1 -> [2]
  Site 2 -> [1, 3]
  Site 3 -> [2]

Rooted Tree Structure (Parent -> Children):
  Site 1 (parent=0) -> children=[2]
  Site 2 (parent=1) -> children=[3]
  Site 3 (parent=2) -> children=[]

Site Benefits and Tree DP State Table:
  Site     | Benefit      | dpSelected[u]   | dpNotSelected[u] | Selected? 
  ---------+--------------+-----------------+------------------+-----------
  1        | 5            | 11              | 6                | YES       
  2        | 4            | 4               | 6                | NO        
  3        | 6            | 6               | 0                | YES       

Optimal Sensor Placement Result:
  Selected Sensor Sites : [1, 3]
  Maximum Benefit       : 11
  Non-Adjacency Check   : PASSED (Confirmed: no two selected sites are adjacent)
=================================================================
```

---

## 9. Complexity Analysis Summary

- **Time Complexity:** $O(V + E) = O(V)$ for tree validation, rooting, bottom-up DP, and reconstruction (since $E = V - 1$ for a tree). Optional neighbor sorting for deterministic printing takes $O(V \log V)$ worst-case on star graphs.
- **Space Complexity:** $O(V)$ using `ArrayList` adjacency lists and heap-based `ArrayDeque` (immune to recursion stack overflow on deep trees).
- **Comparison:** Brute force requires $O(V \cdot 2^V)$ time; greedy fails on star and chain counterexamples. See [Complexity_Analysis.md](docs/Complexity_Analysis.md).

---

## 10. Test Cases Summary

Six valid/boundary test cases (`TC-01` through `TC-06`) and five invalid-input validation tests (`INV-01` through `INV-05`) are documented and verified in [Test_Report.md](docs/Test_Report.md) and stored in [test-cases.txt](test-cases/test-cases.txt).

---

## 11. Visual Diagrams

- **Tree Representation:** [diagrams/Tree_Representation.png](diagrams/Tree_Representation.png)
- **Algorithm Flowchart:** [diagrams/Tree_DP_Flowchart.png](diagrams/Tree_DP_Flowchart.png)
- **DP State Transitions:** [diagrams/DP_State_Representation.png](diagrams/DP_State_Representation.png)

---

## 12. Key Learning Outcomes

1. Modeling real-world resource placement constraints as **Maximum Weight Independent Set (MWIS)** on trees.
2. Designing two-state bottom-up Tree DP recurrences (`dpSelected` and `dpNotSelected`) and proving optimality via structural induction.
3. Implementing stack-safe **iterative DFS** rooting and deterministic **top-down reconstruction** in Java.
4. Enforcing graph invariants (connectivity, acyclicity, valid vertex bounds, edge counts) and 64-bit integer safety.
