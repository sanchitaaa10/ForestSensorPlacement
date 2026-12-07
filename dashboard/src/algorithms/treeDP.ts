import { TreeGraph } from './treeBuilder';

export type AlgorithmPhase =
  | 'INITIALIZATION'
  | 'ROOTING'
  | 'POSTORDER'
  | 'DP_TRANSITION'
  | 'OPTIMIZATION'
  | 'BACKTRACKING'
  | 'FINAL_RESULT';

export type NodeVisualStatus =
  | 'inactive'
  | 'rooted'
  | 'processing'
  | 'candidate'
  | 'selected'
  | 'rejected';

export interface PseudocodeLine {
  line: number;
  text: string;
}

export const TREE_DP_PSEUDOCODE: PseudocodeLine[] = [
  { line: 1, text: 'init dpSelected[1..n] = 0, dpNotSelected[1..n] = 0' },
  { line: 2, text: 'rootTree(root) via iterative DFS -> parent[], order[]' },
  { line: 3, text: 'for i = order.length - 1 downto 0:  // postorder (children first)' },
  { line: 4, text: '  u = order[i]; dpSelected[u] = benefit[u]' },
  { line: 5, text: '  for child v of u: dpSelected[u] += dpNotSelected[v]' },
  { line: 6, text: '  for child v of u: dpNotSelected[u] += max(dpSelected[v], dpNotSelected[v])' },
  { line: 7, text: 'maxBenefit = max(dpSelected[root], dpNotSelected[root])' },
  { line: 8, text: 'reconstruct top-down: select u iff !parentSelected[u] && dpSelected[u] > dpNotSelected[u]' },
  { line: 9, text: 'return selectedSites, maxBenefit' },
];

export interface DPStepSnapshot {
  stepIndex: number;
  phase: AlgorithmPhase;
  title: string;
  description: string;
  formulaText: string;
  activeNode: number | null;
  activeChildren: number[];
  activeEdge: { u: number; v: number } | null;
  pseudocodeLine: number;
  nodeStatuses: Record<number, NodeVisualStatus>;
  dpSelected: Record<number, number | null>;
  dpNotSelected: Record<number, number | null>;
  selectedSoFar: number[];
}

export interface TreeDPResult {
  dpSelected: number[];
  dpNotSelected: number[];
  isSelected: boolean[];
  selectedSites: number[];
  rejectedSites: number[];
  maxBenefit: number;
  statesEvaluated: number;
  executionTimeMs: number;
  steps: DPStepSnapshot[];
}

/**
 * Executes exact Tree Dynamic Programming (Maximum Weight Independent Set)
 * matching ForestSensorPlacement.java and builds a complete step-by-step trace.
 */
export function runTreeDP(graph: TreeGraph): TreeDPResult {
  const { n, root, benefits, children, order } = graph;

  const t0 = performance.now();

  const dpSelected = new Array<number>(n + 1).fill(0);
  const dpNotSelected = new Array<number>(n + 1).fill(0);
  const isSelected = new Array<boolean>(n + 1).fill(false);
  const parentSelected = new Array<boolean>(n + 1).fill(false);

  // Core bottom-up DP (reverse DFS order ensures every child is solved before parent)
  for (let i = order.length - 1; i >= 0; i--) {
    const u = order[i];
    let take = benefits[u];
    let skip = 0;
    for (const v of children[u]) {
      take += dpNotSelected[v];
      skip += Math.max(dpSelected[v], dpNotSelected[v]);
    }
    dpSelected[u] = take;
    dpNotSelected[u] = skip;
  }

  // Core top-down backtracking / reconstruction (deterministic tie-break: strict >)
  const selectedSites: number[] = [];
  const stack: number[] = [root];
  while (stack.length > 0) {
    const u = stack.pop()!;
    const pick = !parentSelected[u] && dpSelected[u] > dpNotSelected[u];
    isSelected[u] = pick;
    if (pick) selectedSites.push(u);
    for (const v of children[u]) {
      parentSelected[v] = pick;
      stack.push(v);
    }
  }
  selectedSites.sort((a, b) => a - b);

  const t1 = performance.now();
  const executionTimeMs = Math.max(0.01, Number((t1 - t0).toFixed(3)));

  const rejectedSites: number[] = [];
  for (let i = 1; i <= n; i++) {
    if (!isSelected[i]) rejectedSites.push(i);
  }
  const maxBenefit = Math.max(dpSelected[root], dpNotSelected[root]);

  // Build synchronized step-by-step visualization frames
  const steps = buildTraceSteps(graph, dpSelected, dpNotSelected, isSelected, selectedSites, maxBenefit);

  return {
    dpSelected,
    dpNotSelected,
    isSelected,
    selectedSites,
    rejectedSites,
    maxBenefit,
    statesEvaluated: n * 2,
    executionTimeMs,
    steps,
  };
}

function buildTraceSteps(
  graph: TreeGraph,
  finalSel: number[],
  finalNot: number[],
  finalSelected: boolean[],
  selectedSites: number[],
  maxBenefit: number
): DPStepSnapshot[] {
  const { n, root, benefits, children, order } = graph;
  const steps: DPStepSnapshot[] = [];

  const statuses: Record<number, NodeVisualStatus> = {};
  const dpSel: Record<number, number | null> = {};
  const dpNot: Record<number, number | null> = {};
  for (let i = 1; i <= n; i++) {
    statuses[i] = 'rooted';
    dpSel[i] = null;
    dpNot[i] = null;
  }

  const snapshot = (
    phase: AlgorithmPhase,
    title: string,
    description: string,
    formulaText: string,
    activeNode: number | null,
    activeChildren: number[],
    activeEdge: { u: number; v: number } | null,
    pseudocodeLine: number,
    selectedSoFar: number[]
  ) => {
    steps.push({
      stepIndex: steps.length,
      phase,
      title,
      description,
      formulaText,
      activeNode,
      activeChildren: [...activeChildren],
      activeEdge,
      pseudocodeLine,
      nodeStatuses: { ...statuses },
      dpSelected: { ...dpSel },
      dpNotSelected: { ...dpNot },
      selectedSoFar: [...selectedSoFar],
    });
  };

  // STEP 1: CREATE THE TREE
  snapshot(
    'INITIALIZATION',
    'Step 1: Look at the Forest Tree',
    `We connected all ${n} forest locations starting from Location ${root}. Remember our rule: two connected locations cannot both have sensors.`,
    `Goal: Find the best sensor spots across ${n} locations with zero interference.`,
    root,
    children[root],
    null,
    2,
    []
  );

  // BOTTOM-UP BRANCH SOLVING: 1 clear step per node (leaves -> root)
  for (let i = order.length - 1; i >= 0; i--) {
    const u = order[i];
    const ch = children[u];
    dpSel[u] = finalSel[u];
    dpNot[u] = finalNot[u];
    const prefersSelect = finalSel[u] > finalNot[u];
    statuses[u] = prefersSelect ? 'candidate' : 'rooted';

    if (ch.length === 0) {
      snapshot(
        'DP_TRANSITION',
        `Check End Location ${u} (Leaf Node)`,
        `Location ${u} is at the end of a branch (a leaf node with value ${benefits[u]}). It has no locations below it.`,
        `With sensor ON: ${finalSel[u]} points  |  Without sensor (OFF): 0 points`,
        u,
        [],
        null,
        4,
        []
      );
    } else {
      const childOffList = ch.map((v) => `Loc ${v} OFF (${finalNot[v]})`).join(' + ');
      const childBestList = ch.map((v) => `best of Loc ${v} (${Math.max(finalSel[v], finalNot[v])})`).join(' + ');
      snapshot(
        'DP_TRANSITION',
        `Solve Branch at Location ${u}`,
        `Location ${u} has value ${benefits[u]}. If selected, connected Locations [${ch.join(', ')}] below cannot be selected. If skipped, those branches pick their best choices!`,
        `If Location ${u} is ON:  ${benefits[u]} + ${childOffList} = ${finalSel[u]} pts\nIf Location ${u} is OFF: 0 + ${childBestList} = ${finalNot[u]} pts`,
        u,
        ch,
        { u, v: ch[0] },
        5,
        []
      );
    }
  }

  // TOP-DOWN WINNER PICKS: grouped level-by-level
  let maxDepth = 0;
  for (let i = 1; i <= n; i++) {
    if (graph.depth[i] > maxDepth) maxDepth = graph.depth[i];
  }

  const chosenSoFar: number[] = [];
  for (let d = 0; d <= maxDepth; d++) {
    const levelNodes: number[] = [];
    const onList: number[] = [];
    const offBlockedList: number[] = [];
    const offLowerList: number[] = [];

    for (let u = 1; u <= n; u++) {
      if (graph.depth[u] !== d) continue;
      levelNodes.push(u);
      const pick = finalSelected[u];
      statuses[u] = pick ? 'selected' : 'rejected';
      if (pick) {
        chosenSoFar.push(u);
        onList.push(u);
      } else {
        const p = graph.parent[u];
        if (p !== 0 && finalSelected[p]) offBlockedList.push(u);
        else offLowerList.push(u);
      }
    }

    const sortedChosen = [...chosenSoFar].sort((a, b) => a - b);
    const parts: string[] = [];
    if (onList.length) parts.push(`Selected [${onList.join(', ')}] (best safe choice)`);
    if (offBlockedList.length) parts.push(`Skipped [${offBlockedList.join(', ')}] (neighbor above is active)`);
    if (offLowerList.length) parts.push(`Skipped [${offLowerList.join(', ')}] (branches below give higher score)`);

    snapshot(
      'BACKTRACKING',
      `Decide Level ${d + 1} Sensors`,
      d === 0
        ? `At Start Location ${root}: ON gives ${finalSel[root]} pts vs OFF gives ${finalNot[root]} pts. So Location ${root} is ${finalSelected[root] ? 'SELECTED (Green)!' : 'SKIPPED (Gray)!'}`
        : `Level ${d + 1}: ${parts.join(' · ')}.`,
      `Selected sensors so far: [${sortedChosen.length ? sortedChosen.join(', ') : 'None yet'}]`,
      levelNodes[0] ?? null,
      levelNodes,
      null,
      8,
      sortedChosen
    );
  }

  // FINAL RESULT STEP
  snapshot(
    'FINAL_RESULT',
    'Final Answer Complete!',
    selectedSites.length > 0
      ? `The algorithm selected ${selectedSites.length} sensors at Locations [${selectedSites.join(', ')}] with a total score of ${maxBenefit} points and zero interference violations.`
      : `All locations had negative values, so selecting 0 sensors gives the best result (0 points).`,
    `Selected Sensors: [${selectedSites.join(', ')}]  |  Total Score = ${maxBenefit} points`,
    null,
    [],
    null,
    9,
    selectedSites
  );

  return steps;
}
