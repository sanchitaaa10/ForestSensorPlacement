import { useEffect, useState } from 'react';
import { Play, Shuffle, SlidersHorizontal, Sparkles, TreePine } from 'lucide-react';
import { TreeEdge } from '../algorithms/treeBuilder';
import { ForestCharts } from '../components/charts/ForestCharts';
import { ForestCanvas } from '../components/forest/ForestCanvas';
import { PlaybackControls } from '../components/graph/PlaybackControls';
import { TreeDPGraph } from '../components/graph/TreeDPGraph';
import { useAlgorithmPlayback } from '../hooks/useAlgorithm';
import { useSimulationStore } from '../store/simulationStore';

function formatEdgesText(edges: TreeEdge[]): string {
  return edges.map((e) => `${e.u} ${e.v}`).join('\n');
}

export default function ForestDashboard() {
  useAlgorithmPlayback();

  const scenarioId = useSimulationStore((s) => s.scenarioId);
  const graph = useSimulationStore((s) => s.graph);
  const bundle = useSimulationStore((s) => s.bundle);
  const currentStepIndex = useSimulationStore((s) => s.currentStepIndex);
  const coverageRadius = useSimulationStore((s) => s.coverageRadius);
  const selectedInspectorNode = useSimulationStore((s) => s.selectedInspectorNode);
  const showUnoptimizedOverlay = useSimulationStore((s) => s.showUnoptimizedOverlay);
  const validationError = useSimulationStore((s) => s.validationError);

  const selectScenario = useSimulationStore((s) => s.selectScenario);
  const applyCustomTree = useSimulationStore((s) => s.applyCustomTree);
  const generateRandomForest = useSimulationStore((s) => s.generateRandomForest);
  const setCoverageRadius = useSimulationStore((s) => s.setCoverageRadius);
  const play = useSimulationStore((s) => s.play);

  const [showCustomize, setShowCustomize] = useState(false);
  const [customN, setCustomN] = useState(graph.n);
  const [benefitsInput, setBenefitsInput] = useState(graph.benefits.slice(1).join(' '));
  const [edgesInput, setEdgesInput] = useState(formatEdgesText(graph.edges));

  // Keep custom editor synced when switching examples or generating random trees
  useEffect(() => {
    setCustomN(graph.n);
    setBenefitsInput(graph.benefits.slice(1).join(' '));
    setEdgesInput(formatEdgesText(graph.edges));
  }, [graph.n, graph.benefits, graph.edges]);

  const steps = bundle.dpResult.steps;
  const activeStep = steps[currentStepIndex] ?? steps[steps.length - 1];
  const isFinalStep = currentStepIndex >= steps.length - 1;

  const activeSensorsCount = showUnoptimizedOverlay
    ? bundle.unoptimized.selectedSites.length
    : activeStep.selectedSoFar.length;

  const activeClashes = showUnoptimizedOverlay
    ? bundle.unoptimized.interference.conflictCount
    : 0;

  const focusNodeId = activeStep.activeNode ?? selectedInspectorNode ?? graph.root;
  const focusOn = activeStep.dpSelected[focusNodeId];
  const focusOff = activeStep.dpNotSelected[focusNodeId];

  const handleLoadExample = (id: 'example_5' | 'example_7') => {
    selectScenario(id);
  };

  const handleRandomize = (nodeCount: number) => {
    generateRandomForest(nodeCount, false);
    play();
  };

  const handleApplyCustom = () => {
    const parsedBenefits = benefitsInput
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);

    const parsedEdges: TreeEdge[] = edgesInput
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(/[\s,-]+/).map(Number);
        return { u: parts[0], v: parts[1] };
      });

    const ok = applyCustomTree(customN, parsedBenefits, parsedEdges, 1);
    if (ok) {
      play();
    }
  };

  return (
    <div className="min-h-screen bg-forest-black bg-topo-grid text-forest-soft">
      <div className="max-w-[1460px] mx-auto px-4 md:px-6 py-4 space-y-4">
        {/* Top Header + Example Switcher (5 Nodes / 7 Nodes / Customize) */}
        <header className="glass-panel rounded-2xl px-4 md:px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-forest-green border border-forest-amber/40 flex items-center justify-center shadow-glow-amber">
              <TreePine className="w-5 h-5 text-forest-amber" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-bold text-forest-ink tracking-tight">
                ForestGuard Night Explorer
              </h1>
              <p className="text-xs text-forest-soft/80">
                Watch Tree DP light up the best forest sensors — connected spots never light together.
              </p>
            </div>
          </div>

          {/* Two Examples + Customize Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleLoadExample('example_5')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                scenarioId === 'example_5'
                  ? 'bg-forest-amber text-[#110A06] border-forest-amber shadow-glow-amber'
                  : 'bg-forest-green/80 border-forest-soft/20 text-forest-ink hover:border-forest-amber/60'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              <span>5 Nodes</span>
            </button>

            <button
              onClick={() => handleLoadExample('example_7')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                scenarioId === 'example_7'
                  ? 'bg-forest-amber text-[#110A06] border-forest-amber shadow-glow-amber'
                  : 'bg-forest-green/80 border-forest-soft/20 text-forest-ink hover:border-forest-amber/60'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              <span>7 Nodes</span>
            </button>

            <button
              onClick={() => setShowCustomize((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                showCustomize || scenarioId === 'custom'
                  ? 'bg-forest-neon/20 border-forest-neon text-forest-neon shadow-glow-green'
                  : 'bg-forest-green/80 border-forest-soft/20 text-forest-ink hover:border-forest-neon/60'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{showCustomize ? 'Hide Customize' : 'Customize'}</span>
            </button>
          </div>

          {/* Compact Live Summary Metrics */}
          <div className="flex items-center gap-2 text-xs font-mono">
            <div className="px-3 py-1.5 rounded-xl bg-forest-black/80 border border-forest-neon/35 text-forest-neon font-bold">
              Lights ON: {activeSensorsCount}/{graph.n}
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-forest-black/80 border border-forest-amber/35 text-forest-amber font-bold">
              Best Score: {bundle.dpResult.maxBenefit} pts
            </div>
            <div
              className={`px-3 py-1.5 rounded-xl bg-forest-black/80 border font-bold ${
                activeClashes > 0
                  ? 'border-forest-red/50 text-forest-red'
                  : 'border-forest-soft/20 text-forest-soft'
              }`}
            >
              Clashes: {activeClashes}
            </div>
          </div>
        </header>

        {/* Optional Customization Drawer */}
        {showCustomize && (
          <section className="glass-panel-bright rounded-2xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-forest-ink flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-forest-amber" />
                  <span>Customize Your Night Forest</span>
                </h2>
                <p className="text-xs text-forest-soft/80">
                  Pick any node count for a random tree, or edit spot points and connections yourself.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[5, 7, 9, 12].map((count) => (
                  <button
                    key={count}
                    onClick={() => handleRandomize(count)}
                    className="px-3 py-1.5 rounded-lg bg-forest-black border border-forest-soft/20 hover:border-forest-amber text-xs font-semibold text-forest-ink flex items-center gap-1.5 transition-all"
                  >
                    <Shuffle className="w-3 h-3 text-forest-amber" />
                    <span>Random {count} Nodes</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-forest-amber">
                  Nodes (2–20)
                </label>
                <input
                  type="number"
                  min={2}
                  max={20}
                  value={customN}
                  onChange={(e) => setCustomN(Math.max(2, Math.min(20, Number(e.target.value) || 2)))}
                  className="w-full px-3 py-2 rounded-lg bg-forest-black border border-forest-soft/25 text-forest-ink font-mono text-xs focus:outline-none focus:border-forest-amber"
                />
                <div className="pt-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-forest-soft/80">Sensor Light</span>
                    <span className="font-mono text-forest-amber font-bold">
                      {coverageRadius.toFixed(1)}m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={10}
                    step={0.2}
                    value={coverageRadius}
                    onChange={(e) => setCoverageRadius(Number(e.target.value))}
                    className="w-full accent-forest-amber"
                  />
                </div>
              </div>

              <div className="md:col-span-4 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-forest-amber">
                  Spot Values (1 to {customN})
                </label>
                <input
                  type="text"
                  value={benefitsInput}
                  onChange={(e) => setBenefitsInput(e.target.value)}
                  placeholder="e.g. 12 18 9 14 10"
                  className="w-full px-3 py-2 rounded-lg bg-forest-black border border-forest-soft/25 text-forest-ink font-mono text-xs focus:outline-none focus:border-forest-amber"
                />
                <p className="text-[11px] text-forest-soft/70">
                  Space-separated points for Location 1 through {customN}.
                </p>
              </div>

              <div className="md:col-span-4 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-forest-amber">
                  Connections (one &quot;u v&quot; pair per line)
                </label>
                <textarea
                  rows={3}
                  value={edgesInput}
                  onChange={(e) => setEdgesInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-forest-black border border-forest-soft/25 text-forest-ink font-mono text-xs focus:outline-none focus:border-forest-amber resize-none"
                />
              </div>

              <div className="md:col-span-2 flex flex-col gap-2 md:pt-5">
                <button
                  onClick={handleApplyCustom}
                  className="w-full py-2.5 px-4 rounded-xl bg-forest-neon text-[#110A06] font-bold text-xs shadow-glow-green hover:brightness-110 transition-all"
                >
                  Apply &amp; Animate
                </button>
                {validationError && (
                  <p className="text-[11px] text-forest-red leading-tight">{validationError}</p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Main Stage: Nighttime 3D Forest (Left) + Live Tree Animation (Right) */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Nighttime 3D Forest Canvas */}
          <section className="lg:col-span-7 space-y-2.5">
            <ForestCanvas heightClass="h-[550px]" />

            {/* Simple 1-line Legend */}
            <div className="glass-panel rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5 text-forest-ink font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-forest-neon shadow-glow-green" />
                  Green = Light ON
                </span>
                <span className="flex items-center gap-1.5 text-forest-ink font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-forest-cyan" />
                  Blue = Checking
                </span>
                <span className="flex items-center gap-1.5 text-forest-ink font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FACC15]" />
                  Yellow = Waiting
                </span>
                <span className="flex items-center gap-1.5 text-forest-ink font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#64748B]" />
                  Gray = OFF
                </span>
                <span className="flex items-center gap-1.5 text-forest-ink font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-forest-red" />
                  Red = Clash
                </span>
              </div>
            </div>
          </section>

          {/* Animated 2D Tree + Step Controls */}
          <section className="lg:col-span-5 space-y-3">
            <PlaybackControls />

            <TreeDPGraph compact />

            {/* Live Simple Step Explanation */}
            <div className="glass-panel rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-forest-amber">
                  Step {currentStepIndex + 1} of {steps.length} ·{' '}
                  {activeStep.phase === 'POSTORDER' || activeStep.phase === 'DP_TRANSITION'
                    ? 'Checking Branch'
                    : activeStep.phase === 'BACKTRACKING'
                      ? 'Lighting Winners'
                      : isFinalStep || activeStep.phase === 'FINAL_RESULT'
                        ? 'Final Light Plan'
                        : 'Setup'}
                </span>
                <span className="text-[11px] font-mono text-forest-ink font-semibold">
                  Location {focusNodeId}{' '}
                  {focusOn !== null ? `(ON: ${focusOn} / OFF: ${focusOff})` : ''}
                </span>
              </div>

              <p className="text-xs text-forest-ink leading-relaxed">{activeStep.description}</p>

              {isFinalStep && (
                <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                  <span className="text-forest-soft">Sensors Lighted:</span>
                  {bundle.dpResult.selectedSites.map((id) => (
                    <span
                      key={id}
                      className="px-2 py-0.5 rounded-md bg-forest-neon/20 border border-forest-neon/40 text-forest-neon font-bold"
                    >
                      Spot {id} (+{graph.benefits[id]})
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>

        {/* Live Charts Below */}
        <ForestCharts />
      </div>
    </div>
  );
}
