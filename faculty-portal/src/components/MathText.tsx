'use client';

import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathText({ latex, displayMode = false, className = '' }: MathTextProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, displayMode]);

  return (
    <span
      className={`inline-block align-middle py-0.5 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
