"use client";

import Link from "next/link";
import { looksOf, lookPath, photoCount, type LookEntry } from "@/data/catalogue";
import { LookThumb } from "@/components/looks/LookThumb";

// A. Every look as a strip of its own photos, at one height, in their own proportions.

const SECTIONS: { kind: LookEntry["kind"]; title: string; text: string }[] = [
  { kind: "recipe", title: "Set in the camera", text: "Dialled in before the shot. These photos are the camera's own JPEGs, untouched." },
  { kind: "preset", title: "Started in Lightroom", text: "Presets I made for a trip and its light. Each photo begins from one, then gets its own adjustments." },
  { kind: "film", title: "Straight from Fujifilm", text: "The film simulations everything else is built on. These photos were edited by hand from there." },
];

function Row({ look }: { look: LookEntry }) {
  return (
    <li className="py-8 sm:py-10">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h3 className="font-serif text-2xl tracking-tight sm:text-3xl">
          <Link href={lookPath(look.id)} className="underline decoration-white/20 underline-offset-[6px] hover:decoration-white">
            {look.name}
          </Link>
        </h3>
        <span className="font-mono text-xs text-zinc-500">
          {[look.kind === "film" ? "" : look.film.name, photoCount(look.photos.length)].filter(Boolean).join(" · ")}
        </span>
      </div>
      <p className="mt-2 max-w-2xl leading-relaxed text-zinc-400">{look.line}</p>
      <div className="scrollbar-none mt-5 flex h-44 gap-2 overflow-x-auto pr-16 [mask-image:linear-gradient(to_right,black_calc(100%-5rem),transparent)] sm:h-64 sm:gap-3">
        {look.photos.slice(0, 8).map((p) => (
          <LookThumb key={p.id} photo={p} list={look.photos} className="h-full" />
        ))}
      </div>
    </li>
  );
}

export function Shelf() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-24 sm:px-6 sm:pt-36">
      <h1 className="font-serif text-4xl tracking-tight sm:text-6xl">Looks</h1>
      <p className="mt-4 max-w-2xl text-base font-light leading-relaxed text-zinc-300 sm:text-lg">
        How the colour in these photos comes about: recipes set in the camera, presets in Lightroom, and the Fujifilm
        film simulations under both.
      </p>
      {SECTIONS.map(({ kind, title, text }) => {
        const all = looksOf(kind);
        const shown = all.filter((l) => l.photos.length > 0);
        const waiting = kind === "film" ? [] : all.filter((l) => l.photos.length === 0);
        return (
          <section key={kind} className="mt-16 sm:mt-24">
            <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">{title}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-500">{text}</p>
            <ul className="mt-4 divide-y divide-white/10 border-t border-white/10">
              {shown.map((l) => (
                <Row key={l.id} look={l} />
              ))}
            </ul>
            {waiting.length > 0 && (
              <p className="border-t border-white/10 pt-5 text-sm text-zinc-500">
                Made, with no photos here yet:{" "}
                {waiting.map((l, i) => (
                  <span key={l.id}>
                    {i > 0 && ", "}
                    <Link href={lookPath(l.id)} className="text-zinc-300 underline decoration-white/30 underline-offset-4 hover:text-white">{l.name}</Link>
                  </span>
                ))}
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
