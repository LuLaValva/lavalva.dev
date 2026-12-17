import { type Layout, SIZE, type Tide, wrapping } from "./chart";

export const ROWS = { gap: 0.2 };

const LEFT = 16;
const EDGE = 16;
const BODY = SIZE - 2 * EDGE;

export function rows(
  tide: Tide,
  height: number,
  gap: number,
  wrap: string,
): Layout {
  const { starts, span, breaks, weight, daily, scale, offset, elapsed, index } =
    wrapping(tide, wrap);
  const last = starts.length - 1;
  const unit = BODY / starts.length;
  const pitch = Math.min(unit * (height + gap), (BODY - unit * height) / last);
  const first = EDGE + (BODY - pitch * last) / 2;
  const x = (elapsed: number) => LEFT + (elapsed / span) * (SIZE - LEFT);
  const y = (row: number) => first + pitch * row;
  const top = first - (unit * height) / 2;
  const bottom = y(last) + (unit * height) / 2;
  return {
    place(time, level) {
      const row = index(time);
      return [x(elapsed(time, row)), y(row) - unit * height * (level - 0.5)];
    },
    month: (month) => [LEFT / 2, y(index(tide.months[month]))],
    breaks,
    weight,
    daily,
    scale,
    dial: (value, side) => [
      x(offset(value)),
      side === "outer" ? top - 8 : bottom + 8,
    ],
    guide: (value) => [
      [x(offset(value)), top],
      [x(offset(value)), bottom],
    ],
  };
}
