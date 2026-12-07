export interface TreeEdge {
  u: number;
  v: number;
}

export interface NodePosition3D {
  x: number;
  y: number;
  z: number;
}

export interface NodePosition2D {
  x: number;
  y: number;
}

export interface TreeGraph {
  n: number;
  root: number;
  benefits: number[]; // 1-based: benefits[1..n]
  edges: TreeEdge[];
  adj: number[][]; // 1-based adjacency list
  parent: number[]; // 1-based: parent[root] = 0
  children: number[][]; // 1-based
  order: number[]; // DFS pre-order from root
  depth: number[]; // 1-based depth from root
  positions3D: Record<number, NodePosition3D>;
  positions2D: Record<number, NodePosition2D>;
}

/**
 * Deterministic height function matching the 3D terrain mesh heightfield
 * so sensor towers rest accurately on the forest floor.
 */
export function getTerrainHeight(x: number, z: number): number {
  const ridge1 = Math.sin(x * 0.085) * Math.cos(z * 0.085) * 1.15;
  const ridge2 = Math.sin((x + z) * 0.045) * 0.65;
  const micro = Math.cos(x * 0.19) * Math.sin(z * 0.17) * 0.22;
  return ridge1 + ridge2 + micro;
}

function edgeKey(u: number, v: number): string {
  return u < v ? `${u}-${v}` : `${v}-${u}`;
}

/**
 * Validates and builds a rooted tree matching ForestSensorPlacement.java rules:
 * - n >= 1
 * - edges.length === n - 1
 * - 1 <= u, v <= n, u !== v, no duplicate edges
 * - connected and acyclic via iterative DFS from root
 */
export function buildAndValidateTree(
  n: number,
  benefitsInput: number[],
  edgesInput: TreeEdge[],
  root: number
): TreeGraph {
  if (!Number.isInteger(n) || n < 1 || n > 40) {
    throw new Error('Number of sensor candidate sites must be between 1 and 40.');
  }
  if (!Number.isInteger(root) || root < 1 || root > n) {
    throw new Error(`Root node must be between 1 and ${n}.`);
  }
  if (benefitsInput.length !== n) {
    throw new Error(`Expected ${n} benefit values, received ${benefitsInput.length}.`);
  }
  if (edgesInput.length !== n - 1) {
    throw new Error(`A valid tree with ${n} sites must have exactly ${n - 1} edges (received ${edgesInput.length}).`);
  }

  const benefits = new Array<number>(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    const val = Number(benefitsInput[i]);
    if (!Number.isFinite(val)) {
      throw new Error(`Invalid benefit value at site ${i + 1}.`);
    }
    benefits[i + 1] = Math.round(val);
  }

  const adj: number[][] = Array.from({ length: n + 1 }, () => []);
  const seen = new Set<string>();
  const edges: TreeEdge[] = [];

  for (const { u, v } of edgesInput) {
    if (!Number.isInteger(u) || !Number.isInteger(v) || u < 1 || u > n || v < 1 || v > n) {
      throw new Error(`Invalid vertex number in edge (${u}, ${v}). Valid range: 1..${n}.`);
    }
    if (u === v) {
      throw new Error(`Self-loop detected at vertex ${u}. Trees cannot contain self-loops.`);
    }
    const key = edgeKey(u, v);
    if (seen.has(key)) {
      throw new Error(`Duplicate edge (${u}, ${v}) detected. Parallel edges form a cycle.`);
    }
    seen.add(key);
    adj[u].push(v);
    adj[v].push(u);
    edges.push({ u, v });
  }

  for (let i = 1; i <= n; i++) {
    adj[i].sort((a, b) => a - b);
  }

  // Iterative DFS rooting & cycle/connectivity verification
  const parent = new Array<number>(n + 1).fill(-1);
  const children: number[][] = Array.from({ length: n + 1 }, () => []);
  const order: number[] = [];
  const depth = new Array<number>(n + 1).fill(0);

  const stack: number[] = [root];
  parent[root] = 0;
  depth[root] = 0;

  while (stack.length > 0) {
    const u = stack.pop()!;
    order.push(u);

    for (const v of adj[u]) {
      if (v === parent[u]) continue;
      if (parent[v] !== -1) {
        throw new Error(`Cycle detected involving edge (${u}, ${v}). Input must be acyclic.`);
      }
      parent[v] = u;
      depth[v] = depth[u] + 1;
      children[u].push(v);
      stack.push(v);
    }
  }

  if (order.length !== n) {
    throw new Error(`Tree is disconnected: reached ${order.length} of ${n} sites from root ${root}.`);
  }

  const positions2D = compute2DTreeLayout(n, root, children, depth);
  const positions3D = compute3DForestLayout(n, root, children, depth, positions2D);

  return {
    n,
    root,
    benefits,
    edges,
    adj,
    parent,
    children,
    order,
    depth,
    positions3D,
    positions2D,
  };
}

function compute2DTreeLayout(
  n: number,
  root: number,
  children: number[][],
  depth: number[]
): Record<number, NodePosition2D> {
  const leafCount = new Array<number>(n + 1).fill(0);
  function countLeaves(u: number): number {
    if (children[u].length === 0) {
      leafCount[u] = 1;
      return 1;
    }
    let total = 0;
    for (const v of children[u]) total += countLeaves(v);
    leafCount[u] = total;
    return total;
  }
  countLeaves(root);

  const maxDepth = Math.max(0, ...depth.slice(1));
  const width = 920;
  const height = 520;
  const padX = 68;
  const topY = 64;
  const bottomY = 456;
  const levelStep = maxDepth === 0 ? 0 : Math.min(118, (bottomY - topY) / maxDepth);

  const pos: Record<number, NodePosition2D> = {};
  function place(u: number, leftX: number, rightX: number) {
    const x = (leftX + rightX) / 2;
    const y = maxDepth === 0 ? height / 2 - 20 : topY + depth[u] * levelStep;
    pos[u] = { x, y };
    if (children[u].length === 0) return;

    let curX = leftX;
    const span = rightX - leftX;
    for (const v of children[u]) {
      const share = (leafCount[v] / leafCount[u]) * span;
      place(v, curX, curX + share);
      curX += share;
    }
  }

  place(root, padX, width - padX);
  return pos;
}

/**
 * Maps hierarchical tree nodes into natural 3D forest clearing coordinates
 * while keeping tree connectivity visually clear from both aerial and ground views.
 */
function compute3DForestLayout(
  n: number,
  root: number,
  _children: number[][],
  _depth: number[],
  positions2D: Record<number, NodePosition2D>
): Record<number, NodePosition3D> {
  const pos3D: Record<number, NodePosition3D> = {};
  const spread = n <= 5 ? 36 : n <= 10 ? 44 : n <= 18 ? 52 : 60;

  for (let u = 1; u <= n; u++) {
    const p2 = positions2D[u];
    const nx = ((p2.x - 460) / 420) * (spread * 0.55);
    const nz = ((p2.y - 260) / 230) * (spread * 0.48);
    // Slight deterministic organic offset so chains don't look artificially ruler-straight in 3D
    const jitterX = u === root ? 0 : Math.sin(u * 2.13) * 1.4;
    const jitterZ = u === root ? 0 : Math.cos(u * 1.77) * 1.4;
    const x = Number((nx + jitterX).toFixed(2));
    const z = Number((nz + jitterZ).toFixed(2));
    const y = getTerrainHeight(x, z);
    pos3D[u] = { x, y, z };
  }
  return pos3D;
}

/**
 * Deterministic seeded PRNG (Mulberry32) so random forest generation is reproducible.
 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRandomTreeInputs(
  n: number,
  seed: number,
  allowNegative = false
): { benefits: number[]; edges: TreeEdge[] } {
  const rng = createSeededRng(seed);
  const benefits: number[] = [];
  for (let i = 1; i <= n; i++) {
    if (allowNegative && rng() < 0.28) {
      benefits.push(-(Math.floor(rng() * 12) + 2));
    } else {
      benefits.push(Math.floor(rng() * 26) + 4);
    }
  }

  const edges: TreeEdge[] = [];
  for (let v = 2; v <= n; v++) {
    // Bias slightly toward branching (not pure long chains) for realistic forest topology
    const maxParent = v - 1;
    const u = Math.max(1, Math.floor(rng() * maxParent) + 1);
    edges.push({ u, v });
  }
  return { benefits, edges };
}
