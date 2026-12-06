import type { Course } from "@/app/_lib/content/schema";
import { module00Foundations } from "./module-00-foundations";
import { module01Arrays } from "./module-01-arrays";
import { module02LinkedLists } from "./module-02-linked-lists";
import { module03StacksAndQueues } from "./module-03-stacks-and-queues";

export const dsaCourse: Course = {
  id: "dsa",
  version: 1,
  title: "Data Structures and Algorithms",
  description:
    "A visual, hands-on course from first principles to interview patterns — learn by seeing and doing.",
  modules: [module00Foundations, module01Arrays, module02LinkedLists, module03StacksAndQueues],
};
