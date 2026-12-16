export type Tide = { months: number[]; levels: number[] };

export const STEP = 30 * 60000;
export const SIZE = 600;
const DAY = 86400000;

export function path(points: [number, number][]) {
  const tenths = points.map(([x, y]) => [
    Math.round(x * 10),
    Math.round(y * 10),
  ]);
  return tenths
    .map(([x, y], i) => {
      if (!i) return `M${x / 10} ${y / 10}`;
      const [px, py] = tenths[i - 1];
      return `l${(x - px) / 10} ${(y - py) / 10}`;
    })
    .join("");
}

export function byMonth({ months, levels }: Tide) {
  return months.slice(0, 12).map((start, month) => {
    const first = Math.ceil((start - months[0]) / STEP);
    const last = Math.floor((months[month + 1] - months[0]) / STEP);
    return levels.slice(first, last + 1).map((level, i) => ({
      along: (months[0] + (first + i) * STEP - start) / (31 * DAY),
      level,
    }));
  });
}

export function polar(
  center: number,
  radius: number,
  turn: number,
): [number, number] {
  const angle = 2 * Math.PI * turn - Math.PI / 2;
  return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)];
}
