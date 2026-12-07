# Test Report — Forest Sensor Placement (Case Study No. 78)

**Test Environment:** OpenJDK `21.0.13.1` (`javac 21.0.13.1`) on macOS (`arm64`)  
**Source Tested:** `src/ForestSensorPlacement.java`  
**Note on Verification:** All *Expected Outputs* below are derived mathematically from the Tree DP equations; all *Actual Outputs* were directly observed by compiling and running `ForestSensorPlacement` against each test input.

---

## Summary Matrix

| Test ID | Category | Description | Expected Max Benefit / Outcome | Actual Observed Outcome | Status |
|---------|----------|-------------|--------------------------------|-------------------------|--------|
| `TC-01` | Normal | 3-node chain tree (Dry Run example) | Sites `[1, 3]`, Benefit `11` | Sites `[1, 3]`, Benefit `11`, Check PASSED | **PASS** |
| `TC-02` | Normal / Greedy Counterexample | 5-node star-shaped tree | Sites `[2, 3, 4, 5]`, Benefit `14` | Sites `[2, 3, 4, 5]`, Benefit `14`, Check PASSED | **PASS** |
| `TC-03` | Boundary | Single-node tree (`V = 1`, `E = 0`) | Sites `[1]`, Benefit `42` | Sites `[1]`, Benefit `42`, Check PASSED | **PASS** |
| `TC-04` | Normal | Balanced 3-level tree (`V = 7`) | Sites `[1, 4, 5, 6, 7]`, Benefit `42` | Sites `[1, 4, 5, 6, 7]`, Benefit `42`, Check PASSED | **PASS** |
| `TC-05` | Boundary / Negative | All-negative benefits (`V = 4`) | Sites `[]`, Benefit `0` | Sites `[]`, Benefit `0`, Check PASSED | **PASS** |
| `TC-06` | Boundary / Tie-Break & `long` | Equal DP states & 64-bit `10^10` weights | Sites `[2]`, Benefit `10000000000` | Sites `[2]`, Benefit `10000000000`, Check PASSED | **PASS** |
| `INV-01` | Invalid Input | Out-of-range vertex number (`5`) | Validation error, Exit code `1` | `[VALIDATION ERROR] Invalid vertex number in edge (2, 5)...`, Exit `1` | **PASS** |
| `INV-02` | Invalid Input | Incorrect edge count (`E = 2` for `V = 4`) | Validation error, Exit code `1` | `[VALIDATION ERROR] Incorrect edge count (2)...`, Exit `1` | **PASS** |
| `INV-03` | Invalid Input | Disconnected graph (site `1` isolated) | Validation error, Exit code `1` | `[VALIDATION ERROR] Graph is disconnected... Unreachable site(s): [2, 3, 4]`, Exit `1` | **PASS** |
| `INV-04` | Invalid Input | Cycle in graph (`1-2-3-1`) | Validation error, Exit code `1` | `[VALIDATION ERROR] Cycle detected in graph involving edge (3, 2)...`, Exit `1` | **PASS** |
| `INV-05` | Invalid Input | Invalid number of nodes (`V = 0`) | Validation error, Exit code `1` | `[VALIDATION ERROR] Invalid number of sensor sites (0)...`, Exit `1` | **PASS** |

---

## Detailed Valid Test Cases

### Test Case 1 (`TC-01`): Normal Case — Simple Chain Tree (Manual Dry Run)
- **Objective:** Verify core Tree DP calculation and reconstruction on a 3-site chain matching the manual dry run.
- **Input:**
  ```text
  3
  5 4 6
  2
  1 2
  2 3
  ```
- **Expected Output (Mathematical Verification):**
  - `dpSelected`: `[1: 11, 2: 4, 3: 6]`
  - `dpNotSelected`: `[1: 6, 2: 6, 3: 0]`
  - Selected Sites: `[1, 3]`
  - Maximum Benefit: `11`
- **Actual Output (Observed from `java -cp out ForestSensorPlacement`):**
  ```text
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
  ```
- **Status:** **PASS**
- **Explanation:** Selecting `{1, 3}` gives `5 + 6 = 11`, beating `{2}` (`4`). Sites `1` and `3` are non-adjacent.

---

### Test Case 2 (`TC-02`): Star-Shaped Tree (Greedy Counterexample)
- **Objective:** Verify that Tree DP skips a high-weight hub when the combined leaf weights exceed the hub weight.
- **Input:**
  ```text
  5
  10 3 4 2 5
  4
  1 2
  1 3
  1 4
  1 5
  ```
- **Expected Output (Mathematical Verification):**
  - `dpSelected[1] = 10`, `dpNotSelected[1] = 3 + 4 + 2 + 5 = 14`
  - Selected Sites: `[2, 3, 4, 5]`
  - Maximum Benefit: `14`
- **Actual Output (Observed):**
  ```text
  Site Benefits and Tree DP State Table:
    Site     | Benefit      | dpSelected[u]   | dpNotSelected[u] | Selected? 
    ---------+--------------+-----------------+------------------+-----------
    1        | 10           | 10              | 14               | NO        
    2        | 3            | 3               | 0                | YES       
    3        | 4            | 4               | 0                | YES       
    4        | 2            | 2               | 0                | YES       
    5        | 5            | 5               | 0                | YES       

  Optimal Sensor Placement Result:
    Selected Sensor Sites : [2, 3, 4, 5]
    Maximum Benefit       : 14
    Non-Adjacency Check   : PASSED (Confirmed: no two selected sites are adjacent)
  ```
- **Status:** **PASS**
- **Explanation:** A greedy algorithm picking site `1` (`10`) gets trapped at `10`, whereas Tree DP correctly skips `1` and picks all four leaves for `14`.

---

### Test Case 3 (`TC-03`): Boundary Case — Single Node Tree
- **Objective:** Verify handling of the minimal valid tree ($V = 1, E = 0$).
- **Input:**
  ```text
  1
  42
  0
  ```
- **Expected Output (Mathematical Verification):**
  - `dpSelected[1] = 42`, `dpNotSelected[1] = 0`
  - Selected Sites: `[1]`, Maximum Benefit: `42`
- **Actual Output (Observed):**
  ```text
  Site Benefits and Tree DP State Table:
    Site     | Benefit      | dpSelected[u]   | dpNotSelected[u] | Selected? 
    ---------+--------------+-----------------+------------------+-----------
    1        | 42           | 42              | 0                | YES       

  Optimal Sensor Placement Result:
    Selected Sensor Sites : [1]
    Maximum Benefit       : 42
    Non-Adjacency Check   : PASSED (Confirmed: no two selected sites are adjacent)
  ```
- **Status:** **PASS**
- **Explanation:** Zero edges are accepted for $V = 1$; root `1` is immediately selected.

---

### Test Case 4 (`TC-04`): Balanced Multi-Level Tree
- **Objective:** Verify multi-level bottom-up aggregation and alternating-level/mixed selection.
- **Input:**
  ```text
  7
  10 20 15 5 8 12 7
  6
  1 2
  1 3
  2 4
  2 5
  3 6
  3 7
  ```
- **Expected Output (Mathematical Verification):**
  - Leaves `4,5,6,7`: `dpSelected = 5, 8, 12, 7`, `dpNotSelected = 0`
  - Node `2`: `dpSelected = 20`, `dpNotSelected = 5 + 8 = 13`
  - Node `3`: `dpSelected = 15`, `dpNotSelected = 12 + 7 = 19`
  - Root `1`: `dpSelected = 10 + 13 + 19 = 42`, `dpNotSelected = max(20,13) + max(15,19) = 39`
  - Selected Sites: `[1, 4, 5, 6, 7]`, Maximum Benefit: `42`
- **Actual Output (Observed):**
  ```text
  Site Benefits and Tree DP State Table:
    Site     | Benefit      | dpSelected[u]   | dpNotSelected[u] | Selected? 
    ---------+--------------+-----------------+------------------+-----------
    1        | 10           | 42              | 39               | YES       
    2        | 20           | 20              | 13               | NO        
    3        | 15           | 15              | 19               | NO        
    4        | 5            | 5               | 0                | YES       
    5        | 8            | 8               | 0                | YES       
    6        | 12           | 12              | 0                | YES       
    7        | 7            | 7               | 0                | YES       

  Optimal Sensor Placement Result:
    Selected Sensor Sites : [1, 4, 5, 6, 7]
    Maximum Benefit       : 42
    Non-Adjacency Check   : PASSED (Confirmed: no two selected sites are adjacent)
  ```
- **Status:** **PASS**
- **Explanation:** Selecting root `1` skips level-2 nodes `2` and `3`, allowing all four leaves `4, 5, 6, 7` to be selected for total `42`.

---

### Test Case 5 (`TC-05`): Negative Benefit Case
- **Objective:** Verify optimal empty-set selection when every site has a negative monitoring benefit.
- **Input:**
  ```text
  4
  -5 -3 -8 -2
  3
  1 2
  1 3
  2 4
  ```
- **Expected Output (Mathematical Verification):**
  - Every `dpSelected[u] < 0`, while every `dpNotSelected[u] = 0`.
  - Selected Sites: `[]`, Maximum Benefit: `0`
- **Actual Output (Observed):**
  ```text
  Site Benefits and Tree DP State Table:
    Site     | Benefit      | dpSelected[u]   | dpNotSelected[u] | Selected? 
    ---------+--------------+-----------------+------------------+-----------
    1        | -5           | -5              | 0                | NO        
    2        | -3           | -3              | 0                | NO        
    3        | -8           | -8              | 0                | NO        
    4        | -2           | -2              | 0                | NO        

  Optimal Sensor Placement Result:
    Selected Sensor Sites : []
    Maximum Benefit       : 0
    Non-Adjacency Check   : PASSED (Confirmed: no two selected sites are adjacent)
  ```
- **Status:** **PASS**
- **Explanation:** Placing any sensor incurs a loss, so choosing the empty independent set $\emptyset$ maximizes benefit at `0`.

---

### Test Case 6 (`TC-06`): Boundary Case — 64-Bit `long` Values & Tie-Breaking
- **Objective:** Verify overflow-free `long` arithmetic (`> Integer.MAX_VALUE`) and deterministic tie-breaking when `dpSelected[u] == dpNotSelected[u]`.
- **Input:**
  ```text
  2
  10000000000 10000000000
  1
  1 2
  ```
- **Expected Output (Mathematical Verification):**
  - `dpSelected[1] = 10000000000`, `dpNotSelected[1] = 10000000000`
  - Tie-breaker prefers NOT selecting root `1`, then selects site `2`.
  - Selected Sites: `[2]`, Maximum Benefit: `10000000000`
- **Actual Output (Observed):**
  ```text
  Site Benefits and Tree DP State Table:
    Site     | Benefit      | dpSelected[u]   | dpNotSelected[u] | Selected? 
    ---------+--------------+-----------------+------------------+-----------
    1        | 10000000000  | 10000000000     | 10000000000      | NO        
    2        | 10000000000  | 10000000000     | 0                | YES       

  Optimal Sensor Placement Result:
    Selected Sensor Sites : [2]
    Maximum Benefit       : 10000000000
    Non-Adjacency Check   : PASSED (Confirmed: no two selected sites are adjacent)
  ```
- **Status:** **PASS**
- **Explanation:** `10,000,000,000` exceeds 32-bit `int` max (`2,147,483,647`) and is handled cleanly by `long`; tie-breaking deterministically chooses `[2]`.

---

## Detailed Invalid Input Test Cases

### Invalid Case 1 (`INV-01`): Invalid Vertex Number
- **Objective:** Reject edge endpoints outside `1..V`.
- **Input:** `V=3`, benefits `1 2 3`, `E=2`, edges `1 2`, `2 5`.
- **Expected Outcome:** Graceful validation error citing invalid vertex number `5` and non-zero exit code.
- **Actual Output (Observed):**
  `[VALIDATION ERROR] Invalid vertex number in edge (2, 5). Valid range is 1 to 3.` (`EXIT_CODE=1`)
- **Status:** **PASS**

### Invalid Case 2 (`INV-02`): Incorrect Edge Count
- **Objective:** Reject graphs where $E \neq V - 1$.
- **Input:** `V=4`, benefits `1 2 3 4`, `E=2`, edges `1 2`, `2 3`.
- **Expected Outcome:** Graceful validation error stating expected `3` edges.
- **Actual Output (Observed):**
  `[VALIDATION ERROR] Incorrect edge count (2). A tree with 4 sites must have exactly 3 edges.` (`EXIT_CODE=1`)
- **Status:** **PASS**

### Invalid Case 3 (`INV-03`): Disconnected Graph
- **Objective:** Reject graphs with unreachable vertices even when $E = V - 1$.
- **Input:** `V=4`, benefits `1 2 3 4`, `E=3`, edges `2 3`, `3 4`, `2 4` (vertex `1` isolated).
- **Expected Outcome:** Graceful validation error reporting disconnected graph.
- **Actual Output (Observed):**
  `[VALIDATION ERROR] Graph is disconnected. Visited 1 of 4 sites. Unreachable site(s): [2, 3, 4]` (`EXIT_CODE=1`)
- **Status:** **PASS**

### Invalid Case 4 (`INV-04`): Cycle in the Graph
- **Objective:** Reject cyclic graphs connected to root `1`.
- **Input:** `V=4`, benefits `1 2 3 4`, `E=3`, edges `1 2`, `2 3`, `1 3`.
- **Expected Outcome:** Graceful validation error detecting the cycle.
- **Actual Output (Observed):**
  `[VALIDATION ERROR] Cycle detected in graph involving edge (3, 2). Input must be acyclic.` (`EXIT_CODE=1`)
- **Status:** **PASS**

### Invalid Case 5 (`INV-05`): Invalid Number of Nodes
- **Objective:** Reject non-positive site count (`V <= 0`).
- **Input:** `0`.
- **Expected Outcome:** Graceful validation error rejecting `0` sites.
- **Actual Output (Observed):**
  `[VALIDATION ERROR] Invalid number of sensor sites (0). Must be at least 1.` (`EXIT_CODE=1`)
- **Status:** **PASS**
