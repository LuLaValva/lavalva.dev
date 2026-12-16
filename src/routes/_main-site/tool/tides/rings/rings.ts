import { DAY, type Place, SIZE, type Tide, monthIndex, polar } from "../chart";

export const RINGS = { height: 0.8, hole: 0.3, line: 1.5 };

export function rings({ months }: Tide, height: number, hole: number): Place {
  const outer = SIZE / 2 - 10;
  const gap = (outer * (1 - hole)) / 12;
  return (time, level, offset = 0) => {
    const month = monthIndex(months, time);
    return polar(
      SIZE / 2,
      outer * hole + gap * (month + 0.5 + (level - 0.5) * height) + offset,
      (time - months[month]) / (31 * DAY),
    );
  };
}
