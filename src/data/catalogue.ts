// Every look on the site in one list, whichever way it was made:
//
//   film    a Fujifilm film simulation, as it comes. The ground the other two build on.
//   recipe  set in the camera before the shot. Most come from Fuji X Weekly, one is mine.
//   preset  a Lightroom starting point of mine, applied to the RAW and then adjusted.
//
// Settings come from recipes.json and presets.json, photos from what each file says about
// itself. The lines and lights here are written by hand (drafts, to be rewritten).

import filmsJson from "./films.json";
import presetsJson from "./presets.json";
import { photos, type Photo } from "./photos";
import { recipes, recipeOf, editOf, type Recipe } from "./looks";

export interface Film {
  id: string;
  name: string;
  character: string;
  /** Fujifilm's own page for it. */
  url: string;
  /** Where it first appeared, only where Fujifilm says so. */
  since?: string;
}

export interface Preset {
  id: string;
  name: string;
  group: string;
  base: string;
  settings: [string, string][];
  /** [colour, hue, saturation, luminance], the colours it moves. */
  hsl: [string, number, number, number][];
  grade: { shadow: [number, number]; highlight: [number, number] };
  more: string[];
}

export type LightId = "sun" | "haze" | "evening" | "night" | "forest";

export interface LookEntry {
  id: string;
  name: string;
  kind: "film" | "recipe" | "preset";
  film: Film;
  line: string;
  lights: LightId[];
  photos: Photo[];
  recipe?: Recipe;
  preset?: Preset;
}

export const KIND_LABEL = { film: "Film simulation", recipe: "Camera recipe", preset: "Lightroom preset" } as const;

export const films = filmsJson as Film[];
export const presets = presetsJson as unknown as Preset[];

const filmId = (name: string) =>
  name.replace(/ \+ B&W$/, "").toLowerCase().replace("negative", "neg").replace(/[^a-z]+/g, "-");
export const findFilm = (name: string) => films.find((f) => f.id === filmId(name));

const WORDS: Record<string, { line: string; lights: LightId[]; covers: string[] }> = {
  "kodak-portra-800-v3": {
    line: "Warm stone, pale teal skies and grain you can see. The one that stayed on the camera through Prague and Kutná Hora.",
    lights: ["evening", "sun"],
    covers: ["prague-26-dscf6844", "prague-26-dscf6853", "kutna-hora-26-dscf6995", "prague-26-dscf6811", "prague-26-dscf6598"],
  },
  "classic-color": {
    line: "Yellow walls, orange roofs, heavy greens. A summer town the way an old postcard has it.",
    lights: ["sun"],
    covers: ["cesky-krumlov-26-dscf7469", "cesky-krumlov-26-dscf7586", "cesky-krumlov-26-dscf7523", "cesky-krumlov-26-dscf7602", "prague-26-dscf7360"],
  },
  "copenhagen-negative": {
    line: "Cold blue against lamp orange. Strongest in the half hour after sunset.",
    lights: ["night"],
    covers: ["prague-26-dscf7253", "prague-26-dscf7258", "prague-26-dscf6654", "prague-26-dscf7226", "prague-26-dscf7156"],
  },
  "reggies-portra": {
    line: "Soft contrast and gentle warmth, by Reggie Ballesteros. Used here mostly after dark.",
    lights: ["night"],
    covers: ["prague-26-dscf6942", "prague-26-dscf6962", "prague-26-dscf6949", "cesky-krumlov-26-dscf7511", "prague-26-dscf6958"],
  },
  "fluorescent-night": {
    line: "Streetlight pushed all the way to amber, until the lane is one colour.",
    lights: ["night"],
    covers: ["prague-26-dscf7274", "prague-26-dscf7283"],
  },
  "amber-negative": {
    line: "My own: low sun over soft highlights, with no grain at all. Worked out at Children's Grand Park in Seoul.",
    lights: ["evening"],
    covers: ["seoul-25-dscf2062", "seoul-25-dscf2063"],
  },
  "beijing-glaze": {
    line: "For palaces in hard sun: vermilion stops just short of orange, the glazed blues lift, the pines go quiet.",
    lights: ["sun"],
    covers: ["beijing-25-dscf4143", "beijing-25-dscf4177", "beijing-25-dscf4167", "beijing-25-dscf4155", "summer-palace-25-dscf4307"],
  },
  "beijing-haze": {
    line: "For a white midday sky: cuts the haze, holds the sky, and lets the red and gold carry the frame.",
    lights: ["haze"],
    covers: ["beijing-25-dscf3737", "beijing-25-dscf3700", "beijing-25-dscf3713", "beijing-25-dscf3747", "beijing-25-dscf3767"],
  },
  "beijing-mist": {
    line: "Leans into the mist instead of fighting it. Greys stay grey; ginkgo yellow is the only accent.",
    lights: ["haze"],
    covers: ["beijing-25-dscf3832", "beijing-25-dscf3899", "beijing-25-dscf3900", "beijing-25-dscf3833", "beijing-25-dscf3871"],
  },
  "beijing-ridges": {
    line: "For ridge behind ridge: open shadows and less blue, so the haze reads as bands of tone.",
    lights: ["haze"],
    covers: ["mutianyu-25-dscf4002", "mutianyu-25-dscf3941", "mutianyu-25-dscf4057", "mutianyu-25-dscf3992", "mutianyu-25-dscf3982"],
  },
  "beijing-wall": {
    line: "For lit brick under a clear autumn sky. The gentlest of the set.",
    lights: ["sun"],
    covers: ["mutianyu-25-dscf4038", "mutianyu-25-dscf3970", "mutianyu-25-dscf4003", "mutianyu-25-dscf4025", "mutianyu-25-dscf4094"],
  },
  "beijing-lantern": {
    line: "Floodlit gold on a deep blue sky: roofs pulled back from white, blacks kept black.",
    lights: ["night"],
    covers: ["beijing-25-dscf4470", "beijing-25-dscf4536-2", "beijing-25-dscf4499", "beijing-25-dscf4556", "beijing-25-dscf4531"],
  },
  "beijing-cobalt": {
    line: "The bold one: a near-navy sky and dense crimson, for frames built on shape.",
    lights: ["sun"],
    covers: ["summer-palace-25-dscf4280", "beijing-25-dscf4209", "kiyomizu-dera-25-dscf5594"],
  },
  "beijing-souvenir": {
    line: "A faded 1970s travel print: khaki greens, powder-blue sky, soft blacks.",
    lights: ["haze", "evening"],
    covers: ["mutianyu-25-dscf4108", "mutianyu-25-dscf4076", "mutianyu-25-dscf4049", "mutianyu-25-dscf3945"],
  },
  "beijing-ink": {
    line: "Black and white after ink painting: near forest as dense ink, far ridges as a pale wash.",
    lights: ["haze"],
    covers: ["mutianyu-25-dscf3952-2"],
  },
  "beijing-800t": {
    line: "Tungsten night film: pale gold roofs, teal sky, a red glow left in the lamps.",
    lights: ["night"],
    covers: [],
  },
  "kyoto-momiji": {
    line: "Maples under white floodlight: the pinks stay pink, and LED lime turns back into leaf green.",
    lights: ["night"],
    covers: ["kiyomizu-dera-25-dscf5598", "kiyomizu-dera-25-dscf5618", "kiyomizu-dera-25-dscf5613", "kiyomizu-dera-25-dscf5617", "kiyomizu-dera-25-dscf5607"],
  },
  "kyoto-yoru": {
    line: "Kyoto after dark, cool and matte: slate shadows, with amber kept only in the lamps.",
    lights: ["night"],
    covers: ["kiyomizu-dera-25-dscf5528"],
  },
  "madeira-levada": {
    line: "Deep forest greens in one family, shadows opened under the trees.",
    lights: ["forest"],
    covers: [],
  },
  "madeira-santana": {
    line: "Painted houses under a heavy sky: clean white walls, rich red and blue.",
    lights: ["haze"],
    covers: [],
  },
  provia: { line: "", lights: [], covers: ["tam-coc-24-dscf8441", "larano-25-dscf9817", "seoul-24-dscf6343", "tam-coc-24-dscf8549"] },
  "reala-ace": { line: "", lights: [], covers: ["seoul-25-dscf2369", "seoul-25-dscf2212", "seoraksan-25-dscf3468", "seoul-25-dscf2347"] },
  acros: { line: "", lights: [], covers: ["copenhagen-24-dscf6779", "copenhagen-24-dscf6776"] },
  astia: { line: "", lights: [], covers: ["seoul-24-dscf6430", "seoul-24-dscf6449"] },
};

/**
 * Recipes left out: their settings match no published version of the recipe they're named
 * after (checked against Fuji X Weekly, December 2026), so crediting them would be wrong.
 * None has a photo on the site.
 */
const UNVERIFIED = new Set(["kodak-portra-400-v1", "pacific-blues", "cinestill-800t", "kodak-tri-x-400"]);

const byId = new Map(photos.map((p) => [p.id, p]));

/** Hand-picked covers first, then the best rated. */
function ordered(id: string, list: Photo[]): Photo[] {
  const covers = (WORDS[id]?.covers ?? []).map((c) => byId.get(c)).filter((p): p is Photo => p !== undefined && list.includes(p));
  return [...covers, ...list.filter((p) => !covers.includes(p)).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))];
}

const photosBy = (test: (p: Photo) => boolean) => photos.filter(test);

const recipeLooks: LookEntry[] = recipes
  .filter((r) => !UNVERIFIED.has(r.id))
  .map((recipe) => ({
    id: recipe.id,
    name: recipe.name,
    kind: "recipe",
    film: findFilm(recipe.filmSimulation)!,
    line: WORDS[recipe.id].line,
    lights: WORDS[recipe.id].lights,
    photos: ordered(recipe.id, photosBy((p) => recipeOf(p)?.id === recipe.id)),
    recipe,
  }));

const presetLooks: LookEntry[] = presets.map((preset) => ({
  id: preset.id,
  name: preset.name,
  kind: "preset",
  film: findFilm(preset.base)!,
  line: WORDS[preset.id].line,
  lights: WORDS[preset.id].lights,
  photos: ordered(preset.id, photosBy((p) => editOf(p)?.start?.preset === preset.id)),
  preset,
}));

/** A film's own photos are RAW edits made straight on it, with no preset in between. */
const filmLooks: LookEntry[] = films.map((film) => ({
  id: film.id,
  name: film.name,
  kind: "film",
  film,
  line: film.character,
  lights: [],
  photos: ordered(film.id, photosBy((p) => {
    const edit = editOf(p);
    return edit !== undefined && !edit.start && findFilm(edit.base)?.id === film.id;
  })),
}));

const bySize = (a: LookEntry, b: LookEntry) => b.photos.length - a.photos.length;

export const looks: LookEntry[] = [...filmLooks.sort(bySize), ...recipeLooks.sort(bySize), ...presetLooks.sort(bySize)];
export const looksOf = (kind: LookEntry["kind"]) => looks.filter((l) => l.kind === kind);
export const findLook = (id: string) => looks.find((l) => l.id === id);
export const lookTitle = (look: LookEntry) => `${look.name} · ${KIND_LABEL[look.kind]} · Mihail Kovashki`;
export const lookPath = (id: string) => `/looks/${id}`;

/** What's built on a film simulation: my recipes and presets, most used first. */
export const builtOn = (film: Film) => looks.filter((l) => l.kind !== "film" && l.film.id === film.id).sort(bySize);

export const photoCount = (n: number) => (n === 0 ? "No photos here yet" : n === 1 ? "1 photo" : `${n} photos`);

export const LIGHTS: { id: LightId; name: string; line: string }[] = [
  { id: "sun", name: "Hard sun", line: "Clear sky, short shadows, colour at full strength." },
  { id: "haze", name: "Haze and mist", line: "White skies, soft edges, distance fading out." },
  { id: "evening", name: "Low sun", line: "The last hour, when stone turns gold." },
  { id: "night", name: "Blue hour and night", line: "Lamps, floodlight and what's left of the sky." },
  { id: "forest", name: "Under trees", line: "Green light, deep shade." },
];

/** Frames rendered through more than one look: unedited, straight from the preset. */
export interface SameFrame {
  id: string;
  name: string;
  aspectRatio: number;
  /** "camera" is the JPEG the camera made; the rest are look ids. */
  versions: string[];
}

export const SAME_FRAMES: SameFrame[] = [
  { id: "4155", name: "Temple of Heaven, noon", aspectRatio: 1.5, versions: ["camera", "beijing-glaze", "beijing-cobalt"] },
  { id: "4369", name: "The Marble Boat, afternoon", aspectRatio: 1.5, versions: ["camera", "beijing-glaze", "beijing-cobalt"] },
  { id: "4471", name: "Forbidden City, blue hour", aspectRatio: 1.5, versions: ["camera", "beijing-lantern", "beijing-800t"] },
  { id: "4515", name: "Beihai from Jingshan, sunset", aspectRatio: 1.5, versions: ["camera", "beijing-lantern", "beijing-800t"] },
  { id: "5716", name: "Yasaka Pagoda, night", aspectRatio: 2 / 3, versions: ["beijing-lantern", "beijing-800t", "kyoto-yoru"] },
  { id: "5694", name: "Ninenzaka, night", aspectRatio: 2 / 3, versions: ["beijing-lantern", "beijing-800t", "kyoto-yoru"] },
];

/** The frames a look was rendered on, for the comparison on its page. */
export const framesOf = (look: LookEntry) => SAME_FRAMES.filter((f) => f.versions.includes(look.id));

/** Has something to show: a photo on the site, or a comparison. */
export const isUsed = (look: LookEntry) => look.photos.length > 0 || framesOf(look).length > 0;

/** The film simulations in use, in the tree's order: the ones most grew from first. */
export const roots = looksOf("film")
  .map((film) => {
    const grown = builtOn(film.film).filter(isUsed);
    return { film, grown, total: [film, ...grown].reduce((n, l) => n + l.photos.length, 0) };
  })
  .filter((r) => r.grown.length > 0 || r.total > 0)
  .sort((a, b) => b.grown.length - a.grown.length || b.total - a.total);

/** What an edit changed on top of its film simulation: slider names, then the rest. */
export function changesOf(photo: Photo): string[] {
  const edit = editOf(photo);
  return edit ? [...edit.settings.map(([label]) => label), ...edit.more] : [];
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

/** A look's settings as plain text, named as the camera's menu or Lightroom names them. */
export function settingsText(look: LookEntry): string {
  const lines: [string, string | undefined][] = [];
  const number = (n?: number) => (n === undefined ? undefined : signed(n));
  if (look.recipe) {
    const r = look.recipe;
    lines.push(
      ["Film Simulation", r.filmSimulation],
      ["Dynamic Range", r.dynamicRange],
      ["Grain Effect", r.grainEffect],
      ["Color Chrome Effect", r.colorChromeEffect],
      ["Color Chrome FX Blue", r.colorChromeFXBlue],
      ["White Balance", r.whiteBalance],
      ["WB Shift", r.wbShift && `R ${signed(r.wbShift[0])}, B ${signed(r.wbShift[1])}`],
      ["Highlight", number(r.highlight)],
      ["Shadow", number(r.shadow)],
      ["Color", number(r.color)],
      ["Sharpness", number(r.sharpening)],
      ["High ISO NR", number(r.noiseReduction)],
      ["Clarity", number(r.clarity)],
      ["Exposure Compensation", r.exposureCompensation],
      ["Source", r.sourceUrl],
    );
  }
  if (look.preset) {
    const { settings, hsl, grade, more } = look.preset;
    lines.push(["Profile", look.film.name]);
    lines.push(...settings.map(([label, value]): [string, string] => [label === "WB" ? "White Balance" : label, value]));
    lines.push(...hsl.map(([colour, h, s, l]): [string, string] => [`HSL ${colour}`, `Hue ${signed(h)}, Sat ${signed(s)}, Lum ${signed(l)}`]));
    for (const [label, [hue, saturation]] of [["Shadows", grade.shadow], ["Highlights", grade.highlight]] as const)
      if (saturation > 0) lines.push([`Colour Grading ${label}`, `Hue ${hue}, Sat ${saturation}`]);
    if (more.includes("Tone curve")) lines.push(["Tone Curve", "changed too, values not listed"]);
  }
  return [look.name, ...lines.filter(([, value]) => value !== undefined).map(([label, value]) => `${label}: ${value}`)].join("\n");
}

export const versionName = (v: string) => (v === "camera" ? "Camera JPEG" : (findLook(v)?.name ?? v));
export const versionSrc = (frame: SameFrame, v: string) => `/look-frames/${frame.id}-${v}.jpg`;
