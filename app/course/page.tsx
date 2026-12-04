import type { Metadata } from "next";
import { Roadmap } from "@/app/_components/course/Roadmap";

export const metadata: Metadata = {
  title: "Course — DSA Playground",
  description: "The full data structures and algorithms course roadmap, module by module.",
};

export default function CoursePage() {
  return <Roadmap />;
}
