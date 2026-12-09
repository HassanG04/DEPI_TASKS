/**
 * Random Chicken Invaders starfighter flyby across the site's cosmic backdrop.
 * Lives inside `.backdrop` (transition:persist) so flybys glide uninterrupted across pages.
 */

let mounted = false;

function buildShipMarkup(): string {
  // Classic Chicken Invaders Muller M404 / BX-9 silhouette (pointing right +X for easy rotation)
  return `
    <div class="ci-ship-inner">
      <div class="ci-thrusters" aria-hidden="true">
        <span class="ci-flame f-top"></span>
        <span class="ci-flame f-bot"></span>
      </div>
      <svg class="ci-ship-svg" viewBox="0 0 96 64" width="84" height="56" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="ciHull" x1="12" y1="32" x2="90" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#94A3B8" />
            <stop offset="45%" stop-color="#F8FAFC" />
            <stop offset="100%" stop-color="#CBD5E1" />
          </linearGradient>
          <linearGradient id="ciWing" x1="16" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#EF4444" />
            <stop offset="50%" stop-color="#DC2626" />
            <stop offset="100%" stop-color="#991B1B" />
          </linearGradient>
          <linearGradient id="ciCanopy" x1="42" y1="24" x2="68" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#7DD3FC" />
            <stop offset="55%" stop-color="#0284C7" />
            <stop offset="100%" stop-color="#1E3A8A" />
          </linearGradient>
        </defs>
        <!-- Swept crimson delta wings -->
        <path d="M20 30 L34 6 L52 10 L44 26 Z" fill="url(#ciWing)" stroke="#FCA5A5" stroke-width="1" />
        <path d="M20 34 L34 58 L52 54 L44 38 Z" fill="url(#ciWing)" stroke="#FCA5A5" stroke-width="1" />
        <!-- Wingtip white/silver laser pylons -->
        <rect x="36" y="4" width="22" height="4.5" rx="2.2" fill="#E2E8F0" />
        <rect x="54" y="5" width="7" height="2.5" rx="1.2" fill="#38BDF8" />
        <rect x="36" y="55.5" width="22" height="4.5" rx="2.2" fill="#E2E8F0" />
        <rect x="54" y="56.5" width="7" height="2.5" rx="1.2" fill="#38BDF8" />
        <!-- Rear twin engine pods -->
        <rect x="12" y="19" width="14" height="8" rx="3" fill="#475569" stroke="#CBD5E1" stroke-width="1" />
        <rect x="12" y="37" width="14" height="8" rx="3" fill="#475569" stroke="#CBD5E1" stroke-width="1" />
        <!-- Main sleek silver-white fuselage -->
        <path d="M18 24 L54 22 L90 32 L54 42 L18 40 L23 32 Z" fill="url(#ciHull)" stroke="#FFFFFF" stroke-width="1.2" />
        <!-- Classic red racing center nose stripe -->
        <path d="M62 28.5 L88 32 L62 35.5 L66 32 Z" fill="#EF4444" />
        <rect x="26" y="30" width="16" height="4" rx="2" fill="#DC2626" />
        <!-- Glossy blue teardrop cockpit canopy -->
        <ellipse cx="52" cy="32" rx="13" ry="6.2" fill="url(#ciCanopy)" stroke="#BAE6FD" stroke-width="1.1" />
        <ellipse cx="54" cy="29.6" rx="6.5" ry="2" fill="rgba(255,255,255,0.62)" />
        <!-- Nose ion emitter -->
        <circle cx="91" cy="32" r="2.2" fill="#67E8F9" />
      </svg>
    </div>
  `;
}

export function initSpaceshipFlyby(): void {
  if (mounted) return;
  const backdrop = document.querySelector<HTMLElement>('.backdrop');
  if (!backdrop) return;
  mounted = true;

  const layer = document.createElement('div');
  layer.className = 'ci-flyby-layer';
  layer.setAttribute('aria-hidden', 'true');
  backdrop.appendChild(layer);

  const launchShip = () => {
    if (document.hidden) {
      scheduleNext(6000, 11000);
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fromLeft = Math.random() < 0.5;
    const startX = fromLeft ? -120 : vw + 120;
    const endX = fromLeft ? vw + 140 : -140;
    const startY = vh * (0.14 + Math.random() * 0.68);
    const driftY = (Math.random() - 0.5) * vh * 0.34;
    const endY = Math.max(70, Math.min(vh - 70, startY + driftY));
    const scale = 0.76 + Math.random() * 0.36;
    const durationMs = 4800 + Math.random() * 2400;
    const weaveAmp = 10 + Math.random() * 14;
    const weaveFreq = 2.4 + Math.random() * 1.4;

    const ship = document.createElement('div');
    ship.className = 'ci-ship';
    ship.innerHTML = buildShipMarkup();
    layer.appendChild(ship);

    const dx = endX - startX;
    const dy = endY - startY;
    const baseAngle = Math.atan2(dy, dx);
    const startTime = performance.now();
    let firedVolley = false;

    const fireIonVolley = (x: number, y: number, angle: number) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      // Two classic Chicken Invaders twin-wing neon green/cyan ion bolts
      [-14, 14].forEach((lateral, idx) => {
        const bolt = document.createElement('span');
        bolt.className = 'ci-ion-bolt';
        const bx = x + cos * 34 * scale - sin * lateral * scale;
        const by = y + sin * 34 * scale + cos * lateral * scale;
        const dist = 340 + idx * 14;
        bolt.style.left = `${bx.toFixed(1)}px`;
        bolt.style.top = `${by.toFixed(1)}px`;
        bolt.style.transform = `translate(-50%, -50%) rotate(${angle.toFixed(4)}rad)`;
        layer.appendChild(bolt);

        const bStart = performance.now();
        const bDur = 520;
        const stepBolt = (now: number) => {
          const t = Math.min(1, (now - bStart) / bDur);
          const px = bx + cos * dist * t;
          const py = by + sin * dist * t;
          bolt.style.left = `${px.toFixed(1)}px`;
          bolt.style.top = `${py.toFixed(1)}px`;
          bolt.style.opacity = String(1 - t * t);
          if (t < 1) {
            window.requestAnimationFrame(stepBolt);
          } else {
            bolt.remove();
          }
        };
        window.requestAnimationFrame(stepBolt);
      });
    };

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const x = startX + dx * t;
      const weave = Math.sin(t * Math.PI * weaveFreq) * weaveAmp;
      const y = startY + dy * t + weave;
      const dWeave = Math.cos(t * Math.PI * weaveFreq) * weaveAmp * Math.PI * weaveFreq;
      const tangentAngle = Math.atan2(dy + dWeave, dx);
      const angle = baseAngle * 0.55 + tangentAngle * 0.45;
      const flipY = fromLeft ? 1 : -1;

      ship.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(4)}rad) scale(${scale.toFixed(2)}, ${(scale * flipY).toFixed(2)})`;

      if (!firedVolley && t > 0.34 && t < 0.65 && Math.random() < 0.08) {
        firedVolley = true;
        fireIonVolley(x, y, angle);
      }

      if (t < 1) {
        window.requestAnimationFrame(tick);
      } else {
        ship.remove();
        scheduleNext(9500, 17500);
      }
    };

    window.requestAnimationFrame(tick);
  };

  const scheduleNext = (minMs: number, maxMs: number) => {
    const delay = minMs + Math.random() * (maxMs - minMs);
    window.setTimeout(launchShip, delay);
  };

  // Early first flyby so visitors see the Chicken Invaders ship right away, then random intervals
  scheduleNext(3200, 5200);
}
