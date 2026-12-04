import { ArrowUpRight } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';

/* Home page: the design philosophy in one sentence, and a link to its own
 * page, where the principles, a Sympo scenario and the AI workflow are set out in full. */
export default function MethodTeaser() {
  const { agentMethodConfig: cfg } = useConfigs();
  return (
    <section className="agent-method agent-method--teaser" aria-labelledby="method-teaser-title">
      <header className="agent-method-head">
        <p className="font-mono-label section-eyebrow">{cfg.eyebrow}</p>
        <h2 id="method-teaser-title" className="font-serif-display section-title">
          {cfg.title}
        </h2>
        {cfg.teaser.map((line) => (
          <p key={line} className="font-sans-body section-lede">
            {line}
          </p>
        ))}
        <button
          type="button"
          className="text-link font-sans-body method-teaser-more"
          onClick={() => window.dispatchEvent(new CustomEvent('linfeng-open-philosophy'))}
        >
          {cfg.teaserCta}
          <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </header>
    </section>
  );
}
