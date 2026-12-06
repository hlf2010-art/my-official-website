import { useEffect, useRef, useState } from 'react';
import type { AttentionConfig, AttentionRole } from '../config';

/* One Sympo moment under the principles: five agents are at work and only
 * one decision reaches the user. When the window scrolls into view the
 * silent agents dim, the objection rises, and routine output stays a
 * quiet line underneath. */

const ROLES: { id: AttentionRole; mark: string; name: string }[] = [
  { id: 'scout', mark: 'Sc', name: 'Scout' },
  { id: 'strategist', mark: 'St', name: 'Strategist' },
  { id: 'critic', mark: 'Cr', name: 'Critic' },
  { id: 'wright', mark: 'Wr', name: 'Wright' },
  { id: 'copilot', mark: 'Co', name: 'Copilot' },
];

export default function AttentionDemo({ cfg }: { cfg: AttentionConfig }) {
  const ref = useRef<HTMLElement>(null);
  /* Without motion or an observer the final state shows at once. */
  const [live, setLive] = useState(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)),
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || live) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLive(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [live]);

  return (
    <figure className={`ao${live ? ' is-live' : ''}`} ref={ref}>
      <div className="ao-window">
        <div className="ao-bar">
          <span className="ao-bar-dot" aria-hidden="true" />
          <span className="ao-bar-project">{cfg.project}</span>
          <span className="ao-bar-stage">{cfg.stage}</span>
        </div>
        <div className="ao-main">
          <p className="ao-dir">
            <span className="ao-dir-label">{cfg.directionLabel}</span>
            <span className="ao-dir-value">{cfg.direction}</span>
          </p>
          <div className="ao-agents">
            <ul className="ao-avs">
              {ROLES.map((r) => (
                <li key={r.id} className={`ao-av ao-av--${r.id}${r.id === cfg.speaker ? ' is-speaker' : ''}`} title={r.name}>
                  <span aria-hidden="true">{r.mark}</span>
                  <span className="ao-sr">{r.name}</span>
                </li>
              ))}
            </ul>
            <span className="ao-silent">{cfg.silent}</span>
          </div>
          <div className="ao-focus">
            <p className="ao-focus-label">{cfg.focus.label}</p>
            <p className="ao-focus-text">{cfg.focus.text}</p>
            <div className="ao-actions">
              {cfg.focus.actions.map((a, i) => (
                <span key={a} className={`ao-act${i === 0 ? ' is-primary' : ''}`}>{a}</span>
              ))}
            </div>
          </div>
          <p className="ao-quiet">{cfg.quiet}</p>
        </div>
      </div>
      <figcaption className="ao-caption font-sans-body">{cfg.caption}</figcaption>
    </figure>
  );
}
