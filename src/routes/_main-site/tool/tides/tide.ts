import {
  type ExtremeOffsets,
  createTidePredictor,
} from "@neaps/tide-predictor";
import { DAY, STEP, type Tide } from "./chart";

export type Station = {
  name: string;
  lat: number;
  lon: number;
  timeZone: string;
  offsets?: ExtremeOffsets;
  constituents: [name: string, amplitude: number, phase: number][];
};

function wallClock(time: number, timeZone: string) {
  return Date.parse(
    new Date(time).toLocaleString("sv-SE", { timeZone }).replace(" ", "T") +
      "Z",
  );
}

function midnight(year: number, month: number, day: number, timeZone: string) {
  const utc = Date.UTC(year, month, day);
  const guess = utc - (wallClock(utc, timeZone) - utc);
  return utc - (wallClock(guess, timeZone) - guess);
}

export function yearTide(station: Station, year: number): Tide {
  const { constituents, offsets, timeZone } = station;
  const months = Array.from({ length: 13 }, (_, month) =>
    midnight(year, month, 1, timeZone),
  );
  const days = Array.from({ length: 366 }, (_, day) =>
    midnight(year, 0, day + 1, timeZone),
  ).filter((day) => day < months[12]);
  const predictor = createTidePredictor(
    constituents.map(([name, amplitude, phase]) => ({
      name,
      amplitude,
      phase,
    })),
  );
  const span = {
    start: new Date(months[0]),
    end: new Date(months[12]),
    offsets,
  };
  const levels = predictor
    .getTimelinePrediction({ ...span, timeFidelity: STEP / 1000 })
    .map((p) => p.level);
  const low = Math.min(...levels);
  const range = Math.max(...levels) - low;
  const scale = (level: number) =>
    Math.round(((level - low) / range) * 1000) / 1000;

  return {
    months,
    days,
    weekday: new Date(Date.UTC(year, 0, 1)).getUTCDay(),
    levels: levels.map(scale),
    extremes: predictor.getExtremesPrediction(span).map((e) => ({
      time: e.time.getTime(),
      level: scale(e.level),
      high: e.high,
      clock:
        Math.round(
          (((wallClock(e.time.getTime(), timeZone) % DAY) + DAY) % DAY) / 60000,
        ) % 1440,
    })),
  };
}
