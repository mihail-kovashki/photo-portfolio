"use client";

import Link from "next/link";
import { framesOf, isUsed, roots, versionSrc, looksOf, lookPath, photoCount, KIND_LABEL, type LookEntry } from "@/data/catalogue";
import type { Photo } from "@/data/photos";
import { LooksFrame } from "./LooksFrame";
import { LookThumb } from "./LookThumb";
import { PillRow } from "./PillRow";

// The looks as a family tree: Fujifilm's film simulations are the roots, and what grew
// from each hangs off it, recipes set in camera and presets made in Lightroom alike. The
// most used branch of each root gets the room, so photos carry the page and not the names.

/** Photos started on a film simulation alone: a branch too, with the film's own page. */
const fromScratch = (film: LookEntry): LookEntry => ({
  ...film,
  name: "Edited from scratch",
  line: `Started on ${film.name} and worked out photo by photo, with no recipe or preset.`,
});

/** Named looks first, however many photos were edited without one. */
const FEW = 5;
const isMinor = ({ grown, total }: (typeof roots)[number]) => grown.length === 0 && total <= FEW;
const minor = roots.filter(isMinor);
const tree = roots.filter((r) => !isMinor(r)).map(({ film, grown, total }) => ({
  film,
  total,
  branches: film.photos.length > 0 ? [...grown, fromScratch(film)] : grown,
}));
const unusedFilms = looksOf("film").filter((f) => !roots.some((r) => r.film === f));
const unusedLooks = [...looksOf("recipe"), ...looksOf("preset")].filter((l) => !isUsed(l));

const nameLink = "underline decoration-white/20 underline-offset-4 hover:decoration-white";

/** One large frame and two beside it: wide ones first, since upright photos would be cut in
    half here. `spread` takes them from different places, where no covers were picked by hand. */
function LeadPhotos({ list, spread }: { list: Photo[]; spread: boolean }) {
  const wide = [...list.filter((p) => p.aspectRatio > 1), ...list.filter((p) => p.aspectRatio <= 1)];
  const onePerPlace = !spread ? wide : wide.filter((p, i) => wide.findIndex((q) => q.place === p.place) === i);
  const three = [...onePerPlace, ...wide.filter((p) => !onePerPlace.includes(p))].slice(0, 3);
  if (three.length < 3)
    return (
      <div className="mt-5 grid grid-cols-2 gap-1.5 sm:gap-2">
        {three.map((p) => (
          <LookThumb key={p.id} photo={p} list={list} ratio={1.5} large className="w-full" />
        ))}
      </div>
    );
  return (
    <div className="mt-5 grid grid-cols-[2fr_1fr] gap-1.5 sm:gap-2">
      <LookThumb photo={three[0]} list={list} ratio={1.5} large className="row-span-2 w-full" />
      <LookThumb photo={three[1]} list={list} ratio={1.5} className="h-full w-full" />
      <LookThumb photo={three[2]} list={list} ratio={1.5} className="h-full w-full" />
    </div>
  );
}

function Branch({ look, lead, last }: { look: LookEntry; lead: boolean; last: boolean }) {
  const kind = look.kind === "film" ? "" : look.recipe?.userCustom ? "My recipe · " : `${KIND_LABEL[look.kind]} · `;
  const tests = look.photos.length === 0 ? framesOf(look) : [];
  return (
    <li className={`relative pl-7 sm:pl-12 ${lead ? "pb-8" : "py-5"}`}>
      {/* The trunk runs past every branch and stops at the last one */}
      <span className={`absolute left-0 top-0 w-px bg-white/25 ${last ? (lead ? "h-8" : "h-[3.25rem]") : "h-full"}`} aria-hidden="true" />
      <span className={`absolute left-0 h-px w-5 bg-white/25 sm:w-9 ${lead ? "top-8" : "top-[3.25rem]"}`} aria-hidden="true" />
      <div className={lead ? "" : "grid grid-cols-[1fr_auto] items-start gap-4"}>
        <div className="min-w-0">
          <p className="font-mono text-[11px] text-zinc-400">{kind}{tests.length > 0 ? "Test frames only" : photoCount(look.photos.length)}</p>
          <h3 className={`mt-0.5 font-serif tracking-tight ${lead ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"}`}>
            <Link href={lookPath(look.id)} className={`relative tap ${nameLink}`}>{look.name}</Link>
          </h3>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-zinc-400">{look.line}</p>
        </div>
        {!lead && (
          <div className="flex h-24 gap-1.5 sm:h-28">
            {look.photos.slice(0, 3).map((p, i) => (
              <LookThumb key={p.id} photo={p} list={look.photos} ratio={1} className={`h-full rounded-md ${i > 0 ? "hidden sm:block" : ""}`} />
            ))}
            {tests.slice(0, 3).map((f, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={f.id} src={versionSrc(f, look.id)} alt={`${f.name}, with ${look.name}`} className={`aspect-square h-full rounded-md object-cover ${i > 0 ? "hidden sm:block" : ""}`} />
            ))}
          </div>
        )}
      </div>
      {lead && <LeadPhotos list={look.photos} spread={look.kind === "film"} />}
    </li>
  );
}

export function LooksIndex() {
  return (
    <LooksFrame>
      <div className="mx-auto max-w-7xl px-4 pt-28 pb-20 sm:px-6 sm:pt-36">
        <h1 className="font-serif text-4xl tracking-tight sm:text-6xl">Where the colour comes from</h1>
        <p className="mt-4 max-w-2xl text-base font-light leading-relaxed text-zinc-300 sm:text-lg">
          Most photos here start on one of Fujifilm&apos;s film simulations. Some stop there. Others go on through a
          recipe set in the camera, or a preset of mine in Lightroom.
        </p>
        <PillRow label="Film simulations" className="mt-6">
          {tree.map(({ film, total }) => (
            <a
              key={film.id}
              href={`#${film.id}`}
              className="relative tap flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/20 px-3.5 py-1.5 pointer-coarse:py-2.5 text-sm text-zinc-200 transition-colors hover:border-white/40 hover:text-white"
            >
              {film.name}
              <span className="font-mono text-[11px] text-zinc-400">{total}</span>
            </a>
          ))}
        </PillRow>

        {tree.map(({ film, branches }) => (
          <section
            key={film.id}
            id={film.id}
            className="mt-14 grid scroll-mt-16 gap-8 border-t border-white/10 pt-10 sm:mt-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12"
          >
            <div className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="font-serif text-3xl tracking-tight sm:text-5xl">
                <Link href={lookPath(film.id)} className={`${nameLink} sm:underline-offset-8`}>{film.name}</Link>
              </h2>
              <p className="mt-4 max-w-md leading-relaxed text-zinc-300">{film.line}</p>
            </div>
            <ul>
              {branches.map((l, i) => (
                <Branch key={l.id} look={l} lead={i === 0} last={i === branches.length - 1} />
              ))}
            </ul>
          </section>
        ))}

        <div className="mt-16 space-y-2 border-t border-white/10 pt-8 text-sm leading-relaxed text-zinc-400">
          {minor.length > 0 && (
            <p>
              Also used, on a few photos:{" "}
              {minor.map(({ film, total }, i) => (
                <span key={film.id}>
                  {i > 0 && ", "}
                  <Link href={lookPath(film.id)} className="text-zinc-300 underline decoration-white/30 underline-offset-4 hover:text-white">{film.name}</Link> ({total})
                </span>
              ))}
              .
            </p>
          )}
          <p>On the camera, not used here yet: {unusedFilms.map((f) => f.name).join(", ")}.</p>
          {unusedLooks.length > 0 && (
            <p>
              Made, but without a photo here yet:{" "}
              {unusedLooks.map((l, i) => (
                <span key={l.id}>
                  {i > 0 && ", "}
                  <Link href={lookPath(l.id)} className="text-zinc-300 underline decoration-white/30 underline-offset-4 hover:text-white">{l.name}</Link>
                </span>
              ))}
              .
            </p>
          )}
        </div>
      </div>
    </LooksFrame>
  );
}
