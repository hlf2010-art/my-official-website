/**
 * The journey timeline — one scroll-progress value in, everything out.
 *
 * The map canvas, the odometer year and the side-column copy all read from
 * the same derived state, so space (arcs) and time (years) can never drift
 * apart. Timeline layout (fractions of total hero scroll):
 *
 *   0.00–0.08  hold Nanjing      1994
 *   0.08–0.30  leg 0  南京→罗利   1994→2011
 *   0.30–0.38  hold Raleigh      2011
 *   0.38–0.57  leg 1  罗利→旧金山 2011→2013
 *   0.57–0.65  hold San Francisco 2013
 *   0.65–0.88  leg 2  旧金山→上海 2013→2018
 *   0.88–1.00  hold Shanghai     2018 → present
 */

export type JourneyStop =
  | { type: 'hold'; city: number; start: number; end: number }
  | { type: 'leg'; leg: number; start: number; end: number };

export const JOURNEY_STOPS: JourneyStop[] = [
  { type: 'hold', city: 0, start: 0.0, end: 0.08 },
  { type: 'leg', leg: 0, start: 0.08, end: 0.3 },
  { type: 'hold', city: 1, start: 0.3, end: 0.38 },
  { type: 'leg', leg: 1, start: 0.38, end: 0.57 },
  { type: 'hold', city: 2, start: 0.57, end: 0.65 },
  { type: 'leg', leg: 2, start: 0.65, end: 0.88 },
  { type: 'hold', city: 3, start: 0.88, end: 1.0 },
];

export interface DerivedJourney {
  /** Fractional year — the odometer rolls through the digits mid-flight. */
  year: number;
  /** Per-leg draw progress, 0..1. */
  legs: [number, number, number];
  /** Per-city arrival pulse, 0..1 (ring expands while holding a city). */
  pulses: [number, number, number, number];
  /** City whose chapter is currently on stage. */
  activeCity: number;
  /** True in the last stretch of the final hold — "至今 / Present". */
  present: boolean;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export function deriveJourney(p: number, years: number[]): DerivedJourney {
  const legs: [number, number, number] = [0, 0, 0];
  const pulses: [number, number, number, number] = [0, 0, 0, 0];
  let year = years[0];
  let activeCity = 0;
  let present = false;

  const stop = JOURNEY_STOPS.find((s) => p < s.end) ?? JOURNEY_STOPS[JOURNEY_STOPS.length - 1];

  /* Every leg before the current stop is fully drawn; every city before it
   * has already arrived (pulse settled at 1). */
  for (const s of JOURNEY_STOPS) {
    if (s === stop) break;
    if (s.type === 'leg') legs[s.leg] = 1;
    else pulses[s.city] = 1;
  }

  if (stop.type === 'leg') {
    const t = smooth(Math.min(1, Math.max(0, (p - stop.start) / (stop.end - stop.start))));
    legs[stop.leg] = t;
    year = years[stop.leg] + (years[stop.leg + 1] - years[stop.leg]) * t;
    /* While flying, the destination city is the chapter being announced. */
    activeCity = stop.leg + 1;
    pulses[activeCity] = 0;
  } else {
    const holdT = Math.min(1, Math.max(0, (p - stop.start) / (stop.end - stop.start)));
    activeCity = stop.city;
    year = years[stop.city];
    pulses[stop.city] = Math.min(1, holdT * 1.6); /* ring expands, then rests */
    if (stop.city === 3 && holdT > 0.45) present = true;
  }

  return { year, legs, pulses, activeCity, present };
}

/** Scroll fraction that lands a given city's chapter center stage. */
export function progressForCity(city: number): number {
  const stop = JOURNEY_STOPS.find((s) => s.type === 'hold' && s.city === city);
  return stop ? (stop.start + stop.end) / 2 : 0;
}
