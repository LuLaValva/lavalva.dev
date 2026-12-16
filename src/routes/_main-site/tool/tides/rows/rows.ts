import { SIZE, type Tide, byMonth, path } from "../chart";

export const ROWS = { height: 0.8, line: 1.5 };

export function rows(tide: Tide, height: number) {
  const rowHeight = SIZE / 12;
  return byMonth(tide).map((month, m) =>
    path(
      month.map(({ along, level }) => [
        along * SIZE,
        rowHeight * (m + 0.5 - (level - 0.5) * height),
      ]),
    ),
  );
}
