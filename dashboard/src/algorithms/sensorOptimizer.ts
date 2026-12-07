import { createSeededRng, TreeGraph } from './treeBuilder';
import { checkInterference, InterferenceReport } from './interferenceChecker';
import { runTreeDP, TreeDPResult } from './treeDP';

export interface UnoptimizedPlacement {
  selectedSites: number[];
  totalBenefit: number;
  interference: InterferenceReport;
}

export interface GreedyComparison {
  selectedSites: number[];
  totalBenefit: number;
}

export interface OptimizationBundle {
  dpResult: TreeDPResult;
  unoptimized: UnoptimizedPlacement;
  greedy: GreedyComparison;
}

/**
 * Generates an unoptimized naive placement on the SAME forest layout
 * (representing manual/random deployment without Tree DP interference checks)
 * so the Before vs. After comparison demonstrates real conflicts and lost coverage.
 */
export function buildUnoptimizedPlacement(
  graph: TreeGraph,
  seed: number
): UnoptimizedPlacement {
  const rng = createSeededRng(seed + 7919);
  const picked = new Set<number>();

  // Pick high-benefit hubs and random neighbors to demonstrate realistic adjacency collisions
  const sorted = Array.from({ length: graph.n }, (_, i) => i + 1).sort(
    (a, b) => graph.benefits[b] - graph.benefits[a]
  );

  const targetCount = Math.max(2, Math.min(graph.n, Math.ceil(graph.n * 0.55)));
  for (const u of sorted) {
    if (picked.size >= targetCount) break;
    if (rng() < 0.78 || picked.size < 2) {
      picked.add(u);
    }
  }

  // Ensure at least one realistic conflict appears when n >= 2 so the Before panel illustrates interference
  if (graph.n >= 2) {
    const rep = checkInterference(graph.edges, picked);
    if (rep.conflictCount === 0 && graph.edges.length > 0) {
      const edge = graph.edges[0];
      picked.add(edge.u);
      picked.add(edge.v);
    }
  }

  const selectedSites = Array.from(picked).sort((a, b) => a - b);
  let totalBenefit = 0;
  for (const u of selectedSites) totalBenefit += graph.benefits[u];

  return {
    selectedSites,
    totalBenefit,
    interference: checkInterference(graph.edges, picked),
  };
}

/**
 * Computes valid greedy placement (highest benefit first, skipping adjacent)
 * to benchmark against Tree DP optimality.
 */
export function computeGreedyPlacement(graph: TreeGraph): GreedyComparison {
  const nodes = Array.from({ length: graph.n }, (_, i) => i + 1).sort(
    (a, b) => graph.benefits[b] - graph.benefits[a] || a - b
  );
  const picked = new Set<number>();
  let totalBenefit = 0;

  for (const u of nodes) {
    if (graph.benefits[u] <= 0) continue;
    const touchesPicked = graph.adj[u].some((v) => picked.has(v));
    if (!touchesPicked) {
      picked.add(u);
      totalBenefit += graph.benefits[u];
    }
  }

  return {
    selectedSites: Array.from(picked).sort((a, b) => a - b),
    totalBenefit,
  };
}

export function runFullOptimization(graph: TreeGraph, seed: number): OptimizationBundle {
  const dpResult = runTreeDP(graph);
  const unoptimized = buildUnoptimizedPlacement(graph, seed);
  const greedy = computeGreedyPlacement(graph);
  return { dpResult, unoptimized, greedy };
}
