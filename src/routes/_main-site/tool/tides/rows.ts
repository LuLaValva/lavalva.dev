import { type Layout, SIZE, type Tide, wrapping } from "./chart";

const LETTER = 16;
const EDGE = 16;
const BODY = SIZE - 2 * EDGE;

export function rows(
  tide: Tide,
  height: number,
  wrap: string,
  label: number,
): Layout {
  const left = LETTER * label;
  const { starts, span, breaks, weight, scale, offset, elapsed, index } =
    wrapping(tide, wrap);
  const pitch = BODY / (starts.length - 1 + height);
  const x = (elapsed: number) => left + (elapsed / span) * (SIZE - left);
  const y = (row: number) => EDGE + pitch * (row + height / 2);
  return {
    place(time, level) {
      const row = index(time);
      return [x(elapsed(time, row)), y(row) - pitch * height * (level - 0.5)];
    },
    month: (month) => [left / 2, y(index(tide.months[month]))],
    breaks,
    weight,
    scale,
    dial: (value, side) => [
      x(offset(value)),
      side === "outer" ? EDGE - 8 : EDGE + BODY + 8,
    ],
    guide: (value) => [
      [x(offset(value)), EDGE],
      [x(offset(value)), EDGE + BODY],
    ],
  };
}
