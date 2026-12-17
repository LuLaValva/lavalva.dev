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
  weekday: number;
  levels: number[];
  extremes: Extreme[];
};
export type Layout = {
  place: (time: number, level: number) => Point;
  month: (month: number) => Point;
  breaks: number[];
  scale?: number[];
  dial?: (value: number, side: Side) => Point;
  guide?: (value: number) => [Point, Point];
  center?: Point;
  weight?: number;
  daily?: boolean;
};

export type Side = "outer" | "inner";
export type Dial = { every: number; size: number; facing?: string };
export type Marks = {
  line?: number;
  draw?: string;
  weekColors?: string[];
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
  timeAlign?: string;
};

export const STEP = 30 * 60000;
export const DAY = 86400000;
export const SIZE = 600;

const HOUR = 3600000;
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export function wrapping({ months, days }: Tide, wrap: string) {
  const byDay = wrap === "day";
  const starts = byDay ? days : months.slice(0, 12);
  const span = byDay ? DAY : 31 * DAY;
  const breaks = [...starts, months[12]];
  return {
    starts,
    span,
    breaks,
    weight: Math.sqrt(12 / starts.length),
    daily: byDay,
    scale: byDay ? HOURS : DAYS,
    offset: (value: number) => (byDay ? value * HOUR : (value - 1) * DAY),
    elapsed(time: number, i: number) {
      const length = byDay ? breaks[i + 1] - starts[i] : span;
      return ((time - starts[i]) / length) * span;
    },
    index(time: number) {
      let i = Math.floor((time - starts[0]) / span);
      i = Math.max(0, Math.min(starts.length - 1, i));
      while (i > 0 && starts[i] > time) i--;
      while (i < starts.length - 1 && starts[i + 1] <= time) i++;
      return i;
    },
  };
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

export function trace(
  { months, levels }: Tide,
  { breaks, place }: Layout,
  ribbon = false,
) {
  return breaks.slice(0, -1).map((start, i) => {
    const first = Math.ceil((start - months[0]) / STEP);
    const end = Math.ceil((breaks[i + 1] - months[0]) / STEP);
    const samples = levels
      .slice(first, end)
      .map((level, j): Point => [months[0] + (first + j) * STEP, level]);
    if (end < levels.length) samples.push([breaks[i + 1] - 1, levels[end]]);
    if (!ribbon)
      return path(samples.map(([time, level]) => place(time, level)));
    const top = samples.map(([time, level]) => place(time, 0.5 + level / 2));
    const bottom = samples.map(([time, level]) => place(time, 0.5 - level / 2));
    return `${path([...top, ...bottom.reverse()])}Z`;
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
