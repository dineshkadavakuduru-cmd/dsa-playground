import type { Lesson, Module } from "@/app/_lib/content/schema";
import { courseLesson } from "./lesson";

const moduleId = "linked-lists";

const designList = ["Design Linked List", "https://leetcode.com/problems/design-linked-list/description/", "medium", "maintain node links"] as const;
const middle = ["Middle of the Linked List", "https://leetcode.com/problems/middle-of-the-linked-list/description/", "easy", "fast and slow pointers"] as const;
const merge = ["Merge Two Sorted Lists", "https://leetcode.com/problems/merge-two-sorted-lists/", "easy", "advance links while merging"] as const;
const reverse = ["Reverse Linked List", "https://leetcode.com/problems/reverse-linked-list/", "easy", "rewire each next link"] as const;
const palindrome = ["Palindrome Linked List", "https://leetcode.com/problems/palindrome-linked-list/description/", "easy", "find the middle and reverse a suffix"] as const;
const cycle = ["Linked List Cycle", "https://leetcode.com/problems/linked-list-cycle/description/", "easy", "detect a meeting by identity"] as const;
const entry = ["Linked List Cycle II", "https://leetcode.com/problems/linked-list-cycle-ii/", "medium", "find the cycle entry after a meeting"] as const;

function linkedCode(
  pseudocode: string[],
  bodies: Lesson["code"]["languages"],
  focus: { frame: number; pseudocode: number[]; lines: [string, string, string] },
): Pick<Lesson["code"], "pseudocode" | "languages" | "highlight"> {
  const languages = {
    cpp: `#include <cassert>\nstruct Node { int value; Node* next = nullptr; Node* prev = nullptr; };\n\nint main() {\n${bodies.cpp}\n}`,
    java: `public class Main {\n  static class Node {\n    int value;\n    Node next, prev;\n    Node(int value) { this.value = value; }\n  }\n\n  public static void main(String[] args) {\n${bodies.java}\n  }\n}`,
    python: `class Node:\n    def __init__(self, value):\n        self.value = value\n        self.next = self.prev = None\n\n${bodies.python}`,
  };
  const line = (source: string, fragment: string) =>
    [source.split("\n").findIndex((text) => text.includes(fragment)) + 1];
  return {
    pseudocode, languages,
    highlight: [{
      frame: focus.frame, pseudocode: focus.pseudocode,
      cpp: line(languages.cpp, focus.lines[0]), java: line(languages.java, focus.lines[1]),
      python: line(languages.python, focus.lines[2]),
    }],
  };
}

export const module02LinkedLists: Module = {
  id: moduleId, index: 2, title: "Linked lists",
  blurb: "Follow links, reverse them in place, and use two pointers to find a midpoint or a cycle.",
  tags: ["pointers", "linked-lists", "cycles"],
  lessons: [
    courseLesson(moduleId, {
      id: "singly-linked-lists", index: 0, title: "Singly linked lists", minutes: 8,
      hook: "If each stop on a route tells you only the next stop, getting to the fourth means visiting the first three. That is the indexing trade-off of a singly linked list.",
      concept: {
        title: "A head reference and a chain of next links",
        body: "A node holds a value and a reference to its successor. The head is the entry point; the last node's next is null. Values can repeat, and their positions in memory need not be adjacent. Once you hold a node, inserting immediately after it takes two reference assignments.",
      },
      stage: {
        title: "Walk next from head to tail", visualizer: "linked-list", scenario: { op: "singly", input: "" },
        predict: [{ frame: 0, prompt: "The head stores 12. Which value does its next link reach?", options: ["12", "7", "19", "9"], answer: 1, explain: "The first arrow leads from 12 to 7; adjacency comes from that link." }],
      },
      code: linkedCode(["node <- head", "while node is not null:", "  visit node.value", "  node <- node.next"], {
        cpp: `  Node a{12}, b{7}, c{19};
  a.next = &b; b.next = &c;
  int total = 0;
  for (Node* node = &a; node; node = node->next) total += node->value;
  assert(total == 38);`,
        java: `    Node a = new Node(12), b = new Node(7), c = new Node(19);
    a.next = b; b.next = c;
    int total = 0;
    for (Node node = a; node != null; node = node.next) total += node.value;
    if (total != 38) throw new AssertionError();`,
        python: `a, b, c = Node(12), Node(7), Node(19)
a.next, b.next = b, c
node, total = a, 0
while node is not None:
    total += node.value
    node = node.next
assert total == 38`,
      }, { frame: 1, pseudocode: [3, 4], lines: ["node = node->next", "node = node.next", "node = node.next"] }),
      complexity: [
        ["Traverse or read an arbitrary position", "O(n) time", "Position i requires following i next links from the head."],
        ["Insert after a known node", "O(1) time", "Link the new node to the old successor, then update the predecessor."],
      ],
      pitfalls: ["Changing a next link before saving its old target can orphan the suffix.", "An empty list has no head node to dereference."],
      practice: [
        { kind: "predict-next-frame", id: "next", prompt: "Given 3 → 5 → 8, where does next from 5 go?", options: ["3", "5", "8"], answer: 2, explain: "The arrow out of 5 targets 8." },
        { kind: "order-steps", id: "insert", prompt: "Insert x after p without another temporary reference.", steps: ["Set p.next to x", "Set x.next to the old p.next"], answer: [1, 0] },
        { kind: "fill-blank", id: "advance", prompt: "Complete the singly linked traversal step.", code: "node <- node.___", answer: "next" },
      ],
      quiz: [
        ["What must a singly linked node store to reach its successor?", ["Its own index", "A next reference", "A previous reference", "The array capacity"], 1, "The reference directly identifies the next node."],
        ["What normally marks the end of an acyclic singly linked list?", ["A negative value", "The highest value", "A null next reference", "The initial node"], 2, "There is no successor after the tail."],
        ["What is the typical worst-case cost of finding a position from head?", ["O(n)", "O(1)", "O(log n)", "O(n!)"], 0, "The tail may require visiting all earlier nodes."],
        ["What is sufficient for O(1) insertion immediately after p?", ["A sorted list", "The length alone", "The value at p alone", "A direct reference to p"], 3, "The new link uses p and its current successor."],
        ["May two distinct nodes store the same value?", ["Only at the ends", "Yes", "Only in circular lists", "No"], 1, "Node identity does not depend on payload equality."],
      ],
      problems: [designList, middle, merge],
      recap: ["Follow identity-based links, not memory positions.", "Separate the cost of locating a node from the cost of editing links."],
    }),
    courseLesson(moduleId, {
      id: "doubly-linked-lists", index: 1, title: "Doubly linked lists", minutes: 8,
      hook: "A browser can go back and forward through history. A link in each direction turns either step into one hop.",
      concept: {
        title: "Neighbor links must agree",
        body: "Each node stores next and prev. If a.next is b, then b.prev should be a. With a direct reference to a middle node, you can remove it by joining its two neighbors; at the ends, update the stored head or tail instead.",
      },
      stage: {
        title: "Follow prev from the tail", visualizer: "linked-list", scenario: { op: "doubly", input: "" },
        predict: [{ frame: 0, prompt: "The tail stores 9. What does its prev link reach?", options: ["12", "19", "4", "null"], answer: 2, explain: "4 immediately precedes 9, so the prev edge takes us to 4." }],
      },
      code: linkedCode(["node <- tail", "while node is not null:", "  visit node.value", "  node <- node.prev"], {
        cpp: `  Node a{1}, b{2}, c{3};
  a.next = &b; b.prev = &a; b.next = &c; c.prev = &b;
  int order = 0;
  for (Node* node = &c; node; node = node->prev) order = 10 * order + node->value;
  assert(order == 321);`,
        java: `    Node a = new Node(1), b = new Node(2), c = new Node(3);
    a.next = b; b.prev = a; b.next = c; c.prev = b;
    int order = 0;
    for (Node node = c; node != null; node = node.prev) order = 10 * order + node.value;
    if (order != 321) throw new AssertionError();`,
        python: `a, b, c = Node(1), Node(2), Node(3)
a.next, b.prev, b.next, c.prev = b, a, c, b
node, order = c, 0
while node is not None:
    order = 10 * order + node.value
    node = node.prev
assert order == 321`,
      }, { frame: 1, pseudocode: [3, 4], lines: ["node = node->prev", "node = node.prev", "node = node.prev"] }),
      complexity: [
        ["Remove a known node", "O(1) time", "Both neighbors are directly reachable; update their links and any affected end reference."],
        ["Traverse n nodes", "Θ(n) time", "Each hop still moves across one node."],
        ["Store links", "Θ(n) space", "There are two reference fields per node instead of one."],
      ],
      pitfalls: ["A one-sided edit can leave forward and backward traversal disagreeing.", "Removing the only node must clear both head and tail."],
      practice: [
        { kind: "predict-next-frame", id: "prev", prompt: "For 1 ⇄ 2 ⇄ 3, where does prev from 3 go?", options: ["1", "2", "null"], answer: 1, explain: "2 is the immediate predecessor." },
        { kind: "order-steps", id: "backwards", prompt: "Order the events of a backward walk.", steps: ["Stop after reaching null", "Start at tail", "Follow prev across the list"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "pair", prompt: "If a.next is b, finish its inverse link.", code: "b.___ <- a", answer: "prev" },
      ],
      quiz: [
        ["What lets you move backward one hop?", ["A next reference", "A larger capacity", "The prev reference", "An index lookup table"], 2, "The node has a reference to its predecessor."],
        ["If a.next is b, which relation maintains the invariant?", ["a.prev is b", "b.next is a", "a.next is null", "b.prev is a"], 3, "The adjacent references point back to each other."],
        ["What is the time to unlink a known middle node?", ["O(log n)", "O(1)", "O(n)", "O(n²)"], 1, "Its two neighbor references are available directly."],
        ["Do arbitrary positions become O(1) to read?", ["No, a position can still be many hops away", "Yes, use prev once", "Yes, use both pointers", "Only when the value repeats"], 0, "Two traversal directions still require walking."],
        ["After removing the only node, what should head and tail contain?", ["The removed node", "The previous index", "Both null", "Head null, tail non-null"], 2, "The empty list has neither end."],
      ],
      problems: [
        ["LRU Cache", "https://leetcode.com/problems/lru-cache/description/", "medium", "unlink and insert known nodes"],
        ["Flatten a Multilevel Doubly Linked List", "https://leetcode.com/problems/flatten-a-multilevel-doubly-linked-list/", "medium", "repair forward and backward links"],
        ["Design Browser History", "https://leetcode.com/problems/design-browser-history/", "medium", "navigate in both directions"],
      ],
      recap: ["Check the neighbor relationship in both directions.", "Handle head, tail, and singleton cases explicitly."],
    }),
    courseLesson(moduleId, {
      id: "circular-linked-lists", index: 2, title: "Circular linked lists", minutes: 8,
      hook: "A round-robin scheduler repeats the same turn order. A circular list encodes the return to the first task as an ordinary next link.",
      concept: {
        title: "For one lap, stop at the starting node",
        body: "In a nonempty circular list, the last node points back to the starting node. Do not wait for null: visit the starting node, advance, and stop only when the pointer returns to that exact node. The empty list still needs an explicit check.",
      },
      stage: {
        title: "Follow a full lap back to head", visualizer: "linked-list", scenario: { op: "circular", input: "" },
        predict: [{ frame: 4, prompt: "After visiting the node holding 9, what link does the walk follow?", options: ["Back to the head holding 12", "To null", "To a new node", "To its predecessor holding 4"], answer: 0, explain: "The tail's next points to head, closing the ring." }],
      },
      code: linkedCode(["if head is null: stop", "node <- head", "repeat: visit node.value; node <- node.next", "until node is head"], {
        cpp: `  Node a{1}, b{2}, c{3};
  a.next = &b; b.next = &c; c.next = &a;
  Node* node = &a;
  int visits = 0;
  do {
    ++visits;
    node = node->next;
  } while (node != &a);
  assert(visits == 3);`,
        java: `    Node a = new Node(1), b = new Node(2), c = new Node(3);
    a.next = b; b.next = c; c.next = a;
    Node node = a;
    int visits = 0;
    do {
      visits++;
      node = node.next;
    } while (node != a);
    if (visits != 3) throw new AssertionError();`,
        python: `a, b, c = Node(1), Node(2), Node(3)
a.next, b.next, c.next = b, c, a
node, visits = a, 0
while True:
    visits += 1
    node = node.next
    if node is a:
        break
assert visits == 3`,
      }, { frame: 5, pseudocode: [4], lines: ["while (node != &a)", "while (node != a)", "if node is a"] }),
      complexity: [["One lap", "Θ(n) time, O(1) extra space", "Every node is visited once; the loop holds only the starting and current references."]],
      pitfalls: ["Compare node identity, since repeated values can occur before the lap completes.", "A one-node ring points to itself and still has exactly one visit."],
      practice: [
        { kind: "predict-next-frame", id: "wrap", prompt: "In 6 → 8 → 1 → 6, where does next from 1 go?", options: ["8", "null", "6"], answer: 2, explain: "The closing link returns to the starting node." },
        { kind: "order-steps", id: "lap", prompt: "Order one iteration after the nonempty check.", steps: ["Check whether the new node is the start", "Visit the current node", "Advance along next"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "closing", prompt: "Finish the link that closes a circular list.", code: "tail.next <- ___", answer: "head" },
      ],
      quiz: [
        ["In a nonempty circular list, where does the logical tail point?", ["Its predecessor", "The head", "To null", "Always to itself"], 1, "The closing link points to the start."],
        ["When does one lap end?", ["When the payload matches any other", "At the first node before visiting it", "When next equals null", "When the cursor returns to the starting node"], 3, "Advancing back to the starting identity completes the lap."],
        ["How many visits does a one-node ring require?", ["0", "2", "1", "Unbounded"], 2, "Visit the only node and stop when its next returns to it."],
        ["Why check for an empty list before entering the lap?", ["There is no node whose next can be read", "Its capacity might be negative", "Its tail links twice", "An empty list is always sorted"], 0, "A null head cannot be dereferenced."],
        ["How many next hops complete one lap of n distinct nodes?", ["n − 1", "n + 1", "log n", "n"], 3, "The closing edge is one of the n hops."],
      ],
      problems: [
        ["Rotate List", "https://leetcode.com/problems/rotate-list/description/", "medium", "temporarily close a ring"],
        ["Design Circular Queue", "https://leetcode.com/problems/design-circular-queue/description/", "medium", "apply wraparound to FIFO order"],
        cycle,
      ],
      recap: ["A ring intentionally has no null successor.", "Return to the starting identity to stop a full lap."],
    }),
    courseLesson(moduleId, {
      id: "linked-list-reversal", index: 3, title: "Reverse a linked list", minutes: 8,
      hook: "You can reverse a list without copying its data. The hard part is keeping hold of the unreversed suffix while you turn each arrow around.",
      concept: {
        title: "Save the successor before rewiring",
        body: "Keep prev at the head of the reversed prefix and current at the first unreversed node. Save next, set current.next to prev, then move prev and current forward. The original head becomes the new tail; the last prev is the new head.",
      },
      stage: {
        title: "Watch the two parts exchange one node per step", visualizer: "linked-list", scenario: { op: "reverse", input: "" },
        predict: [{ frame: 0, prompt: "What becomes the original head's next reference after the first rewrite?", options: ["The old second node", "The old tail", "null", "The head itself"], answer: 2, explain: "At the start prev is null. Save the old successor first, then point the old head at prev." }],
      },
      code: linkedCode(["prev <- null; current <- head", "while current is not null:", "  saved <- current.next", "  current.next <- prev", "  prev <- current; current <- saved", "return prev"], {
        cpp: `  Node a{1}, b{2}, c{3};
  a.next = &b; b.next = &c;
  Node* prev = nullptr;
  for (Node* current = &a; current;) {
    Node* saved = current->next;
    current->next = prev;
    prev = current;
    current = saved;
  }
  assert(prev == &c && c.next == &b && b.next == &a && !a.next);`,
        java: `    Node a = new Node(1), b = new Node(2), c = new Node(3);
    a.next = b; b.next = c;
    Node prev = null, current = a;
    while (current != null) {
      Node saved = current.next;
      current.next = prev;
      prev = current;
      current = saved;
    }
    if (prev != c || c.next != b || b.next != a || a.next != null) throw new AssertionError();`,
        python: `a, b, c = Node(1), Node(2), Node(3)
a.next, b.next = b, c
prev, current = None, a
while current is not None:
    saved = current.next
    current.next = prev
    prev, current = current, saved
assert prev is c and c.next is b and b.next is a and a.next is None`,
      }, { frame: 1, pseudocode: [3, 4, 5], lines: ["current->next = prev", "current.next = prev", "current.next = prev"] }),
      complexity: [["Reverse an acyclic list", "Θ(n) time, O(1) extra space", "The iterative algorithm rewrites each link once with three references."]],
      pitfalls: ["Saving next after overwriting it loses the unreversed suffix.", "Return prev rather than current, which is null when this loop ends."],
      practice: [
        { kind: "predict-next-frame", id: "reverse-head", prompt: "After reversing 2 → 7 → 4, which value is the new head?", options: ["2", "7", "4"], answer: 2, explain: "The original tail becomes head." },
        { kind: "order-steps", id: "rewire", prompt: "Order the three phases of a reversal iteration.", steps: ["Advance prev and current", "Save the original successor", "Point current.next at prev"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "previous", prompt: "Which reference does the reversed link point to?", code: "current.next <- ___", answer: "prev" },
      ],
      quiz: [
        ["What does prev initially reference?", ["The head", "The tail", "Null", "The second node"], 2, "The reversed prefix begins empty."],
        ["What must be saved before overwriting current.next?", ["The original successor", "The original length", "Every prior value", "The original index"], 0, "That successor is the entry point to the unreversed suffix."],
        ["Which node becomes the head of a nonempty reversed list?", ["The old first", "The old second", "A new node", "The old tail"], 3, "It is the final node added to the reversed prefix."],
        ["What additional space does the shown iterative algorithm need?", ["O(n)", "O(1)", "O(log n)", "O(n²)"], 1, "It keeps a fixed number of references."],
        ["What does current reference after the loop?", ["The new head", "The new tail", "Null", "The largest value"], 2, "Null is the stopping condition."],
      ],
      problems: [reverse, ["Reverse Linked List II", "https://leetcode.com/problems/reverse-linked-list-ii/", "medium", "reverse only a range"], palindrome],
      recap: ["Save, rewire, then advance.", "The result is the head of the reversed prefix."],
    }),
    courseLesson(moduleId, {
      id: "fast-and-slow-pointers", index: 4, title: "Fast and slow pointers", minutes: 8,
      hook: "A singly linked list gives you no direct index jump. Walk at two speeds to locate the midpoint without first counting the nodes.",
      concept: {
        title: "One hop for slow, two for fast",
        body: "Start both cursors at head. Advance slow once and fast twice whenever fast and fast.next exist. When fast cannot take two more links, slow has taken half as many steps. With both starting at the first node, this convention returns the second middle for even length.",
      },
      stage: {
        title: "Find the middle of the five-node path", visualizer: "linked-list", scenario: { op: "middle", input: "" },
        predict: [{ frame: 0, prompt: "After the first move, which value will fast point to?", options: ["7", "19", "4", "9"], answer: 1, explain: "Fast follows two next links from 12: first to 7, then to 19." }],
      },
      code: linkedCode(["slow <- head; fast <- head", "while fast and fast.next exist:", "  slow <- slow.next", "  fast <- fast.next.next", "return slow"], {
        cpp: `  Node a{1}, b{2}, c{3}, d{4};
  a.next = &b; b.next = &c; c.next = &d;
  Node* slow = &a;
  Node* fast = &a;
  while (fast && fast->next) {
    slow = slow->next;
    fast = fast->next->next;
  }
  assert(slow == &c);`,
        java: `    Node a = new Node(1), b = new Node(2), c = new Node(3), d = new Node(4);
    a.next = b; b.next = c; c.next = d;
    Node slow = a, fast = a;
    while (fast != null && fast.next != null) {
      slow = slow.next;
      fast = fast.next.next;
    }
    if (slow != c) throw new AssertionError();`,
        python: `a, b, c, d = Node(1), Node(2), Node(3), Node(4)
a.next, b.next, c.next = b, c, d
slow = fast = a
while fast is not None and fast.next is not None:
    slow = slow.next
    fast = fast.next.next
assert slow is c`,
      }, { frame: 1, pseudocode: [2, 3, 4], lines: ["fast = fast->next->next", "fast = fast.next.next", "fast = fast.next.next"] }),
      complexity: [["Find the middle of an acyclic list", "Θ(n) time, O(1) extra space", "Fast covers the list in pairs; each cursor uses one reference."]],
      pitfalls: ["Check both fast and fast.next before chasing two links.", "State the even-length convention explicitly before using the midpoint to split a list."],
      practice: [
        { kind: "predict-next-frame", id: "even", prompt: "Which value is the returned middle of 1 → 2 → 3 → 4 with this convention?", options: ["1", "2", "3"], answer: 2, explain: "Two iterations move slow to the second middle." },
        { kind: "order-steps", id: "middle", prompt: "Order the search phases.", steps: ["Return slow", "Start both at head", "Advance one step and two steps while safe"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "one-hop", prompt: "Complete slow's advance.", code: "slow <- slow.___", answer: "next" },
      ],
      quiz: [
        ["How many next edges does fast follow per full iteration?", ["0", "1", "2", "3"], 2, "Fast advances two links when the guard holds."],
        ["What do you check before the two-hop advance?", ["Only that slow has a next", "That fast and fast.next exist", "Only that the list is sorted", "That fast and slow have different values"], 1, "The first two references must be safe to read."],
        ["What does the shown convention choose for four nodes?", ["The first middle", "The last node", "Null", "The second middle"], 3, "Slow moves twice from zero-based position zero to two."],
        ["Where does slow start?", ["At head", "At the tail", "At the second node", "At null even for a nonempty list"], 0, "Both pointers start at head here."],
        ["Why is this not a logarithmic search?", ["It requires sorting", "It visits only one node", "Fast still follows a linear number of links", "It stores every node"], 2, "Changing speed by a constant factor does not change the growth rate."],
      ],
      problems: [middle, palindrome, ["Remove Nth Node From End of List", "https://leetcode.com/problems/remove-nth-node-from-end-of-list/description/", "medium", "maintain a gap between two cursors"]],
      recap: ["Fast and slow express a ratio of steps.", "Guard pointer advances and name the even-length convention."],
    }),
    courseLesson(moduleId, {
      id: "linked-list-cycle-detection", index: 5, title: "Detect a linked-list cycle", minutes: 8,
      hook: "If a corrupted task list loops back into its earlier nodes, a walk waiting for null never finishes. Two walkers can detect the loop without remembering every visit.",
      concept: {
        title: "Compare where the walkers are, not what they store",
        body: "Advance slow once and fast twice. In a cycle, fast gains one position per round relative to slow, so their positions eventually meet after moving. If fast or fast.next is null, the path ended instead. The meeting node detects the cycle but need not be its entry.",
      },
      stage: {
        title: "Detect the faster walk catching the slow one", visualizer: "linked-list", scenario: { op: "cycle", input: "2" },
        predict: [{ frame: 2, prompt: "Slow is at node 2 and fast at node 4. Which node will both reach next?", options: ["0", "2", "3", "4"], answer: 2, explain: "Slow reaches node 3 directly; fast follows 4 → 2 → 3." }],
      },
      code: linkedCode(["slow <- head; fast <- head", "while fast and fast.next exist:", "  slow <- slow.next; fast <- fast.next.next", "  if slow is fast: return true", "return false"], {
        cpp: `  Node a{1}, b{2}, c{2};
  a.next = &b; b.next = &c; c.next = &b;
  auto hasCycle = [](Node* slow, Node* fast) {
    while (fast && fast->next) {
      slow = slow->next;
      fast = fast->next->next;
      if (slow == fast) return true;
    }
    return false;
  };
  assert(hasCycle(&a, &a));
  c.next = nullptr;
  assert(!hasCycle(&a, &a));`,
        java: `    Node a = new Node(1), b = new Node(2), c = new Node(2);
    a.next = b; b.next = c; c.next = b;
    if (!hasCycle(a)) throw new AssertionError();
    c.next = null;
    if (hasCycle(a)) throw new AssertionError();
  }
  static boolean hasCycle(Node head) {
    Node slow = head, fast = head;
    while (fast != null && fast.next != null) {
      slow = slow.next;
      fast = fast.next.next;
      if (slow == fast) return true;
    }
    return false;`,
        python: `def has_cycle(head):
    slow = fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False

a, b, c = Node(1), Node(2), Node(2)
a.next, b.next, c.next = b, c, b
assert has_cycle(a)
c.next = None
assert not has_cycle(a)`,
      }, { frame: 3, pseudocode: [3, 4], lines: ["if (slow == fast)", "if (slow == fast)", "if slow is fast"] }),
      complexity: [["Detect a cycle", "O(n) time, O(1) extra space", "The prefix and the cycle contribute at most a linear number of rounds in the number of distinct reachable nodes. Only two cursors are needed."]],
      pitfalls: ["Both cursors start at the same node, so check equality after advancing.", "Comparing payloads can claim a cycle when two unrelated nodes store the same value."],
      practice: [
        { kind: "predict-next-frame", id: "null", prompt: "What does reaching null with fast establish?", options: ["A cycle starts at head", "The traversal has no reachable cycle", "Every value is distinct"], answer: 1, explain: "A next path that ends at null cannot have entered a cycle." },
        { kind: "order-steps", id: "meeting", prompt: "Order one Floyd detection iteration.", steps: ["Test whether the cursors meet", "Check that the fast advance is safe", "Move slow once and fast twice"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "detect", prompt: "What does the function return at a valid meeting?", code: "if slow is fast: return ___", answer: "true" },
      ],
      quiz: [
        ["What proves a cycle after the cursors have advanced?", ["Identical payloads", "A null fast pointer", "The pointers reference the same node", "fast points at a greater value"], 2, "Identity equality after movement means the faster pointer caught the slower one on a loop."],
        ["Why compare after moving?", ["They start at the same reference", "The list is always empty", "It sorts the data", "The tail never has a next"], 0, "The initialization match alone says nothing about a cycle."],
        ["How much relative progress does fast make per iteration inside the loop?", ["Zero steps", "Two steps", "The cycle length", "One step"], 3, "Fast moves twice while slow moves once."],
        ["What does this plain detection algorithm return?", ["The cycle's entry", "Whether a cycle exists", "The length of the loop", "The full ordered list"], 1, "Entry detection requires a further phase."],
        ["What is the auxiliary space of the two-cursor method?", ["O(n²)", "O(n)", "O(1)", "O(log n)"], 2, "No visited set is stored."],
      ],
      problems: [cycle, entry, ["Find the Duplicate Number", "https://leetcode.com/problems/find-the-duplicate-number/description/", "medium", "apply cycle finding to index links"]],
      recap: ["Compare identities after movement.", "A meeting proves a cycle; reaching the end disproves one."],
    }),
  ],
};
