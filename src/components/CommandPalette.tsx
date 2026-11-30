import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, Copy, Download, Folder, Hash, Languages, MessageCircle, Search } from 'lucide-react';
import { useConfigs, useLang } from '../i18n-hooks';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { OPEN_PALETTE_EVENT } from '../lib/palette';
import { openLinfengChat } from '../lib/chatEvents';
import { publicAsset } from '../lib/publicAsset';

interface Item {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  keywords: string;
  run: () => void | 'keep';
}

const ICON = { size: 15, strokeWidth: 1.6, 'aria-hidden': true } as const;

/**
 * ⌘K. One field in the middle of the screen: every project, every section,
 * and the few things a visitor actually wants to do (copy the email, get the
 * résumé, ask the AI twin, switch language). Arrow keys move, Enter runs,
 * Esc closes. `/` opens it too when you are not typing somewhere.
 */
export default function CommandPalette() {
  const { paletteConfig: t, galleryConfig, experienceConfig, footerConfig } = useConfigs();
  const { lang, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setActive(0);
    setCopied(false);
  }, []);

  useDialogFocus({ open, containerRef: panelRef, initialFocusRef: inputRef, onEscape: close });

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const el = document.activeElement as HTMLElement | null;
        const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
        if (!typing) {
          e.preventDefault();
          setOpen(true);
        }
      }
    };
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const email = useMemo(() => {
    for (const col of footerConfig.columns) {
      const hit = col.entries.find((e) => e.href?.startsWith('mailto:'));
      if (hit) return hit.text;
    }
    return '';
  }, [footerConfig]);

  const items = useMemo<Item[]>(() => {
    const roleOf = (p: (typeof galleryConfig.projects)[number]) =>
      p.meta.find((m) => m.label === '角色' || m.label === 'Role')?.value ?? '';
    const work: Item[] = galleryConfig.projects.map((p) => ({
      id: `p-${p.id}`,
      group: t.groups.work,
      label: p.title,
      hint: `${p.year}\u2003${roleOf(p)}`,
      icon: <Folder {...ICON} />,
      keywords: `${p.title} ${p.subtitle} ${roleOf(p)} ${p.year}`,
      run: () => {
        window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: p.id }));
      },
    }));
    const go: Item[] = t.sections.map((s) => ({
      id: `s-${s.id}`,
      group: t.groups.go,
      label: s.label,
      hint: s.hint,
      icon: <Hash {...ICON} />,
      keywords: `${s.label} ${s.hint}`,
      run: () => {
        window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: s.id }));
      },
    }));
    const contact: Item[] = [
      ...(email
        ? [{
            id: 'c-email',
            group: t.groups.contact,
            label: t.copyEmail,
            hint: email,
            icon: <Copy {...ICON} />,
            keywords: `email mail ${email} ${t.copyEmail}`,
            run: () => {
              navigator.clipboard?.writeText(email).catch(() => {});
              setCopied(true);
              window.setTimeout(close, 700);
              return 'keep' as const;
            },
          }]
        : []),
      {
        id: 'c-resume',
        group: t.groups.contact,
        label: t.resume,
        icon: <Download {...ICON} />,
        keywords: `resume cv pdf ${t.resume}`,
        run: () => {
          window.open(publicAsset(experienceConfig.resumePath), '_blank', 'noopener');
        },
      },
      {
        id: 'c-chat',
        group: t.groups.contact,
        label: t.chat,
        icon: <MessageCircle {...ICON} />,
        keywords: `ai chat ask ${t.chat}`,
        run: () => openLinfengChat(),
      },
    ];
    const settings: Item[] = [
      {
        id: 'x-lang',
        group: t.groups.settings,
        label: t.switchLang,
        icon: <Languages {...ICON} />,
        keywords: 'language lang english chinese 中文 英文 语言',
        run: () => setLang(lang === 'zh' ? 'en' : 'zh'),
      },
    ];
    return [...work, ...go, ...contact, ...settings];
  }, [t, galleryConfig, experienceConfig, email, lang, setLang, close]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) => `${it.label} ${it.keywords}`.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = (it: Item | undefined) => {
    if (!it) return;
    const keep = it.run();
    if (keep !== 'keep') close();
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(shown.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(shown[active]);
    }
  };

  if (!open) return null;

  let lastGroup = '';
  return (
    <div className="palette-scrim" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={panelRef} className="palette" role="dialog" aria-modal="true" aria-label={t.ariaLabel}>
        <div className="palette-field">
          <Search size={16} strokeWidth={1.6} aria-hidden="true" />
          <input
            ref={inputRef}
            className="font-sans-body"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            placeholder={t.placeholder}
            aria-label={t.placeholder}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={shown[active] ? `palette-${shown[active].id}` : undefined}
            spellCheck={false}
            autoComplete="off"
          />
          <kbd className="kbd font-mono-label">esc</kbd>
        </div>
        <ul ref={listRef} id="palette-list" className="palette-list" role="listbox" aria-label={t.ariaLabel}>
          {shown.length === 0 && <li className="palette-empty font-sans-body">{t.empty}</li>}
          {shown.map((it, i) => {
            const header = it.group !== lastGroup ? it.group : null;
            lastGroup = it.group;
            const isActive = i === active;
            return (
              <li key={it.id} role="presentation">
                {header && <div className="palette-group font-mono-label" role="presentation">{header}</div>}
                <div
                  id={`palette-${it.id}`}
                  role="option"
                  aria-selected={isActive}
                  data-index={i}
                  className={`palette-row${isActive ? ' is-active' : ''}`}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(it)}
                >
                  <span className="palette-icon">{it.icon}</span>
                  <span className="palette-label font-sans-body">
                    {it.id === 'c-email' && copied ? t.copied : it.label}
                  </span>
                  {it.hint && <span className="palette-hint font-sans-body">{it.hint}</span>}
                  <span className="palette-enter" aria-hidden="true">
                    {isActive ? <kbd className="kbd font-mono-label">↵</kbd> : <ArrowRight size={13} strokeWidth={1.6} />}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="palette-foot font-mono-label">{t.footHint}</div>
      </div>
    </div>
  );
}
