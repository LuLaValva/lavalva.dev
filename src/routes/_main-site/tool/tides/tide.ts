// Equilibrium tide: the height the ocean would take if it responded
// instantly to the Moon's and Sun's pull. Pure astronomy, no station data,
// so it gets the daily rhythm and spring/neap cycle but not local lag.

const RAD = Math.PI / 180;
const OBLIQUITY = 23.4397 * RAD;
// The Sun's tidal pull relative to the Moon's at mean distances.
const SUN_WEIGHT = 0.46;

function equatorial(lon: number, lat: number) {
  return {
    ra: Math.atan2(
      Math.sin(lon) * Math.cos(OBLIQUITY) - Math.tan(lat) * Math.sin(OBLIQUITY),
      Math.cos(lon),
    ),
    dec: Math.asin(
      Math.sin(lat) * Math.cos(OBLIQUITY) +
        Math.cos(lat) * Math.sin(OBLIQUITY) * Math.sin(lon),
    ),
  };
}

// Tide-raising term for one body: (cos²Z − ⅓), scaled by its pull.
function pull(
  body: { ra: number; dec: number },
  weight: number,
  sidereal: number,
  lat: number,
) {
  const cosZ =
    Math.sin(lat) * Math.sin(body.dec) +
    Math.cos(lat) * Math.cos(body.dec) * Math.cos(sidereal - body.ra);
  return weight * (cosZ * cosZ - 1 / 3);
}

/** Relative tide height (roughly −0.5…1) at `time` for a place in degrees. */
export function tideHeight(time: number, latDeg: number, lonDeg: number) {
  const d = time / 86400000 - 10957.5; // days since J2000
  const lat = latDeg * RAD;
  const sidereal = (280.16 + 360.9856235 * d + lonDeg) * RAD;

  const g = (357.528 + 0.9856003 * d) * RAD;
  const sunLon =
    (280.46 + 0.9856474 * d) * RAD +
    (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const sunDist = 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);

  const M = (134.963 + 13.064993 * d) * RAD;
  const F = (93.272 + 13.22935 * d) * RAD;
  const moonLon = (218.316 + 13.176396 * d) * RAD + 6.289 * RAD * Math.sin(M);
  const moonLat = 5.128 * RAD * Math.sin(F);
  const moonDist = (385001 - 20905 * Math.cos(M)) / 384400;

  return (
    pull(equatorial(moonLon, moonLat), moonDist ** -3, sidereal, lat) +
    pull(equatorial(sunLon, 0), SUN_WEIGHT * sunDist ** -3, sidereal, lat)
  );
}

/** One SVG path per month of `year`, each a row of a `width`×`rowHeight` grid. */
export function monthPaths(
  year: number,
  lat: number,
  lon: number,
  width: number,
  rowHeight: number,
) {
  const HOUR = 3600000;
  return Array.from({ length: 12 }, (_, month) => {
    const start = Date.UTC(year, month, 1);
    const end = Date.UTC(year, month + 1, 1);
    const pxPerMs = width / (31 * 86400000);
    const mid = rowHeight * (month + 0.5);
    let d = "";
    for (let t = start; t <= end; t += HOUR) {
      const x = (t - start) * pxPerMs;
      const y = mid - tideHeight(t, lat, lon) * rowHeight * 0.6;
      d += `${d ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  });
}
