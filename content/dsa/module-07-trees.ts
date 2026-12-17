import type { Module } from "@/app/_lib/content/schema";
import { treeTraversalsLesson } from "./tree-lessons";

const moduleId = "trees";

export const module07Trees: Module = {
  id: moduleId,
  index: 7,
  title: "Trees",
  blurb: "Traverse branching structures, keep search trees balanced with rotations, and index words by prefix.",
  tags: ["trees", "bst", "avl", "trie"],
  lessons: [treeTraversalsLesson],
};
