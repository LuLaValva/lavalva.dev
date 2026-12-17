import { type Layout, SIZE, type Tide, polar, wrapping } from "./chart";

const CENTER = SIZE / 2;
const OUTER = CENTER - 24;

export function rings(
  tide: Tide,
  height: number,
  hole: number,
  rotate: number,
  wrap: string,
  labelled: boolean,
): Layout {
  const { starts, span, breaks, weight, scale, offset, elapsed, index } =
    wrapping(tide, wrap);
  const inner = OUTER * hole;
  const pitch = (OUTER - inner) / (starts.length - 1 + height);
  const radius = (ring: number) => inner + pitch * (ring + height / 2);
  const circle = (span * (labelled ? 32 : 31.3)) / 31;
  const turn = (elapsed: number) =>
    rotate + (elapsed + (circle - span) / 2) / circle;
  return {
    place(time, level) {
      const ring = index(time);
      return polar(
        CENTER,
        radius(ring) + pitch * height * (level - 0.5),
        turn(elapsed(time, ring)),
      );
    },
    month: (month) => polar(CENTER, radius(index(tide.months[month])), rotate),
    breaks,
    weight,
    scale,
    dial: (value, side) =>
      polar(
        CENTER,
        side === "outer" ? OUTER + 12 : inner - 8,
        turn(offset(value)),
      ),
    guide: (value) => [
      polar(CENTER, inner, turn(offset(value))),
      polar(CENTER, OUTER, turn(offset(value))),
    ],
    center: [CENTER, CENTER],
  };
}
