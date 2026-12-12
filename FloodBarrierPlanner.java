import java.util.*;

/**
 * Case Study No. 70: Flood Barrier Planning (CO1 | Source-Sink Minimum Cut)
 *
 * Models directed flood routes from a River (Source) to a Protected Zone (Sink)
 * as a flow network where each edge's capacity represents the barrier cost.
 * Uses the Edmonds-Karp algorithm (Max-Flow Min-Cut Theorem) to find:
 *   1. Minimum total barrier cost to block all flood routes.
 *   2. Exact barrier locations (the minimum s-t cut edges).
 *   3. Verification that removing the cut edges disconnects Source from Sink.
 */
public class FloodBarrierPlanner {

    /** Represents a directed flood route with its barrier cost (capacity). */
    static class Edge {
        int u, v, cost;

        Edge(int u, int v, int cost) {
            this.u = u;
            this.v = v;
            this.cost = cost;
        }
    }

    /**
     * Performs BFS on the residual graph to find an augmenting path
     * from source to sink.
     *
     * @return true if a path exists, false otherwise.
     */
    private static boolean bfs(int[][] residual, int source, int sink, int[] parent) {
        int n = residual.length;
        boolean[] visited = new boolean[n];
        Arrays.fill(parent, -1);

        Queue<Integer> queue = new LinkedList<>();
        queue.add(source);
        visited[source] = true;

        while (!queue.isEmpty()) {
            int u = queue.poll();
            for (int v = 0; v < n; v++) {
                if (!visited[v] && residual[u][v] > 0) {
                    visited[v] = true;
                    parent[v] = u;
                    if (v == sink) {
                        return true;
                    }
                    queue.add(v);
                }
            }
        }
        return false;
    }

    /**
     * Computes the Minimum s-t Cut using Edmonds-Karp (Max-Flow Min-Cut).
     */
    public static void solveFloodBarrier(int n, List<Edge> edges, int source, int sink) {
        int[][] capacity = new int[n][n];
        int[][] residual = new int[n][n];

        for (Edge e : edges) {
            // Add capacity in case of parallel directed routes between the same pair
            capacity[e.u][e.v] += e.cost;
            residual[e.u][e.v] += e.cost;
        }

        int[] parent = new int[n];
        int maxFlow = 0;

        // Step 1: Edmonds-Karp loop to find maximum flow
        while (bfs(residual, source, sink, parent)) {
            int pathFlow = Integer.MAX_VALUE;

            // Find minimum residual capacity along the augmenting path
            for (int v = sink; v != source; v = parent[v]) {
                int u = parent[v];
                pathFlow = Math.min(pathFlow, residual[u][v]);
            }

            // Update residual capacities along the path and reverse edges
            for (int v = sink; v != source; v = parent[v]) {
                int u = parent[v];
                residual[u][v] -= pathFlow;
                residual[v][u] += pathFlow;
            }

            maxFlow += pathFlow;
        }

        // Step 2: Find all vertices reachable from source in the final residual graph
        boolean[] reachable = new boolean[n];
        Queue<Integer> queue = new LinkedList<>();
        queue.add(source);
        reachable[source] = true;

        while (!queue.isEmpty()) {
            int u = queue.poll();
            for (int v = 0; v < n; v++) {
                if (!reachable[v] && residual[u][v] > 0) {
                    reachable[v] = true;
                    queue.add(v);
                }
            }
        }

        // Step 3: Collect cut edges (u -> v) where u is reachable and v is not
        List<Edge> cutEdges = new ArrayList<>();
        for (Edge e : edges) {
            if (reachable[e.u] && !reachable[e.v] && e.cost > 0) {
                cutEdges.add(e);
            }
        }

        // Step 4: Output results
        System.out.println("\n================ FLOOD BARRIER PLAN ================");
        System.out.println("Minimum Modeled Cost : " + maxFlow);
        System.out.println("Barrier Locations    :");
        if (cutEdges.isEmpty()) {
            System.out.println("  (None needed - Source and Sink are already disconnected)");
        } else {
            for (Edge e : cutEdges) {
                System.out.printf("  Route %d -> %d  (Barrier Cost: %d)%n", e.u, e.v, e.cost);
            }
        }

        // Step 5: Verify that removing cut edges disconnects source and sink
        boolean disconnected = verifyDisconnection(n, capacity, cutEdges, source, sink);
        System.out.println("Verification Status  : " +
                (disconnected ? "PASSED (Source and Sink are disconnected)"
                              : "FAILED (Path still exists!)"));
        System.out.println("====================================================");
    }

    /**
     * Removes the selected cut edges from the original graph and checks via BFS
     * whether the sink is still reachable from the source.
     */
    private static boolean verifyDisconnection(int n, int[][] originalCap, List<Edge> cutEdges,
                                               int source, int sink) {
        int[][] testGraph = new int[n][n];
        for (int i = 0; i < n; i++) {
            testGraph[i] = Arrays.copyOf(originalCap[i], n);
        }

        // Remove cut edges
        for (Edge e : cutEdges) {
            testGraph[e.u][e.v] = 0;
        }

        // BFS from source to check if sink is reachable
        boolean[] visited = new boolean[n];
        Queue<Integer> queue = new LinkedList<>();
        queue.add(source);
        visited[source] = true;

        while (!queue.isEmpty()) {
            int u = queue.poll();
            if (u == sink) {
                return false; // Still connected
            }
            for (int v = 0; v < n; v++) {
                if (!visited[v] && testGraph[u][v] > 0) {
                    visited[v] = true;
                    queue.add(v);
                }
            }
        }
        return true; // Disconnected
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        System.out.println("=== Flood Barrier Planning (Min-Cut Solver) ===");
        System.out.print("Enter number of junctions/nodes (0 to N-1): ");
        int n = sc.nextInt();

        System.out.print("Enter number of directed flood routes: ");
        int m = sc.nextInt();

        List<Edge> edges = new ArrayList<>();
        System.out.println("Enter each route as: <from> <to> <barrier_cost>");
        for (int i = 0; i < m; i++) {
            int u = sc.nextInt();
            int v = sc.nextInt();
            int cost = sc.nextInt();
            if (u < 0 || u >= n || v < 0 || v >= n || cost < 0) {
                System.out.println("Invalid input! Nodes must be in [0, " + (n - 1) + "] and cost >= 0.");
                sc.close();
                return;
            }
            edges.add(new Edge(u, v, cost));
        }

        System.out.print("Enter River (Source) node: ");
        int source = sc.nextInt();

        System.out.print("Enter Protected Zone (Sink) node: ");
        int sink = sc.nextInt();

        if (source < 0 || source >= n || sink < 0 || sink >= n) {
            System.out.println("Invalid source or sink! Nodes must be in [0, " + (n - 1) + "].");
        } else if (source == sink) {
            System.out.println("Source and Sink cannot be the same node.");
        } else {
            solveFloodBarrier(n, edges, source, sink);
        }

        sc.close();
    }
}
