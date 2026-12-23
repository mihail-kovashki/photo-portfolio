"use client";

import Link from "next/link";
import { looks, lookPath, photoCount, KIND_LABEL, LIGHTS } from "@/data/catalogue";
import { LookThumb } from "@/components/looks/LookThumb";

// D. Organised by the light the photo was taken in, the way the presets were made.

const groups = LIGHTS.map((light) => ({ light, items: looks.filter((l) => l.lights[0] === light.id && l.photos.length > 0) })).filter((g) => g.items.length > 0);

export function ByLight() {
  return (
    <div className="pt-28 pb-24 sm:pt-36">
      <header className="mx-auto max-w-7xl px-4 sm:px-6">
        <h1 className="font-serif text-4xl tracking-tight sm:text-6xl">What light are you in?</h1>
        <p className="mt-4 max-w-2xl text-base font-light leading-relaxed text-zinc-300 sm:text-lg">
          I pick a look for the light, not for the camera. Start from yours.
        </p>
        <nav aria-label="Light" className="mt-6 flex flex-wrap gap-2">
          {groups.map(({ light, items }) => (
            <a key={light.id} href={`#${light.id}`} className="relative tap inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 pointer-coarse:py-2.5 text-sm text-zinc-200 transition-colors hover:border-white/40 hover:text-white">
              {light.name} <span className="font-mono text-xs text-zinc-500">{items.length}</span>
            </a>
          ))}
        </nav>
      </header>
      {groups.map(({ light, items }) => {
        const lead = items[0].photos.find((p) => p.aspectRatio > 1.3) ?? items[0].photos[0];
        return (
          <section key={light.id} id={light.id} className="mt-16 scroll-mt-20 sm:mt-28">
            <div className="mx-auto max-w-[1700px] sm:px-6">
              <LookThumb photo={lead} list={items[0].photos} large ratio={2.1} className="w-full rounded-none sm:rounded-xl" />
            </div>
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <h2 className="mt-6 font-serif text-3xl tracking-tight sm:text-5xl">{light.name}</h2>
              <p className="mt-2 text-zinc-400">{light.line}</p>
              <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((l) => {
                  const cover = l.photos.find((p) => p !== lead) ?? l.photos[0];
                  return (
                    <li key={l.id}>
                      {cover !== lead && <LookThumb photo={cover} list={l.photos} ratio={1.25} className="mb-4 w-full" />}
                      <h3 className="font-serif text-2xl tracking-tight">
                        <Link href={lookPath(l.id)} className="underline decoration-white/20 underline-offset-4 hover:decoration-white">{l.name}</Link>
                      </h3>
                      <p className="mt-1 font-mono text-[11px] text-zinc-500">
                        {KIND_LABEL[l.kind]} · {photoCount(l.photos.length)}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-300">{l.line}</p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        );
      })}
    </div>
  );
}
