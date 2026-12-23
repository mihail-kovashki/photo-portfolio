import type { Metadata } from "next";
import { LooksIndex } from "@/components/looks/LooksIndex";

const title = "Looks · Mihail Kovashki";
const description = "The film simulations, camera recipes and Lightroom presets behind the photos, and how each grew from the last.";

// Not indexed while the texts are drafts
export const metadata: Metadata = {
  title,
  description,
  robots: { index: false },
  alternates: { canonical: "/looks" },
  openGraph: { title, description, type: "website", url: "/looks" },
};

export default function Page() {
  return <LooksIndex />;
}
