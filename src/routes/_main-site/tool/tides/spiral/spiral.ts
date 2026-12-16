import { type Layout, SIZE, type Tide, polar } from "../chart";

export const SPIRAL = { turns: 16, height: 0.8, core: 0.25, line: 1.5 };

const CENTER = SIZE / 2;
const OUTER = CENTER - 10;

export function spiral(
  { months }: Tide,
  turns: number,
  height: number,
  core: number,
): Layout {
  const inner = OUTER * core;
  const pitch = (OUTER - inner) / (turns + 0.5);
  const growth = pitch / (2 * Math.PI);
  const end = 2 * Math.PI * turns;
  const length = inner * end + (growth * end * end) / 2;
  const span = months[12] - months[0];
  const angle = (time: number) => {
    const along = ((time - months[0]) / span) * length;
    return (Math.sqrt(inner * inner + 2 * growth * along) - inner) / growth;
  };
  const place = (time: number, level: number) => {
    const theta = angle(time);
    return polar(
      CENTER,
      inner + growth * theta + pitch * (level - 0.5) * height,
      theta / (2 * Math.PI),
    );
  };
  return {
    place,
    month: (month) => place(months[month], 0.5),
    continuous: true,
  };
}
