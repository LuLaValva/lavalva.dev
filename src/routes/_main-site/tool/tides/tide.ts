// Tide predictions from harmonic constituents (Neaps tide database, packed
// into /tides tiles by `npm run tides`), rendered on the server.
import { createTidePredictor } from "@neaps/tide-predictor";

type Offsets = NonNullable<
  Parameters<
    ReturnType<typeof createTidePredictor>["getTimelinePrediction"]
  >[0]["offsets"]
>;
type Constituent = [name: string, amplitude: number, phase: number];
type Tile = {
  stations: [
    name: string,
    lat: number,
    lon: number,
    timeZone: string,
    ref: number,
    offsets?: Offsets,
  ][];
  refs: Constituent[][];
};
export type Station = {
  name: string;
  timeZone: string;
  constituents: Constituent[];
  offsets?: Offsets;
};

const TILE = 2; // keep in sync with scripts/generate-tides.mjs

export type FetchAsset = (path: string) => Promise<Response>;

async function loadTile(
  fetchAsset: FetchAsset,
  latTile: number,
  lonTile: number,
) {
  const lonWrapped =
    ((((lonTile * TILE + 180) % 360) + 360) % 360) / TILE - 180 / TILE;
  const res = await fetchAsset(`/tides/${latTile}_${lonWrapped}.json`);
  return res.ok ? ((await res.json().catch(() => null)) as Tile | null) : null;
}

/** The closest station in the 3×3 tiles around a place, if there is one. */
export async function nearestStation(
  fetchAsset: FetchAsset,
  lat: number,
  lon: number,
) {
  const latTile = Math.floor(lat / TILE);
  const lonTile = Math.floor(lon / TILE);
  const tiles = await Promise.all(
    [-1, 0, 1].flatMap((dLat) =>
      [-1, 0, 1].map((dLon) =>
        loadTile(fetchAsset, latTile + dLat, lonTile + dLon),
      ),
    ),
  );

  let best: Station | null = null;
  let bestDistance = Infinity;
  for (const tile of tiles) {
    for (const [name, sLat, sLon, timeZone, ref, offsets] of tile?.stations ??
      []) {
      const dLon =
        (((sLon - lon + 540) % 360) - 180) * Math.cos((lat * Math.PI) / 180);
      const distance = (sLat - lat) ** 2 + dLon ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { name, timeZone, constituents: tile!.refs[ref], offsets };
      }
    }
  }
  return best;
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
  { timeZone, constituents, offsets }: Station,
  year: number,
  width: number,
  rowHeight: number,
) {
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
