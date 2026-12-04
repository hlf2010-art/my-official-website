import { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import type { AttentionConfig, AttentionRole, AttentionMessage } from '../config';

/* Attention orchestration, felt rather than explained: one moment on a Sympo
 * board (new evidence arrives during the prototype stage), two kinds of
 * evidence and two AI behaviours. The window is the single focus; the three
 * notes under it name what changed, and the reasoning behind a one-line
 * conclusion opens only on request. */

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

type EvidenceId = AttentionConfig['evidence'][number]['id'];
type ModeId = AttentionConfig['modes'][number]['id'];

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="ao-seg">
      <span className="ao-seg-label font-mono-label" id={`ao-${label}`}>{label}</span>
      <div className="ao-seg-track" role="radiogroup" aria-labelledby={`ao-${label}`}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            className={`ao-seg-opt font-sans-body${value === o.id ? ' is-on' : ''}`}
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Avatar({ role }: { role: AttentionRole }) {
  return (
    <span className={`ao-av ao-av--${role}`} aria-hidden="true">
      {ROLE_MARK[role]}
    </span>
  );
}

function Message({
  m,
  i,
  cfg,
  resolved,
  onResolve,
}: {
  m: AttentionMessage;
  i: number;
  cfg: AttentionConfig;
  resolved: string | null;
  onResolve: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const objection = Boolean(m.check);
  return (
    <li className={`ao-msg${objection ? ' ao-msg--focus' : ''}`} style={{ animationDelay: `${120 + i * 140}ms` }}>
      <Avatar role={m.role} />
      <div className="ao-msg-body">
        <p className="ao-msg-name">{ROLE_NAME[m.role]}</p>
        <p className="ao-msg-text">{m.text}</p>
        {m.check && <p className="ao-msg-check">{m.check}</p>}
        {objection && (
          resolved ? (
            <p className="ao-msg-done"><Check size={12} strokeWidth={2} aria-hidden="true" />{resolved}</p>
          ) : (
            <div className="ao-msg-actions">
              <button type="button" className="ao-btn ao-btn--primary" onClick={() => onResolve(cfg.testAdded)}>{cfg.addTest}</button>
              <button type="button" className="ao-btn" onClick={() => onResolve(cfg.ignored)}>{cfg.ignore}</button>
            </div>
          )
        )}
        {m.details && (
          <>
            <button type="button" className="ao-more" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
              {cfg.detailsLabel}
              <ChevronDown size={12} strokeWidth={1.8} aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : 'none' }} />
            </button>
            {open && (
              <ul className="ao-details">
                {m.details.map((d) => (
                  <li key={d.role}>
                    <span className="ao-details-role">{ROLE_NAME[d.role]}</span>
                    {d.text}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </li>
  );
}

export default function AttentionDemo({ cfg }: { cfg: AttentionConfig }) {
  const [evidence, setEvidence] = useState<EvidenceId>('forum');
  const [mode, setMode] = useState<ModeId>('orch');
  /* Outcomes of the two decisions a person can make in the demo. They reset
   * whenever the scenario changes. */
  const [card, setCard] = useState<'kept' | 'rejected' | null>(null);
  const [objection, setObjection] = useState<string | null>(null);

  const key = `${evidence}-${mode}` as const;
  const state = cfg.states[key];
  const ev = cfg.evidence.find((e) => e.id === evidence)!;
  const raw = mode === 'raw';
  const disputed = !raw && state.messages.some((m) => m.check);
  /* The raw rail is a fixed height: what doesn't fit is the point. */
  const hidden = raw ? 2 : 0;

  const pick = (e: EvidenceId, m: ModeId) => {
    setEvidence(e);
    setMode(m);
    setCard(null);
    setObjection(null);
  };

  return (
    <div className="ao">
      <div className="ao-controls">
        <Segmented label={cfg.evidenceLabel} options={cfg.evidence} value={evidence} onChange={(v) => pick(v, mode)} />
        <Segmented label={cfg.modeLabel} options={cfg.modes} value={mode} onChange={(v) => pick(evidence, v)} />
      </div>

      <div className={`ao-window${raw ? ' is-raw' : ''}`} key={key}>
        <div className="ao-bar">
          <span className="ao-bar-dot" aria-hidden="true" />
          <span className="ao-bar-project">{cfg.project}</span>
          <span className="ao-bar-stage">{cfg.stage}</span>
        </div>

        <div className="ao-body">
          <div className="ao-board">
            {raw && <p className="ao-toast" role="status">{cfg.toast}</p>}

            <article className={`ao-card ao-card--direction${disputed && !objection ? ' is-disputed' : ''}`}>
              <p className="ao-card-tag">
                <Check size={11} strokeWidth={2.2} aria-hidden="true" />
                {cfg.directionTag}
                {raw && <span className="ao-card-edited">{cfg.aiEdited}</span>}
              </p>
              {raw ? (
                <>
                  <p className="ao-card-title ao-card-title--old">{cfg.direction}</p>
                  <p className="ao-card-title">{state.rewritten}</p>
                </>
              ) : (
                <p className="ao-card-title">{cfg.direction}</p>
              )}
            </article>

            <svg className="ao-wire" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M 30 34 C 30 44, 55 42, 55 52" />
            </svg>

            <article className={`ao-card ao-card--evidence${raw ? ' is-fact' : ' is-draft'}${card === 'rejected' ? ' is-rejected' : ''}`}>
              <p className="ao-card-tag">{raw || card === 'kept' ? (raw ? cfg.factTag : cfg.kept) : cfg.draftTag}</p>
              <p className="ao-card-title">{ev.title}</p>
              <p className="ao-card-source">{ev.source}</p>
              {!raw && !card && (
                <div className="ao-card-actions">
                  <button type="button" className="ao-btn" onClick={() => setCard('kept')}>{cfg.keep}</button>
                  <button type="button" className="ao-btn" onClick={() => setCard('rejected')}>{cfg.reject}</button>
                </div>
              )}
              {card === 'rejected' && <p className="ao-card-note">{cfg.rejected}</p>}
            </article>
          </div>

          <div className="ao-rail">
            <ol className="ao-msgs">
              {state.messages.map((m, i) => (
                <Message key={`${key}-${i}`} m={m} i={i} cfg={cfg} resolved={objection} onResolve={setObjection} />
              ))}
            </ol>
            {hidden > 0 && <p className="ao-unread">{cfg.unread.replace('{n}', String(hidden))}</p>}
          </div>
        </div>
      </div>

      <dl className="ao-notes" aria-live="polite">
        {cfg.notesLabels.map((label, i) => (
          <div key={label} className="ao-note">
            <dt className="font-mono-label">{label}</dt>
            <dd className="font-sans-body">{state.notes[i]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
