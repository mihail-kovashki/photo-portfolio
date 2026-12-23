"use client";

import { useState } from "react";
import { versionName, versionSrc, type SameFrame } from "@/data/catalogue";

// One frame, two looks, a divider between them. The divider is a native range input laid
// over the photo, so it drags, taps and answers to the arrow keys without extra code.

export function SameFrameViewer({ frame, look }: { frame: SameFrame; look?: string }) {
  const [left, setLeft] = useState(frame.versions[0]);
  const [right, setRight] = useState(look && look !== frame.versions[0] ? look : frame.versions[frame.versions.length - 1]);
  const [split, setSplit] = useState(50);

  const pills = (side: "left" | "right") => {
    const value = side === "left" ? left : right;
    const other = side === "left" ? right : left;
    return (
      <div className={`hidden flex-wrap gap-2 sm:flex ${side === "right" ? "justify-end" : ""}`} role="group" aria-label={`Look on the ${side}`}>
        {frame.versions.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={v === value}
            disabled={v === other}
            onClick={() => (side === "left" ? setLeft(v) : setRight(v))}
            className={`relative tap rounded-full border px-3.5 py-1.5 pointer-coarse:py-2.5 text-sm transition-colors ${
              v === value
                ? "border-white bg-white text-zinc-950"
                : v === other
                  ? "border-white/10 text-zinc-600"
                  : "border-white/20 text-zinc-200 hover:border-white/40 hover:text-white"
            }`}
          >
            {versionName(v)}
          </button>
        ))}
      </div>
    );
  };

  // On a phone two rows of pills don't say which side is which; a select over each half does
  const picker = (side: "left" | "right") => (
    <label className="block text-xs text-zinc-400 sm:hidden">
      {side === "left" ? "Left" : "Right"}
      <select
        value={side === "left" ? left : right}
        onChange={(e) => (side === "left" ? setLeft(e.target.value) : setRight(e.target.value))}
        className="mt-1 block h-11 w-full rounded-lg border border-white/20 bg-[#121215] px-3 text-base text-zinc-100"
      >
        {frame.versions.map((v) => (
          <option key={v} value={v} disabled={v === (side === "left" ? right : left)}>
            {versionName(v)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <figure className="mx-auto" style={{ maxWidth: `min(100%, calc(68svh * ${frame.aspectRatio}))` }}>
      <figcaption className="mb-4 grid grid-cols-2 gap-3">
        {picker("left")}
        {picker("right")}
        {pills("left")}
        {pills("right")}
      </figcaption>
      <div
        className="relative overflow-hidden rounded-xl bg-zinc-900 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white/70"
        style={{ aspectRatio: frame.aspectRatio }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={versionSrc(frame, right)} alt={`${frame.name}, ${versionName(right)}`} className="absolute inset-0 h-full w-full object-cover" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={versionSrc(frame, left)}
          alt={`${frame.name}, ${versionName(left)}`}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        />
        <span className="pointer-events-none absolute inset-y-0 w-px bg-white/80" style={{ left: `${split}%` }}>
          <span className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/45 text-white backdrop-blur-md" aria-hidden="true">
            ‹ ›
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label={`Compare ${versionName(left)} with ${versionName(right)}`}
          className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
    </figure>
  );
}
