import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LookPage } from "@/components/looks/LookPage";
import { looks, findLook, lookPath, lookTitle } from "@/data/catalogue";
import { coverPhoto } from "@/data/photos";

// One page per look: film simulations, camera recipes and Lightroom presets alike.
// Prototype, so not indexed yet.
export const dynamicParams = false;

export function generateStaticParams() {
  return looks.map((l) => ({ look: l.id }));
}

type Params = Promise<{ look: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const look = findLook((await params).look);
  if (!look) notFound();
  const cover = coverPhoto(look.photos);
  const title = lookTitle(look);
  return {
    title,
    description: look.line,
    robots: { index: false },
    alternates: { canonical: lookPath(look.id) },
    openGraph: {
      title,
      description: look.line,
      type: "article",
      url: lookPath(look.id),
      images: cover ? [{ url: cover.displayUrl, width: cover.width, height: cover.height, alt: look.name }] : undefined,
    },
  };
}

export default async function Page({ params }: { params: Params }) {
  const { look } = await params;
  if (!findLook(look)) notFound();
  return <LookPage lookId={look} />;
}
