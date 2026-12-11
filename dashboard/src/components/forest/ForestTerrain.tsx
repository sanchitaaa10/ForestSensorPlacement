import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeededRng, getTerrainHeight, TreeGraph } from '../../algorithms/treeBuilder';

interface ForestTerrainProps {
  graph: TreeGraph;
  treeDensity: number;
  seed: number;
}

interface TreeInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  hueShift: number;
}

export function ForestTerrain({ graph, treeDensity, seed }: ForestTerrainProps) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const tier1Ref = useRef<THREE.InstancedMesh>(null);
  const tier2Ref = useRef<THREE.InstancedMesh>(null);
  const tier3Ref = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  // Procedural terrain mesh with elevation and mossy forest vertex colors
  const terrainGeometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(140, 140, 88, 88);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cLow = new THREE.Color('#1c3822');
    const cMid = new THREE.Color('#274a2e');
    const cHigh = new THREE.Color('#325c3a');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const t = Math.max(0, Math.min(1, (y + 2.0) / 4.0));
      if (t < 0.5) {
        tmp.lerpColors(cLow, cMid, t * 2);
      } else {
        tmp.lerpColors(cMid, cHigh, (t - 0.5) * 2);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    return geom;
  }, []);

  // Terrain-following square grid lines (avoids flat gridHelper clipping through hills)
  const terrainGridGeometry = useMemo(() => {
    const half = 65;
    const step = 2.5;
    const subStep = 1.25;
    const pts: number[] = [];

    for (let x = -half; x <= half; x += step) {
      for (let z = -half; z < half; z += subStep) {
        const zNext = Math.min(half, z + subStep);
        pts.push(x, getTerrainHeight(x, z) + 0.05, z);
        pts.push(x, getTerrainHeight(x, zNext) + 0.05, zNext);
      }
    }
    for (let z = -half; z <= half; z += step) {
      for (let x = -half; x < half; x += subStep) {
        const xNext = Math.min(half, x + subStep);
        pts.push(x, getTerrainHeight(x, z) + 0.05, z);
        pts.push(xNext, getTerrainHeight(xNext, z) + 0.05, z);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geom;
  }, []);

  // Generate realistic instanced pine trees avoiding direct collision with sensor clearings
  const { trees, rocks } = useMemo(() => {
    const rng = createSeededRng(seed + 42);
    const sensorCoords = Object.values(graph.positions3D);
    const treeList: TreeInstance[] = [];
    const rockList: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number }> = [];

    let attempts = 0;
    while (treeList.length < treeDensity && attempts < treeDensity * 5) {
      attempts++;
      const x = (rng() - 0.5) * 114;
      const z = (rng() - 0.5) * 114;

      // Leave small natural clearing around each candidate sensor tower
      let nearSensor = false;
      for (const s of sensorCoords) {
        const dx = x - s.x;
        const dz = z - s.z;
        if (dx * dx + dz * dz < 9.5) {
          nearSensor = true;
          break;
        }
      }
      if (nearSensor) continue;

      const y = getTerrainHeight(x, z);
      treeList.push({
        x,
        y,
        z,
        scale: 0.72 + rng() * 0.95,
        rotY: rng() * Math.PI * 2,
        hueShift: rng(),
      });
    }

    const rockCount = Math.min(90, Math.floor(treeDensity * 0.25));
    for (let i = 0; i < rockCount; i++) {
      const x = (rng() - 0.5) * 105;
      const z = (rng() - 0.5) * 105;
      const tooClose = sensorCoords.some((s) => (x - s.x) ** 2 + (z - s.z) ** 2 < 5);
      if (tooClose) continue;
      const y = getTerrainHeight(x, z);
      rockList.push({
        x,
        y: y + 0.12,
        z,
        sx: 0.4 + rng() * 0.8,
        sy: 0.28 + rng() * 0.5,
        sz: 0.4 + rng() * 0.75,
        rot: rng() * Math.PI * 2,
      });
    }

    return { trees: treeList, rocks: rockList };
  }, [graph.positions3D, treeDensity, seed]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    trees.forEach((t, i) => {
      // Trunk
      dummy.position.set(t.x, t.y + 1.05 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      // Foliage Tier 1 (Bottom wide)
      dummy.position.set(t.x, t.y + 2.4 * t.scale, t.z);
      dummy.updateMatrix();
      tier1Ref.current?.setMatrixAt(i, dummy.matrix);

      // Foliage Tier 2 (Mid)
      dummy.position.set(t.x, t.y + 3.55 * t.scale, t.z);
      dummy.updateMatrix();
      tier2Ref.current?.setMatrixAt(i, dummy.matrix);

      // Foliage Tier 3 (Crown)
      dummy.position.set(t.x, t.y + 4.55 * t.scale, t.z);
      dummy.updateMatrix();
      tier3Ref.current?.setMatrixAt(i, dummy.matrix);

      // Subtle natural forest green tint per tree
      color.setHSL(0.39 + (t.hueShift - 0.5) * 0.06, 0.48, 0.14 + t.hueShift * 0.08);
      tier1Ref.current?.setColorAt(i, color);
      tier2Ref.current?.setColorAt(i, color.clone().offsetHSL(0, 0, 0.03));
      tier3Ref.current?.setColorAt(i, color.clone().offsetHSL(0, 0, 0.06));
    });

    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (tier1Ref.current) {
      tier1Ref.current.instanceMatrix.needsUpdate = true;
      if (tier1Ref.current.instanceColor) tier1Ref.current.instanceColor.needsUpdate = true;
    }
    if (tier2Ref.current) {
      tier2Ref.current.instanceMatrix.needsUpdate = true;
      if (tier2Ref.current.instanceColor) tier2Ref.current.instanceColor.needsUpdate = true;
    }
    if (tier3Ref.current) {
      tier3Ref.current.instanceMatrix.needsUpdate = true;
      if (tier3Ref.current.instanceColor) tier3Ref.current.instanceColor.needsUpdate = true;
    }

    rocks.forEach((r, i) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(0.2, r.rot, 0.1);
      dummy.scale.set(r.sx, r.sy, r.sz);
      dummy.updateMatrix();
      rockRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (rockRef.current) rockRef.current.instanceMatrix.needsUpdate = true;
  }, [trees, rocks]);

  // Ambient floating canopy particles (fireflies / bioluminescent spores)
  const particlePositions = useMemo(() => {
    const rng = createSeededRng(seed + 999);
    const count = 240;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rng() - 0.5) * 90;
      arr[i * 3 + 1] = 1.5 + rng() * 10;
      arr[i * 3 + 2] = (rng() - 0.5) * 90;
    }
    return arr;
  }, [seed]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (particlesRef.current) {
      particlesRef.current.rotation.y = t * 0.015;
      particlesRef.current.position.y = Math.sin(t * 0.4) * 0.25;
    }
  });

  return (
    <group>
      {/* Displaced forest ground */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.94} metalness={0.04} />
      </mesh>

      {/* Terrain-following nighttime forest grid (hugs every hill cleanly) */}
      <lineSegments geometry={terrainGridGeometry}>
        <lineBasicMaterial color="#2f5a38" transparent opacity={0.48} />
      </lineSegments>

      {/* Instanced Trunks */}
      <instancedMesh key={`trunk-${trees.length}`} ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.28, 2.2, 7]} />
        <meshStandardMaterial color="#2b1b12" roughness={0.95} />
      </instancedMesh>

      {/* Instanced Canopy Tiers */}
      <instancedMesh key={`t1-${trees.length}`} ref={tier1Ref} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[1.65, 2.2, 8]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh key={`t2-${trees.length}`} ref={tier2Ref} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[1.25, 1.95, 8]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh key={`t3-${trees.length}`} ref={tier3Ref} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[0.82, 1.6, 8]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>

      {/* Instanced Rocks */}
      {rocks.length > 0 && (
        <instancedMesh key={`rock-${rocks.length}`} ref={rockRef} args={[undefined, undefined, rocks.length]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.9, 0]} />
          <meshStandardMaterial color="#2c3e36" roughness={0.9} flatShading />
        </instancedMesh>
      )}

      {/* Atmospheric Particles */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particlePositions.length / 3}
            array={particlePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#FDE68A"
          size={0.32}
          transparent
          opacity={0.9}
          sizeAttenuation
        />
      </points>
    </group>
  );
}
