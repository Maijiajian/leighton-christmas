import { prefersReducedMotion } from './utils';

const SPARK_TONES = ['#ffe9a8', '#f4c86a', '#fff6dc', '#ffb3c1', '#a8e6ff'];

const CLICKABLE_SELECTOR =
  'button, .btn-gold, .btn-subtle, .btn-danger, .btn-ghost, .action-btn, .dock-btn, .icon-btn, .modal-close';

/** 点击按钮时在指针位置喷出一小簇星光，让按钮更有回应感 */
export function installButtonFx(): void {
  if (typeof document === 'undefined') return;

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (prefersReducedMotion()) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const trigger = target.closest(CLICKABLE_SELECTOR);
      if (!trigger) return;
      if ((trigger as HTMLButtonElement).disabled) return;

      const rect = trigger.getBoundingClientRect();
      const x = event.clientX || rect.left + rect.width / 2;
      const y = event.clientY || rect.top + rect.height / 2;

      const burst = document.createElement('div');
      burst.className = 'fx-spark-burst';
      burst.setAttribute('aria-hidden', 'true');
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;

      const count = 7;
      for (let i = 0; i < count; i += 1) {
        const dot = document.createElement('i');
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.7;
        const distance = 16 + Math.random() * 18;
        dot.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
        dot.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
        dot.style.setProperty('--size', `${4 + Math.random() * 4}px`);
        dot.style.background = SPARK_TONES[i % SPARK_TONES.length];
        dot.style.animationDelay = `${Math.round(Math.random() * 50)}ms`;
        burst.appendChild(dot);
      }

      document.body.appendChild(burst);
      window.setTimeout(() => burst.remove(), 720);
    },
    { passive: true },
  );
}
