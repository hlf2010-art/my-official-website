import { useEffect, useRef } from 'react';
import { ArrowDown, Download } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { publicAsset } from '../lib/publicAsset';
import { keepWords } from '../lib/keepWords';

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

  /* The board arrives tilted back, like a sheet propped on a drafting table,
     and straightens as it scrolls up toward you. Progress goes to a CSS
     variable; no layout work per frame. */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || reduced) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const top = stage.getBoundingClientRect().top;
      const start = vh * 0.72;
      const end = vh * 0.14;
      const p = Math.min(1, Math.max(0, (start - top) / (start - end)));
      stage.style.setProperty('--flat', p.toFixed(3));
      /* the pan: centre the pinned board in the viewport, then map the
         runway beneath it to 0..1 */
      const sticky = stage.querySelector<HTMLElement>('.board-sticky');
      const runway = stage.querySelector<HTMLElement>('.board-runway');
      if (sticky && runway) {
        const h = sticky.offsetHeight;
        const stick = Math.max(76, (vh - h) / 2 + 28);
        if (sticky.style.top !== `${stick}px`) sticky.style.top = `${stick}px`;
        const r = runway.getBoundingClientRect();
        const pan = Math.min(1, Math.max(0, (stick + h - r.top) / r.height));
        stage.style.setProperty('--pan', pan.toFixed(4));
        stage.style.setProperty('--m', (pan * 4).toFixed(3));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reduced]);

  const go = (id: string) => window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: id }));

  return (
    <section className={`foyer foyer-center${revealed ? ' is-lit' : ''}`} aria-labelledby="foyer-title">
      <div className="foyer-copy">
        {heroConfig.eyebrow && (
          <p className="font-mono-label foyer-eyebrow foyer-in" style={{ ['--i' as string]: 0 }}>
            {heroConfig.eyebrow}
          </p>
        )}
        <h1 id="foyer-title" className="foyer-title font-serif-display" aria-label={`${heroConfig.titleLine1}${heroConfig.titleLine2}`}>
          {maskLines([heroConfig.titleLine1, heroConfig.titleLine2], heroConfig.titleMark)}
        </h1>
        <div className="foyer-body font-sans-body">
          {heroConfig.paragraphs.map((p, i) => (
            <p key={i} className="foyer-in" style={{ ['--i' as string]: 3 + i }}>
              {keepWords(p)}
            </p>
          ))}
        </div>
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
        </div>
      </div>

      <div ref={stageRef} className="foyer-stage">
        <div className="lamp" aria-hidden="true" />
        <figure className="foyer-exhibit">
          {/* With a board set, the exhibit pins while you scroll and the camera
              travels across the four zones; the overview map follows it. */}
          <div className={`board-pin${ex.board ? ' has-pan' : ''}`}>
            <div className="board-sticky">
              <span className="foyer-glow" aria-hidden="true" />
              <button
                type="button"
                className="mount"
                onClick={() => go(heroConfig.ctaTargetId)}
                aria-label={`${ex.title} · ${heroConfig.ctaText}`}
                data-cursor="view"
              >
                <span className="tape tape-tl" aria-hidden="true" />
                <span className="tape tape-br" aria-hidden="true" />
                {ex.board ? (
                  <span className="board-view">
                    <img className="board-pano" src={publicAsset(ex.board.pano)} alt={ex.imageAlt} width={3960} height={1500} decoding="async" fetchPriority="high" />
                    <img className="board-chrome" src={publicAsset(ex.board.chrome)} alt="" width={2400} height={1500} decoding="async" />
                    {ex.board.maps.map((m, i) => (
                      <img key={m} className="board-map" src={publicAsset(m)} alt="" width={366} height={263} decoding="async" style={{ ['--i' as string]: i }} />
                    ))}
                  </span>
                ) : (
                  <img
                    src={publicAsset(ex.image)}
                    alt={ex.imageAlt}
                    width={2400}
                    height={1500}
                    decoding="async"
                    fetchPriority="high"
                  />
                )}
              </button>
            </div>
            {ex.board && <div className="board-runway" aria-hidden="true" />}
          </div>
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
        {/* The record, under the exhibit: kept off the first screen so the
            headline and one line of summary are all the eye has to read. */}
        {heroConfig.facts && (
          <dl className="foyer-facts foyer-ledger font-sans-body">
            {heroConfig.facts.map((f, i) => (
              <div key={f.label} className={`foyer-fact${f.open ? ' is-open' : ''}`} style={{ ['--f' as string]: i }}>
                <dt className="font-mono-label">{f.label}</dt>
                <dd>
                  {f.value}
                  {f.note && <span className="foyer-fact-note">{f.note}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

/* Each title line sits in a mask; its words rise up through the line one
   after another. Whitespace stays plain text so lines wrap normally. */
/* Words rise through masks one after another. The marked phrase rises as
 * one word, and a vermilion line is drawn under it once everything has
 * landed, like a mark-up on a drawing. */
function maskLines(lines: string[], mark?: string) {
  let w = 0;
  const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;
  const words = (text: string) => (seg ? Array.from(seg.segment(text), (x) => x.segment) : [text]);
  const renderWords = (text: string, keyPrefix: string) =>
    words(text).map((p, pi) =>
      /^\s+$/.test(p) ? (
        p
      ) : (
        <span key={`${keyPrefix}${pi}`} className="mw" style={{ ['--w' as string]: w++ }}>
          {p}
        </span>
      ),
    );
  return lines.map((line, li) => {
    const at = mark ? line.indexOf(mark) : -1;
    return (
      <span key={li} className="mask-line" aria-hidden="true">
        {at < 0 ? (
          renderWords(line, 'w')
        ) : (
          <>
            {renderWords(line.slice(0, at), 'a')}
            {/* the mark and the word after it break together (落地的, not 落地|的) */}
            <span className="mw-keep">
              <span className="mw mw-mark" style={{ ['--w' as string]: w++ }}>
                {mark}
                <span className="mark-line" />
              </span>
              {renderWords(words(line.slice(at + mark!.length))[0] ?? '', 'k')}
            </span>
            {renderWords(words(line.slice(at + mark!.length)).slice(1).join(''), 'b')}
          </>
        )}
      </span>
    );
  });
}
