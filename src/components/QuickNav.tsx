import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { lenisStore } from '../lib/lenis';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

/**
 * A rail of ticks in the left margin, one per project on the home page,
 * like the graduations on a rule. The tick of the project on screen is
 * long and lit; hovering the rail opens it into a list of names. It only
 * shows while the visitor is among the projects. On phones it becomes a
 * small chip in the bottom-left corner that opens the same list.
 */

interface Item {
  key: string;
  target: string;
  no: string;
  label: string;
}

export default function QuickNav() {
  const { galleryConfig, sympoConfig, navigationConfig, getProjectById } = useConfigs();
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [demoInView, setDemoInView] = useState(false);
  const chipRef = useRef<HTMLDivElement>(null);

  const items = useMemo<Item[]>(() => {
    const no = (id: string) => String(galleryConfig.projects.findIndex((p) => p.id === id) + 1).padStart(2, '0');
    const list: Item[] = [{ key: 'sympo', target: 'sympo', no: no('sympo'), label: sympoConfig.title }];
    const copilot = getProjectById('manufacturing-copilot');
    if (copilot) list.push({ key: copilot.id, target: 'live-demos', no: no(copilot.id), label: copilot.title });
    galleryConfig.exhibitIds.forEach((id) => {
      const p = getProjectById(id);
      if (p) list.push({ key: id, target: `case-${id}`, no: no(id), label: p.title });
    });
    list.push({ key: 'archive', target: 'archive', no: `${String(list.length + 1).padStart(2, '0')}+`, label: galleryConfig.archiveLabel });
    return list;
  }, [galleryConfig, sympoConfig, getProjectById]);

  /* Which project holds the reading line (40% down the screen), and whether
   * the visitor is among the projects at all. */
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current = 0;
      items.forEach((it, i) => {
        const el = document.getElementById(it.target);
        if (el && el.getBoundingClientRect().top <= line) current = i;
      });
      const first = document.getElementById(items[0].target);
      const last = document.getElementById(items[items.length - 1].target);
      const inRange =
        !!first && !!last && first.getBoundingClientRect().top <= window.innerHeight * 0.6 && last.getBoundingClientRect().bottom >= line;
      setActive(current);
      setShown(inRange);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  /* The live demo keeps its own controls along the bottom edge on phones,
   * so the chip steps aside while the demo holds the screen. */
  useEffect(() => {
    const demo = document.getElementById('live-demos');
    if (!demo || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => setDemoInView(entries[0].isIntersecting), { rootMargin: '-20% 0px -20% 0px' });
    io.observe(demo);
    return () => io.disconnect();
  }, []);
  const chipShown = shown && !demoInView;

  /* the phone list folds away by itself once the visitor leaves the projects */
  const sheetVisible = sheetOpen && chipShown;

  /* The phone list closes on a tap anywhere else, or Escape. */
  useEffect(() => {
    if (!sheetVisible) return;
    const onDown = (e: PointerEvent) => {
      if (chipRef.current && !chipRef.current.contains(e.target as Node)) setSheetOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheetOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [sheetVisible]);

  const go = (target: string) => {
    const el = document.getElementById(target);
    if (!el) return;
    setSheetOpen(false);
    const offset = -72;
    if (lenisStore.current && !reduced) lenisStore.current.scrollTo(el, { offset, duration: 1.1 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: reduced ? 'auto' : 'smooth' });
  };

  const list = (
    <ol>
      {items.map((it, i) => (
        <li key={it.key}>
          <a
            href={`#${it.target}`}
            className={i === active ? 'is-active' : undefined}
            aria-current={i === active ? 'true' : undefined}
            onClick={(e) => {
              e.preventDefault();
              go(it.target);
            }}
          >
            <span className="qn-tick" aria-hidden="true" />
            <span className="qn-no font-mono-label">{it.no}</span>
            <span className="qn-label">{it.label}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <nav className={`quicknav font-sans-body${shown ? ' is-shown' : ''}`} aria-label={navigationConfig.quickNavLabel} aria-hidden={!shown} inert={!shown}>
        {list}
      </nav>

      <div ref={chipRef} className={`quicknav-chip font-sans-body${chipShown ? ' is-shown' : ''}${sheetVisible ? ' is-open' : ''}`} aria-hidden={!chipShown} inert={!chipShown}>
        {sheetVisible && (
          <nav className="quicknav-sheet" aria-label={navigationConfig.quickNavLabel}>
            {list}
          </nav>
        )}
        <button type="button" className="quicknav-chip-btn" aria-expanded={sheetVisible} onClick={() => setSheetOpen(!sheetVisible)}>
          <span className="font-mono-label qn-count">
            {String(active + 1).padStart(2, '0')}
            <span className="qn-count-of">/{String(items.length).padStart(2, '0')}</span>
          </span>
          <span className="qn-chip-label">{items[active]?.label ?? navigationConfig.quickNavWord}</span>
          <ChevronUp className="qn-chip-caret" size={14} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
