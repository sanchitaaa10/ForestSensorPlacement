import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NodeVisualStatus } from '../../algorithms/treeDP';
import { STATUS_COLORS } from '../../utils/visualization';

interface IoTSensorNodeProps {
  nodeId: number;
  position: { x: number; y: number; z: number };
  status: NodeVisualStatus | 'conflict';
  isInspectorSelected: boolean;
  showCoverage: boolean;
  coverageRadius: number;
  onSelect: (id: number) => void;
}

export function IoTSensorNode({
  nodeId,
  position,
  status,
  isInspectorSelected,
  showCoverage,
  coverageRadius,
  onSelect,
}: IoTSensorNodeProps) {
  const [hovered, setHovered] = useState(false);
  const beaconRef = useRef<THREE.Mesh>(null);
  const wave1Ref = useRef<THREE.Mesh>(null);
  const wave2Ref = useRef<THREE.Mesh>(null);
  const domeRef = useRef<THREE.Mesh>(null);

  const color = STATUS_COLORS[status];
  const isActiveSensor = status === 'selected' || status === 'conflict';
  const isProcessing = status === 'processing' || status === 'candidate';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (beaconRef.current) {
      const pulse = isActiveSensor || isProcessing ? 1 + Math.sin(t * 4 + nodeId) * 0.14 : 1;
      beaconRef.current.scale.setScalar(pulse);
    }

    if (wave1Ref.current) {
      const phase1 = (t * 0.65 + nodeId * 0.17) % 1;
      const r1 = 0.6 + phase1 * coverageRadius;
      wave1Ref.current.scale.set(r1, r1, 1);
      const mat1 = wave1Ref.current.material as THREE.MeshBasicMaterial;
      mat1.opacity = (1 - phase1) * (isActiveSensor ? 0.55 : 0.25);
    }

    if (wave2Ref.current) {
      const phase2 = (t * 0.65 + nodeId * 0.17 + 0.5) % 1;
      const r2 = 0.6 + phase2 * coverageRadius;
      wave2Ref.current.scale.set(r2, r2, 1);
      const mat2 = wave2Ref.current.material as THREE.MeshBasicMaterial;
      mat2.opacity = (1 - phase2) * (isActiveSensor ? 0.45 : 0.18);
    }

    if (domeRef.current) {
      domeRef.current.rotation.y = t * 0.25;
    }
  });

  const displayCoverage = (showCoverage || isInspectorSelected) && isActiveSensor;

  return (
    <group
      position={[position.x, position.y, position.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(nodeId);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Ground anchor pad */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.75, 0.92, 0.16, 16]} />
        <meshStandardMaterial color="#10271e" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Selection highlight halo */}
      {isInspectorSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
          <ringGeometry args={[1.1, 1.35, 32]} />
          <meshBasicMaterial color="#36D9FF" transparent opacity={0.95} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Sensor metallic mast */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.15, 2.5, 10]} />
        <meshStandardMaterial color="#587066" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* IoT sensor body / telemetry box */}
      <mesh position={[0, 2.25, 0]} castShadow>
        <boxGeometry args={[0.62, 0.45, 0.62]} />
        <meshStandardMaterial
          color="#0e2a1f"
          metalness={0.55}
          roughness={0.35}
          emissive={color}
          emissiveIntensity={0.18}
        />
      </mesh>

      {/* Solar canopy plate */}
      <mesh position={[0, 2.54, 0]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.82, 0.06, 0.72]} />
        <meshStandardMaterial color="#102a43" metalness={0.7} roughness={0.2} />
      </mesh>

      {/* Glowing status dome beacon */}
      <mesh ref={beaconRef} position={[0, 2.95, 0]}>
        <sphereGeometry args={[hovered || isInspectorSelected ? 0.36 : 0.3, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isActiveSensor ? 2.8 : isProcessing ? 2.2 : 0.75}
          roughness={0.18}
        />
      </mesh>

      {/* Nighttime illumination point light around active/checking sensors */}
      {(isActiveSensor || isProcessing) && (
        <pointLight
          position={[0, 3.1, 0]}
          color={color}
          intensity={status === 'selected' ? 15 : status === 'conflict' ? 12 : 8.5}
          distance={Math.max(14, coverageRadius * 2.6)}
          decay={1.35}
        />
      )}

      {/* Soft lantern halo sphere around glowing sensor head */}
      {(isActiveSensor || isProcessing) && (
        <mesh position={[0, 2.95, 0]}>
          <sphereGeometry args={[0.72, 16, 16]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={status === 'selected' ? 0.3 : 0.22}
          />
        </mesh>
      )}

      {/* Animated concentric wireless signal rings */}
      {(isActiveSensor || isProcessing) && (
        <>
          <mesh ref={wave1Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.28, 0]}>
            <ringGeometry args={[0.88, 1.0, 48]} />
            <meshBasicMaterial color={color} transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh ref={wave2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
            <ringGeometry args={[0.88, 1.0, 48]} />
            <meshBasicMaterial color={color} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </>
      )}

      {/* Semi-transparent coverage radius sphere & ground disc */}
      {displayCoverage && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.24, 0]}>
            <circleGeometry args={[coverageRadius, 48]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={status === 'conflict' ? 0.28 : 0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh ref={domeRef} position={[0, 0.2, 0]}>
            <sphereGeometry args={[coverageRadius, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.08}
              wireframe
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
