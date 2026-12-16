export type Tide = { months: number[]; levels: number[] };

export const STEP = 30 * 60000;
const DAY = 86400000;

function path(points: [number, number][]) {
  const tenths = points.map(([x, y]) => [
    Math.round(x * 10),
    Math.round(y * 10),
  ]);
  return tenths
    .map(([x, y], i) => {
      if (!i) return `M${x / 10} ${y / 10}`;
      const [px, py] = tenths[i - 1];
      return `l${(x - px) / 10} ${(y - py) / 10}`;
    })
    .join("");
}

function byMonth({ months, levels }: Tide) {
  return months.slice(0, 12).map((start, month) => {
    const first = Math.ceil((start - months[0]) / STEP);
    const last = Math.floor((months[month + 1] - months[0]) / STEP);
    return levels.slice(first, last + 1).map((level, i) => ({
      along: (months[0] + (first + i) * STEP - start) / (31 * DAY),
      level,
    }));
  });
}

function polar(center: number, radius: number, turn: number): [number, number] {
  const angle = 2 * Math.PI * turn - Math.PI / 2;
  return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)];
}

export function rows(tide: Tide, height: number, width = 600, rowHeight = 40) {
  return byMonth(tide).map((month, m) =>
    path(
      month.map(({ along, level }) => [
        along * width,
        rowHeight * (m + 0.5 - (level - 0.5) * height),
      ]),
    ),
  );
}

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
