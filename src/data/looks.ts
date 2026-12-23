// The "look" of a photo: the recipe set in camera before the shot (SOOC), or the RAW
// edit set in Lightroom after it. Looks are the expert path (vault decision "Collections
// are trips, Fujifilm is content"): findable from the lightbox and on their own pages,
// never on thumbnails.

import recipesJson from "./recipes.json";
import looksJson from "./looks.json";
import { type Photo, type RecipeDetails } from "./photos";

export interface Recipe extends RecipeDetails {
  id: string;
  name: string;
  source?: string;
  /** Worked out by me, not taken from anyone. */
  userCustom?: boolean;
  /** The recipe's own page at its source, for the credit. */
  sourceUrl?: string;
  /** What I set differently from the published recipe, on purpose. */
  variation?: string;
}

/** A RAW edit's develop settings that differ from a fresh import (scripts/looks.mjs). */
export interface EditLook {
  /** The profile it's built on, plus any creative profile over it: "Reala Ace". */
  base: string;
  /** Global sliders in Lightroom's order, values signed: ["Highlights", "−84"]. */
  settings: [string, string][];
  /** Named, not spelled out: "Tone curve", "HSL: orange, blue", "2 masks: sky". */
  more: string[];
  /** The Lightroom preset the edit started from, and what moved after it (scripts/presets.mjs). */
  start?: {
    preset: string;
    /** The preset's Amount slider, in percent. */
    amount: number;
    /** Read from Lightroom's history, or matched on the colour settings the export carries. */
    via: "history" | "match";
    /** [slider, the preset's value, the final value] */
    changes: [string, string, string][];
  };
}

export const recipes = recipesJson as Recipe[];
const editLooks = looksJson as unknown as Record<string, EditLook>;

export const recipePath = (id: string) => `/looks/${id}`;

export function findRecipe(id: string): Recipe | undefined {
  return recipes.find((r) => r.id === id);
}

/** The recipe a camera JPEG was shot with, read from its profile ("Kodak Portra 800 v3 · SOOC"). */
export function recipeOf(photo: Photo): Recipe | undefined {
  if (!photo.recipeDetails || !photo.profile?.endsWith("· SOOC")) return undefined;
  const name = photo.profile.replace(/\s*·\s*SOOC$/, "");
  return recipes.find((r) => r.name === name);
}

/** A RAW edit's develop settings, when its export carried them. */
export const editOf = (photo: Photo): EditLook | undefined => editLooks[photo.id];

export type Look =
  | { kind: "recipe"; name: string; recipe?: Recipe; details: RecipeDetails }
  | { kind: "edit"; name: string; edit: EditLook };

/** A photo's look, when the site knows it: every SOOC recipe, and RAW edits in looks.json. */
export function lookOf(photo: Photo): Look | undefined {
  if (photo.recipeDetails) {
    const recipe = recipeOf(photo);
    return {
      kind: "recipe",
      name: recipe?.name ?? photo.recipeDetails.filmSimulation,
      recipe,
      details: photo.recipeDetails,
    };
  }
  const edit = editLooks[photo.id];
  return edit ? { kind: "edit", name: edit.base, edit } : undefined;
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

/** A recipe as label/value pairs, in the order you'd dial it in; defaults worth skipping are left out. */
export function recipeSettings(recipe: RecipeDetails): [string, string][] {
  const settings: [string, string | undefined][] = [
    ["", recipe.filmSimulation],
    ["", recipe.dynamicRange],
    ["Highlight", recipe.highlight !== undefined ? signed(recipe.highlight) : undefined],
    ["Shadow", recipe.shadow !== undefined ? signed(recipe.shadow) : undefined],
    ["Color", recipe.color !== undefined ? signed(recipe.color) : undefined],
    ["Grain", recipe.grainEffect],
    ["Chrome", recipe.colorChromeEffect],
    ["FX Blue", recipe.colorChromeFXBlue !== "Off" ? recipe.colorChromeFXBlue : undefined],
    ["WB", recipe.whiteBalance],
    ["Clarity", recipe.clarity ? signed(recipe.clarity) : undefined],
    ["NR", recipe.noiseReduction !== undefined ? signed(recipe.noiseReduction) : undefined],
    ["Sharpness", recipe.sharpening !== undefined ? signed(recipe.sharpening) : undefined],
    ["Exp", recipe.exposureCompensation && recipe.exposureCompensation !== "0 EV" ? recipe.exposureCompensation : undefined],
  ];
  return settings.filter((entry): entry is [string, string] => entry[1] !== undefined);
}
