import { FastForward, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';

export function PlaybackControls() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const currentStepIndex = useSimulationStore((s) => s.currentStepIndex);
  const totalSteps = useSimulationStore((s) => s.bundle.dpResult.steps.length);
  const speedMs = useSimulationStore((s) => s.speedMs);

  const play = useSimulationStore((s) => s.play);
  const pause = useSimulationStore((s) => s.pause);
  const nextStep = useSimulationStore((s) => s.nextStep);
  const prevStep = useSimulationStore((s) => s.prevStep);
  const restartAlgorithm = useSimulationStore((s) => s.restartAlgorithm);
  const jumpToFinal = useSimulationStore((s) => s.jumpToFinal);
  const setSpeedMs = useSimulationStore((s) => s.setSpeedMs);

  const progress = totalSteps <= 1 ? 100 : Math.round((currentStepIndex / (totalSteps - 1)) * 100);

  return (
    <div className="glass-panel rounded-xl p-3 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onClick={restartAlgorithm}
            className="px-2.5 py-1.5 rounded-lg bg-forest-green border border-forest-soft/20 text-forest-soft hover:text-forest-ink text-xs flex items-center gap-1"
            title="Start animation from Step 1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>

          <button
            onClick={prevStep}
            disabled={currentStepIndex <= 0}
            className="px-2 py-1.5 rounded-lg bg-forest-green border border-forest-soft/20 text-forest-soft hover:text-forest-ink disabled:opacity-40 text-xs flex items-center gap-1"
            title="Previous Step"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={isPlaying ? pause : play}
            className="px-3.5 py-1.5 rounded-lg bg-forest-amber text-[#110A06] font-bold text-xs flex items-center gap-1.5 hover:brightness-110 transition-all shadow-glow-amber"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : currentStepIndex >= totalSteps - 1 ? 'Replay' : 'Play'}</span>
          </button>

          <button
            onClick={nextStep}
            disabled={currentStepIndex >= totalSteps - 1}
            className="px-2 py-1.5 rounded-lg bg-forest-green border border-forest-soft/20 text-forest-soft hover:text-forest-ink disabled:opacity-40 text-xs flex items-center gap-1"
            title="Next Step"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={jumpToFinal}
            className="px-2.5 py-1.5 rounded-lg bg-forest-neon/15 border border-forest-neon/40 text-forest-neon text-xs font-semibold flex items-center gap-1 hover:bg-forest-neon/25"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Final</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-forest-soft/75">Speed</span>
            <input
              type="range"
              min={150}
              max={1500}
              step={50}
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              className="w-20 accent-forest-amber"
            />
          </div>
          <span className="px-2.5 py-1 rounded-md bg-forest-black border border-forest-soft/20 font-mono text-forest-amber font-bold">
            {currentStepIndex + 1} / {totalSteps}
          </span>
        </div>
      </div>

      <div className="w-full h-1.5 rounded-full bg-forest-black overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-forest-amber to-forest-neon transition-all duration-200"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
