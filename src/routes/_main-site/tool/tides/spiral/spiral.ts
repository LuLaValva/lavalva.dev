import { type Tide, path, polar } from "../chart";

export const SPIRAL = { turns: 12, height: 0.8, line: 1.5 };

export function spiral(tide: Tide, turns: number, height: number, size = 600) {
  const outer = size / 2 - 10;
  const gap = outer / (turns + 1);
  const { levels } = tide;
  return path(
    levels.map((level, i) => {
      const along = i / (levels.length - 1);
      return polar(
        size / 2,
        gap * (0.5 + along * turns + (level - 0.5) * height),
        along * turns,
      );
    }),
  );
}
