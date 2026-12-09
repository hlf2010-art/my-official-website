import { useEffect, useRef, useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import gsap from 'gsap';
import type { MediumItem } from '../config';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { EASE } from '../lib/motion';

function GooeyTextRow({ item, filterId, isMobile, children, onHover, onLeaveHover }: { item: MediumItem; filterId: string; isMobile?: boolean; children?: ReactNode; onHover: () => void; onLeaveHover: () => void }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const text1Ref = useRef<SVGTextElement>(null);
  const text2Ref = useRef<SVGTextElement>(null);
  const textsGroupRef = useRef<SVGGElement>(null);
  const feBlurRef = useRef<SVGFEGaussianBlurElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const primitiveValues = useRef({ stdDeviation: 0 });
  const isHovered = useRef(false);

  const buildTimeline = useCallback(() => {
    if (!text1Ref.current || !text2Ref.current || !textsGroupRef.current || !feBlurRef.current) return;

    const tl = gsap.timeline({
      paused: true,
      onComplete: () => {
        if (textsGroupRef.current) textsGroupRef.current.style.filter = 'none';
      },
      onReverseComplete: () => {
        if (textsGroupRef.current) textsGroupRef.current.style.filter = 'none';
      },
      onUpdate: () => {
        if (feBlurRef.current) {
          feBlurRef.current.setAttribute('stdDeviation', String(primitiveValues.current.stdDeviation));
        }
      },
    });

    // stdDeviation 0 -> 1.5
    tl.to(primitiveValues.current, {
      duration: 0.5,
      ease: 'none',
      stdDeviation: 1.5,
      startAt: { stdDeviation: 0 },
    }, 0);

    // stdDeviation 1.5 -> 0
    tl.to(primitiveValues.current, {
      duration: 0.5,
      ease: 'none',
      stdDeviation: 0,
    });

    // text_1 opacity fade out
    tl.to(text1Ref.current, {
      duration: 1,
      ease: 'none',
      opacity: 0,
    }, 0);

    // text_2 opacity fade in
    tl.to(text2Ref.current, {
      duration: 1,
      ease: 'none',
      opacity: 1,
    }, 0);

    // text_1 slide right
    tl.to(text1Ref.current, {
      duration: 1,
      ease: EASE.travel,
      x: 8,
    }, 0);

    // text_2 slide from left
    tl.to(text2Ref.current, {
      duration: 1,
      ease: EASE.travel,
      startAt: { x: -8 },
      x: 0,
    }, 0);

    tlRef.current = tl;
  }, []);

  useEffect(() => {
    // Set initial state
    if (text2Ref.current) {
      gsap.set(text2Ref.current, { opacity: 0 });
    }
    buildTimeline();

    return () => {
      if (tlRef.current) tlRef.current.kill();
    };
  }, [buildTimeline]);

  /* Reduced motion: keep the CN↔EN information swap, drop the gooey morph —
   * snap to the end state instead of playing the blur/merge animation. */
  const onEnter = () => {
    isHovered.current = true;
    if (reduced) {
      tlRef.current?.progress(1);
      onHover();
      return;
    }
    if (textsGroupRef.current) {
      textsGroupRef.current.style.filter = `url(#${filterId})`;
    }
    if (tlRef.current) tlRef.current.play();
    onHover();
  };

  const onLeave = () => {
    isHovered.current = false;
    if (reduced) {
      tlRef.current?.progress(0);
      onLeaveHover();
      return;
    }
    if (textsGroupRef.current) {
      textsGroupRef.current.style.filter = `url(#${filterId})`;
    }
    if (tlRef.current) tlRef.current.reverse();
    onLeaveHover();
  };

  return (
    <div
      ref={rowRef}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{
        /* hover only plays the CN↔EN morph; the row is not a link */
        cursor: 'default',
        borderBottom: '1px solid rgba(237, 234, 227,0.08)',
        padding: '28px 0',
        transition: 'border-color 0.4s',
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        alignItems: isMobile ? 'flex-start' : 'center',
        gap: isMobile ? 0 : '4vw',
      }}
    >
      <svg
        viewBox="0 0 400 50"
        style={{ width: '100%', maxWidth: isMobile ? '500px' : '380px', height: '50px', overflow: 'visible', flexShrink: 0 }}
        preserveAspectRatio="xMinYMid meet"
      >
        <defs>
          <filter id={filterId}>
            <feGaussianBlur
              ref={feBlurRef}
              in="SourceGraphic"
              stdDeviation="0"
              result="blur"
            />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  1 0 1 0 0  0 0 0 16 -7"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
        <g ref={textsGroupRef}>
          <text
            ref={text1Ref}
            x="0"
            y="35"
            fill="#EDEAE3"
            fontFamily="'Geist', 'Noto Sans SC', 'PingFang SC', sans-serif"
            fontSize="32"
            fontWeight="300"
            letterSpacing="0.08em"
          >
            {item.cn}
          </text>
          <text
            ref={text2Ref}
            x="0"
            y="35"
            fill="#C8C7BB"
            fontFamily="'Geist', 'Noto Sans SC', 'PingFang SC', sans-serif"
            fontSize="28"
            fontWeight="700"
            letterSpacing="0.12em"
          >
            {item.en}
          </text>
        </g>
      </svg>
      {children}
    </div>
  );
}

export default function MediumsGlossary({ embedded = false }: { embedded?: boolean }) {
  const { mediumsConfig } = useConfigs();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const isMobile = useIsMobile();
  const mediums = mediumsConfig.items;

  if (mediums.length === 0) {
    return null;
  }

  /* Embedded: lives inside the About page's career section — no own section
   * chrome (id, viewport padding, min-height), just label + glossary rows. */
  const Wrapper = embedded ? 'div' : 'section';

  return (
    <Wrapper
      {...(embedded ? {} : { id: 'mediums' })}
      style={{
        position: 'relative',
        width: '100%',
        ...(embedded
          ? {}
          : {
              minHeight: '80vh',
              background: '#141413',
              zIndex: 4,
              padding: isMobile ? '14vh 8vw' : '16vh 8vw',
            }),
      }}
    >
      <p
        className="font-sans-body"
        style={{
          fontSize: 'var(--fs-eyebrow)',
          letterSpacing: '0.2em',
          color: 'rgba(237, 234, 227,0.6)',
          textTransform: 'uppercase',
          marginBottom: embedded ? '28px' : '48px',
        }}
      >
        {mediumsConfig.sectionLabel}
      </p>
      {/* Glossary rows: term on the left, definition always visible on the
       * right — the gooey CN↔EN morph is hover delight, not a gate. */}
      {/* embedded in About, the rows run to the same right edge as the
          rules that open each block there */}
      <div style={{ maxWidth: isMobile || embedded ? 'none' : 1080 }}>
        {mediums.map((item, idx) => (
          <GooeyTextRow
            key={idx}
            item={item}
            filterId={`goo-suliu-${idx}`}
            isMobile={isMobile}
            onHover={() => setHoveredIndex(idx)}
            onLeaveHover={() => setHoveredIndex(null)}
          >
            <p
              className="font-sans-body"
              style={{
                flex: 1,
                fontSize: isMobile ? '14px' : '14.5px',
                lineHeight: 1.9,
                color: hoveredIndex === idx ? 'rgba(237, 234, 227,0.9)' : 'rgba(237, 234, 227,0.55)',
                fontWeight: 300,
                margin: isMobile ? '4px 0 0' : 0,
                maxWidth: isMobile ? '560px' : 'none',
                transition: 'color 0.4s ease',
              }}
            >
              {item.description}
            </p>
          </GooeyTextRow>
        ))}
      </div>
    </Wrapper>
  );
}
