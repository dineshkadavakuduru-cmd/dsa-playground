import { courseLesson, highlight } from "./lesson";

const moduleId = "trees";

const traversalLanguages = {
  cpp: `#include <cassert>
#include <queue>
#include <vector>
using namespace std;

struct Node {
  int value;
  Node* left;
  Node* right;
};

void preorder(const Node* node, vector<int>& out) {
  if (!node) return;
  out.push_back(node->value);
  preorder(node->left, out);
  preorder(node->right, out);
}

vector<int> levelOrder(const Node* root) {
  vector<int> out;
  queue<const Node*> q;
  if (root) q.push(root);
  while (!q.empty()) {
    const Node* node = q.front();
    q.pop();
    out.push_back(node->value);
    if (node->left) q.push(node->left);
    if (node->right) q.push(node->right);
  }
  return out;
}

int main() {
  Node n1{1}, n4{4}, n6{6}, n7{7};
  n6.left = &n4;
  n6.right = &n7;
  Node n3{3, &n1, &n6};
  Node n13{13};
  Node n14{14, &n13, nullptr};
  Node n10{10, &n14, nullptr};
  Node root{8, &n3, &n10};
  vector<int> pre;
  preorder(&root, pre);
  assert(pre == (vector<int>{8, 3, 1, 6, 4, 7, 10, 14, 13}));
  assert(levelOrder(&root) == (vector<int>{8, 3, 10, 1, 6, 14, 4, 7, 13}));
}`,
  java: `import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Queue;

public class Main {
  static class Node {
    final int value;
    Node left, right;
    Node(int value) { this.value = value; }
  }

  static void preorder(Node node, List<Integer> out) {
    if (node == null) return;
    out.add(node.value);
    preorder(node.left, out);
    preorder(node.right, out);
  }

  static List<Integer> levelOrder(Node root) {
    List<Integer> out = new ArrayList<>();
    Queue<Node> queue = new ArrayDeque<>();
    if (root != null) queue.add(root);
    while (!queue.isEmpty()) {
      Node node = queue.remove();
      out.add(node.value);
      if (node.left != null) queue.add(node.left);
      if (node.right != null) queue.add(node.right);
    }
    return out;
  }

  static Node node(int value, Node left, Node right) {
    Node n = new Node(value);
    n.left = left;
    n.right = right;
    return n;
  }

  public static void main(String[] args) {
    Node n6 = node(6, node(4, null, null), node(7, null, null));
    Node n3 = node(3, node(1, null, null), n6);
    Node n14 = node(14, node(13, null, null), null);
    Node n10 = node(10, n14, null);
    Node root = node(8, n3, n10);
    List<Integer> pre = new ArrayList<>();
    preorder(root, pre);
    if (!pre.equals(List.of(8, 3, 1, 6, 4, 7, 10, 14, 13))) throw new AssertionError(pre);
    if (!levelOrder(root).equals(List.of(8, 3, 10, 1, 6, 14, 4, 7, 13))) throw new AssertionError();
  }
}`,
  python: `from collections import deque


class Node:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right


def preorder(node, out):
    if node is None:
        return
    out.append(node.value)
    preorder(node.left, out)
    preorder(node.right, out)


def level_order(root):
    out = []
    queue = deque([root] if root else [])
    while queue:
        node = queue.popleft()
        out.append(node.value)
        if node.left:
            queue.append(node.left)
        if node.right:
            queue.append(node.right)
    return out


root = Node(8, Node(3, Node(1), Node(6, Node(4), Node(7))), Node(10, Node(14, Node(13)), None))
pre = []
preorder(root, pre)
assert pre == [8, 3, 1, 6, 4, 7, 10, 14, 13]
assert level_order(root) == [8, 3, 10, 1, 6, 14, 4, 7, 13]`,
};

export const treeTraversalsLesson = courseLesson(moduleId, {
  id: "tree-traversals", index: 0, title: "Tree traversals", minutes: 10,
  hook: "A folder tree, a knockout bracket, or a search over nested data: visiting every node once is the first tree skill. The order you choose depends on whether you need the parent first, the children first, or one level at a time.",
  concept: {
    title: "Choose depth-first with a stack, or breadth-first with a queue",
    body: "Depth of a node is its number of edges from the root, so the root has depth 0. Height is the number of edges on the longest downward path from a node to a leaf, so a leaf has height 0, an empty tree has height −1 by convention, and the tree's height is its root's height. A tree is balanced when h = O(log n) and skewed when h = n − 1 (a chain). A traversal emits every node exactly once. Preorder emits a node, then traverses its left subtree, then its right; inorder traverses left, emits the node, then traverses right (on a binary search tree this emits keys in nondecreasing order); postorder traverses left, right, then emits the node. Those three are depth-first and rely on the call stack: on a tree of height h (in edges) it peaks at h + 1 frames, one per level on the deepest path, so the auxiliary space is O(h) (O(log n) only when the tree is balanced, O(n) when skewed). Level order is breadth-first: dequeue a node, emit it, and enqueue its left and right children, using a FIFO queue that holds O(w) space for the widest level w (O(n) worst case). All four traversals take Θ(n) time.",
  },
  stage: {
    title: "Preorder on a 9-node tree: watch the call stack grow and unwind",
    visualizer: "tree-traversal",
    scenario: { op: "preorder", input: "" },
    predict: [
      {
        frame: 4,
        prompt: "The output is [8, 3] and 3 has left child 1. Preorder emits a node before its children. Which node is entered next?",
        options: ["1", "6", "8", "10"],
        answer: 0,
        explain: "Preorder descends into the left subtree first, so the call stack pushes 1 next.",
      },
      {
        frame: 12,
        prompt: "The call for 4 just returned and popped; control resumes at 6. Which value is emitted next?",
        options: ["1", "6", "7", "10"],
        answer: 2,
        explain: "Preorder already emitted 6 before its left subtree. It now traverses 6's right child and emits 7.",
      },
    ],
  },
  code: {
    pseudocode: [
      "if node is null: return",
      "visit(node)",
      "traverse(node.left)",
      "traverse(node.right)",
      "if root is not null: queue <- [root]",
      "while queue not empty:",
      "  node <- dequeue(); visit(node)",
      "  if node.left is not null: enqueue(node.left)",
      "  if node.right is not null: enqueue(node.right)",
    ],
    languages: traversalLanguages,
    highlight: [
      highlight(traversalLanguages, 1, [1], ["if (!node) return;", "if (node == null) return;", "if node is None:"]),
      highlight(traversalLanguages, 4, [2], ["out.push_back(node->value);", "out.add(node.value);", "out.append(node.value)"]),
      highlight(traversalLanguages, 13, [4], ["preorder(node->right, out);", "preorder(node.right, out);", "preorder(node.right, out)"]),
    ],
  },
  complexity: [
    ["Visit every node", "Θ(n) time for n nodes", "Every one of the n nodes is entered once and emitted once; each edge is followed down and back once."],
    ["Depth-first auxiliary space", "O(h) call-stack space, where h is the height in edges", "The stack holds the active root-to-node path: at most h + 1 frames. On the 9-node fixture h = 3 and the stack peaks at 4 frames. h is O(log n) only when the tree is balanced; a skewed tree has h = n − 1, giving O(n) worst-case space."],
    ["Level-order auxiliary space", "O(w) queue space, O(n) worst case", "The FIFO queue holds a frontier of nodes bounded by O(w), where w is the widest level width (parts of two consecutive levels can be in the queue at once). On the fixture the queue peaks at 3 nodes; a perfect binary tree has up to about n/2 nodes on its last level."],
  ],
  pitfalls: [
    "Preorder, inorder, and postorder differ only in when the node is emitted relative to its two recursive calls. Emitting on entry is preorder; emitting on return is postorder.",
    "Inorder produces sorted keys only for a binary search tree. On an arbitrary binary tree it has no sorted meaning.",
    "The live Call stack panel lists active ancestors from the root at the left (first cell) to the current call at the right (last cell). The highlighted last cell is the active call.",
    "Level order needs a FIFO queue. Swapping in a stack gives a depth-first order instead of visiting level by level. Switch the playground visualizer to Level order on the same 9-node tree to see the live queue trace.",
    "The stage fixture is fixed at 9 nodes (height 3 in edges, 4 levels) so the stack and queue panels stay readable; the same code runs on larger trees.",
  ],
  practice: [
    {
      kind: "predict-next-frame",
      id: "inorder-successor",
      prompt: "On the fixture binary search tree, inorder visits the left subtree, then the node, then its right subtree. Which key is emitted immediately after 6?",
      options: ["4", "7", "8", "10"],
      answer: 1,
      explain: "6 has a right subtree holding 7. Inorder finishes that right subtree before returning to 8.",
    },
    {
      kind: "order-steps",
      id: "preorder-call-steps",
      prompt: "Order what one preorder recursive call does after it is entered for a node.",
      steps: [
        "Emit the node",
        "Return and pop the call",
        "Recurse into the left subtree",
        "Recurse into the right subtree",
      ],
      answer: [0, 2, 3, 1],
    },
    {
      kind: "fill-blank",
      id: "height-levels",
      prompt: "Using the convention that height counts edges (a leaf has height 0), how many frames does the recursive DFS call stack hold at its deepest point?",
      code: "tree height 3 (in edges) → deepest recursive DFS stack = ___ frames",
      answer: "4",
    },
  ],
  quiz: [
    ["A binary tree has 9 nodes and height 3 in edges (4 levels). How many frames does the recursive DFS call stack hold at its deepest point?", ["3", "4", "8", "9"], 1, "One call is active per node on the longest root-to-leaf path: height 3 edges means 4 nodes and 4 frames."],
    ["A plain (unbalanced) binary search tree with n nodes has height h. What is the worst-case time for one preorder traversal?", ["Θ(log n)", "Θ(1)", "O(h) only", "Θ(n)"], 3, "Every traversal visits each of the n nodes once regardless of the tree's shape."],
    ["Which traversal of a binary search tree emits its keys in nondecreasing order?", ["Preorder", "Inorder", "Postorder", "Level order"], 1, "Inorder emits the left subtree, then the node, then the right subtree, which follows the BST ordering."],
    ["Which traversal uses a FIFO queue rather than a stack?", ["Preorder", "Inorder", "Postorder", "Level order"], 3, "Level order dequeues the oldest waiting node and enqueues its children at the rear."],
    ["A skewed binary tree with n nodes has height n − 1. What is the auxiliary space of recursive DFS on it?", ["O(1)", "O(log n)", "O(n)", "O(n²)"], 2, "The call stack follows one root-to-leaf path of n nodes; O(h) becomes O(n) when h = n − 1."],
  ],
  problems: [
    ["Binary Tree Inorder Traversal", "https://leetcode.com/problems/binary-tree-inorder-traversal/description/", "easy", "inorder with an explicit stack"],
    ["Binary Tree Preorder Traversal", "https://leetcode.com/problems/binary-tree-preorder-traversal/description/", "easy", "preorder with a stack or recursion"],
    ["Binary Tree Level Order Traversal", "https://leetcode.com/problems/binary-tree-level-order-traversal/description/", "medium", "breadth-first with a FIFO queue"],
    ["Validate Binary Search Tree", "https://leetcode.com/problems/validate-binary-search-tree/description/", "medium", "inorder emits sorted keys"],
  ],
  recap: [
    "Preorder, inorder, and postorder are depth-first and use O(h) call-stack space; all traversals take Θ(n) time.",
    "Level order is breadth-first with a FIFO queue using O(w) space.",
    "Inorder on a binary search tree emits keys in nondecreasing order.",
    "O(log n) auxiliary space for DFS holds only when the tree is balanced; a skewed tree costs O(n).",
  ],
});
