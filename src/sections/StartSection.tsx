import { useConfigs } from '../i18n-hooks';
import { keepWords } from '../lib/keepWords';

/**
 * The proposal's last two questions before contact: how to start, and what
 * form the work takes. Three steps on one measured line, then the forms as a
 * short list with their spans. No buttons here: the contact right below is
 * the one action.
 */
export default function StartSection() {
  const { startConfig: c } = useConfigs();
  return (
    <section className="start" aria-labelledby="start-title">
      <header className="start-head">
        <p className="font-mono-label section-eyebrow">{c.eyebrow}</p>
        <h2 id="start-title" className="font-serif-display section-title start-title">{c.title}</h2>
      </header>

      <div className="start-grid">
        <div>
          <p className="font-mono-label start-label">{c.stepsLabel}</p>
          <ol className="start-steps">
            {c.steps.map((s, i) => (
              <li key={s.title}>
                <span className="font-mono-label start-no">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="font-sans-body start-step-title">{s.title}</h3>
                  <p className="font-sans-body start-text">{keepWords(s.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <p className="font-mono-label start-label">{c.formsLabel}</p>
          <dl className="start-forms">
            {c.forms.map((f) => (
              <div key={f.name}>
                <dt className="font-sans-body">
                  <span className="start-form-name">{f.name}</span>
                  <span className="font-mono-label start-span">{f.span}</span>
                </dt>
                <dd className="font-sans-body start-text">{keepWords(f.text)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <p className="font-sans-body start-role">{keepWords(c.roleNote)}</p>
    </section>
  );
}
