"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { PhotoGrid } from "@/components/PhotoGrid";
import { LooksFrame, useOpenPhoto } from "./LooksFrame";
import { CopySettings } from "./CopySettings";
import { LookThumb } from "./LookThumb";
import { PillRow } from "./PillRow";
import { RecipeDials } from "./RecipeDials";
import { PresetSliders } from "./PresetSliders";
import { SameFrameViewer } from "./SameFrameViewer";
import { photosInSeries, findPlaceItem, placeContext, type Photo, type ResolvedChapter } from "@/data/photos";
import {
  builtOn,
  changesOf,
  findLook,
  framesOf,
  isUsed,
  looksOf,
  lookPath,
  lookTitle,
  roots,
  photoCount,
  versionSrc,
  KIND_LABEL,
  type LookEntry,
} from "@/data/catalogue";

// A look's page, whichever kind it is. The top is a console: a photo beside the controls
// that made it, with the other looks of its kind above. Choosing one swaps the page in
// place (the URL follows), so the same dials turn, or the same sliders slide, to the new
// values. Under the photo: the same frame through its neighbours, where there are renders.
// Below: every photo made with it, by place.

const STAGE_PHOTOS = 6;

interface StagePhoto {
  photo: Photo;
  /** On a film simulation's page: the look built on it that this photo shows. */
  via?: LookEntry;
}

/**
 * A film simulation is shown by itself first: its least edited photos, from different places
 * where it can, so its own colour is what you judge. Then one photo from each look built on it.
 */
function stageOf(look: LookEntry): StagePhoto[] {
  if (look.kind !== "film") return look.photos.slice(0, STAGE_PHOTOS).map((photo) => ({ photo }));
  // A grey subject says little about a colour simulation, however untouched the photo
  const isGrey = (p: Photo) => (look.id !== "acros" && p.tags?.includes("black-and-white") ? 1 : 0);
  const lightest = [...look.photos].sort((a, b) => isGrey(a) - isGrey(b) || changesOf(a).length - changesOf(b).length);
  const spread = lightest.filter((p, i) => lightest.findIndex((q) => q.place === p.place) === i);
  const own = [...spread, ...lightest.filter((p) => !spread.includes(p))].map((photo) => ({ photo }));
  const grown = builtOn(look.film).filter((l) => l.photos.length > 0).map((via) => ({ photo: via.photos[0], via }));
  const ownShown = Math.max(STAGE_PHOTOS / 2, STAGE_PHOTOS - grown.length);
  return [...own.slice(0, ownShown), ...grown].slice(0, STAGE_PHOTOS);
}

/** "no settings changed", "only Vibrance and Saturation changed", "7 settings changed". */
function changed(photo: Photo): string {
  const changes = changesOf(photo).map((c) => c.replace(/:.*/, ""));
  if (changes.length === 0) return "no settings changed";
  if (changes.length > 3) return `${changes.length} settings changed`;
  return `only ${new Intl.ListFormat("en").format(changes)} changed`;
}

/** The look's photos as one chapter per place, places in the order they were shot. */
function chaptersOf(look: LookEntry): ResolvedChapter[] {
  const list = new Set(look.photos);
  return [...new Set(look.photos.map((p) => p.place ?? ""))]
    .filter(Boolean)
    .map((id) => {
      const place = findPlaceItem(id);
      return {
        chapter: { id, name: place?.place ?? id, text: placeContext(id), photos: photosInSeries(id).filter((p) => list.has(p)) },
        startDate: place?.startDate ?? "",
      };
    })
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map(({ chapter }) => chapter);
}

const textLink = "text-zinc-200 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white";
const pill = (on: boolean) =>
  `relative tap shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 pointer-coarse:py-2.5 text-sm transition-colors ${
    on ? "border-white bg-white text-zinc-950" : "border-white/20 text-zinc-200 hover:border-white/40 hover:text-white"
  }`;

function Trail({ look }: { look: LookEntry }) {
  const slash = <span className="mx-2 text-zinc-600">/</span>;
  return (
    <nav aria-label="Where this look sits" className="truncate text-sm text-zinc-400">
      <Link href="/looks" className={`relative tap ${textLink}`}>Looks</Link>
      {slash}
      {look.kind === "film" ? (
        <span className="text-zinc-300">{look.name}</span>
      ) : (
        <>
          <Link href={lookPath(look.film.id)} className={`relative tap ${textLink}`}>{look.film.name}</Link>
          {slash}
          <span className="text-zinc-300">{look.name}</span>
        </>
      )}
    </nav>
  );
}

/** The other looks of the same kind. Links, so they open in a tab; a plain click stays on the page. */
function Switcher({ look }: { look: LookEntry }) {
  const used = look.kind === "film" ? roots.map((r) => r.film) : looksOf(look.kind).filter(isUsed);
  const looks = used.includes(look) ? used : [...used, look];

  return (
    <PillRow label={`Other looks of this kind: ${KIND_LABEL[look.kind]}`} active={look.id} className="mt-3">
      {looks.map((l) => (
        <a
          key={l.id}
          href={lookPath(l.id)}
          aria-current={l === look ? "page" : undefined}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            if (l !== look) window.history.pushState(null, "", lookPath(l.id));
          }}
          className={pill(l === look)}
        >
          {l.name}
        </a>
      ))}
    </PillRow>
  );
}

function Stage({ look, stage }: { look: LookEntry; stage: StagePhoto[] }) {
  const [picked, setPicked] = useState({ look: look.id, index: 0 });
  const index = picked.look === look.id ? picked.index : 0;
  const { photo, via } = stage[index];
  const list = via ? via.photos : look.photos;
  return (
    <div className={`@container order-1 min-w-0 ${framesOf(look).length > 0 ? "" : "lg:sticky lg:top-20"}`}>
      {/* From lg the box keeps one height, so the row below stays put as photos change */}
      <div className="flex justify-center [--stage:72svh] lg:h-[70cqw] lg:items-center lg:[--stage:70cqw]">
        <LookThumb key={photo.id} photo={photo} list={list} large style={{ width: `min(100%, calc(var(--stage) * ${photo.aspectRatio}))` }} />
      </div>
      {look.kind === "film" && (
        <p className="mt-3 text-center text-sm text-zinc-400">
          {via ? <>With <Link href={lookPath(via.id)} className={textLink}>{via.name}</Link></> : `${look.name}, ${changed(photo)}`}
        </p>
      )}
      {stage.length > 1 && (
        <div className="mt-3 flex justify-center gap-2" role="group" aria-label="Photo">
          {stage.map(({ photo: p, via: v }, i) => (
            <button
              key={p.id}
              type="button"
              aria-label={`Show photo ${i + 1} of ${stage.length}: ${p.title || p.placeName}${v ? `, with ${v.name}` : ""}`}
              aria-pressed={i === index}
              onClick={() => setPicked({ look: look.id, index: i })}
              className={`aspect-square w-12 rounded-md border-2 bg-cover bg-center transition-[border-color,opacity] sm:w-14 ${i === index ? "border-white" : "border-transparent opacity-60 hover:opacity-100"}`}
              style={{ backgroundImage: `url(${p.thumbUrl})` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** What's built on a film simulation, drawn as its branch of the tree. */
function Grown({ film }: { film: LookEntry }) {
  const grown = builtOn(film.film).filter(isUsed);
  if (grown.length === 0) return null;
  return (
    <section>
      <h2 className="text-sm text-zinc-400">Built on it</h2>
      <ul className="mt-2">
        {grown.map((l, i) => (
          <li key={l.id} className="relative pl-8">
            <span className={`absolute left-0 top-0 w-px bg-white/25 ${i === grown.length - 1 ? "h-1/2" : "h-full"}`} aria-hidden="true" />
            <span className="absolute left-0 top-1/2 h-px w-5 bg-white/25" aria-hidden="true" />
            <Link href={lookPath(l.id)} className="group flex min-h-11 items-center justify-between gap-4 py-1.5">
              <span className="font-serif text-lg text-zinc-100 underline decoration-white/20 underline-offset-4 group-hover:decoration-white">{l.name}</span>
              <span className="shrink-0 font-mono text-[11px] text-zinc-400">{KIND_LABEL[l.kind]} · {l.photos.length}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Comparison({ look }: { look: LookEntry }) {
  const frames = framesOf(look);
  const [picked, setPicked] = useState(frames[0]);
  const frame = frames.includes(picked) ? picked : frames[0];
  const hasCamera = frame.versions.includes("camera");
  return (
    <section className="order-3 min-w-0">
      <h2 className="font-serif text-2xl tracking-tight text-zinc-100">The same frame, another look</h2>
      <p className="mt-1.5 mb-5 text-sm leading-relaxed text-zinc-400">
        Drag across the photo. Each preset is shown as it lands, with nothing adjusted after
        {hasCamera ? "; the camera JPEG is what the X-T5 made of the same shot." : "."}
      </p>
      <SameFrameViewer key={`${look.id}-${frame.id}`} frame={frame} look={look.id} />
      {frames.length > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-2" role="group" aria-label="Frame">
          {frames.map((f) => (
            <button key={f.id} type="button" aria-pressed={f === frame} onClick={() => setPicked(f)} className="group text-left">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={versionSrc(f, look.id)}
                alt=""
                className={`aspect-[3/2] w-full rounded-md border-2 object-cover transition-opacity ${f === frame ? "border-white" : "border-transparent opacity-60 group-hover:opacity-100"}`}
              />
              <span className={`mt-1.5 block text-[11px] leading-snug sm:text-xs ${f === frame ? "text-white" : "text-zinc-400"}`}>{f.name}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function Photos({ look, chapters, list }: { look: LookEntry; chapters: ResolvedChapter[]; list: Photo[] }) {
  const openPhoto = useOpenPhoto();
  return (
    <section id="photos" className="scroll-mt-16 border-t border-white/10 pt-10 sm:pt-14">
      <h2 className="mx-auto mb-8 max-w-7xl px-4 font-serif text-2xl tracking-tight text-zinc-100 sm:mb-10 sm:px-6 sm:text-4xl">
        {look.kind === "film" ? `Edited from scratch on ${look.name}` : `Photos with ${look.name}`}
      </h2>
      <PhotoGrid key={look.id} photos={list} chapters={chapters} onOpenPhoto={(p) => openPhoto(p, list)} layoutMode="masonry" />
    </section>
  );
}

export function LookPage({ lookId }: { lookId: string }) {
  // The switcher changes the URL without a page load, so the URL says which look it is
  const pathname = usePathname();
  const look = (pathname.startsWith("/looks/") ? findLook(pathname.slice("/looks/".length)) : undefined) ?? findLook(lookId)!;
  const stage = useMemo(() => stageOf(look), [look]);
  const hasFrames = framesOf(look).length > 0;
  const hasPictures = stage.length > 0 || hasFrames;
  const chapters = useMemo(() => chaptersOf(look), [look]);
  const list = useMemo(() => chapters.flatMap((c) => c.photos), [chapters]);

  useEffect(() => {
    document.title = lookTitle(look);
  }, [look]);

  const credit =
    look.kind === "film"
      ? { url: look.film.url, text: `${look.name} at Fujifilm` }
      : look.recipe?.sourceUrl
        ? { url: look.recipe.sourceUrl, text: `${look.recipe.variation ? "Original recipe at" : "Recipe from"} ${look.recipe.source}` }
        : undefined;

  return (
    <LooksFrame browse={list}>
      <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 sm:pt-28 sm:pb-24">
        {/* Choosing another look changes the page without loading one, so say so */}
        <p role="status" className="sr-only">{look.name}, {KIND_LABEL[look.kind].toLowerCase()}</p>
        <Trail look={look} />
        <Switcher look={look} />

        {/* Two columns from lg: photos on the left, words and settings on the right. On a phone
            the columns dissolve, so the comparison comes before the settings */}
        <div className={`mt-5 grid gap-8 sm:mt-7 lg:gap-12 ${hasPictures ? "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]" : ""}`}>
          {hasPictures && (
            <div className="contents lg:block lg:min-w-0 lg:space-y-12">
              {stage.length > 0 && <Stage look={look} stage={stage} />}
              {hasFrames && <Comparison look={look} />}
            </div>
          )}

          <div className="contents lg:block lg:min-w-0">
            <div className="order-2 min-w-0">
              <p className="font-mono text-xs text-zinc-400">
                {look.recipe?.userCustom ? "My recipe" : KIND_LABEL[look.kind]}
                {look.kind === "film" && look.film.since && ` · first seen ${look.film.since}`}
              </p>
              <h1 className="mt-1 font-serif text-4xl tracking-tight text-white sm:text-5xl">{look.name}</h1>
              <p className="mt-3 max-w-xl leading-relaxed text-zinc-300 lg:min-h-[3.25rem]">{look.line}</p>
              {look.recipe?.variation && <p className="mt-2 text-sm text-zinc-400">My variation: {look.recipe.variation}.</p>}
              <p className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                {(look.recipe || look.preset) && <CopySettings look={look} />}
                {list.length > 0 && (
                  <a href="#photos" className={`relative tap inline-flex items-center gap-1 ${textLink}`}>
                    {look.kind === "film" ? `${photoCount(list.length)} edited from scratch` : list.length === 1 ? "The one photo" : list.length === 2 ? "Both photos" : `All ${list.length} photos`}
                    <ArrowDown className="h-3.5 w-3.5" />
                  </a>
                )}
                {credit && (
                  <a href={credit.url} target="_blank" rel="noopener noreferrer" className={`relative tap inline-flex items-center gap-1 ${textLink}`}>
                    {credit.text}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </p>
            </div>

            <div className="order-4 min-w-0 lg:mt-7">
              {look.recipe && <RecipeDials recipe={look.recipe} />}
              {look.preset && (
                <div>
                  <PresetSliders preset={look.preset} />
                  <p className="mt-6 max-w-xl text-sm leading-relaxed text-zinc-400">
                    A starting point. Each photo is adjusted from here; its details show what changed.
                  </p>
                </div>
              )}
              {look.kind === "film" && <Grown film={look} />}
            </div>
          </div>
        </div>
      </div>

      {list.length > 0 && <Photos look={look} chapters={chapters} list={list} />}
    </LooksFrame>
  );
}
