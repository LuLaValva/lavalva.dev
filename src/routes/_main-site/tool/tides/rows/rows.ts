import { DAY, type Layout, SIZE, type Tide, monthIndex } from "../chart";

export const ROWS = { height: 0.6, line: 1.5 };

const LEFT = 16;
const TOP = 16;

export function rows({ months }: Tide, height: number): Layout {
  const rowHeight = (SIZE - TOP) / 12;
  const x = (days: number) => LEFT + (days / 31) * (SIZE - LEFT);
  return {
    place(time, level) {
      const month = monthIndex(months, time);
      return [
        x((time - months[month]) / DAY),
        TOP + rowHeight * (month + 0.5 - (level - 0.5) * height),
      ];
    },
    month: (month) => [LEFT / 2, TOP + rowHeight * (month + 0.5)],
    dial: (day) => [x(day - 0.5), TOP / 2],
  };
}
