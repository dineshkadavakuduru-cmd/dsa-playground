"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Grid, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";

// D1 live hero. One small node set is laid out three ways — a stack, then a
// binary tree, then a graph — and the caller scrolls a 0..1 progress ref that
// this scene interpolates between layouts in useFrame. The scene is its own
// WebGL canvas (dynamically imported with ssr:false) so only one context is ever
// alive on a page. Under prefers-reduced-motion the caller pins progress and
// passes `reduced` so positions snap instead of tween.

type Vec = [number, number, number];

type Layout = {
  nodes: Record<string, Vec>;
  edges: Array<[string, string]>;
};

const NODE_MIST = "#d0d6e0";
const NODE_ACTIVE = "#e4f222";
const NODE_PATH = "#02b8cc";
const EDGE_REST = "#383b3f";

const IDS = ["A", "B", "C", "D", "E", "F"] as const;

const STACK: Layout = {
  nodes: {
    A: [0, 2.1, 0],
    B: [0, 1.26, 0],
    C: [0, 0.42, 0],
    D: [0, -0.42, 0],
    E: [0, -1.26, 0],
    F: [0, -2.1, 0],
  },
  edges: [
    ["A", "B"],
    ["B", "C"],
    ["C", "D"],
    ["D", "E"],
    ["E", "F"],
  ],
};

const TREE: Layout = {
  nodes: {
    A: [0, 2.0, 0],
    B: [-1.5, 0.9, 0],
    C: [1.5, 0.9, 0],
    D: [-2.3, -0.4, 0],
    E: [-0.7, -0.4, 0],
    F: [1.6, -0.5, 0],
  },
  edges: [
    ["A", "B"],
    ["A", "C"],
    ["B", "D"],
    ["B", "E"],
    ["C", "F"],
  ],
};

const GRAPH: Layout = {
  nodes: {
    A: [0, 1.9, 0],
    B: [-1.7, 0.7, 0.2],
    C: [1.7, 0.7, -0.2],
    D: [-1.2, -0.9, 0.3],
    E: [1.2, -0.9, -0.3],
    F: [0, -1.7, 0],
  },
  edges: [
    ["A", "B"],
    ["A", "C"],
    ["B", "D"],
    ["C", "E"],
    ["D", "F"],
    ["E", "F"],
  ],
};

const LAYOUTS = [STACK, TREE, GRAPH];

function layoutWeights(progress: number): [number, number, number] {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.5) {
    const t = p / 0.5;
    return [1 - t, t, 0];
  }
  const t = (p - 0.5) / 0.5;
  return [0, 1 - t, t];
}

type HeroSceneProps = {
  progressRef: MutableRefObject<number>;
  reduced: boolean;
};

export function HeroScene({ progressRef, reduced }: HeroSceneProps) {
  return (
    <Canvas
      className="h-full w-full"
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
      camera={{ position: [0, 0, 8.6], fov: 40 }}
    >
      <ambientLight intensity={0.24} />
      <hemisphereLight args={["#d0d6e0", "#161718", 0.4]} />
      <directionalLight position={[5, 8, 6]} intensity={1.05} color="#ffffff" />
      <directionalLight position={[-6, 3.5, -5]} intensity={0.5} color="#7c828b" />
      <Environment resolution={64} frames={1} background={false}>
        <Lightformer form="ring" intensity={1.2} color="#e5e5e6" position={[0, 5, -6]} scale={7} />
        <Lightformer form="rect" intensity={0.5} color="#8a8f98" position={[-6, 1, 2]} scale={[5, 5, 1]} />
        <Lightformer form="rect" intensity={0.55} color="#ffffff" position={[6, 2, 3]} scale={[4, 4, 1]} />
      </Environment>
      <Grid
        infiniteGrid
        fadeDistance={20}
        sectionColor="#23252a"
        cellColor="#161718"
        sectionThickness={1.1}
        cellThickness={0.5}
        position={[0, -2.9, 0]}
      />
      <HeroRig progressRef={progressRef} reduced={reduced} />
    </Canvas>
  );
}

function HeroRig({ progressRef, reduced }: HeroSceneProps) {
  const group = useRef<THREE.Group>(null);
  const nodeRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const edgeRefs = useRef<Array<THREE.LineSegments | null>>([]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const unit = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const active = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  useFrame((_, delta) => {
    const weights = layoutWeights(progressRef.current);
    const ease = reduced ? 1 : 1 - Math.pow(0.0018, Math.min(delta, 0.1));

    for (const id of IDS) {
      const mesh = nodeRefs.current[id];
      if (!mesh) continue;
      target.set(0, 0, 0);
      LAYOUTS.forEach((layout, index) => {
        const v = layout.nodes[id];
        const w = weights[index];
        target.x += v[0] * w;
        target.y += v[1] * w;
        target.z += v[2] * w;
      });
      mesh.position.lerp(target, ease);
      mesh.scale.lerp(id === "A" ? active.set(1.24, 1.24, 1.24) : unit, ease);
    }

    LAYOUTS.forEach((layout, index) => {
      const segment = edgeRefs.current[index];
      if (!segment) return;
      const position = segment.geometry.getAttribute("position") as THREE.BufferAttribute;
      layout.edges.forEach(([from, to], edgeIndex) => {
        const a = nodeRefs.current[from];
        const b = nodeRefs.current[to];
        if (!a || !b) return;
        position.setXYZ(edgeIndex * 2, a.position.x, a.position.y, a.position.z);
        position.setXYZ(edgeIndex * 2 + 1, b.position.x, b.position.y, b.position.z);
      });
      position.needsUpdate = true;
      segment.geometry.computeBoundingSphere();
      const material = segment.material as THREE.LineBasicMaterial;
      const w = weights[index];
      material.opacity = w * 0.7;
      segment.visible = w > 0.02;
    });
  });

  // Explicit disposal on unmount keeps the shared renderer from leaking buffers
  // when the hero unmounts on route change.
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

  return (
    <group ref={group}>
      {LAYOUTS.map((layout, index) => (
        <lineSegments key={index} frustumCulled={false} ref={(node) => { edgeRefs.current[index] = node; }}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[new Float32Array(layout.edges.length * 2 * 3), 3]} />
          </bufferGeometry>
          <lineBasicMaterial color={EDGE_REST} transparent opacity={0} depthWrite={false} />
        </lineSegments>
      ))}
      {IDS.map((id) => (
        <mesh
          key={id}
          ref={(node) => { nodeRefs.current[id] = node; }}
          position={STACK.nodes[id]}
        >
          <sphereGeometry args={[id === "A" ? 0.34 : 0.3, 24, 24]} />
          <meshStandardMaterial
            color={id === "A" ? NODE_ACTIVE : id === "F" ? NODE_PATH : NODE_MIST}
            emissive={id === "A" ? NODE_ACTIVE : "#000000"}
            emissiveIntensity={id === "A" ? 0.34 : 0}
            roughness={0.42}
            metalness={0.12}
            envMapIntensity={0.85}
          />
        </mesh>
      ))}
    </group>
  );
}
