import { useEffect } from 'react';
import { useSimulationStore } from '../store/simulationStore';

/**
 * Drives automatic step-by-step Tree DP playback across both 3D forest and 2D graph views.
 */
export function useAlgorithmPlayback() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speedMs = useSimulationStore((s) => s.speedMs);
  const currentStepIndex = useSimulationStore((s) => s.currentStepIndex);
  const steps = useSimulationStore((s) => s.bundle.dpResult.steps);

  useEffect(() => {
    if (!isPlaying) return;
    if (currentStepIndex >= steps.length - 1) {
      useSimulationStore.getState().pause();
      return;
    }

    const timer = window.setTimeout(() => {
      const st = useSimulationStore.getState();
      if (!st.isPlaying) return;
      if (st.currentStepIndex < st.bundle.dpResult.steps.length - 1) {
        useSimulationStore.setState({ currentStepIndex: st.currentStepIndex + 1 });
      } else {
        st.pause();
      }
    }, speedMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, speedMs, currentStepIndex, steps.length]);
}
