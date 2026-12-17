import type { Module } from "@/app/_lib/content/schema";
import { heapExtractMinLesson } from "./heap-lessons";

const moduleId = "heaps-and-priority-queues";

export const module08Heaps: Module = {
  id: moduleId,
  index: 8,
  title: "Heaps and priority queues",
  blurb: "Keep the next-most-important item at the root, then use heaps for scheduling, top-K, and running medians.",
  tags: ["heaps", "priority-queues", "top-k"],
  lessons: [heapExtractMinLesson],
};
