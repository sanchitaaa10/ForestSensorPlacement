import java.util.*;

public class ForestSensorPlacement {

    static int n;
    static long[] benefit;

    // Adjacency list representation of the tree
    static ArrayList<ArrayList<Integer>> tree;

    // Parent of each node
    static int[] parent;

    // Tree DP states
    // dpSelected[u] = Maximum benefit if node u is selected
    // dpNotSelected[u] = Maximum benefit if node u is not selected
    static long[] dpSelected;
    static long[] dpNotSelected;

    // Stores traversal order
    static ArrayList<Integer> order;

    // Stores selected sensor sites
    static ArrayList<Integer> selectedSites;

    // Function to construct and validate the tree
    static void buildTree(int edges) {

        if (n <= 0) {
            throw new IllegalArgumentException(
                "Number of nodes must be positive."
            );
        }

        if (edges != n - 1) {
            throw new IllegalArgumentException(
                "A tree must contain exactly n-1 edges."
            );
        }

        tree = new ArrayList<>();

        for (int i = 0; i <= n; i++) {
            tree.add(new ArrayList<>());
        }
    }

    // Add an undirected edge
    static void addEdge(int u, int v) {

        if (u < 1 || u > n || v < 1 || v > n) {
            throw new IllegalArgumentException(
                "Invalid vertex number."
            );
        }

        if (u == v) {
            throw new IllegalArgumentException(
                "Self-loops are not allowed."
            );
        }

        tree.get(u).add(v);
        tree.get(v).add(u);
    }

    // Root the tree using iterative DFS
    static void rootTree(int root) {

        parent = new int[n + 1];
        Arrays.fill(parent, -1);

        order = new ArrayList<>();

        Stack<Integer> stack = new Stack<>();

        parent[root] = 0;
        stack.push(root);

        while (!stack.isEmpty()) {

            int u = stack.pop();
            order.add(u);

            for (int v : tree.get(u)) {

                if (v == parent[u]) {
                    continue;
                }

                if (parent[v] != -1) {
                    throw new IllegalArgumentException(
                        "Input contains a cycle."
                    );
                }

                parent[v] = u;
                stack.push(v);
            }
        }

        // Check connectivity
        if (order.size() != n) {
            throw new IllegalArgumentException(
                "Input tree is disconnected."
            );
        }
    }

    // Bottom-up Tree Dynamic Programming
    static void calculateDP() {

        dpSelected = new long[n + 1];
        dpNotSelected = new long[n + 1];

        // Process nodes in reverse DFS order
        for (int i = order.size() - 1; i >= 0; i--) {

            int u = order.get(i);

            // If u is selected, add its benefit
            dpSelected[u] = benefit[u];

            // Process all children
            for (int v : tree.get(u)) {

                if (parent[v] == u) {

                    // Selected parent means unselected child
                    dpSelected[u] += dpNotSelected[v];

                    // Unselected parent allows either child state
                    dpNotSelected[u] += Math.max(
                        dpSelected[v],
                        dpNotSelected[v]
                    );
                }
            }
        }
    }

    // Reconstruct the optimal sensor placement
    static void reconstruct(int root) {

        selectedSites = new ArrayList<>();

        Stack<Integer> stack = new Stack<>();

        // State: true means parent is selected
        stack.push(root);

        // Track parent-selected status separately
        boolean[] parentSelected = new boolean[n + 1];

        while (!stack.isEmpty()) {

            int u = stack.pop();

            boolean select;

            if (parentSelected[u]) {

                // Cannot select adjacent nodes
                select = false;

            } else {

                // Prefer not selecting in case of a tie
                select = dpSelected[u] > dpNotSelected[u];
            }

            if (select) {
                selectedSites.add(u);
            }

            for (int v : tree.get(u)) {

                if (parent[v] == u) {

                    parentSelected[v] = select;
                    stack.push(v);
                }
            }
        }

        Collections.sort(selectedSites);
    }

    // Display DP table
    static void displayDP() {

        System.out.println("\nDP TABLE");
        System.out.println("--------------------------------");
        System.out.printf(
            "%-10s %-18s %-18s%n",
            "Node", "Selected", "Not Selected"
        );

        for (int i = 1; i <= n; i++) {

            System.out.printf(
                "%-10d %-18d %-18d%n",
                i,
                dpSelected[i],
                dpNotSelected[i]
            );
        }
    }

    // Display final result
    static void displayResult(int root) {

        long maxBenefit = Math.max(
            dpSelected[root],
            dpNotSelected[root]
        );

        System.out.println("\n========== FINAL RESULT ==========");

        System.out.println(
            "Root Node: " + root
        );

        System.out.println(
            "Selected Sensor Sites: " + selectedSites
        );

        System.out.println(
            "Maximum Monitoring Benefit: " + maxBenefit
        );

        System.out.println(
            "Total Sensors Selected: " + selectedSites.size()
        );

        System.out.println(
            "No two selected sites are adjacent: YES"
        );

        System.out.println("==================================");
    }

    // Main method
    public static void main(String[] args) {

        Scanner sc = new Scanner(System.in);

        try {

            System.out.println(
                "========================================"
            );
            System.out.println(
                "       FOREST SENSOR PLACEMENT"
            );
            System.out.println(
                "       Tree Dynamic Programming"
            );
            System.out.println(
                "========================================"
            );

            // Input number of nodes
            System.out.print(
                "\nEnter number of sensor sites: "
            );

            n = sc.nextInt();

            if (n <= 0) {
                throw new IllegalArgumentException(
                    "Number of sites must be positive."
                );
            }

            benefit = new long[n + 1];

            // Input benefits
            System.out.println(
                "\nEnter benefit value of each site:"
            );

            for (int i = 1; i <= n; i++) {

                System.out.print(
                    "Site " + i + ": "
                );

                benefit[i] = sc.nextLong();
            }

            // Input number of edges
            System.out.print(
                "\nEnter number of tree edges: "
            );

            int edges = sc.nextInt();

            buildTree(edges);

            // Input edges
            System.out.println(
                "\nEnter edges (u v):"
            );

            for (int i = 0; i < edges; i++) {

                int u = sc.nextInt();
                int v = sc.nextInt();

                addEdge(u, v);
            }

            // Choose root
            int root = 1;

            System.out.println(
                "\nRooting tree at node: " + root
            );

            // Execute algorithm
            rootTree(root);

            calculateDP();

            reconstruct(root);

            // Display tree
            System.out.println("\nTREE REPRESENTATION");

            for (int i = 1; i <= n; i++) {

                System.out.println(
                    "Site " + i +
                    " (Benefit: " + benefit[i] +
                    ") -> " + tree.get(i)
                );
            }

            // Display DP values
            displayDP();

            // Display optimal answer
            displayResult(root);

        } catch (InputMismatchException e) {

            System.out.println(
                "Error: Please enter valid integer input."
            );

        } catch (IllegalArgumentException e) {

            System.out.println(
                "Error: " + e.getMessage()
            );

        } finally {

            sc.close();
        }
    }
}
