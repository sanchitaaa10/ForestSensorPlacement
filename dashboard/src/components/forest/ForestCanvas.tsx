import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Camera, Eye, Layers, Network, Radio, RotateCcw, ShieldAlert } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { checkInterference } from '../../algorithms/interferenceChecker';
import { NodeVisualStatus } from '../../algorithms/treeDP';
import { CameraViewMode } from '../../utils/visualization';
import { ForestTerrain } from './ForestTerrain';
import { IoTSensorNode } from '../sensors/IoTSensorNode';
import { TreeConnections3D } from '../sensors/TreeConnections3D';

function CameraController({
  viewMode,
  resetCounter,
}: {
  viewMode: CameraViewMode;
  resetCounter: number;
}) {
  const controlsRef = useRef<OrbitControls | null>(null);
  const { camera, gl } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 26, 40));
  const targetLook = useRef(new THREE.Vector3(0, 1.5, 0));
  const animating = useRef(false);

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 8;
    controls.maxDistance = 92;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;

    const handleStart = () => {
      animating.current = false;
    };
    controls.addEventListener('start', handleStart);
    controlsRef.current = controls;

    return () => {
      controls.removeEventListener('start', handleStart);
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl.domElement]);

  useEffect(() => {
    if (viewMode === 'top' || viewMode === 'graph') {
      targetPos.current.set(0, 56, 0.5);
      targetLook.current.set(0, 0, 0);
    } else if (viewMode === 'coverage') {
      targetPos.current.set(14, 34, 28);
      targetLook.current.set(0, 0, 0);
    } else if (viewMode === 'interference') {
      targetPos.current.set(-18, 22, 30);
      targetLook.current.set(0, 1.5, 0);
    } else {
      targetPos.current.set(0, 25, 38);
      targetLook.current.set(0, 1.5, 0);
    }
    animating.current = true;
  }, [viewMode, resetCounter]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (animating.current) {
      const alpha = Math.min(1, delta * 4.5);
      camera.position.lerp(targetPos.current, alpha);
      controls.target.lerp(targetLook.current, alpha);
      if (camera.position.distanceTo(targetPos.current) < 0.2) {
        animating.current = false;
      }
    }
    controls.update();
  });

  return null;
}

function ProjectedLabelSync({
  positions,
  labelRefs,
  conflictPositions,
  conflictRefs,
}: {
  positions: Array<{ id: number; x: number; y: number; z: number }>;
  labelRefs: React.MutableRefObject<Record<number, HTMLDivElement | null>>;
  conflictPositions: Array<{ key: string; x: number; y: number; z: number }>;
  conflictRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
}) {
  const { camera, size } = useThree();
  const vec = useRef(new THREE.Vector3());

  useFrame(() => {
    for (const p of positions) {
      const el = labelRefs.current[p.id];
      if (!el) continue;
      vec.current.set(p.x, p.y + 3.85, p.z).project(camera);
      if (vec.current.z > 1) {
        el.style.opacity = '0';
        continue;
      }
      const px = (vec.current.x * 0.5 + 0.5) * size.width;
      const py = (-vec.current.y * 0.5 + 0.5) * size.height;
      el.style.opacity = '1';
      el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -100%)`;
    }

    for (const c of conflictPositions) {
      const el = conflictRefs.current[c.key];
      if (!el) continue;
      vec.current.set(c.x, c.y, c.z).project(camera);
      if (vec.current.z > 1) {
        el.style.opacity = '0';
        continue;
      }
      const px = (vec.current.x * 0.5 + 0.5) * size.width;
      const py = (-vec.current.y * 0.5 + 0.5) * size.height;
      el.style.opacity = '1';
      el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%)`;
    }
  });

  return null;
}

interface ForestCanvasProps {
  heightClass?: string;
  compactToolbar?: boolean;
}

export function ForestCanvas({ heightClass = 'h-[540px]', compactToolbar = false }: ForestCanvasProps) {
  const graph = useSimulationStore((s) => s.graph);
  const bundle = useSimulationStore((s) => s.bundle);
  const treeDensity = useSimulationStore((s) => s.treeDensity);
  const seed = useSimulationStore((s) => s.seed);
  const coverageRadius = useSimulationStore((s) => s.coverageRadius);
  const currentStepIndex = useSimulationStore((s) => s.currentStepIndex);
  const viewMode = useSimulationStore((s) => s.viewMode);
  const cameraResetCounter = useSimulationStore((s) => s.cameraResetCounter);
  const selectedInspectorNode = useSimulationStore((s) => s.selectedInspectorNode);
  const showUnoptimizedOverlay = useSimulationStore((s) => s.showUnoptimizedOverlay);

  const setViewMode = useSimulationStore((s) => s.setViewMode);
  const triggerCameraReset = useSimulationStore((s) => s.triggerCameraReset);
  const setInspectorNode = useSimulationStore((s) => s.setInspectorNode);
  const setShowUnoptimizedOverlay = useSimulationStore((s) => s.setShowUnoptimizedOverlay);

  const labelRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const conflictRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const activeStep =
    bundle.dpResult.steps[currentStepIndex] ??
    bundle.dpResult.steps[bundle.dpResult.steps.length - 1];

  const unoptConflicts = bundle.unoptimized.interference.conflicts;
  const unoptSet = new Set(bundle.unoptimized.selectedSites);
  const activeConflicts = showUnoptimizedOverlay
    ? unoptConflicts
    : checkInterference(graph.edges, new Set(activeStep.selectedSoFar)).conflicts;

  const conflictNodeSet = new Set<number>();
  for (const c of activeConflicts) {
    conflictNodeSet.add(c.u);
    conflictNodeSet.add(c.v);
  }

  const nodeIds = Array.from({ length: graph.n }, (_, idx) => idx + 1);
  const projectedPositions = nodeIds.map((u) => ({
    id: u,
    x: graph.positions3D[u].x,
    y: graph.positions3D[u].y,
    z: graph.positions3D[u].z,
  }));

  const projectedConflicts = activeConflicts.map((c) => {
    const p1 = graph.positions3D[c.u];
    const p2 = graph.positions3D[c.v];
    return {
      key: `${c.u}-${c.v}`,
      u: c.u,
      v: c.v,
      x: (p1.x + p2.x) / 2,
      y: (p1.y + p2.y) / 2 + 3.4,
      z: (p1.z + p2.z) / 2,
    };
  });

  const toolbarItems: Array<{ mode: CameraViewMode; label: string; icon: typeof Eye }> = [
    { mode: '3d', label: '3D View', icon: Eye },
    { mode: 'top', label: 'Top View', icon: Layers },
    { mode: 'coverage', label: 'Coverage Rings', icon: Radio },
    { mode: 'interference', label: 'Show Clashes', icon: ShieldAlert },
    { mode: 'graph', label: 'Simple Tree', icon: Network },
  ];

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-forest-neon/20 bg-forest-black`}>
      <Canvas
        shadows
        dpr={[1, 1.8]}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        camera={{ position: [0, 25, 38], fov: 46 }}
      >
        <color attach="background" args={['#100D0B']} />
        <fogExp2 attach="fog" args={['#100D0B', 0.0085]} />

        {/* Nighttime forest ambient & crisp silver moonlight so pine trees and glowing sensors both shine */}
        <ambientLight intensity={0.62} color="#cbd5e1" />
        <hemisphereLight args={['#7c8db5', '#1d3d25', 0.65]} />
        <directionalLight
          position={[32, 46, 24]}
          intensity={0.95}
          color="#dbeafe"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-far={120}
          shadow-camera-left={-55}
          shadow-camera-right={55}
          shadow-camera-top={55}
          shadow-camera-bottom={-55}
        />

        <CameraController viewMode={viewMode} resetCounter={cameraResetCounter} />
        <ProjectedLabelSync
          positions={projectedPositions}
          labelRefs={labelRefs}
          conflictPositions={projectedConflicts}
          conflictRefs={conflictRefs}
        />

        {viewMode !== 'graph' && (
          <ForestTerrain graph={graph} treeDensity={treeDensity} seed={seed} />
        )}

        <TreeConnections3D
          graph={graph}
          activeEdge={activeStep.activeEdge}
          conflicts={activeConflicts}
          showInterferenceFocus={viewMode === 'interference' || showUnoptimizedOverlay}
        />

        {nodeIds.map((u) => {
          let status: NodeVisualStatus | 'conflict' = activeStep.nodeStatuses[u] ?? 'inactive';
          if (showUnoptimizedOverlay) {
            if (conflictNodeSet.has(u)) status = 'conflict';
            else if (unoptSet.has(u)) status = 'selected';
            else status = 'inactive';
          }

          return (
            <IoTSensorNode
              key={u}
              nodeId={u}
              position={graph.positions3D[u]}
              status={status}
              isInspectorSelected={selectedInspectorNode === u}
              showCoverage={viewMode === 'coverage' || status === 'selected'}
              coverageRadius={coverageRadius}
              onSelect={setInspectorNode}
            />
          );
        })}
      </Canvas>

      {/* Projected 3D Sensor & Conflict Badges Overlay */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {nodeIds.map((u) => {
          let status: NodeVisualStatus | 'conflict' = activeStep.nodeStatuses[u] ?? 'inactive';
          if (showUnoptimizedOverlay) {
            if (conflictNodeSet.has(u)) status = 'conflict';
            else if (unoptSet.has(u)) status = 'selected';
            else status = 'inactive';
          }
          const benefit = graph.benefits[u];
          const dpSel = activeStep.dpSelected[u];
          const dpNot = activeStep.dpNotSelected[u];
          const isRoot = u === graph.root;

          return (
            <div
              key={u}
              ref={(el) => {
                labelRefs.current[u] = el;
              }}
              style={{ opacity: 0, left: 0, top: 0 }}
              className="absolute will-change-transform"
            >
              <div
                className={`px-2 py-0.5 rounded-md border text-[10.5px] font-mono whitespace-nowrap shadow-md ${
                  status === 'conflict'
                    ? 'bg-[#7F1D1D]/95 text-[#FECACA] border-[#EF4444]'
                    : status === 'selected'
                      ? 'bg-[#14532D]/95 text-[#DCFCE7] border-[#4ADE80]'
                      : status === 'processing' || status === 'candidate'
                        ? 'bg-[#1E3A8A]/95 text-[#DBEAFE] border-[#60A5FA]'
                        : status === 'rejected'
                          ? 'bg-[#374151]/90 text-[#E5E7EB] border-[#9CA3AF]'
                          : 'bg-[#422006]/90 text-[#FEF08A] border-[#FACC15]'
                }`}
              >
                <div className="flex items-center gap-1 font-bold">
                  <span>
                    {status === 'selected' ? '✓ ' : status === 'conflict' ? '⚠ ' : ''}Spot {u}
                  </span>
                  <span className="opacity-50">|</span>
                  <span>{benefit >= 0 ? `+${benefit}` : benefit}</span>
                  {isRoot && (
                    <span className="text-[8.5px] px-1 rounded bg-[#60A5FA]/30 text-white font-bold">
                      START
                    </span>
                  )}
                </div>
                {selectedInspectorNode === u && dpSel !== null && (
                  <div className="text-[9px] opacity-90">
                    ON: {dpSel} · OFF: {dpNot}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {projectedConflicts.map((c) => (
          <div
            key={c.key}
            ref={(el) => {
              conflictRefs.current[c.key] = el;
            }}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="absolute will-change-transform"
          >
            <div className="px-2 py-0.5 rounded bg-forest-red/95 text-white text-[10px] font-bold tracking-wide shadow-glow-red whitespace-nowrap">
              SIGNAL CLASH! (Spot {c.u} ↔ {c.v})
            </div>
          </div>
        ))}
      </div>

      {/* Top-left digital twin status chip */}
      <div className="absolute top-3 left-3 pointer-events-none flex flex-col items-start gap-1.5">
        <div className="glass-panel px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs">
          <span className="h-2 w-2 rounded-full bg-forest-neon animate-ping" />
          <span className="font-mono text-forest-neon font-bold">NIGHT FOREST</span>
          <span className="text-forest-soft/40">|</span>
          <span className="text-forest-ink">
            {showUnoptimizedOverlay ? 'Bad Placement (Red = Signal Clash!)' : activeStep.title}
          </span>
        </div>
        {!compactToolbar && (
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-forest-black/80 text-[10px] text-forest-soft border border-forest-soft/15 backdrop-blur-sm">
            <Camera className="w-3 h-3 text-forest-amber" />
            <span>Drag: Rotate · Scroll: Zoom · Click Any Sensor: Inspect</span>
          </div>
        )}
      </div>

      {/* Top-right unoptimized toggle */}
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <button
          onClick={() => setShowUnoptimizedOverlay(!showUnoptimizedOverlay)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 ${
            showUnoptimizedOverlay
              ? 'bg-forest-red/20 border-forest-red text-forest-red shadow-glow-red'
              : 'glass-panel border-forest-soft/20 text-forest-soft hover:border-forest-amber hover:text-forest-amber'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          {showUnoptimizedOverlay ? 'Showing Clashes (Back to Best)' : 'Compare Bad Placement'}
        </button>
      </div>

      {/* Bottom View Toolbar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-0.5 glass-panel px-2 py-1.5 rounded-xl justify-center max-w-[98%] overflow-x-auto">
        {toolbarItems.map(({ mode, label, icon: Icon }) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 whitespace-nowrap transition-all ${
              viewMode === mode
                ? 'bg-forest-amber text-[#110A06] font-bold'
                : 'text-forest-soft hover:text-forest-ink hover:bg-forest-green border border-transparent'
            }`}
          >
            <Icon className="w-3 h-3" />
            {!compactToolbar && <span>{label}</span>}
          </button>
        ))}
        <div className="h-4 w-px bg-forest-soft/20 mx-0.5 shrink-0" />
        <button
          onClick={triggerCameraReset}
          className="px-2 py-1 rounded-lg text-[11px] font-semibold text-forest-amber hover:bg-forest-green flex items-center gap-1 whitespace-nowrap transition-all"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
