'use client';

import React, { useEffect, useRef, useState } from 'react';

/**
 * Non-intrusive trailing halo ring inspired by lesanimals.digital/en/.
 * Native OS cursor stays 100% visible for accessibility and text selection.
 */
export function EditorialCursor({ accentColor = '#059669' }: { accentColor?: string }) {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return;

    const rafId = window.requestAnimationFrame(() => setEnabled(true));
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let animId = 0;

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      const el = ringRef.current;
      if (!el) return;

      const target = e.target as HTMLElement | null;
      const insideInput = target?.closest('input, textarea, pre, code');
      if (insideInput) {
        el.style.opacity = '0';
        return;
      }

      const interactive = target?.closest('a, button, [role="button"]');
      el.style.opacity = '1';
      if (interactive) {
        el.style.width = '40px';
        el.style.height = '40px';
        el.style.borderColor = accentColor;
        el.style.backgroundColor = `${accentColor}14`;
      } else {
        el.style.width = '28px';
        el.style.height = '28px';
        el.style.borderColor = `${accentColor}45`;
        el.style.backgroundColor = 'transparent';
      }
    };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.22;
      ringY += (mouseY - ringY) * 0.22;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }
      animId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    animId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.cancelAnimationFrame(animId);
    };
  }, [enabled, accentColor]);

  if (!enabled) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="fixed top-0 left-0 z-[9999] pointer-events-none rounded-full border transition-[width,height,background-color,border-color,opacity] duration-150 opacity-0"
      style={{ width: 28, height: 28, borderWidth: 1.5 }}
    />
  );
}
