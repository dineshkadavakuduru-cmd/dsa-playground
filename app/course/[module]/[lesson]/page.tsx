import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonView } from "@/app/_components/course/LessonView";
import { getAdjacentLessons, getLesson, getModule, getOrderedLessons } from "@/app/_lib/content";

type LessonPageProps = {
  params: Promise<{ module: string; lesson: string }>;
};

export function generateStaticParams() {
  return getOrderedLessons().map(({ module, lesson }) => ({ module: module.id, lesson: lesson.id }));
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  const { module: moduleId, lesson: lessonId } = await params;
  const lesson = getLesson(moduleId, lessonId);
  return {
    title: lesson ? `${lesson.title} — DSA Playground` : "Lesson — DSA Playground",
    description: lesson?.hook,
  };
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { module: moduleId, lesson: lessonId } = await params;
  const lesson = getLesson(moduleId, lessonId);
  const mod = getModule(moduleId);
  if (!lesson || !mod) notFound();
  const { prev, next } = getAdjacentLessons(moduleId, lessonId);
  return <LessonView lesson={lesson} module={mod} prev={prev} next={next} />;
}
