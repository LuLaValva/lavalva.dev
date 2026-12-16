// Tide predictions from harmonic constituents (Neaps tide database, packed
// into /tides by `npm run tides`). Three layers, each usable on its own:
//   1. Stations: find one by position or by name.
//   2. Data: raw predictions (time, metres) for any span, plus helpers for
//      local month boundaries and scaling levels to 0…1.
//   3. Layouts: turn data into SVG path strings.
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
  lat: number;
  lon: number;
  timeZone: string;
  constituents: Constituent[];
  offsets?: Offsets;
};
export type FetchAsset = (path: string) => Promise<Response>;
/** A predicted water level: `t` in epoch ms, `level` in metres. */
export type Point = { t: number; level: number };

const TILE = 2; // keep in sync with scripts/generate-tides.mjs
const DAY = 86400000;

// ─── 1. Stations ────────────────────────────────────────────────────────────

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
        best = {
          name,
          lat: sLat,
          lon: sLon,
          timeZone,
          constituents: tile!.refs[ref],
          offsets,
        };
      }
    }
  }
  return best;
}

// Lowercase without accents. Keep in sync with scripts/generate-tides.mjs.
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

type Name = [label: string, lat: number, lon: number, search: string];
let names: Promise<Name[]> | undefined;

/** Stations whose names contain every word of `query`, best matches first. */
export async function searchStations(
  fetchAsset: FetchAsset,
  query: string,
  limit = 8,
) {
  names ??= fetchAsset("/tides/names.json").then((res) => res.json());
  const words = fold(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  if (!words.length) return [];
  // A word matching the start of a search word beats one buried inside it,
  // and a station named for the query beats one that merely mentions it.
  const score = (search: string) => {
    let total = search.startsWith(words[0]) ? 1 : 0;
    for (const word of words) {
      if (` ${search}`.includes(` ${word}`)) total += 2;
      else if (search.includes(word)) total += 1;
      else return 0;
    }
    return total;
  };
  // The form shows the current station's label, so an exact label wins.
  const exact = fold(query.trim());
  return (await names)
    .map((name) => ({
      name,
      score: fold(name[0]) === exact ? Infinity : score(name[3]),
    }))
    .filter((m) => m.score)
    .sort((a, b) => b.score - a.score || a.name[0].length - b.name[0].length)
    .slice(0, limit)
    .map(({ name: [label, lat, lon] }) => ({ label, lat, lon }));
}

// ─── 2. Data ────────────────────────────────────────────────────────────────

/** Water levels from `start` to `end` (epoch ms), every `stepMinutes`. */
export function predict(
  { constituents, offsets }: Station,
  start: number,
  end: number,
  stepMinutes = 30,
): Point[] {
  const predictor = createTidePredictor(
    constituents.map(([name, amplitude, phase]) => ({
      name,
      amplitude,
      phase,
    })),
  );
  return predictor
    .getTimelinePrediction({
      start: new Date(start),
      end: new Date(end),
      timeFidelity: stepMinutes * 60,
      offsets,
    })
    .map((p) => ({ t: p.time.getTime(), level: p.level }));
}

/** The UTC instant of local midnight on the 1st of `month` in `timeZone`. */
export function monthStart(year: number, month: number, timeZone: string) {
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

/** Rescales levels to 0 (lowest low) … 1 (highest high). */
export function normalize(points: Point[]): Point[] {
  let low = Infinity;
  let high = -Infinity;
  for (const { level } of points) {
    low = Math.min(low, level);
    high = Math.max(high, level);
  }
  const range = high - low || 1;
  return points.map(({ t, level }) => ({ t, level: (level - low) / range }));
}

// ─── 3. Layouts ─────────────────────────────────────────────────────────────

/** An SVG path through `[x, y]` points. */
export function pathData(xy: [number, number][]) {
  return xy
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("");
}

/** One path per month of `year`, stacked in `width`×`rowHeight` rows. */
export function monthRows(
  station: Station,
  year: number,
  width: number,
  rowHeight: number,
) {
  const starts = Array.from({ length: 13 }, (_, m) =>
    monthStart(year, m, station.timeZone),
  );
  const points = normalize(predict(station, starts[0], starts[12]));
  return starts.slice(0, 12).map((start, month) => {
    const bottom = rowHeight * (month + 0.9);
    return pathData(
      points
        .filter((p) => p.t >= start && p.t <= starts[month + 1])
        .map((p) => [
          ((p.t - start) / (31 * DAY)) * width,
          bottom - p.level * rowHeight * 0.8,
        ]),
    );
  });
}
