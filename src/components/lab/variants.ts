// The look-page prototypes, in the order the lab shows them. Metadata only; the
// components are mapped in src/app/lab/[variant]/page.tsx.

export interface VariantInfo {
  id: string;
  letter: string;
  name: string;
  /** What the visitor sees first. */
  pitch: string;
  /** What it's good at, and what it costs. */
  verdict: string;
}

export const VARIANTS: VariantInfo[] = [
  {
    id: "shelf",
    letter: "A",
    name: "The shelf",
    pitch: "Every look as a row of its own photos: set in camera, started in Lightroom, straight from Fujifilm.",
    verdict: "The plainest and the easiest to keep up: a new preset is a new row. Photos do the explaining. It says little about how looks relate.",
  },
  {
    id: "console",
    letter: "B",
    name: "The console",
    pitch: "One photo and the camera's dials. Pick another look and the dials turn to it.",
    verdict: "The most Fujifilm of the five and the one to show people. One look at a time, so it's slower for comparing.",
  },
  {
    id: "tree",
    letter: "C",
    name: "The family tree",
    pitch: "Fujifilm's film simulations as roots, with recipes and presets growing from each.",
    verdict: "The only one where baseline, borrowed and own looks form one system. It asks for some interest in film simulations.",
  },
  {
    id: "light",
    letter: "D",
    name: "By light",
    pitch: "Start from the light you're standing in: hard sun, mist, low sun, night. The looks for it follow.",
    verdict: "The most useful to another photographer, and readable without knowing any names. Film simulations drop out of it.",
  },
  {
    id: "same-frame",
    letter: "E",
    name: "Same frame",
    pitch: "One photo through several looks, with a divider to drag between them.",
    verdict: "The clearest proof of what a preset does. Needs renders made in Lightroom: six frames and five presets so far.",
  },
];
