import { SIZE, type Tide, path, polar } from "../chart";

export const SPIRAL = { turns: 12, height: 0.8, line: 1.5 };

export function spiral(tide: Tide, turns: number, height: number) {
  const outer = SIZE / 2 - 10;
  const gap = outer / (turns + 1);
  const { levels } = tide;
  return path(
    levels.map((level, i) => {
      const along = i / (levels.length - 1);
      return polar(
        SIZE / 2,
        gap * (0.5 + along * turns + (level - 0.5) * height),
        along * turns,
      );
    }),
  );
}
