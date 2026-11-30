import { useEffect, useRef, useState } from 'react';
import { X, Send, Sparkles, Copy, Check, Mail, Phone, Maximize2, Minimize2, FileText, Download, ArrowUpRight, ShieldCheck, ChevronDown } from 'lucide-react';
import { useConfigs, useLang } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { lenisStore } from '../lib/lenis';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { Markdown } from '../lib/markdown';
import { OPEN_EVENT, SCROLL_SECTION_EVENT, openProjectById } from '../lib/chatEvents';
import WeChatIcon from './icons/WeChatIcon';
import { publicAsset } from '../lib/publicAsset';
import { ROUTE_CHANGE_EVENT } from '../lib/routes';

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

/* Symbolic mark for the AI assistant — a spark inside a hairline disc.
   Extends the entry button's Sparkles + bone-silver language, and stays
   deliberately distinct from the human portrait in the philosophy section. */
function AiMark({ size = 26 }: { size?: number }) {
  return (
    <span
      role="img"
      aria-label="AI assistant"
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(200,199,187,0.07)',
        border: '1px solid rgba(200,199,187,0.38)',
        boxShadow: '0 2px 10px rgba(0,0,0,0.4)',
      }}
    >
      <Sparkles size={Math.round(size * 0.46)} strokeWidth={1.5} color="#C8C7BB" />
    </span>
  );
}

/* Rich project card inserted into the chat by the show_case_card tool. */
function CaseCard({ id }: { id: string }) {
  const { getProjectById, chatConfig } = useConfigs();
  const p = getProjectById(id);
  if (!p) return null;
  const client =
    p.meta.find((m) => /客户|client/i.test(m.label))?.value ?? p.location;
  return (
    <button
      onClick={() => openProjectById(id)}
      className="font-sans-body"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        width: '100%',
        textAlign: 'left',
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(255,255,255,0.13)',
        borderRadius: '14px',
        padding: '10px 12px',
        cursor: 'pointer',
        transition:
          'border-color 0.3s var(--ease-expo), background-color 0.3s var(--ease-expo)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgba(200,199,187,0.55)';
        e.currentTarget.style.background = 'rgba(200,199,187,0.07)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.13)';
        e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
      }}
    >
      <img
        src={publicAsset(p.image)}
        alt={p.title}
        style={{
          width: 52,
          height: 52,
          borderRadius: '10px',
          objectFit: 'cover',
          flexShrink: 0,
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          className="font-serif-display"
          style={{
            margin: 0,
            fontSize: '14.5px',
            fontWeight: 400,
            letterSpacing: '0.03em',
            color: '#EDEAE3',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {p.title}
        </p>
        <p
          style={{
            margin: '4px 0 0',
            fontSize: '11px',
            fontWeight: 300,
            letterSpacing: '0.04em',
            color: 'rgba(237, 234, 227,0.6)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {client}{'\u2003'}{p.year}
        </p>
      </div>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          flexShrink: 0,
          fontSize: '11px',
          letterSpacing: '0.06em',
          color: '#C8C7BB',
        }}
      >
        {chatConfig.caseCtaLabel}
        <ArrowUpRight size={12} strokeWidth={1.8} />
      </span>
    </button>
  );
}

/* Résumé download card inserted into the chat by the send_resume tool. */
function ResumeCard() {
  const { chatConfig, experienceConfig } = useConfigs();
  return (
    <a
      href={experienceConfig.resumePath}
      download
      className="font-sans-body"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        textDecoration: 'none',
        background: 'rgba(200,199,187,0.07)',
        border: '1px solid rgba(200,199,187,0.3)',
        borderRadius: '14px',
        padding: '12px 14px',
        transition:
          'border-color 0.3s var(--ease-expo), background-color 0.3s var(--ease-expo)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgba(200,199,187,0.6)';
        e.currentTarget.style.background = 'rgba(200,199,187,0.12)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgba(200,199,187,0.3)';
        e.currentTarget.style.background = 'rgba(200,199,187,0.07)';
      }}
    >
      <FileText size={20} strokeWidth={1.5} color="#C8C7BB" style={{ flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          className="font-serif-display"
          style={{ margin: 0, fontSize: '14px', fontWeight: 400, letterSpacing: '0.03em', color: '#EDEAE3' }}
        >
          {chatConfig.resumeTitle}
        </p>
        <p
          style={{
            margin: '3px 0 0',
            fontSize: '11px',
            fontWeight: 300,
            letterSpacing: '0.05em',
            color: 'rgba(237, 234, 227,0.6)',
          }}
        >
          {chatConfig.resumeSubtitle}
        </p>
      </div>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          flexShrink: 0,
          fontSize: '11px',
          letterSpacing: '0.08em',
          color: '#C8C7BB',
          border: '1px solid rgba(200,199,187,0.4)',
          borderRadius: '999px',
          padding: '8px 14px',
        }}
      >
        <Download size={11} strokeWidth={1.8} />
        {chatConfig.resumeCtaLabel}
      </span>
    </a>
  );
}

export default function ChatWidget() {
  const { chatConfig, footerConfig } = useConfigs();
  const { lang } = useLang();
  const isMobile = useIsMobile();

  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [pillVisible, setPillVisible] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [followups, setFollowups] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [hoveredMsg, setHoveredMsg] = useState<number | null>(null);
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

  const closePanel = () => {
    setOpen(false);
    setExpanded(false);
  };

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

  // The floating launcher deliberately unmounts while the panel is open. Give
  // React one post-commit frame to remount it before returning keyboard focus.
  // For event-driven opens, retain the original trigger when it still exists.
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
    }
    if (!wasOpenRef.current) return;
    const frame = requestAnimationFrame(() => {
      const trigger = returnFocusRef.current;
      if (trigger && document.contains(trigger)) {
        trigger.focus();
      } else {
        launcherRef.current?.focus();
      }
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

  /* Hide the floating pill while the footer is on screen — it would cover
   * the contact/location columns (worst on mobile), and the footer already
   * offers its own "chat with AI Linfeng" entry, so nothing is lost. */
  useEffect(() => {
    const footer = document.getElementById('footer');
    if (!footer || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => setFooterInView(entries[0].isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  /* Step aside while a live demo holds the middle of the screen: the demo
   * has its own input, send button, skip and progress controls in exactly
   * the corner the pill occupies. Any element marked [data-chat-hide]
   * counts; the set is re-scanned after each route change because demos
   * mount lazily. */
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const inView = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
        setDemoInView(inView.size > 0);
      },
      { rootMargin: '-30% 0px -30% 0px' }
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
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
    }
  }, [open]);

  /* While the chat is open, freeze the page behind it so wheel/touch
   * scrolls the conversation, not the site. */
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
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const userTurns = messages.filter((m) => m.role === 'user').length;
  const showLead =
    userTurns >= 3 || messages.some((m) => m.role === 'user' && LEAD_INTENT.test(m.content));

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
            /* partial JSON chunk — wait for more */
          }
        }
      }
      if (!acc && actions.length === 0) throw new Error('empty_stream');

      /* Attach cards/actions to the reply; if the model spoke no text but did
       * act, give the reply a minimal voice so the bubble isn't empty. */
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
        cur.length > 0 && cur[cur.length - 1].role === 'assistant' && !cur[cur.length - 1].content
          ? cur.slice(0, -1)
          : cur
      );
      setError(chatConfig.errorText);
    } finally {
      setBusy(false);
    }
  };

  /* Let the visitor read the reply first, then close the panel and hand them
   * over to the page — the hand-off IS the magic moment, on every device. */
  const scheduleNavigate = (target: string) => {
    window.setTimeout(() => {
      closePanel();
      window.setTimeout(() => {
        if (target.startsWith('project:')) {
          openProjectById(target.slice('project:'.length));
        } else {
          window.dispatchEvent(new CustomEvent(SCROLL_SECTION_EVENT, { detail: target }));
        }
      }, 380);
    }, 900);
  };

  const pillShown = pillVisible && !footerInView && !demoInView;

  const contactEntries = footerConfig.columns.find((c) => /联系|contact/i.test(c.heading))?.entries ?? [];

  return (
    <>
      {/* Floating entry — appears after scrolling past hero */}
      {!open && !navMenuOpen && (
        <button
          ref={launcherRef}
          onClick={openFromLauncher}
          className="font-sans-body chat-pill"
          style={{
            position: 'fixed',
            right: isMobile ? '5vw' : '32px',
            bottom: isMobile ? 'calc(20px + env(safe-area-inset-bottom, 0px))' : '28px',
            zIndex: 200,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            minHeight: isMobile ? 44 : undefined,
            padding: '12px 22px',
            borderRadius: '40px',
            border: '1px solid rgba(255,255,255,0.25)',
            background: 'rgba(20,20,19,0.72)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            color: '#EDEAE3',
            fontSize: '12px',
            letterSpacing: '0.12em',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.3), 0 10px 28px rgba(0,0,0,0.35)',
            opacity: pillShown ? 1 : 0,
            transform: pillShown ? 'translateY(0)' : 'translateY(16px)',
            pointerEvents: pillShown ? 'auto' : 'none',
            transition:
              'opacity 0.5s var(--ease-expo), transform 0.5s var(--ease-expo), border-color 0.3s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'rgba(200,199,187,0.7)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)';
          }}
        >
          <Sparkles size={13} strokeWidth={1.5} color="#C8C7BB" />
          {chatConfig.entryLabel}
        </button>
      )}

      {/* Panel */}
      {open && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 300 }}>
          <div
            onClick={closePanel}
            style={{ position: 'absolute', inset: 0, background: 'rgba(2,5,8,0.55)' }}
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={chatConfig.panelTitle}
            style={{
              position: 'absolute',
              right: isMobile ? 0 : expanded ? '50%' : '24px',
              bottom: isMobile ? 0 : expanded ? '50%' : '24px',
              top: isMobile ? 0 : 'auto',
              left: isMobile ? 0 : 'auto',
              transform: !isMobile && expanded ? 'translate(50%, 50%)' : 'none',
              width: isMobile ? '100%' : expanded ? 'min(880px, 94vw)' : '400px',
              height: isMobile ? '100dvh' : expanded ? 'min(820px, 92dvh)' : 'min(640px, 84vh)',
              transition:
                'width 0.55s var(--ease-expo), height 0.55s var(--ease-expo), right 0.55s var(--ease-expo), bottom 0.55s var(--ease-expo), transform 0.55s var(--ease-expo)',
              background: 'rgba(20,20,19,0.9)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: isMobile ? 0 : '18px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 4px 12px rgba(0,0,0,0.35), 0 24px 72px rgba(0,0,0,0.45)',
              animation: 'rise var(--dur-move) var(--ease-expo)',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                padding: isMobile
                  ? 'calc(22px + env(safe-area-inset-top, 0px)) 22px 16px'
                  : '22px 22px 16px',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <AiMark size={38} />
                <div>
                  <p
                    className="font-serif-display"
                    style={{
                      margin: 0,
                      fontSize: '20px',
                      fontWeight: 300,
                      letterSpacing: '0.06em',
                      color: '#EDEAE3',
                    }}
                  >
                    {chatConfig.panelTitle}
                  </p>
                  <p
                    className="font-sans-body"
                    style={{
                      margin: '6px 0 0',
                      fontSize: '10px',
                      letterSpacing: '0.2em',
                      textTransform: 'uppercase',
                      color: 'rgba(237, 234, 227,0.6)',
                    }}
                  >
                    {chatConfig.panelSubtitle}
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                {!isMobile && (
                  <button
                    onClick={() => setExpanded((v) => !v)}
                    aria-label={expanded ? 'Collapse' : 'Expand'}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'rgba(237, 234, 227,0.6)',
                      cursor: 'pointer',
                      padding: '4px',
                      transition: 'color 0.3s var(--ease-expo), transform 0.2s var(--ease-expo)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#EDEAE3';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = 'rgba(237, 234, 227,0.6)';
                    }}
                  >
                    {expanded ? <Minimize2 size={16} strokeWidth={1.5} /> : <Maximize2 size={16} strokeWidth={1.5} />}
                  </button>
                )}
                <button
                  onClick={() => {
                    closePanel();
                  }}
                  aria-label="Close"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'rgba(237, 234, 227,0.6)',
                  cursor: 'pointer',
                  padding: isMobile ? '10px' : '4px',
                }}
              >
                <X size={18} strokeWidth={1.5} />
              </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={listRef}
              data-lenis-prevent
              style={{
                flex: 1,
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                WebkitOverflowScrolling: 'touch',
                padding: '20px 22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              {/* Greeting */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <AiMark size={26} />
                <div
                  className="font-sans-body"
                  style={{
                    fontSize: '14px',
                    lineHeight: 1.9,
                    fontWeight: 400,
                    color: 'rgba(237, 234, 227,0.85)',
                  }}
                >
                  {chatConfig.greeting}
                </div>
              </div>

              {/* Suggestions (only before first user message) */}
              {userTurns === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {chatConfig.suggestions.map((s) => (
                    <button
                      key={s.label}
                      onClick={() => send(s.prompt)}
                      className="font-sans-body"
                      style={{
                        textAlign: 'left',
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.14)',
                        borderRadius: '12px',
                        padding: '10px 14px',
                        color: 'rgba(237, 234, 227,0.8)',
                        fontSize: '13px',
                        fontWeight: 400,
                        letterSpacing: '0.03em',
                        cursor: 'pointer',
                        transition: 'border-color 0.3s var(--ease-expo), background-color 0.3s var(--ease-expo), color 0.3s var(--ease-expo)',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(200,199,187,0.6)';
                        e.currentTarget.style.background = 'rgba(200,199,187,0.08)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)';
                        e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}

              {messages.map((m, i) =>
                m.role === 'user' ? (
                  <div key={i} className="chat-msg-in" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <div
                      className="font-sans-body"
                      style={{
                        maxWidth: '82%',
                        background: 'rgba(200,199,187,0.14)',
                        border: '1px solid rgba(200,199,187,0.3)',
                        borderRadius: '14px 14px 4px 14px',
                        padding: '10px 14px',
                        fontSize: '13.5px',
                        lineHeight: 1.8,
                        fontWeight: 400,
                        color: '#EDEAE3',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {m.content}
                    </div>
                  </div>
                ) : (
                  <div
                    key={i}
                    className="chat-msg-in"
                    style={{ display: 'flex', alignItems: 'flex-start', gap: 10, position: 'relative' }}
                    onMouseEnter={() => setHoveredMsg(i)}
                    onMouseLeave={() => setHoveredMsg(null)}
                  >
                    <AiMark size={26} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {busy && i === messages.length - 1 && !m.content ? (
                        /* Thinking state — model is reasoning before the first token */
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 4 }}>
                          <span style={{ display: 'inline-flex', gap: 5 }}>
                            {[0, 1, 2].map((d) => (
                              <span key={d} className="chat-dot" style={{ animationDelay: `${d * 0.18}s` }} />
                            ))}
                          </span>
                          <span
                            className="font-sans-body"
                            style={{ fontSize: '12px', fontWeight: 300, color: 'rgba(237, 234, 227,0.6)', letterSpacing: '0.05em' }}
                          >
                            {chatConfig.thinkingText}
                          </span>
                        </div>
                      ) : (
                        <div
                          className="font-sans-body"
                          style={{
                            fontSize: '14px',
                            lineHeight: 1.9,
                            fontWeight: 400,
                            color: 'rgba(237, 234, 227,0.85)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                          }}
                        >
                          <Markdown text={m.content} />
                          {busy && i === messages.length - 1 && (
                            <span className="chat-caret" style={{ color: '#C8C7BB' }}>
                              ▍
                            </span>
                          )}
                          {/* Agentic payload: case cards + résumé card rendered inline */}
                          {!(busy && i === messages.length - 1) &&
                            m.actions?.some((a) => a.type === 'show_case') && (
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 8,
                                  marginTop: 6,
                                }}
                              >
                                {m.actions
                                  .filter(
                                    (a): a is Extract<ChatAction, { type: 'show_case' }> =>
                                      a.type === 'show_case'
                                  )
                                  .map((a) => (
                                    <CaseCard key={a.project} id={a.project} />
                                  ))}
                              </div>
                            )}
                          {!(busy && i === messages.length - 1) &&
                            m.actions?.some((a) => a.type === 'send_resume') && (
                              <div style={{ marginTop: 6 }}>
                                <ResumeCard />
                              </div>
                            )}
                        </div>
                      )}
                      {/* Action row under the reply — appears on hover once streaming finished */}
                      {m.content && !(busy && i === messages.length - 1) && (
                        <div
                          style={{
                            marginTop: 2,
                            height: 22,
                            display: 'flex',
                            alignItems: 'center',
                            opacity: isMobile || hoveredMsg === i || copiedKey === `msg-${i}` ? 1 : 0,
                            transition: 'opacity 0.3s var(--ease-expo)',
                          }}
                        >
                          <button
                            onClick={() => copyText(`msg-${i}`, m.content)}
                            aria-label="Copy reply"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              background: 'none',
                              border: 'none',
                              padding: '6px 8px',
                              marginLeft: -4,
                              cursor: 'pointer',
                            }}
                          >
                            {copiedKey === `msg-${i}` ? (
                              <Check size={13} strokeWidth={2} color="#C8C7BB" />
                            ) : (
                              <Copy size={13} strokeWidth={1.5} color="rgba(237, 234, 227,0.6)" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}

              {/* Dynamic follow-up suggestions from the suggest_followups tool */}
              {!busy && followups.length > 0 && (
                <div
                  className="chat-msg-in"
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    paddingLeft: 36,
                  }}
                >
                  {followups.map((q) => (
                    <button
                      key={q}
                      onClick={() => send(q)}
                      className="font-sans-body"
                      style={{
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.16)',
                        borderRadius: '999px',
                        padding: isMobile ? '10px 16px' : '7px 14px',
                        fontSize: '12px',
                        fontWeight: 300,
                        letterSpacing: '0.04em',
                        color: 'rgba(237, 234, 227,0.75)',
                        cursor: 'pointer',
                        transition:
                          'border-color 0.3s var(--ease-expo), background-color 0.3s var(--ease-expo), color 0.3s var(--ease-expo)',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(200,199,187,0.6)';
                        e.currentTarget.style.background = 'rgba(200,199,187,0.08)';
                        e.currentTarget.style.color = '#EDEAE3';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.16)';
                        e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                        e.currentTarget.style.color = 'rgba(237, 234, 227,0.75)';
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {error && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <p
                    className="font-sans-body"
                    style={{ margin: 0, fontSize: '12px', color: 'rgba(255,150,140,0.8)' }}
                  >
                    {error}
                  </p>
                  <button
                    onClick={() => send(lastQuestionRef.current, true)}
                    className="font-sans-body"
                    style={{
                      background: 'none',
                      border: '1px solid rgba(200,199,187,0.4)',
                      borderRadius: '999px',
                      padding: '4px 12px',
                      fontSize: '11px',
                      fontWeight: 300,
                      color: '#C8C7BB',
                      cursor: 'pointer',
                      letterSpacing: '0.06em',
                      transition: 'background-color 0.3s var(--ease-expo)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(200,199,187,0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'none';
                    }}
                  >
                    {chatConfig.retryLabel}
                  </button>
                </div>
              )}

              {/* Lead capture card */}
              {showLead && !busy && (
                <div
                  style={{
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '14px',
                    padding: '18px',
                    background: 'rgba(255,255,255,0.04)',
                    animation: 'rise var(--dur-move) var(--ease-expo)',
                  }}
                >
                  <p
                    className="font-serif-display"
                    style={{
                      margin: 0,
                      fontSize: '16px',
                      fontWeight: 300,
                      letterSpacing: '0.04em',
                      color: '#EDEAE3',
                    }}
                  >
                    {chatConfig.leadTitle}
                  </p>
                  <p
                    className="font-sans-body"
                    style={{
                      margin: '8px 0 14px',
                      fontSize: '12.5px',
                      lineHeight: 1.8,
                      fontWeight: 400,
                      color: 'rgba(237, 234, 227,0.6)',
                    }}
                  >
                    {chatConfig.leadBody}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {contactEntries.map((entry) => {
                      const Icon = entry.href?.startsWith('mailto:')
                        ? Mail
                        : entry.href?.startsWith('tel:')
                          ? Phone
                          : WeChatIcon;
                      const key = entry.text;
                      return (
                        <button
                          key={key}
                          onClick={() => copyText(key, entry.text.replace(/^微信：|^WeChat:\s*/i, ''))}
                          className="font-sans-body"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '10px',
                            background: 'none',
                            border: 'none',
                            padding: '4px 0',
                            color: 'rgba(237, 234, 227,0.85)',
                            fontSize: '13px',
                            letterSpacing: '0.04em',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <Icon size={14} strokeWidth={1.5} color="#C8C7BB" />
                          <span style={{ flex: 1 }}>{entry.text}</span>
                          {copiedKey === key ? (
                            <Check size={13} strokeWidth={2} color="#C8C7BB" />
                          ) : (
                            <Copy size={13} strokeWidth={1.5} color="rgba(237, 234, 227,0.6)" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div
              style={{
                position: 'relative',
                padding: '14px 16px',
                paddingBottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
                borderTop: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '30px',
                  padding: '6px 8px 6px 18px',
                }}
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) send(input);
                  }}
                  placeholder={chatConfig.placeholder}
                  aria-label={chatConfig.placeholder}
                  className="font-sans-body"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    background: 'none',
                    border: 'none',
                    outline: 'none',
                    color: '#EDEAE3',
                    fontSize: '13.5px',
                    fontWeight: 400,
                    letterSpacing: '0.02em',
                  }}
                />
                <button
                  onClick={() => send(input)}
                  disabled={busy || !input.trim()}
                  aria-label="Send"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    border: 'none',
                    background: busy || !input.trim() ? 'rgba(255,255,255,0.1)' : '#EDEAE3',
                    color: busy || !input.trim() ? 'rgba(237, 234, 227,0.4)' : '#141413',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: busy || !input.trim() ? 'default' : 'pointer',
                    transition: 'background-color 0.3s var(--ease-expo), color 0.3s var(--ease-expo), transform 0.2s var(--ease-expo)',
                    flexShrink: 0,
                  }}
                >
                  <Send size={14} strokeWidth={1.8} />
                </button>
              </div>
              <div
                style={{
                  marginTop: 5,
                  display: 'flex',
                  justifyContent: 'center',
                }}
              >
                <button
                  type="button"
                  onClick={() => setPrivacyOpen((value) => !value)}
                  aria-expanded={privacyOpen}
                  aria-label={`${chatConfig.privacyTitle}：${chatConfig.privacySummary}`}
                  title={chatConfig.privacySummary}
                  className="font-sans-body"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '2px 4px',
                    border: 0,
                    background: 'transparent',
                    color: privacyOpen ? '#C8C7BB' : 'rgba(200,199,187,0.58)',
                    cursor: 'pointer',
                    fontSize: 10,
                    fontWeight: 400,
                    letterSpacing: '0.04em',
                    transition: 'color 0.25s var(--ease-expo)',
                  }}
                >
                  <ShieldCheck size={10.5} strokeWidth={1.6} />
                  <span>{chatConfig.privacyTriggerLabel}</span>
                  <ChevronDown
                    size={9}
                    strokeWidth={1.5}
                    style={{
                      transform: privacyOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.25s var(--ease-expo)',
                    }}
                  />
                </button>
              </div>
              {privacyOpen && (
                <div
                  role="note"
                  className="font-sans-body"
                  style={{
                    position: 'absolute',
                    left: 16,
                    right: 16,
                    bottom: 'calc(100% - 7px)',
                    zIndex: 4,
                    maxHeight: 'min(300px, 44vh)',
                    overflowY: 'auto',
                    padding: '14px 15px',
                    border: '1px solid rgba(200,199,187,0.24)',
                    borderRadius: 12,
                    background: 'rgba(31,31,30,0.98)',
                    boxShadow: '0 -4px 12px rgba(0,0,0,0.22), 0 16px 44px rgba(0,0,0,0.48)',
                    color: 'rgba(237, 234, 227,0.62)',
                    fontSize: 10.5,
                    fontWeight: 300,
                    lineHeight: 1.65,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 9 }}>
                    <ShieldCheck size={14} strokeWidth={1.6} color="#C8C7BB" style={{ flexShrink: 0 }} />
                    <span style={{ color: '#EDEAE3', fontSize: 11.5, fontWeight: 500 }}>
                      {chatConfig.privacyTitle}
                    </span>
                    <span style={{ color: 'rgba(237, 234, 227,0.6)', fontSize: 10 }}>
                      {chatConfig.privacySummary}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {chatConfig.privacyDetails.map((detail) => (
                      <p key={detail} style={{ margin: 0 }}>
                        {detail}
                      </p>
                    ))}
                  </div>
                  <a
                    href={chatConfig.privacyPolicyUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-block',
                      marginTop: 9,
                      color: '#C8C7BB',
                      textDecoration: 'none',
                      borderBottom: '1px solid rgba(200,199,187,0.36)',
                    }}
                  >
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
