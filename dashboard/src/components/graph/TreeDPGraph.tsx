import { useSimulationStore } from '../../store/simulationStore';
import { STATUS_COLORS } from '../../utils/visualization';

interface TreeDPGraphProps {
  compact?: boolean;
}

export function TreeDPGraph({ compact = false }: TreeDPGraphProps) {
  const graph = useSimulationStore((s) => s.graph);
  const bundle = useSimulationStore((s) => s.bundle);
  const currentStepIndex = useSimulationStore((s) => s.currentStepIndex);
  const selectedInspectorNode = useSimulationStore((s) => s.selectedInspectorNode);
  const setInspectorNode = useSimulationStore((s) => s.setInspectorNode);

  const step =
    bundle.dpResult.steps[currentStepIndex] ??
    bundle.dpResult.steps[bundle.dpResult.steps.length - 1];
  const nodeRadius = graph.n > 18 ? 19 : graph.n > 10 ? 22 : 26;

  return (
    <div className="glass-panel rounded-xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-forest-amber">
            Live Tree Animation
          </h3>
          <p className="text-[11px] text-forest-soft/80">
            Green = Light ON · Blue = Checking · Yellow = Waiting · Gray = OFF
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-forest-black/80 border border-forest-soft/20 text-forest-ink whitespace-nowrap shrink-0">
          {step.title}
        </span>
      </div>

      <div
        className={`w-full ${
          compact ? 'h-[320px]' : 'h-[400px]'
        } bg-[#140D08] rounded-lg border border-forest-soft/15 overflow-hidden`}
      >
        <svg viewBox="0 0 920 520" className="w-full h-full">
          {/* Edges */}
          {graph.edges.map(({ u, v }) => {
            const p1 = graph.positions2D[u];
            const p2 = graph.positions2D[v];
            if (!p1 || !p2) return null;

            const isActive =
              step.activeEdge &&
              ((step.activeEdge.u === u && step.activeEdge.v === v) ||
                (step.activeEdge.u === v && step.activeEdge.v === u));

            const bothInactive =
              step.nodeStatuses[u] === 'rejected' && step.nodeStatuses[v] === 'rejected';

            return (
              <line
                key={`${u}-${v}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={isActive ? '#38BDF8' : bothInactive ? '#475569' : '#8C7057'}
                strokeWidth={isActive ? 4 : 2.2}
                strokeOpacity={isActive ? 1 : bothInactive ? 0.35 : 0.72}
                strokeDasharray={isActive ? '6 4' : undefined}
                className={isActive ? 'animate-dash-travel' : undefined}
              />
            );
          })}

          {/* Nodes */}
          {Array.from({ length: graph.n }, (_, idx) => idx + 1).map((u) => {
            const pos = graph.positions2D[u];
            if (!pos) return null;

            const status = step.nodeStatuses[u] ?? 'inactive';
            const color = STATUS_COLORS[status];
            const isActiveNode = step.activeNode === u;
            const isChildHighlight = step.activeChildren.includes(u);
            const isSelected = selectedInspectorNode === u;
            const dpSel = step.dpSelected[u];
            const dpNot = step.dpNotSelected[u];

            return (
              <g
                key={u}
                transform={`translate(${pos.x}, ${pos.y})`}
                onClick={() => setInspectorNode(u)}
                className="cursor-pointer"
              >
                {status === 'selected' && (
                  <circle
                    r={nodeRadius + 6}
                    fill="none"
                    stroke="#4ADE80"
                    strokeWidth={2.2}
                    className="animate-signal-ring"
                  />
                )}

                {(isActiveNode || isSelected) && (
                  <circle
                    r={nodeRadius + 7}
                    fill="none"
                    stroke={isActiveNode ? '#38BDF8' : '#F59E0B'}
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                )}

                <circle
                  r={nodeRadius}
                  fill={
                    isActiveNode
                      ? '#172554'
                      : status === 'selected'
                        ? '#14532D'
                        : status === 'rejected'
                          ? '#1E293B'
                          : isChildHighlight
                            ? '#1E3A8A'
                            : '#3B2314'
                  }
                  stroke={isActiveNode ? '#38BDF8' : isChildHighlight ? '#60A5FA' : color}
                  strokeWidth={isActiveNode ? 3.2 : 2.4}
                />

                {u === graph.root && (
                  <g transform={`translate(0, ${-nodeRadius - 11})`}>
                    <rect x={-24} y={-7} width={48} height={14} rx={4} fill="#F59E0B" />
                    <text
                      y={3}
                      textAnchor="middle"
                      fill="#110A06"
                      fontSize="8.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      START
                    </text>
                  </g>
                )}

                <text
                  y={-2}
                  textAnchor="middle"
                  fill="#FFF7ED"
                  fontSize={graph.n > 18 ? '10' : '12'}
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {u}
                </text>
                <text
                  y={11}
                  textAnchor="middle"
                  fill={status === 'selected' ? '#86EFAC' : '#FCD34D'}
                  fontSize={graph.n > 18 ? '8.5' : '9.5'}
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  +{graph.benefits[u]}
                </text>

                {graph.n <= 20 && (
                  <g transform={`translate(0, ${nodeRadius + 13})`}>
                    <rect
                      x={-48}
                      y={-9}
                      width={96}
                      height={17}
                      rx={4}
                      fill="#1B110B"
                      stroke={dpSel !== null ? color : '#5C4332'}
                      strokeWidth={1.2}
                    />
                    <text
                      y={2.5}
                      textAnchor="middle"
                      fill="#FFF7ED"
                      fontSize="8.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {dpSel === null ? 'ON:· OFF:·' : `ON:${dpSel} OFF:${dpNot}`}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
