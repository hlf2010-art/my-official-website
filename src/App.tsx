import { useEffect, useLayoutEffect, useRef, useState, lazy, Suspense } from 'react';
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
import { useConfigs } from './i18n-hooks';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';

/* Code-split: three.js (WebGL fluid) and the two secondary views leave the
 * entry chunk — the home page paints before they finish streaming. */
const FluidBackground = lazy(() => import('./components/FluidBackground'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const AboutPage = lazy(() => import('./pages/about/AboutPage'));
const TokensPage = lazy(() => import('./pages/TokensPage'));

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
  const reducedMotion = usePrefersReducedMotion();
  const [fluidActive, setFluidActive] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);
  const savedScrollRef = useRef(0);
  const pendingScrollRef = useRef<number | null>(null);
  const pendingSectionRef = useRef<string | null>(null);
  const pendingDemoRef = useRef(false);
  const selectedProject = selectedProjectId ? getProjectById(selectedProjectId) : null;

  const handleSelectProject = (id: string) => {
    savedScrollRef.current = window.scrollY;
    pendingScrollRef.current = 0;
    setSelectedProjectId(id);
  };

  /* showcase finale "try the demo" — open the case and land on the live demo */
  const handleSelectProjectDemo = (id: string) => {
    savedScrollRef.current = window.scrollY;
    pendingDemoRef.current = true;
    setSelectedProjectId(id);
  };

  const handleBack = () => {
    pendingScrollRef.current = savedScrollRef.current;
    setSelectedProjectId(null);
  };

  /* The standalone About page reuses the same view-switch mechanics as the
   * project detail: save the home scroll position, land at the top, restore
   * on the way back. */
  const handleOpenAbout = () => {
    savedScrollRef.current = window.scrollY;
    pendingScrollRef.current = 0;
    setAboutOpen(true);
  };

  const handleBackAbout = () => {
    pendingScrollRef.current = savedScrollRef.current;
    setAboutOpen(false);
  };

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

  useEffect(() => {
    const scrollToSection = (id: string) => {
      const el = document.getElementById(id);
      if (el)
        scrollToEl(el as HTMLElement, {
          onComplete: () => breatheHighlight(el as HTMLElement),
        });
    };
    const onOpenProject = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (getProjectById(id)) handleSelectProject(id);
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
  }, [selectedProjectId, aboutOpen, getProjectById]);

  useLayoutEffect(() => {
    /* Deep-link from a showcase finale: land directly on the interactive demo */
    if (pendingDemoRef.current) {
      pendingDemoRef.current = false;
      pendingScrollRef.current = null;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          lenisRef.current?.resize();
          const el = document.getElementById('project-demo');
          if (el) {
            /* The demo now lives behind the hero facade — flip it open
               before scrolling, so the visitor lands on a live stage */
            const play = el.querySelector<HTMLElement>('[data-demo-play]');
            play?.click();
            scrollToEl(el as HTMLElement, {
              offset: -32,
              onComplete: () => breatheHighlight(el as HTMLElement),
            });
          }
        });
      });
      return;
    }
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
        if (lenisRef.current) {
          lenisRef.current.scrollTo(target, { immediate: true, force: true });
        } else {
          window.scrollTo({ top: target, behavior: 'instant' as ScrollBehavior });
        }
      });
    });
  }, [selectedProjectId, aboutOpen]);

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
  if (window.location.pathname === '/tokens') {
    return (
      <div style={{ position: 'relative' }}>
        <StaticBackdrop />
        <Suspense fallback={null}>
          <TokensPage />
        </Suspense>
        <Cursor />
      </div>
    );
  }

  if (selectedProject) {
    return (
      <div style={{ position: 'relative' }}>
        <StaticBackdrop />
        <Suspense fallback={null}>
          <ProjectDetail project={selectedProject} onBack={handleBack} />
        </Suspense>
        <WorksIndex currentId={selectedProjectId} />
        <ChatWidget />
        <Cursor />
      </div>
    );
  }

  if (aboutOpen) {
    return (
      <div style={{ position: 'relative' }}>
        <StaticBackdrop />
        <Suspense fallback={null}>
          <AboutPage onBack={handleBackAbout} />
        </Suspense>
        <WorksIndex currentId={selectedProjectId} />
        <ChatWidget />
        <Cursor />
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <Loader onReveal={() => setRevealed(true)} />
      <Suspense fallback={null}>
        <FluidBackground isActive={fluidActive} />
      </Suspense>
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

      <div id="hero-section" style={{ position: 'relative', zIndex: 1 }}>
        <HeroField revealed={revealed} />
      </div>

      <div id="philosophy" style={{ position: 'relative', zIndex: 2 }}>
        <PhilosophyCarousel />
      </div>

      <div id="path" style={{ position: 'relative', zIndex: 2 }}>
        <PathConvergence />
      </div>

      <div id="gallery" style={{ position: 'relative', zIndex: 3 }}>
        <ImmersiveGallery onSelect={handleSelectProject} onSelectDemo={handleSelectProjectDemo} />
      </div>

      <div style={{ position: 'relative', zIndex: 50 }}>
        <div id="experience">
          <Experience />
        </div>
        <div id="footer">
          <Footer />
        </div>
      </div>
      <WorksIndex currentId={selectedProjectId} />
      <ChatWidget />
      <Cursor />
    </div>
  );
}

export default App;
