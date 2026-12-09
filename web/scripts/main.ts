import { bindThemeToggle } from './theme';
import { initConstellation } from './particles';
import { initInteractions } from './interactions';
import { initMotion } from './motion';
import { initSoundSystem, bindAmbienceToggle } from './sound';
import { initFlipCards } from './flip-card';
import { initSpaceshipFlyby } from './spaceship';

let teardown: (() => void) | null = null;

function mount(): void {
  teardown?.();
  initConstellation();
  initSpaceshipFlyby();
  initSoundSystem();
  let disposed = false;
  let spaceCleanup: (() => void) | null = null;

  if (document.querySelector('[data-space-canvas]')) {
    void import('./space3d').then(({ initSpaceScenes }) => {
      if (!disposed) {
        spaceCleanup = initSpaceScenes();
      }
    });
  }

  const cleanups = [
    bindThemeToggle(),
    bindAmbienceToggle(),
    initInteractions(),
    initMotion(),
    initFlipCards(),
    () => {
      disposed = true;
      spaceCleanup?.();
      spaceCleanup = null;
    },
  ];
  teardown = () => cleanups.forEach((fn) => fn());
}

document.addEventListener('astro:page-load', mount);
document.addEventListener('astro:before-swap', () => {
  teardown?.();
  teardown = null;
});
