import type { OperationResult, SceneEdge, SceneNode, StepFrame, Visualizer } from "./types";
import { heldFrame, makeFrame, type TrieModel, type TrieNode } from "./shared";
import { MANIFEST } from "./manifest";

const { label, short, description, complexity, operations } = MANIFEST.trie;

// Trie teaching visualizer. Keys are lowercase a–z only (1–8 letters), with a
// 32-node scene cap and at most 8 stored words. Alphabet lookups use a sparse
// child record, so each operation walks at most L edges. Word deletion is out
// of scope for this stage and is stated in the overview/lesson copy.

export const MAX_TRIE_WORD_LENGTH = 8;
export const MAX_TRIE_WORDS = 8;
export const MAX_TRIE_NODES = 32;

function emptyRoot(): TrieNode {
  return { id: 0, prefix: "", char: "", terminal: false, children: {} };
}

function cloneTrie(model: TrieModel): TrieModel {
  return {
    nodes: model.nodes.map((node) => ({ ...node, children: { ...node.children } })),
    words: [...model.words],
    nextId: model.nextId,
  };
}

function buildTrie(words: string[]): TrieModel {
  const nodes: TrieNode[] = [emptyRoot()];
  let nextId = 1;
  for (const word of words) {
    let current = nodes[0];
    for (const char of word) {
      const existing = current.children[char];
      if (existing === undefined) {
        const created: TrieNode = {
          id: nextId,
          prefix: current.prefix + char,
          char,
          terminal: false,
          children: {},
        };
        nextId += 1;
        nodes.push(created);
        current.children[char] = created.id;
        current = created;
      } else {
        current = nodes[existing];
      }
    }
    current.terminal = true;
  }
  return { nodes, words, nextId };
}

export function parseTrieWord(raw: string | undefined): { ok: true; value: string } | { ok: false; reason: string } {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return { ok: false, reason: "Type a lowercase word using the letters a–z." };
  }
  if (!/^[a-z]+$/.test(trimmed)) {
    return { ok: false, reason: `"${trimmed}" uses characters outside the teaching alphabet a–z (lowercase only).` };
  }
  if (trimmed.length > MAX_TRIE_WORD_LENGTH) {
    return { ok: false, reason: `"${trimmed}" is longer than the ${MAX_TRIE_WORD_LENGTH}-letter stage limit.` };
  }
  return { ok: true, value: trimmed };
}

function sortedMatches(words: string[], prefix: string): string[] {
  return words.filter((word) => word.startsWith(prefix)).slice().sort();
}

function trieScene(
  model: TrieModel,
  options: { activeId?: number; pathIds?: number[]; matchedIds?: number[] } = {},
): [SceneNode[], SceneEdge[]] {
  const nodesById = new Map(model.nodes.map((node) => [node.id, node]));
  const depth = new Map<number, number>([[0, 0]]);
  const positions = new Map<number, { x: number; y: number }>();
  let slot = 0;
  const layout = (id: number): number => {
    const node = nodesById.get(id);
    if (!node) return 0;
    const childIds = Object.keys(node.children)
      .sort()
      .map((char) => node.children[char]);
    for (const childId of childIds) depth.set(childId, (depth.get(id) ?? 0) + 1);
    if (childIds.length === 0) {
      const x = slot * 2.35;
      slot += 1;
      positions.set(id, { x, y: -(depth.get(id) ?? 0) * 2.15 });
      return x;
    }
    const childXs = childIds.map((childId) => layout(childId));
    const x = (Math.min(...childXs) + Math.max(...childXs)) / 2 || 0;
    positions.set(id, { x, y: -(depth.get(id) ?? 0) * 2.15 });
    return x;
  };
  layout(0);
  const minX = Math.min(...Array.from(positions.values()).map((p) => p.x));
  const maxX = Math.max(...Array.from(positions.values()).map((p) => p.x));
  const shift = (minX + maxX) / 2;
  const path = new Set((options.pathIds ?? []).map((id) => `trie-${id}`));
  const matched = new Set((options.matchedIds ?? []).map((id) => `trie-${id}`));
  const nodes: SceneNode[] = model.nodes.map((node) => {
    const position = positions.get(node.id) ?? { x: 0, y: 0 };
    const id = `trie-${node.id}`;
    return {
      id,
      label: node.id === 0 ? "·" : node.char,
      detail: node.id === 0 ? "root" : node.terminal ? `end · ${node.prefix}` : node.prefix,
      position: { x: position.x - shift, y: position.y, z: 0 },
      shape: node.id === 0 ? "sphere" : "box",
      active: node.id === options.activeId,
      path: path.has(id),
      visited: matched.has(id),
    };
  });
  const edges: SceneEdge[] = [];
  for (const parent of model.nodes) {
    for (const char of Object.keys(parent.children).sort()) {
      const childId = parent.children[char];
      const from = `trie-${parent.id}`;
      const to = `trie-${childId}`;
      edges.push({
        id: `trie-edge-${parent.id}-${childId}`,
        from,
        to,
        label: char,
        path: path.has(from) && path.has(to),
      });
    }
  }
  return [nodes, edges];
}

function findMatchesNode(model: TrieModel, prefix: string): { nodeIds: number[]; terminalIds: number[] } {
  const pathIds = [0];
  let current = model.nodes[0];
  for (const char of prefix) {
    const childId = current.children[char];
    if (childId === undefined) return { nodeIds: pathIds, terminalIds: [] };
    pathIds.push(childId);
    current = model.nodes[childId];
  }
  const terminalIds: number[] = [];
  const collect = (node: TrieNode) => {
    if (node.terminal) terminalIds.push(node.id);
    for (const childId of Object.values(node.children)) collect(model.nodes[childId]);
  };
  collect(current);
  return { nodeIds: pathIds, terminalIds };
}

function makeTrieRun(model: TrieModel, operation: string, rawInput?: string): OperationResult {
  const parsed = parseTrieWord(rawInput);
  if (!parsed.ok) {
    const [nodes, edges] = trieScene(model);
    return {
      model,
      frames: [
        heldFrame(
          `trie-${operation}-invalid`,
          "Trie / held",
          `Invalid input. ${parsed.reason}`,
          "require 1–8 lowercase a–z letters",
          nodes,
          edges,
          { panels: [{ label: "Matches", values: [] }], counts: { walked: 0, nodes: model.nodes.length } },
        ),
      ],
    };
  }
  const word = parsed.value;
  if (operation === "insert") return insertTrieWord(model, word);
  if (operation === "search") return searchTrieWord(model, word);
  if (operation === "prefix") return prefixTrieMatches(model, word, false);
  return prefixTrieMatches(model, word, true);
}

function insertTrieWord(model: TrieModel, word: string): OperationResult {
  const [baseNodes, baseEdges] = trieScene(model);
  if (model.words.includes(word)) {
    const { nodeIds } = findMatchesNode(model, word);
    const terminal = nodeIds[nodeIds.length - 1];
    const [nodes, edges] = trieScene(model, { activeId: terminal, pathIds: nodeIds, matchedIds: [terminal] });
    return {
      model,
      frames: [
        heldFrame(
          "trie-insert-duplicate",
          "Insert / duplicate",
          `"${word}" is already stored; the trie is unchanged.`,
          "if word exists: return (unchanged)",
          nodes,
          edges,
          {
            panels: [{ label: "Words (sorted)", values: sortedMatches(model.words, "") }],
            counts: { walked: word.length, nodes: model.nodes.length },
          },
        ),
      ],
    };
  }
  if (model.words.length >= MAX_TRIE_WORDS) {
    return {
      model,
      frames: [
        heldFrame(
          "trie-insert-cap-words",
          "Insert / held",
          `The ${MAX_TRIE_WORDS}-word stage cap is full; "${word}" was not inserted.`,
          `if word count = ${MAX_TRIE_WORDS}: hold`,
          baseNodes,
          baseEdges,
          {
            panels: [{ label: "Words (sorted)", values: sortedMatches(model.words, "") }],
            counts: { walked: 0, nodes: model.nodes.length },
          },
        ),
      ],
    };
  }
  const next = cloneTrie(model);
  const frames: StepFrame[] = [];
  const pathIds = [0];
  let walked = 0;
  let created = 0;
  let sequence = 0;
  let capHit = false;
  const emit = (
    title: string,
    narration: string,
    pseudocode: string,
    activeId: number,
    matchedIds: number[] = [],
    prefixSoFar = "",
  ) => {
    sequence += 1;
    frames.push(
      makeFrame(
        `trie-insert-${sequence}`,
        title,
        narration,
        pseudocode,
        "O(L) time in key length L",
        ...trieScene(next, { activeId, pathIds: [...pathIds], matchedIds }),
        {
          panels: [{ label: "Words (sorted)", values: sortedMatches(next.words, ""), activeIndices: [] }],
          counts: { walked, nodes: next.nodes.length },
        },
      ),
    );
    void prefixSoFar;
  };
  emit(
    "Insert / begin",
    `Insert "${word}" by walking one node per character from the root. The alphabet is a–z.`,
    "node <- root",
    0,
  );
  let current = next.nodes[0];
  let prefix = "";
  for (const char of word) {
    walked += 1;
    prefix += char;
    const childId = current.children[char];
    if (childId !== undefined) {
      current = next.nodes[childId];
      pathIds.push(current.id);
      emit(
        "Insert / follow",
        `Edge "${char}" already exists for prefix "${prefix}"; follow it to node ${current.id}.`,
        "node <- node.children[ch]",
        current.id,
        [],
        prefix,
      );
    } else {
      if (next.nodes.length >= MAX_TRIE_NODES) {
        capHit = true;
        break;
      }
      const createdNode: TrieNode = {
        id: next.nextId,
        prefix,
        char,
        terminal: false,
        children: {},
      };
      next.nextId += 1;
      next.nodes.push(createdNode);
      current.children[char] = createdNode.id;
      current = createdNode;
      created += 1;
      pathIds.push(current.id);
      emit(
        "Insert / create",
        `No edge "${char}" exists at prefix "${prefix.slice(0, -1)}"; create node ${current.id} for "${prefix}".`,
        "create child node for ch",
        current.id,
        [],
        prefix,
      );
    }
  }
  if (capHit) {
    return {
      model,
      frames: [
        heldFrame(
          "trie-insert-cap-nodes",
          "Insert / held",
          `Inserting "${word}" would exceed the ${MAX_TRIE_NODES}-node stage cap, so the trie is unchanged.`,
          `if node count = ${MAX_TRIE_NODES}: hold`,
          baseNodes,
          baseEdges,
          {
            panels: [{ label: "Words (sorted)", values: sortedMatches(model.words, "") }],
            counts: { walked, nodes: model.nodes.length },
          },
        ),
      ],
    };
  }
  if (!current.terminal) {
    current.terminal = true;
  }
  next.words.push(word);
  pathIds.length = 0;
  const { nodeIds } = findMatchesNode(next, word);
  pathIds.push(...nodeIds);
  emit(
    "Insert / mark end",
    `Mark "${word}" as a complete word (visible label "end"). ${created} new node${created === 1 ? "" : "s"} created; the trie now stores ${next.words.length} word${next.words.length === 1 ? "" : "s"} in ${next.nodes.length} nodes. Delete is out of scope for this stage.`,
    "node.terminal <- true; words.add(word)",
    current.id,
    [current.id],
  );
  return { model: next, frames };
}

function searchTrieWord(model: TrieModel, word: string): OperationResult {
  const frames: StepFrame[] = [];
  let walked = 0;
  let sequence = 0;
  const pathIds = [0];
  let prefix = "";
  const emit = (
    title: string,
    narration: string,
    pseudocode: string,
    activeId: number,
    matchedIds: number[] = [],
    matches: string[] = [],
  ) => {
    sequence += 1;
    frames.push(
      makeFrame(
        `trie-search-${sequence}`,
        title,
        narration,
        pseudocode,
        "O(L) time in key length L",
        ...trieScene(model, { activeId, pathIds: [...pathIds], matchedIds }),
        {
          panels: [{ label: "Search result", values: matches }],
          counts: { walked, nodes: model.nodes.length },
        },
      ),
    );
  };
  emit(
    "Search / begin",
    `Search for "${word}" by following one character edge per step. Separate stored words share prefix paths.`,
    "node <- root",
    0,
    [],
    [],
  );
  let current = model.nodes[0];
  for (const char of word) {
    walked += 1;
    const childId = current.children[char];
    prefix += char;
    if (childId === undefined) {
      emit(
        "Search / missing edge",
        `Prefix "${prefix.slice(0, -1)}" has no edge "${char}". "${word}" is not stored, and no more characters need to be checked.`,
        "if child = null: return false",
        current.id,
        [],
        [],
      );
      return { model, frames };
    }
    current = model.nodes[childId];
    pathIds.push(current.id);
    emit(
      "Search / follow",
      `Follow edge "${char}" to prefix "${prefix}" (node ${current.id}).`,
      "node <- node.children[ch]",
      current.id,
      [],
      [],
    );
  }
  if (current.terminal) {
    emit(
      "Search / found",
      `"${word}" ends at node ${current.id}, which carries the end-of-word marker. It is present.`,
      "return node.terminal",
      current.id,
      [current.id],
      [word],
    );
  } else {
    emit(
      "Search / prefix only",
      `The path for "${word}" exists, but node ${current.id} is not marked as an end of word. "${word}" is only a prefix of longer stored words.`,
      "return node.terminal (false)",
      current.id,
      [],
      [],
    );
  }
  return { model, frames };
}

function prefixTrieMatches(model: TrieModel, prefix: string, autocomplete: boolean): OperationResult {
  const frames: StepFrame[] = [];
  let walked = 0;
  let sequence = 0;
  const pathIds = [0];
  const emit = (
    title: string,
    narration: string,
    pseudocode: string,
    activeId: number,
    matchedIds: number[] = [],
    matches: string[] = [],
  ) => {
    sequence += 1;
    frames.push(
      makeFrame(
        `trie-${autocomplete ? "autocomplete" : "prefix"}-${sequence}`,
        title,
        narration,
        pseudocode,
        "O(L) time plus collected matches",
        ...trieScene(model, { activeId, pathIds: [...pathIds], matchedIds }),
        {
          panels: [{ label: "Matches", values: matches }],
          counts: { walked, nodes: model.nodes.length },
        },
      ),
    );
  };
  const verb = autocomplete ? "Autocomplete" : "Prefix";
  emit(
    `${verb} / begin`,
    `${verb} starts at the root and follows the characters of "${prefix}".`,
    "node <- root",
    0,
  );
  let current = model.nodes[0];
  let traversed = "";
  for (const char of prefix) {
    walked += 1;
    traversed += char;
    const childId = current.children[char];
    if (childId === undefined) {
      emit(
        `${verb} / missing edge`,
        `Prefix "${traversed.slice(0, -1)}" has no edge "${char}". No stored word starts with "${prefix}".`,
        "if child = null: return []",
        current.id,
        [],
        [],
      );
      return { model, frames };
    }
    current = model.nodes[childId];
    pathIds.push(current.id);
    emit(
      `${verb} / follow`,
      `Follow edge "${char}" to "${traversed}". ${current.terminal ? "This node is also an end of word." : "No word ends here yet."}`,
      "node <- node.children[ch]",
      current.id,
      current.terminal ? [current.id] : [],
      sortedMatches(model.words, traversed),
    );
  }
  const { nodeIds, terminalIds } = findMatchesNode(model, prefix);
  pathIds.length = 0;
  pathIds.push(...nodeIds);
  const matches = sortedMatches(model.words, prefix);
  const terminalNodes = terminalIds;
  emit(
    `${verb} / results`,
    matches.length
      ? `"${prefix}" is a stored path. ${verb} ${autocomplete ? "suggestions" : "matches"} (${matches.length}): [${matches.join(", ")}]. Matching word ends are marked in green.`
      : `"${prefix}" is a stored path, but no word has it as a prefix. Matches: none.`,
    autocomplete ? "collect words under prefix; sort" : "collect words under prefix",
    current.id,
    terminalNodes,
    matches,
  );
  return { model, frames };
}

export const trieVisualizer: Visualizer<TrieModel> = {
  id: "trie",
  label,
  short,
  description,
  complexity,
  initialModel() {
    return buildTrie(["cat", "car", "card", "dog", "do"]);
  },
  initialFrames(model): StepFrame[] {
    return [
      makeFrame(
        "trie-overview",
        "Trie / ready",
        "Words share prefix paths: cat, car, and card share c-a, while dog and do share d-o. Nodes with an end-of-word label are complete words. Alphabet a–z and no deletion are stated teaching simplifications.",
        "start at root; follow one edge per character",
        "O(L) per operation",
        ...trieScene(model),
        {
          panels: [{ label: "Words (sorted)", values: sortedMatches(model.words, "") }],
          counts: { walked: 0, nodes: model.nodes.length },
        },
      ),
    ];
  },
  operations,
  run(model, operation, input): OperationResult {
    return makeTrieRun(model, operation, input);
  },
};
