// Packs the Neaps tide database into static files for the tides tool:
// `index.json` lists every tide station, and each `<n>.json` holds the
// harmonic constituents of 64 reference stations. Subordinate stations point
// at their reference and carry NOAA's time and height offsets.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { stations } from "@neaps/tide-database";

const DIR = "public/tides";
const SHARD = 64;
const round = (n, places) => Math.round(n * 10 ** places) / 10 ** places;

const tides = stations.filter(
  (s) => s.kind === "tide" && s.harmonic_constituents?.length,
);
const refs = [...new Set(tides.map((s) => s.offsets?.reference ?? s.id))];
const refIndex = new Map(refs.map((id, i) => [id, i]));
const byId = new Map(stations.map((s) => [s.id, s]));

const index = tides.map((s) => {
  const row = [
    [s.name, s.region ?? s.country].filter(Boolean).join(", "),
    round(s.latitude, 4),
    round(s.longitude, 4),
    s.timezone,
    refIndex.get(s.offsets?.reference ?? s.id),
  ];
  if (s.offsets) row.push({ time: s.offsets.time, height: s.offsets.height });
  return row;
});

await rm(DIR, { recursive: true, force: true });
await mkdir(DIR, { recursive: true });
await writeFile(`${DIR}/index.json`, JSON.stringify(index));
for (let i = 0; i < refs.length; i += SHARD) {
  const shard = refs.slice(i, i + SHARD).map((id) =>
    byId
      .get(id)
      .harmonic_constituents.filter((c) => c.amplitude > 0)
      .map((c) => [c.name, round(c.amplitude, 4), round(c.phase, 1)]),
  );
  await writeFile(`${DIR}/${i / SHARD}.json`, JSON.stringify(shard));
}
console.log(`${tides.length} stations, ${refs.length} references`);
