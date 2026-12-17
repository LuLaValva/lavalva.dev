import { DAY, type Layout, SIZE, type Tide, monthIndex, polar } from "./chart";

const CENTER = SIZE / 2;
const OUTER = CENTER - 24;

export function rings(
  { months }: Tide,
  height: number,
  hole: number,
  rotate: number,
  labelled = true,
): Layout {
  const gap = (OUTER * (1 - hole)) / 12;
  const radius = (month: number) => OUTER * hole + gap * (month + 0.5);
  const span = labelled ? 32 : 31.3;
  const turn = (days: number) => rotate + (days + (span - 31) / 2) / span;
  return {
    place(time, level) {
      const month = monthIndex(months, time);
      return polar(
        CENTER,
        radius(month) + gap * (level - 0.5) * height,
        turn((time - months[month]) / DAY),
      );
    },
    month: (month) => polar(CENTER, radius(month), rotate),
    dial: (day, side) =>
      polar(
        CENTER,
        side === "outer" ? OUTER + 12 : radius(0) - gap / 2 - 8,
        turn(day - 1),
      ),
    guide: (day) => [
      polar(CENTER, radius(0) - gap / 2, turn(day - 1)),
      polar(CENTER, radius(11) + gap / 2, turn(day - 1)),
    ],
    center: [CENTER, CENTER],
  };
}
