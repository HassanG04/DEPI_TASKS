import { playSound } from './sound';

export function initFlipCards(): () => void {
  const cleanups: (() => void)[] = [];
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-flip-card]'));
  if (!cards.length) return () => {};

  const flipTimers = new WeakMap<
    HTMLElement,
    { timer: number; finish: (e?: TransitionEvent) => void; inner: HTMLElement }
  >();
  const cueTimers = new WeakMap<HTMLElement, number>();
  const cuedCards = new WeakSet<HTMLElement>();

  const dismissCue = (card: HTMLElement) => {
    const t = cueTimers.get(card);
    if (t) window.clearTimeout(t);
    cueTimers.delete(card);
    card.classList.remove('is-click-cued');
  };

  const markFlipAnimating = (card: HTMLElement) => {
    const inner = card.querySelector<HTMLElement>('.flip-card-inner');
    if (!inner) return;
    const prev = flipTimers.get(card);
    if (prev) {
      window.clearTimeout(prev.timer);
      prev.inner.removeEventListener('transitionend', prev.finish);
    }
    card.classList.add('is-flip-animating');
    const finish = (event?: TransitionEvent) => {
      if (event && (event.target !== inner || event.propertyName !== 'transform')) return;
      window.clearTimeout(timer);
      inner.removeEventListener('transitionend', finish);
      card.classList.remove('is-flip-animating');
      flipTimers.delete(card);
    };
    const timer = window.setTimeout(() => finish(), 950);
    inner.addEventListener('transitionend', finish);
    flipTimers.set(card, { timer, finish, inner });
  };

  const setFlipState = (card: HTMLElement, shouldFlip: boolean, moveFocus = false) => {
    const front = card.querySelector<HTMLElement>('.flip-card-front');
    const back = card.querySelector<HTMLElement>('.flip-card-back');
    const toggle = card.querySelector<HTMLElement>('[data-flip-toggle]');
    const returnBtn = card.querySelector<HTMLButtonElement>('.profile-return');

    if (card.classList.contains('is-flipped') !== shouldFlip) {
      markFlipAnimating(card);
    }
    card.classList.toggle('is-flipped', shouldFlip);
    if (returnBtn) returnBtn.hidden = !shouldFlip;
    toggle?.setAttribute('aria-expanded', String(shouldFlip));

    if (front) {
      front.inert = shouldFlip;
      front.setAttribute('aria-hidden', String(shouldFlip));
    }
    if (back) {
      back.inert = !shouldFlip;
      back.setAttribute('aria-hidden', String(!shouldFlip));
      back.tabIndex = shouldFlip ? 0 : -1;
    }

    if (!shouldFlip && !moveFocus) toggle?.blur();
    if (moveFocus) {
      const target = shouldFlip ? back : toggle;
      target?.focus({ preventScroll: true });
    }
  };

  // Independent arrival "Click me" cue for each flip card when it enters view
  if ('IntersectionObserver' in window) {
    const cueObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const card = entry.target as HTMLElement;
          if (entry.isIntersecting && !cuedCards.has(card)) {
            cuedCards.add(card);
            if (!card.classList.contains('is-flipped')) {
              card.classList.add('is-click-cued');
              const timer = window.setTimeout(() => dismissCue(card), 2400);
              cueTimers.set(card, timer);
            }
          } else if (!entry.isIntersecting) {
            dismissCue(card);
          }
        }
      },
      { threshold: 0.25 },
    );
    cards.forEach((card) => cueObserver.observe(card));
    cleanups.push(() => {
      cueObserver.disconnect();
      cards.forEach(dismissCue);
    });
  }

  // Pointer-reactive blue light sheen on LinkedIn ID cards
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const badge = (e.target as Element | null)?.closest<HTMLElement>('.profile-id-card');
    if (!badge) return;
    const bounds = badge.getBoundingClientRect();
    badge.style.setProperty(
      '--profile-light-x',
      `${(((e.clientX - bounds.left) / bounds.width) * 100).toFixed(1)}%`,
    );
    badge.style.setProperty(
      '--profile-light-y',
      `${(((e.clientY - bounds.top) / bounds.height) * 100).toFixed(1)}%`,
    );
  };
  document.addEventListener('pointermove', onPointerMove, { passive: true });
  cleanups.push(() => document.removeEventListener('pointermove', onPointerMove));

  // Mobile teammate selector pills (supports multiple decks across pages)
  document.querySelectorAll<HTMLElement>('[data-team-deck]').forEach((deck) => {
    const badges = Array.from(deck.querySelectorAll<HTMLElement>('[data-profile-deck] > .profile-id-card'));
    const choices = Array.from(deck.querySelectorAll<HTMLButtonElement>('[data-teammate]'));
    choices.forEach((btn, index) => {
      const onChoice = () => {
        badges.forEach((b, i) => b.classList.toggle('is-current-profile', i === index));
        choices.forEach((c, i) => c.setAttribute('aria-pressed', String(i === index)));
      };
      btn.addEventListener('click', onChoice);
      cleanups.push(() => btn.removeEventListener('click', onChoice));
    });
  });

  // Per-card flip + corner-grab 3D drag
  cards.forEach((card) => {
    const toggle = card.querySelector<HTMLElement>('[data-flip-toggle]');
    const back = card.querySelector<HTMLElement>('.flip-card-back');
    const returnBtn = card.querySelector<HTMLButtonElement>('.profile-return');

    setFlipState(card, false);

    const onToggle = (event: MouseEvent) => {
      dismissCue(card);
      card.style.setProperty('--flip-dir-y', '1');
      card.style.setProperty('--flip-dir-x', '0');
      void playSound('flipOpen');
      setFlipState(card, true, event.detail === 0);
    };

    const onBackClick = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest('a, button, .flip-corner')) return;
      dismissCue(card);
      void playSound('flipClose');
      setFlipState(card, false, event.detail === 0);
    };

    const onBackKey = (event: KeyboardEvent) => {
      if (event.target !== back || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      void playSound('flipClose');
      setFlipState(card, false, true);
    };

    const onReturn = (event: MouseEvent) => {
      event.stopPropagation();
      dismissCue(card);
      void playSound('flipClose');
      setFlipState(card, false, true);
    };

    toggle?.addEventListener('click', onToggle);
    back?.addEventListener('click', onBackClick);
    back?.addEventListener('keydown', onBackKey);
    returnBtn?.addEventListener('click', onReturn);

    // Interactive draggable corners from HassanG04.github.io
    let startX = 0;
    let startY = 0;
    let isDragging = false;
    let isGrab = false;
    let wasGrab = false;
    let currentCorner: HTMLElement | null = null;
    let lockAxis: 'x' | 'y' | null = null;
    let dirX = 0;
    let dirY = 1;

    const onTouchStart = (e: TouchEvent) => {
      const c = (e.target as Element | null)?.closest<HTMLElement>('.flip-corner');
      if (c) c.classList.add('is-touched');
    };
    const onTouchEnd = () => {
      card.querySelectorAll('.flip-corner.is-touched').forEach((c) => c.classList.remove('is-touched'));
    };

    const onPointerDown = (e: PointerEvent) => {
      const corner = (e.target as Element | null)?.closest<HTMLElement>('.flip-corner');
      if (!corner) return;
      e.preventDefault();
      dismissCue(card);
      currentCorner = corner;
      isDragging = true;
      isGrab = false;
      wasGrab = false;
      lockAxis = null;
      startX = e.clientX;
      startY = e.clientY;

      const isFlipped = card.classList.contains('is-flipped');
      dirX = parseFloat(card.style.getPropertyValue('--flip-dir-x')) || 0;
      dirY = parseFloat(card.style.getPropertyValue('--flip-dir-y')) || (isFlipped ? 1 : 0);
      if (dirY === 0 && !isFlipped) dirY = 1;

      card.setPointerCapture(e.pointerId);
    };

    const onDragMove = (e: PointerEvent) => {
      if (!isDragging || !currentCorner) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const dist = Math.hypot(dx, dy);

      if (!isGrab && dist > 5) {
        isGrab = true;
        wasGrab = true;
        card.classList.add('is-grabbed');
      }

      if (isGrab) {
        if (!lockAxis && dist > 12) {
          lockAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
          card.setAttribute('data-flip-axis', lockAxis);
        }
        if (lockAxis) {
          const rect = card.getBoundingClientRect();
          const baseFlipX = card.classList.contains('is-flipped') ? 180 * dirX : 0;
          const baseFlipY = card.classList.contains('is-flipped') ? 180 * dirY : 0;
          const deltaY = (dx / rect.width) * 180;
          const deltaX = -(dy / rect.height) * 180;
          card.style.setProperty('--flip-y', `${baseFlipY + deltaY}deg`);
          card.style.setProperty('--flip-x', `${baseFlipX + deltaX}deg`);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        card.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }

      if (isGrab) {
        card.classList.remove('is-grabbed');
        let shouldFlip = card.classList.contains('is-flipped');
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        const rect = card.getBoundingClientRect();
        const distProgress = Math.max(Math.abs(dx) / rect.width, Math.abs(dy) / rect.height);
        if (distProgress > 0.38 || Math.hypot(e.movementX || 0, e.movementY || 0) > 10) {
          shouldFlip = !shouldFlip;
        }

        card.style.removeProperty('--flip-x');
        card.style.removeProperty('--flip-y');

        if (shouldFlip !== card.classList.contains('is-flipped')) {
          if (shouldFlip) {
            card.style.setProperty('--flip-dir-y', String(dx !== 0 ? (dx > 0 ? 1 : -1) : dy > 0 ? 1 : -1));
            card.style.setProperty('--flip-dir-x', '0');
          }
          setFlipState(card, shouldFlip);
          void playSound(shouldFlip ? 'flipOpen' : 'flipClose');
        } else {
          markFlipAnimating(card);
        }
      } else {
        const shouldFlip = !card.classList.contains('is-flipped');
        card.style.setProperty('--flip-dir-y', '1');
        card.style.setProperty('--flip-dir-x', '0');
        setFlipState(card, shouldFlip);
        void playSound(shouldFlip ? 'flipOpen' : 'flipClose');
      }

      currentCorner = null;
    };

    const onCornerClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest('.flip-corner') && wasGrab) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    card.addEventListener('touchstart', onTouchStart, { passive: true });
    card.addEventListener('touchend', onTouchEnd, { passive: true });
    card.addEventListener('pointerdown', onPointerDown);
    card.addEventListener('pointermove', onDragMove);
    card.addEventListener('pointerup', onPointerUp);
    card.addEventListener('click', onCornerClick);

    cleanups.push(() => {
      toggle?.removeEventListener('click', onToggle);
      back?.removeEventListener('click', onBackClick);
      back?.removeEventListener('keydown', onBackKey);
      returnBtn?.removeEventListener('click', onReturn);
      card.removeEventListener('touchstart', onTouchStart);
      card.removeEventListener('touchend', onTouchEnd);
      card.removeEventListener('pointerdown', onPointerDown);
      card.removeEventListener('pointermove', onDragMove);
      card.removeEventListener('pointerup', onPointerUp);
      card.removeEventListener('click', onCornerClick);
      const pending = flipTimers.get(card);
      if (pending) window.clearTimeout(pending.timer);
    });
  });

  return () => cleanups.forEach((fn) => fn());
}
