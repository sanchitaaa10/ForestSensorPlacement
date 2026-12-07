import { useMemo } from 'react';
import * as THREE from 'three';
import { TreeGraph } from '../../algorithms/treeBuilder';
import { InterferenceConflict } from '../../algorithms/interferenceChecker';

interface TreeConnections3DProps {
  graph: TreeGraph;
  activeEdge: { u: number; v: number } | null;
  conflicts: InterferenceConflict[];
  showInterferenceFocus: boolean;
}

const UP = new THREE.Vector3(0, 1, 0);

function EdgeSegment({
  start,
  end,
  color,
  radius,
  opacity,
}: {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  radius: number;
  opacity: number;
}) {
  const { midpoint, length, quaternion } = useMemo(() => {
    const vStart = new THREE.Vector3(...start);
    const vEnd = new THREE.Vector3(...end);
    const dir = new THREE.Vector3().subVectors(vEnd, vStart);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(vStart, vEnd).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
    return { midpoint: mid, length: len, quaternion: q };
  }, [start, end]);

  if (length < 0.001) return null;

  return (
    <mesh position={midpoint} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 6]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} />
    </mesh>
  );
}

export function TreeConnections3D({
  graph,
  activeEdge,
  conflicts,
  showInterferenceFocus,
}: TreeConnections3DProps) {
  const conflictSet = useMemo(() => {
    const s = new Set<string>();
    for (const c of conflicts) {
      s.add(c.u < c.v ? `${c.u}-${c.v}` : `${c.v}-${c.u}`);
    }
    return s;
  }, [conflicts]);

  return (
    <group>
      {graph.edges.map(({ u, v }) => {
        const p1 = graph.positions3D[u];
        const p2 = graph.positions3D[v];
        if (!p1 || !p2) return null;

        const key = u < v ? `${u}-${v}` : `${v}-${u}`;
        const isConflict = conflictSet.has(key);
        const isActive =
          activeEdge &&
          ((activeEdge.u === u && activeEdge.v === v) ||
            (activeEdge.u === v && activeEdge.v === u));

        const start: [number, number, number] = [p1.x, p1.y + 2.65, p1.z];
        const end: [number, number, number] = [p2.x, p2.y + 2.65, p2.z];

        const color = isConflict
          ? '#F87171'
          : isActive
            ? '#38BDF8'
            : showInterferenceFocus
              ? '#64748B'
              : '#A6896B';

        return (
          <EdgeSegment
            key={key}
            start={start}
            end={end}
            color={color}
            radius={isConflict ? 0.09 : isActive ? 0.08 : 0.04}
            opacity={isConflict ? 0.95 : isActive ? 0.95 : 0.65}
          />
        );
      })}
    </group>
  );
}
