// Tide predictions from harmonic constituents (Neaps tide database, packed
// into /tides by `npm run tides`), computed entirely in the browser.
import { createTidePredictor } from "@neaps/tide-predictor";

type Offsets = NonNullable<
  Parameters<
    ReturnType<typeof createTidePredictor>["getTimelinePrediction"]
  >[0]["offsets"]
>;
export type Station = [
  name: string,
  lat: number,
  lon: number,
  timeZone: string,
  ref: number,
  offsets?: Offsets,
];
type Constituent = [name: string, amplitude: number, phase: number];

const SHARD = 64;

export function nearest(stations: Station[], lat: number, lon: number) {
  const distance = ([, sLat, sLon]: Station) => {
    const dLon =
      (((sLon - lon + 540) % 360) - 180) * Math.cos((lat * Math.PI) / 180);
    return (sLat - lat) ** 2 + dLon ** 2;
  };
  return stations.reduce((a, b) => (distance(b) < distance(a) ? b : a));
}

export async function loadConstituents(ref: number): Promise<Constituent[]> {
  const res = await fetch(`/tides/${Math.floor(ref / SHARD)}.json`);
  return (await res.json())[ref % SHARD];
}

/** The UTC instant of local midnight on the 1st of `month` in `timeZone`. */
function monthStart(year: number, month: number, timeZone: string) {
  const guess = Date.UTC(year, month, 1);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    })
      .formatToParts(guess)
      .map((p) => [p.type, +p.value]),
  );
  const local = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
  );
  return guess - (local - guess);
}

/** One SVG path per month, each a row of a `width`×`rowHeight` grid. */
export function monthPaths(
  station: Station,
  constituents: Constituent[],
  year: number,
  width: number,
  rowHeight: number,
) {
  const [, , , timeZone, , offsets] = station;
  const predictor = createTidePredictor(
    constituents.map(([name, amplitude, phase]) => ({
      name,
      amplitude,
      phase,
    })),
  );
  const months = Array.from({ length: 12 }, (_, month) => {
    const start = monthStart(year, month, timeZone);
    const end = monthStart(year, month + 1, timeZone);
    const levels = predictor.getTimelinePrediction({
      start: new Date(start),
      end: new Date(end),
      timeFidelity: 1800,
      offsets,
    });
    return { start, levels };
  });

  const all = months.flatMap((m) => m.levels.map((p) => p.level));
  const low = Math.min(...all);
  const range = Math.max(...all) - low || 1;
  const DAY = 86400000;

  return months.map(({ start, levels }, month) => {
    const bottom = rowHeight * (month + 0.9);
    return levels
      .map((p, i) => {
        const x = ((p.time.getTime() - start) / (31 * DAY)) * width;
        const y = bottom - ((p.level - low) / range) * rowHeight * 0.8;
        return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join("");
  });
}
