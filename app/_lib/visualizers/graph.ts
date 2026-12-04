import type { OperationDefinition, OperationResult, SceneEdge, SceneNode, StepFrame, Visualizer } from "./types";
import {
  heldFrame,
  makeFrame,
  MAX_INPUT_VALUE,
  type GraphEdge,
  type GraphModel,
} from "./shared";

function edgeId(from: number, to: number): string {
  const [left, right] = from <= to ? [from, to] : [to, from];
  return `edge-${left}-${right}`;
}

function graphAdjacency(graph: GraphModel): Map<number, Array<{ to: number; edge: GraphEdge }>> {
  const adjacency = new Map<number, Array<{ to: number; edge: GraphEdge }>>(
    graph.vertices.map((vertex) => [vertex, []]),
  );
  graph.edges.forEach((edge) => {
    if (!adjacency.has(edge.from) || !adjacency.has(edge.to) || edge.from === edge.to) return;
    adjacency.get(edge.from)?.push({ to: edge.to, edge });
    adjacency.get(edge.to)?.push({ to: edge.from, edge });
  });
  // Sort neighbors for deterministic traversal order across runs.
  adjacency.forEach((list) => list.sort((a, b) => a.to - b.to));
  return adjacency;
}

function graphScene(
  graph: GraphModel,
  options: {
    activeId?: number;
    visitedIds?: number[];
    pathIds?: number[];
    pathEdges?: string[];
    activeEdge?: string;
    distances?: Record<number, number>;
  } = {},
): [SceneNode[], SceneEdge[]] {
  const radius = graph.vertices.length > 1 ? 4.2 : 0;
  const nodes: SceneNode[] = graph.vertices.map((id, index) => {
    const angle = (Math.PI * 2 * index) / graph.vertices.length - Math.PI / 2;
    return {
      id: `vertex-${id}`,
      label: String(id),
      detail: options.distances?.[id] !== undefined ? (options.distances[id] === Number.POSITIVE_INFINITY ? 'd=∞' : `d=${options.distances[id]}`) : undefined,
      position: { x: Math.cos(angle) * radius, y: 0, z: Math.sin(angle) * radius },
      shape: 'sphere' as const,
      active: id === options.activeId,
      visited: options.visitedIds?.includes(id),
      path: options.pathIds?.includes(id),
    };
  });
  const edges: SceneEdge[] = graph.edges.map((edge) => ({
    id: edgeId(edge.from, edge.to),
    from: `vertex-${edge.from}`,
    to: `vertex-${edge.to}`,
    weight: edge.weight,
    active: options.activeEdge === edgeId(edge.from, edge.to),
    path: options.pathEdges?.includes(edgeId(edge.from, edge.to)) ?? false,
  }));
  return [nodes, edges];
}

function parseVertexInput(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.split(/\s+/).length !== 1) return null;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : null;
}

function parseEdgeInput(input: string): { from: number; to: number; weight: number } | null {
  const parts = input.trim().split(/\s+/);
  if (parts.length !== 3) return null;
  const values = parts.map(Number);
  if (!values.every((value) => Number.isSafeInteger(value))) return null;
  if (values[2] < 0) return null;
  return { from: values[0], to: values[1], weight: values[2] };
}

function nextGraphVertexId(model: GraphModel): number {
  const highest = model.vertices.reduce((max, vertex) => (Number.isSafeInteger(vertex) && vertex > max ? vertex : max), -1);
  let nextId = Math.max(highest + 1, Number.isSafeInteger(model.nextId) ? model.nextId : highest + 1);
  while (model.vertices.includes(nextId)) nextId += 1;
  return nextId;
}

function parseEdgePairInput(input: string): { from: number; to: number } | null {
  const parts = input.trim().split(/\s+/);
  if (parts.length !== 2) return null;
  const values = parts.map(Number);
  if (!values.every((value) => Number.isSafeInteger(value))) return null;
  if (Math.abs(values[0]) > MAX_INPUT_VALUE || Math.abs(values[1]) > MAX_INPUT_VALUE) return null;
  return { from: values[0], to: values[1] };
}

function executeGraph(model: GraphModel, operation: string, input: string): OperationResult {
  if (operation === 'add-vertex') {
    const trimmed = input.trim().toLowerCase();
    let vertex: number;
    if (!trimmed || trimmed === 'auto') {
      vertex = nextGraphVertexId(model);
    } else {
      const parsed = parseVertexInput(input);
      if (parsed === null || Math.abs(parsed) > MAX_INPUT_VALUE) {
        const [nodes, edges] = graphScene(model);
        return { model, frames: [heldFrame('graph-add-vertex-invalid', 'Graph / held', 'A vertex label must be a single integer (or empty for auto).', 'require integer label or auto', nodes, edges)] };
      }
      if (model.vertices.includes(parsed)) {
        const [nodes, edges] = graphScene(model, { activeId: parsed });
        return { model, frames: [heldFrame('graph-add-vertex-duplicate', 'Graph / held', `Vertex ${parsed} already exists; nothing is added.`, 'require v not in V', nodes, edges)] };
      }
      vertex = parsed;
    }
    const vertices = [...model.vertices, vertex].sort((a, b) => a - b);
    const nextId = Math.max(nextGraphVertexId(model), vertex + 1);
    const next: GraphModel = { vertices, edges: model.edges, nextId };
    return {
      model: next,
      frames: [
        makeFrame('graph-add-vertex-start', 'Graph / allocate', `Vertex ${vertex} is allocated at the next open position.`, 'V <- V + {v}', 'O(1)', ...graphScene(model, { activeId: vertex })),
        makeFrame('graph-add-vertex-end', 'Graph / ready', `${vertex} joins the network with no edges yet.`, 'adj[v] <- empty', 'O(1)', ...graphScene(next, { activeId: vertex })),
      ],
    };
  }
  if (operation === 'add-edge') {
    const parsed = parseEdgeInput(input);
    const canLink = parsed !== null && model.vertices.includes(parsed.from) && model.vertices.includes(parsed.to) && parsed.from !== parsed.to && !model.edges.some((edge) => (edge.from === parsed.from && edge.to === parsed.to) || (edge.from === parsed.to && edge.to === parsed.from));
    const edges = canLink && parsed ? [...model.edges, parsed] : model.edges;
    const next: GraphModel = { ...model, edges };
    const requestedEdge = parsed ? edgeId(parsed.from, parsed.to) : undefined;
    if (!parsed || !canLink) {
      const [nodes, edges] = graphScene(model);
      const reason = !parsed
        ? 'An edge needs two existing vertices and one non-negative integer weight ("from to weight").'
        : 'Both vertices must exist, differ, and the undirected edge must be new.';
      return {
        model: next,
        frames: [
          makeFrame('graph-add-edge-start', 'Graph / validate', parsed ? `Connect ${parsed.from} to ${parsed.to} with weight ${parsed.weight}.` : reason, 'E <- E + {(u, v, w)}', 'O(1)', nodes, edges),
          heldFrame('graph-add-edge-held', 'Graph / held', reason, 'require u, v in V and edge not in E', nodes, edges),
        ],
      };
    }
    return {
      model: next,
      frames: [
        makeFrame('graph-add-edge-start', 'Graph / connect', `Connect ${parsed.from} to ${parsed.to} with weight ${parsed.weight}.`, 'E <- E + {(u, v, w)}', 'O(1)', ...graphScene(model)),
        makeFrame(
          'graph-add-edge-end',
          'Graph / linked',
          'The weighted edge is now available to traversal algorithms.',
          'adj[u].append((v, w))',
          'O(1)',
          ...graphScene(next, { activeEdge: requestedEdge }),
        ),
      ],
    };
  }
  if (operation === 'remove-vertex') {
    const target = parseVertexInput(input);
    if (target === null || !model.vertices.includes(target)) {
      const [nodes, edges] = graphScene(model);
      return { model, frames: [heldFrame('graph-remove-vertex-invalid', 'Graph / held', 'Choose an existing integer vertex to remove.', 'require v in V', nodes, edges)] };
    }
    const before = model.edges.filter((edge) => edge.from === target || edge.to === target).length;
    const next: GraphModel = {
      vertices: model.vertices.filter((vertex) => vertex !== target),
      edges: model.edges.filter((edge) => edge.from !== target && edge.to !== target),
      nextId: model.nextId,
    };
    return {
      model: next,
      frames: [
        makeFrame('graph-remove-vertex-start', 'Graph / isolate', `Vertex ${target} has ${before} incident edge${before === 1 ? '' : 's'} to detach.`, 'for e incident to v: remove e', 'O(E)', ...graphScene(model, { activeId: target })),
        makeFrame('graph-remove-vertex-end', 'Graph / removed', `${target} and its incident edges are gone; remaining vertices are unchanged.`, 'V <- V - {v}', 'O(V + E)', ...graphScene(next)),
      ],
    };
  }
  if (operation === 'remove-edge') {
    const pair = parseEdgePairInput(input);
    const index = pair ? model.edges.findIndex((edge) => (edge.from === pair.from && edge.to === pair.to) || (edge.from === pair.to && edge.to === pair.from)) : -1;
    if (!pair || index === -1) {
      const [nodes, edges] = graphScene(model);
      return { model, frames: [heldFrame('graph-remove-edge-invalid', 'Graph / held', 'Give two connected vertices as "from to"; that edge was not found, so nothing changes.', 'require (u, v) in E', nodes, edges)] };
    }
    const removed = model.edges[index];
    const next: GraphModel = { ...model, edges: model.edges.filter((_, item) => item !== index) };
    return {
      model: next,
      frames: [
        makeFrame('graph-remove-edge-start', 'Graph / detach', `Edge ${removed.from}–${removed.to} (weight ${removed.weight}) is selected.`, 'e <- (u, v)', 'O(E)', ...graphScene(model, { activeEdge: edgeId(removed.from, removed.to) })),
        makeFrame('graph-remove-edge-end', 'Graph / removed', `The edge between ${removed.from} and ${removed.to} is gone; vertices remain.`, 'E <- E - {(u, v)}', 'O(E)', ...graphScene(next)),
      ],
    };
  }
  if (operation === 'bfs') {
    const start = parseVertexInput(input);
    if (start === null || !model.vertices.includes(start)) {
      const [nodes, edges] = graphScene(model);
      return { model, frames: [heldFrame('graph-bfs-invalid', 'BFS / held', 'Choose an existing integer vertex as the source.', 'require source in V', nodes, edges)] };
    }
    return graphBfs(model, start);
  }
  if (operation === 'dfs') {
    const start = parseVertexInput(input);
    if (start === null || !model.vertices.includes(start)) {
      const [nodes, edges] = graphScene(model);
      return { model, frames: [heldFrame('graph-dfs-invalid', 'DFS / held', 'Choose an existing integer vertex as the source.', 'require source in V', nodes, edges)] };
    }
    return graphDfs(model, start);
  }
  const parts = input.trim().split(/\s+/);
  const start = parts.length === 2 ? Number(parts[0]) : Number.NaN;
  const target = parts.length === 2 ? Number(parts[1]) : Number.NaN;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(target) || !model.vertices.includes(start) || !model.vertices.includes(target)) {
    const [nodes, edges] = graphScene(model);
    return { model, frames: [heldFrame('graph-dijkstra-invalid', 'Dijkstra / held', 'Start and target must be two existing integer vertices ("start target").', 'require source, target in V', nodes, edges)] };
  }
  return graphDijkstra(model, start, target);
}

function graphBfs(model: GraphModel, start: number): OperationResult {
  const frames: StepFrame[] = [];
  const visited = new Set<number>();
  const adjacency = graphAdjacency(model);
  const queue = [start];
  let queueIndex = 0;
  let sequence = 0;
  const capture = (title: string, narration: string, pseudocode: string, activeId?: number, visitedIds: number[] = [], activeEdge?: string) => {
    sequence += 1;
    frames.push(makeFrame(`graph-bfs-${sequence}`, title, narration, pseudocode, 'O(V + E)', ...graphScene(model, { activeId, visitedIds, activeEdge })));
  };
  capture('BFS / initialize', `Mark ${start} as the first frontier vertex.`, 'visited[source] <- true', start, [start]);
  while (queueIndex < queue.length) {
    const current = queue[queueIndex];
    queueIndex += 1;
    visited.add(current);
    capture('BFS / visit', `Visit ${current} and inspect its neighbors.`, 'u <- dequeue()', current, [...visited]);
    (adjacency.get(current) ?? []).forEach(({ to: neighbor }) => {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
        capture('BFS / discover', `${neighbor} is discovered from ${current} and joins the queue.`, 'enqueue(neighbor)', neighbor, [...visited], edgeId(current, neighbor));
      }
    });
  }
  capture('BFS / complete', disconnectedBfsNarration(model, visited), 'while queue: visit', undefined, [...visited]);
  return { model, frames };
}

function disconnectedBfsNarration(model: GraphModel, visited: Set<number>): string {
  const missed = model.vertices.filter((vertex) => !visited.has(vertex));
  return missed.length
    ? `The queue is empty; visited [${[...visited].join(', ')}] in layers. Unreached [${missed.join(', ')}] ${missed.length === 1 ? 'is' : 'are'} disconnected from the start.`
    : 'The queue is empty; every vertex was reached in layers.';
}

function graphDfs(model: GraphModel, start: number): OperationResult {
  const frames: StepFrame[] = [];
  const visited = new Set<number>();
  const adjacency = graphAdjacency(model);
  let sequence = 0;
  const capture = (title: string, narration: string, pseudocode: string, activeId?: number, visitedIds: number[] = [], activeEdge?: string) => {
    sequence += 1;
    frames.push(makeFrame(`graph-dfs-${sequence}`, title, narration, pseudocode, 'O(V + E)', ...graphScene(model, { activeId, visitedIds, activeEdge })));
  };
  visited.add(start);
  capture('DFS / initialize', `Start a depth-first walk at ${start}.`, 'visit(source)', start, [start]);
  const stack: Array<{ current: number; neighbors: Array<{ to: number; edge: GraphEdge }>; index: number }> = [
    { current: start, neighbors: adjacency.get(start) ?? [], index: 0 },
  ];
  while (stack.length) {
    const frame = stack[stack.length - 1];
    if (frame.index < frame.neighbors.length) {
      const { to: neighbor } = frame.neighbors[frame.index];
      frame.index += 1;
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        capture('DFS / descend', `Follow the edge from ${frame.current} to ${neighbor}.`, 'visit(neighbor)', neighbor, [...visited], edgeId(frame.current, neighbor));
        stack.push({ current: neighbor, neighbors: adjacency.get(neighbor) ?? [], index: 0 });
      }
    } else {
      capture('DFS / backtrack', `Backtrack from ${frame.current} after its branch is complete.`, 'return', frame.current, [...visited]);
      stack.pop();
    }
  }
  capture('DFS / complete', disconnectedDfsNarration(model, visited), 'for neighbor: visit', undefined, [...visited]);
  return { model, frames };
}

function disconnectedDfsNarration(model: GraphModel, visited: Set<number>): string {
  const missed = model.vertices.filter((vertex) => !visited.has(vertex));
  return missed.length
    ? `All branches from the start returned. Visited [${[...visited].join(', ')}]; unreached [${missed.join(', ')}] ${missed.length === 1 ? 'is' : 'are'} disconnected.`
    : 'All branches returned to the start; every vertex was reached.';
}

function graphDijkstra(model: GraphModel, start: number, target: number): OperationResult {
  const frames: StepFrame[] = [];
  const distances: Record<number, number> = Object.fromEntries(model.vertices.map((id) => [id, id === start ? 0 : Number.POSITIVE_INFINITY]));
  const previous = new Map<number, number>();
  const previousEdge = new Map<number, string>();
  const settled = new Set<number>();
  const adjacency = graphAdjacency(model);
  let sequence = 0;
  const capture = (title: string, narration: string, pseudocode: string, activeId?: number, settledIds: number[] = [], pathIds: number[] = [], pathEdges: string[] = [], activeEdge?: string) => {
    sequence += 1;
    frames.push(makeFrame(`graph-dijkstra-${sequence}`, title, narration, pseudocode, 'O(V^2 + E)', ...graphScene(model, { activeId, visitedIds: settledIds, pathIds, pathEdges, activeEdge, distances }), { array: model.vertices.map((id) => distances[id] === Number.POSITIVE_INFINITY ? '∞' : String(distances[id])) }));
  };
  capture('Dijkstra / initialize', `Set distance zero at ${start} and infinity elsewhere.`, 'dist[source] <- 0', start, [start]);
  while (settled.size < model.vertices.length) {
    let current: number | undefined;
    let best = Number.POSITIVE_INFINITY;
    for (const id of model.vertices) {
      if (!settled.has(id) && distances[id] < best) {
        current = id;
        best = distances[id];
      }
    }
    if (current === undefined) break;
    settled.add(current);
    capture('Dijkstra / settle', `${current} now has its final shortest distance ${best}.`, 'u <- extractMin()', current, [...settled]);
    (adjacency.get(current) ?? []).forEach(({ to: neighbor, edge }) => {
      const candidate = best + edge.weight;
      if (candidate < distances[neighbor]) {
        distances[neighbor] = candidate;
        previous.set(neighbor, current);
        previousEdge.set(neighbor, edgeId(current, neighbor));
        capture('Dijkstra / relax', `${neighbor} improves to distance ${candidate} through ${current}.`, 'if dist[u] + w < dist[v]: update', neighbor, [...settled], [], [], edgeId(current, neighbor));
      }
    });
  }
  const pathIds: number[] = [];
  const pathEdges: string[] = [];
  let cursor: number | undefined = target;
  while (cursor !== undefined && cursor !== start) {
    const edge = previousEdge.get(cursor);
    if (edge === undefined) {
      pathIds.length = 0;
      pathEdges.length = 0;
      break;
    }
    pathIds.unshift(cursor);
    pathEdges.unshift(edge);
    cursor = previous.get(cursor);
  }
  if (cursor === start) pathIds.unshift(start);
  else {
    pathIds.length = 0;
    pathEdges.length = 0;
  }
  capture('Dijkstra / path', distances[target] === Number.POSITIVE_INFINITY ? `No path reaches ${target} from ${start}; it is disconnected (distance ∞). The graph is unchanged.` : `The shortest route to ${target} has distance ${distances[target]}. The graph is unchanged.`, 'reconstruct previous[]', target, [...settled], pathIds, pathEdges);
  return { model, frames };
}

const operations: OperationDefinition[] = [
  {
    value: 'add-vertex',
    label: 'Add vertex',
    description: 'Create a new vertex in the network. Labels must be a single integer or left blank for automatic assignment.',
    inputLabel: 'Label',
    placeholder: 'auto',
  },
  {
    value: 'add-edge',
    label: 'Add edge',
    description: 'Connect two vertices with a weighted edge.',
    inputLabel: 'from to weight',
    placeholder: '0 1 4',
  },
  {
    value: 'remove-vertex',
    label: 'Remove vertex',
    description: 'Delete a vertex and its incident edges.',
    inputLabel: 'Vertex',
    placeholder: '0',
  },
  {
    value: 'remove-edge',
    label: 'Remove edge',
    description: 'Delete the edge between two vertices.',
    inputLabel: 'from to',
    placeholder: '0 1',
  },
  {
    value: 'bfs',
    label: 'BFS',
    description: 'Explore outward level by level.',
    inputLabel: 'Start',
    placeholder: '0',
  },
  {
    value: 'dfs',
    label: 'DFS',
    description: 'Explore as far as possible before backtracking.',
    inputLabel: 'Start',
    placeholder: '0',
  },
  {
    value: 'dijkstra',
    label: 'Dijkstra',
    description: 'Settle shortest distances from a source.',
    inputLabel: 'start target',
    placeholder: '0 5',
  },
];

export const graphVisualizer: Visualizer<GraphModel> = {
  id: 'graph',
  label: 'Graph',
  short: 'Network',
  description: 'Vertices and weighted edges for traversal problems.',
  complexity: 'O(V + E)',
  initialModel() {
    return {
      vertices: [0, 1, 2, 3, 4, 5],
      edges: [
        { from: 0, to: 1, weight: 4 },
        { from: 0, to: 2, weight: 1 },
        { from: 2, to: 3, weight: 2 },
        { from: 1, to: 3, weight: 1 },
        { from: 3, to: 4, weight: 3 },
        { from: 1, to: 5, weight: 2 },
        { from: 5, to: 4, weight: 6 },
      ],
      nextId: 6,
    };
  },
  initialFrames(model): StepFrame[] {
    const graph = model;
    return [
      makeFrame(
        'graph-overview',
        'Graph / ready',
        'Vertices store state; weighted edges define the cost of movement.',
        'dist[source] = 0',
        'O(V + E)',
        ...graphScene(graph),
      ),
    ];
  },
  operations,
  run(model, operation, input): OperationResult {
    return executeGraph(model, operation, input ?? '0 1 4');
  },
};
