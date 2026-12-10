import { nodeId } from "./shared";
import type { SceneEdge, SceneNode } from "./types";

export function heapScene(values: readonly number[], activeIndices: number[] = []): [SceneNode[], SceneEdge[]] {
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  values.forEach((value, index) => {
    const depth = Math.floor(Math.log2(index + 1));
    const levelStart = 2 ** depth;
    const levelCount = 2 ** depth;
    const spacing = 6.8 / levelCount;
    const x = (index - (levelStart - 1) - (levelCount - 1) / 2) * spacing;
    nodes.push({
      id: nodeId(index),
      label: String(value),
      detail: `i=${index}`,
      position: { x, y: -depth * 2.15, z: 0 },
      shape: index === 0 ? "sphere" : "box",
      active: activeIndices.includes(index),
    });
    if (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      edges.push({ id: `edge-${parent}-${index}`, from: nodeId(parent), to: nodeId(index) });
    }
  });
  return [nodes, edges];
}
