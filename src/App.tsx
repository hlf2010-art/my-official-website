import { useCallback, useEffect, useLayoutEffect, useRef, useState, lazy, Suspense } from 'react';
import Lenis from 'lenis';
import { lenisStore } from './lib/lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Navigation from './components/Navigation';
import WorksIndex from './components/WorksIndex';
import ChatWidget from './components/ChatWidget';
import Cursor from './components/Cursor';
import Loader from './components/Loader';
import HeroField from './sections/HeroField';
import PhilosophyCarousel from './sections/PhilosophyCarousel';
import PathConvergence from './sections/PathConvergence';
import ImmersiveGallery from './sections/ImmersiveGallery';
import Experience from './sections/Experience';
import Footer from './sections/Footer';
import AgentMethod from './sections/AgentMethod';
import { useConfigs, useLang } from './i18n-hooks';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { useIsMobile } from './hooks/useIsMobile';
import RouteMeta from './components/RouteMeta';
import { navigateTo, ROUTE_CHANGE_EVENT, routeFromLocation } from './lib/routes';
import type { PortfolioRoute } from './lib/routes';

/* Code-split: three.js (WebGL fluid) and the two secondary views leave the
 * entry chunk — the home page paints before they finish streaming. */
const FluidBackground = lazy(() => import('./components/FluidBackground'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const AboutPage = lazy(() => import('./pages/about/AboutPage'));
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
          '#1C1C1C',
      }}
    />
  );
}

function App() {
  const { getProjectById } = useConfigs();
  const { lang } = useLang();
  const reducedMotion = usePrefersReducedMotion();
  /* Phones get the still backdrop instead of the WebGL fluid: on a mobile
   * CPU/GPU the shader monopolised the main thread (Lighthouse mobile: ~170 s
   * of main-thread work, LCP 16 s), and three.js never even downloads. */
  const isMobile = useIsMobile();
  const [fluidActive, setFluidActive] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [route, setRoute] = useState<PortfolioRoute>(() => routeFromLocation());
  const lenisRef = useRef<Lenis | null>(null);
  const savedScrollRef = useRef(0);
  const pendingScrollRef = useRef<number | null>(null);
  const pendingSectionRef = useRef<string | null>(null);
  const selectedProjectId = route.kind === 'work' ? route.projectId ?? null : null;
  const aboutOpen = route.kind === 'about';
  const selectedProject = selectedProjectId ? getProjectById(selectedProjectId) : null;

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
  const handleOpenAbout = useCallback(() => {
    savedScrollRef.current = window.scrollY;
    // Stop any in-flight home-page momentum before replacing its content.
    // Native scroll and Lenis keep separate state, so update both now; the
    // layout effect below repeats this after the About page has mounted.
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    pendingScrollRef.current = 0;
    navigateTo({ kind: 'about', locale: lang });
  }, [lang]);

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
    const id = decodeURIComponent(window.location.hash.slice(1));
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
    const scrollToSection = (id: string) => {
      const el = document.getElementById(id);
      if (el)
        scrollToEl(el as HTMLElement, {
          onComplete: () => breatheHighlight(el as HTMLElement),
        });
    };
    /* detail is a project id, or { id, hash } to land on a chapter such as
       the live demo (#project-demo) */
    const onOpenProject = (e: Event) => {
      const detail = (e as CustomEvent<string | { id: string; hash?: string }>).detail;
      const id = typeof detail === 'string' ? detail : detail?.id;
      const hash = typeof detail === 'string' ? undefined : detail?.hash;
      if (id && getProjectById(id)) handleSelectProject(id, hash);
    };
    const onOpenAbout = () => {
      if (selectedProjectId) {
        pendingSectionRef.current = 'about';
        handleBack();
      } else if (!aboutOpen) {
        handleOpenAbout();
      }
    };
    const onScrollSection = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id === 'about') {
        onOpenAbout();
        return;
      }
      if (selectedProjectId) {
        pendingSectionRef.current = id;
        handleBack();
      } else if (aboutOpen) {
        pendingSectionRef.current = id;
        handleBackAbout();
      } else {
        scrollToSection(id);
      }
    };
    window.addEventListener('linfeng-open-project', onOpenProject);
    window.addEventListener('linfeng-open-about', onOpenAbout);
    window.addEventListener('linfeng-scroll-section', onScrollSection);
    return () => {
      window.removeEventListener('linfeng-open-project', onOpenProject);
      window.removeEventListener('linfeng-open-about', onOpenAbout);
      window.removeEventListener('linfeng-scroll-section', onScrollSection);
    };
  }, [aboutOpen, getProjectById, handleBack, handleBackAbout, handleOpenAbout, handleSelectProject, selectedProjectId]);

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
  }, [selectedProjectId, aboutOpen, handleOpenAbout]);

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

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenisRef.current = null;
      lenisStore.current = null;
      lenis.destroy();
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (selectedProject || aboutOpen) return;
    const heroEl = document.getElementById('hero-section');
    const philEl = document.getElementById('philosophy');
    const galleryEl = document.getElementById('gallery');
    const demosEl = document.getElementById('live-demos');
    if (!heroEl || !philEl || !galleryEl) return;

    const visibility = { hero: true, phil: false, gallery: false, demos: false };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === heroEl) visibility.hero = entry.isIntersecting;
          if (entry.target === philEl) visibility.phil = entry.isIntersecting;
          if (entry.target === galleryEl) visibility.gallery = entry.isIntersecting;
          if (entry.target === demosEl) visibility.demos = entry.isIntersecting;
        });
        /* fluid WebGL pauses while the live demos play — frees the main thread */
        setFluidActive(visibility.hero || visibility.phil || (visibility.gallery && !visibility.demos));
      },
      { threshold: 0.05 }
    );

    observer.observe(heroEl);
    observer.observe(philEl);
    observer.observe(galleryEl);
    if (demosEl) observer.observe(demosEl);
    return () => observer.disconnect();
  }, [selectedProject, aboutOpen]);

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
        <WorksIndex currentId={null} />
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
        <WorksIndex currentId={selectedProjectId} />
        <ChatWidget />
        <Cursor />
      </div>
    );
  }

  if (aboutOpen) {
    return (
      <div style={{ position: 'relative' }}>
        <RouteMeta route={route} />
        <StaticBackdrop />
        <main id="main-content">
          <Suspense fallback={null}>
            <AboutPage onBack={handleBackAbout} />
          </Suspense>
        </main>
        <WorksIndex currentId={selectedProjectId} />
        <ChatWidget />
        <Cursor />
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <RouteMeta route={route} />
      <Loader onReveal={() => setRevealed(true)} />
      {isMobile ? (
        <StaticBackdrop />
      ) : (
        revealed && (
          <Suspense fallback={null}>
            <FluidBackground isActive={fluidActive} />
          </Suspense>
        )
      )}
      {/* Readability scrim — the "mask" over the current. Sits above the WebGL
       * canvas (both zIndex 0, painted later) and below every content layer,
       * so type stays legible where silk lanes bunch bright. Deepest at
       * the top (nav zone) and along the left column (hero type); the center
       * keeps just enough dim to hold white text without flattening the
       * water. Tune the alpha stops here, not in the shader. */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          background:
            'linear-gradient(180deg, rgba(12,10,8,0.32) 0%, rgba(12,10,8,0.10) 16%, rgba(12,10,8,0.12) 42%, rgba(12,10,8,0.18) 78%, rgba(12,10,8,0.36) 100%),' +
            'linear-gradient(100deg, rgba(12,10,8,0.22) 0%, rgba(12,10,8,0.10) 34%, transparent 60%)',
        }}
      />
      <Navigation />

      <main id="main-content">
        <div id="hero-section" style={{ position: 'relative', zIndex: 1 }}>
          <HeroField revealed={revealed} />
        </div>

        {/* Work first: the evidence leads, the story follows. */}
        <div id="gallery" style={{ position: 'relative', zIndex: 3 }}>
          <ImmersiveGallery onSelect={handleSelectProject} />
        </div>

        <div id="method" style={{ position: 'relative', zIndex: 4 }}>
          <AgentMethod />
        </div>

        <div id="path" style={{ position: 'relative', zIndex: 2 }}>
          <PathConvergence />
        </div>

        <div id="philosophy" style={{ position: 'relative', zIndex: 2 }}>
          <PhilosophyCarousel />
        </div>

        <div style={{ position: 'relative', zIndex: 50 }}>
          <div id="experience">
            <Experience />
          </div>
          <div id="footer">
            <Footer />
          </div>
        </div>
      </main>
      <WorksIndex currentId={selectedProjectId} />
      <ChatWidget />
      <Cursor />
    </div>
  );
}

export default App;
