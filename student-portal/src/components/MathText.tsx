'use client';

import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function MathText({
  latex,
  displayMode = false,
  className = '',
  ariaLabel,
}: MathTextProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        output: 'htmlAndMathml',
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, displayMode]);

  return (
    <span
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      className={`inline-block align-middle py-0.5 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
