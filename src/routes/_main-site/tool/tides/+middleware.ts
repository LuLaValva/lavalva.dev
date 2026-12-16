import { nearest, search, yearTide } from "./tide";

async function find(params: URLSearchParams, q: string, year: number) {
  const [station, ...others] = params.has("lat")
    ? [await nearest(+params.get("lat")!, +params.get("lon")!)]
    : await search(q || "San Francisco (Golden Gate), CA");
  if (!station) return null;
  return {
    name: station.name,
    lat: station.lat,
    lon: station.lon,
    others: others.map((other) => other.name),
    tide: yearTide(station, year),
  };
}

export type Found = Awaited<ReturnType<typeof find>>;

export default Run.ALL((ctx, next) => {
  const params = ctx.url.searchParams;
  const q = params.get("q") ?? "";
  const year = parseInt(params.get("year")!) || new Date().getFullYear();
  const place = new URLSearchParams(
    [...params].filter(([key]) => ["q", "lat", "lon", "year"].includes(key)),
  );
  return next({
    q,
    year,
    search: `${place}` && `?${place}`,
    found: find(params, q, year),
  });
});
