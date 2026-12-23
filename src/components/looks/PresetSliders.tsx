import type { Preset } from "@/data/catalogue";
import type { EditLook } from "@/data/looks";

// A Lightroom preset drawn as the sliders it sets: each from its zero in the middle to
// the preset's value. With an edit, the preset's value is a faint tick and the bar goes to
// where the photo ended up, so what was changed by hand is the distance between them.

const AMBER = "#e59866";
const toNumber = (s: string) => Number(s.replace("−", "-").replace("+", ""));
/** Exposure runs ±5 in Lightroom. Presets move it by tenths, so theirs is drawn on ±1; single
    photos go past +2, so theirs is drawn on ±2.5. Grain only goes up from zero. */
const PRESET_EXPOSURE = 1;
const PHOTO_EXPOSURE = 2.5;
const isOneSided = (label: string) => label === "Grain";
function at(label: string, v: number, exposure: number) {
  if (isOneSided(label)) return Math.max(0, Math.min(100, v));
  return 50 + Math.max(-1, Math.min(1, v / (label === "Exposure" ? exposure : 100))) * 50;
}

function Track({ label, value, from }: { label: string; value: number; from?: number }) {
  const exposure = from === undefined ? PRESET_EXPOSURE : PHOTO_EXPOSURE;
  const x = at(label, value, exposure);
  const zero = isOneSided(label) ? 0 : 50;
  return (
    <span className="relative block h-4" aria-hidden="true">
      <span className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
      <span className="absolute top-1/2 h-1.5 w-px -translate-y-1/2 bg-white/30" style={{ left: `${zero}%` }} />
      <span
        className="look-slide absolute top-1/2 h-0.5 -translate-y-1/2"
        style={{ left: `${Math.min(zero, x)}%`, width: `${Math.abs(x - zero)}%`, background: AMBER }}
      />
      {from !== undefined && (
        <span className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-zinc-400" style={{ left: `${at(label, from, exposure)}%` }} />
      )}
      <span
        className="look-slide absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-[#09090b]"
        style={{ left: `${x}%`, borderColor: AMBER }}
      />
    </span>
  );
}

const HUES: Record<string, string> = {
  Red: "#c4483f", Orange: "#cf8245", Yellow: "#cdb04c", Green: "#5f9a5a", Aqua: "#4fa3a3", Blue: "#4a6fb5", Purple: "#8060ad", Magenta: "#b0588f",
};
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

const ORDER = ["Exposure", "Contrast", "Highlights", "Shadows", "Whites", "Blacks", "Texture", "Clarity", "Dehaze", "Vibrance", "Saturation", "Vignette", "Grain"];

/** What a preset sets beyond the sliders. The curve is only named: the site has no points for it. */
function Beyond({ preset }: { preset: Preset }) {
  const grade = ([["Shadows", preset.grade.shadow], ["Highlights", preset.grade.highlight]] as const).filter(([, [, saturation]]) => saturation > 0);
  const hasCurve = preset.more.includes("Tone curve");
  if (grade.length === 0 && !hasCurve) return null;
  return (
    <dl className="mt-6 text-sm">
      {grade.map(([label, [hue, saturation]]) => (
        <div key={label} className="flex items-center justify-between gap-4 border-t border-white/10 py-1.5">
          <dt className="text-zinc-200">
            <span className="mr-2.5 inline-block h-2 w-2 rounded-full" style={{ background: `hsl(${hue} 45% 55%)` }} />
            Colour grading, {label.toLowerCase()}
          </dt>
          <dd className="font-mono text-xs text-zinc-100">Hue {hue} · Sat {saturation}</dd>
        </div>
      ))}
      {hasCurve && (
        <div className="flex items-center justify-between gap-4 border-t border-white/10 py-1.5">
          <dt className="text-zinc-200">Tone curve</dt>
          <dd className="text-xs text-zinc-400">Changed too, values not listed</dd>
        </div>
      )}
    </dl>
  );
}

/** `full` keeps a row for every slider, so switching between presets moves dots, not rows.
    `stacked` puts the colours under the sliders, for a narrow column. */
export function PresetSliders({ preset, full = false, colours = true, stacked = false }: { preset: Preset; full?: boolean; colours?: boolean; stacked?: boolean }) {
  const values = new Map(preset.settings);
  const rows = ORDER.filter((l) => full || values.has(l));
  const wb = values.get("WB");
  return (
    <div className={colours ? `grid gap-8 ${stacked ? "" : "lg:grid-cols-[3fr_2fr] lg:gap-14"}` : ""}>
      <dl className="grid gap-y-1.5">
        <div className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3 text-sm">
          <dt className="text-zinc-400">White balance</dt>
          <dd className="col-span-2 text-right font-mono text-xs text-zinc-100">{wb ?? "as shot"}</dd>
        </div>
        {rows.map((label) => {
          const value = values.get(label) ?? "0";
          return (
            <div key={label} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3 text-sm">
              <dt className="text-zinc-400">{label}</dt>
              <dd className="contents">
                <Track label={label} value={toNumber(value)} />
                <span className={`text-right font-mono text-xs ${value === "0" ? "text-zinc-400" : "text-zinc-100"}`}>{value}</span>
              </dd>
            </div>
          );
        })}
      </dl>
      {colours && (
        <div>
          {preset.hsl.length > 0 && (
            <table className="w-full self-start text-sm">
              <caption className="pb-3 text-left text-zinc-400">Colours it moves</caption>
              <thead>
                <tr className="font-mono text-[11px] text-zinc-400">
                  <th className="pb-1 text-left font-normal"><span className="sr-only">Colour</span></th>
                  <th className="pb-1 text-right font-normal">Hue</th>
                  <th className="pb-1 text-right font-normal">Sat</th>
                  <th className="pb-1 text-right font-normal">Lum</th>
                </tr>
              </thead>
              <tbody>
                {preset.hsl.map(([colour, ...v]) => (
                  <tr key={colour} className="border-t border-white/10">
                    <th className="py-1.5 text-left font-normal text-zinc-200">
                      <span className="mr-2.5 inline-block h-2 w-2 rounded-full" style={{ background: HUES[colour] }} />
                      {colour}
                    </th>
                    {v.map((n, i) => (
                      <td key={i} className={`text-right font-mono text-xs ${n ? "text-zinc-100" : "text-zinc-400"}`}>{signed(n)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Beyond preset={preset} />
        </div>
      )}
    </div>
  );
}

/** What one photo changed after its preset: a tick where the preset left it, a dot where it ended. */
export function ChangeSliders({ start }: { start: NonNullable<EditLook["start"]> }) {
  return (
    <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
      {start.changes.map(([label, from, to]) => (
        <div key={label} className="grid grid-cols-[5.5rem_1fr_6.5rem] items-center gap-3 text-xs">
          <dt className="text-zinc-400">{label}</dt>
          <dd className="contents">
            {label === "White balance" ? <span /> : <Track label={label} value={toNumber(to)} from={toNumber(from)} />}
            <span className="whitespace-nowrap text-right font-mono text-[11px] text-zinc-400">
              {label === "White balance" ? null : <>{from} → </>}
              <span className="text-zinc-100">{to}</span>
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
