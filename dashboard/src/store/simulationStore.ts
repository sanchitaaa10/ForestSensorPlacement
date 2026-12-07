import { create } from 'zustand';
import toast from 'react-hot-toast';
import {
  buildAndValidateTree,
  generateRandomTreeInputs,
  TreeEdge,
  TreeGraph,
} from '../algorithms/treeBuilder';
import { DPStepSnapshot } from '../algorithms/treeDP';
import { OptimizationBundle, runFullOptimization } from '../algorithms/sensorOptimizer';
import { FOREST_SCENARIOS, ScenarioId } from '../data/forestScenarios';
import { buildAnalytics, DashboardAnalytics } from '../utils/metrics';
import { CameraViewMode } from '../utils/visualization';

const PREFS_KEY = 'forestguard_3d_prefs_v1';

interface SavedPrefs {
  speedMs: number;
  coverageRadius: number;
}

function loadPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { speedMs: 650, coverageRadius: 6.2 };
    const parsed = JSON.parse(raw);
    return {
      speedMs: Number(parsed.speedMs) || 650,
      coverageRadius: Number(parsed.coverageRadius) || 6.2,
    };
  } catch {
    return { speedMs: 650, coverageRadius: 6.2 };
  }
}

function savePrefs(prefs: SavedPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

const initialScenario = FOREST_SCENARIOS[0];
const initialPrefs = loadPrefs();

function computeSimulationState(
  n: number,
  benefits: number[],
  edges: TreeEdge[],
  root: number,
  seed: number,
  coverageRadius: number
) {
  const graph = buildAndValidateTree(n, benefits, edges, root);
  const bundle = runFullOptimization(graph, seed);
  const analytics = buildAnalytics(graph, bundle, coverageRadius);
  return { graph, bundle, analytics };
}

const initialComputed = computeSimulationState(
  initialScenario.n,
  initialScenario.benefits,
  initialScenario.edges,
  initialScenario.root,
  101,
  initialPrefs.coverageRadius
);

export interface SimulationState {
  scenarioId: ScenarioId;
  seed: number;
  treeDensity: number;
  coverageRadius: number;
  speedMs: number;

  // Graph & Algorithm Results
  graph: TreeGraph;
  bundle: OptimizationBundle;
  analytics: DashboardAnalytics;
  validationError: string | null;

  // Playback State
  currentStepIndex: number;
  isPlaying: boolean;

  // 3D Camera & Inspector State
  viewMode: CameraViewMode;
  cameraResetCounter: number;
  selectedInspectorNode: number | null;
  showUnoptimizedOverlay: boolean;

  // Derived helper
  getActiveStep: () => DPStepSnapshot;

  // Actions
  selectScenario: (id: ScenarioId) => void;
  applyCustomTree: (
    n: number,
    benefits: number[],
    edges: TreeEdge[],
    root: number,
    treeDensity?: number
  ) => boolean;
  generateRandomForest: (n: number, allowNegative?: boolean) => void;
  setRootNode: (root: number) => void;
  setCoverageRadius: (radius: number) => void;
  setTreeDensity: (density: number) => void;
  setSpeedMs: (ms: number) => void;
  setViewMode: (mode: CameraViewMode) => void;
  triggerCameraReset: () => void;
  setInspectorNode: (nodeId: number | null) => void;
  setShowUnoptimizedOverlay: (val: boolean) => void;

  // Playback Actions
  play: () => void;
  pause: () => void;
  nextStep: () => void;
  prevStep: () => void;
  restartAlgorithm: () => void;
  jumpToFinal: () => void;
  setStepIndex: (idx: number) => void;
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  scenarioId: initialScenario.id,
  seed: 101,
  treeDensity: initialScenario.treeDensity,
  coverageRadius: initialPrefs.coverageRadius,
  speedMs: initialPrefs.speedMs,

  graph: initialComputed.graph,
  bundle: initialComputed.bundle,
  analytics: initialComputed.analytics,
  validationError: null,

  currentStepIndex: 0,
  isPlaying: true,

  viewMode: '3d',
  cameraResetCounter: 0,
  selectedInspectorNode: initialComputed.bundle.dpResult.selectedSites[0] ?? 1,
  showUnoptimizedOverlay: false,

  getActiveStep: () => {
    const { bundle, currentStepIndex } = get();
    const steps = bundle.dpResult.steps;
    const clamped = Math.max(0, Math.min(steps.length - 1, currentStepIndex));
    return steps[clamped];
  },

  selectScenario: (id) => {
    if (id === 'custom') {
      set({ scenarioId: 'custom' });
      return;
    }
    const found = FOREST_SCENARIOS.find((s) => s.id === id);
    if (!found) return;

    const newSeed = Math.floor(Math.random() * 9000) + 100;
    const { graph, bundle, analytics } = computeSimulationState(
      found.n,
      found.benefits,
      found.edges,
      found.root,
      newSeed,
      found.coverageRadius
    );
    savePrefs({ speedMs: get().speedMs, coverageRadius: found.coverageRadius });

    set({
      scenarioId: found.id,
      seed: newSeed,
      treeDensity: found.treeDensity,
      coverageRadius: found.coverageRadius,
      graph,
      bundle,
      analytics,
      validationError: null,
      currentStepIndex: 0,
      isPlaying: true,
      selectedInspectorNode: bundle.dpResult.selectedSites[0] ?? found.root,
      showUnoptimizedOverlay: false,
    });
  },

  applyCustomTree: (n, benefits, edges, root, treeDensity) => {
    try {
      const seed = get().seed;
      const radius = get().coverageRadius;
      const { graph, bundle, analytics } = computeSimulationState(
        n,
        benefits,
        edges,
        root,
        seed,
        radius
      );
      toast.success(`Updated forest (${n} spots) — Best Score: ${bundle.dpResult.maxBenefit} pts`);
      set({
        scenarioId: 'custom',
        treeDensity: treeDensity ?? Math.min(480, Math.max(140, n * 18)),
        graph,
        bundle,
        analytics,
        validationError: null,
        currentStepIndex: bundle.dpResult.steps.length - 1,
        isPlaying: false,
        selectedInspectorNode: bundle.dpResult.selectedSites[0] ?? root,
      });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid tree configuration.';
      toast.error(message);
      set({ validationError: message, isPlaying: false });
      return false;
    }
  },

  generateRandomForest: (n, allowNegative = false) => {
    const safeN = Math.max(1, Math.min(36, Math.round(n)));
    const newSeed = Math.floor(Math.random() * 90000) + 1000;
    const { benefits, edges } = generateRandomTreeInputs(safeN, newSeed, allowNegative);
    const root = Math.min(get().graph.root, safeN);
    const density = Math.min(480, Math.max(150, safeN * 18));
    const { graph, bundle, analytics } = computeSimulationState(
      safeN,
      benefits,
      edges,
      root,
      newSeed,
      get().coverageRadius
    );
    toast.success(`Created new random forest with ${safeN} spots`);
    set({
      scenarioId: 'custom',
      seed: newSeed,
      treeDensity: density,
      graph,
      bundle,
      analytics,
      validationError: null,
      currentStepIndex: bundle.dpResult.steps.length - 1,
      isPlaying: false,
      selectedInspectorNode: bundle.dpResult.selectedSites[0] ?? root,
    });
  },

  setRootNode: (root) => {
    const { graph, seed, coverageRadius } = get();
    const safeRoot = Math.max(1, Math.min(graph.n, Math.round(root)));
    const benefits1Based = graph.benefits.slice(1);
    const { graph: newGraph, bundle, analytics } = computeSimulationState(
      graph.n,
      benefits1Based,
      graph.edges,
      safeRoot,
      seed,
      coverageRadius
    );
    toast.success(`Changed top starting spot to Spot ${safeRoot}`);
    set({
      graph: newGraph,
      bundle,
      analytics,
      validationError: null,
      currentStepIndex: bundle.dpResult.steps.length - 1,
      isPlaying: false,
    });
  },

  setCoverageRadius: (radius) => {
    const { graph, bundle, speedMs } = get();
    const analytics = buildAnalytics(graph, bundle, radius);
    savePrefs({ speedMs, coverageRadius: radius });
    set({ coverageRadius: radius, analytics });
  },

  setTreeDensity: (density) => {
    set({ treeDensity: Math.max(80, Math.min(500, density)) });
  },

  setSpeedMs: (ms) => {
    savePrefs({ speedMs: ms, coverageRadius: get().coverageRadius });
    set({ speedMs: ms });
  },

  setViewMode: (mode) => {
    set({ viewMode: mode });
  },

  triggerCameraReset: () => {
    set((s) => ({ cameraResetCounter: s.cameraResetCounter + 1, viewMode: '3d' }));
  },

  setInspectorNode: (nodeId) => {
    set({ selectedInspectorNode: nodeId });
  },

  setShowUnoptimizedOverlay: (val) => {
    set({ showUnoptimizedOverlay: val });
  },

  play: () => {
    const { currentStepIndex, bundle } = get();
    if (currentStepIndex >= bundle.dpResult.steps.length - 1) {
      set({ currentStepIndex: 0, isPlaying: true });
    } else {
      set({ isPlaying: true });
    }
  },

  pause: () => set({ isPlaying: false }),

  nextStep: () => {
    const { currentStepIndex, bundle } = get();
    const maxIdx = bundle.dpResult.steps.length - 1;
    if (currentStepIndex < maxIdx) {
      set({ currentStepIndex: currentStepIndex + 1, isPlaying: false });
    } else {
      set({ isPlaying: false });
    }
  },

  prevStep: () => {
    const { currentStepIndex } = get();
    if (currentStepIndex > 0) {
      set({ currentStepIndex: currentStepIndex - 1, isPlaying: false });
    }
  },

  restartAlgorithm: () => set({ currentStepIndex: 0, isPlaying: false }),

  jumpToFinal: () => {
    const { bundle } = get();
    set({ currentStepIndex: bundle.dpResult.steps.length - 1, isPlaying: false });
  },

  setStepIndex: (idx) => {
    const maxIdx = get().bundle.dpResult.steps.length - 1;
    set({ currentStepIndex: Math.max(0, Math.min(maxIdx, idx)), isPlaying: false });
  },
}));
