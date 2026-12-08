import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuleOverview } from "@/app/_components/course/ModuleOverview";
import { getModule, getModules } from "@/app/_lib/content";

type ModulePageProps = {
  params: Promise<{ module: string }>;
};

export function generateStaticParams() {
  return getModules().map((module) => ({ module: module.id }));
}

export async function generateMetadata({ params }: ModulePageProps): Promise<Metadata> {
  const { module: moduleId } = await params;
  const mod = getModule(moduleId);
  return {
    title: mod ? `${mod.title} — DSA Playground` : "Module — DSA Playground",
    description: mod?.blurb,
  };
}

export default async function ModulePage({ params }: ModulePageProps) {
  const { module: moduleId } = await params;
  const mod = getModule(moduleId);
  if (!mod) notFound();
  return <ModuleOverview module={mod} />;
}
