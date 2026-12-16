export type Extreme = {
  time: number;
  level: number;
  high: boolean;
  label: string;
};
export type Tide = {
  months: number[];
  days: number[];
  levels: number[];
  extremes: Extreme[];
};
export type Place = (
  time: number,
  level: number,
  offset?: number,
) => [number, number];

export const STEP = 30 * 60000;
export const DAY = 86400000;
export const SIZE = 600;
export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function monthIndex(months: number[], time: number) {
  return Math.max(
    0,
    Math.min(
      11,
      months.findLastIndex((start) => start <= time),
    ),
  );
}

export function polar(
  center: number,
  radius: number,
  turn: number,
): [number, number] {
  const angle = 2 * Math.PI * turn - Math.PI / 2;
  return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)];
}

function path(points: [number, number][]) {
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

export function trace({ months, levels }: Tide, place: Place) {
  return months.slice(0, 12).map((start, month) => {
    const first = Math.ceil((start - months[0]) / STEP);
    const end = Math.ceil((months[month + 1] - months[0]) / STEP);
    return path(
      levels
        .slice(first, end)
        .map((level, i) => place(months[0] + (first + i) * STEP, level)),
    );
  });
}

export function dayTicks({ months, days }: Tide, place: Place) {
  return days
    .filter((day) => !months.includes(day))
    .map((day) => {
      const [x1, y1] = place(day, 0, -2);
      const [x2, y2] = place(day, 0, -5);
      return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    })
    .join("");
}
