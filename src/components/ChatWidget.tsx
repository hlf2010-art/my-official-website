import { useEffect, useRef, useState } from 'react';
import { X, Copy, Check, Mail, Phone, Download, ArrowUpRight, CornerDownLeft } from 'lucide-react';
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
 * The AI twin lives on a sheet of vellum under the page.
 *
 * Closed, it shows as a dog-ear: the dark page's bottom-right corner is
 * peeled back and the drafting paper shows through. Opening unfolds that
 * paper diagonally from the same corner; closing folds it back. On the
 * sheet the conversation is set like notes on a drawing: numbered
 * questions in the margin, answers in ink, the materials an answer rests
 * on as callouts, next questions as a contents list with dotted leaders,
 * and the privacy terms in the title block at the foot of the sheet.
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
const FOLD_MS = 420;

const qNo = (n: number) => `Q.${String(n).padStart(2, '0')}`;

/* A case the answer rests on, drawn as a callout with a leader line. */
function CaseCallout({ id }: { id: string }) {
  const { getProjectById, chatConfig } = useConfigs();
  const p = getProjectById(id);
  if (!p) return null;
  const client = p.meta.find((m) => /客户|client/i.test(m.label))?.value ?? p.location;
  return (
    <button type="button" className="vellum-callout" onClick={() => openProjectById(id)}>
      <span className="vellum-leader" aria-hidden="true" />
      <img src={publicAsset(p.image)} alt="" className="vellum-callout-thumb" loading="lazy" decoding="async" />
      <span className="vellum-callout-text">
        <span className="vellum-callout-kicker font-mono-label">{chatConfig.sourceLabel}</span>
        <span className="vellum-callout-title">{p.title}</span>
        <span className="vellum-callout-meta">{client}{'\u3000'}{p.year}</span>
      </span>
      <span className="vellum-callout-go">
        {chatConfig.caseCtaLabel}
        <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
      </span>
    </button>
  );
}

/* The résumé, attached to the sheet. */
function ResumeCallout() {
  const { chatConfig, experienceConfig } = useConfigs();
  return (
    <a className="vellum-callout" href={publicAsset(experienceConfig.resumePath)} download>
      <span className="vellum-leader" aria-hidden="true" />
      <span className="vellum-callout-text">
        <span className="vellum-callout-kicker font-mono-label">{chatConfig.attachmentLabel}</span>
        <span className="vellum-callout-title">{chatConfig.resumeTitle}</span>
        <span className="vellum-callout-meta">{chatConfig.resumeSubtitle}</span>
      </span>
      <span className="vellum-callout-go">
        <Download size={13} strokeWidth={1.6} aria-hidden="true" />
        {chatConfig.resumeCtaLabel}
      </span>
    </a>
  );
}

/* Questions as a contents list: text, dotted leader, the number it would take. */
function QuestionIndex({ label, items, startAt, onPick }: { label: string; items: string[]; startAt: number; onPick: (q: string) => void }) {
  return (
    <div className="vellum-index chat-msg-in">
      <p className="vellum-index-label font-mono-label">{label}</p>
      <ul>
        {items.map((q, i) => (
          <li key={q}>
            <button type="button" onClick={() => onPick(q)}>
              <span className="vellum-index-q">{q}</span>
              <span className="vellum-index-dots" aria-hidden="true" />
              <span className="vellum-index-no font-mono-label">{qNo(startAt + i)}</span>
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

  /* Fold the sheet back into its corner, then unmount it. */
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

  // The launcher unmounts while the sheet is open. Give React one frame to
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

  /* The footer has its own entry to the twin, so the corner stays flat
   * while the footer is on screen. */
  useEffect(() => {
    const footer = document.getElementById('footer');
    if (!footer || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => setFooterInView(entries[0].isIntersecting), { threshold: 0.05 });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  /* Live demos have their own controls in this corner; any element marked
   * [data-chat-hide] keeps the dog-ear flat while it holds the screen. The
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

  /* While the sheet is open the page behind it holds still. */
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

  /* Let the visitor read the reply, fold the sheet away, then hand them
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
  let turn = 0;

  return (
    <>
      {/* Closed: the page corner peeled back over the vellum beneath */}
      {!open && !navMenuOpen && (
        <button
          ref={launcherRef}
          type="button"
          onClick={openFromLauncher}
          className={`chat-pill dogear${pillShown ? ' is-shown' : ''}`}
          aria-hidden={!pillShown}
          tabIndex={pillShown ? 0 : -1}
        >
          <span className="dogear-label font-sans-body">{chatConfig.entryLabel}</span>
          <span className="dogear-corner" aria-hidden="true">
            <span className="dogear-under" />
            <span className="dogear-flap-shadow">
              <span className="dogear-flap" />
            </span>
          </span>
        </button>
      )}

      {/* Open: the sheet */}
      {open && (
        <div className={`vellum-layer${closing ? ' is-closing' : ''}`}>
          <div className="vellum-scrim" onClick={closePanel} />
          <div className="vellum-drop">
            <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={chatConfig.panelTitle} className="vellum font-sans-body">
              <span className="vellum-reg is-tl" aria-hidden="true" />
              <span className="vellum-reg is-tr" aria-hidden="true" />
              <span className="vellum-reg is-bl" aria-hidden="true" />

              <header className="vellum-head">
                <div>
                  <p className="vellum-kicker font-mono-label">{chatConfig.panelKicker}</p>
                  <h2 className="vellum-title">{chatConfig.panelTitle}</h2>
                </div>
                <button type="button" className="vellum-close" onClick={closePanel} aria-label={lang === 'en' ? 'Close' : '关闭'}>
                  <X size={18} strokeWidth={1.5} />
                </button>
              </header>
              <div className="vellum-rule" aria-hidden="true" />

              <div ref={listRef} data-lenis-prevent className="vellum-body">
                <p className="vellum-greeting">{chatConfig.greeting}</p>

                {userTurns === 0 && (
                  <QuestionIndex
                    label={chatConfig.suggestionsLabel}
                    items={chatConfig.suggestions.map((s) => s.label)}
                    startAt={1}
                    onPick={(label) => send(chatConfig.suggestions.find((s) => s.label === label)?.prompt ?? label)}
                  />
                )}

                {messages.map((m, i) => {
                  const live = busy && i === messages.length - 1;
                  if (m.role === 'user') {
                    turn += 1;
                    return (
                      <p key={i} className="vellum-q chat-msg-in">
                        <span className="vellum-margin font-mono-label">{qNo(turn)}</span>
                        <span className="vellum-q-text">{m.content}</span>
                      </p>
                    );
                  }
                  return (
                    <div key={i} className="vellum-a chat-msg-in">
                      <span className="vellum-margin font-mono-label">A.</span>
                      <div className="vellum-a-body">
                        {live && !m.content ? (
                          /* before the first token: a pencil line drawing while the twin reads */
                          <p className="vellum-thinking">
                            <span className="vellum-pencil" aria-hidden="true" />
                            {chatConfig.thinkingText}
                          </p>
                        ) : (
                          <>
                            <div className="vellum-a-text">
                              <Markdown text={m.content} />
                              {live && <span className="chat-caret vellum-caret" aria-hidden="true" />}
                            </div>
                            {!live &&
                              m.actions
                                ?.filter((a): a is Extract<ChatAction, { type: 'show_case' }> => a.type === 'show_case')
                                .map((a) => <CaseCallout key={a.project} id={a.project} />)}
                            {!live && m.actions?.some((a) => a.type === 'send_resume') && <ResumeCallout />}
                            {!live && m.content && (
                              <button type="button" className="vellum-copy font-mono-label" onClick={() => copyText(`msg-${i}`, m.content)}>
                                {copiedKey === `msg-${i}` ? <Check size={12} strokeWidth={2} /> : <Copy size={12} strokeWidth={1.6} />}
                                {chatConfig.copyLabel}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}

                {!busy && followups.length > 0 && (
                  <QuestionIndex label={chatConfig.followupsLabel} items={followups} startAt={userTurns + 1} onPick={send} />
                )}

                {error && (
                  <p className="vellum-error">
                    {error}
                    <button type="button" onClick={() => send(lastQuestionRef.current, true)}>
                      {chatConfig.retryLabel}
                    </button>
                  </p>
                )}

                {showLead && !busy && (
                  <section className="vellum-lead chat-msg-in">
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

              {/* Writing on the sheet: a ruled line, a red pencil caret */}
              <div className="vellum-input">
                <span className="vellum-margin font-mono-label" aria-hidden="true">{qNo(userTurns + 1)}</span>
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
                <button type="button" className="vellum-send font-mono-label" onClick={() => send(input)} disabled={busy || !input.trim()}>
                  <CornerDownLeft size={12} strokeWidth={1.8} aria-hidden="true" />
                  {chatConfig.sendLabel}
                </button>
              </div>

              {/* Title block: the sheet number and the terms it is drawn under */}
              <footer className="vellum-titleblock font-mono-label">
                <span>No. 00</span>
                <span>{chatConfig.privacySummary}</span>
                <button
                  type="button"
                  onClick={() => setPrivacyOpen((v) => !v)}
                  aria-expanded={privacyOpen}
                  aria-label={`${chatConfig.privacyTitle}：${chatConfig.privacySummary}`}
                >
                  {chatConfig.privacyTriggerLabel}
                </button>
              </footer>

              {privacyOpen && (
                <div role="note" className="vellum-privacy">
                  <p className="vellum-privacy-title">{chatConfig.privacyTitle}</p>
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
        </div>
      )}
    </>
  );
}
