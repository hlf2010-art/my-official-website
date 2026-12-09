import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import journeyMap from '../../data/journeyMap';
import type { DerivedJourney } from './journeyMath';

export interface JourneyCanvasHandle {
  draw: (state: DerivedJourney) => void;
}

interface CityLabel {
  id: string;
  name: string;
  latin: string;
  coords: string;
}

interface Props {
  cities: CityLabel[];
  clusterLabel: string;
  /** Breathing glow + orbiting cluster ring. Off under reduced motion. */
  ambient: boolean;
  onCityClick?: (cityIndex: number) => void;
}

/* Per-city label anchors — Nanjing/Shanghai sit 13 map-units apart, so
 * Nanjing keeps the classic above/below block while Shanghai's whole block
 * drops below its dot (dy, in SU multiples), opening the pair vertically.
 * Raleigh hugs the right edge of the frame, so its label opens left. */
const LABEL_ANCHORS: Record<string, { side: 'left' | 'right'; dy: number }> = {
  nanjing: { side: 'left', dy: -14 },
  shanghai: { side: 'right', dy: 34 },
  raleigh: { side: 'left', dy: 0 },
  sanfrancisco: { side: 'left', dy: 0 },
};

/* Corridor-mode slots (narrow screens): at corridor scale a three-line label
 * runs ~240 map units wide, but the two US dots sit only ~200 units apart,
 * so side-fanning makes their blocks interleave. Instead both US labels
 * right-align to a shared callout column over the Atlantic at staggered
 * heights — the classic dense-coast solution. Values are [tx, cy] in map
 * units (block's right edge / vertical center). */
const CORRIDOR_SLOTS: Record<string, [number, number]> = {
  sanfrancisco: [1470, 310],
  raleigh: [1470, 480],
};

const TEAL = '200,199,187';
const INK = '237, 234, 227';
const MONO = `'Geist Mono', 'SF Mono', Menlo, monospace`;

/* Canvas has no letter-spacing — draw the latin caption glyph by glyph. */
function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: 'left' | 'right'
) {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cursor = align === 'right' ? x - total : x;
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, cursor, y);
    cursor += widths[i] + spacing;
  });
}

const JourneyCanvas = forwardRef<JourneyCanvasHandle, Props>(function JourneyCanvas(
  { cities, clusterLabel, ambient, onCityClick },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<DerivedJourney | null>(null);
  const hoverRef = useRef(-1);
  const breathRef = useRef(0);
  const orbitRef = useRef(0);
  /* Fit transform: map units -> css px */
  const fitRef = useRef({ scale: 1, ox: 0, oy: 0, labels: true, corridor: false });
  const dotsRef = useRef<Float32Array | null>(null);

  if (!dotsRef.current) {
    dotsRef.current = new Float32Array(journeyMap.dots);
  }

  const draw = useCallback(
    (state: DerivedJourney) => {
      stateRef.current = state;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const { scale, ox, oy } = fitRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      const SU = 1 / scale; // one screen pixel in map units
      const breath = breathRef.current;

      /* ——— land dot cloud ——— */
      const dots = dotsRef.current!;
      const ds = 1.35 * SU;
      ctx.fillStyle = `rgba(${INK},0.17)`;
      for (let i = 0; i < dots.length; i += 2) {
        ctx.fillRect(dots[i] - ds / 2, dots[i + 1] - ds / 2, ds, ds);
      }

      /* ——— origin/terminus ring: Nanjing and Shanghai, 300 km apart ——— */
      const ringAlpha = state.pulses[3];
      const na = journeyMap.cities.nanjing;
      const sh = journeyMap.cities.shanghai;
      if (ringAlpha > 0 && na && sh) {
        const mx = (na[0] + sh[0]) / 2;
        const my = (na[1] + sh[1]) / 2;
        const r = Math.hypot(sh[0] - na[0], sh[1] - na[1]) / 2 + 16 * SU;
        ctx.save();
        ctx.setLineDash([3 * SU, 4 * SU]);
        ctx.lineDashOffset = -orbitRef.current * SU;
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${TEAL},${0.55 * ringAlpha})`;
        ctx.lineWidth = 1 * SU;
        ctx.stroke();
        ctx.restore();
        if (fitRef.current.labels) {
          ctx.font = `${8 * SU}px ${MONO}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = `rgba(${TEAL},${0.8 * ringAlpha})`;
          if (fitRef.current.corridor) {
            /* Below the whole cluster: at corridor scale Shanghai's fan
             * occupies the ring's immediate six o'clock. */
            ctx.fillText(clusterLabel, mx, 500);
          } else {
            /* Ends at the ring's six o'clock and runs left: Shanghai's
             * label block opens to the right of its dot, so a centred
             * caption ran into the city name. */
            ctx.textAlign = 'right';
            ctx.fillText(clusterLabel, mx + 2 * SU, my + r + 14 * SU);
          }
        }
      }

      /* ——— great-circle legs ——— */
      journeyMap.legs.forEach((leg, li) => {
        const t = state.legs[li];
        if (t <= 0) return;
        const totalPts = leg.segments.reduce((n, s) => n + s.length / 2, 0);
        let budget = t * (totalPts - 1);
        const active = t < 1;

        /* head position (for the comet gradient + traveler) */
        const all = leg.segments.flat();
        const n = all.length / 2;
        const fi = Math.min(n - 1, Math.max(0, t * (n - 1)));
        const i0 = Math.floor(fi);
        const i1 = Math.min(n - 1, i0 + 1);
        const f = fi - i0;
        const hx = all[i0 * 2] + (all[i1 * 2] - all[i0 * 2]) * f;
        const hy = all[i0 * 2 + 1] + (all[i1 * 2 + 1] - all[i0 * 2 + 1]) * f;

        /* comet gradient along the chord: faint tail, bright head */
        const tailX = all[0];
        const tailY = all[1];
        const grad = ctx.createLinearGradient(tailX, tailY, hx, hy);
        if (active) {
          grad.addColorStop(0, `rgba(${TEAL},0.06)`);
          grad.addColorStop(0.65, `rgba(${TEAL},0.5)`);
          grad.addColorStop(1, `rgba(${TEAL},0.95)`);
        } else {
          grad.addColorStop(0, `rgba(${TEAL},0.3)`);
          grad.addColorStop(1, `rgba(${TEAL},0.5)`);
        }
        const glowGrad = ctx.createLinearGradient(tailX, tailY, hx, hy);
        glowGrad.addColorStop(0, `rgba(${TEAL},0)`);
        glowGrad.addColorStop(1, `rgba(${TEAL},${active ? 0.2 : 0.08})`);

        for (const seg of leg.segments) {
          const segPts = seg.length / 2;
          const take = Math.min(segPts - 1, budget);
          if (take <= 0) break;
          budget -= take;
          const head = Math.max(1, Math.floor(take));
          ctx.beginPath();
          ctx.moveTo(seg[0], seg[1]);
          for (let i = 1; i <= head; i++) ctx.lineTo(seg[i * 2], seg[i * 2 + 1]);
          /* fractional tail for a silky head */
          if (take > head && head + 1 < segPts) {
            const fr = take - head;
            ctx.lineTo(
              seg[head * 2] + (seg[(head + 1) * 2] - seg[head * 2]) * fr,
              seg[head * 2 + 1] + (seg[(head + 1) * 2 + 1] - seg[head * 2 + 1]) * fr
            );
          }
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = glowGrad;
          ctx.lineWidth = 5.5 * SU;
          ctx.stroke();
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.7 * SU;
          ctx.stroke();
        }

        /* ——— traveler at the head of the active leg, breathing ——— */
        if (active && t > 0.005) {
          ctx.beginPath();
          ctx.arc(hx, hy, (9 + breath * 3.5) * SU, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${TEAL},${0.16 + breath * 0.1})`;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(hx, hy, 4.2 * SU, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${TEAL},0.9)`;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(hx, hy, 1.9 * SU, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      });

      /* ——— cities ——— */
      cities.forEach((city, ci) => {
        const p = journeyMap.cities[city.id];
        if (!p) return;
        const [x, y] = p;
        const pulse = state.pulses[ci];
        const arrived = pulse > 0 || ci < state.activeCity || state.legs[ci - 1] === 1;
        const isActive = ci === state.activeCity;
        const isHover = ci === hoverRef.current;

        if (pulse > 0 && pulse < 1) {
          ctx.beginPath();
          ctx.arc(x, y, (5 + pulse * 30) * SU, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${TEAL},${(1 - pulse) * 0.5})`;
          ctx.lineWidth = 1.2 * SU;
          ctx.stroke();
        }
        if (arrived) {
          const haloR = isActive ? 8.5 + breath * 2.5 : 7;
          ctx.beginPath();
          ctx.arc(x, y, haloR * SU, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${TEAL},${isActive ? 0.16 + breath * 0.08 : 0.12})`;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x, y, 3 * SU, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${TEAL},${isActive ? 1 : 0.75})`;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, 2.2 * SU, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${INK},0.35)`;
          ctx.fill();
        }
        if (isHover) {
          ctx.beginPath();
          ctx.arc(x, y, 12 * SU, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,255,255,0.55)`;
          ctx.lineWidth = 1 * SU;
          ctx.stroke();
        }

        /* ——— annotation: leader line + name / latin / coordinates ——— */
        if (!fitRef.current.labels) return;
        const slot = fitRef.current.corridor ? CORRIDOR_SLOTS[city.id] : undefined;
        const anchor = LABEL_ANCHORS[city.id] ?? { side: 'right' as const, dy: 0 };
        const side = slot ? ('left' as const) : anchor.side; /* slots right-align their glyphs at tx */
        const dy = anchor.dy * SU;
        const dir = side === 'left' ? -1 : 1;
        const alpha = isActive ? 0.95 : arrived ? 0.78 : 0.32;

        const tx = slot ? slot[0] : x + dir * 17 * SU;
        const cy = slot ? slot[1] : y + dy;

        /* leader from the dot's edge toward the text block (diagonal when
         * the block is offset, as in the Nanjing/Shanghai pair) */
        ctx.beginPath();
        if (slot) {
          const ldir = Math.sign(tx - x) || 1;
          ctx.moveTo(x + ldir * 5 * SU, y);
          ctx.lineTo(tx + 1.5 * SU, cy - 6 * SU);
        } else {
          ctx.moveTo(x + dir * 5 * SU, y + dy * 0.15);
          ctx.lineTo(x + dir * 13 * SU, y + dy * 0.55);
        }
        ctx.strokeStyle = `rgba(${INK},${Math.max(0.18, alpha - 0.35)})`;
        ctx.lineWidth = 0.8 * SU;
        ctx.stroke();

        const namePx = 15 * SU;
        const latinPx = 8.5 * SU;
        const coordPx = 7.5 * SU;

        ctx.font = `${namePx}px 'Geist', 'Noto Sans SC', 'PingFang SC', sans-serif`;
        ctx.textAlign = side === 'left' ? 'right' : 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = `rgba(${INK},${alpha})`;
        ctx.fillText(city.name, tx, cy - 4 * SU);

        ctx.font = `${latinPx}px 'Geist', 'Noto Sans SC', sans-serif`;
        ctx.fillStyle = isActive
          ? `rgba(${TEAL},0.95)`
          : `rgba(${INK},${Math.max(0.24, alpha - 0.3)})`;
        /* side describes which side of the dot the block sits on; the spaced
         * latin needs the opposite text alignment (left-side blocks are
         * right-aligned at tx and vice versa). */
        drawSpacedText(ctx, city.latin, tx, cy + latinPx + 2 * SU, 1.6 * SU, side === 'left' ? 'right' : 'left');

        ctx.font = `${coordPx}px ${MONO}`;
        ctx.fillStyle = `rgba(${INK},${Math.max(0.2, alpha - 0.45)})`;
        ctx.textAlign = side === 'left' ? 'right' : 'left';
        ctx.fillText(city.coords, tx, cy + latinPx + coordPx + 7 * SU);
      });
    },
    [cities, clusterLabel]
  );

  useImperativeHandle(ref, () => ({ draw }), [draw]);

  /* Ambient life: the traveler breathes and the origin/terminus ring orbits,
   * even while the scroll is parked. ~30fps, paused when the tab hides. */
  useEffect(() => {
    if (!ambient) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || now - last < 33) return;
      last = now;
      breathRef.current = (Math.sin((now / 2400) * Math.PI * 2) + 1) / 2;
      orbitRef.current = ((now % 7000) / 7000) * 7; /* one dash pattern per 7s */
      if (stateRef.current) draw(stateRef.current);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ambient, draw]);

  /* Fit the baked reference frame into the wrapper, honoring DPR. */
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    /* Journey corridor (map units): East Asia → Pacific → North America,
     * tall enough for the arc apex (y≈25) and the stacked label column
     * (Raleigh slot bottom ≈ 560). Narrow screens fit this crop instead of
     * the whole world, so the route and its annotations stay legible — and
     * labels stay ON, which is the point of the crop. Full-map labels need
     * ~208 units between the US anchors, i.e. width ≥ ~760 css px. */
    const CORRIDOR = { x: 440, y: 0, w: 1140, h: 580 };
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const pad = 12;
      const corridor = rect.width < 760;
      const fw = corridor ? CORRIDOR.w : journeyMap.width;
      const fh = corridor ? CORRIDOR.h : journeyMap.height;
      const scale = Math.min(
        (rect.width - pad * 2) / fw,
        (rect.height - pad * 2) / fh
      );
      fitRef.current = {
        scale,
        ox: (rect.width - fw * scale) / 2 - (corridor ? CORRIDOR.x * scale : 0),
        oy: (rect.height - fh * scale) / 2 - (corridor ? CORRIDOR.y * scale : 0),
        labels: true,
        corridor,
      };
      if (stateRef.current) draw(stateRef.current);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [draw]);

  /* Hover + click: nearest city within reach becomes the target. */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const toMap = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const { scale, ox, oy } = fitRef.current;
      return [(e.clientX - rect.left - ox) / scale, (e.clientY - rect.top - oy) / scale];
    };
    const nearest = (mx: number, my: number) => {
      let best = -1;
      let bestD = 26 / fitRef.current.scale; // 26 screen px reach
      cities.forEach((city, ci) => {
        const p = journeyMap.cities[city.id];
        if (!p) return;
        const d = Math.hypot(p[0] - mx, p[1] - my);
        if (d < bestD) {
          bestD = d;
          best = ci;
        }
      });
      return best;
    };
    const onMove = (e: MouseEvent) => {
      const [mx, my] = toMap(e);
      const hit = nearest(mx, my);
      if (hit !== hoverRef.current) {
        hoverRef.current = hit;
        canvas.style.cursor = hit >= 0 ? 'pointer' : 'default';
        if (stateRef.current) draw(stateRef.current);
      }
    };
    const onLeave = () => {
      hoverRef.current = -1;
      canvas.style.cursor = 'default';
      if (stateRef.current) draw(stateRef.current);
    };
    const onClick = (e: MouseEvent) => {
      const [mx, my] = toMap(e);
      const hit = nearest(mx, my);
      if (hit >= 0) onCityClick?.(hit);
    };
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);
    canvas.addEventListener('click', onClick);
    return () => {
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
      canvas.removeEventListener('click', onClick);
    };
  }, [cities, draw, onCityClick]);

  return (
    <div ref={wrapRef} style={{ position: 'absolute', inset: 0 }}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  );
});

export default JourneyCanvas;
