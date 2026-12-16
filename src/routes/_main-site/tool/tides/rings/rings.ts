import { type Tide, byMonth, path, polar } from "../chart";

export const RINGS = { height: 0.8, hole: 0.3, line: 1.5 };

export function rings(tide: Tide, height: number, hole: number, size = 600) {
  const outer = size / 2 - 10;
  const gap = (outer * (1 - hole)) / 12;
  return byMonth(tide).map((month, m) =>
    path(
      month.map(({ along, level }) =>
        polar(
          size / 2,
          outer * hole + gap * (m + 0.5 + (level - 0.5) * height),
          along,
        ),
      ),
    ),
  );
}
