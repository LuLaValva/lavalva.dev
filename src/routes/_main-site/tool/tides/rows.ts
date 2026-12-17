import { DAY, type Layout, SIZE, type Tide, monthIndex } from "./chart";

export const ROWS = { gap: 0.2 };

const LEFT = 16;
const EDGE = 16;
const BODY = SIZE - 2 * EDGE;

export function rows({ months }: Tide, height: number, gap: number): Layout {
  const unit = BODY / 12;
  const pitch = unit * (height + gap);
  const first = EDGE + (BODY - pitch * 11) / 2;
  const x = (days: number) => LEFT + (days / 31) * (SIZE - LEFT);
  const y = (month: number) => first + pitch * month;
  return {
    place(time, level) {
      const month = monthIndex(months, time);
      return [
        x((time - months[month]) / DAY),
        y(month) - unit * height * (level - 0.5),
      ];
    },
    month: (month) => [LEFT / 2, y(month)],
    dial: (day, side) => [
      x(day - 1),
      side === "outer"
        ? first - unit * (height / 2 + 0.35)
        : y(11) + unit * (height / 2 + 0.35),
    ],
    guide: (day) => [
      [x(day - 1), first - (unit * height) / 2],
      [x(day - 1), y(11) + (unit * height) / 2],
    ],
  };
}
