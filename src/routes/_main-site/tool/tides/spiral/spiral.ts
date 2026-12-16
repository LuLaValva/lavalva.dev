import { type Layout, SIZE, type Tide, polar } from "../chart";

export const SPIRAL = { length: 30, height: 0.8, core: 0.25, rotate: 0 };

const CENTER = SIZE / 2;
const OUTER = CENTER - 10;

export function spiral(
  { months }: Tide,
  length: number,
  height: number,
  core: number,
  rotate: number,
): Layout {
  const inner = OUTER * core;
  const total = length * SIZE;
  const a = Math.PI / (2 * total);
  const outer =
    (Math.sqrt(1 + 4 * a * (OUTER + a * inner * inner)) - 1) / (2 * a);
  const end = (2 * total) / (inner + outer);
  const growth = (outer - inner) / end;
  const pitch = 2 * Math.PI * growth;
  const span = months[12] - months[0];
  const place = (time: number, level: number) => {
    const along = ((time - months[0]) / span) * total;
    const theta = growth
      ? (Math.sqrt(inner * inner + 2 * growth * along) - inner) / growth
      : along / inner;
    return polar(
      CENTER,
      inner + growth * theta + pitch * (level - 0.5) * height,
      rotate + theta / (2 * Math.PI),
    );
  };
  return {
    place,
    month: (month) => place(months[month], 0.5),
    center: [CENTER, CENTER],
    continuous: true,
  };
}
