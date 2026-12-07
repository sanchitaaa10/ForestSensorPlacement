import { TreeEdge } from '../algorithms/treeBuilder';

export type ScenarioId = 'example_5' | 'example_7' | 'custom';

export interface ForestScenario {
  id: ScenarioId;
  name: string;
  badge: string;
  description: string;
  n: number;
  benefits: number[];
  edges: TreeEdge[];
  root: number;
  coverageRadius: number;
  treeDensity: number;
}

export const FOREST_SCENARIOS: ForestScenario[] = [
  {
    id: 'example_5',
    name: '5 Nodes',
    badge: '5 Spots',
    description: 'Simple 5-location forest showing how Tree DP skips a middle spot so two outer spots can light up.',
    n: 5,
    benefits: [12, 18, 9, 14, 10],
    edges: [
      { u: 1, v: 2 },
      { u: 1, v: 3 },
      { u: 2, v: 4 },
      { u: 2, v: 5 },
    ],
    root: 1,
    coverageRadius: 6.6,
    treeDensity: 175,
  },
  {
    id: 'example_7',
    name: '7 Nodes',
    badge: '7 Spots',
    description: 'Balanced 7-location tree showing leaf-to-root decisions across two full forest branches.',
    n: 7,
    benefits: [10, 20, 15, 5, 8, 12, 7],
    edges: [
      { u: 1, v: 2 },
      { u: 1, v: 3 },
      { u: 2, v: 4 },
      { u: 2, v: 5 },
      { u: 3, v: 6 },
      { u: 3, v: 7 },
    ],
    root: 1,
    coverageRadius: 6.2,
    treeDensity: 195,
  },
];
