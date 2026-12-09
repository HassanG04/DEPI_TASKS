import { playSound } from './sound';

// Full motion is always enabled across the site, regardless of OS reduced-motion settings.
export const prefersReducedMotion = () => false;

export function bindThemeToggle(): () => void {
  const button = document.getElementById('themeToggle');
  if (!button) return () => {};

  const onClick = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    void playSound(next === 'light' ? 'themeLight' : 'themeDark');

    const applyTheme = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem('depi-theme', next);
      } catch {
        // Ignore storage restrictions
      }
      window.dispatchEvent(new CustomEvent('depi:theme-change', { detail: { theme: next } }));
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };

    if (!doc.startViewTransition) {
      applyTheme();
      return;
    }

    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    root.style.setProperty('--vt-x', `${x}px`);
    root.style.setProperty('--vt-y', `${y}px`);
    root.style.setProperty('--vt-r', `${radius}px`);
    root.classList.add('theme-transition');

    const transition = doc.startViewTransition(applyTheme);
    transition.finished.finally(() => {
      root.classList.remove('theme-transition');
    });
  };

  button.addEventListener('click', onClick);
  return () => button.removeEventListener('click', onClick);
}
