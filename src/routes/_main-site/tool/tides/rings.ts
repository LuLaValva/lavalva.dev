import { DAY, type Layout, SIZE, type Tide, polar, wrapping } from "./chart";

const CENTER = SIZE / 2;
const OUTER = CENTER - 24;

export function rings(
  tide: Tide,
  height: number,
  hole: number,
  rotate: number,
  wrap: string,
  labelled = true,
): Layout {
  const { starts, span, breaks, weight, daily, scale, offset, elapsed, index } =
    wrapping(tide, wrap);
  const last = starts.length - 1;
  const gap = (OUTER * (1 - hole)) / starts.length;
  const radius = (ring: number) => OUTER * hole + gap * (ring + 0.5);
  const circle = wrap === "day" ? span : (labelled ? 32 : 31.3) * DAY;
  const turn = (elapsed: number) =>
    rotate + (elapsed + (circle - span) / 2) / circle;
  return {
    place(time, level) {
      const ring = index(time);
      return polar(
        CENTER,
        radius(ring) + gap * (level - 0.5) * height,
        turn(elapsed(time, ring)),
      );
    },
    month: (month) => polar(CENTER, radius(index(tide.months[month])), rotate),
    breaks,
    weight,
    daily,
    scale,
    dial: (value, side) =>
      polar(
        CENTER,
        side === "outer" ? OUTER + 12 : radius(0) - gap / 2 - 8,
        turn(offset(value)),
      ),
    guide: (value) => [
      polar(CENTER, radius(0) - gap / 2, turn(offset(value))),
      polar(CENTER, radius(last) + gap / 2, turn(offset(value))),
    ],
    center: [CENTER, CENTER],
  };
}
