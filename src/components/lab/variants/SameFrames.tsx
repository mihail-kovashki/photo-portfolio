"use client";

import { useState } from "react";
import Link from "next/link";
import { findLook, lookPath, versionSrc, SAME_FRAMES } from "@/data/catalogue";
import { SameFrameViewer } from "@/components/looks/SameFrameViewer";

// E. The same frame through different looks, straight from the preset with nothing adjusted.

export function SameFrames() {
  const [frame, setFrame] = useState(SAME_FRAMES[0]);
  const used = frame.versions.map(findLook).filter((l) => l !== undefined);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-24 sm:px-6 sm:pt-32">
      <h1 className="font-serif text-4xl tracking-tight sm:text-6xl">Same frame, different look</h1>
      <p className="mt-3 mb-8 max-w-2xl text-base font-light leading-relaxed text-zinc-300 sm:text-lg">
        Drag across the photo. A preset is shown as it lands, with nothing adjusted after; the camera JPEG is what the X-T5 made of the same shot.
      </p>
      <SameFrameViewer key={frame.id} frame={frame} />
      <div className="mt-10 grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3" role="group" aria-label="Frame">
        {SAME_FRAMES.map((f) => (
          <button key={f.id} type="button" aria-pressed={f === frame} onClick={() => setFrame(f)} className="group text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={versionSrc(f, f.versions[0])}
              alt=""
              className={`aspect-[3/2] w-full rounded-md border-2 object-cover transition-opacity ${f === frame ? "border-white" : "border-transparent opacity-60 group-hover:opacity-100"}`}
            />
            <span className={`mt-1.5 block text-xs leading-snug ${f === frame ? "text-white" : "text-zinc-400"}`}>{f.name}</span>
          </button>
        ))}
      </div>
      <ul className="mt-14 grid gap-8 border-t border-white/10 pt-10 sm:grid-cols-2 lg:grid-cols-3">
        {used.map((l) => (
          <li key={l.id}>
            <h2 className="font-serif text-2xl tracking-tight">
              <Link href={lookPath(l.id)} className="underline decoration-white/20 underline-offset-4 hover:decoration-white">{l.name}</Link>
            </h2>
            <p className="mt-1 font-mono text-[11px] text-zinc-500">Built on {l.film.name}</p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">{l.line}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
