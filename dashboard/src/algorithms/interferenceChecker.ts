import { TreeEdge, TreeGraph } from './treeBuilder';

export interface InterferenceConflict {
  u: number;
  v: number;
  reason: string;
}

export interface InterferenceReport {
  isValid: boolean;
  conflictCount: number;
  conflicts: InterferenceConflict[];
  conflictingNodes: Set<number>;
}

/**
 * Evaluates the exact problem constraint:
 * Two sensors interfere if and only if they are placed on directly connected
 * (adjacent) vertices sharing a tree edge (u, v).
 * Overlapping visual coverage spheres do NOT count as interference unless connected by an edge.
 */
export function checkInterference(
  edges: TreeEdge[],
  selectedSet: Set<number>
): InterferenceReport {
  const conflicts: InterferenceConflict[] = [];
  const conflictingNodes = new Set<number>();

  for (const { u, v } of edges) {
    if (selectedSet.has(u) && selectedSet.has(v)) {
      conflicts.push({
        u,
        v,
        reason: `Edge (${u}, ${v}) connects adjacent selected sensors S-${u} and S-${v}.`,
      });
      conflictingNodes.add(u);
      conflictingNodes.add(v);
    }
  }

  return {
    isValid: conflicts.length === 0,
    conflictCount: conflicts.length,
    conflicts,
    conflictingNodes,
  };
}

/**
 * Computes effective monitoring coverage for any sensor placement:
 * - Each valid non-conflicting sensor contributes its site benefit plus coverage footprint.
 * - Conflicting sensors incur an interference penalty in effective monitoring efficiency.
 */
export function computePlacementMetrics(
  graph: TreeGraph,
  selectedSet: Set<number>,
  coverageRadius: number
) {
  const report = checkInterference(graph.edges, selectedSet);
  let totalBenefit = 0;
  for (const u of selectedSet) {
    totalBenefit += graph.benefits[u];
  }

  // Total achievable positive benefit baseline
  let positiveTotal = 0;
  for (let i = 1; i <= graph.n; i++) {
    if (graph.benefits[i] > 0) positiveTotal += graph.benefits[i];
  }

  // Coverage score: percentage of tree sites directly monitored or within 1 hop of a valid sensor
  const coveredNodes = new Set<number>();
  for (const u of selectedSet) {
    if (report.conflictingNodes.has(u)) continue;
    coveredNodes.add(u);
    for (const neighbor of graph.adj[u]) {
      coveredNodes.add(neighbor);
    }
  }

  const coveragePercent =
    graph.n === 0 ? 0 : Math.min(100, Math.round((coveredNodes.size / graph.n) * 100));

  const penalty = report.conflictCount * 15;
  const effectiveEfficiency = Math.max(
    0,
    Math.min(
      100,
      positiveTotal === 0
        ? selectedSet.size === 0
          ? 100
          : 0
        : Math.round(((totalBenefit - penalty) / Math.max(1, positiveTotal)) * 100 + 28)
    )
  );

  return {
    totalBenefit,
    coveragePercent,
    effectiveEfficiency,
    coveredSiteCount: coveredNodes.size,
    coverageRadius,
    interference: report,
  };
}
