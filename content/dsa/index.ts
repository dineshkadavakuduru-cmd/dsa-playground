import type { Course } from "@/app/_lib/content/schema";
import { module00Foundations } from "./module-00-foundations";
import { module01Arrays } from "./module-01-arrays";
import { module02LinkedLists } from "./module-02-linked-lists";
import { module03StacksAndQueues } from "./module-03-stacks-and-queues";
import { module04Hashing } from "./module-04-hashing";
import { module05Backtracking } from "./module-05-backtracking";
import { module06Sorting } from "./module-06-sorting";
import { module07Trees } from "./module-07-trees";
import { module08Heaps } from "./module-08-heaps";

export const dsaCourse: Course = {
  id: "dsa",
  version: 1,
  title: "Data Structures and Algorithms",
  description:
    "A visual, hands-on course from first principles to interview patterns — learn by seeing and doing.",
  modules: [module00Foundations, module01Arrays, module02LinkedLists, module03StacksAndQueues, module04Hashing, module05Backtracking, module06Sorting, module07Trees, module08Heaps],
};
