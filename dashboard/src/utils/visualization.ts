import { NodeVisualStatus } from '../algorithms/treeDP';

export type CameraViewMode = '3d' | 'top' | 'coverage' | 'interference' | 'graph';

export const STATUS_COLORS: Record<NodeVisualStatus | 'conflict', string> = {
  selected: '#4ADE80',   // Bright Green Light = Sensor ON
  rejected: '#64748B',   // Dim Gray = Sensor OFF
  inactive: '#FACC15',   // Warm Yellow = Waiting to be checked
  rooted: '#FACC15',     // Warm Yellow = Waiting to be checked
  processing: '#38BDF8', // Bright Blue = Currently checking
  candidate: '#38BDF8',  // Bright Blue = Currently checking
  conflict: '#F87171',   // Glowing Red = Signal Interference
};

export const STATUS_LABELS: Record<NodeVisualStatus | 'conflict', string> = {
  selected: 'Sensor Light ON',
  rejected: 'Sensor OFF',
  inactive: 'Waiting Spot',
  rooted: 'Waiting Spot',
  processing: 'Checking Now',
  candidate: 'Good Choice So Far',
  conflict: 'Signal Clash!',
};
