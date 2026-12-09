import { prefersReducedMotion } from './theme';

export function initInteractions(): () => void {
  const cleanups: (() => void)[] = [];
  const reduced = prefersReducedMotion();
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // 1. Header scroll shrink + reading progress bar
  const header = document.getElementById('siteHeader');
  const progress = document.getElementById('readingProgress');

  const updateChrome = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    header?.classList.toggle('scrolled', y > 16);
    if (progress) {
      const pct = max > 0 ? Math.min(100, (y / max) * 100) : 0;
      progress.style.width = `${pct}%`;
    }
  };

  updateChrome();
  window.addEventListener('scroll', updateChrome, { passive: true });
  window.addEventListener('resize', updateChrome, { passive: true });
  cleanups.push(() => {
    window.removeEventListener('scroll', updateChrome);
    window.removeEventListener('resize', updateChrome);
  });

  // 2. Mobile menu drawer
  const menuBtn = document.getElementById('menuToggle');
  const nav = document.getElementById('siteNav');
  if (menuBtn && nav) {
    const closeMenu = () => {
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    };
    const onToggle = () => {
      const open = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    menuBtn.addEventListener('click', onToggle);
    document.addEventListener('keydown', onKey);
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
    cleanups.push(() => {
      menuBtn.removeEventListener('click', onToggle);
      document.removeEventListener('keydown', onKey);
      nav.querySelectorAll('a').forEach((link) => link.removeEventListener('click', closeMenu));
    });
  }

  // 3. Sliding active nav pill + scroll spy on Home
  const navPill = nav?.querySelector<HTMLElement>('.nav-pill');
  const navLinks = nav ? Array.from(nav.querySelectorAll<HTMLAnchorElement>('a')) : [];

  const placePill = (link: HTMLAnchorElement | null) => {
    if (!navPill || !nav || !link) {
      if (navPill) navPill.style.opacity = '0';
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    if (linkRect.width === 0) return;
    navPill.style.width = `${linkRect.width}px`;
    navPill.style.transform = `translateX(${linkRect.left - navRect.left}px)`;
    navPill.style.opacity = '1';
  };

  const activeInit = navLinks.find((a) => a.getAttribute('aria-current') === 'page') ?? null;
  placePill(activeInit);

  const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section[id]'));
  if (sections.length && navLinks.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        const best = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!best) return;
        const id = best.target.id;
        let matched: HTMLAnchorElement | null = null;
        navLinks.forEach((link) => {
          const isMatch = link.dataset.section === id;
          link.classList.toggle('active', isMatch);
          if (isMatch) matched = link;
        });
        placePill(matched);
      },
      { rootMargin: '-28% 0px -56% 0px', threshold: [0, 0.25, 0.5] },
    );
    sections.forEach((s) => spy.observe(s));
    cleanups.push(() => spy.disconnect());
  }

  if (navLinks.length) {
    const onResize = () => {
      const current =
        navLinks.find((a) => a.classList.contains('active')) ??
        navLinks.find((a) => a.getAttribute('aria-current') === 'page') ??
        null;
      placePill(current);
    };
    window.addEventListener('resize', onResize, { passive: true });
    cleanups.push(() => window.removeEventListener('resize', onResize));
  }

  // 4. Cursor spotlight & 3D tilt (fine pointers only)
  if (finePointer) {
    document.querySelectorAll<HTMLElement>('.spot').forEach((card) => {
      const onMove = (e: PointerEvent) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);

        if (!reduced && card.hasAttribute('data-tilt')) {
          const rx = ((y / rect.height) - 0.5) * -6;
          const ry = ((x / rect.width) - 0.5) * 6;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
        }
      };
      const onLeave = () => {
        if (card.hasAttribute('data-tilt')) {
          card.style.transform = '';
        }
      };
      card.addEventListener('pointermove', onMove, { passive: true });
      card.addEventListener('pointerleave', onLeave);
      cleanups.push(() => {
        card.removeEventListener('pointermove', onMove);
        card.removeEventListener('pointerleave', onLeave);
      });
    });

    // 5. Magnetic buttons
    if (!reduced) {
      document.querySelectorAll<HTMLElement>('.magnetic').forEach((btn) => {
        const onMove = (e: PointerEvent) => {
          const rect = btn.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
          const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
          btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        };
        const onLeave = () => {
          btn.style.transform = '';
        };
        btn.addEventListener('pointermove', onMove, { passive: true });
        btn.addEventListener('pointerleave', onLeave);
        cleanups.push(() => {
          btn.removeEventListener('pointermove', onMove);
          btn.removeEventListener('pointerleave', onLeave);
        });
      });
    }
  }

  return () => cleanups.forEach((fn) => fn());
}
