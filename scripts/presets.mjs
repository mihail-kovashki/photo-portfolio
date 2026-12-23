// Which of my Lightroom presets each RAW edit started from, and what I changed after it.
//
//   node scripts/presets.mjs            writes src/data/presets.json and src/data/looks.json
//   node scripts/presets.mjs --report   prints how the matches were made, writes nothing
//
// Exports don't carry a preset's name, but Lightroom's catalog keeps it as a history step
// ("Preset: Beijing Glaze", then "Preset Amount 122"). Two sources, in this order:
//
//   history  the last trip preset in the history of the photo's catalog image. With several
//            virtual copies, the copy whose preset best fits the exported settings wins.
//   match    no preset step (the edit was synced or pasted from another frame): the preset
//            whose colour settings (HSL, grading) the export still carries, if one fits well.
//
// The catalog is opened read-only and immutable; nothing here writes to Lightroom. Needs the
// sqlite3 command line tool, the exports in ~/Pictures/portfolio-source, and the presets in
// ~/personal_repos/lr-agent/presets (--presets=<dir>).

import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync } from "child_process";
import { exiftool } from "exiftool-vendored";
import { lookFromXmp, num, signed, SLIDERS, HSL_COLOURS } from "./looks.mjs";

const args = process.argv.slice(2);
const option = (name, fallback) =>
  (args.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=") ?? fallback).replace(/^~/, os.homedir());
const REPORT = args.includes("--report");
const SOURCE = option("source", "~/Pictures/portfolio-source");
const PRESETS = option("presets", "~/personal_repos/lr-agent/presets");
const CATALOG = option("catalog", "~/Pictures/Lightroom/Lightroom Catalog.lrcat");

const list = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ---- Presets ------------------------------------------------------------------------

// The trip presets are starting points; "0 Vignette", "1 Curve" and "2 Grade" are small
// probes laid over one, so they aren't looks of their own.
const HSL = ["HueAdjustment", "SaturationAdjustment", "LuminanceAdjustment"].flatMap((k) => HSL_COLOURS.map((c) => k + c));
const GRADE = ["SplitToningShadowSaturation", "SplitToningHighlightSaturation"];
const FINGERPRINT = [...HSL, ...GRADE];

/** Plain exiftool JSON, so nested settings come out flat ("LookName") for presets and exports alike. */
async function readTags(args) {
  const out = execFileSync(await exiftool.exiftoolPath(), ["-json", "-XMP-crs:all", ...args], {
    maxBuffer: 1 << 28,
    stdio: ["ignore", "pipe", "ignore"],
  });
  return JSON.parse(out.toString());
}

async function readPresets() {
  const tags = await readTags(["-ext", "xmp", PRESETS]);
  return tags
    .filter((x) => !/^\d/.test(String(x.Group ?? "")))
    .map((x) => ({ id: slug(x.Name), name: x.Name, group: x.Group, x, look: lookFromXmp(x) }));
}

// ---- Catalog ------------------------------------------------------------------------

function sql(query) {
  const uri = `file:${encodeURI(CATALOG)}?mode=ro&immutable=1`;
  return JSON.parse(execFileSync("sqlite3", ["-json", uri, query], { maxBuffer: 1 << 28 }).toString() || "[]");
}

function readHistory(presetByName) {
  const images = sql(`select i.id_local id, upper(f.baseName) file, substr(i.captureTime,1,10) date
    from Adobe_images i join AgLibraryFile f on f.id_local = i.rootFile`);
  const steps = sql(`select image, name, valueString value from Adobe_libraryImageDevelopHistoryStep
    where name like 'Preset%' or name like 'Reset%' order by dateCreated, id_local`);
  const byImage = new Map();
  let lastPreset = new Map();
  for (const s of steps) {
    if (s.name.startsWith("Reset")) {
      // "Reset Crop" and the like leave the look alone
      if (s.name === "Reset Settings" || s.name === "Reset") byImage.delete(s.image);
    } else if (s.name === "Preset Amount") {
      // An amount belongs to the preset applied just before it, which may be a probe
      const look = byImage.get(s.image);
      if (look && lastPreset.get(s.image) === look.preset.name) look.amount = num(s.value.replace(",", ".")) / 100;
    } else {
      const name = s.name.replace(/^Preset: /, "");
      lastPreset.set(s.image, name);
      const preset = presetByName.get(name);
      if (preset) byImage.set(s.image, { preset, amount: 1 });
    }
  }
  const byFrame = new Map();
  for (const i of images) {
    const key = `${i.file}|${i.date}`;
    byFrame.set(key, [...(byFrame.get(key) ?? []), byImage.get(i.id)]);
  }
  return byFrame;
}

// ---- Fit ----------------------------------------------------------------------------

/** The film simulation in force: a creative profile ("Camera CLASSIC Neg") covers the camera profile. */
const simulationOf = (x) => (String(x.LookName ?? "").startsWith("Camera ") ? x.LookName : x.CameraProfile);

/**
 * How well an export carries a preset's colour settings: the strength that fits best (the
 * preset's Amount slider scales every value) and the share of its settings within rounding.
 */
function fit(x, preset) {
  const keys = FINGERPRINT.filter((k) => num(preset.x[k]) || num(x[k]));
  const p = keys.map((k) => num(preset.x[k]));
  const v = keys.map((k) => num(x[k]));
  let best = { amount: 1, share: 0 };
  for (let a = 0.3; a <= 2.001; a += 0.01) {
    const hits = p.filter((pi, i) => Math.abs(pi * a - v[i]) <= 1).length;
    const share = hits / (keys.length || 1);
    if (share > best.share || (share === best.share && Math.abs(a - 1) < Math.abs(best.amount - 1))) best = { amount: a, share };
  }
  const sameBase = simulationOf(x) === simulationOf(preset.x);
  return { ...best, sameBase };
}

/** What changed after the preset: the sliders whose final value isn't the preset's, scaled. */
function changesFrom(x, preset, amount) {
  const out = [];
  for (const [label, key, digits] of [...SLIDERS, ["Vignette", "PostCropVignetteAmount"], ["Grain", "GrainAmount"]]) {
    const from = num(preset.x[key]) * amount;
    const to = num(x[key]);
    if (Math.abs(to - from) > (digits ? 0.03 : 2)) out.push([label, signed(digits ? from : Math.round(from), digits), signed(to, digits)]);
  }
  if (x.WhiteBalance === "Custom" && num(x.ColorTemperature) !== num(preset.x.ColorTemperature)) {
    const tint = num(x.Tint);
    out.unshift(["White balance", preset.x.ColorTemperature ? `${preset.x.ColorTemperature}K` : "as shot", `${x.ColorTemperature}K${tint ? ` ${signed(tint)}` : ""}`]);
  }
  return out;
}

// ---- Run ----------------------------------------------------------------------------

const presets = await readPresets();
const presetByName = new Map(presets.map((p) => [p.name, p]));
const history = readHistory(presetByName);
const photos = JSON.parse(fs.readFileSync("src/data/photos.json", "utf8"));

const exportTags = await readTags(["-r", "-ext", "jpg", "-HierarchicalSubject", SOURCE]);
await exiftool.end();

const fileNumberOf = (file) => {
  const m = path.basename(file).toUpperCase().match(/(DSCF\d+)(?:-(\d+)|\((\d+)\))?/);
  return m ? [m[1], m[2] ?? m[3]].filter(Boolean).join("-") : path.basename(file, path.extname(file)).toUpperCase();
};
const byNumber = new Map();
for (const t of exportTags) {
  if (t.ProcessVersion === undefined) continue;
  const n = fileNumberOf(t.SourceFile);
  byNumber.set(n, [...(byNumber.get(n) ?? []), t]);
}

const looks = {};
const tally = { history: 0, match: 0, none: 0, noExport: 0 };
const check = { agree: 0, silent: 0, wrong: [] };
const rows = [];
for (const photo of photos) {
  if (photo.recipeDetails) continue;
  const candidates = byNumber.get(photo.fileNumber) ?? [];
  const x = candidates.find((t) => list(t.HierarchicalSubject).includes(`site|place|${photo.place}`)) ?? candidates[0];
  if (!x) {
    tally.noExport++;
    continue;
  }
  const frame = photo.fileNumber.replace(/-\d+$/, "");
  const fromHistory = (history.get(`${frame}|${photo.dateTaken}`) ?? [])
    .filter(Boolean)
    .map((h) => ({ ...h, ...{ fit: fit(x, h.preset) } }))
    .sort((a, b) => Number(b.fit.sameBase) - Number(a.fit.sameBase) || b.fit.share - a.fit.share)[0];

  const ranked = presets
    .map((preset) => ({ preset, ...fit(x, preset) }))
    .filter((f) => f.sameBase)
    .sort((a, b) => b.share - a.share);
  const [top, second] = ranked;
  const matched = top && top.share >= 0.75 && top.share - (second?.share ?? 0) >= 0.2 ? top : undefined;
  if (fromHistory?.fit.sameBase) {
    if (!matched) check.silent++;
    else if (matched.preset === fromHistory.preset) check.agree++;
    else check.wrong.push(`${photo.id}: history ${fromHistory.preset.name}, match ${matched.preset.name}`);
  }

  // A preset in the history whose profile is gone was replaced by hand: not its look any more
  const start = fromHistory?.fit.sameBase
    ? { preset: fromHistory.preset, amount: fromHistory.amount, via: "history" }
    : matched && { preset: matched.preset, amount: matched.amount, via: "match" };
  tally[start?.via ?? "none"]++;
  const look = lookFromXmp(x);
  if (start) {
    look.start = {
      preset: start.preset.id,
      amount: Math.round(start.amount * 100),
      via: start.via,
      changes: changesFrom(x, start.preset, start.amount),
    };
    rows.push([start.preset.name, start.via, photo.place, photo.id, look.start.amount, look.start.changes.length].join("\t"));
  }
  looks[photo.id] = look;
}

console.log(tally);
console.log(`match checked against history: ${check.agree} agree, ${check.silent} no match, ${check.wrong.length} wrong`);
check.wrong.forEach((w) => console.log(`  ${w}`));
const counts = {};
for (const l of Object.values(looks)) if (l.start) counts[l.start.preset] = (counts[l.start.preset] ?? 0) + 1;
console.log(counts);
if (REPORT) console.log(rows.sort().join("\n"));
else {
  const sorted = Object.fromEntries(Object.entries(looks).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync("src/data/looks.json", `${JSON.stringify(sorted)}\n`);
  const out = presets.map(({ id, name, group, x, look }) => ({
    id, name, group,
    base: look.base,
    settings: look.settings,
    hsl: HSL_COLOURS.map((c) => [c, num(x[`HueAdjustment${c}`]), num(x[`SaturationAdjustment${c}`]), num(x[`LuminanceAdjustment${c}`])]).filter(([, ...v]) => v.some(Boolean)),
    grade: { shadow: [num(x.SplitToningShadowHue), num(x.SplitToningShadowSaturation)], highlight: [num(x.SplitToningHighlightHue), num(x.SplitToningHighlightSaturation)] },
    more: look.more,
  }));
  fs.writeFileSync("src/data/presets.json", `${JSON.stringify(out, null, 2)}\n`);
}
