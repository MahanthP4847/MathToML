'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface KineticWordHeroProps {
  indexTag: string;
  eyebrow: string;
  prefix: string;
  words: string[];
  subtitle: string;
  tags: string[];
  marqueeItems: string[];
  actions?: React.ReactNode;
}

export function KineticWordHero({
  indexTag,
  eyebrow,
  prefix,
  words,
  subtitle,
  tags,
  marqueeItems,
  actions,
}: KineticWordHeroProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [words.length]);

  return (
    <section className="rounded-2xl bg-white border border-emerald-200/80 overflow-hidden">
      <div className="px-6 sm:px-9 pt-7 pb-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-4">
          <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.14em] text-[#64748B]">
            <span className="text-[#059669] font-semibold">{indexTag}</span>
            <span>—</span>
            <span>{eyebrow}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-50/80 border border-emerald-200/80 text-[#064E3B]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="space-y-4 max-w-3xl">
            <h1 className="text-4xl sm:text-5xl xl:text-[62px] font-medium tracking-[-0.035em] leading-[1.01] text-[#06281E]">
              <span className="block">{prefix}</span>
              <span className="relative inline-flex overflow-hidden h-[1.14em] min-w-[260px] text-[#059669]">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={words[index]}
                    initial={{ y: '80%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    exit={{ y: '-80%', opacity: 0 }}
                    transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                    className="inline-block italic font-normal"
                  >
                    {words[index]}
                  </motion.span>
                </AnimatePresence>
              </span>
            </h1>

            <p className="text-sm text-[#475569] leading-relaxed max-w-xl">{subtitle}</p>
          </div>

          {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
        </div>
      </div>

      <div className="border-t border-emerald-100 bg-emerald-50/50 py-2.5 overflow-hidden select-none">
        <div className="animate-marquee flex items-center gap-8 text-[11px] font-mono text-[#064E3B]">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-8 whitespace-nowrap">
              <span>{item}</span>
              <span className="text-[#059669]">◆</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
