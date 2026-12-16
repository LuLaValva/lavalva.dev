// Packs the Neaps tide database into static tiles for the tides tool. Each
// `<lat>_<lon>.json` covers a TILE°×TILE° square: its tide stations, plus the
// harmonic constituents they use. Subordinate stations point at a reference
// station's constituents and carry NOAA's time and height offsets.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { stations } from "@neaps/tide-database";

const DIR = "public/tides";
const TILE = 2; // keep in sync with src/routes/_main-site/tool/tides/tide.ts
const round = (n, places) => Math.round(n * 10 ** places) / 10 ** places;

const byId = new Map(stations.map((s) => [s.id, s]));
const tiles = Object.groupBy(
  stations.filter((s) => s.kind === "tide" && s.harmonic_constituents?.length),
  (s) => `${Math.floor(s.latitude / TILE)}_${Math.floor(s.longitude / TILE)}`,
);

await rm(DIR, { recursive: true, force: true });
await mkdir(DIR, { recursive: true });
for (const [key, list] of Object.entries(tiles)) {
  const refs = [...new Set(list.map((s) => s.offsets?.reference ?? s.id))];
  const tile = {
    stations: list.map((s) => {
      const row = [
        [s.name, s.region ?? s.country].filter(Boolean).join(", "),
        round(s.latitude, 4),
        round(s.longitude, 4),
        s.timezone,
        refs.indexOf(s.offsets?.reference ?? s.id),
      ];
      if (s.offsets)
        row.push({ time: s.offsets.time, height: s.offsets.height });
      return row;
    }),
    refs: refs.map((id) =>
      byId
        .get(id)
        .harmonic_constituents.filter((c) => c.amplitude > 0)
        .map((c) => [c.name, round(c.amplitude, 4), round(c.phase, 1)]),
    ),
  };
  await writeFile(`${DIR}/${key}.json`, JSON.stringify(tile));
}
console.log(`${Object.keys(tiles).length} tiles`);
