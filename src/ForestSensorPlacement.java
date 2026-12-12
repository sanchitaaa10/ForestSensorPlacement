import java.util.*; // Scanner, List, Stack, Arrays, Collections

public class ForestSensorPlacement { // Solves Forest Sensor Placement using Tree DP

    static int n; // Number of sensor sites
    static long[] benefit; // Benefit score of each site (1-indexed)

    // Adjacency list representation of the tree
    static ArrayList<ArrayList<Integer>> tree; // Neighbors connected to each site

    // Parent of each node
    static int[] parent; // Parent of each node after rooting

    // Tree DP states
    // dpSelected[u] = Maximum benefit if node u is selected
    // dpNotSelected[u] = Maximum benefit if node u is not selected
    static long[] dpSelected; // Max subtree benefit when u is ON
    static long[] dpNotSelected; // Max subtree benefit when u is OFF

    // Stores traversal order
    static ArrayList<Integer> order; // Top-down DFS order (root to leaves)

    // Stores selected sensor sites
    static ArrayList<Integer> selectedSites; // Final chosen sensor locations

    // Construct and validate the tree
    static void buildTree(int edges) {

        if (n <= 0) { // Must have at least 1 site
            throw new IllegalArgumentException(
                    "Number of nodes must be positive.");
        }

        if (edges != n - 1) { // A tree with n nodes needs n - 1 edges
            throw new IllegalArgumentException(
                    "A tree must contain exactly n-1 edges.");
        }

        tree = new ArrayList<>(); // Initialize outer adjacency list

        for (int i = 0; i <= n; i++) { // Allocate neighbor lists for sites 1..n
            tree.add(new ArrayList<>());
        }
    }

    // Add an undirected edge
    static void addEdge(int u, int v) {

        if (u < 1 || u > n || v < 1 || v > n) { // Check vertex bounds
            throw new IllegalArgumentException(
                    "Invalid vertex number.");
        }

        if (u == v) { // No self-loops allowed
            throw new IllegalArgumentException(
                    "Self-loops are not allowed.");
        }

        tree.get(u).add(v); // Connect u -> v
        tree.get(v).add(u); // Connect v -> u
    }

    // Root the tree using iterative DFS
    static void rootTree(int root) {

        parent = new int[n + 1];
        Arrays.fill(parent, -1); // Mark all nodes unvisited

        order = new ArrayList<>();
        Stack<Integer> stack = new Stack<>(); // Iterative DFS stack

        parent[root] = 0; // Root has no parent
        stack.push(root); // Start from root

        while (!stack.isEmpty()) {

            int u = stack.pop(); // Visit next node
            order.add(u); // Record top-down visit order

            for (int v : tree.get(u)) {

                if (v == parent[u]) { // Skip edge back to parent
                    continue;
                }

                if (parent[v] != -1) { // Already visited -> cycle found
                    throw new IllegalArgumentException(
                            "Input contains a cycle.");
                }

                parent[v] = u; // Set parent of child v
                stack.push(v); // Visit child v next
            }
        }

        // Check connectivity
        if (order.size() != n) { // All n nodes must be reachable
            throw new IllegalArgumentException(
                    "Input tree is disconnected.");
        }
    }

    // Bottom-up Tree Dynamic Programming
    static void calculateDP() {

        dpSelected = new long[n + 1]; // FIRST WILL CREATE TWO DP ARRAYS
        dpNotSelected = new long[n + 1];

        // We process the DFS order in reverse. (Bottom-Up Dynamic Programming.)
        for (int i = order.size() - 1; i >= 0; i--) { // Because we want to calculate the children before their parents.

            int u = order.get(i);

            dpSelected[u] = benefit[u]; // Start ON score with u's own benefit

            for (int v : tree.get(u)) {

                if (parent[v] == u) { // Only process direct children

                    // If u is ON, child v must stay OFF
                    dpSelected[u] += dpNotSelected[v];

                    // If u is OFF, child v takes its better state
                    dpNotSelected[u] += Math.max(
                            dpSelected[v],
                            dpNotSelected[v]);
                }
            }
        }
    }

    // Reconstruct the optimal sensor placement
    static void reconstruct(int root) {

        selectedSites = new ArrayList<>(); // An empty list for selected sites.
        Stack<Integer> stack = new Stack<>(); // A stack for traversing the tree.(TOP DOWN)

        stack.push(root); // Start at root

        boolean[] parentSelected = new boolean[n + 1]; // - A boolean array to remember whether the parent was selected.

        while (!stack.isEmpty()) {

            int u = stack.pop();
            boolean select;

            if (parentSelected[u]) {
                select = false; // Parent is ON -> u must stay OFF
            } else {
                select = dpSelected[u] > dpNotSelected[u]; // Pick ON only if strictly better
            }

            if (select) {
                selectedSites.add(u); // Save selected site
            }

            for (int v : tree.get(u)) {

                if (parent[v] == u) {
                    parentSelected[v] = select; // Pass decision to child v
                    stack.push(v);
                }
            }
        }

        Collections.sort(selectedSites); // This sorts the selected node numbers in ascending order.
    }

    // Display DP table
    static void displayDP() {

        System.out.println("\nDP TABLE");
        System.out.println("--------------------------------");
        System.out.printf(
                "%-10s %-18s %-18s%n",
                "Node", "Selected", "Not Selected");

        for (int i = 1; i <= n; i++) { // Print ON and OFF scores for each node

            System.out.printf(
                    "%-10d %-18d %-18d%n", // prints the column headings in a formatted manner.
                    i,
                    dpSelected[i],
                    dpNotSelected[i]);
        }
    }

    // Display final result
    static void displayResult(int root) {

        long maxBenefit = Math.max( // Best score at root
                dpSelected[root],
                dpNotSelected[root]);

        System.out.println("\n========== FINAL RESULT ==========");

        System.out.println(
                "Root Node: " + root);

        System.out.println(
                "Selected Sensor Sites: " + selectedSites);

        System.out.println(
                "Maximum Monitoring Benefit: " + maxBenefit);

        System.out.println(
                "Total Sensors Selected: " + selectedSites.size());

        System.out.println(
                "No two selected sites are adjacent: YES");

        System.out.println("==================================");
    }

    // Main method
    public static void main(String[] args) {

        Scanner sc = new Scanner(System.in); // Read input from keyboard

        try {

            System.out.println(
                    "========================================");
            System.out.println(
                    "       FOREST SENSOR PLACEMENT");
            System.out.println(
                    "       Tree Dynamic Programming");
            System.out.println(
                    "========================================");

            // Input number of nodes
            System.out.print(
                    "\nEnter number of sensor sites: ");

            n = sc.nextInt();

            if (n <= 0) {
                throw new IllegalArgumentException(
                        "Number of sites must be positive.");
            }

            benefit = new long[n + 1]; // Allocate 1-based benefit array

            // Input benefits
            System.out.println(
                    "\nEnter benefit value of each site:");

            for (int i = 1; i <= n; i++) {

                System.out.print(
                        "Site " + i + ": ");

                benefit[i] = sc.nextLong(); // Read site i benefit
            }

            // Input number of edges
            System.out.print(
                    "\nEnter number of tree edges: ");

            int edges = sc.nextInt();

            buildTree(edges); // Validate tree size and init lists

            // Input edges
            System.out.println(
                    "\nEnter edges (u v):");

            for (int i = 0; i < edges; i++) {

                int u = sc.nextInt();
                int v = sc.nextInt();

                addEdge(u, v); // Add bidirectional link u <-> v
            }

            // Choose root
            int root = 1;

            System.out.println(
                    "\nRooting tree at node: " + root);

            // Execute algorithm
            rootTree(root); // 1. Root tree and check connectivity

            calculateDP(); // 2. Compute bottom-up Tree DP states

            reconstruct(root); // 3. Pick optimal non-adjacent sites

            // Display tree
            System.out.println("\nTREE REPRESENTATION");

            for (int i = 1; i <= n; i++) {

                System.out.println(
                        "Site " + i +
                                " (Benefit: " + benefit[i] +
                                ") -> " + tree.get(i));
            }

            displayDP(); // Show DP table
            displayResult(root); // Show final selected sites

        } catch (InputMismatchException e) { // Non-integer input error

            System.out.println(
                    "Error: Please enter valid integer input.");

        } catch (IllegalArgumentException e) { // Invalid tree structure error

            System.out.println(
                    "Error: " + e.getMessage());

        } finally {

            sc.close(); // Release input scanner
        }
    }
}
