import { type Place, SIZE, type Tide, polar } from "../chart";

export const SPIRAL = { turns: 12, height: 0.8, line: 1.5 };

export function spiral({ months }: Tide, turns: number, height: number): Place {
  const gap = (SIZE / 2 - 10) / (turns + 1);
  const span = months[12] - months[0];
  return (time, level, offset = 0) => {
    const along = (time - months[0]) / span;
    return polar(
      SIZE / 2,
      gap * (0.5 + along * turns + (level - 0.5) * height) + offset,
      along * turns,
    );
  };
}
