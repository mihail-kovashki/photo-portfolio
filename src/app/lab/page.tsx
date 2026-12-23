import type { Metadata } from "next";
import Link from "next/link";
import { VARIANTS } from "@/components/lab/variants";
import { lookPath } from "@/data/catalogue";

export const metadata: Metadata = { title: "Looks lab", robots: { index: false } };

const link = "text-zinc-200 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white";

export default function LabIndex() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
      <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Looks lab</h1>
      <p className="mt-4 max-w-xl leading-relaxed text-zinc-400">
        Five front pages for the recipes and presets, on the same data. The arrows at the bottom right of each step
        between them.
      </p>
      <ol className="mt-12 divide-y divide-white/10 border-y border-white/10">
        {VARIANTS.map((v) => (
          <li key={v.id} className="flex gap-5 py-6">
            <span className="w-4 shrink-0 pt-1.5 font-mono text-sm text-zinc-500">{v.letter}</span>
            <div>
              <Link href={`/lab/${v.id}`} className="font-serif text-2xl underline decoration-white/20 underline-offset-4 hover:decoration-white">
                {v.name}
              </Link>
              <p className="mt-2 text-zinc-300">{v.pitch}</p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-500">{v.verdict}</p>
            </div>
          </li>
        ))}
      </ol>
      <h2 className="mt-14 font-serif text-2xl">Shared by all five</h2>
      <ul className="mt-4 grid gap-3 text-zinc-400">
        <li>
          A page per look: <Link href={lookPath("kodak-portra-800-v3")} className={link}>a camera recipe</Link>,{" "}
          <Link href={lookPath("beijing-glaze")} className={link}>a preset</Link>,{" "}
          <Link href={lookPath("classic-chrome")} className={link}>a film simulation</Link>
        </li>
        <li>
          The start of a single photo, in its details:{" "}
          <Link href="/mutianyu-25?photo=mutianyu-25-dscf4002" className={link}>Mutianyu, from Beijing Ridges</Link>
        </li>
      </ul>
    </main>
  );
}
