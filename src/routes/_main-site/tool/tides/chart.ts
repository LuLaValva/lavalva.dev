export type Point = [number, number];
export type Extreme = {
  time: number;
  level: number;
  high: boolean;
  clock: number;
};
export type Tide = {
  months: number[];
  days: number[];
  levels: number[];
  extremes: Extreme[];
};
export type Layout = {
  place: (time: number, level: number) => Point;
  month: (month: number) => Point;
  dial?: (day: number, side: Side) => Point;
  guide?: (day: number) => [Point, Point];
  center?: Point;
  continuous?: boolean;
};

export type Side = "outer" | "inner";
export type Dial = { every: number; size: number; facing?: string };
export type Marks = {
  line?: number;
  monthFacing?: string;
  timeFacing?: string;
  months?: boolean;
  monthStyle?: string;
  monthSize?: number;
  outer?: Dial;
  inner?: Dial;
  guides?: boolean;
  times?: string;
  clock?: string;
  hours?: string;
  timeSize?: number;
  handLength?: number;
  handWidth?: number;
  timeDistance?: number;
};

export const STEP = 30 * 60000;
export const DAY = 86400000;
export const SIZE = 600;

export function monthIndex(months: number[], time: number) {
  return Math.max(
    0,
    Math.min(
      11,
      months.findLastIndex((start) => start <= time),
    ),
  );
}

export function polar(center: number, radius: number, turn: number): Point {
  const angle = 2 * Math.PI * turn - Math.PI / 2;
  return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)];
}

function path(points: Point[]) {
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

export function trace({ months, levels }: Tide, layout: Layout) {
  const point = (level: number, i: number) =>
    layout.place(months[0] + i * STEP, level);
  if (layout.continuous) return [path(levels.map(point))];
  return months.slice(0, 12).map((start, month) => {
    const first = Math.ceil((start - months[0]) / STEP);
    const end = Math.ceil((months[month + 1] - months[0]) / STEP);
    return path(
      levels.slice(first, end).map((level, i) => point(level, first + i)),
    );
  });
}

export function hands(
  [x, y]: Point,
  clock: number,
  length: number,
  tilt: number,
) {
  const hand = (turn: number, length: number) => {
    const [hx, hy] = polar(0, length, turn + tilt);
    return `M${x.toFixed(1)} ${y.toFixed(1)}l${hx.toFixed(1)} ${hy.toFixed(1)}`;
  };
  return hand(clock / 720, 1.6 * length) + hand(clock / 60, 2.6 * length);
}

export function tilt([x, y]: Point, center?: Point) {
  if (!center) return 0;
  return Math.atan2(y - center[1], x - center[0]) / (2 * Math.PI) + 0.25;
}

export function digital(clock: number, hours: string) {
  const minutes = `${clock % 60}`.padStart(2, "0");
  const hour = Math.floor(clock / 60);
  if (hours === "24h") return `${`${hour}`.padStart(2, "0")}:${minutes}`;
  return `${hour % 12 || 12}:${minutes}${hour < 12 ? "a" : "p"}`;
}
