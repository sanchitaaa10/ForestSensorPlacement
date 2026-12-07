import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, GitCompare, PieChart as PieIcon } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#1B110B',
  border: '1px solid rgba(245, 158, 11, 0.35)',
  borderRadius: '10px',
  color: '#FFF7ED',
  fontSize: '12px',
};

export function ForestCharts() {
  const analytics = useSimulationStore((s) => s.analytics);

  const selectionData = [
    { name: 'Lights ON', value: analytics.selectedCount, color: '#4ADE80' },
    { name: 'Spots OFF', value: analytics.rejectedCount, color: '#64748B' },
  ];

  const perNodeData = analytics.dpProgressData.map((d) => ({
    spot: d.node.replace('N', 'Spot '),
    'If ON': d.SelectedDP,
    'If OFF': d.NotSelectedDP,
  }));

  const strategyData = analytics.comparisonChartData.map((row) => ({
    metric: row.metric === 'Total Benefit' ? 'Score' : row.metric,
    'Tree DP': row.TreeDP,
    Greedy: row.Greedy,
    Random: row.Unoptimized,
  }));

  return (
    <section className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <h2 className="text-sm font-bold text-forest-ink tracking-tight">
            Live Forest Analytics &amp; Comparison
          </h2>
          <p className="text-xs text-forest-soft/75">
            Updates automatically when you switch between 5 Nodes, 7 Nodes, or Customize.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono text-forest-soft">
          <span>
            Tree DP Score: <strong className="text-forest-neon">{analytics.optimizedBenefit} pts</strong>
          </span>
          <span>·</span>
          <span>
            Greedy Score: <strong className="text-forest-amber">{analytics.greedyBenefit} pts</strong>
          </span>
          <span>·</span>
          <span>
            Random Clashes: <strong className="text-forest-red">{analytics.unoptimizedViolations}</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Chart 1: Lights ON vs OFF */}
        <div className="glass-panel rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-forest-amber flex items-center gap-1.5">
              <PieIcon className="w-3.5 h-3.5" />
              <span>Sensors ON vs OFF</span>
            </h3>
            <span className="text-[11px] font-mono text-forest-neon font-bold">
              {analytics.selectedCount} / {analytics.totalCandidates} ON
            </span>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={selectionData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                  stroke="#110A06"
                  strokeWidth={2}
                >
                  {selectionData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                <Legend
                  verticalAlign="bottom"
                  height={28}
                  wrapperStyle={{ fontSize: '11px', color: '#DFCDBA' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: ON vs OFF Score per Spot */}
        <div className="glass-panel rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-forest-amber flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Score Choice Per Spot (ON vs OFF)</span>
            </h3>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perNodeData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(223,205,186,0.1)" />
                <XAxis dataKey="spot" stroke="#DFCDBA" fontSize={10} tickLine={false} />
                <YAxis stroke="#DFCDBA" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#DFCDBA' }} />
                <Bar dataKey="If ON" fill="#4ADE80" radius={[4, 4, 0, 0]} />
                <Bar dataKey="If OFF" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Tree DP vs Greedy vs Random */}
        <div className="glass-panel rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-forest-amber flex items-center gap-1.5">
              <GitCompare className="w-3.5 h-3.5" />
              <span>Tree DP vs Greedy vs Random</span>
            </h3>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={strategyData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(223,205,186,0.1)" />
                <XAxis dataKey="metric" stroke="#DFCDBA" fontSize={10} tickLine={false} />
                <YAxis stroke="#DFCDBA" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#DFCDBA' }} />
                <Bar dataKey="Tree DP" fill="#4ADE80" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Greedy" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Random" fill="#F87171" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
