import { type Tide, byMonth, path } from "../chart";

export const ROWS = { height: 0.8, line: 1.5 };

export function rows(tide: Tide, height: number, width = 600, rowHeight = 40) {
  return byMonth(tide).map((month, m) =>
    path(
      month.map(({ along, level }) => [
        along * width,
        rowHeight * (m + 0.5 - (level - 0.5) * height),
      ]),
    ),
  );
}
