'use client';

import { useEffect, useRef, useState } from 'react';
import type { CardLabels } from './card-art';

/**
 * The 3D cards behind the landing page. They are decoration: the page is complete without them, so three.js
 * only loads after the text is on screen, and without WebGL a plain drawing takes their place.
 */
export function CardCascade({ labels }: { labels: CardLabels }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = async () => {
      const slots = document.querySelectorAll<HTMLElement>('[data-cards-slot]');
      const [hero, section] = slots;
      if (!canvas.current || !hero || !section) return;
      try {
        const [{ startScene }] = await Promise.all([
          import('./scene'),
          // The cards are drawn once, so their fonts must be there first.
          document.fonts.load('800 48px "Plus Jakarta Sans"'),
          document.fonts.load('600 48px "Plus Jakarta Sans"'),
          document.fonts.load('500 48px "JetBrains Mono"'),
          document.fonts.load('700 48px "JetBrains Mono"'),
          document.fonts.load('600 48px "Noto Sans Thai"', 'ก'),
        ]);
        if (cancelled || !canvas.current) return;
        stop = startScene({ canvas: canvas.current, slots: [hero, section], labels, still });
      } catch {
        if (!cancelled) setFailed(true);
        return;
      }
      if (still) return;
      const stopScene = stop;
      try {
        const { default: Lenis } = await import('lenis');
        if (cancelled) return;
        const lenis = new Lenis({ autoRaf: true, anchors: true });
        stop = () => {
          lenis.destroy();
          stopScene();
        };
      } catch {
        // Smooth scrolling is an extra: the page scrolls as usual without it.
      }
    };
    void start();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [labels]);

  return (
    <>
      <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-lvh w-full" />
      {failed ? (
        <div aria-hidden data-testid="cards-fallback" className="cards-fallback">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} />
          ))}
        </div>
      ) : null}
    </>
  );
}
