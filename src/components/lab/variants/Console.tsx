"use client";

import { useState } from "react";
import Link from "next/link";
import { looksOf, lookPath, photoCount } from "@/data/catalogue";
import { LookThumb } from "@/components/looks/LookThumb";
import { RecipeDials } from "@/components/looks/RecipeDials";
import { PresetSliders } from "@/components/looks/PresetSliders";

// B. One look at a time: its photo, and the controls that made it. Choosing another look
// turns the same dials (or slides the same sliders) to their new values.

const inCamera = looksOf("recipe").filter((l) => l.photos.length > 0);
const inLightroom = looksOf("preset").filter((l) => l.photos.length > 0);

export function Console() {
  const [look, setLook] = useState(inCamera[0]);
  const [index, setIndex] = useState(0);
  const isRecipe = look.kind === "recipe";
  const group = isRecipe ? inCamera : inLightroom;
  const choose = (l: typeof look) => {
    setLook(l);
    setIndex(0);
  };
  const photo = look.photos[index];

  return (
    <div className="mx-auto max-w-[1500px] px-4 pt-24 pb-24 sm:px-6 sm:pt-28">
      <h1 className="sr-only">Looks</h1>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex rounded-full border border-white/20 p-1 text-sm" role="group" aria-label="Where the look is made">
          {[["In camera", inCamera], ["In Lightroom", inLightroom]].map(([label, list]) => {
            const on = list === group;
            return (
              <button
                key={label as string}
                type="button"
                aria-pressed={on}
                onClick={() => !on && choose((list as typeof inCamera)[0])}
                className={`relative tap rounded-full px-4 py-1 pointer-coarse:py-2 transition-colors ${on ? "bg-white text-zinc-950" : "text-zinc-300 hover:text-white"}`}
              >
                {label as string}
              </button>
            );
          })}
        </div>
        <div className="scrollbar-none -mx-4 flex w-screen gap-2 overflow-x-auto px-4 py-1.5 [mask-image:linear-gradient(to_right,black_calc(100%-4rem),transparent)] sm:mx-0 sm:w-auto sm:flex-wrap sm:px-0 sm:[mask-image:none]" role="group" aria-label="Look">
          {group.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={l === look}
              onClick={() => choose(l)}
              className={`relative tap shrink-0 rounded-full border px-3.5 py-1.5 pointer-coarse:py-2.5 text-sm transition-colors ${
                l === look ? "border-white bg-white text-zinc-950" : "border-white/20 text-zinc-200 hover:border-white/40 hover:text-white"
              }`}
            >
              {l.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className={`flex items-center justify-center lg:h-[68svh] ${photo.aspectRatio > 1 ? "" : "h-[52svh]"}`}>
            <LookThumb key={photo.id} photo={photo} list={look.photos} large className={photo.aspectRatio > 1 ? "w-full" : "h-full"} />
          </div>
          <div className="mt-3 flex justify-center gap-2">
            {look.photos.slice(0, 5).length > 1 &&
              look.photos.slice(0, 5).map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`Show photo ${i + 1}`}
                  aria-pressed={i === index}
                  onClick={() => setIndex(i)}
                  className={`h-14 w-14 rounded-md border-2 bg-cover bg-center transition-colors ${i === index ? "border-white" : "border-transparent opacity-60 hover:opacity-100"}`}
                  style={{ backgroundImage: `url(${p.thumbUrl})` }}
                />
              ))}
          </div>
        </div>

        <div className="min-w-0">
          <p className="font-mono text-xs text-zinc-500">
            {look.film.name} · {photoCount(look.photos.length)}
          </p>
          <h2 className="mt-1 font-serif text-3xl tracking-tight sm:text-5xl">{look.name}</h2>
          <p className="mt-3 max-w-xl leading-relaxed text-zinc-300 lg:min-h-[3.5rem]">{look.line}</p>
          <div className="mt-6">
            {look.recipe && <RecipeDials recipe={look.recipe} compact />}
            {look.preset && <PresetSliders preset={look.preset} full colours={false} />}
          </div>
          <Link
            href={lookPath(look.id)}
            className="relative tap mt-6 inline-flex rounded-full border border-white/20 px-4 py-1.5 pointer-coarse:py-2.5 text-sm text-zinc-200 transition-colors hover:border-white/40 hover:text-white"
          >
            All photos with {look.name}
          </Link>
        </div>
      </div>
    </div>
  );
}
