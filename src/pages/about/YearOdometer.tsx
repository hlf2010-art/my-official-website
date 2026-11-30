import { forwardRef, useImperativeHandle, useRef } from 'react';

export interface YearOdometerHandle {
  /** Fractional year — strips sit between digits mid-roll. */
  setYear: (year: number) => void;
}

interface Props {
  fontSize: number;
}

/* Mechanical four-digit year counter. Each column carries a 0–9 strip with a
 * repeated 0 at the tail, so a fractional offset renders the roll between
 * 9 and 0 seamlessly. Driven imperatively from the scrub timeline — no
 * React re-render per scroll frame.
 *
 * Rows are 1.3em with pixel heights: Cormorant's ascenders paint outside a
 * 1em line box, and with em rows the neighboring digits bled into the
 * window. */
const YearOdometer = forwardRef<YearOdometerHandle, Props>(function YearOdometer(
  { fontSize },
  ref
) {
  const stripsRef = useRef<(HTMLDivElement | null)[]>([]);
  const rowH = Math.round(fontSize * 1.3);

  useImperativeHandle(ref, () => ({
    setYear: (year: number) => {
      /* Cascading carry: a wheel rests cleanly on its digit and only rolls
       * while the wheels below it are flipping — 1994 reads 1-9-9-4, and the
       * nines only start to creep at 1999.x. */
      for (let k = 0; k < 4; k++) {
        const strip = stripsRef.current[k];
        if (!strip) continue;
        const pow = Math.pow(10, 3 - k);
        const digit = Math.floor(year / pow) % 10;
        let frac = 0;
        if (pow === 1) {
          frac = year - Math.floor(year);
        } else {
          const lower = year % pow;
          frac = Math.min(1, Math.max(0, lower - (pow - 1)));
        }
        strip.style.transform = `translateY(${-(digit + frac) * rowH}px)`;
      }
    },
  }));

  return (
    <div
      aria-hidden="true"
      className="font-serif-display"
      style={{
        display: 'flex',
        fontSize,
        lineHeight: 1,
        color: '#EDEAE3',
        fontWeight: 300,
        letterSpacing: '0.04em',
        userSelect: 'none',
      }}
    >
      {[0, 1, 2, 3].map((k) => (
        <div
          key={k}
          style={{
            height: rowH,
            overflow: 'hidden',
            width: '0.66em',
            textAlign: 'center',
            /* feathered window: a digit mid-roll fades out at the edge like a
               real counter wheel instead of being sliced by a hard line */
            maskImage: 'linear-gradient(180deg, transparent 0, #000 22%, #000 78%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(180deg, transparent 0, #000 22%, #000 78%, transparent 100%)',
          }}
        >
          <div
            ref={(el) => {
              stripsRef.current[k] = el;
            }}
            style={{ willChange: 'transform' }}
          >
            {'01234567890'.split('').map((d, i) => (
              <div key={i} style={{ height: rowH, lineHeight: `${rowH}px` }}>
                {d}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
});

export default YearOdometer;
