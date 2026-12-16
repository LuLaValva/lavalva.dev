import { DAY, type Layout, SIZE, type Tide, monthIndex, polar } from "../chart";

export const RINGS = { height: 0.8, hole: 0.3, line: 1.5 };

const CENTER = SIZE / 2;
const OUTER = CENTER - 24;

export function rings({ months }: Tide, height: number, hole: number): Layout {
  const gap = (OUTER * (1 - hole)) / 12;
  const radius = (month: number) => OUTER * hole + gap * (month + 0.5);
  return {
    place(time, level) {
      const month = monthIndex(months, time);
      return polar(
        CENTER,
        radius(month) + gap * (level - 0.5) * height,
        (time - months[month]) / (32 * DAY),
      );
    },
    month: (month) => polar(CENTER, radius(month), -0.5 / 32),
    dial: (day) => polar(CENTER, OUTER + 12, (day - 0.5) / 32),
  };
}
