import { makeFrame, parseStrictInt, randomValue } from "./shared";
import type { SceneEdge, SceneNode, StepFrame, Visualizer } from "./types";
import { MANIFEST } from "./manifest";

type Slot = number | null | "deleted";
type LinearOperation = "linear-probe" | "search" | "delete";

export interface HashTableModel {
  mode: "chaining" | "linear-probe";
  buckets: number[][];
  slots: Slot[];
}

const CHAIN_LIMIT = 6;
const SLOT_LIMIT = 10;
const CHAIN_COST = "Expected O(1) with evenly distributed keys and bounded load; worst case Θ(n) for n stored keys";
const PROBE_COST = "Expected O(1) with independent uniform homes and effective load (live keys and tombstones) bounded away from 1; worst case Θ(m) time for m slots";
const REHASH_COST = "Expected Θ(old slots + new slots + n) time with independent uniform new homes and load bounded away from 1; worst case Θ(old slots + new slots + n²) for n live keys";

// The lab uses nonnegative modulo as a teaching hash, not a library hash.
function home(key: number, capacity: number): number {
  return ((key % capacity) + capacity) % capacity;
}

interface Focus {
  index: number;
  key?: number;
  collision?: boolean;
}

function chainScene(buckets: number[][], focus?: Focus): [SceneNode[], SceneEdge[]] {
  const nodes: SceneNode[] = buckets.map((bucket, index) => ({
    id: `bucket-${index}`,
    label: String(index),
    detail: focus ? (bucket.length ? "chain" : "empty") : "bucket",
    position: { x: -2.6, y: 2.7 - index * 1.35, z: 0 },
    scale: { x: 0.65, y: 0.65, z: 0.65 },
    shape: "box",
    active: focus?.index === index && focus.key === undefined,
  }));
  const edges: SceneEdge[] = [];
  if (focus) {
    let previous = `bucket-${focus.index}`;
    for (const [index, key] of buckets[focus.index].entries()) {
      const id = `key-${key}`;
      const column = index < 3 ? index : 5 - index;
      const active = focus.key === key;
      nodes.push({
        id, label: String(key), shape: "sphere", active,
        scale: { x: 0.65, y: 0.65, z: 0.65 },
        position: { x: -0.9 + column * 1.72, y: index < 3 ? 0.8 : -1, z: 0 },
        motion: active && focus.collision ? "pulse" : undefined,
      });
      edges.push({ id: `${previous}:${id}`, from: previous, to: id, active });
      previous = id;
    }
  }
  return [nodes, edges];
}

function slotScene(slots: Slot[], focus?: Focus): SceneNode[] {
  return slots.map((slot, index) => {
    const first = Math.floor(index / 4) * 4;
    const columns = Math.min(4, slots.length - first);
    const active = focus?.index === index;
    return {
      id: `slot-${index}`,
      label: slot === null ? "–" : slot === "deleted" ? "×" : String(slot),
      detail: `slot ${index}`,
      shape: "box",
      position: {
        x: (index - first - (columns - 1) / 2) * 1.75,
        y: (Math.ceil(slots.length / 4) - 1 - 2 * Math.floor(index / 4)) * 0.9,
        z: 0,
      },
      scale: { x: 0.74, y: 0.74, z: 0.74 },
      active,
      motion: active && focus.collision ? "pulse" : undefined,
    };
  });
}

function trace(model: HashTableModel, complexity: string) {
  const frames: StepFrame[] = [];
  const counts = { probes: 0, comparisons: 0, collisions: 0, writes: 0, scanned: 0, moved: 0 };
  const emit = (title: string, narration: string, code: string, focus?: Focus) => {
    const chaining = model.mode === "chaining";
    const [nodes, edges] = chaining ? chainScene(model.buckets, focus) : [slotScene(model.slots, focus), []];
    const array = chaining ? undefined : model.slots.map((slot) => slot === null ? "empty" : String(slot));
    frames.push(makeFrame(`hash-${frames.length}`, title, narration, code, complexity, nodes, edges, {
      counts: complexity === REHASH_COST ? { ...counts } : {
        probes: counts.probes, comparisons: counts.comparisons, collisions: counts.collisions, writes: counts.writes,
      },
      array,
      activeIndices: focus ? [focus.index] : undefined,
    }));
  };
  return { frames, counts, emit };
}

type Trace = ReturnType<typeof trace>;

function insertChain(model: HashTableModel, key: number, { counts, emit }: Trace) {
  const code = "b = key mod bucket_count; scan chain from head; append if absent";
  emit("Insert by chaining", `Insert ${key} into the five-bucket set. Each probe counts one bucket visited.`, code);

  const index = home(key, model.buckets.length);
  const bucket = model.buckets[index];
  counts.probes++;
  emit("Select bucket", `${key} hashes to bucket ${index}. Check its chain for an equal key before inserting.`, code, { index });

  for (const existing of bucket) {
    counts.comparisons++;
    const match = existing === key;
    const collision = !match && counts.collisions === 0;
    if (collision) counts.collisions++;
    const message = collision
      ? `${key} and ${existing} share bucket ${index} but differ. Continue down the chain.`
      : `Compare ${key} with ${existing}: ${match ? "equal" : "different"}.`;
    emit("Compare chain key", message, code, { index, key: existing, collision });
    if (match) {
      emit("Key already present", `${key} is already in the set. No entry is written.`, code, { index, key });
      return;
    }
  }

  if (model.buckets.reduce((size, chain) => size + chain.length, 0) >= CHAIN_LIMIT) {
    emit("Stage limit", `The chained view is capped at ${CHAIN_LIMIT} keys. No entry is written.`, code, { index });
    return;
  }

  bucket.push(key);
  counts.writes++;
  emit("Append to chain", `Append ${key} to bucket ${index}. The existing keys stay in insertion order.`, code, { index, key });
}

function probe(slots: Slot[], key: number, { counts, emit }: Trace) {
  const start = home(key, slots.length);
  const code = "i = (home + offset) mod capacity; stop at empty or match; remember first tombstone";
  let firstDeleted: number | undefined;
  for (let offset = 0; offset < slots.length; offset++) {
    const index = (start + offset) % slots.length;
    const slot = slots[index];
    counts.probes++;
    if (slot === null) {
      emit("Probe slot", `Slot ${index} has never held a key. The search for ${key} ends here.`, code, { index });
      return { available: firstDeleted ?? index };
    }
    if (slot === "deleted") {
      firstDeleted ??= index;
      emit("Probe slot", `Slot ${index} is a tombstone. Keep probing for ${key}.`, code, { index });
      continue;
    }
    counts.comparisons++;
    const collision = slot !== key;
    if (collision) counts.collisions++;
    emit("Probe slot", collision
      ? `Slot ${index} holds ${slot}, which differs from ${key}. Count a collision and advance with wraparound.`
      : `Slot ${index} holds ${key}. The keys match.`, code, { index, collision });
    if (!collision) return { found: index };
  }
  return { available: firstDeleted };
}

function runLinear(model: HashTableModel, operation: LinearOperation, key: number, tracer: Trace) {
  const { counts, emit } = tracer;
  const code = "probe for the key; insert at the first tombstone or empty slot, or mark a found key deleted";
  emit("Start linear probing", `Start ${key} at its home slot and advance one slot at a time. A dash marks empty and × marks a tombstone.`, code);
  const { found, available } = probe(model.slots, key, tracer);

  if (found !== undefined) {
    if (operation === "delete") {
      model.slots[found] = "deleted";
      counts.writes++;
      emit("Mark tombstone", `Remove ${key} from slot ${found} but leave a tombstone so later lookups can continue.`, code, { index: found });
    } else if (operation === "search") {
      emit("Key found", `${key} is in slot ${found}.`, code, { index: found });
    } else {
      emit("Key already present", `${key} is already in slot ${found}. No entry is written.`, code, { index: found });
    }
    return;
  }
  if (operation !== "linear-probe") {
    emit("Key absent", `${key} was not found. No entry is written.`, code);
    return;
  }
  if (available === undefined) {
    emit("Table full", "All slots hold other live keys. Rehash to grow if the table is below the stage cap.", code);
    return;
  }
  const tombstone = model.slots[available] === "deleted";
  model.slots[available] = key;
  counts.writes++;
  emit("Insert key", `Write ${key} into slot ${available}${tombstone ? ", reusing the first tombstone" : ""}.`, code, { index: available });
}

function rehash(model: HashTableModel, tracer: Trace) {
  const { counts, emit } = tracer;
  const code = "allocate empty slots; scan each old slot; reinsert each live key using the new capacity";
  const old = model.slots;
  const capacity = Math.min(old.length * 2, SLOT_LIMIT);
  emit("Start rehash", `Rebuild ${old.length} slots into ${capacity} fresh slots. Reinsert only live keys.`, code);

  model.slots = Array<Slot>(capacity).fill(null);
  emit("Allocate destination", `The destination has ${capacity} empty slots. Scanning the old table and probing the new one are counted separately.`, code);
  for (const [index, key] of old.entries()) {
    counts.scanned++;
    if (typeof key !== "number") {
      emit("Skip old slot", `Old slot ${index} is ${key === "deleted" ? "a tombstone" : "empty"}. Do not reinsert it.`, code);
      continue;
    }
    emit("Read old key", `Read ${key} from old slot ${index}. Compute its home with the destination capacity.`, code);
    const { available } = probe(model.slots, key, tracer);
    if (available === undefined) throw new Error("Rehash destination has no space for a live key");
    model.slots[available] = key;
    counts.writes++;
    counts.moved++;
    emit("Reinsert key", `Place ${key} in new slot ${available}.`, code, { index: available });
  }
  emit("Rehash complete", `Reinserted ${counts.moved} live keys and discarded all tombstones. Old slot scans and new probes are counted separately.`, code);
}

export const hashTableVisualizer: Visualizer<HashTableModel> = {
  id: "hash-table",
  ...MANIFEST["hash-table"],
  initialModel() {
    return { mode: "chaining", buckets: [[], [1, 6], [], [], []], slots: [null, 1, 6, 11, null] };
  },
  initialFrames(model) {
    const chaining = model.mode === "chaining";
    const firstOccupied = model.buckets.findIndex((bucket) => bucket.length > 0);
    const { frames, emit } = trace(model, chaining ? CHAIN_COST : PROBE_COST);
    emit(chaining ? "Chained hash set" : "Linear-probing hash set",
      chaining
        ? "Distinct keys can hash to the same bucket. Chaining and linear probing keep separate sets in this lab."
        : "A dash marks a never-used slot and × marks a tombstone. A lookup does not stop at a tombstone.",
      "home = key mod capacity",
      chaining && firstOccupied >= 0 ? { index: firstOccupied } : undefined);
    return frames;
  },
  run(model, operation, input, randomize = false) {
    if (operation === "map-patterns") return { model, frames: mapPatternFrames(input) };
    const tombstoneExample = operation === "tombstone-insert";
    if (tombstoneExample) operation = "linear-probe";
    if (operation !== "rehash" && operation !== "chaining" && operation !== "linear-probe"
      && operation !== "search" && operation !== "delete") {
      return { model, frames: this.initialFrames(model) };
    }
    const parsed = operation === "rehash" ? undefined
      : randomize ? { ok: true as const, value: randomValue() } : parseStrictInt(input);
    if (parsed && !parsed.ok) {
      const { frames, emit } = trace(model, "O(1) table work");
      emit("Invalid input", "Enter a whole number between −100000 and 100000. Neither table changed.", "validate key");
      return { model, frames };
    }
    const next: HashTableModel = {
      mode: operation === "chaining" ? "chaining" : "linear-probe",
      buckets: model.buckets.map((bucket) => [...bucket]),
      slots: tombstoneExample ? [null, 1, "deleted", 11, null] : [...model.slots],
    };
    const complexity = operation === "chaining" ? CHAIN_COST : operation === "rehash" ? REHASH_COST : PROBE_COST;
    const tracer = trace(next, complexity);
    if (operation === "rehash") rehash(next, tracer);
    else if (parsed?.ok) {
      if (operation === "chaining") insertChain(next, parsed.value, tracer);
      else runLinear(next, operation, parsed.value, tracer);
    }
    return { model: next, frames: tracer.frames };
  },
};

// Map keys and their payloads are drawn directly; library bucket layout is opaque.
function mapPatternFrames(input: string): StepFrame[] {
  const [keys, sum, ...rest] = input.split("|");
  const target = parseStrictInt(sum ?? "");
  const fields = keys.trim() ? keys.trim().split(/[\s,]+/) : [];
  const parsed = fields.map(parseStrictInt);
  if (!target.ok || rest.length || parsed.length > 8 || parsed.some((key) => !key.ok)) {
    return [makeFrame("map-invalid", "Invalid map input", "Enter up to eight whole keys, a | separator, and an integer target.",
      "validate input", "O(n) validation", [], [])];
  }
  const values = parsed.flatMap((key) => key.ok ? [key.value] : []);
  const frames: StepFrame[] = [];
  const counts = { lookups: 0, writes: 0 };
  const map = new Map<number, number>();
  function emit(title: string, narration: string, code: string, active?: number) {
    const nodes = [...map].map(([key, payload], index): SceneNode => ({
      id: `map-${key}`, label: String(key), detail: String(payload), shape: "box",
      position: { x: (index % 4 - 1.5) * 1.6, y: index < 4 ? 0.8 : -0.8, z: 0 },
      active: active === key,
    }));
    if (nodes.length === 0) nodes.push({
      id: "map-empty", label: "∅", detail: "empty map", shape: "box",
      position: { x: 0, y: 0, z: 0 },
    });
    frames.push(makeFrame(`map-${frames.length}`, title, narration, code,
      "Expected Θ(n) time for a full pass; O(n) extra space in the worst case", nodes, [],
      { counts: { ...counts }, array: values.map(String), arrayLabel: "Input" }));
  }
  emit("Start frequency map", "The map is empty. Read each key and update its count.", "counts ← empty map");
  for (const key of values) {
    counts.lookups++;
    const count = (map.get(key) ?? 0) + 1;
    map.set(key, count);
    counts.writes++;
    emit("Update frequency", `The count for ${key} is now ${count}.`, "counts[key] ← get(key, 0) + 1", key);
  }
  map.clear();
  emit("Start two-sum", `Find two distinct positions whose keys sum to ${target.value}. The new map stores prior indices.`, "seen ← empty map");
  for (const [index, key] of values.entries()) {
    const complement = target.value - key;
    const earlier = map.get(complement);
    counts.lookups++;
    emit("Look up complement", `At index ${index}, look for ${complement} among earlier keys.`, "j ← seen.get(target - key)", complement);
    if (earlier !== undefined) {
      emit("Pair found", `Indices ${earlier} and ${index} have keys that sum to ${target.value}.`, "return (j, i)", complement);
      return frames;
    }
    map.set(key, index);
    counts.writes++;
    emit("Remember index", `Store index ${index} under key ${key}.`, "seen[key] ← i", key);
  }
  emit("No pair", "No two distinct positions sum to the target.", "return no pair");
  return frames;
}
