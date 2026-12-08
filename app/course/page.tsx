import type { Metadata } from "next";
import { Roadmap } from "@/app/_components/course/Roadmap";
import { getModules } from "@/app/_lib/content";

export const metadata: Metadata = {
  title: "Course — DSA Playground",
  description: "The full data structures and algorithms course roadmap, module by module.",
};

export default function CoursePage() {
  const modules = getModules().map(({ id, title, blurb, tags, lessons }) => ({
    id, title, blurb, tags,
    lessons: lessons.map(({ id, minutes }) => ({ id, minutes })),
  }));
  return <Roadmap modules={modules} />;
}
