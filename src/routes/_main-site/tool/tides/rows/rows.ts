import { DAY, type Place, SIZE, type Tide, monthIndex } from "../chart";

export const ROWS = { height: 0.6, line: 1.5 };

const GUTTER = 30;

export function rows({ months }: Tide, height: number): Place {
  const rowHeight = SIZE / 12;
  return (time, level, offset = 0) => {
    const month = monthIndex(months, time);
    return [
      GUTTER + ((time - months[month]) / (31 * DAY)) * (SIZE - GUTTER),
      rowHeight * (month + 0.5 - (level - 0.5) * height) - offset,
    ];
  };
}
