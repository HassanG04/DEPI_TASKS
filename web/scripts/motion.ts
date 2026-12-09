import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './theme';
import { isSoundEnabled, playSound } from './sound';

gsap.registerPlugin(ScrollTrigger);

function firePurpleBurst(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cx = rect.width / 2;
  const cy = 128;
  const palette = ['#8B5CF6', '#A78BFA', '#C084FC', '#E879F9', '#F0ABFC', '#10B981', '#34D399'];

  const sparks = Array.from({ length: 34 }, (_, i) => {
    const angle = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const speed = 1.8 + Math.random() * 3.8;
    return {
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.7,
      size: 2.2 + Math.random() * 2.8,
      color: palette[i % palette.length],
      life: 1,
      decay: 0.018 + Math.random() * 0.015,
    };
  });

  const tick = () => {
    ctx.clearRect(0, 0, rect.width, rect.height);
    let alive = false;
    for (const p of sparks) {
      if (p.life <= 0) continue;
      alive = true;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.98;
      p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * Math.max(0.2, p.life), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (alive) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, rect.width, rect.height);
  };

  requestAnimationFrame(tick);
}

function animateCounter(el: HTMLElement): void {
  const target = Number(el.dataset.target || '0');
  if (!Number.isFinite(target)) return;
  if (prefersReducedMotion()) {
    el.textContent = target.toLocaleString('en-US');
    return;
  }

  const start = performance.now();
  const duration = target > 1000 ? 1100 : 750;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(target * eased).toLocaleString('en-US');
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function initMotion(): () => void {
  const cleanups: (() => void)[] = [];
  const reduced = prefersReducedMotion();

  // 1. Progressive reveals (IntersectionObserver)
  const reveals = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' },
    );
    reveals.forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());
  }

  // 2. Counters
  const counters = Array.from(document.querySelectorAll<HTMLElement>('.counter'));
  if (reduced || !('IntersectionObserver' in window)) {
    counters.forEach(animateCounter);
  } else {
    const cio = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          animateCounter(entry.target as HTMLElement);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.2 },
    );
    counters.forEach((el) => cio.observe(el));
    cleanups.push(() => cio.disconnect());
  }

  // 3. GSAP animations (skipped cleanly on reduced motion)
  const ticks = Array.from(document.querySelectorAll<SVGElement>('.ring-tick'));
  const phases = Array.from(document.querySelectorAll<HTMLElement>('.phase'));

  if (reduced) {
    ticks.forEach((t) => t.classList.add('is-lit'));
    phases.forEach((p) => p.classList.add('is-reached'));
    return () => cleanups.forEach((fn) => fn());
  }

  const ctx = gsap.context(() => {
    // Hero headline word reveal
    const words = document.querySelectorAll('.hero-title .word');
    if (words.length) {
      gsap.from(words, {
        yPercent: 112,
        opacity: 0,
        filter: 'blur(6px)',
        duration: 0.85,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity,filter',
      });
    }

    // Intro elements
    const intros = document.querySelectorAll('.intro');
    if (intros.length) {
      gsap.from(intros, {
        y: 18,
        opacity: 0,
        duration: 0.72,
        stagger: 0.06,
        delay: 0.12,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }

    // Progress ring charge sweep (0% -> 99% -> checkmark) + burst + synchronized charge-up audio
    const ringCard = document.getElementById('ringCard');
    const ringFill = document.getElementById('ringFill') as SVGCircleElement | null;
    const ringChargePct = document.getElementById('ringChargePct');
    const ringCheckIcon = document.getElementById('ringCheckIcon');
    const ringLabel = document.getElementById('ringLabel');
    const completeBadge = document.getElementById('completeBadge');
    const burstCanvas = document.getElementById('burstCanvas') as HTMLCanvasElement | null;

    if (ringFill) {
      const circumference = Number(ringFill.dataset.circumference || '578');
      let ringTimeline: gsap.core.Timeline | null = null;
      let deferredDetach: (() => void) | null = null;

      const clearDeferredCharge = () => {
        deferredDetach?.();
        deferredDetach = null;
      };

      const runRingCharge = (delaySec: number, withAudio: boolean) => {
        ringTimeline?.kill();
        const state = { n: 0, pct: 0 };

        ticks.forEach((tick) => tick.classList.remove('is-lit'));
        gsap.set(ringFill, { strokeDashoffset: circumference });
        if (completeBadge) gsap.set(completeBadge, { scale: 0.84, opacity: 0 });
        if (ringChargePct) {
          ringChargePct.textContent = '0%';
          gsap.set(ringChargePct, { opacity: 1, scale: 1 });
        }
        if (ringCheckIcon) gsap.set(ringCheckIcon, { opacity: 0, scale: 0.55 });
        if (ringLabel) ringLabel.textContent = 'Charging…';
        ringCard?.classList.add('is-charging');

        ringTimeline = gsap.timeline({ delay: delaySec });
        if (withAudio) {
          ringTimeline.call(() => {
            void playSound('charge').then((played) => {
              if (!played && isSoundEnabled() && !deferredDetach && window.scrollY < 320) {
                const onUnlockGesture = (ev: Event) => {
                  clearDeferredCharge();
                  const el = ev.target as Element | null;
                  if (el?.closest('#ambienceToggle, #ringCard')) return;
                  if (window.scrollY < 320 && isSoundEnabled()) {
                    runRingCharge(0, true);
                  }
                };
                document.addEventListener('pointerdown', onUnlockGesture, { capture: true, once: true });
                document.addEventListener('keydown', onUnlockGesture, { capture: true, once: true });
                deferredDetach = () => {
                  document.removeEventListener('pointerdown', onUnlockGesture, { capture: true });
                  document.removeEventListener('keydown', onUnlockGesture, { capture: true });
                };
              }
            });
          });
        }

        ringTimeline
          .to(ringFill, {
            strokeDashoffset: 0,
            duration: 1.32,
            ease: 'power2.inOut',
          })
          .to(
            state,
            {
              n: ticks.length || 11,
              pct: 99,
              duration: 1.32,
              ease: 'power2.out',
              onUpdate: () => {
                const current = Math.round(state.n);
                ticks.forEach((tick, idx) => {
                  tick.classList.toggle('is-lit', idx < current);
                });
                if (ringChargePct) {
                  ringChargePct.textContent = `${Math.min(99, Math.round(state.pct))}%`;
                }
              },
            },
            '<',
          )
          .add(() => {
            ringCard?.classList.remove('is-charging');
            if (ringLabel) ringLabel.textContent = 'All phases done';
            if (burstCanvas) firePurpleBurst(burstCanvas);
          }, '+=0.08');

        if (ringChargePct) {
          ringTimeline.to(
            ringChargePct,
            {
              opacity: 0,
              scale: 1.18,
              duration: 0.22,
              ease: 'power2.in',
            },
            '<',
          );
        }

        if (ringCheckIcon) {
          ringTimeline.to(
            ringCheckIcon,
            {
              opacity: 1,
              scale: 1,
              duration: 0.46,
              ease: 'back.out(2.2)',
              clearProps: 'transform,opacity',
            },
            '<+0.06',
          );
        }

        if (completeBadge) {
          ringTimeline.to(
            completeBadge,
            {
              scale: 1,
              opacity: 1,
              duration: 0.48,
              ease: 'back.out(2)',
              clearProps: 'transform,opacity',
            },
            '<',
          );
        }
      };

      runRingCharge(0.24, true);

      if (ringCard) {
        const onReplayClick = () => {
          clearDeferredCharge();
          runRingCharge(0, true);
        };
        const onReplayKey = (e: KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          clearDeferredCharge();
          runRingCharge(0, true);
        };
        ringCard.addEventListener('click', onReplayClick);
        ringCard.addEventListener('keydown', onReplayKey);
        cleanups.push(() => {
          clearDeferredCharge();
          ringCard.removeEventListener('click', onReplayClick);
          ringCard.removeEventListener('keydown', onReplayKey);
        });
      } else {
        cleanups.push(clearDeferredCharge);
      }
    }

    // Scroll-drawn curriculum timeline
    const timeline = document.getElementById('timeline');
    const timelineFill = document.getElementById('timelineFill');
    if (timeline && timelineFill) {
      gsap.fromTo(
        timelineFill,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: timeline,
            start: 'top 68%',
            end: 'bottom 72%',
            scrub: 0.4,
          },
        },
      );

      phases.forEach((phase) => {
        ScrollTrigger.create({
          trigger: phase,
          start: 'top 72%',
          onEnter: () => phase.classList.add('is-reached'),
          onLeaveBack: () => phase.classList.remove('is-reached'),
        });
      });
    }

    // Subtle parallax on media frames
    document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
      gsap.fromTo(
        el,
        { yPercent: -4 },
        {
          yPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    });
  });

  ScrollTrigger.refresh();
  cleanups.push(() => {
    ctx.revert();
    ScrollTrigger.getAll().forEach((st) => st.kill());
  });

  return () => cleanups.forEach((fn) => fn());
}
