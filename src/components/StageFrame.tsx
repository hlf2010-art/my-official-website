import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useIsMobile } from '../hooks/useIsMobile';

/**
 * Fixed-aspect stage for the choreographed live-demo boards.
 *
 * The board is rendered once on a fixed design canvas (1120px desktop /
 * 360px mobile reference width) and the whole canvas is then uniformly
 * scaled to the available width. Because the canvas geometry never changes
 * within a breakpoint tier, the stage's aspect ratio is constant per tier —
 * it no longer drifts with the viewport width (previously: fluid width +
 * pinned pixel height → AR wandered from 1.69:1 down to 1.33:1 on desktop).
 *
 * Height is measured from the canvas's natural size, so each board keeps
 * its own designed proportions with no magic numbers here. The scale is a
 * pure paint transform: layout, hit-testing, and the scroll choreography's
 * progress model are unaffected.
 */
export default function StageFrame({
  children,
  desktopWidth = 1120,
  mobileWidth = 360,
  fullWidth = false,
}: {
  children: ReactNode;
  desktopWidth?: number;
  mobileWidth?: number;
  /** Let a parent-owned stage define the visual width instead of insetting it. */
  fullWidth?: boolean;
}) {
  const isMobile = useIsMobile();
  const designW = isMobile ? mobileWidth : desktopWidth;
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [geom, setGeom] = useState({ scale: 1, height: 0 });

  /* layout effect: the stage has its final height before first paint, so
     parent ScrollTriggers (created in their own layout effects, which run
     after children's) measure the correct geometry — no flash, no refresh */
  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const measure = () => {
      const scale = outer.clientWidth / designW;
      const height = inner.offsetHeight * scale;
      setGeom((prev) =>
        Math.abs(prev.scale - scale) < 0.0005 && Math.abs(prev.height - height) < 0.5
          ? prev
          : { scale, height },
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [designW]);

  return (
    <div
      ref={outerRef}
      data-stage-frame={designW}
      style={{
        width: fullWidth ? '100%' : '80%',
        margin: '0 auto',
        height: geom.height > 0 ? geom.height : undefined,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        ref={innerRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: designW,
          transform: `scale(${geom.scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  );
}
