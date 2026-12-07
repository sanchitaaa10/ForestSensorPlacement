import { TreeGraph } from '../algorithms/treeBuilder';
import { computePlacementMetrics } from '../algorithms/interferenceChecker';
import { OptimizationBundle } from '../algorithms/sensorOptimizer';

export interface DashboardAnalytics {
  totalCandidates: number;
  selectedCount: number;
  rejectedCount: number;
  constraintViolations: number;
  effectiveCoveragePercent: number;
  executionTimeMs: number;
  totalTreeNodes: number;
  dpStatesEvaluated: number;
  optimizedBenefit: number;
  unoptimizedBenefit: number;
  unoptimizedViolations: number;
  greedyBenefit: number;
  selectionChartData: Array<{ name: string; value: number; fill: string }>;
  comparisonChartData: Array<{
    metric: string;
    Unoptimized: number;
    Greedy: number;
    TreeDP: number;
  }>;
  coverageByDepthData: Array<{
    level: string;
    Selected: number;
    Rejected: number;
    TotalBenefit: number;
  }>;
  dpProgressData: Array<{
    node: string;
    SelectedDP: number;
    NotSelectedDP: number;
    SiteBenefit: number;
  }>;
  interferenceAnalysisData: Array<{
    name: string;
    Conflicts: number;
    ValidLinks: number;
  }>;
}

export function buildAnalytics(
  graph: TreeGraph,
  bundle: OptimizationBundle,
  coverageRadius: number
): DashboardAnalytics {
  const { dpResult, unoptimized, greedy } = bundle;

  const optSet = new Set(dpResult.selectedSites);
  const unoptSet = new Set(unoptimized.selectedSites);

  const optMetrics = computePlacementMetrics(graph, optSet, coverageRadius);
  const unoptMetrics = computePlacementMetrics(graph, unoptSet, coverageRadius);

  const selectionChartData = [
    { name: 'Selected Sensors', value: dpResult.selectedSites.length, fill: '#4ADE80' },
    { name: 'Rejected Locations', value: dpResult.rejectedSites.length, fill: '#9CA3AF' },
  ];

  const comparisonChartData = [
    {
      metric: 'Total Benefit',
      Unoptimized: unoptimized.totalBenefit,
      Greedy: greedy.totalBenefit,
      TreeDP: dpResult.maxBenefit,
    },
    {
      metric: 'Coverage %',
      Unoptimized: unoptMetrics.coveragePercent,
      Greedy: computePlacementMetrics(graph, new Set(greedy.selectedSites), coverageRadius).coveragePercent,
      TreeDP: optMetrics.coveragePercent,
    },
    {
      metric: 'Efficiency %',
      Unoptimized: unoptMetrics.effectiveEfficiency,
      Greedy: computePlacementMetrics(graph, new Set(greedy.selectedSites), coverageRadius).effectiveEfficiency,
      TreeDP: optMetrics.effectiveEfficiency,
    },
  ];

  // Coverage & selection by tree depth level
  const maxDepth = Math.max(0, ...graph.depth.slice(1));
  const coverageByDepthData: DashboardAnalytics['coverageByDepthData'] = [];
  for (let d = 0; d <= maxDepth; d++) {
    let sel = 0;
    let rej = 0;
    let ben = 0;
    for (let u = 1; u <= graph.n; u++) {
      if (graph.depth[u] === d) {
        if (dpResult.isSelected[u]) {
          sel++;
          ben += graph.benefits[u];
        } else {
          rej++;
        }
      }
    }
    coverageByDepthData.push({
      level: `Level ${d}`,
      Selected: sel,
      Rejected: rej,
      TotalBenefit: ben,
    });
  }

  const dpProgressData = graph.order
    .slice()
    .reverse()
    .map((u) => ({
      node: `N${u}`,
      SelectedDP: dpResult.dpSelected[u],
      NotSelectedDP: dpResult.dpNotSelected[u],
      SiteBenefit: graph.benefits[u],
    }));

  const totalEdges = Math.max(0, graph.edges.length);
  const interferenceAnalysisData = [
    {
      name: 'Unoptimized',
      Conflicts: unoptimized.interference.conflictCount,
      ValidLinks: Math.max(0, totalEdges - unoptimized.interference.conflictCount),
    },
    {
      name: 'Tree DP Optimal',
      Conflicts: optMetrics.interference.conflictCount,
      ValidLinks: totalEdges,
    },
  ];

  return {
    totalCandidates: graph.n,
    selectedCount: dpResult.selectedSites.length,
    rejectedCount: dpResult.rejectedSites.length,
    constraintViolations: optMetrics.interference.conflictCount,
    effectiveCoveragePercent: optMetrics.coveragePercent,
    executionTimeMs: dpResult.executionTimeMs,
    totalTreeNodes: graph.n,
    dpStatesEvaluated: dpResult.statesEvaluated,
    optimizedBenefit: dpResult.maxBenefit,
    unoptimizedBenefit: unoptimized.totalBenefit,
    unoptimizedViolations: unoptimized.interference.conflictCount,
    greedyBenefit: greedy.totalBenefit,
    selectionChartData,
    comparisonChartData,
    coverageByDepthData,
    dpProgressData,
    interferenceAnalysisData,
  };
}
