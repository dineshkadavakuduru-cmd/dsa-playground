import type { Course } from "@/app/_lib/content/schema";
import { module00Foundations } from "./module-00-foundations";

export const dsaCourse: Course = {
  id: "dsa",
  version: 1,
  title: "Data Structures and Algorithms",
  description:
    "A visual, hands-on course from first principles to interview patterns — learn by seeing and doing.",
  modules: [module00Foundations],
};
