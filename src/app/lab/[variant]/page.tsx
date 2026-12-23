import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LabChrome } from "@/components/lab/LabChrome";
import { VARIANTS } from "@/components/lab/variants";
import { Shelf } from "@/components/lab/variants/Shelf";
import { Console } from "@/components/lab/variants/Console";
import { Tree } from "@/components/lab/variants/Tree";
import { ByLight } from "@/components/lab/variants/ByLight";
import { SameFrames } from "@/components/lab/variants/SameFrames";

const COMPONENTS: Record<string, () => React.ReactNode> = {
  shelf: Shelf,
  console: Console,
  tree: Tree,
  light: ByLight,
  "same-frame": SameFrames,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return VARIANTS.map((v) => ({ variant: v.id }));
}

type Params = Promise<{ variant: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { variant } = await params;
  const info = VARIANTS.find((v) => v.id === variant);
  return { title: `${info?.letter ?? ""} ${info?.name ?? "Lab"} · Looks lab`, robots: { index: false } };
}

export default async function LabVariant({ params }: { params: Params }) {
  const { variant } = await params;
  const Component = COMPONENTS[variant];
  if (!Component) notFound();
  return (
    <LabChrome variant={variant}>
      <Component />
    </LabChrome>
  );
}
