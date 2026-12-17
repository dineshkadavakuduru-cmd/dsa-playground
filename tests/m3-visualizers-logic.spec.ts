import { expect, test } from "@playwright/test";
import {
  avlAudit,
  createInitialModel,
  executeOperation,
  initialFrames,
  isBstOrdered,
  isMinHeap,
  type HeapModel,
  type StepFrame,
  type StructureKind,
  type TreeModel,
  type TreeNode,
  type TrieModel,
} from "../app/_lib/visualizers/all";

function panel(frame: StepFrame, labelStart: string): string[] {
  return frame.panels?.find((item) => item.label.startsWith(labelStart))?.values ?? [];
}

function panelEntry(frame: StepFrame, labelStart: string) {
  const entry = frame.panels?.find((item) => item.label.startsWith(labelStart));
  if (!entry) throw new Error(`Missing panel starting with "${labelStart}" in frame ${frame.id}`);
  return entry;
}

function expectFrameContract(frame: StepFrame) {
  expect(frame.id.length).toBeGreaterThan(0);
  expect(frame.title.length).toBeGreaterThan(0);
  expect(frame.narration.length).toBeGreaterThan(0);
  expect(frame.pseudocode.length).toBeGreaterThan(0);
  expect(frame.complexity.length).toBeGreaterThan(0);
  expect(Array.isArray(frame.nodes)).toBe(true);
  expect(Array.isArray(frame.edges)).toBe(true);
  expect(frame.nodes.length + frame.edges.length).toBeLessThanOrEqual(70);
}

function nodeCount(node?: TreeNode): number {
  if (!node) return 0;
  return 1 + nodeCount(node.left) + nodeCount(node.right);
}

function inorder(node?: TreeNode, out: number[] = []): number[] {
  if (!node) return out;
  inorder(node.left, out);
  out.push(node.value);
  inorder(node.right, out);
  return out;
}

function treeHeight(node?: TreeNode): number {
  if (!node) return 0;
  return 1 + Math.max(treeHeight(node.left), treeHeight(node.right));
}

const TRAVERSAL_ORDER: Record<string, number[]> = {
  preorder: [8, 3, 1, 6, 4, 7, 10, 14, 13],
  inorder: [1, 3, 4, 6, 7, 8, 10, 13, 14],
  postorder: [1, 4, 7, 6, 3, 13, 14, 10, 8],
  "level-order": [8, 3, 10, 1, 6, 14, 4, 7, 13],
};

test.describe("tree-traversal visualizer", () => {
  test("fixture is a 9-node BST with the documented shape", () => {
    const model = createInitialModel("tree-traversal") as TreeModel;
    expect(nodeCount(model.root)).toBe(9);
    expect(isBstOrdered(model.root)).toBe(true);
    expect(treeHeight(model.root)).toBe(4);
    const overview = initialFrames("tree-traversal", model)[0];
    expect(overview.nodes).toHaveLength(9);
    expect(overview.edges).toHaveLength(8);
    expect(panelEntry(overview, "Call stack").values).toEqual([]);
    expect(panelEntry(overview, "Output").values).toEqual([]);
  });

  for (const operation of ["preorder", "inorder", "postorder", "level-order"]) {
    test(`${operation} emits the reference order with live overlays and unchanged model`, () => {
      const start = createInitialModel("tree-traversal") as TreeModel;
      const before = JSON.stringify(start);
      const result = executeOperation("tree-traversal", start, operation);
      expect(JSON.stringify(result.model)).toBe(before);
      expect(result.frames.length).toBeGreaterThan(9);
      result.frames.forEach(expectFrameContract);

      for (const frame of result.frames) {
        expect(frame.nodes).toHaveLength(9);
        expect(frame.edges).toHaveLength(8);
        const output = panel(frame, "Output");
        const visitedCount = frame.nodes.filter((node) => node.visited).length;
        expect(visitedCount).toBe(output.length);
        if (operation === "level-order") {
          const queue = panel(frame, "Queue");
          expect(panelEntry(frame, "Queue").activeIndices ?? []).toEqual(queue.length ? [0] : []);
          expect(frame.complexity).toContain("O(w)");
        } else {
          expect(panelEntry(frame, "Call stack").activeIndices ?? []).toEqual(
            panel(frame, "Call stack").length ? [panel(frame, "Call stack").length - 1] : [],
          );
          expect(frame.complexity).toContain("O(h)");
          const stack = panel(frame, "Call stack");
          expect(stack.length).toBeLessThanOrEqual(4);
          const active = frame.nodes.find((node) => node.active);
          if (stack.length > 0) {
            expect(active?.label).toBe(stack[stack.length - 1]);
          } else {
            expect(active).toBeUndefined();
          }
        }
      }

      const last = result.frames[result.frames.length - 1];
      expect(panel(last, "Output")).toEqual(TRAVERSAL_ORDER[operation].map(String));
      expect(last.counts?.visited).toBe(9);
      const lastStack = panel(last, "Call stack");
      const lastQueue = panel(last, "Queue");
      expect(lastStack).toEqual([]);
      expect(lastQueue).toEqual([]);
    });
  }

  test("DFS output panels grow one node at a time and never repeat a node", () => {
    const start = createInitialModel("tree-traversal") as TreeModel;
    for (const operation of ["preorder", "inorder", "postorder"]) {
      const frames = executeOperation("tree-traversal", start, operation).frames;
      let previous: string[] = [];
      for (const frame of frames) {
        const output = panel(frame, "Output");
        const grown = output.length === previous.length + 1 && previous.every((value, index) => output[index] === value);
        expect(output.length === previous.length || grown).toBe(true);
        previous = output;
      }
      expect(new Set(previous).size).toBe(9);
    }
  });

  test("traversal overview and operations are deterministic", () => {
    const start = createInitialModel("tree-traversal") as TreeModel;
    for (const operation of ["preorder", "inorder", "postorder", "level-order"]) {
      expect(executeOperation("tree-traversal", start, operation).frames)
        .toEqual(executeOperation("tree-traversal", start, operation).frames);
    }
  });
});

test.describe("trie visualizer", () => {
  const kind: StructureKind = "trie";

  test("seed stores five words as shared character paths with labeled edges", () => {
    const model = createInitialModel(kind) as TrieModel;
    expect(model.words).toEqual(["cat", "car", "card", "dog", "do"]);
    expect(model.nodes.length).toBeLessThanOrEqual(32);
    const overview = initialFrames(kind, model)[0];
    expect(overview.edges.length).toBeGreaterThan(0);
    overview.edges.forEach((edge) => expect(edge.label).toMatch(/^[a-z]$/));
    expect(panel(overview, "Words")).toEqual(["car", "card", "cat", "do", "dog"]);
    expect(overview.narration).toContain("a–z");
    expect(overview.narration).toContain("deletion");
  });

  test("insert walks existing prefix nodes and creates only missing characters", () => {
    const start = createInitialModel(kind) as TrieModel;
    const beforeNodes = start.nodes.length;
    const result = executeOperation(kind, start, "insert", "care");
    const next = result.model as TrieModel;
    expect(next.words).toContain("care");
    expect(next.nodes.length).toBe(beforeNodes + 1);
    result.frames.forEach(expectFrameContract);
    const final = result.frames[result.frames.length - 1];
    expect(panel(final, "Words")).toContain("care");
    const terminalNode = final.nodes.find((node) => node.id === `trie-${next.nodes[next.nodes.length - 1].id}`);
    expect(terminalNode?.visited).toBe(true);
    expect(terminalNode?.detail).toContain("end");
    expect(final.nodes.some((node) => node.path)).toBe(true);
  });

  test("search distinguishes complete words, prefix-only nodes, and missing edges", () => {
    const start = createInitialModel(kind) as TrieModel;
    const found = executeOperation(kind, start, "search", "car");
    expect(panel(found.frames[found.frames.length - 1], "Search result")).toEqual(["car"]);
    expect(found.frames[found.frames.length - 1].nodes.some((node) => node.visited)).toBe(true);

    const prefixOnly = executeOperation(kind, start, "search", "ca");
    const prefixFinal = prefixOnly.frames[prefixOnly.frames.length - 1];
    expect(panel(prefixFinal, "Search result")).toEqual([]);
    expect(prefixFinal.title).toContain("prefix only");

    const missing = executeOperation(kind, start, "search", "xyz");
    const missingFinal = missing.frames[missing.frames.length - 1];
    expect(panel(missingFinal, "Search result")).toEqual([]);
    expect(missingFinal.title).toContain("missing edge");
    for (const result of [found, prefixOnly, missing]) {
      result.frames.forEach(expectFrameContract);
      expect(result.model).toBe(start);
    }
  });

  test("prefix and autocomplete return sorted matching words and highlight terminals", () => {
    const start = createInitialModel(kind) as TrieModel;
    for (const operation of ["prefix", "autocomplete"]) {
      const result = executeOperation(kind, start, operation, "ca");
      result.frames.forEach(expectFrameContract);
      expect(result.model).toBe(start);
      const final = result.frames[result.frames.length - 1];
      expect(panel(final, "Matches")).toEqual(["car", "card", "cat"]);
      expect(final.nodes.some((node) => node.visited)).toBe(true);
    }
    const all = executeOperation(kind, start, "prefix", "c");
    expect(panel(all.frames[all.frames.length - 1], "Matches")).toEqual(["car", "card", "cat"]);
    const none = executeOperation(kind, start, "prefix", "zz");
    expect(panel(none.frames[none.frames.length - 1], "Matches")).toEqual([]);
  });

  test("invalid input, duplicates, and the 8-word cap hold without mutating", () => {
    const start = createInitialModel(kind) as TrieModel;
    for (const bad of ["", "   ", "Cat", "c4t", "abcdefghi", "two words"]) {
      const result = executeOperation(kind, start, "insert", bad);
      expect(result.model).toEqual(start);
      expect(result.frames).toHaveLength(1);
      expect(result.frames[0].title).toContain("held");
    }
    const duplicate = executeOperation(kind, start, "insert", "cat");
    expect(duplicate.model).toBe(start);
    expect(duplicate.frames[0].title).toContain("duplicate");

    let model: TrieModel = start;
    for (const word of ["care", "cab", "cabin"]) {
      const result = executeOperation(kind, model, "insert", word);
      model = result.model as TrieModel;
    }
    expect(model.words).toHaveLength(8);
    const capped = executeOperation(kind, model, "insert", "zoo");
    expect(capped.model).toBe(model);
    expect(capped.frames[0].title).toContain("held");
    expect(capped.frames[0].narration).toContain("8-word");
  });

  test("the 32-node cap holds and leaves the trie unchanged", () => {
    const start = createInitialModel(kind) as TrieModel;
    const first = executeOperation(kind, start, "insert", "abcdefgh");
    const second = executeOperation(kind, first.model, "insert", "stuvwxyz");
    const full = second.model as TrieModel;
    expect(full.nodes.length).toBe(25);
    expect(full.words).toHaveLength(7);
    const capped = executeOperation(kind, full, "insert", "mnopqrst");
    expect(capped.model).toEqual(full);
    expect(capped.frames).toHaveLength(1);
    expect(capped.frames[0].title).toContain("held");
    expect(capped.frames[0].narration).toContain("32-node");
    for (const frame of executeOperation(kind, full, "prefix", "abcdefgh").frames) {
      expectFrameContract(frame);
      expect(frame.nodes.length).toBeLessThanOrEqual(32);
    }
  });
});

test.describe("avl-rotations visualizer", () => {
  const kind: StructureKind = "avl-rotations";

  function expectSettled(result: ReturnType<typeof executeOperation>) {
    const tree = result.model as TreeModel;
    const audit = avlAudit(tree.root);
    expect(audit.ok, `violations: ${audit.violations.join(",")}`).toBe(true);
    expect(isBstOrdered(tree.root)).toBe(true);
    for (const node of result.frames[result.frames.length - 1].nodes) {
      expect(node.detail ?? "").toMatch(/^bf -?\d+$/);
    }
  }

  test("overview carries balance-factor detail under the left-minus-right convention", () => {
    const start = createInitialModel(kind) as TreeModel;
    expect(avlAudit(start.root).ok).toBe(true);
    const overview = initialFrames(kind, start)[0];
    expect(overview.narration).toContain("height(left) − height(right)");
    expect(overview.nodes.every((node) => /^bf /.test(node.detail ?? ""))).toBe(true);
  });

  for (const kindCase of [
    ["case-ll", "rotate-right"],
    ["case-lr", "rotate-left"],
    ["case-rr", "rotate-left"],
    ["case-rl", "rotate-right"],
  ] as const) {
    const [operation, camera] = kindCase;
    test(`${operation} rotates the canonical case, pulses the unbalanced node, and arcs re-parented links`, () => {
      const result = executeOperation(kind, createInitialModel(kind), operation, "");
      result.frames.forEach(expectFrameContract);
      expectSettled(result);
      const tree = result.model as TreeModel;
      expect(tree.root?.value).toBe(20);
      expect(tree.root?.left?.value).toBe(10);
      expect(tree.root?.right?.value).toBe(30);
      expect(result.frames.some((frame) => frame.nodes.some((node) => node.motion === "pulse" && node.active))).toBe(true);
      expect(result.frames.some((frame) => frame.camera === camera)).toBe(true);
      expect(result.frames.some((frame) => frame.edges.some((edge) => edge.arc && edge.path))).toBe(true);
      expect(result.frames.some((frame) => frame.nodes.some((node) => node.motion === "arc"))).toBe(true);
    });
  }

  test("sorted inserts rotate and keep |bf| <= 1 with logarithmic height", () => {
    let model: TreeModel = { nextId: 1 };
    const seenCameras = new Set<string>();
    for (let value = 1; value <= 15; value += 1) {
      const result = executeOperation(kind, model, "insert", String(value));
      result.frames.forEach(expectFrameContract);
      expectSettled(result);
      model = result.model as TreeModel;
      expect(nodeCount(model.root)).toBe(value);
      expect(inorder(model.root)).toEqual(Array.from({ length: value }, (_, index) => index + 1));
      const bound = Math.ceil(1.4405 * Math.log2(value + 2) - 0.3277);
      expect(treeHeight(model.root)).toBeLessThanOrEqual(bound);
      result.frames.forEach((frame) => {
        if (frame.camera && frame.camera !== "default") seenCameras.add(frame.camera);
      });
    }
    expect(seenCameras.has("rotate-left") || seenCameras.has("rotate-right")).toBe(true);
  });

  test("insertion duplicates are rejected and insertion needs at most one rotation case", () => {
    const start = createInitialModel(kind) as TreeModel;
    const duplicate = executeOperation(kind, start, "insert", String(start.root?.value));
    expect(duplicate.model).toEqual(start);
    expect(duplicate.frames.some((frame) => frame.title.includes("duplicate"))).toBe(true);
    expect(duplicate.frames.some((frame) => frame.title.startsWith("Rotation"))).toBe(false);
    expectSettled(duplicate);

    let model: TreeModel = { nextId: 1 };
    for (let value = 1; value <= 15; value += 1) {
      const result = executeOperation(kind, model, "insert", String(value));
      expectSettled(result);
      expect(result.frames.filter((frame) => frame.title.includes("Insert / unbalanced")).length).toBeLessThanOrEqual(1);
      expect(result.frames.filter((frame) => frame.title.startsWith("Rotation")).length).toBeLessThanOrEqual(2);
      model = result.model as TreeModel;
    }
    const capped = executeOperation(kind, model, "insert", "16");
    expect(capped.model).toEqual(model);
    expect(capped.frames[0].narration).toContain("15");
    expect(capped.frames[0].title).toContain("held");
  });

  test("delete can cascade rotations up the path and remove every kind of node", () => {
    const sequence = [10, 5, 15, 3, 7, 12, 18, 1, 2, 4, 6, 8, 9, 11, 13];
    let model: TreeModel = { nextId: 1 };
    for (const value of sequence) {
      model = executeOperation(kind, model, "insert", String(value)).model as TreeModel;
    }
    const cascade = executeOperation(kind, model, "delete", "3");
    expectSettled(cascade);
    const unbalanced = cascade.frames.filter((frame) => frame.title.includes("Delete / unbalanced"));
    expect(unbalanced.length).toBeGreaterThanOrEqual(2);
    const rotations = cascade.frames.filter((frame) => frame.title.startsWith("Rotation"));
    expect(rotations.length).toBeGreaterThanOrEqual(2);
    const sortedSequence = [...sequence].sort((a, b) => a - b);
    const cascadeTree = cascade.model as TreeModel;
    expect(nodeCount(cascadeTree.root)).toBe(sequence.length - 1);
    expect(inorder(cascadeTree.root)).toEqual(sortedSequence.filter((value) => value !== 3));

    for (const value of [10, 18, 1]) {
      const removed = executeOperation(kind, model, "delete", String(value));
      expectSettled(removed);
      expect(nodeCount((removed.model as TreeModel).root)).toBe(sequence.length - 1);
      expect(inorder((removed.model as TreeModel).root)).toEqual(sortedSequence.filter((item) => item !== value));
    }
    const absent = executeOperation(kind, model, "delete", "99");
    expect(absent.model).toEqual(model);
    expect(absent.frames.some((frame) => frame.title.includes("absent"))).toBe(true);
    expectSettled(absent);
  });

  test("operations delete through two-child nodes and reject invalid input", () => {
    let model: TreeModel = { nextId: 1 };
    for (const value of [50, 25, 75, 10, 35, 60, 90]) {
      model = executeOperation(kind, model, "insert", String(value)).model as TreeModel;
    }
    for (const target of [50, 25, 10, 75]) {
      const removed = executeOperation(kind, model, "delete", String(target));
      expectSettled(removed);
      expect(inorder((removed.model as TreeModel).root)).toEqual([10, 25, 35, 50, 60, 75, 90].filter((value) => value !== target));
    }
    for (const bad of ["", "abc", "3.5", "100001"]) {
      const invalid = executeOperation(kind, model, "insert", bad);
      expect(invalid.model).toEqual(model);
      expect(invalid.frames[0].title).toContain("held");
      expectSettled(invalid);
    }
  });
});

test.describe("heap-dual visualizer", () => {
  const kind: StructureKind = "heap-dual";

  function expectHeapFrameSync(frame: StepFrame) {
    const values = (frame.array ?? []).map(Number);
    expect(frame.nodes).toHaveLength(values.length);
    expect(frame.nodes.map((node) => Number(node.label))).toEqual(values);
    frame.nodes.forEach((node, index) => expect(node.detail).toBe(`i=${index}`));
    expect(frame.edges).toHaveLength(Math.max(0, values.length - 1));
    const activeFromNodes = frame.nodes
      .map((node, index) => (node.active ? index : -1))
      .filter((index) => index >= 0);
    const activeIndices = [...(frame.activeIndices ?? [])].sort((a, b) => a - b);
    expect(activeIndices).toEqual(activeFromNodes);
  }

  test("seed fixture is a 0-based min-heap shown in both views", () => {
    const model = createInitialModel(kind) as HeapModel;
    expect(isMinHeap(model.values)).toBe(true);
    expect(model.values).toEqual([1, 4, 3, 10, 8, 7]);
    const overview = initialFrames(kind, model)[0];
    expect(overview.array).toEqual(model.values.map(String));
    expect(overview.narration).toContain("parent(i) = floor((i - 1) / 2)");
    expectHeapFrameSync(overview);
  });

  test("insert appends, sifts up, and preserves the min-heap property after every operation", () => {
    let model: HeapModel = { values: [] };
    const stream = [5, 1, 5, 2, 2, 8, 0, 9];
    const sortedSoFar: number[] = [];
    for (const value of stream) {
      const before = JSON.stringify(model);
      sortedSoFar.push(value);
      sortedSoFar.sort((a, b) => a - b);
      const result = executeOperation(kind, model, "insert", String(value));
      expect(JSON.stringify(model)).toBe(before);
      result.frames.forEach((frame) => {
        expectFrameContract(frame);
        expectHeapFrameSync(frame);
        expect([...(frame.array ?? []).map(Number)].sort((a, b) => a - b)).toEqual(sortedSoFar);
        expect(frame.counts).toBeDefined();
      });
      const final = result.frames[result.frames.length - 1];
      expect(final.title).toContain("settled");
      expect(isMinHeap((final.array ?? []).map(Number))).toBe(true);
      model = result.model as HeapModel;
      expect(isMinHeap(model.values)).toBe(true);
      expect([...model.values].sort((a, b) => a - b)).toEqual(sortedSoFar);
      expect(model.values[0]).toBe(sortedSoFar[0]);
      expect(result.frames[0].title).toContain("append");
      expect(result.frames.length).toBeGreaterThanOrEqual(2);
    }
  });

  test("extract removes the root, sifts down, and drains in ascending order", () => {
    const source = executeOperation(kind, { values: [] }, "build-heap", "9, 4, 7, 1, 8, 2, 4").model as HeapModel;
    expect(isMinHeap(source.values)).toBe(true);
    const originalSorted = [...source.values].sort((a, b) => a - b);
    const extracted: number[] = [];
    let model = source;
    while (model.values.length > 0) {
      const before = [...model.values].sort((a, b) => a - b);
      const snapshot = JSON.stringify(model);
      const result = executeOperation(kind, model, "extract", "");
      expect(JSON.stringify(model)).toBe(snapshot);
      result.frames.forEach((frame) => {
        expectFrameContract(frame);
        expectHeapFrameSync(frame);
        if (frame.id.endsWith("-1")) {
          expect(isMinHeap((frame.array ?? []).map(Number))).toBe(true);
        }
      });
      extracted.push(before[0]);
      model = result.model as HeapModel;
      expect(isMinHeap(model.values)).toBe(true);
      expect(model.values).toHaveLength(before.length - 1);
      expect([...model.values].sort((a, b) => a - b)).toEqual(before.slice(1));
      const final = result.frames[result.frames.length - 1];
      expect(final.title).toContain("settled");
      expect(final.array).toEqual(model.values.map(String));
    }
    expect(extracted).toEqual(originalSorted);
    const empty = executeOperation(kind, model, "extract", "");
    expect(empty.model).toEqual(model);
    expect(empty.frames[0].title).toContain("empty");
  });

  test("peek is O(1), read-only, and holds on empty input", () => {
    const model = createInitialModel(kind) as HeapModel;
    const snapshot = JSON.stringify(model);
    const result = executeOperation(kind, model, "peek", "");
    expect(JSON.stringify(model)).toBe(snapshot);
    expect(result.model).toEqual(model);
    expect(result.frames).toHaveLength(1);
    expect(result.frames[0].title).toContain("root");
    expect(result.frames[0].complexity).toBe("O(1) peek");
    expectHeapFrameSync(result.frames[0]);
    expect(result.frames[0].activeIndices).toEqual([0]);
    const empty = executeOperation(kind, { values: [] }, "peek", "");
    expect(empty.frames[0].title).toContain("empty");
  });

  test("build-heap is bottom-up, valid, and states the O(n) level-sum intuition", () => {
    const input = [9, 4, 7, 1, 8, 2, 11, 3];
    const raw = input.join(", ");
    const result = executeOperation(kind, createInitialModel(kind), "build-heap", raw);
    result.frames.forEach((frame) => {
      expectFrameContract(frame);
      expectHeapFrameSync(frame);
    });
    expect(result.frames[0].title).toContain("input");
    const final = result.frames[result.frames.length - 1];
    expect(final.title).toBe("Build-heap / complete");
    expect(final.narration).toContain("O(n)");
    expect(final.narration).toContain("half the nodes are leaves");
    expect(final.narration).toContain("n/4·1");
    expect(final.narration).toContain("not sorted");
    expect(final.counts?.swaps ?? 0).toBeGreaterThan(0);
    const model = result.model as HeapModel;
    expect(isMinHeap(model.values)).toBe(true);
    expect([...model.values].sort((a, b) => a - b)).toEqual([...input].sort((a, b) => a - b));

    const alreadyHeap = executeOperation(kind, createInitialModel(kind), "build-heap", "1, 2, 3, 4, 5, 6");
    expect((alreadyHeap.frames[alreadyHeap.frames.length - 1].counts?.swaps ?? 0)).toBe(0);
    expect(isMinHeap((alreadyHeap.model as HeapModel).values)).toBe(true);
  });

  test("insert caps at 15 values and invalid inputs are held", () => {
    const full = executeOperation(
      kind,
      { values: [] },
      "build-heap",
      "15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1",
    ).model as HeapModel;
    expect(full.values).toHaveLength(15);
    const snapshot = JSON.stringify(full);
    const capped = executeOperation(kind, full, "insert", "99");
    expect(capped.model).toEqual(full);
    expect(capped.frames[0].title).toContain("held");
    for (const bad of ["", "abc", "2.5", "100001"]) {
      const invalid = executeOperation(kind, full, "insert", bad);
      expect(invalid.model).toEqual(full);
      expect(invalid.frames[0].title).toContain("held");
    }
    for (const bad of ["1,a", "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16"]) {
      const invalid = executeOperation(kind, full, "build-heap", bad);
      expect(invalid.model).toEqual(full);
      expect(invalid.frames[0].title).toContain("held");
    }
    expect(JSON.stringify(full)).toBe(snapshot);
  });

  test("top-K keeps a size-K min-heap, streams its own input, and leaves the model unchanged", () => {
    const model = createInitialModel(kind) as HeapModel;
    const result = executeOperation(kind, model, "top-k", "3 | 5, 1, 9, 3, 7, 2");
    expect(result.model).toBe(model);
    result.frames.forEach((frame) => {
      expectFrameContract(frame);
      expectHeapFrameSync(frame);
      expect(isMinHeap((frame.array ?? []).map(Number))).toBe(true);
      expect((frame.array ?? []).length).toBeLessThanOrEqual(3);
      const streamPanel = panelEntry(frame, "Stream");
      expect(streamPanel.values).toEqual(["5", "1", "9", "3", "7", "2"]);
    });
    const final = result.frames[result.frames.length - 1];
    expect(panel(final, "Top k")).toEqual(["9", "7", "5"]);
    expect(final.narration).toContain("O(n log k)");
    expect(final.narration).toContain("unchanged");

    const withDuplicates = executeOperation(kind, model, "top-k", "2 | 4, 4, 5, 5, 1, 5");
    expect(panel(withDuplicates.frames[withDuplicates.frames.length - 1], "Top k")).toEqual(["5", "5"]);
    for (const bad of ["", "3", "0 | 1,2", "5 | 1,2", "2 | 1,a", "2 | " + Array.from({ length: 17 }, (_, i) => i).join(",")]) {
      const invalid = executeOperation(kind, model, "top-k", bad);
      expect(invalid.model).toBe(model);
      expect(invalid.frames[0].title).toContain("held");
    }
  });

  test("running median upholds both two-heap invariants after every insert", () => {
    const model = createInitialModel(kind) as HeapModel;
    const stream = [5, 15, 1, 3, 8];
    const result = executeOperation(kind, model, "median", stream.join(", "));
    expect(result.model).toBe(model);
    expect(result.frames.length).toBeGreaterThanOrEqual(stream.length + 2);
    result.frames.forEach((frame, frameIndex) => {
      expectFrameContract(frame);
      expectHeapFrameSync(frame);
      if (frameIndex === 0) {
        expect(panel(frame, "Lower")).toEqual([]);
        expect(panel(frame, "Upper")).toEqual([]);
        expect(panel(frame, "Running median")).toEqual([]);
        return;
      }
      const lower = panel(frame, "Lower").map(Number);
      const upper = panel(frame, "Upper").map(Number);
      const streamEntry = panelEntry(frame, "Stream");
      const processed = (streamEntry.activeIndices?.[0] ?? -1) + 1;
      expect(lower.length + upper.length).toBe(processed);
      expect(lower.length - upper.length === 0 || lower.length - upper.length === 1).toBe(true);
      for (let index = 1; index < lower.length; index += 1) {
        expect(lower[Math.floor((index - 1) / 2)]).toBeGreaterThanOrEqual(lower[index]);
      }
      for (let index = 1; index < upper.length; index += 1) {
        expect(upper[Math.floor((index - 1) / 2)]).toBeLessThanOrEqual(upper[index]);
      }
      if (lower.length > 0 && upper.length > 0) {
        expect(Math.max(...lower)).toBeLessThanOrEqual(Math.min(...upper));
      }
      const expectedSorted = stream.slice(0, processed).sort((a, b) => a - b);
      expect([...lower, ...upper].sort((a, b) => a - b)).toEqual(expectedSorted);
      const middle = expectedSorted.length / 2;
      const numericMedian = expectedSorted.length % 2 === 1
        ? expectedSorted[(expectedSorted.length - 1) / 2]
        : (expectedSorted[middle - 1] + expectedSorted[middle]) / 2;
      const expectedMedian = Number.isInteger(numericMedian) ? String(numericMedian) : numericMedian.toFixed(1);
      expect(panel(frame, "Running median")).toEqual([expectedMedian]);
      expect(frame.title.length).toBeGreaterThan(0);
    });
    const final = result.frames[result.frames.length - 1];
    expect(final.title).toBe("Running median / complete");
    expect(panel(final, "Running median")).toEqual(["5"]);
    expect(final.narration).toContain("unchanged");

    const even = executeOperation(kind, model, "median", "1, 2, 3, 4");
    const evenFinal = even.frames[even.frames.length - 1];
    expect(panel(evenFinal, "Running median")).toEqual(["2.5"]);
    const duplicates = executeOperation(kind, model, "median", "4, 4, 4, 4");
    const duplicateFinal = duplicates.frames[duplicates.frames.length - 1];
    expect(panel(duplicateFinal, "Running median")).toEqual(["4"]);

    for (const bad of ["", "1,a", Array.from({ length: 17 }, (_, i) => i).join(",")]) {
      const invalid = executeOperation(kind, model, "median", bad);
      expect(invalid.model).toBe(model);
      expect(invalid.frames[0].title).toContain("held");
    }
  });
});
