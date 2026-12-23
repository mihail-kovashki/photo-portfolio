"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { builtOn, looksOf, lookPath, photoCount, KIND_LABEL, type LookEntry } from "@/data/catalogue";
import { LookThumb } from "@/components/looks/LookThumb";

// C. Film simulations as roots. Each root shows what Fujifilm made of it and what grew
// from it: recipes set in camera, presets made in Lightroom, and photos edited straight.

const roots = looksOf("film")
  .map((film) => ({ film, branches: builtOn(film.film) }))
  .filter(({ film, branches }) => film.photos.length + branches.length > 0)
  .sort((a, b) => b.branches.length - a.branches.length || b.film.photos.length - a.film.photos.length);
const unused = looksOf("film").filter((f) => !roots.some((r) => r.film === f));

function Branch({ look }: { look: LookEntry }) {
  return (
    <li className="relative grid grid-cols-[1fr_auto] items-center gap-4 py-4 pl-7 sm:pl-12">
      <span className="absolute top-1/2 left-0 h-px w-5 bg-white/25 sm:w-9" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-mono text-[11px] text-zinc-500">
          {look.recipe ? (look.recipe.userCustom ? "My recipe" : KIND_LABEL.recipe) : KIND_LABEL[look.kind]} · {photoCount(look.photos.length)}
        </p>
        <h3 className="mt-0.5 font-serif text-xl tracking-tight sm:text-2xl">
          <Link href={lookPath(look.id)} className="underline decoration-white/20 underline-offset-4 hover:decoration-white">{look.name}</Link>
        </h3>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-zinc-400">{look.line}</p>
      </div>
      <div className="flex h-20 gap-1.5 sm:h-28">
        {look.photos.slice(0, 3).map((p, i) => (
          <LookThumb key={p.id} photo={p} list={look.photos} ratio={1} className={`h-full rounded-md ${i > 0 ? "hidden sm:block" : ""}`} />
        ))}
      </div>
    </li>
  );
}

export function Tree() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-24 sm:px-6 sm:pt-36">
      <h1 className="font-serif text-4xl tracking-tight sm:text-6xl">Where the colour comes from</h1>
      <p className="mt-4 max-w-2xl text-base font-light leading-relaxed text-zinc-300 sm:text-lg">
        Most photos here start on one of Fujifilm&apos;s film simulations. Some stop there. Others go on through a
        recipe set in the camera, or a preset of mine in Lightroom.
      </p>
      {roots.map(({ film, branches }) => (
        <section key={film.id} className="mt-16 grid gap-6 border-t border-white/10 pt-10 sm:mt-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="font-serif text-3xl tracking-tight sm:text-5xl">
              <Link href={lookPath(film.id)} className="hover:text-zinc-300">{film.name}</Link>
            </h2>
            <p className="mt-3 max-w-md leading-relaxed text-zinc-300">{film.line}</p>
            <a href={film.film.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-zinc-400 underline decoration-white/30 underline-offset-4 hover:text-white">
              At Fujifilm <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
          <ul className="relative">
            {/* The trunk stops at the last branch's own line */}
            <span className="absolute top-0 bottom-14 left-0 w-px bg-white/25 sm:bottom-[4.5rem]" aria-hidden="true" />
            {branches.map((l) => (
              <Branch key={l.id} look={l} />
            ))}
            {film.photos.length > 0 && <Branch look={{ ...film, name: "Edited by hand", line: `Straight from ${film.name}, with no recipe or preset in between.` }} />}
          </ul>
        </section>
      ))}
      <p className="mt-16 border-t border-white/10 pt-8 text-sm leading-relaxed text-zinc-500">
        On the camera, not used here yet: {unused.map((f) => f.name).join(", ")}.
      </p>
    </div>
  );
}
