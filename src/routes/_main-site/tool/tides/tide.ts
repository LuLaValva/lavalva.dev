import { createTidePredictor } from "@neaps/tide-predictor";

type Offsets = Parameters<
  ReturnType<typeof createTidePredictor>["getTimelinePrediction"]
>[0]["offsets"];
export type Station = {
  name: string;
  lat: number;
  lon: number;
  timeZone: string;
  offsets?: Offsets;
  constituents: [name: string, amplitude: number, phase: number][];
};
export type Point = { time: number; level: number };

const DAY = 86400000;

const loadStations = async () =>
  (await import("./stations.json")).default as Station[];

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export async function nearest(lat: number, lon: number) {
  const cosLat = Math.cos((lat * Math.PI) / 180);
  const distance = (s: Station) =>
    (s.lat - lat) ** 2 + ((((s.lon - lon + 540) % 360) - 180) * cosLat) ** 2;
  return (await loadStations()).reduce((a, b) =>
    distance(b) < distance(a) ? b : a,
  );
}

export async function search(query: string, limit = 8) {
  const exact = fold(query.trim());
  const words = exact.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const rank = (name: string) =>
    name === exact ? 0 : name.startsWith(words[0]) ? 1 : 2;
  return (await loadStations())
    .map((station) => ({ station, name: fold(station.name) }))
    .filter(({ name }) => words.length && words.every((w) => name.includes(w)))
    .sort(
      (a, b) => rank(a.name) - rank(b.name) || a.name.length - b.name.length,
    )
    .slice(0, limit)
    .map(({ station }) => station);
}

export function predict(
  { constituents, offsets }: Station,
  start: number,
  end: number,
  stepMinutes = 30,
): Point[] {
  return createTidePredictor(
    constituents.map(([name, amplitude, phase]) => ({
      name,
      amplitude,
      phase,
    })),
  )
    .getTimelinePrediction({
      start: new Date(start),
      end: new Date(end),
      timeFidelity: stepMinutes * 60,
      offsets,
    })
    .map((p) => ({ time: p.time.getTime(), level: p.level }));
}

export function monthStart(year: number, month: number, timeZone: string) {
  const utc = Date.UTC(year, month, 1);
  const local = Date.parse(
    new Date(utc).toLocaleString("sv-SE", { timeZone }).replace(" ", "T") + "Z",
  );
  return utc - (local - utc);
}

export function monthRows(
  station: Station,
  year: number,
  width: number,
  rowHeight: number,
) {
  const starts = Array.from({ length: 13 }, (_, month) =>
    monthStart(year, month, station.timeZone),
  );
  const points = predict(station, starts[0], starts[12]);
  const levels = points.map((p) => p.level);
  const low = Math.min(...levels);
  const range = Math.max(...levels) - low;

  return starts.slice(0, 12).map((start, month) => {
    const tenths = points
      .filter((p) => p.time >= start && p.time <= starts[month + 1])
      .map((p) => [
        Math.round(((p.time - start) / (31 * DAY)) * width * 10),
        Math.round(
          rowHeight * (month + 0.9 - (0.8 * (p.level - low)) / range) * 10,
        ),
      ]);
    return tenths
      .map(([x, y], i) => {
        if (!i) return `M${x / 10} ${y / 10}`;
        const [px, py] = tenths[i - 1];
        return `l${(x - px) / 10} ${(y - py) / 10}`;
      })
      .join("");
  });
}
