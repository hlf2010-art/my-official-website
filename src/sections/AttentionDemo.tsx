import { useState } from 'react';
import { Check } from 'lucide-react';
import type { AttentionConfig, AttentionRole } from '../config';

/* One Sympo moment under the principles: interview evidence arrives during
 * the prototype stage. A single switch compares the AI without and with
 * orchestration; one caption under the window names what changed. */

const ROLE_MARK: Record<AttentionRole, string> = {
  scout: 'Sc',
  strategist: 'St',
  critic: 'Cr',
  wright: 'Wr',
  copilot: 'Co',
};
const ROLE_NAME: Record<AttentionRole, string> = {
  scout: 'Scout',
  strategist: 'Strategist',
  critic: 'Critic',
  wright: 'Wright',
  copilot: 'Copilot',
};

type ModeId = AttentionConfig['modes'][number]['id'];

export default function AttentionDemo({ cfg }: { cfg: AttentionConfig }) {
  const [mode, setMode] = useState<ModeId>('orch');
  const state = cfg.states[mode];
  const raw = mode === 'raw';
  /* The raw rail is a fixed height: what doesn't fit is the point. */
  const hidden = raw ? 2 : 0;

  return (
    <div className="ao">
      <div className="ao-controls">
        <div className="ao-seg">
          <span className="ao-seg-label font-mono-label" id="ao-mode">{cfg.modeLabel}</span>
          <div className="ao-seg-track" role="radiogroup" aria-labelledby="ao-mode">
            {cfg.modes.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={mode === o.id}
                className={`ao-seg-opt font-sans-body${mode === o.id ? ' is-on' : ''}`}
                onClick={() => setMode(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`ao-window${raw ? ' is-raw' : ''}`} key={mode}>
        <div className="ao-bar">
          <span className="ao-bar-dot" aria-hidden="true" />
          <span className="ao-bar-project">{cfg.project}</span>
          <span className="ao-bar-stage">{cfg.stage}</span>
        </div>

        <div className="ao-body">
          <div className="ao-board">
            {raw && <p className="ao-toast">{cfg.toast}</p>}

            <article className={`ao-card ao-card--direction${raw ? '' : ' is-disputed'}`}>
              <p className="ao-card-tag">
                <Check size={11} strokeWidth={2.2} aria-hidden="true" />
                {cfg.directionTag}
                {raw && <span className="ao-card-edited">{cfg.aiEdited}</span>}
              </p>
              {raw && <p className="ao-card-title ao-card-title--old">{cfg.direction}</p>}
              <p className="ao-card-title">{raw ? state.rewritten : cfg.direction}</p>
            </article>

            <svg className="ao-wire" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M 30 34 C 30 44, 55 42, 55 52" />
            </svg>

            <article className={`ao-card ao-card--evidence${raw ? ' is-fact' : ' is-draft'}`}>
              <p className="ao-card-tag">{raw ? cfg.factTag : cfg.draftTag}</p>
              <p className="ao-card-title">{cfg.evidence.title}</p>
              <p className="ao-card-source">{cfg.evidence.source}</p>
            </article>
          </div>

          <div className="ao-rail">
            <ol className="ao-msgs">
              {state.messages.map((m, i) => (
                <li
                  key={i}
                  className={`ao-msg${m.check ? ' ao-msg--focus' : ''}`}
                  style={{ animationDelay: `${120 + i * 140}ms` }}
                >
                  <span className={`ao-av ao-av--${m.role}`} aria-hidden="true">{ROLE_MARK[m.role]}</span>
                  <div className="ao-msg-body">
                    <p className="ao-msg-name">{ROLE_NAME[m.role]}</p>
                    <p className="ao-msg-text">{m.text}</p>
                    {m.check && <p className="ao-msg-check">{m.check}</p>}
                  </div>
                </li>
              ))}
            </ol>
            {hidden > 0 && <p className="ao-unread">{cfg.unread.replace('{n}', String(hidden))}</p>}
          </div>
        </div>
      </div>

      <p className="ao-caption font-sans-body" aria-live="polite">{state.caption}</p>
    </div>
  );
}
