import { useCallback, useEffect, useLayoutEffect, useRef, useState, lazy, Suspense } from 'react';
import Lenis from 'lenis';
import { lenisStore } from './lib/lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Navigation from './components/Navigation';
import Cursor from './components/Cursor';
import Loader from './components/Loader';
import Foyer from './sections/Foyer';
import { useConfigs, useLang } from './i18n-hooks';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { useAfterFoyer } from './hooks/useAfterFoyer';
import RouteMeta from './components/RouteMeta';
import { navigateTo, ROUTE_CHANGE_EVENT, routeFromLocation } from './lib/routes';
import type { PortfolioRoute } from './lib/routes';
import { installMountSheen } from './lib/mountSheen';
import { readHashId } from './lib/hash';

/* Code-split: three.js (WebGL fluid), the work chapter, chrome that is not
 * the foyer, and the two secondary views leave the entry chunk. */
const ImmersiveGallery = lazy(() => import('./sections/ImmersiveGallery'));
const WorkflowStack = lazy(() => import('./sections/WorkflowStack'));
const MethodTeaser = lazy(() => import('./sections/MethodTeaser'));
const Footer = lazy(() => import('./sections/Footer'));
const WorksIndex = lazy(() => import('./components/WorksIndex'));
const QuickNav = lazy(() => import('./components/QuickNav'));
const ChatWidget = lazy(() => import('./components/ChatWidget'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const AboutPage = lazy(() => import('./pages/about/AboutPage'));
const PhilosophyPage = lazy(() => import('./pages/PhilosophyPage'));
const TokensPage = lazy(() => import('./pages/TokensPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

gsap.registerPlugin(ScrollTrigger);

/* Reading-first backdrop: text-dense pages (project detail, about) skip the
   WebGL fluid entirely — a still gradient in the same palette, zero motion,
   no GPU cost while scrolling long copy. */
function StaticBackdrop() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        background:
          'radial-gradient(120% 90% at 85% 0%, rgba(200,199,187,0.07), transparent 55%),' +
          'radial-gradient(100% 80% at 8% 100%, rgba(200,199,187,0.05), transparent 60%),' +
          '#141413',
      }}
    />
  );
}

/* True while a home chapter below the foyer is still a placeholder: its
 * lazy chunk has not loaded yet, so everything after it will move. */
function homeChaptersPending() {
  if (document.querySelector('#gallery > .is-slot')) return true;
  return ['workflow', 'method', 'footer'].some((id) => {
    const node = document.getElementById(id);
    return !!node && node.childElementCount === 0;
  });
}

/* Resolves once the home chapters have mounted and the document height has
 * stopped changing for a few frames (pin spacers added), or after maxMs.
 * Resolves on the second frame when nothing is loading, so ordinary jumps
 * are not delayed. */
function waitForStableHeight(maxMs = 4000): Promise<void> {
  return new Promise((resolve) => {
    const start = performance.now();
    let last = document.documentElement.scrollHeight;
    let stableFrames = 0;
    let changed = false;
    const tick = () => {
      const h = document.documentElement.scrollHeight;
      if (homeChaptersPending()) {
        changed = true;
        stableFrames = 0;
        last = h;
      } else if (h !== last) {
        changed = true;
        stableFrames = 0;
        last = h;
      } else {
        stableFrames += 1;
      }
      const needed = changed ? 8 : 2;
      if (stableFrames >= needed || performance.now() - start > maxMs) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function App() {
  const { getProjectById } = useConfigs();
  const { lang } = useLang();
  const reducedMotion = usePrefersReducedMotion();
  const afterFoyer = useAfterFoyer(reducedMotion);
  const [revealed, setRevealed] = useState(false);
  const [route, setRoute] = useState<PortfolioRoute>(() => routeFromLocation());
  const lenisRef = useRef<Lenis | null>(null);
  const savedScrollRef = useRef(0);
  const pendingScrollRef = useRef<number | null>(null);
  const pendingSectionRef = useRef<string | null>(null);
  const selectedProjectId = route.kind === 'work' ? route.projectId ?? null : null;
  const aboutOpen = route.kind === 'about';
  const philosophyOpen = route.kind === 'philosophy';
  /* About and the design philosophy are standalone pages that share the
   * same open / back mechanics. */
  const pageOpen = aboutOpen || philosophyOpen;
  const selectedProject = selectedProjectId ? getProjectById(selectedProjectId) : null;

  useEffect(() => installMountSheen(), []);

  useEffect(() => {
    const syncRoute = () => setRoute(routeFromLocation());
    const previousScrollRestoration = window.history.scrollRestoration;
    // Route changes reuse one document. Let the route determine its landing
    // position instead of allowing the browser to restore the home position
    // after the new view has mounted.
    window.history.scrollRestoration = 'manual';
    window.addEventListener('popstate', syncRoute);
    window.addEventListener(ROUTE_CHANGE_EVENT, syncRoute);
    if (window.location.pathname === '/') navigateTo({ kind: 'home', locale: 'zh' }, { replace: true });
    return () => {
      window.history.scrollRestoration = previousScrollRestoration;
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener(ROUTE_CHANGE_EVENT, syncRoute);
    };
  }, []);

  const handleSelectProject = useCallback((id: string, hash?: string) => {
    savedScrollRef.current = window.scrollY;
    // Stop the long showcase track and any in-flight Lenis momentum before
    // swapping it for a lazy-loaded detail view. Waiting until the new route
    // paints is too late: Lenis can reapply the old deep-page position while
    // the Suspense boundary is still empty.
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    pendingScrollRef.current = 0;
    navigateTo({ kind: 'work', locale: lang, projectId: id }, hash ? { hash } : {});
  }, [lang]);

  const handleBack = useCallback(() => {
    pendingScrollRef.current = savedScrollRef.current;
    navigateTo({ kind: 'home', locale: lang });
  }, [lang]);

  /* The standalone About page reuses the same view-switch mechanics as the
   * project detail: save the home scroll position, land at the top, restore
   * on the way back. */
  const handleOpenPage = useCallback((kind: 'about' | 'philosophy') => {
    savedScrollRef.current = window.scrollY;
    // Stop any in-flight home-page momentum before replacing its content.
    // Native scroll and Lenis keep separate state, so update both now; the
    // layout effect below repeats this after the About page has mounted.
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    pendingScrollRef.current = 0;
    navigateTo({ kind, locale: lang });
  }, [lang]);
  const handleOpenAbout = useCallback(() => handleOpenPage('about'), [handleOpenPage]);
  const handleOpenPhilosophy = useCallback(() => handleOpenPage('philosophy'), [handleOpenPage]);

  const handleBackAbout = useCallback(() => {
    pendingScrollRef.current = savedScrollRef.current;
    navigateTo({ kind: 'home', locale: lang });
  }, [lang]);

  /* Bridge for the AI twin's navigate actions: open a project detail page or
   * scroll to a home section (works from both the home and detail views). */
  const breatheHighlight = (el: HTMLElement) => {
    const computed = getComputedStyle(el);
    const prevInlinePos = el.style.position;
    if (computed.position === 'static') el.style.position = 'relative';
    const overlay = document.createElement('div');
    overlay.className = 'section-breathe';
    el.appendChild(overlay);
    overlay.addEventListener('animationend', () => {
      overlay.remove();
      if (computed.position === 'static') el.style.position = prevInlinePos;
    });
  };

  /* Smooth-scroll helper: Lenis when available, native instant jump as the
   * fallback (reduced motion, or Lenis not yet initialized). */
  const scrollToEl = (
    el: HTMLElement,
    opts?: { duration?: number; offset?: number; immediate?: boolean; onComplete?: () => void }
  ) => {
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(el, {
        duration: opts?.duration ?? 1.5,
        offset: opts?.offset ?? 0,
        force: true,
        immediate: opts?.immediate ?? false,
        onComplete: opts?.onComplete,
      });
    } else {
      const y = el.getBoundingClientRect().top + window.scrollY + (opts?.offset ?? 0);
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
      opts?.onComplete?.();
    }
  };

  /* A copied chapter URL may load before the detail page has mounted its
   * anchors. Re-run the fragment jump after the route paints so deep links
   * land on the intended evidence block instead of the case hero. */
  useEffect(() => {
    if (!selectedProjectId || !window.location.hash) return;
    const id = readHashId();
    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (!target) return;
        if (lenisRef.current) lenisRef.current.scrollTo(target, { offset: -72, immediate: true, force: true });
        else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 72, behavior: 'instant' as ScrollBehavior });
      });
    });
    return () => {
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
    };
  }, [selectedProjectId]);

  useEffect(() => {
    /* The chapters below the foyer mount lazily, on the visitor's first
     * pointer or key press. A jump requested by that same first click would
     * aim at a position that moves as they load, so wait for the page height
     * to settle before scrolling, and correct once more if the target still
     * moved while the scroll ran. */
    const scrollToSection = (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      let corrections = 0;
      const go = () => {
        lenisRef.current?.resize();
        scrollToEl(el, {
          onComplete: () => {
            const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
            const landed = Math.abs(el.getBoundingClientRect().top) <= 4 || window.scrollY >= maxScroll - 4;
            if (!landed && corrections < 2) {
              corrections += 1;
              waitForStableHeight().then(go);
              return;
            }
            breatheHighlight(el);
          },
        });
      };
      waitForStableHeight().then(go);
    };
    /* detail is a project id, or { id, hash } to land on a chapter such as
       the live demo (#project-demo) */
    const onOpenProject = (e: Event) => {
      const detail = (e as CustomEvent<string | { id: string; hash?: string }>).detail;
      const id = typeof detail === 'string' ? detail : detail?.id;
      const hash = typeof detail === 'string' ? undefined : detail?.hash;
      if (id && getProjectById(id)) handleSelectProject(id, hash);
    };
    /* From a case or the other standalone page, go home first so the home
     * scroll position is saved, then open the page. */
    const openPage = (kind: 'about' | 'philosophy') => {
      const section = kind === 'about' ? 'about' : 'method';
      if (route.kind === kind) return;
      if (selectedProjectId) {
        pendingSectionRef.current = section;
        handleBack();
      } else if (pageOpen) {
        pendingSectionRef.current = section;
        handleBackAbout();
      } else {
        handleOpenPage(kind);
      }
    };
    const onOpenAbout = () => openPage('about');
    const onOpenPhilosophy = () => openPage('philosophy');
    const onScrollSection = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id === 'about') {
        onOpenAbout();
        return;
      }
      if (id === 'method') {
        onOpenPhilosophy();
        return;
      }
      if (selectedProjectId) {
        pendingSectionRef.current = id;
        handleBack();
      } else if (pageOpen) {
        pendingSectionRef.current = id;
        handleBackAbout();
      } else {
        scrollToSection(id);
      }
    };
    window.addEventListener('linfeng-open-project', onOpenProject);
    window.addEventListener('linfeng-open-about', onOpenAbout);
    window.addEventListener('linfeng-open-philosophy', onOpenPhilosophy);
    window.addEventListener('linfeng-scroll-section', onScrollSection);
    return () => {
      window.removeEventListener('linfeng-open-project', onOpenProject);
      window.removeEventListener('linfeng-open-about', onOpenAbout);
      window.removeEventListener('linfeng-open-philosophy', onOpenPhilosophy);
      window.removeEventListener('linfeng-scroll-section', onScrollSection);
    };
  }, [route.kind, pageOpen, getProjectById, handleBack, handleBackAbout, handleOpenPage, handleSelectProject, selectedProjectId]);

  useLayoutEffect(() => {
    /* Returning home to a specific section takes priority over restoring
     * the previously saved scroll position. */
    if (pendingSectionRef.current !== null) {
      const section = pendingSectionRef.current;
      pendingSectionRef.current = null;
      pendingScrollRef.current = null;
      if (section === 'about') {
        handleOpenAbout();
        return;
      }
      if (section === 'method') {
        handleOpenPhilosophy();
        return;
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          lenisRef.current?.resize();
          const el = document.getElementById(section);
          if (el)
            scrollToEl(el as HTMLElement, {
              onComplete: () => breatheHighlight(el as HTMLElement),
            });
        });
      });
      return;
    }
    if (pendingScrollRef.current === null) return;
    const target = pendingScrollRef.current;
    pendingScrollRef.current = null;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        lenisRef.current?.resize();
        // Keep native scroll and Lenis in sync. On a route transition the
        // browser can otherwise reapply the previous document's position,
        // leaving a new detail page partway down its story.
        window.scrollTo({ top: target, behavior: 'instant' as ScrollBehavior });
        lenisRef.current?.scrollTo(target, { immediate: true, force: true });
      });
    });
  }, [selectedProjectId, pageOpen, route.kind, handleOpenAbout, handleOpenPhilosophy]);

  /* Lenis smooth scrolling is skipped entirely under prefers-reduced-motion:
   * native scrolling keeps full control with the user. */
  useEffect(() => {
    if (reducedMotion) return;
    const lenis = new Lenis({
      lerp: 0.05,
    });
    lenisRef.current = lenis;
    lenisStore.current = lenis;
    /* Dev-only test hook: external tooling (validation scripts) must scroll
     * through Lenis itself — native scrollTo fights Lenis on touch devices. */
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__lenis = lenisStore;

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.off('scroll', ScrollTrigger.update);
      lenisRef.current = null;
      lenisStore.current = null;
      lenis.destroy();
    };
  }, [reducedMotion]);


  /* Hidden /tokens route — design-token spec sheet. Bypasses loader, fluid
   * and home sections entirely; behaves like the other reading-first pages. */
  if (route.kind === 'tokens') {
    return (
      <div style={{ position: 'relative' }}>
        <RouteMeta route={route} />
        <StaticBackdrop />
        <main id="main-content">
          <Suspense fallback={null}>
            <TokensPage />
          </Suspense>
        </main>
        <Cursor />
      </div>
    );
  }

  if (route.kind === 'not-found') {
    return (
      <div style={{ position: 'relative' }}>
        <StaticBackdrop />
        <main id="main-content">
          <Suspense fallback={null}>
            <NotFound />
          </Suspense>
        </main>
        <Suspense fallback={null}>
          <WorksIndex currentId={null} />
        </Suspense>
        <Cursor />
      </div>
    );
  }

  if (selectedProject) {
    return (
      <div style={{ position: 'relative' }}>
        <RouteMeta route={route} />
        <StaticBackdrop />
        <main id="main-content">
          <Suspense fallback={null}>
            <ProjectDetail project={selectedProject} onBack={handleBack} />
          </Suspense>
        </main>
        <Suspense fallback={null}>
          <WorksIndex currentId={selectedProjectId} />
          <ChatWidget />
        </Suspense>
        <Cursor />
      </div>
    );
  }

  if (pageOpen) {
    return (
      <div style={{ position: 'relative' }}>
        <RouteMeta route={route} />
        <StaticBackdrop />
        <main id="main-content">
          <Suspense fallback={null}>
            {aboutOpen ? <AboutPage onBack={handleBackAbout} /> : <PhilosophyPage onBack={handleBackAbout} />}
          </Suspense>
        </main>
        <Suspense fallback={null}>
          <WorksIndex currentId={selectedProjectId} />
          <ChatWidget />
        </Suspense>
        <Cursor />
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <RouteMeta route={route} />
      <Loader onReveal={() => setRevealed(true)} />
      <div className="room-light" aria-hidden="true" />
      <Navigation />
      {afterFoyer && (
        <Suspense fallback={null}>
          <QuickNav />
        </Suspense>
      )}

      <main id="main-content">
        <div id="hero-section" style={{ position: 'relative', zIndex: 1 }}>
          <Foyer revealed={revealed} />
        </div>

        {/* Work first: Sympo leads, the BCG projects follow. Kept off the
            first paint so Lighthouse measures the foyer, not the walk. */}
        <div id="gallery" style={{ position: 'relative', zIndex: 3 }}>
          {afterFoyer ? (
            <Suspense fallback={<div className="sympo-walk is-slot" aria-hidden="true" />}>
              <ImmersiveGallery onSelect={handleSelectProject} />
            </Suspense>
          ) : (
            <div className="sympo-walk is-slot" aria-hidden="true" />
          )}
        </div>

        {/* How an idea becomes a product: right after the work, so the
            reader sees how it was made. */}
        <div id="workflow" style={{ position: 'relative', zIndex: 4 }}>
          {afterFoyer && (
            <Suspense fallback={null}>
              <WorkflowStack />
            </Suspense>
          )}
        </div>

        <div id="method" style={{ position: 'relative', zIndex: 4 }}>
          {afterFoyer && (
            <Suspense fallback={null}>
              <MethodTeaser />
            </Suspense>
          )}
        </div>

        <div style={{ position: 'relative', zIndex: 50 }}>
          <div id="footer">
            {afterFoyer && (
              <Suspense fallback={null}>
                <Footer />
              </Suspense>
            )}
          </div>
        </div>
      </main>
      {afterFoyer && (
        <Suspense fallback={null}>
          <WorksIndex currentId={selectedProjectId} />
          <ChatWidget />
        </Suspense>
      )}
      <Cursor />
    </div>
  );
}

export default App;
