import { writeFile } from "node:fs/promises";
import { type Station, stations } from "@neaps/tide-database";

const round = (n: number, places: number) =>
  Math.round(n * 10 ** places) / 10 ** places;

const tides = stations.filter(
  (s) => s.kind === "tide" && s.harmonic_constituents?.length,
);
const place = (name: string, s: Station) =>
  [name, s.region ?? s.country].filter(Boolean).join(", ");
const counts = Object.groupBy(tides, (s) => place(s.name, s));
const label = (s: Station) =>
  counts[place(s.name, s)]!.length > 1 && s.context
    ? place(`${s.name} (${s.context})`, s)
    : place(s.name, s);

const byLabel = new Map(
  tides.map((s) => [
    label(s),
    {
      name: label(s),
      lat: round(s.latitude, 4),
      lon: round(s.longitude, 4),
      timeZone: s.timezone,
      offsets: s.offsets && { time: s.offsets.time, height: s.offsets.height },
      constituents: s.harmonic_constituents
        .filter((c) => c.amplitude > 0)
        .map((c) => [c.name, round(c.amplitude, 4), round(c.phase, 1)]),
    },
  ]),
);
await writeFile(
  "src/routes/_main-site/tool/tides/stations.json",
  JSON.stringify([...byLabel.values()]),
);
console.log(`${byLabel.size} stations`);
