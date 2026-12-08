import type { Lesson, Module } from "@/app/_lib/content/schema";
import { courseLesson } from "./lesson";
import { mapPatterns, openAddressing, resizing } from "./hashing-lessons";

const moduleId = "hashing";
const pseudocode = [
  "Insert key into the set",
  "b ← key mod bucket_count (nonnegative)",
  "current ← head[b]; tail ← null",
  "while current exists: if current.key = key, return false",
  "    tail ← current; current ← current.next",
  "if tail is null: head[b] ← new node",
  "otherwise: tail.next ← new node",
  "return true",
];

const languages: Lesson["code"]["languages"] = {
  cpp: `#include <array>
#include <cassert>
#include <memory>

struct Node {
  int key;
  std::unique_ptr<Node> next;
  explicit Node(int k) : key(k) {}
};

bool insert(std::array<std::unique_ptr<Node>, 5>& buckets, int key) {
  int b = ((key % 5) + 5) % 5;
  Node* current = buckets[b].get();
  Node* tail = nullptr;
  while (current != nullptr) {
    if (current->key == key) return false;
    tail = current;
    current = current->next.get();
  }
  if (tail == nullptr) buckets[b] = std::make_unique<Node>(key);
  else tail->next = std::make_unique<Node>(key);
  return true;
}

int main() {
  std::array<std::unique_ptr<Node>, 5> buckets{};
  bool first = insert(buckets, 2);
  bool second = insert(buckets, 7);
  bool added = insert(buckets, 12);
  assert(first && second && added);
  const Node* node = buckets[2].get();
  for (int expected : {2, 7, 12}) {
    assert(node && node->key == expected);
    node = node->next.get();
  }
  assert(node == nullptr);
  assert(!insert(buckets, 7));
  assert(insert(buckets, -4));
}`,
  java: `public class Main {
  static class Node {
    final int key;
    Node next;
    Node(int k) { key = k; }
  }

  static boolean insert(Node[] buckets, int key) {
    int b = Math.floorMod(key, buckets.length);
    Node current = buckets[b];
    Node tail = null;
    while (current != null) {
      if (current.key == key) return false;
      tail = current;
      current = current.next;
    }
    if (tail == null) buckets[b] = new Node(key);
    else tail.next = new Node(key);
    return true;
  }

  public static void main(String[] args) {
    Node[] buckets = new Node[5];
    boolean first = insert(buckets, 2);
    boolean second = insert(buckets, 7);
    boolean added = insert(buckets, 12);
    if (!first || !second || !added) throw new AssertionError();
    Node node = buckets[2];
    for (int expected : new int[] {2, 7, 12}) {
      if (node == null || node.key != expected) throw new AssertionError();
      node = node.next;
    }
    if (node != null || insert(buckets, 7) || !insert(buckets, -4)) throw new AssertionError();
  }
}`,
  python: `class Node:
    def __init__(self, key):
        self.key = key
        self.next = None


def insert(buckets, key):
    b = key % len(buckets)
    current = buckets[b]
    tail = None
    while current is not None:
        if current.key == key:
            return False
        tail = current
        current = current.next
    if tail is None:
        buckets[b] = Node(key)
    else:
        tail.next = Node(key)
    return True


buckets = [None] * 5
first = insert(buckets, 2)
second = insert(buckets, 7)
added = insert(buckets, 12)
assert first and second and added
node = buckets[2]
for expected in (2, 7, 12):
    assert node is not None and node.key == expected
    node = node.next
assert node is None
assert not insert(buckets, 7)
assert insert(buckets, -4)`,
};

const highlights = [
  { frame: 1, pseudocode: [2, 3], fragments: ["int b =", "int b =", "b = key %"], lengths: [3, 3, 3] },
  { frame: 2, pseudocode: [4, 5], fragments: ["if (current->key", "if (current.key", "if current.key"], lengths: [3, 3, 4] },
  { frame: 3, pseudocode: [4, 5], fragments: ["if (current->key", "if (current.key", "if current.key"], lengths: [3, 3, 4] },
  { frame: 4, pseudocode: [7, 8], fragments: ["else tail->next", "else tail.next", "tail.next ="], lengths: [2, 2, 2] },
];
const lines = (source: string, fragment: string, count: number) => {
  const start = source.split("\n").findIndex((text) => text.includes(fragment)) + 1;
  return Array.from({ length: count }, (_, offset) => start + offset);
};

export const module04Hashing: Module = {
  id: moduleId, index: 4, title: "Hashing",
  blurb: "Use a hash to select a bucket, then use the keys themselves to resolve collisions.",
  tags: ["hashing", "collisions", "separate-chaining"],
  lessons: [
    courseLesson(moduleId, {
      id: "chaining", index: 0, title: "Separate chaining", minutes: 9,
      hook: "Two different keys can lead to the same address. A chain lets both stay in that bucket without confusing one for the other.",
      concept: {
        title: "The hash chooses the bucket; equality chooses the key",
        body: "Use five buckets and the nonnegative remainder of key ÷ 5 as a teaching hash, independent of any language library. Each bucket points to the head of a linked list. To insert into this set, visit one bucket, compare keys from head to tail, and append only if no key matches. The stage draws the selected chain as linked nodes and marks each bucket as empty or occupied. The lab caps chaining at six keys for display, while the snippets implement the standard uncapped insertion.",
      },
      stage: {
        title: "Insert a colliding key into a chain", visualizer: "hash-table", scenario: { op: "chaining", input: "11" },
        predict: [
          { frame: 0, prompt: "Which bucket should we inspect for key 11 with capacity 5?", options: ["0", "1", "2", "4"], answer: 1, explain: "11 leaves remainder 1 when divided by 5, so bucket 1 is the home." },
          { frame: 1, prompt: "Bucket 1 holds 1 followed by 6. How many key comparisons are needed before appending 11?", options: ["0", "1", "2", "3"], answer: 2, explain: "Compare 11 with 1 and then 6. Neither matches, so append at the tail." },
        ],
      },
      code: {
        pseudocode, languages,
        highlight: highlights.map(({ frame, pseudocode, fragments: [cpp, java, python], lengths }) => ({
          frame, pseudocode, cpp: lines(languages.cpp, cpp, lengths[0]), java: lines(languages.java, java, lengths[1]), python: lines(languages.python, python, lengths[2]),
        })),
      },
      complexity: [
        ["Insert or look up one key", "Expected O(1 + n/m) time without resizing", "With approximately uniform bucket assignments, a bucket sees O(n/m) expected keys, where n is the number of keys and m is the bucket count. If the load n/m is bounded, this gives expected O(1)."],
        ["Insert or look up in the longest possible chain", "Worst-case Θ(n) time", "All n keys can share a bucket, and an absent key then needs n comparisons. A constant-time hash does not prevent this."],
        ["Store m buckets and n nodes", "Θ(m + n) space", "There is one head reference per bucket and one linked node per live key."],
      ],
      pitfalls: [
        "A hash match does not imply a key match. Check equality before appending, including when an earlier nonmatching key already collided.",
        "In this trace, a probe is a bucket visit, a comparison checks one stored key, and a collision records the first different key encountered in the bucket. One append counts as one write to the chain; drawing its link does not count again.",
        "For negative keys, use a nonnegative remainder. C++ and Java's % operator alone can produce a negative index.",
        "The runnable snippet self-checks use a different set of keys from the stage.",
        "The five-bucket example never resizes, so its load rises with n. In a chained table that grows geometrically at a fixed load threshold, rebuilding moves every live node and initializes the new buckets; that occasional cost is spread across many insertions.",
      ],
      practice: [
        { kind: "predict-next-frame", id: "second-comparison", prompt: "Bucket 2 holds 2 → 7. When inserting 7, comparing with 2 fails. What happens next?", options: ["Append a second 7", "Compare with 7 and stop", "Move to bucket 3"], answer: 1, explain: "Continue along the same chain. The next key is already equal, so no append occurs." },
        { kind: "order-steps", id: "insert-order", prompt: "Order the steps for inserting an absent key into a nonempty chain.", steps: ["Link the new node after the tail", "Compute the nonnegative home index", "Compare along the home chain"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "chain-modulus", prompt: "Complete the formula for selecting a home bucket.", code: "bucket = key mod ___", answer: "bucket_count" },
      ],
      quiz: [
        ["With five buckets and a nonnegative modulo hash, which bucket receives key −4?", ["0", "1", "4", "−4"], 1, "−4 is congruent to 1 modulo 5."],
        ["Bucket 2 contains 2 → 7. Using five buckets and the lesson’s insertion rule, where does key 12 go?", ["Before 2", "Between 2 and 7", "After 7", "In bucket 3"], 2, "12 hashes to bucket 2, differs from both stored keys, and is appended."],
        ["Bucket 2 contains 2 → 7 → 12. On reinserting 7, how many key comparisons occur?", ["0", "1", "2", "3"], 2, "Compare with 2 and then 7. The match stops the scan before 12."],
        ["All n live keys share a bucket. An absent key hashes there. What is the lookup's tight worst-case time bound?", ["Θ(1)", "Θ(log n)", "Θ(n log n)", "Θ(n)"], 3, "The lookup compares with every key in that chain."],
        ["With approximately uniform bucket assignments and no resizing, what must stay bounded for expected constant lookup time?", ["The load n/m", "The integer keys' magnitude", "The number of buckets m", "The sum of keys in each bucket"], 0, "The expected work depends on 1 + n/m, so the load must stay bounded."],
      ],
      problems: [
        ["Design HashSet", "https://leetcode.com/problems/design-hashset/description/", "easy", "resolve collisions and implement set operations"],
        ["Design HashMap", "https://leetcode.com/problems/design-hashmap/description/", "easy", "store key–value pairs and update equal keys"],
        ["Two Sum", "https://leetcode.com/problems/two-sum/description/", "easy", "look up a complement before storing its index"],
      ],
      recap: ["Compare actual keys within a bucket.", "Append only after an unsuccessful chain scan.", "Expected constant time depends on key distribution and controlled load."],
    }),
    courseLesson(moduleId, {
      id: "hash-functions", index: 1, title: "Hash functions and collisions", minutes: 7,
      hook: "A hash sends many possible keys into a small table. How do you find a home without confusing two keys that land together?",
      concept: {
        title: "Choose a bucket, then check equality",
        body: "For this integer example, take the nonnegative remainder modulo the bucket count. Distinct keys can share a remainder, even in a well-distributed table. That is a collision. Equal keys must start at the same home, but sharing a home does not make keys equal. Revisit the chaining trace with a negative key to see the difference.",
      },
      stage: {
        title: "Negative key, nonnegative home",
        visualizer: "hash-table", scenario: { op: "chaining", input: "-4" },
        predict: [{ frame: 0, prompt: "Which home is congruent to −4 modulo 5?", options: ["0", "1", "4", "−4"], answer: 1, explain: "Adding 5 to −4 gives 1, which is in the range 0–4." }],
      },
      code: {
        pseudocode, languages: {
          cpp: languages.cpp.replace("assert(insert(buckets, -4));", "assert(insert(buckets, -3));"),
          java: languages.java.replace("insert(buckets, -4)", "insert(buckets, -3)"),
          python: languages.python.replace("insert(buckets, -4)", "insert(buckets, -3)"),
        },
        highlight: highlights.map(({ frame, pseudocode, fragments: [cpp, java, python], lengths }) => ({
          frame, pseudocode, cpp: lines(languages.cpp, cpp, lengths[0]), java: lines(languages.java, java, lengths[1]), python: lines(languages.python, python, lengths[2]),
        })),
      },
      complexity: [
        ["Compute home for one fixed-width integer", "Θ(1) time", "The modulo example performs constant work for a positive capacity."],
        ["Scan a chain of length c on a miss", "Θ(c + 1) time", "One bucket probe and c equality checks; hashing alone does not remove the scan."],
      ],
      pitfalls: [
        "Normalize C++ remainder or use Java floorMod. With a positive capacity, Python modulo already produces an index in range.",
        "Modulo is the teaching rule. In this example every multiple of five lands in bucket zero, so the key distribution matters.",
        "The snippet self-checks exercise a different negative key from the prediction.",
      ],
      practice: [
        { kind: "predict-next-frame", id: "next-home", prompt: "Where does 19 land with capacity five?", options: ["0", "3", "4"], answer: 2, explain: "19 = 3 × 5 + 4." },
        { kind: "order-steps", id: "hash-order", prompt: "Order the steps for inserting a new key into an existing chain.", steps: ["Scan for an equal key", "Compute the home", "Append to the tail"], answer: [1, 0, 2] },
        { kind: "fill-blank", id: "hash-operator", prompt: "Fill in the Python modulo operator.", code: "home = key ___ capacity", answer: "%" },
      ],
      quiz: [
        ["What is the home of 23 with capacity 5?", ["0", "2", "3", "4"], 2, "23 leaves remainder 3."],
        ["Which distinct pair collides under modulo five?", ["0 and 1", "4 and 9", "1 and 4", "2 and 8"], 1, "Both keys are congruent to four."],
        ["What follows from sharing a home?", ["The keys are equal", "Only one may be stored", "Key equality still needs checking", "The table is full"], 2, "A finite bucket range does not uniquely identify a key."],
        ["How many possible bucket indices are there for capacity m?", ["m − 1", "m", "m + 1", "It depends on the key type"], 1, "Indices run from zero through m − 1."],
        ["A missing key lands in a chain with four entries. How many equality checks run?", ["0", "1", "4", "5"], 2, "Each stored key in that chain is checked once."],
      ],
      problems: [
        ["Design HashSet", "https://leetcode.com/problems/design-hashset/description/", "easy", "design a bucket rule and handle collisions"],
        ["Design HashMap", "https://leetcode.com/problems/design-hashmap/description/", "easy", "look up an exact key within its bucket"],
        ["Contains Duplicate", "https://leetcode.com/problems/contains-duplicate/description/", "easy", "compare actual keys rather than bucket indices"],
      ],
      recap: ["A hash selects where to start.", "Nonnegative modulo keeps indices in the table.", "Collisions require a resolution policy and exact key checks."],
    }),
    openAddressing, resizing, mapPatterns,
  ],
};
