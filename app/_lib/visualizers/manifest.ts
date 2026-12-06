import type { OperationDefinition, StructureKind } from "./types";

// Pure data: labels, copy, and operation definitions for every visualizer.
// This module must not import a visualizer module, so any route that only
// needs the catalog (navigation, /lab, landing) never pulls visualizer code
// into its bundle. Each visualizer reads its own meta from here so there is a
// single source of truth and no drift.

export interface VisualizerMeta {
  label: string;
  short: string;
  description: string;
  complexity: string;
  operations: OperationDefinition[];
}

export const MANIFEST: Record<StructureKind, VisualizerMeta> = {
  stack: {
    label: "Stack",
    short: "LIFO",
    description: "Last in, first out. The interface exposes only the top and has no arbitrary index access.",
    complexity: "Amortized O(1) push, O(1) pop and peek at top without resizing",
    operations: [
      {
        value: "push",
        label: "Push",
        description: "Place a value on top of the stack.",
        inputLabel: "Value",
        placeholder: "42",
      },
      {
        value: "pop",
        label: "Pop",
        description: "Remove the most recently added value.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
      {
        value: "peek",
        label: "Peek",
        description: "Inspect the top value without removing it.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
    ],
  },
  queue: {
    label: "Queue",
    short: "FIFO",
    description: "First in, first out. The interface exposes only the ends and has no arbitrary index access.",
    complexity: "O(1) enqueue at rear, dequeue and peek at front in a linked queue",
    operations: [
      {
        value: "enqueue",
        label: "Enqueue",
        description: "Add a value to the rear of the queue.",
        inputLabel: "Value",
        placeholder: "42",
      },
      {
        value: "dequeue",
        label: "Dequeue",
        description: "Remove the value at the front of the queue.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
      {
        value: "peek",
        label: "Peek",
        description: "Inspect the front value without removing it.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
    ],
  },
  bst: {
    label: "Binary search tree",
    short: "BST",
    description: "Ordered branching with comparisons guiding every move.",
    complexity: "O(h) average",
    operations: [
      {
        value: "insert",
        label: "Insert",
        description: "Compare, descend, and attach a new node.",
        inputLabel: "Value",
        placeholder: "12",
      },
      {
        value: "search",
        label: "Search",
        description: "Follow comparisons until the value is found.",
        inputLabel: "Value",
        placeholder: "12",
      },
      {
        value: "delete",
        label: "Delete",
        description: "Remove a node and reconnect its neighbors.",
        inputLabel: "Value",
        placeholder: "12",
      },
      {
        value: "traverse",
        label: "Traverse",
        description: "Walk the tree in-order; output must be sorted.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
    ],
  },
  avl: {
    label: "AVL tree",
    short: "AVL",
    description: "A self-balancing search tree with explicit rotations.",
    complexity: "O(log n)",
    operations: [
      {
        value: "insert",
        label: "Insert",
        description: "Insert, measure balance, and rotate when needed.",
        inputLabel: "Value",
        placeholder: "12",
      },
      {
        value: "search",
        label: "Search",
        description: "Follow comparisons; report balance along the path.",
        inputLabel: "Value",
        placeholder: "12",
      },
      {
        value: "delete",
        label: "Delete",
        description: "Remove a value and restore AVL balance.",
        inputLabel: "Value",
        placeholder: "12",
      },
      {
        value: "rotate-left",
        label: "Rotate left",
        description: "Pivot the root around its right child.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
      {
        value: "rotate-right",
        label: "Rotate right",
        description: "Pivot the root around its left child.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
    ],
  },
  heap: {
    label: "Heap",
    short: "Priority",
    description: "A min-heap: a complete tree where every parent holds a value no larger than its children.",
    complexity: "O(log n)",
    operations: [
      {
        value: "insert",
        label: "Insert",
        description: "Append, then sift the value upward (min-heap).",
        inputLabel: "Value",
        placeholder: "12",
      },
      {
        value: "extract",
        label: "Extract min",
        description: "Remove the root minimum, then sift downward.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
      {
        value: "peek",
        label: "Peek min",
        description: "Inspect the root minimum without removing it.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
      {
        value: "delete",
        label: "Delete value",
        description: "Remove one occurrence of a value and repair.",
        inputLabel: "Value",
        placeholder: "12",
      },
      {
        value: "sift-up",
        label: "Sift up",
        description: "Repair the heap from the last array cell.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
      {
        value: "sift-down",
        label: "Sift down",
        description: "Repair the heap from the root.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
    ],
  },
  graph: {
    label: "Graph",
    short: "Network",
    description: "Vertices and weighted edges for traversal problems.",
    complexity: "O(V + E)",
    operations: [
      {
        value: "add-vertex",
        label: "Add vertex",
        description: "Create a new vertex in the network. Labels must be a single integer or left blank for automatic assignment.",
        inputLabel: "Label",
        placeholder: "auto",
      },
      {
        value: "add-edge",
        label: "Add edge",
        description: "Connect two vertices with a weighted edge.",
        inputLabel: "from to weight",
        placeholder: "0 1 4",
      },
      {
        value: "remove-vertex",
        label: "Remove vertex",
        description: "Delete a vertex and its incident edges.",
        inputLabel: "Vertex",
        placeholder: "0",
      },
      {
        value: "remove-edge",
        label: "Remove edge",
        description: "Delete the edge between two vertices.",
        inputLabel: "from to",
        placeholder: "0 1",
      },
      {
        value: "bfs",
        label: "BFS",
        description: "Explore outward level by level.",
        inputLabel: "Start",
        placeholder: "0",
      },
      {
        value: "dfs",
        label: "DFS",
        description: "Explore as far as possible before backtracking.",
        inputLabel: "Start",
        placeholder: "0",
      },
      {
        value: "dijkstra",
        label: "Dijkstra",
        description: "Settle shortest distances from a source.",
        inputLabel: "start target",
        placeholder: "0 5",
      },
    ],
  },
  "big-o": {
    label: "Big-O",
    short: "Big-O",
    description: "Compare how the work of an algorithm grows as the input size n increases.",
    complexity: "O(1) < O(log n) < O(n) < O(n^2)",
    operations: [
      {
        value: "compare",
        label: "Compare",
        description: "Plot O(1), O(log n), O(n), and O(n^2) side by side.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
      {
        value: "double",
        label: "Double n",
        description: "Show how doubling the input size changes the work for each function.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
    ],
  },
  array: {
    label: "Array",
    short: "Indexed",
    description: "A row of indexed cells: any element is reachable directly by position, and patterns walk the row.",
    complexity: "O(1) index access, O(n) linear scan",
    operations: [
      {
        value: "access",
        label: "Access",
        description: "Walk from index 0 to the requested index and read its value.",
        inputLabel: "Index",
        placeholder: "3",
      },
      {
        value: "index",
        label: "Direct index",
        description: "Compute a slot address and read only that element.",
        inputLabel: "Index",
        placeholder: "3",
      },
      {
        value: "append",
        label: "Append",
        description: "Add a value into a new cell at the end of the array.",
        inputLabel: "Value",
        placeholder: "8",
      },
      {
        value: "two-pointers",
        label: "Two pointers",
        description: "Move a pointer from each end toward the middle until they meet.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
      {
        value: "window",
        label: "Sliding window",
        description: "Slide a fixed window of size three across the array.",
        inputLabel: "Value",
        placeholder: "no input needed",
      },
      {
        value: "prefix-sums",
        label: "Prefix sums",
        description: "Build cumulative totals, then optionally subtract the two boundaries of a range.",
        inputLabel: "Range (optional)",
        placeholder: "2 5",
      },
    ],
  },
  "call-stack": {
    label: "Call stack",
    short: "Recursion",
    description: "Recursive calls push a frame per pending call until a base case, then unwind with return values.",
    complexity: "O(n) frames and O(n) time for factorial",
    operations: [
      {
        value: "factorial",
        label: "Factorial",
        description: "Push frames from factorial(n) down to factorial(0), then unwind to n!.",
        inputLabel: "n",
        placeholder: "4",
      },
    ],
  },
  "linked-list": {
    label: "Linked list",
    short: "Node links",
    description: "Follow one-way and two-way links, reverse a list, and trace two-cursor algorithms.",
    complexity: "O(n) traversal",
    operations: [
      { value: "singly", label: "Walk next", description: "Follow next from head to null.", inputLabel: "Value", placeholder: "no input needed" },
      { value: "doubly", label: "Walk prev", description: "Trace a doubly linked list from tail to head.", inputLabel: "Value", placeholder: "no input needed" },
      { value: "circular", label: "One lap", description: "Follow the tail-to-head link in a circular list.", inputLabel: "Value", placeholder: "no input needed" },
      { value: "reverse", label: "Reverse", description: "Save the suffix and turn each next link around.", inputLabel: "Value", placeholder: "no input needed" },
      { value: "middle", label: "Find middle", description: "Move the fast pointer twice as quickly as the slow one.", inputLabel: "Value", placeholder: "no input needed" },
      { value: "cycle", label: "Detect cycle", description: "Link the tail to an index, or use −1 for an acyclic list.", inputLabel: "Entry index", placeholder: "2" },
    ],
  },
  "circular-queue": {
    label: "Circular queue",
    short: "Ring buffer",
    description: "Enqueue and dequeue in a fixed set of slots that wrap around.",
    complexity: "O(1) enqueue and dequeue at fixed capacity",
    operations: [
      { value: "enqueue", label: "Enqueue", description: "Write into the next free back slot.", inputLabel: "Value", placeholder: "8" },
      { value: "dequeue", label: "Dequeue", description: "Remove the oldest value and advance the head.", inputLabel: "Value", placeholder: "no input needed" },
    ],
  },
  deque: {
    label: "Deque",
    short: "Two ends",
    description: "Insert and remove from both ends of a circular buffer.",
    complexity: "O(1) operations at both ends at fixed capacity",
    operations: [
      { value: "push-front", label: "Push front", description: "Prepend before the current head.", inputLabel: "Value", placeholder: "4" },
      { value: "push-back", label: "Push back", description: "Append after the current back.", inputLabel: "Value", placeholder: "8" },
      { value: "pop-front", label: "Pop front", description: "Remove the logical front.", inputLabel: "Value", placeholder: "no input needed" },
      { value: "pop-back", label: "Pop back", description: "Remove the logical back.", inputLabel: "Value", placeholder: "no input needed" },
    ],
  },
  "monotonic-stack": {
    label: "Monotonic stack",
    short: "Next warmer",
    description: "Resolve waiting indices when a strictly warmer value arrives.",
    complexity: "O(n) time and O(n) auxiliary space for the scan",
    operations: [
      { value: "next-warmer", label: "Next warmer day", description: "Trace pending indices whose temperatures are non-increasing from bottom to top.", inputLabel: "Value", placeholder: "no input needed" },
    ],
  },
};

export const VISUALIZER_IDS = Object.keys(MANIFEST) as StructureKind[];
