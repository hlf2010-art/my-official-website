import { useEffect, useRef } from 'react';
import { ArrowDown, Download, MessageCircle } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { publicAsset } from '../lib/publicAsset';
import { openLinfengChat } from '../lib/chatEvents';

/**
 * The foyer. One work is lit as you walk in: Sympo, mounted on a sheet of
 * vellum on the wall, with a placard beside it. Everything else is dark and
 * quiet. The light is a warm key from the top left, like a lamp over a
 * drafting table, and it leans a little toward the pointer when you look
 * closely. The lights come up once, after the loader lifts.
 */
export default function Foyer({ revealed = true }: { revealed?: boolean }) {
  const { heroConfig, experienceConfig } = useConfigs();
  const reduced = usePrefersReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const ex = heroConfig.exhibit;

  /* The lamp leans toward the pointer: a few dozen pixels, eased, never chasing. */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || reduced) return;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      stage.style.setProperty('--dx', `${x.toFixed(1)}px`);
      stage.style.setProperty('--dy', `${y.toFixed(1)}px`);
      raf = Math.abs(tx - x) > 0.2 || Math.abs(ty - y) > 0.2 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 80;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 50;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced]);

  const go = (id: string) => window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: id }));

  return (
    <section className={`foyer${revealed ? ' is-lit' : ''}`} aria-labelledby="foyer-title">
      <div className="foyer-copy">
        <p className="font-mono-label foyer-eyebrow foyer-in" style={{ ['--i' as string]: 0 }}>
          {heroConfig.eyebrow}
        </p>
        <h1 id="foyer-title" className="foyer-title font-serif-display">
          <span className="foyer-in" style={{ ['--i' as string]: 1 }}>{heroConfig.titleLine1}</span>
          <span className="foyer-in" style={{ ['--i' as string]: 2 }}>{heroConfig.titleLine2}</span>
        </h1>
        <div className="foyer-body font-sans-body">
          {heroConfig.paragraphs.map((p, i) => (
            <p key={i} className="foyer-in" style={{ ['--i' as string]: 3 + i }}>
              {p}
            </p>
          ))}
        </div>
        {heroConfig.facts && (
          <dl className="foyer-facts font-sans-body foyer-in" style={{ ['--i' as string]: 4 }}>
            {heroConfig.facts.map((f) => (
              <div key={f.label} className="foyer-fact">
                <dt className="font-mono-label">{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {heroConfig.availability && (
          <p className="foyer-availability font-sans-body foyer-in" style={{ ['--i' as string]: 5 }}>
            <span className="foyer-availability-dot" aria-hidden="true" />
            {heroConfig.availability}
          </p>
        )}
        <div className="foyer-actions foyer-in" style={{ ['--i' as string]: 6 }}>
          <button type="button" className="cta-signal font-sans-body" onClick={() => go(heroConfig.ctaTargetId)}>
            {heroConfig.ctaText}
            <ArrowDown size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
          {heroConfig.resumeLabel && (
            <a className="ghost-button font-sans-body" href={publicAsset(experienceConfig.resumePath)} target="_blank" rel="noopener noreferrer">
              <Download size={14} strokeWidth={1.6} aria-hidden="true" />
              {heroConfig.resumeLabel}
            </a>
          )}
          <button type="button" className="text-link font-sans-body" onClick={openLinfengChat}>
            <MessageCircle size={14} strokeWidth={1.6} aria-hidden="true" />
            {heroConfig.chatLinkLabel}
          </button>
        </div>
      </div>

      <div ref={stageRef} className="foyer-stage">
        <div className="lamp" aria-hidden="true" />
        <figure className="foyer-exhibit">
          <button
            type="button"
            className="mount"
            onClick={() => go(heroConfig.ctaTargetId)}
            aria-label={`${ex.title} · ${heroConfig.ctaText}`}
            data-cursor="view"
          >
            <span className="tape tape-tl" aria-hidden="true" />
            <span className="tape tape-br" aria-hidden="true" />
            <img
              src={publicAsset(ex.image)}
              alt={ex.imageAlt}
              width={2400}
              height={1500}
              decoding="async"
              fetchPriority="high"
            />
          </button>
          <figcaption className="placard">
            <span className="font-mono-label placard-no">{ex.no}</span>
            <span className="placard-title font-serif-display">
              {ex.logo && <img className="placard-logo" src={publicAsset(ex.logo)} alt="" width={20} height={20} decoding="async" />}
              {ex.title}
            </span>
            <span className="font-mono-label placard-meta">
              <span>{ex.kind}</span>
              <span>{ex.year}</span>
            </span>
            <span className="placard-caption font-sans-body">{ex.caption}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
