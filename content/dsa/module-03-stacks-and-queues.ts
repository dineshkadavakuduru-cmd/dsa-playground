import type { Lesson, Module } from "@/app/_lib/content/schema";
import { courseLesson } from "./lesson";

const moduleId = "stacks-and-queues";
const parentheses = ["Valid Parentheses", "https://leetcode.com/problems/valid-parentheses/description/", "easy", "match the most recent opener"] as const;
const circularQueue = ["Design Circular Queue", "https://leetcode.com/problems/design-circular-queue/description/", "medium", "wrap index arithmetic"] as const;
const circularDeque = ["Design Circular Deque", "https://leetcode.com/problems/design-circular-deque/description/", "medium", "edit both ends of a ring"] as const;
const recentCalls = ["Number of Recent Calls", "https://leetcode.com/problems/number-of-recent-calls/description/", "easy", "remove oldest events first"] as const;

function code(
  pseudocode: string[],
  bodies: Lesson["code"]["languages"],
  focus: { frame: number; pseudocode: number[]; lines: [string, string, string][] }[],
): Pick<Lesson["code"], "pseudocode" | "languages" | "highlight"> {
  const languages = {
    cpp: `#include <cassert>\n#include <deque>\n#include <vector>\n\nint main() {\n${bodies.cpp}\n}`,
    java: `import java.util.ArrayDeque;\nimport java.util.Arrays;\n\npublic class Main {\n  public static void main(String[] args) {\n${bodies.java}\n  }\n}`,
    python: bodies.python,
  };
  const line = (source: string, fragment: string) =>
    source.split("\n").findIndex((text) => text.includes(fragment)) + 1;
  return {
    pseudocode, languages,
    highlight: focus.map(({ frame, pseudocode, lines }) => ({
      frame, pseudocode,
      cpp: lines.map(([fragment]) => line(languages.cpp, fragment)),
      java: lines.map(([, fragment]) => line(languages.java, fragment)),
      python: lines.map(([, , fragment]) => line(languages.python, fragment)),
    })),
  };
}

export const module03StacksAndQueues: Module = {
  id: moduleId, index: 3, title: "Stacks and queues",
  blurb: "Choose an ordering rule, build a fixed ring, and resolve pending work with a monotonic stack.",
  tags: ["lifo", "fifo", "ring-buffer", "monotonic-stack"],
  lessons: [
    courseLesson(moduleId, {
      id: "stacks", index: 0, title: "Stacks", minutes: 8,
      hook: "A pile of trays works because both loading and unloading happen at one end. A stack makes that ordering rule available to code.",
      concept: {
        title: "The most recent item is the next one out",
        body: "Push adds to the top, peek reads the top, and pop removes the top. For an array-backed stack, use its end rather than index zero so that removing a value does not shift the other items. Check emptiness before a read or pop.",
      },
      stage: {
        title: "Pop the newest value", visualizer: "stack", scenario: { op: "pop", input: "" },
        predict: [{ frame: 0, prompt: "19 is marked for removal. Which value will be the new top?", options: ["12", "7", "19", "none"], answer: 1, explain: "The older values remain in order and 7 is the newest survivor." }],
      },
      code: code(["if stack is empty: report underflow", "value <- top of stack", "remove the top", "return value"], {
        cpp: `  std::vector<int> stack{12, 7, 19};
  assert(!stack.empty());
  int value = stack.back();
  stack.pop_back();
  assert(value == 19 && stack.back() == 7);`,
        java: `    ArrayDeque<Integer> stack = new ArrayDeque<>(Arrays.asList(12, 7, 19));
    if (stack.isEmpty()) throw new AssertionError();
    int value = stack.getLast();
    stack.removeLast();
    if (value != 19 || stack.getLast() != 7) throw new AssertionError();`,
        python: `stack = [12, 7, 19]
assert stack
value = stack[-1]
stack.pop()
assert value == 19 and stack[-1] == 7`,
      }, [
        { frame: 0, pseudocode: [1, 2], lines: [["int value", "int value", "value = stack"]] },
        { frame: 1, pseudocode: [3, 4], lines: [["stack.pop_back()", "stack.removeLast()", "stack.pop()"]] },
      ]),
      complexity: [
        ["Read or remove at the top", "O(1) without resizing", "The active end is accessible directly; some implementations occasionally resize."],
        ["Push onto a geometrically grown array", "O(1) amortized", "Occasional O(n) copying is spread over many constant-cost pushes."],
      ],
      pitfalls: ["Top is the newest live value, even if a drawing places it below older values.", "Some APIs throw on an empty pop and others return a sentinel; handle the documented case."],
      practice: [
        { kind: "predict-next-frame", id: "lifo", prompt: "Push 5, push 9, then pop. Which value was removed?", options: ["5", "9", "none"], answer: 1, explain: "9 was the most recent push." },
        { kind: "order-steps", id: "safe-pop", prompt: "Order a safe peek-then-remove implementation.", steps: ["Remove top", "Check nonempty", "Save top value"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "operation", prompt: "Which operation reads top without removing it?", code: "value <- ___(stack)", answer: "peek" },
      ],
      quiz: [
        ["Which order defines a stack?", ["FIFO", "Sorted first", "LIFO", "Random order"], 2, "The last inserted value leaves first."],
        ["After pushing 2 and 4, what does peek return?", ["4", "2", "null", "6"], 0, "4 is the latest live value."],
        ["Which stack operation reduces its size by one on success?", ["peek", "push", "size", "pop"], 3, "Pop removes the top value."],
        ["Why use the end of a packed dynamic array for the top?", ["It sorts the items", "End updates need no shifts", "It detects duplicates", "It guarantees no allocation"], 1, "Other live items remain at the same positions."],
        ["What is an empty-pop attempt called?", ["Overflow", "Wraparound", "Underflow", "Traversal"], 2, "There is no element to remove."],
      ],
      problems: [
        parentheses,
        ["Min Stack", "https://leetcode.com/problems/min-stack/description/", "medium", "maintain stack metadata"],
        ["Implement Stack using Queues", "https://leetcode.com/problems/implement-stack-using-queues/description/", "easy", "preserve a LIFO interface"],
      ],
      recap: ["Peek is read-only; pop removes.", "A dynamic array can implement the top at its end."],
    }),
    courseLesson(moduleId, {
      id: "queues", index: 1, title: "Queues", minutes: 8,
      hook: "For a line of incoming jobs, the job submitted first should start first. Store work in a queue to preserve that order.",
      concept: {
        title: "Enter at the back, leave from the front",
        body: "Enqueue adds to the back, and dequeue removes the oldest item from the front. The stage compacts its row after the removal to show logical order. A linked queue with front and back references, or a suitable deque, does not physically shift all stored values.",
      },
      stage: {
        title: "Remove the oldest queue entry", visualizer: "queue", scenario: { op: "dequeue", input: "" },
        predict: [{ frame: 0, prompt: "4 is leaving the queue. Which value becomes the front?", options: ["15", "4", "8", "none"], answer: 2, explain: "8 arrived before 15. Removing 4 does not change their relative order." }],
      },
      code: code(["if queue is empty: report underflow", "value <- front", "remove front and preserve the remaining order", "return value"], {
        cpp: `  std::deque<int> queue{4, 8, 15};
  assert(!queue.empty());
  int value = queue.front();
  queue.pop_front();
  assert(value == 4 && queue.front() == 8);`,
        java: `    ArrayDeque<Integer> queue = new ArrayDeque<>(Arrays.asList(4, 8, 15));
    if (queue.isEmpty()) throw new AssertionError();
    int value = queue.getFirst();
    queue.removeFirst();
    if (value != 4 || queue.getFirst() != 8) throw new AssertionError();`,
        python: `from collections import deque

queue = deque([4, 8, 15])
assert queue
value = queue[0]
queue.popleft()
assert value == 4 and queue[0] == 8`,
      }, [
        { frame: 0, pseudocode: [1, 2], lines: [["int value", "int value", "value = queue"]] },
        { frame: 1, pseudocode: [3, 4], lines: [["queue.pop_front()", "queue.removeFirst()", "queue.popleft()"]] },
      ]),
      complexity: [
        ["Enqueue and dequeue in a linked queue with both ends", "O(1) per operation", "Only a fixed number of end references change."],
        ["Remove from index zero in a packed array", "Θ(n) time", "The successor values shift if the layout requires each live element to move left."],
      ],
      pitfalls: ["An empty queue has no readable front.", "A single-node linked dequeue must clear both end references."],
      practice: [
        { kind: "predict-next-frame", id: "fifo", prompt: "Jobs A and B arrive in that order. Which job runs first?", options: ["A", "B", "Both together"], answer: 0, explain: "FIFO chooses the earlier arrival." },
        { kind: "order-steps", id: "dequeue", prompt: "Order the phases of a safe dequeue.", steps: ["Return the removed value", "Check for an empty queue", "Remove and save the front value"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "end", prompt: "Which end is removed by dequeue?", code: "dequeue removes the ___", answer: "front" },
      ],
      quiz: [
        ["Which end receives a new value?", ["Front", "Both ends", "Back", "Middle"], 2, "Enqueue appends at the back."],
        ["For [4, 8, 15] in arrival order, what does dequeue return?", ["15", "4", "8", "27"], 1, "4 is oldest."],
        ["What ordering rule does a basic queue keep?", ["FIFO", "LIFO", "Sorted priority", "Round robin only"], 0, "Values leave in arrival order."],
        ["Why could removing array[0] be slow?", ["It always allocates", "It logs the value", "It reads from the back", "Other values may have to shift"], 3, "Packed array deletion at the front may require linear movement."],
        ["Which task naturally needs a FIFO policy?", ["Choose a maximum", "Undo the latest edit", "Serve requests in arrival order", "Find a search pivot"], 2, "The next request is determined by its age in the queue."],
      ],
      problems: [
        recentCalls,
        ["Implement Queue using Stacks", "https://leetcode.com/problems/implement-queue-using-stacks/description/", "easy", "preserve FIFO across two stacks"],
        ["Time Needed to Buy Tickets", "https://leetcode.com/problems/time-needed-to-buy-tickets/description/", "easy", "simulate service and requeueing"],
      ],
      recap: ["The front identifies the oldest live item.", "Do not confuse logical compaction with moving every stored value."],
    }),
    courseLesson(moduleId, {
      id: "circular-queue", index: 2, title: "Circular queue", minutes: 8,
      hook: "The end of an array need not mean the queue is full. Reuse earlier freed slots by letting the physical index wrap back to zero.",
      concept: {
        title: "Head and size distinguish full from empty",
        body: "For fixed capacity C, head is the next slot to remove. If size < C, the incoming position is (head + size) mod C. The candidate insertion index equals head both when size is zero and when size is C. The back marker instead identifies the last occupied slot. The snippets show dequeue as a follow-up after the animated enqueue.",
      },
      stage: {
        title: "Enqueue into a wrapped physical slot", visualizer: "circular-queue", scenario: { op: "enqueue", input: "8" },
        predict: [{ frame: 0, prompt: "Head is 2, size is 3, and capacity is 5. Which slot receives 8?", options: ["0", "1", "2", "4"], answer: 0, explain: "(2 + 3) mod 5 = 0. The logical arrival order remains 12, 7, 19, 8." }],
      },
      code: code(["require size < capacity", "slot <- (head + size) mod capacity", "slots[slot] <- value; size <- size + 1", "on dequeue: require size > 0; read slots[head]", "head <- (head + 1) mod capacity; size <- size - 1"], {
        cpp: `  const int capacity = 5;
  int slots[capacity] = {0, 0, 12, 7, 19};
  int head = 2, size = 3;
  assert(size < capacity);
  int slot = (head + size) % capacity;
  slots[slot] = 8;
  ++size;
  assert(slot == 0 && slots[slot] == 8);
  assert(size > 0 && slots[head] == 12);
  head = (head + 1) % capacity;
  --size;
  assert(head == 3 && size == 3);`,
        java: `    int[] slots = {0, 0, 12, 7, 19};
    int capacity = slots.length, head = 2, size = 3;
    if (size == capacity) throw new AssertionError();
    int slot = (head + size) % capacity;
    slots[slot] = 8;
    size++;
    if (slot != 0 || slots[slot] != 8 || slots[head] != 12) throw new AssertionError();
    head = (head + 1) % capacity;
    size--;
    if (head != 3 || size != 3) throw new AssertionError();`,
        python: `slots = [0, 0, 12, 7, 19]
capacity, head, size = len(slots), 2, 3
assert size < capacity
slot = (head + size) % capacity
slots[slot] = 8
size += 1
assert slot == 0 and slots[slot] == 8
assert size > 0 and slots[head] == 12
head = (head + 1) % capacity
size -= 1
assert head == 3 and size == 3`,
      }, [
        { frame: 0, pseudocode: [1, 2], lines: [["int slot =", "int slot =", "slot = (head"]] },
        { frame: 1, pseudocode: [3], lines: [["slots[slot] = 8", "slots[slot] = 8", "slots[slot] = 8"]] },
      ]),
      complexity: [["Read, enqueue, or dequeue when permitted", "O(1) time", "Each operation accesses a slot and updates a fixed number of counters."], ["Storage for capacity C", "Θ(C) space", "All physical slots are reserved up front."]],
      pitfalls: ["Require positive capacity before taking a remainder.", "Check full before writing. A zero displayed in an unused backing slot is just old storage; size determines occupancy."],
      practice: [
        { kind: "predict-next-frame", id: "wrap", prompt: "What is the next head after removing slot 4 in a five-slot ring?", options: ["5", "0", "3"], answer: 1, explain: "(4 + 1) mod 5 wraps to 0." },
        { kind: "order-steps", id: "enq", prompt: "Order an enqueue with a size counter.", steps: ["Increment size", "Check that size is below capacity", "Write at (head + size) mod capacity"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "capacity", prompt: "Fill in the modulus for physical slot calculations.", code: "slot <- (head + size) mod ___", answer: "capacity" },
      ],
      quiz: [
        ["Which number alone tells whether the ring is empty in this model?", ["Size", "Capacity", "Head", "The newest value"], 0, "An empty queue has size zero."],
        ["If size equals capacity, can enqueue write without an eviction policy?", ["Yes, always", "Yes, if head is zero", "No, the ring is full", "Only if the value is positive"], 2, "All slots are occupied."],
        ["What is (4 + 1) mod 5?", ["5", "0", "1", "4"], 1, "Five wraps to the first physical slot."],
        ["Does wrapping change the logical order?", ["It sorts the values", "It reverses them", "Only across slot zero", "No, the oldest live value still leaves first"], 3, "Physical positions do not change the FIFO policy."],
        ["How many slots does this representation allocate for capacity C?", ["1", "C - 1", "C", "2C + 1"], 2, "The size counter allows all C slots to be used."],
      ],
      problems: [circularQueue, circularDeque, recentCalls],
      recap: ["Wrap physical indices by capacity.", "Do not infer empty or full from matching indices alone when all slots can be occupied."],
    }),
    courseLesson(moduleId, {
      id: "deque", index: 3, title: "Deque", minutes: 8,
      hook: "When a search alternates between older work and urgent new work, it needs control of both ends. A deque lets either end accept an insert or a removal.",
      concept: {
        title: "A double-ended queue can also act as a stack",
        body: "A deque supports push and pop at the front and the back. Use opposite ends for FIFO, or the same end for LIFO. A fixed ring stores the front index; front insertion decrements it with wraparound instead of shifting the live cells.",
      },
      stage: {
        title: "Push before physical slot zero", visualizer: "deque", scenario: { op: "push-front", input: "4" },
        predict: [{ frame: 0, prompt: "Head is at slot 0 in a five-slot buffer. Which physical slot receives the new front?", options: ["1", "2", "3", "4"], answer: 3, explain: "(0 − 1 + 5) mod 5 = 4. That slot becomes head." }],
      },
      code: code(["require size < capacity", "index <- (head - 1 + capacity) mod capacity", "slots[index] <- value", "head <- index; size <- size + 1"], {
        cpp: `  const int capacity = 5;
  int slots[capacity] = {12, 7, 19, 0, 0};
  int head = 0, size = 3;
  assert(size < capacity);
  int index = (head - 1 + capacity) % capacity;
  slots[index] = 4;
  head = index;
  ++size;
  assert(head == 4 && size == 4 && slots[head] == 4);`,
        java: `    int[] slots = {12, 7, 19, 0, 0};
    int capacity = slots.length, head = 0, size = 3;
    if (size == capacity) throw new AssertionError();
    int index = (head - 1 + capacity) % capacity;
    slots[index] = 4;
    head = index;
    size++;
    if (head != 4 || size != 4 || slots[head] != 4) throw new AssertionError();`,
        python: `slots = [12, 7, 19, 0, 0]
capacity, head, size = len(slots), 0, 3
assert size < capacity
index = (head - 1 + capacity) % capacity
slots[index] = 4
head = index
size += 1
assert head == 4 and size == 4 and slots[head] == 4`,
      }, [
        { frame: 0, pseudocode: [1, 2], lines: [["index = (head", "index = (head", "index = (head"]] },
        { frame: 1, pseudocode: [3, 4], lines: [["slots[index] = 4", "slots[index] = 4", "slots[index] = 4"], ["head = index", "head = index", "head = index"], ["++size", "size++", "size += 1"]] },
      ]),
      complexity: [["Four end operations at fixed capacity", "O(1) each", "Compute a physical end index and modify at most one slot plus the counters."]],
      pitfalls: ["Do not use a negative remainder as an array index in C++ or Java; add capacity before applying the modulus.", "Efficient access at the ends does not imply efficient arbitrary insertion into the middle."],
      practice: [
        { kind: "predict-next-frame", id: "back", prompt: "With logical deque [4, 12, 7, 19], what does pop-back remove?", options: ["4", "12", "19"], answer: 2, explain: "Pop-back removes the last logical element." },
        { kind: "order-steps", id: "front", prompt: "Order a fixed-ring push-front.", steps: ["Write at the new head, then increment size", "Check for space", "Move head one slot backward with wraparound"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "fifo-end", prompt: "Use the opposite end from push-back to get FIFO behavior.", code: "push-back, then pop-___", answer: "front" },
      ],
      quiz: [
        ["Where can a deque insert?", ["Only the front", "Only the back", "At either end", "Only the middle"], 2, "Both ends accept pushes and pops."],
        ["Which pair yields LIFO behavior?", ["push-back and pop-back", "push-back and pop-front", "push-front and pop-back", "pop-front and pop-back"], 0, "The same end holds the latest insertion."],
        ["Which pair yields FIFO behavior?", ["push-back and pop-back", "push-front and pop-front", "peek and pop-front", "push-back and pop-front"], 3, "The oldest item waits at the opposite end from arrival."],
        ["With a free slot, what happens to head after push-front at index zero in a five-slot ring?", ["It stays zero", "It becomes four", "It becomes negative one", "It becomes five"], 1, "Backward wrap chooses the last physical slot."],
        ["With at least two items, which operation changes the logical front by removing it?", ["push-back", "pop-back", "pop-front", "peek-back"], 2, "Pop-front removes the first value."],
      ],
      problems: [
        circularDeque,
        ["Sliding Window Maximum", "https://leetcode.com/problems/sliding-window-maximum/description/", "hard", "maintain window candidates at both ends"],
        ["Shortest Subarray with Sum at Least K", "https://leetcode.com/problems/shortest-subarray-with-sum-at-least-k/description/", "hard", "deque over prefix indices"],
      ],
      recap: ["Choose each end deliberately.", "Ring wrap makes both edge updates independent of the number of live slots."],
    }),
    courseLesson(moduleId, {
      id: "monotonic-stack", index: 4, title: "Monotonic stack", minutes: 9,
      hook: "To find the next warmer day for every temperature, avoid starting a new search from each day. Keep only the days still waiting for an answer.",
      concept: {
        title: "Pending temperatures are non-increasing from bottom to top",
        body: "Scan left to right and keep unresolved indices. Before pushing today's index, pop each strictly cooler index off the top. Today is that index's first warmer day, so write the difference in indices as its wait. Equal temperatures remain pending because a tie is not warmer.",
      },
      stage: {
        title: "Resolve the waiting days", visualizer: "monotonic-stack", scenario: { op: "next-warmer", input: "" },
        predict: [{ frame: 4, prompt: "Three days are pending after the two readings of 72. How many does 76 resolve next?", options: ["0", "1", "2", "3"], answer: 3, explain: "76 is strictly warmer than both 72s and 74, so all three waiting indices pop." }],
      },
      code: code(["pending <- empty; waits <- array of zeros", "for each index i:", "  while pending is not empty and a[top] < a[i]:", "    j <- pop pending; waits[j] <- i - j", "  push i onto pending", "return waits"], {
        cpp: `  std::vector<int> a{73, 74, 72, 72, 76}, pending, waits(a.size(), 0);
  for (int i = 0; i < static_cast<int>(a.size()); ++i) {
    while (!pending.empty() && a[pending.back()] < a[i]) {
      int j = pending.back();
      pending.pop_back();
      waits[j] = i - j;
    }
    pending.push_back(i);
  }
  assert((waits == std::vector<int>{1, 3, 2, 1, 0}));`,
        java: `    int[] a = {73, 74, 72, 72, 76}, waits = new int[a.length];
    ArrayDeque<Integer> pending = new ArrayDeque<>();
    for (int i = 0; i < a.length; i++) {
      while (!pending.isEmpty() && a[pending.getLast()] < a[i]) {
        int j = pending.removeLast();
        waits[j] = i - j;
      }
      pending.addLast(i);
    }
    if (!Arrays.equals(waits, new int[]{1, 3, 2, 1, 0})) throw new AssertionError();`,
        python: `a = [73, 74, 72, 72, 76]
pending, waits = [], [0] * len(a)
for i, current in enumerate(a):
    while pending and a[pending[-1]] < current:
        j = pending.pop()
        waits[j] = i - j
    pending.append(i)
assert waits == [1, 3, 2, 1, 0]`,
      }, [
        { frame: 4, pseudocode: [3, 5], lines: [["a[pending.back()] < a[i]", "a[pending.getLast()] < a[i]", "a[pending[-1]] < current"], ["pending.push_back(i)", "pending.addLast(i)", "pending.append(i)"]] },
        { frame: 5, pseudocode: [3, 4, 5], lines: [["pending.pop_back()", "pending.removeLast()", "pending.pop()"], ["waits[j] = i - j", "waits[j] = i - j", "waits[j] = i - j"], ["pending.push_back(i)", "pending.addLast(i)", "pending.append(i)"]] },
      ]),
      complexity: [
        ["Whole scan", "Θ(n) time", "Each index is pushed once and popped at most once, even if one iteration pops many indices."],
        ["Pending stack", "O(n) extra space", "On a non-increasing input every index can stay pending until the end."],
      ],
      pitfalls: ["Strictly warmer requires < in the pop condition; equality alone does not resolve a day.", "Store indices, not just temperatures, so the distance and answer slot are available."],
      practice: [
        { kind: "predict-next-frame", id: "equal", prompt: "A waiting day of 72 is followed by another 72. Has the first day resolved?", options: ["Yes, wait 1", "No, it is still pending", "Yes, wait 0"], answer: 1, explain: "The second value is equal, not warmer." },
        { kind: "order-steps", id: "resolve", prompt: "Order processing for an incoming day.", steps: ["Push this day's index", "Check whether the stack is nonempty and the top is cooler", "Pop and record while that condition holds, rechecking after each pop"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "distance", prompt: "For a popped index j resolved at i, which index is subtracted from i?", code: "waits[j] <- i - ___", answer: "j" },
      ],
      quiz: [
        ["What is stored in the pending stack?", ["Counts of all temperatures", "Unresolved indices", "Sorted finished answers", "Only the warmest value"], 1, "An index identifies its temperature and answer position."],
        ["Which values pop when today's value is 72?", ["Those strictly below 72", "Those equal to 72 only", "Those above 72", "All values"], 0, "A later temperature must be strictly warmer."],
        ["If index 3 is resolved at index 5, what is its wait?", ["3", "5", "0", "2"], 3, "The index difference is 5 - 3."],
        ["Why is the nested loop linear over the whole scan?", ["Each iteration pops exactly once", "The input is pre-sorted", "Each index is pushed once and popped at most once", "The loop stops after the first warmer day"], 2, "The total number of stack operations is bounded by a constant times n."],
        ["What answer is recorded for an index with no warmer future day?", ["−1", "0", "Its index", "Its temperature"], 1, "This problem uses zero to signal no future warmer day."],
      ],
      problems: [
        ["Daily Temperatures", "https://leetcode.com/problems/daily-temperatures/description/", "medium", "next strictly warmer day"],
        ["Next Greater Element I", "https://leetcode.com/problems/next-greater-element-i/description/", "easy", "next strictly greater value"],
        ["Online Stock Span", "https://leetcode.com/problems/online-stock-span/description/", "medium", "merge spans for prior prices less than or equal to today's"],
      ],
      recap: ["The stack stays non-increasing because warmer arrivals pop cooler candidates.", "Count pushes and pops across the whole pass, not just one iteration."],
    }),
    courseLesson(moduleId, {
      id: "stack-and-queue-applications", index: 5, title: "Stack and queue applications", minutes: 8,
      hook: "An editor reverses the newest action first, while a print spooler usually accepts jobs in arrival order. The right structure encodes the policy before the implementation starts.",
      concept: {
        title: "Undo and redo move actions between two stacks",
        body: "Undo pops the newest completed action from an undo stack, reverses it, and pushes it onto a redo stack. Redo reapplies the action and moves its record back to undo. In a linear history, a new edit after undo clears the stale redo branch. The stage shows just the undo pop; the later inverse application and redo push belong to the editor and its redo stack.",
      },
      stage: {
        title: "Undo the latest action", visualizer: "stack", scenario: { op: "pop", input: "" },
        predict: [{ frame: 0, prompt: "Which action becomes the next undo candidate after action 19 is undone?", options: ["19", "12", "7", "4"], answer: 2, explain: "The newest remaining action has ID 7." }],
      },
      code: code(["if undo stack is empty: stop", "action <- undo.pop()", "apply the inverse of action", "redo.push(action)"], {
        cpp: `  std::vector<int> undo{12, 7, 19}, redo;
  assert(!undo.empty());
  int action = undo.back();
  undo.pop_back();
  // The editor would apply the inverse of action here.
  redo.push_back(action);
  assert(undo.back() == 7 && redo.back() == 19);`,
        java: `    ArrayDeque<Integer> undo = new ArrayDeque<>(Arrays.asList(12, 7, 19));
    ArrayDeque<Integer> redo = new ArrayDeque<>();
    if (undo.isEmpty()) throw new AssertionError();
    int action = undo.removeLast();
    // The editor would apply the inverse of action here.
    redo.addLast(action);
    if (undo.getLast() != 7 || redo.getLast() != 19) throw new AssertionError();`,
        python: `undo, redo = [12, 7, 19], []
assert undo
action = undo.pop()
# The editor would apply the inverse of action here.
redo.append(action)
assert undo[-1] == 7 and redo[-1] == 19`,
      }, [
        { frame: 0, pseudocode: [1], lines: [["assert(!undo.empty())", "if (undo.isEmpty())", "assert undo"]] },
        { frame: 1, pseudocode: [2], lines: [["undo.pop_back()", "undo.removeLast()", "action = undo.pop()"]] },
      ]),
      complexity: [
        ["Move an action record between resizable stacks", "O(1) amortized bookkeeping", "The record is removed from one end and appended to another; actually applying an edit can cost more."],
        ["Stored action history", "O(n) records", "The two stacks together contain at most one record per retained action. Record sizes depend on the edits."],
      ],
      pitfalls: ["Do not replay a stale redo branch after a new edit in a linear history.", "A FIFO queue would undo the oldest action first, changing the behavior."],
      practice: [
        { kind: "predict-next-frame", id: "transfer", prompt: "If action 21 is undone, where does its record move?", options: ["The front of a FIFO job queue", "The top of redo", "The middle of undo"], answer: 1, explain: "Redo is another stack whose newest undone action can be reapplied first." },
        { kind: "order-steps", id: "undo", prompt: "Order one successful undo as shown in the pseudocode.", steps: ["Push the record onto redo", "Pop the most recent action", "Apply its inverse"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "jobs", prompt: "Which ordering acronym matches arrival-order printing?", code: "A print spool often uses ___", answer: "FIFO" },
      ],
      quiz: [
        ["Why use a stack for undo?", ["It exposes the oldest edit first", "It exposes the newest edit first", "It sorts edits by size", "It only accepts integers"], 1, "Reversing edits in LIFO order removes the latest effect first."],
        ["Where does a successfully undone record go in a two-stack design?", ["The bottom of undo", "A separate FIFO queue", "The top of redo", "It must be discarded"], 2, "Redo keeps the latest undone action accessible."],
        ["What should a new edit do to old redo history in a linear model?", ["Clear it", "Always replay it", "Enqueue it in arrival order", "Make it the undo top"], 0, "A new edit follows a different branch from the redo records."],
        ["Which cost is omitted by O(1) amortized bookkeeping?", ["The choice of top", "Updating the stack end", "Testing for an empty stack", "Applying or reversing the actual edit"], 3, "Changing the document can be more expensive than moving its action record."],
        ["Which is a FIFO application rather than a LIFO one?", ["Undoing edits", "Matching nested parentheses", "Serving printer jobs in arrival order", "Returning from a recursive call"], 2, "An arrival-ordered printer picks the oldest pending job."],
      ],
      problems: [
        parentheses,
        ["Decode String", "https://leetcode.com/problems/decode-string/description/", "medium", "remember nested temporary state"],
        ["Simplify Path", "https://leetcode.com/problems/simplify-path/", "medium", "undo the latest path component"],
      ],
      recap: ["Choose the structure by asking which item should leave next.", "Separate record bookkeeping from the real application work."],
    }),
  ],
};
