import { SIZE, type Tide, byMonth, path, polar } from "../chart";

export const RINGS = { height: 0.8, hole: 0.3, line: 1.5 };

export function rings(tide: Tide, height: number, hole: number) {
  const outer = SIZE / 2 - 10;
  const gap = (outer * (1 - hole)) / 12;
  return byMonth(tide).map((month, m) =>
    path(
      month.map(({ along, level }) =>
        polar(
          SIZE / 2,
          outer * hole + gap * (m + 0.5 + (level - 0.5) * height),
          along,
        ),
      ),
    ),
  );
}
