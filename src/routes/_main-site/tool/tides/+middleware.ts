import type { Station } from "./tide";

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

export async function search(query: string) {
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
    .slice(0, 8)
    .map(({ station }) => station);
}

async function find(params: URLSearchParams, q: string) {
  const [station, ...others] = params.has("lat")
    ? [await nearest(+params.get("lat")!, +params.get("lon")!)]
    : await search(q || "San Francisco (Golden Gate), CA");
  if (!station) return null;
  return {
    name: station.name,
    lat: station.lat,
    lon: station.lon,
    others: others.map((other) => other.name),
    station,
  };
}

export type Found = Awaited<ReturnType<typeof find>>;

export default Run.ALL((ctx, next) => {
  const params = ctx.url.searchParams;
  const q = params.get("q") ?? "";
  const year = parseInt(params.get("year")!) || new Date().getFullYear();
  return next({ q, year, found: find(params, q) });
});
