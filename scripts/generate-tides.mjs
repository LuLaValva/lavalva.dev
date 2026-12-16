// Packs the Neaps tide database into static files for the tides tool:
// - `<lat>_<lon>.json` covers a TILE°×TILE° square: its tide stations, plus
//   the harmonic constituents they use. Subordinate stations point at a
//   reference station's constituents and carry NOAA's time and height offsets.
// - `names.json` lists every station's label, position and search text.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { stations } from "@neaps/tide-database";

const DIR = "public/tides";
const TILE = 2; // keep in sync with src/routes/_main-site/tool/tides/tide.ts
const round = (n, places) => Math.round(n * 10 ** places) / 10 ** places;
// Lowercase without accents, so "alesund" finds Ålesund. Keep in sync with
// src/routes/_main-site/tool/tides/tide.ts.
const fold = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

// "Hull, MA", plus the station's area where that alone would repeat:
// "Sausalito (Corps of Engineers Dock), CA".
const place = (s) => [s.name, s.region ?? s.country].filter(Boolean).join(", ");
const label = (s) =>
  repeated.has(place(s)) && s.context && s.context !== s.region
    ? place({ ...s, name: `${s.name} (${s.context})` })
    : place(s);

const byId = new Map(stations.map((s) => [s.id, s]));
const tides = stations.filter(
  (s) => s.kind === "tide" && s.harmonic_constituents?.length,
);
const counts = Object.groupBy(tides, place);
const repeated = new Set(
  Object.keys(counts).filter((key) => counts[key].length > 1),
);
const tiles = Object.groupBy(
  tides,
  (s) => `${Math.floor(s.latitude / TILE)}_${Math.floor(s.longitude / TILE)}`,
);

await rm(DIR, { recursive: true, force: true });
await mkdir(DIR, { recursive: true });
for (const [key, list] of Object.entries(tiles)) {
  const refs = [...new Set(list.map((s) => s.offsets?.reference ?? s.id))];
  const tile = {
    stations: list.map((s) => {
      const row = [
        label(s),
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
const labelled = new Map(tides.map((s) => [label(s), s]));
const names = [...labelled.values()].map((s) => {
  const words = [label(s), s.locality, s.country, ...(s.aliases ?? [])];
  const search = [
    ...new Set(fold(words.filter(Boolean).join(" ")).split(/[^\p{L}\p{N}]+/u)),
  ];
  return [
    label(s),
    round(s.latitude, 4),
    round(s.longitude, 4),
    search.join(" ").trim(),
  ];
});
await writeFile(`${DIR}/names.json`, JSON.stringify(names));
console.log(`${Object.keys(tiles).length} tiles, ${names.length} names`);
