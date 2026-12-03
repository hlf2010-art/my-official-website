import { useEffect, useRef, useState } from 'react';
import { X, Copy, Check, Mail, Phone, Download, ArrowUpRight, ArrowUp, CornerDownRight, ShieldCheck } from 'lucide-react';
import { useConfigs, useLang } from '../i18n-hooks';
import { lenisStore } from '../lib/lenis';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { Markdown } from '../lib/markdown';
import { OPEN_EVENT, SCROLL_SECTION_EVENT, openProjectById } from '../lib/chatEvents';
import WeChatIcon from './icons/WeChatIcon';
import { publicAsset } from '../lib/publicAsset';
import { ROUTE_CHANGE_EVENT } from '../lib/routes';

/**
 * The AI twin, in the site's own vocabulary.
 *
 * Closed, the page's bottom-right corner is lifted to show a second, lit
 * layer underneath; a small label carries the same live dot the hero uses
 * for "open to roles". Open, a glass panel grows out of that corner,
 * built from the parts the rest of the site already uses: mono eyebrows,
 * hairline rows that answer hover with a moving arrow, plates for the
 * cases an answer rests on, a paper-filled primary button, and the
 * privacy terms behind a small shield beside the title.
 */

type ChatAction =
  | { type: 'navigate'; target: string }
  | { type: 'show_case'; project: string }
  | { type: 'send_resume' }
  | { type: 'followups'; questions: string[] };

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  actions?: ChatAction[];
}

const LEAD_INTENT =
  /(联系|邮箱|微信|电话|招聘|合作|机会|共事|contact|email|e-mail|hire|hiring|collaborat|opportunit|wechat|phone|reach)/i;
const CHAT_CONTEXT_MESSAGE_LIMIT = 12;
const FOLD_MS = 240;

/* A case the answer rests on, drawn as a callout with a leader line. */
function CaseCallout({ id }: { id: string }) {
  const { getProjectById, chatConfig } = useConfigs();
  const p = getProjectById(id);
  if (!p) return null;
  const client = p.meta.find((m) => /客户|client/i.test(m.label))?.value ?? p.location;
  return (
    <button type="button" className="twin-plate" onClick={() => openProjectById(id)}>
      <img src={publicAsset(p.image)} alt="" className="twin-plate-thumb" loading="lazy" decoding="async" />
      <span className="twin-plate-text">
        <span className="twin-plate-kicker font-mono-label">{chatConfig.sourceLabel}</span>
        <span className="twin-plate-title">{p.title}</span>
        <span className="twin-plate-meta">{client}{'\u3000'}{p.year}</span>
      </span>
      <span className="twin-plate-go" aria-label={chatConfig.caseCtaLabel}>
        <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
      </span>
    </button>
  );
}

/* The résumé, attached to the sheet. */
function ResumeCallout() {
  const { chatConfig, experienceConfig } = useConfigs();
  return (
    <a className="twin-plate" href={publicAsset(experienceConfig.resumePath)} download>
      <span className="twin-plate-icon" aria-hidden="true"><Download size={16} strokeWidth={1.5} /></span>
      <span className="twin-plate-text">
        <span className="twin-plate-kicker font-mono-label">{chatConfig.attachmentLabel}</span>
        <span className="twin-plate-title">{chatConfig.resumeTitle}</span>
        <span className="twin-plate-meta">{chatConfig.resumeSubtitle}</span>
      </span>
      <span className="twin-plate-go font-mono-label">{chatConfig.resumeCtaLabel}</span>
    </a>
  );
}

/* Questions as hairline rows; the arrow leans in on hover, like every link on the site. */
function QuestionList({ label, items, onPick }: { label: string; items: string[]; onPick: (q: string) => void }) {
  return (
    <div className="twin-questions chat-msg-in">
      <p className="twin-eyebrow font-mono-label">{label}</p>
      <ul>
        {items.map((q, i) => (
          <li key={q} style={{ animationDelay: `${80 + i * 60}ms` }}>
            <button type="button" onClick={() => onPick(q)}>
              <CornerDownRight className="twin-q-mark" size={14} strokeWidth={1.5} aria-hidden="true" />
              <span className="twin-q-text">{q}</span>
              <ArrowUpRight className="twin-q-go" size={14} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ChatWidget() {
  const { chatConfig, footerConfig } = useConfigs();
  const { lang } = useLang();
  const reduced = usePrefersReducedMotion();

  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [pillVisible, setPillVisible] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [followups, setFollowups] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const [demoInView, setDemoInView] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const lastQuestionRef = useRef('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const foldTimer = useRef(0);

  /* Shrink the panel back into the pill's corner, then unmount it. */
  const closePanel = () => {
    if (reduced) {
      setOpen(false);
      return;
    }
    setClosing(true);
    window.clearTimeout(foldTimer.current);
    foldTimer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setPrivacyOpen(false);
    }, FOLD_MS);
  };
  useEffect(() => () => window.clearTimeout(foldTimer.current), []);

  const openFromLauncher = () => {
    returnFocusRef.current = launcherRef.current;
    setOpen(true);
  };

  useDialogFocus({
    open,
    containerRef: dialogRef,
    initialFocusRef: inputRef,
    returnFocusRef,
    onEscape: closePanel,
  });

  // The launcher unmounts while the panel is open. Give React one frame to
  // remount it before returning keyboard focus; keep the original trigger
  // for event-driven opens when it still exists.
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
    }
    if (!wasOpenRef.current) return;
    const frame = requestAnimationFrame(() => {
      const trigger = returnFocusRef.current;
      if (trigger && document.contains(trigger)) trigger.focus();
      else launcherRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    const onOpen = () => {
      returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
    };
    const onScroll = () => setPillVisible(window.scrollY > window.innerHeight * 0.85);
    const onNavMenu = (e: Event) => setNavMenuOpen((e as CustomEvent<boolean>).detail);
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('linfeng-nav-menu', onNavMenu);
    onScroll();
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('linfeng-nav-menu', onNavMenu);
    };
  }, []);

  /* The footer has its own entry to the twin, so the pill steps aside
   * while the footer is on screen. */
  useEffect(() => {
    const footer = document.getElementById('footer');
    if (!footer || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => setFooterInView(entries[0].isIntersecting), { threshold: 0.05 });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  /* Live demos have their own controls in this corner; any element marked
   * [data-chat-hide] hides the pill while it holds the screen. The
   * set is re-scanned after route changes because demos mount lazily. */
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const inView = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
        setDemoInView(inView.size > 0);
      },
      { rootMargin: '-30% 0px -30% 0px' },
    );
    let timer = 0;
    const scan = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        observer.disconnect();
        inView.clear();
        setDemoInView(false);
        document.querySelectorAll('[data-chat-hide]').forEach((el) => observer.observe(el));
      }, 250);
    };
    scan();
    window.addEventListener(ROUTE_CHANGE_EVENT, scan);
    window.addEventListener('popstate', scan);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener(ROUTE_CHANGE_EVENT, scan);
      window.removeEventListener('popstate', scan);
    };
  }, []);

  useEffect(() => {
    if (open) listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [open]);

  /* While the panel is open the page behind it holds still. */
  useEffect(() => {
    if (!open) return;
    lenisStore.current?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      lenisStore.current?.start();
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [messages, reduced]);

  const userTurns = messages.filter((m) => m.role === 'user').length;
  const showLead = userTurns >= 3 || messages.some((m) => m.role === 'user' && LEAD_INTENT.test(m.content));

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  };

  const send = async (raw: string, isRetry = false) => {
    const text = raw.trim();
    if (!text || busy) return;
    setError('');
    setFollowups([]);
    if (!isRetry) lastQuestionRef.current = text;
    const next: Msg[] = isRetry ? messages : [...messages, { role: 'user', content: text }];
    setMessages([...next, { role: 'assistant', content: '' }]);
    if (!isRetry) setInput('');
    setBusy(true);

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, messages: next.slice(-CHAT_CONTEXT_MESSAGE_LIMIT) }),
      });
      if (!resp.ok || !resp.body) throw new Error('bad_response');

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let acc = '';
      let actions: ChatAction[] = [];

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith('data:')) continue;
          const data = t.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          try {
            const json = JSON.parse(data);
            /* Terminal agentic event emitted by the backend relay */
            if (Array.isArray(json.x_actions)) {
              actions = json.x_actions as ChatAction[];
              continue;
            }
            const delta = json.choices?.[0]?.delta?.content || '';
            if (delta) {
              acc += delta;
              const snapshot = acc;
              setMessages((cur) => {
                const copyArr = [...cur];
                copyArr[copyArr.length - 1] = { role: 'assistant', content: snapshot };
                return copyArr;
              });
            }
          } catch {
            /* partial JSON chunk; wait for more */
          }
        }
      }
      if (!acc && actions.length === 0) throw new Error('empty_stream');

      /* If the model acted without speaking, give the reply a minimal voice. */
      const finalContent = acc || chatConfig.actionFallbackText;
      setMessages((cur) => {
        const copyArr = [...cur];
        copyArr[copyArr.length - 1] = { role: 'assistant', content: finalContent, actions };
        return copyArr;
      });

      const fu = actions.find((a): a is Extract<ChatAction, { type: 'followups' }> => a.type === 'followups');
      if (fu) setFollowups(fu.questions);

      const nav = actions.find((a): a is Extract<ChatAction, { type: 'navigate' }> => a.type === 'navigate');
      if (nav) scheduleNavigate(nav.target);
    } catch {
      setMessages((cur) =>
        cur.length > 0 && cur[cur.length - 1].role === 'assistant' && !cur[cur.length - 1].content ? cur.slice(0, -1) : cur,
      );
      setError(chatConfig.errorText);
    } finally {
      setBusy(false);
    }
  };

  /* Let the visitor read the reply, close the panel, then hand them
   * over to the place on the page the twin pointed at. */
  const scheduleNavigate = (target: string) => {
    window.setTimeout(() => {
      closePanel();
      window.setTimeout(() => {
        if (target.startsWith('project:')) openProjectById(target.slice('project:'.length));
        else window.dispatchEvent(new CustomEvent(SCROLL_SECTION_EVENT, { detail: target }));
      }, FOLD_MS);
    }, 900);
  };

  const pillShown = pillVisible && !footerInView && !demoInView;
  const contactEntries = footerConfig.columns.find((c) => /联系|contact/i.test(c.heading))?.entries ?? [];

  return (
    <>
      {/* Closed: the page's corner lifted, a darker lit layer underneath */}
      {!open && !navMenuOpen && (
        <button
          ref={launcherRef}
          type="button"
          onClick={openFromLauncher}
          className={`chat-pill dogear font-sans-body${pillShown ? ' is-shown' : ''}`}
          aria-hidden={!pillShown}
          tabIndex={pillShown ? 0 : -1}
        >
          <span className="dogear-label">
            <span className="twin-live" aria-hidden="true" />
            <span className="dogear-word-long">{chatConfig.entryLabel}</span>
            <span className="dogear-word-short" aria-hidden="true">{chatConfig.entryLabelShort}</span>
          </span>
          <span className="dogear-corner" aria-hidden="true">
            <span className="dogear-under" />
            <span className="dogear-flap-shadow">
              <span className="dogear-flap" />
            </span>
          </span>
        </button>
      )}

      {/* Open: the panel grows out of the pill's corner */}
      {open && (
        <div className={`twin-layer${closing ? ' is-closing' : ''}`}>
          <div className="twin-scrim" onClick={closePanel} />
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={chatConfig.panelTitle} className="twin font-sans-body">
            <header className="twin-head">
              <div>
                <p className="twin-kicker font-mono-label">
                  <span className="twin-live" aria-hidden="true" />
                  {chatConfig.panelKicker}
                </p>
                <h2 className="twin-title font-serif-display">{chatConfig.panelTitle}</h2>
              </div>
              <div className="twin-head-actions">
                <button
                  type="button"
                  className={`twin-icon-btn${privacyOpen ? ' is-on' : ''}`}
                  onClick={() => setPrivacyOpen((v) => !v)}
                  aria-expanded={privacyOpen}
                  aria-label={`${chatConfig.privacyTitle}：${chatConfig.privacySummary}`}
                  title={chatConfig.privacyTitle}
                >
                  <ShieldCheck size={15} strokeWidth={1.6} />
                </button>
                <button type="button" className="twin-icon-btn twin-close" onClick={closePanel} aria-label={lang === 'en' ? 'Close' : '关闭'}>
                  <X size={16} strokeWidth={1.6} />
                </button>
              </div>
            </header>

            <div ref={listRef} data-lenis-prevent className="twin-body">
              <p className="twin-greeting chat-msg-in">{chatConfig.greeting}</p>

              {userTurns === 0 && (
                <QuestionList
                  label={chatConfig.suggestionsLabel}
                  items={chatConfig.suggestions.map((s) => s.label)}
                  onPick={(label) => send(chatConfig.suggestions.find((s) => s.label === label)?.prompt ?? label)}
                />
              )}

              {messages.map((m, i) => {
                const live = busy && i === messages.length - 1;
                if (m.role === 'user') {
                  return (
                    <p key={i} className="twin-q chat-msg-in">
                      {m.content}
                    </p>
                  );
                }
                return (
                  <div key={i} className="twin-a chat-msg-in">
                    {live && !m.content ? (
                      /* before the first token: the label shimmers while the twin reads */
                      <p className="twin-thinking font-mono-label">{chatConfig.thinkingText}</p>
                    ) : (
                      <>
                        <div className="twin-a-text">
                          <Markdown text={m.content} />
                          {live && <span className="chat-caret twin-caret" aria-hidden="true" />}
                        </div>
                        {!live &&
                          m.actions
                            ?.filter((a): a is Extract<ChatAction, { type: 'show_case' }> => a.type === 'show_case')
                            .map((a) => <CaseCallout key={a.project} id={a.project} />)}
                        {!live && m.actions?.some((a) => a.type === 'send_resume') && <ResumeCallout />}
                        {!live && m.content && (
                          <button type="button" className="twin-copy font-mono-label" onClick={() => copyText(`msg-${i}`, m.content)}>
                            {copiedKey === `msg-${i}` ? <Check size={12} strokeWidth={2} /> : <Copy size={12} strokeWidth={1.6} />}
                            {chatConfig.copyLabel}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}

              {!busy && followups.length > 0 && <QuestionList label={chatConfig.followupsLabel} items={followups} onPick={send} />}

              {error && (
                <p className="twin-error">
                  {error}
                  <button type="button" className="text-link" onClick={() => send(lastQuestionRef.current, true)}>
                    {chatConfig.retryLabel}
                  </button>
                </p>
              )}

              {showLead && !busy && (
                <section className="twin-lead chat-msg-in">
                  <h3>{chatConfig.leadTitle}</h3>
                  <p>{chatConfig.leadBody}</p>
                  <ul>
                    {contactEntries.map((entry) => {
                      const Icon = entry.href?.startsWith('mailto:') ? Mail : entry.href?.startsWith('tel:') ? Phone : WeChatIcon;
                      const key = entry.text;
                      return (
                        <li key={key}>
                          <button type="button" onClick={() => copyText(key, entry.text.replace(/^微信：|^WeChat:\s*/i, ''))}>
                            <Icon size={14} strokeWidth={1.5} />
                            <span>{entry.text}</span>
                            {copiedKey === key ? <Check size={13} strokeWidth={2} /> : <Copy size={13} strokeWidth={1.5} />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>

            <div className="twin-compose">
              <div className="twin-field">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) send(input);
                  }}
                  placeholder={chatConfig.placeholder}
                  aria-label={chatConfig.placeholder}
                />
                <button type="button" className="twin-send" onClick={() => send(input)} disabled={busy || !input.trim()} aria-label={chatConfig.sendLabel}>
                  <ArrowUp size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </div>
            </div>

            {privacyOpen && (
              <div role="note" className="twin-privacy">
                <p className="twin-privacy-title">{chatConfig.privacyTitle}</p>
                <p className="twin-privacy-summary">{chatConfig.privacySummary}</p>
                {chatConfig.privacyDetails.map((detail) => (
                  <p key={detail}>{detail}</p>
                ))}
                <a href={chatConfig.privacyPolicyUrl} target="_blank" rel="noreferrer">
                  {chatConfig.privacyPolicyLabel}
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
