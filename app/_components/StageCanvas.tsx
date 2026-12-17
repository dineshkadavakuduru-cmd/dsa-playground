"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Grid, Html, Lightformer, Line, OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import type { CameraPreset, SceneEdge, SceneNode, StepFrame, StructureKind, Vec3 } from "../_lib/structures";

// The M3 stages (tree traversals, tries, AVL rotations, and the synced heap
// view) can span four or more levels. Fit their camera to the frame so every
// label stays inside the 300px mobile / 420px lesson stage and fixed-pixel
// labels remain readable instead of shrinking with camera distance.
const FIT_KINDS = new Set<StructureKind>(["tree-traversal", "trie", "avl-rotations", "heap-dual"]);
const FIT_MARGIN_X = 38;
const FIT_MARGIN_Y = 28;
// Half-extent of the largest node mesh (1.18 cube and 0.68-radius sphere) in
// world units, so the camera fit leaves room for geometry as well as labels.
const NODE_EXTENT = 0.78;
const HEAP_AXIS_GAP = 1.35;

type StageCanvasProps = {
  frame: StepFrame;
  kind: StructureKind;
};

type PositionMap = Record<string, Vec3>;

const NODE_ACTIVE = "#e4f222";
const NODE_PATH = "#02b8cc";
const NODE_VISITED = "#27a644";
const NODE_REST = "#d0d6e0";
const EDGE_REST = "#383b3f";
const EDGE_ACTIVE = "#e4f222";
const EDGE_PATH = "#02b8cc";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(callback: () => void) {
  const media = window.matchMedia(REDUCED_MOTION);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function StageCanvas({ frame, kind }: StageCanvasProps) {
  const reduced = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => true);
  const [webglSupported] = useState(detectWebGL);
  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const fit = FIT_KINDS.has(kind);

  if (!webglSupported || contextLost) {
    return <StageFallback lost={contextLost} />;
  }

  return (
    <div className="relative h-full w-full" data-testid="stage-renderer" data-ready={ready}>
      <Canvas
        className="h-full w-full"
        frameloop="always"
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 2.4, 12.5], fov: 40 }}
        onCreated={({ gl }) => {
          setReady(true);
          gl.domElement.addEventListener(
            "webglcontextlost",
            (event) => {
              event.preventDefault();
              setContextLost(true);
            },
            false,
          );
        }}
      >
        <color attach="background" args={["#08090a"]} />
        {/* Dimensional rest nodes need three things: a little ambient so nothing
            is pure black, a key + back/rim pair so box seams read, and an IBL so
            metalness has something to reflect. The environment is built from
            Lightformers instead of a preset HDR so the stage stays offline and
            cheap (one 64px bake). Lights stay on the token palette; the acid
            tint is deliberately not used here so the active-node color stays the
            only source of green. */}
        <ambientLight intensity={0.22} />
        <hemisphereLight args={["#d0d6e0", "#161718", 0.4]} />
        <directionalLight position={[5, 8, 6]} intensity={1.1} color="#ffffff" />
        <directionalLight position={[-6, 3.5, -5]} intensity={0.55} color="#7c828b" />
        <Environment resolution={64} frames={1} background={false}>
          <Lightformer form="ring" intensity={1.3} color="#e5e5e6" position={[0, 5, -6]} scale={7} />
          <Lightformer form="rect" intensity={0.5} color="#8a8f98" position={[-6, 1, 2]} scale={[5, 5, 1]} />
          <Lightformer form="rect" intensity={0.6} color="#ffffff" position={[6, 2, 3]} scale={[4, 4, 1]} />
        </Environment>
        <Grid
          infiniteGrid
          fadeDistance={24}
          sectionColor="#23252a"
          cellColor="#161718"
          sectionThickness={1.2}
          cellThickness={0.55}
        />
        <StageRig frame={frame} kind={kind} reduced={reduced} fixedLabels={fit} />
        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping={!reduced}
          minDistance={fit ? 4 : 6}
          maxDistance={fit ? 60 : 16}
          dampingFactor={0.08}
        />
        {fit && <StageCameraFit frame={frame} kind={kind} />}
      </Canvas>
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-void">
          <span className="stage-loading" role="status">CALIBRATING STAGE</span>
        </div>
      )}
    </div>
  );
}

// Probe once, before mounting the Canvas: creating a WebGL context and then
// deliberately losing it keeps the check cheap and avoids a thrown error from
// <Canvas> on machines with WebGL blocked. StageCanvas is client-only
// (imported via next/dynamic with ssr:false), so `window`/`document` exist.
function detectWebGL(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2") ??
      canvas.getContext("webgl") ??
      canvas.getContext("experimental-webgl");
    if (!context) return false;
    (context as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function StageFallback({ lost }: { lost: boolean }) {
  return (
    <div className="stage-loading" role="status">
      {lost ? "WEBGL CONTEXT LOST / STAGE OFFLINE" : "WEBGL UNAVAILABLE / STAGE OFFLINE"}
    </div>
  );
}

function StageRig({
  frame,
  kind,
  reduced,
  fixedLabels,
}: {
  frame: StepFrame;
  kind: StructureKind;
  reduced: boolean;
  fixedLabels: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const rotation = cameraRotation(frame.camera, kind);

  useFrame((_, delta) => {
    if (!group.current) return;
    const ease = reduced ? 1 : 1 - Math.pow(0.001, delta);
    group.current.rotation.x += (rotation.x - group.current.rotation.x) * ease;
    group.current.rotation.y += (rotation.y - group.current.rotation.y) * ease;
    group.current.rotation.z += (rotation.z - group.current.rotation.z) * ease;
  });

  const positions = useMemo(
    () => Object.fromEntries(frame.nodes.map((node) => [node.id, node.position])),
    [frame.nodes],
  );

  // R3F disposes JSX-declared geometries/materials when their objects leave the
  // scene graph, but we dispose explicitly on unmount as well so a stage change
  // (which unmounts this rig) can never leak GPU buffers on the shared renderer.
  useEffect(() => {
    const node = group.current;
    return () => {
      node?.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const material = mesh.material;
        if (Array.isArray(material)) material.forEach((item) => item.dispose?.());
        else material?.dispose?.();
      });
    };
  }, []);

  const axisY = Math.min(0, ...frame.nodes.map((node) => node.position.y)) - HEAP_AXIS_GAP;

  return (
    <group ref={group}>
      {frame.edges.map((edge) => (
        <SceneEdge key={edge.id} edge={edge} positions={positions} fixedLabel={fixedLabels} />
      ))}
      {frame.nodes.map((node) => (
        <SceneNode key={node.id} node={node} reduced={reduced} fixedLabel={fixedLabels} />
      ))}
      {kind === "heap" && <StageAxisLabels />}
      {kind === "heap-dual" && <StageAxisLabels y={axisY} />}
    </group>
  );
}

// Fit the camera to the active frame's node bounds (plus room for fixed-size
// HTML labels) and keep the user's current orbit direction. Runs for the M3
// stages only so existing visualizers keep their authored framing.
function StageCameraFit({ frame, kind }: { frame: StepFrame; kind: StructureKind }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const rawControls = useThree((state) => state.controls);
  const controls = rawControls as unknown as {
    target: THREE.Vector3;
    update: () => void;
    minDistance: number;
    maxDistance: number;
  } | null;

  useEffect(() => {
    if (!controls || frame.nodes.length === 0) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const positions = new Map<string, Vec3>();
    for (const node of frame.nodes) {
      positions.set(node.id, node.position);
      minX = Math.min(minX, node.position.x - NODE_EXTENT);
      maxX = Math.max(maxX, node.position.x + NODE_EXTENT);
      minY = Math.min(minY, node.position.y - NODE_EXTENT);
      maxY = Math.max(maxY, node.position.y + NODE_EXTENT);
    }
    for (const edge of frame.edges) {
      const start = positions.get(edge.from);
      const end = positions.get(edge.to);
      if (!start || !end) continue;
      if (edge.arc) {
        // Arc label sits above the curve peak: maxY of the endpoints + 2.85.
        maxY = Math.max(maxY, Math.max(start.y, end.y) + 2.85);
        minX = Math.min(minX, Math.min(start.x, end.x) - 1);
        maxX = Math.max(maxX, Math.max(start.x, end.x) + 1);
      } else if (edge.label) {
        const midY = (start.y + end.y) / 2 + 0.32;
        maxY = Math.max(maxY, midY + 0.25);
        minY = Math.min(minY, midY - 0.25);
      }
    }
    if (kind === "heap-dual") {
      minY = Math.min(minY, Math.min(0, ...frame.nodes.map((node) => node.position.y)) - HEAP_AXIS_GAP - 0.3);
    }

    const width = Math.max(1, size.width);
    const height = Math.max(1, size.height);
    const usableWidth = Math.max(40, width - FIT_MARGIN_X * 2);
    const usableHeight = Math.max(40, height - FIT_MARGIN_Y * 2);
    const spanX = Math.max(0.001, maxX - minX);
    const spanY = Math.max(0.001, maxY - minY);
    const pixelsPerWorld = Math.min(usableWidth / spanX, usableHeight / spanY);
    const fov = "fov" in camera ? (camera as THREE.PerspectiveCamera).fov : 40;
    const distance = Math.max(
      controls.minDistance,
      Math.min(
        controls.maxDistance,
        height / (2 * Math.tan((fov * Math.PI) / 360) * Math.max(0.01, pixelsPerWorld)),
      ),
    );

    const target = new THREE.Vector3((minX + maxX) / 2, (minY + maxY) / 2, 0);
    const direction = camera.position.clone().sub(controls.target);
    if (direction.lengthSq() < 0.0001) direction.set(0, 0, 1);
    direction.normalize();
    camera.position.copy(target).addScaledVector(direction, distance);
    controls.target.copy(target);
    camera.lookAt(target);
    controls.update();
  }, [camera, controls, frame, kind, size.height, size.width]);

  return null;
}

function cameraRotation(preset: CameraPreset | undefined, kind: StructureKind) {
  if (preset === "rotate-left") return { x: -0.08, y: -0.42, z: 0 };
  if (preset === "rotate-right") return { x: -0.08, y: 0.42, z: 0 };
  if (preset === "graph" || kind === "graph") return { x: -0.16, y: 0.18, z: 0 };
  return { x: -0.08, y: 0, z: 0 };
}

function SceneNode({ node, reduced, fixedLabel }: { node: SceneNode; reduced: boolean; fixedLabel: boolean }) {
  const group = useRef<THREE.Group>(null);
  const target = useMemo(() => new THREE.Vector3(node.position.x, node.position.y, node.position.z), [node.position]);
  const initialPosition = useRef(target);
  const scale = useRef<THREE.Vector3>(new THREE.Vector3(1, 1, 1));
  const travel = useRef({ start: target.clone(), target: target.clone(), progress: 1 });
  const targetScale = useMemo(() => new THREE.Vector3(node.active ? 1.14 : 1, node.active ? 1.14 : 1, node.active ? 1.14 : 1), [node.active]);
  const color = node.active ? NODE_ACTIVE : node.path ? NODE_PATH : node.visited ? NODE_VISITED : node.ghost ? EDGE_REST : NODE_REST;
  const emissive = node.active ? NODE_ACTIVE : "#000000";
  const meshScale: [number, number, number] | undefined = node.scale && [node.scale.x, node.scale.y, node.scale.z];

  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    const ease = reduced ? 1 : 1 - Math.pow(0.001, delta);
    const movement = travel.current;
    if (!movement.target.equals(target)) {
      movement.start.copy(group.current.position);
      movement.target.copy(target);
      movement.progress = 0;
    }
    if (!reduced && node.motion === "arc" && movement.progress < 1) {
      movement.progress = Math.min(1, movement.progress + delta / 0.32);
      const p = movement.progress;
      group.current.position.lerpVectors(movement.start, target, p);
      group.current.position.y += 3 * p * (1 - p);
    } else {
      group.current.position.lerp(target, ease);
    }
    scale.current.lerp(targetScale, ease);
    group.current.scale.copy(scale.current);
    if (!reduced && node.motion === "pulse" && node.active) {
      group.current.scale.multiplyScalar(1 + 0.07 * Math.sin(clock.elapsedTime * 12));
    }
  });

  return (
    <group ref={group} position={initialPosition.current}>
      {node.shape === "box" ? (
        <mesh castShadow receiveShadow scale={meshScale}>
          <boxGeometry args={[1.18, 1.18, 1.18]} />
          <meshStandardMaterial
            color={color}
            emissive={emissive}
            emissiveIntensity={node.active ? 0.32 : 0}
            roughness={0.56}
            metalness={0.08}
            envMapIntensity={0.7}
          />
        </mesh>
      ) : (
        <mesh castShadow receiveShadow scale={meshScale}>
          <sphereGeometry args={[0.68, 40, 40]} />
          <meshStandardMaterial
            color={color}
            emissive={emissive}
            emissiveIntensity={node.active ? 0.32 : 0}
            roughness={0.42}
            metalness={0.12}
            envMapIntensity={0.85}
          />
        </mesh>
      )}
      {(node.label || node.detail) && (
        <Html
          center
          {...(fixedLabel ? {} : { distanceFactor: 10 })}
          style={{ pointerEvents: "none" }}
        >
          <div className={`node-label ${node.active ? "node-label-active" : ""}`}>
            <span>{node.label}</span>
            {node.detail && <small>{node.detail}</small>}
            {(node.active || node.visited || node.path || node.ghost || node.sortState) && (
              <small className="node-status">
                {node.sortState === "pivot" ? "◇ pivot" : node.sortState === "sorted" ? "✓ sorted"
                  : node.active ? "● active" : node.path ? "◆ on path" : node.visited ? "✓ visited" : "excluded"}
              </small>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

function SceneEdge({ edge, positions, fixedLabel }: { edge: SceneEdge; positions: PositionMap; fixedLabel: boolean }) {
  const start = positions[edge.from] ?? { x: 0, y: 0, z: 0 };
  const end = positions[edge.to] ?? { x: 0, y: 0, z: 0 };
  const color = edge.active ? EDGE_ACTIVE : edge.path ? EDGE_PATH : EDGE_REST;
  if (edge.direction) return <DirectedEdge start={start} end={end} color={color} edge={edge} />;
  if (edge.arc) {
    const top = Math.max(start.y, end.y) + 0.45;
    const points = Array.from({ length: 13 }, (_, index): [number, number, number] => {
      const t = index / 12;
      return [start.x + (end.x - start.x) * t, top + 3.8 * t * (1 - t), 0];
    });
    const label: [number, number, number] = [(start.x + end.x) / 2, top + 0.95, 0];
    return (
      <group>
        <Line points={points} color={color} lineWidth={1.7} />
        {edge.label && (
          <Html
            position={label}
            center
            {...(fixedLabel ? {} : { distanceFactor: 10 })}
            style={{ pointerEvents: "none" }}
          >
            <div className={`edge-label ${edge.path ? "edge-label-active" : ""}`}>
              <span>{edge.label}</span>
            </div>
          </Html>
        )}
      </group>
    );
  }
  const midpoint: [number, number, number] = [(start.x + end.x) / 2, (start.y + end.y) / 2 + 0.32, (start.z + end.z) / 2];
  const edgeText = edge.label ?? (edge.weight !== undefined ? `w=${edge.weight}` : undefined);
  return (
    <group>
      <Line
        points={[
          [start.x, start.y, start.z],
          [end.x, end.y, end.z],
        ]}
        color={color}
        lineWidth={edge.active || edge.path ? 3 : 1.2}
        transparent
        opacity={edge.active || edge.path ? 0.96 : 0.58}
      />
      {edgeText !== undefined && (
        <Html
          position={midpoint}
          center
          {...(fixedLabel ? {} : { distanceFactor: 10 })}
          style={{ pointerEvents: "none" }}
        >
          <div className={`edge-label ${edge.active || edge.path ? "edge-label-active" : ""}`}>
            <span>{edgeText}</span>
          </div>
        </Html>
      )}
    </group>
  );
}

function DirectedEdge({ start, end, color, edge }: { start: Vec3; end: Vec3; color: string; edge: SceneEdge }) {
  const a = new THREE.Vector3(start.x, start.y, start.z);
  const b = new THREE.Vector3(end.x, end.y, end.z);
  const offset = a.y === b.y ? (edge.direction === "prev" ? 0.32 : -0.24) : 0;
  a.y += offset;
  b.y += offset;
  let points = [a, b];
  if (edge.from === edge.to) {
    points = [a, a.clone().add(new THREE.Vector3(-0.8, -1, 0)), a.clone().add(new THREE.Vector3(0.8, -1, 0)), b];
  } else if (Math.abs(a.x - b.x) > 3.2 && a.y === b.y) {
    points = [a, a.clone().add(new THREE.Vector3(0, -1.1, 0)), b.clone().add(new THREE.Vector3(0, -1.1, 0)), b];
  }
  const rear = points[points.length === 4 ? 1 : 0];
  const front = points[points.length === 4 ? 2 : 1];
  const direction = front.clone().sub(rear).normalize();
  const tip = rear.clone().lerp(front, 0.6);
  const base = tip.clone().addScaledVector(direction, -0.23);
  const side = new THREE.Vector3(-direction.y, direction.x, 0).multiplyScalar(0.13);
  const arrow = [base.clone().add(side), tip, base.clone().sub(side)];
  return (
    <group>
      <Line points={points} color={color} lineWidth={edge.active ? 3 : 1.6} />
      <Line points={arrow} color={color} lineWidth={edge.active ? 3 : 1.6} />
    </group>
  );
}

function StageAxisLabels({ y = -4.7 }: { y?: number }) {
  return (
    <Html position={[0, y, 0]} center {...(y === -4.7 ? { distanceFactor: 10 } : {})} style={{ pointerEvents: "none" }}>
      <div className="axis-label">ARRAY INDEX →</div>
    </Html>
  );
}
