import { courseLesson, highlight } from "./lesson";

const designSet = ["Design HashSet", "https://leetcode.com/problems/design-hashset/description/", "easy", "resolve collisions without losing existing keys"] as const;
const designMap = ["Design HashMap", "https://leetcode.com/problems/design-hashmap/description/", "easy", "keep a payload associated with each exact key"] as const;
const twoSum = ["Two Sum", "https://leetcode.com/problems/two-sum/description/", "easy", "look up the complement among earlier positions"] as const;
const frequency = ["Top K Frequent Elements", "https://leetcode.com/problems/top-k-frequent-elements/description/", "medium", "count keys before selecting frequent ones"] as const;

const cppTable = `#include <algorithm>
#include <cassert>
#include <vector>
enum class State { Empty, Live, Deleted };
struct Slot { int key = 0; State state = State::Empty; };
using Table = std::vector<Slot>;

int insertionSlot(const Table& slots, int key) {
  const int m = static_cast<int>(slots.size());
  const int home = ((key % m) + m) % m;
  int firstDeleted = -1;
  for (int offset = 0; offset < m; ++offset) {
    const int i = (home + offset) % m;
    const auto& slot = slots[i];
    if (slot.state == State::Deleted) {
      if (firstDeleted < 0) firstDeleted = i;
    } else if (slot.state == State::Empty) {
      return firstDeleted < 0 ? i : firstDeleted;
    } else if (slot.key == key) {
      return -1;
    }
  }
  return firstDeleted;
}

bool insert(Table& slots, int key) {
  const int index = insertionSlot(slots, key);
  if (index < 0) return false;
  slots[index] = Slot{key, State::Live};
  return true;
}
`;

const javaTable = `public class Main {
  record Slot(Integer key, boolean deleted) {}

  static int insertionSlot(Slot[] slots, int key) {
    int m = slots.length, home = Math.floorMod(key, m);
    int firstDeleted = -1;
    for (int offset = 0; offset < m; offset++) {
      int i = (home + offset) % m;
      Slot slot = slots[i];
      if (slot != null && slot.deleted()) {
        if (firstDeleted < 0) firstDeleted = i;
      } else if (slot == null) {
        return firstDeleted < 0 ? i : firstDeleted;
      } else if (slot.key() == key) {
        return -1;
      }
    }
    return firstDeleted;
  }

  static boolean insert(Slot[] slots, int key) {
    int index = insertionSlot(slots, key);
    if (index < 0) return false;
    slots[index] = new Slot(key, false);
    return true;
  }
`;

const pythonTable = `DELETED = object()

def insertion_slot(slots, key):
    m = len(slots)
    home = key % m
    first_deleted = None
    for offset in range(m):
        i = (home + offset) % m
        slot = slots[i]
        if slot is DELETED:
            if first_deleted is None:
                first_deleted = i
        elif slot is None:
            return i if first_deleted is None else first_deleted
        elif slot == key:
            return None
    return first_deleted

def insert(slots, key):
    index = insertion_slot(slots, key)
    if index is None:
        return False
    slots[index] = key
    return True
`;

const probingCode = [
  "home ← nonnegative(key mod capacity); firstDeleted ← none",
  "for offset = 0 to capacity - 1: inspect (home + offset) mod capacity",
  "    if tombstone: remember the first one and continue",
  "    if never used: select firstDeleted if present, otherwise this slot; stop probing",
  "    if same key: stop; leave the table unchanged",
  "after a full lap: select firstDeleted if present; otherwise leave table unchanged",
  "if a slot was selected: write the key there",
];

const probeLanguages = {
  cpp: cppTable + `
int main() {
  Table slots(5);
  slots[2] = Slot{2, State::Live};
  slots[3] = Slot{0, State::Deleted};
  slots[4] = Slot{12, State::Live};
  assert(!insert(slots, 12));
  assert(insert(slots, 17) && slots[3].key == 17);
}`,
  java: javaTable + `
  public static void main(String[] args) {
    Slot[] slots = {null, null, new Slot(2, false), new Slot(null, true), new Slot(12, false)};
    if (insert(slots, 12) || !insert(slots, 17) || slots[3].key() != 17) throw new AssertionError();
  }
}`,
  python: pythonTable + `
slots = [None, None, 2, DELETED, 12]
assert not insert(slots, 12)
assert insert(slots, 17) and slots[3] == 17`,
};

export const openAddressing = courseLesson("hashing", {
  id: "open-addressing", index: 2, title: "Linear probing and tombstones", minutes: 10,
  hook: "The home slot is occupied and the next slot is marked deleted. Should insertion stop there?",
  concept: {
    title: "Probe one slot at a time, including after a deletion",
    body: "Look at (home + offset) mod capacity, starting at offset zero. A never-used slot proves absence, but a tombstone says a key that collided earlier could be further along. On insertion, remember the first tombstone and keep searching for a duplicate. Write there only after reaching a never-used slot or completing a full lap without a match. Deletion marks a slot rather than breaking the probe sequence.",
  },
  stage: {
    title: "Reuse a tombstone after checking for duplicates", visualizer: "hash-table",
    scenario: { op: "tombstone-insert", input: "16" },
    predict: [{ frame: 1, prompt: "After the collision in slot 1, which slot is probed next?", options: ["0", "1", "2", "4"], answer: 2, explain: "Linear probing advances to the next slot and wraps only at the end." }],
  },
  code: { pseudocode: probingCode, languages: probeLanguages, highlight: [
    highlight(probeLanguages, 1, [2], ["const int i = ", "int i = ", "i = (home + offset)"]),
    highlight(probeLanguages, 2, [3], ["if (firstDeleted < 0)", "if (firstDeleted < 0)", "first_deleted = i"]),
    highlight(probeLanguages, 3, [5], ["slot.key == key", "slot.key() == key", "elif slot == key"]),
    highlight(probeLanguages, 4, [4], ["return firstDeleted < 0", "return firstDeleted < 0", "return i if"]),
    highlight(probeLanguages, 5, [7], ["slots[index] = ", "slots[index] = ", "slots[index] = "]),
  ] },
  complexity: [
    ["Lookup or insertion", "Expected O(1) time under bounded effective load", "Assume independent uniform homes, with live keys plus tombstones bounded away from capacity."],
    ["Worst case", "Θ(m) time for m slots", "A clustered table can require a full lap."],
  ],
  pitfalls: [
    "A probe counts a slot read; a comparison counts checking a live key. A different live key counts as a collision; a tombstone does not.",
    "The stage starts from a five-slot snapshot after deletion. The tombstone is ×; the never-used slot is –.",
    "Never insert at the first tombstone before ruling out a duplicate. Never use a real key as the deletion marker.",
  ],
  practice: [
    { kind: "predict-next-frame", id: "wrap", prompt: "With five slots, if another probe is needed after slot 4 and the lap is not complete, where does it go?", options: ["0", "3", "5"], answer: 0, explain: "(4 + 1) mod 5 is 0." },
    { kind: "order-steps", id: "tombstone-order", prompt: "Order a successful insertion that reaches a never-used slot after a tombstone.", steps: ["Write to the tombstone", "Remember the first tombstone", "Reach the never-used slot without a duplicate"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "probe-index", prompt: "Use the variable capacity as the modulus.", code: "i = (home + offset) mod ___", answer: "capacity" },
  ],
  quiz: [
    ["Which slot state guarantees absence during lookup?", ["Tombstone", "Never used", "Different live key", "Any nonmatching slot"], 1, "Earlier inserts would not have probed past a never-used slot."],
    ["Which entries count toward effective load?", ["Only live keys", "Only tombstones", "Live keys plus tombstones", "Only empty slots"], 2, "Both live keys and tombstones can extend a probe."],
    ["An equal key occurs after a tombstone. What does insertion do?", ["Write at the tombstone", "Append after the match", "Replace both", "Leave the table unchanged"], 3, "A set already contains the equal key."],
    ["What bounds one complete pass?", ["m probes for m slots", "One probe", "n probes for n live keys", "One probe per tombstone"], 0, "Modulo visits each slot once before repeating."],
    ["No match and no never-used slot, but one tombstone. Where can insertion write?", ["Any slot", "The home", "The tombstone", "Nowhere"], 2, "After the full lap it is safe to reuse the tombstone."],
  ],
  problems: [[...designSet], [...designMap], [...twoSum]],
  recap: ["Probe with wraparound.", "Continue after tombstones, stop on a never-used slot or a match.", "Reuse a tombstone only after checking for duplicates."],
});

const rehashLanguages = {
  cpp: cppTable + `
Table rehash(const Table& old) {
  Table next(std::min<std::size_t>(old.size() * 2, 10));
  for (const auto& slot : old) {
    if (slot.state != State::Live) continue;
    insert(next, slot.key);
  }
  return next;
}
int main() {
  Table old(5);
  old[0] = Slot{0, State::Live};
  old[1] = Slot{0, State::Deleted};
  old[2] = Slot{5, State::Live};
  old[3] = Slot{10, State::Live};
  const auto next = rehash(old);
  assert(next.size() == 10 && next[0].state == State::Live && next[1].key == 10 && next[5].key == 5);
}`,
  java: javaTable + `
  static Slot[] rehash(Slot[] old) {
    Slot[] next = new Slot[Math.min(old.length * 2, 10)];
    for (Slot slot : old) {
      if (slot == null || slot.deleted()) continue;
      insert(next, slot.key());
    }
    return next;
  }
  public static void main(String[] args) {
    Slot[] old = {new Slot(0, false), new Slot(null, true), new Slot(5, false), new Slot(10, false), null};
    Slot[] next = rehash(old);
    if (next.length != 10 || next[0].key() != 0 || next[1].key() != 10 || next[5].key() != 5) throw new AssertionError();
  }
}`,
  python: pythonTable + `
def rehash(old):
    next_slots = [None] * min(2 * len(old), 10)
    for slot in old:
        if slot is None or slot is DELETED:
            continue
        insert(next_slots, slot)
    return next_slots

assert rehash([0, DELETED, 5, 10, None]) == [0, 10, None, None, None, 5, None, None, None, None]`,
};

export const resizing = courseLesson("hashing", {
  id: "load-factor-and-rehashing", index: 3, title: "Load factor and rehashing", minutes: 10,
  hook: "A bigger table gives keys more room, but copying their old slot numbers will break some lookups.",
  concept: {
    title: "Reinsert live keys using the new capacity",
    body: "The live load factor is n/m. For linear probing, also track effective load: (n + tombstones)/m. A rebuild allocates empty slots, scans the old array, and reinserts live keys in scan order using the destination modulus and probe sequence. Geometric growth spreads expected rebuild work across many insertions when distribution and load stay controlled. This lab rebuilds on demand and caps the destination at ten slots.",
  },
  stage: {
    title: "Rebuild from five slots to ten", visualizer: "hash-table",
    scenario: { op: "rehash", input: "" },
    predict: [{ frame: 0, prompt: "What is key 6’s home in the new ten-slot table?", options: ["0", "1", "5", "6"], answer: 3, explain: "The new home uses 6 mod 10, so the key moves away from its old probe slot." }],
  },
  code: {
    pseudocode: [
      "allocate min(2 × old capacity, 10) empty slots",
      "scan the old slots in index order",
      "    skip empty slots and tombstones",
      "    insert each live key using the new capacity and linear probing",
      "return the new table",
    ],
    languages: rehashLanguages,
    highlight: [
      highlight(rehashLanguages, 1, [1], ["Table next(std::min", "Slot[] next = new Slot[Math.min", "next_slots = [None]"]),
      highlight(rehashLanguages, 2, [2, 3], ["if (slot.state != State::Live)", "if (slot == null ||", "if slot is None or"]),
      ...[3, 6, 9].map((frame) => highlight(rehashLanguages, frame, [2, 4], ["insert(next, slot.key)", "insert(next, slot.key())", "insert(next_slots, slot)"])),
      ...[4, 7, 10, 11].map((frame) => highlight(rehashLanguages, frame, [4], ["const int i = ", "int i = ", "i = (home + offset)"])),
      ...[5, 8, 12].map((frame) => highlight(rehashLanguages, frame, [4], ["slots[index] = ", "slots[index] = ", "slots[index] = "])),
      highlight(rehashLanguages, 13, [2, 3], ["if (slot.state != State::Live)", "if (slot == null ||", "if slot is None or"]),
      highlight(rehashLanguages, 14, [5], ["return next;", "return next;", "return next_slots"]),
    ],
  },
  complexity: [
    ["Rebuild from m slots to m′ slots, n live keys", "Expected Θ(m + m′ + n) time", "Scan m slots, initialize m′ slots, and reinsert n keys under uniform independent new homes and bounded destination load."],
    ["Clustered rebuild", "Worst-case Θ(m + m′ + n²) time", "If homes cluster together, the kth insertion can probe k slots."],
    ["Insertion across geometrically growing tables", "Expected amortized O(1) time", "Assume bounded load and independent uniform home assignments. Geometric capacity increases make cumulative rebuild work linear across many insertions."],
  ],
  pitfalls: [
    "A single insertion that triggers rebuild can be expensive even when the average across many insertions is small.",
    "The capped snippets assume a valid old table with 1–10 slots. Their separate fixture includes a tombstone and a destination collision.",
    "This doubling analysis covers growth. A deletion-heavy table needs a separate tombstone-cleanup policy.",
    "Scanned counts old slots; probes count destination visits. Moved counts live keys reinserted, and writes counts destination assignments.",
  ],
  practice: [
    { kind: "predict-next-frame", id: "effective-load", prompt: "A ten-slot table has five live keys and two tombstones. What is effective load?", options: ["0.2", "0.5", "0.7"], answer: 2, explain: "Seven slots can keep a probe going." },
    { kind: "order-steps", id: "rebuild-order", prompt: "Order the work to move a live key.", steps: ["Insert using the new modulus", "Read the old key", "Allocate the new table"], answer: [2, 1, 0] },
    { kind: "fill-blank", id: "new-capacity", prompt: "Use the variable new_capacity to compute a new home.", code: "home = key mod ___", answer: "new_capacity" },
  ],
  quiz: [
    ["Three live keys occupy a ten-slot table. What is live load?", ["0.3", "0.7", "3", "10"], 0, "Live load divides live keys by capacity."],
    ["Which slots are copied as entries?", ["Empty slots", "Tombstones", "Live keys", "All slots"], 2, "Only live keys remain in the set."],
    ["Why recompute each home?", ["To sort the keys", "The capacity changed", "Because keys changed", "To remove duplicates from a set"], 1, "Both the modulus and possible probe path depend on capacity."],
    ["What can n keys sharing one home cost to reinsert?", ["Θ(1) probes total", "Θ(log n)", "Θ(n)", "Θ(n²)"], 3, "The probe counts can be 1 through n."],
    ["What does amortized constant insertion bound?", ["Every single insertion", "Probe work on any adversarial input", "Average cost across a sequence under the stated assumptions", "The number of tombstones"], 2, "Occasional growth is charged across many ordinary insertions."],
  ],
  problems: [[...designSet], [...designMap], [...frequency]],
  recap: ["Track live load and effective load.", "Rebuild by reinserting live keys.", "Separate expected probe work, worst-case work, and amortized growth."],
});

const mapLanguages = {
  cpp: `#include <cassert>
#include <unordered_map>
#include <utility>
#include <vector>
using Keys = std::vector<int>;
std::unordered_map<int, int> freq(const Keys& keys) {
  std::unordered_map<int, int> counts;
  for (int key : keys) ++counts[key];
  return counts;
}
std::pair<int, int> twoSum(const Keys& keys, int target) {
  std::unordered_map<int, int> seen;
  for (int i = 0; i < static_cast<int>(keys.size()); ++i) {
    int key = keys[i];
    auto prior = seen.find(target - key);
    if (prior != seen.end()) return {prior->second, i};
    seen[key] = i;
  }
  return {-1, -1};
}
int main() {
  const Keys keys{4, 1, 4};
  assert(freq(keys).at(4) == 2);
  assert(twoSum(keys, 8) == std::make_pair(0, 2));
  assert(twoSum({}, 8) == std::make_pair(-1, -1));
}`,
  java: `import java.util.Map;
import java.util.HashMap;
import java.util.Arrays;
public class Main {
  static Map<Integer, Integer> freq(int[] keys) {
    Map<Integer, Integer> counts = new HashMap<>();
    for (int key : keys) counts.put(key, counts.getOrDefault(key, 0) + 1);
    return counts;
  }
  static int[] twoSum(int[] keys, int target) {
    Map<Integer, Integer> seen = new HashMap<>();
    for (int i = 0; i < keys.length; i++) {
      int key = keys[i];
      Integer prior = seen.get(target - key);
      if (prior != null) return new int[]{prior, i};
      seen.put(key, i);
    }
    return new int[]{-1, -1};
  }
  public static void main(String[] args) {
    int[] keys = {4, 1, 4};
    if (freq(keys).get(4) != 2 || !Arrays.equals(twoSum(keys, 8), new int[]{0, 2})) throw new AssertionError();
    if (!Arrays.equals(twoSum(new int[]{}, 8), new int[]{-1, -1})) throw new AssertionError();
  }
}`,
  python: `def freq(keys):
    counts = {}
    for key in keys:
        counts[key] = counts.get(key, 0) + 1
    return counts

def two_sum(keys, target):
    seen = {}
    for i, key in enumerate(keys):
        prior = seen.get(target - key)
        if prior is not None:
            return prior, i
        seen[key] = i
    return -1, -1

assert freq([4, 1, 4])[4] == 2
assert two_sum([4, 1, 4], 8) == (0, 2)
assert two_sum([], 8) == (-1, -1)`,
};

export const mapPatterns = courseLesson("hashing", {
  id: "hash-set-and-map-patterns", index: 4, title: "Sets, maps, and counting patterns", minutes: 10,
  hook: "An inventory count and a pair of prices use the same lookup tool, but store different payloads.",
  concept: {
    title: "Pick the information you need from an earlier key",
    body: "Use a set for membership and a map for a key’s payload. To count frequencies, read the count or zero and write back one more. For two-sum, look for target − key in a map of earlier indices before recording the current index. This lets two equal keys pair only if they occupy two positions. The snippet assumes the key and complement fit an int; the stage accepts at most eight small integers.",
  },
  stage: {
    title: "Count occurrences, then find a pair", visualizer: "hash-table",
    scenario: { op: "map-patterns", input: "3 1 3 5 | 6" },
    predict: [{ frame: 2, prompt: "What count should the next occurrence of 3 write?", options: ["0", "1", "2", "3"], answer: 2, explain: "Key 3 already has count 1, so increment it to 2." }],
  },
  code: {
    pseudocode: [
      "counts ← empty map; for each key: counts[key] ← counts.get(key, default 0) + 1",
      "seen ← empty map",
      "for each index i and key: prior ← seen.get(target - key)",
      "    if found: return (prior, i)",
      "    seen[key] ← i",
      "return (-1, -1) when no pair exists",
    ],
    languages: mapLanguages,
    highlight: [
      ...[1, 2, 3, 4].map((frame) => highlight(mapLanguages, frame, [1], ["++counts[key]", "counts.put", "counts[key] = counts.get"])),
      ...[6, 8, 10].map((frame) => highlight(mapLanguages, frame, [3], ["seen.find", "prior = seen.get", "prior = seen.get"])),
      ...[7, 9].map((frame) => highlight(mapLanguages, frame, [5], ["seen[key] = i", "seen.put", "seen[key] = i"])),
      highlight(mapLanguages, 11, [4], ["return {prior->second", "return new int[]{prior", "return prior, i"]),
    ],
  },
  complexity: [
    ["Either pass, n input keys", "Expected Θ(n) on a full scan", "Each key does constant logical map work, assuming constant expected map operations."],
    ["Either pass with a generic chained hash table", "Worst-case O(n²) time and O(n) extra space", "Adversarial clustering can force a linear scan per lookup; implementation-specific defenses can change this bound."],
  ],
  pitfalls: [
    "Do the two-sum lookup first. Inserting before checking can pair a key with itself.",
    "Index zero is present; test for absence explicitly.",
    "The stage shows logical key/payload entries and cumulative lookups and writes across both passes. It does not draw a library’s underlying bucket layout.",
    "The snippet self-checks use a different input from the stage so they do not reveal the checkpoint.",
  ],
  practice: [
    { kind: "predict-next-frame", id: "complement", prompt: "For target 9 and current key 4, what earlier key do you look up?", options: ["4", "5", "13"], answer: 1, explain: "9 − 4 = 5." },
    { kind: "order-steps", id: "pair-order", prompt: "On an iteration with no matching earlier key, order the work.", steps: ["Record the current index", "Look up the complement", "Compute the complement"], answer: [2, 1, 0] },
    { kind: "fill-blank", id: "initial-count", prompt: "Fill in the integer default for an unseen key.", code: "counts[key] = counts.get(key, ___) + 1", answer: "0" },
  ],
  quiz: [
    ["Which structure models membership without a payload?", ["Map", "Set", "Queue", "Stack"], 1, "A set stores whether the key is present."],
    ["Which payload fits a frequency map?", ["The count", "The array length", "The hash function", "The next key"], 0, "Each distinct key maps to its number of occurrences."],
    ["Why look up before recording the current index?", ["To keep counts sorted", "To avoid using one index twice", "To force distinct key values", "To shrink capacity"], 1, "Only earlier indices are eligible in the map."],
    ["For [7, 7] and target 14, what is returned?", ["No pair", "(0, 0)", "(0, 1)", "(1, 1)"], 2, "The second 7 finds the first 7 at index zero."],
    ["Which result denotes no pair in the snippets?", ["(0, 0)", "(0, 1)", "(1, 0)", "(−1, −1)"], 3, "Negative indices are the explicit no-pair result here."],
  ],
  problems: [[...twoSum], [...frequency], [...designMap]],
  recap: ["A set stores membership; a map stores a payload per key.", "Use a zero default for counts.", "Look up an earlier complement before storing the current index."],
});
