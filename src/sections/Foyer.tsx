import { ArrowDown, Download } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { publicAsset } from '../lib/publicAsset';
import { keepWords } from '../lib/keepWords';

/**
 * The foyer: one centred statement that fits the first screen. Headline,
 * two lines of summary, the actions, and the clients the work was for. The
 * live product starts one scroll down, so nothing here competes with it.
 */
export default function Foyer({ revealed = true }: { revealed?: boolean }) {
  const { heroConfig, experienceConfig } = useConfigs();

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
        {/* Buttons right, primary rightmost: the résumé first, then the one
            path the page is built around, trying the product. */}
        <div className="foyer-actions foyer-in" style={{ ['--i' as string]: 6 }}>
          {heroConfig.resumeLabel && (
            <a className="ghost-button font-sans-body" href={publicAsset(experienceConfig.resumePath)} target="_blank" rel="noopener noreferrer">
              <Download size={14} strokeWidth={1.6} aria-hidden="true" />
              {heroConfig.resumeLabel}
            </a>
          )}
          <button type="button" className="cta-signal font-sans-body" onClick={() => go(heroConfig.ctaTargetId)}>
            {heroConfig.ctaText}
            <ArrowDown size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
        {/* The quickest trust signal, on the first screen: who the work was for. */}
        {experienceConfig.clients.length > 0 && (
          <div className="foyer-clients foyer-in" style={{ ['--i' as string]: 7 }}>
            <p className="font-mono-label foyer-clients-label">{heroConfig.clientsLabel}</p>
            <ul className="foyer-clients-list font-sans-body">
              {experienceConfig.clients.map((c) => (
                <li key={c.name}>{c.name}</li>
              ))}
            </ul>
          </div>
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
