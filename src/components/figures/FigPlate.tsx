/**
 * FigPlate — the exhibit-frame grammar shared by animated case figures and
 * other staged artifacts (reflection notes, boards, quotes).
 *
 * The frame carries the drafting-table registration marks (four corner
 * brackets) and a caption row: mono plate number with a kind prefix, a
 * hairline rule, and the section label it belongs to.
 *
 * Kind prefix distinguishes artifact types:
 *   FIG.  — animated schematic figures (default)
 *   NOTE. — typographic reflection / retrospective passages
 *   LOG.  — decision registers (design-decision index)
 */
import type { ReactNode, Ref } from 'react';

export default function FigPlate({
  no,
  prefix = 'FIG.',
  caption,
  children,
  className,
  innerRef,
}: {
  /** Plate number, already formatted (e.g. "03"). Omit to hide the caption row. */
  no?: string;
  /** Artifact-kind prefix printed before the number. Defaults to "FIG.". */
  prefix?: string;
  /** Right-aligned section label in the caption row. */
  caption?: string;
  children: ReactNode;
  /** Extra class for plate variants (e.g. "fig-plate-quote"). */
  className?: string;
  /** Forwarded host ref — used by CaseFigure's IntersectionObserver. */
  innerRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={innerRef} className={className ? `fig-plate ${className}` : 'fig-plate'}>
      <span className="fig-corner fig-corner-tl" />
      <span className="fig-corner fig-corner-tr" />
      <span className="fig-corner fig-corner-bl" />
      <span className="fig-corner fig-corner-br" />
      {children}
      {(no || caption) && (
        <div className="fig-cap">
          {no && (
            <span className="fig-no">
              <span className="fig-no-prefix">{prefix}</span>
              {no}
            </span>
          )}
          <span className="fig-cap-rule" />
          {caption && <span className="fig-cap-label">{caption}</span>}
        </div>
      )}
    </div>
  );
}
