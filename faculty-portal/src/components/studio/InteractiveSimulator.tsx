'use client';

import React, { useMemo, useState } from 'react';
import { Boxes, Sliders } from 'lucide-react';
import { TopicNode } from '@/types/portal';

interface InteractiveSimulatorProps {
  topic: TopicNode;
}

export function InteractiveSimulator({ topic }: InteractiveSimulatorProps) {
  if (topic.id === 'gradient-descent') {
    return <GradientDescentSimulator />;
  }
  if (topic.id === 'eigenvalues-pca') {
    return <PcaEigenSimulator />;
  }

  // Softmax preview or Foundation nodes show clean 4-Step Visual Card summary instead of custom simulator
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Boxes className="w-4 h-4 text-[#059669]" />
          <h3 className="text-sm font-semibold text-[#0F172A]">
            4-Step Visual Summary ({topic.shortTitle})
          </h3>
        </div>
        {topic.depth === 'preview' && (
          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-[#64748B]">
            Preview Module • Simulator in Phase 2
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
          <div className="text-[10px] font-mono uppercase text-[#2563EB] font-semibold">
            Numerical Example
          </div>
          <div className="text-xs font-medium text-[#0F172A]">
            {topic.ladder.numericalExample.title}
          </div>
          <div className="text-[11px] font-mono text-[#475569]">
            {topic.ladder.numericalExample.input}
          </div>
          <div className="text-[11px] text-[#0F172A] pt-1">
            {topic.ladder.numericalExample.output}
          </div>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
          <div className="text-[10px] font-mono uppercase text-[#D97706] font-semibold">
            Visual Intuition
          </div>
          <div className="text-xs font-medium text-[#0F172A]">
            {topic.ladder.visualIntuition.title}
          </div>
          <p className="text-[11px] text-[#475569]">{topic.ladder.visualIntuition.caption}</p>
          <p className="text-[11px] font-medium text-amber-800 pt-1">
            {topic.ladder.visualIntuition.takeaway}
          </p>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
          <div className="text-[10px] font-mono uppercase text-[#DB2777] font-semibold">
            Real-World AI Hook
          </div>
          <div className="text-xs font-medium text-[#0F172A]">
            {topic.ladder.realWorldAI.title}
          </div>
          <p className="text-[11px] text-[#475569]">{topic.ladder.realWorldAI.summary}</p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 1. GRADIENT DESCENT INTERACTIVE SIMULATOR + MATRIX SHAPE VISUALIZER
// ============================================================================
function GradientDescentSimulator() {
  const [alpha, setAlpha] = useState(0.22);
  const [w0, setW0] = useState(-3.5);
  const [regLambda, setRegLambda] = useState(0.0);
  const [samplesN, setSamplesN] = useState(128);
  const [featuresD, setFeaturesD] = useState(6);

  // Regularized quadratic objective: L(w) = (w - 1.5)^2 + lambda * w^2
  // Minimum shifts toward 0 as L2 regularization lambda increases: w* = 1.5 / (1 + lambda)
  const baseTarget = 1.5;
  const wStar = baseTarget / (1 + regLambda);

  const trajectory = useMemo(() => {
    const pts: Array<{ w: number; loss: number }> = [];
    let w = w0;
    for (let step = 0; step <= 10; step++) {
      const clampedW = Math.max(-6, Math.min(9, w));
      const loss = (clampedW - baseTarget) ** 2 + regLambda * clampedW ** 2;
      pts.push({ w: clampedW, loss });
      const grad = 2 * (w - baseTarget) + 2 * regLambda * w;
      w = w - alpha * grad;
      if (Math.abs(w) > 25) break;
    }
    return pts;
  }, [alpha, w0, regLambda]);

  const finalW = trajectory[trajectory.length - 1]?.w ?? w0;
  const finalLoss = trajectory[trajectory.length - 1]?.loss ?? 0;

  const effectiveStep = alpha * (1 + regLambda);
  const regime =
    effectiveStep < 0.08
      ? { label: 'Under-stepping (Slow Crawl)', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
      : effectiveStep <= 0.85
      ? { label: 'Smooth Convergence', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
      : effectiveStep < 1.0
      ? { label: 'High-LR Oscillation', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
      : { label: 'Divergence / Overshoot', cls: 'bg-rose-50 text-rose-700 border-rose-200' };

  const toX = (w: number) => ((w + 5) / 13) * 380 + 20;
  const toY = (loss: number) => 185 - (Math.min(42, loss) / 42) * 155;

  const parabolaPath = useMemo(() => {
    const dPts: string[] = [];
    for (let w = -5; w <= 8; w += 0.25) {
      const loss = (w - baseTarget) ** 2 + regLambda * w ** 2;
      dPts.push(`${w === -5 ? 'M' : 'L'} ${toX(w).toFixed(1)} ${toY(loss).toFixed(1)}`);
    }
    return dPts.join(' ');
  }, [regLambda]);

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#059669]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Interactive &ldquo;What If&rdquo; Sliders & Visual Block-Size Checker
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Adjust learning rate α, L2 regularization λ, and batch shapes (N, d) to watch loss curves and tensor dimensions update live.
            </p>
          </div>
        </div>
        <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${regime.cls}`}>
          {regime.label}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 cols: Sliders + Loss Curve SVG */}
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#64748B]">Learning Rate (α)</span>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  {alpha.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.02}
                max={1.08}
                step={0.02}
                value={alpha}
                onChange={(e) => setAlpha(Number(e.target.value))}
                className="w-full accent-[#059669] cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#64748B]">Initial Weight (w₀)</span>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  {w0.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={-4.5}
                max={7.0}
                step={0.5}
                value={w0}
                onChange={(e) => setW0(Number(e.target.value))}
                className="w-full accent-[#059669] cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#64748B]">L2 Penalty (λ)</span>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  {regLambda.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.5}
                step={0.05}
                value={regLambda}
                onChange={(e) => setRegLambda(Number(e.target.value))}
                className="w-full accent-[#D97706] cursor-pointer"
              />
            </div>
          </div>

          {/* SVG Trajectory */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <svg viewBox="0 0 420 205" className="w-full h-[200px]">
              {/* Grid lines */}
              <line x1="20" y1="185" x2="400" y2="185" stroke="#CBD5E1" strokeWidth="1" />
              <line x1={toX(wStar)} y1="20" x2={toX(wStar)} y2="185" stroke="#CBD5E1" strokeDasharray="3 3" />

              {/* Loss Parabola */}
              <path d={parabolaPath} fill="none" stroke="#94A3B8" strokeWidth="2" />

              {/* Step path */}
              <polyline
                fill="none"
                stroke={effectiveStep >= 1.0 ? '#E11D48' : '#059669'}
                strokeWidth="1.75"
                strokeDasharray="4 2"
                points={trajectory.map((p) => `${toX(p.w).toFixed(1)},${toY(p.loss).toFixed(1)}`).join(' ')}
              />

              {/* Step nodes */}
              {trajectory.map((pt, idx) => (
                <circle
                  key={idx}
                  cx={toX(pt.w)}
                  cy={toY(pt.loss)}
                  r={idx === 0 ? 5 : idx === trajectory.length - 1 ? 5.5 : 3.2}
                  fill={
                    idx === 0
                      ? '#D97706'
                      : idx === trajectory.length - 1
                      ? effectiveStep >= 1.0
                        ? '#E11D48'
                        : '#059669'
                      : '#059669'
                  }
                />
              ))}

              <text x={toX(wStar) - 22} y="199" fontSize="10" fill="#64748B" fontFamily="monospace">
                w*={wStar.toFixed(2)}
              </text>
              <text x="24" y="24" fontSize="10" fill="#64748B" fontFamily="monospace">
                L(w) = (w - 1.5)² + {regLambda.toFixed(2)}w²
              </text>
            </svg>

            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="text-[#64748B]">
                After 10 epochs: <strong className="font-mono text-[#0F172A]">w = {finalW.toFixed(2)}</strong>
              </span>
              <span className="text-[#64748B]">
                Final Loss: <strong className="font-mono text-[#0F172A]">{finalLoss.toFixed(3)}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right 5 cols: Visual Block-Size Checker (#11) */}
        <div className="lg:col-span-5 space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#0F172A]">
              Visual Block-Size Checker
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
              Inner dims aligned ✓
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#64748B]">Batch Rows (N)</span>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">{samplesN}</span>
              </div>
              <input
                type="range"
                min={16}
                max={512}
                step={16}
                value={samplesN}
                onChange={(e) => setSamplesN(Number(e.target.value))}
                className="w-full accent-[#2563EB] cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#64748B]">Features (d)</span>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">{featuresD}</span>
              </div>
              <input
                type="range"
                min={2}
                max={32}
                step={2}
                value={featuresD}
                onChange={(e) => setFeaturesD(Number(e.target.value))}
                className="w-full accent-[#059669] cursor-pointer"
              />
            </div>
          </div>

          {/* Forward Pass Matrix Blocks */}
          <div className="space-y-2 pt-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#2563EB] font-semibold">
              Forward Pass: y_hat = X @ w
            </div>
            <div className="flex items-center gap-1.5 flex-wrap bg-white border border-[#E2E8F0] rounded-lg p-2.5">
              <MatrixBlock label="X" rows={samplesN} cols={featuresD} color="#2563EB" />
              <span className="font-mono text-xs text-[#64748B]">@</span>
              <MatrixBlock label="w" rows={featuresD} cols={1} color="#DB2777" />
              <span className="font-mono text-xs text-[#64748B]">→</span>
              <MatrixBlock label="y_hat" rows={samplesN} cols={1} color="#0F172A" />
            </div>
          </div>

          {/* Backward Pass Matrix Blocks */}
          <div className="space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#059669] font-semibold">
              Backward Chain Rule: grad = (2/N) * (X.T @ err)
            </div>
            <div className="flex items-center gap-1.5 flex-wrap bg-white border border-[#E2E8F0] rounded-lg p-2.5">
              <MatrixBlock label="X.T" rows={featuresD} cols={samplesN} color="#059669" />
              <span className="font-mono text-xs text-[#64748B]">@</span>
              <MatrixBlock label="err" rows={samplesN} cols={1} color="#2563EB" />
              <span className="font-mono text-xs text-[#64748B]">→</span>
              <MatrixBlock label="grad" rows={featuresD} cols={1} color="#D97706" />
            </div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Notice how <span className="font-mono text-[#0F172A]">({featuresD}, {samplesN}) @ ({samplesN}, 1)</span> cancels <span className="font-mono text-[#0F172A]">N={samplesN}</span> so <span className="font-mono text-[#0F172A]">grad</span> matches <span className="font-mono text-[#0F172A]">w ({featuresD}, 1)</span> exactly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. EIGENVALUES & PCA INTERACTIVE SIMULATOR + MATRIX SHAPE VISUALIZER
// ============================================================================
function PcaEigenSimulator() {
  const [corr, setCorr] = useState(0.82);
  const [noise, setNoise] = useState(0.35);
  const [samplesN, setSamplesN] = useState(160);
  const [featuresD, setFeaturesD] = useState(12);
  const [keptK, setKeptK] = useState(3);

  // Analytical 2x2 covariance matrix [[1, corr], [corr, 1 + noise^2]] for crisp live eigenvectors
  const pcaStats = useMemo(() => {
    const a = 1.0;
    const b = corr * (1 - noise * 0.25);
    const c = 1.0 + noise * 0.15;
    const trace = a + c;
    const disc = Math.sqrt((a - c) ** 2 + 4 * b * b);
    const l1 = Math.max(0.05, (trace + disc) / 2);
    const l2 = Math.max(0.02, (trace - disc) / 2);
    const ratio1 = (l1 / (l1 + l2)) * 100;

    // Eigenvector for l1
    let vx = b;
    let vy = l1 - a;
    if (Math.hypot(vx, vy) < 1e-6) {
      vx = 1;
      vy = 0;
    } else {
      const len = Math.hypot(vx, vy);
      vx /= len;
      vy /= len;
    }
    // Orthogonal v2
    const v2x = -vy;
    const v2y = vx;

    // Generate deterministic 36-point centered cloud shaped by eigenvectors & sqrt(lambda)
    const points: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 36; i++) {
      // Deterministic pseudo-gaussian spread via golden angle
      const angle = i * 2.39996;
      const r = Math.sqrt(((i % 9) + 1) / 9) * 1.45;
      const u1 = Math.cos(angle) * r * Math.sqrt(l1);
      const u2 = Math.sin(angle) * r * Math.sqrt(l2);
      points.push({
        x: u1 * vx + u2 * v2x,
        y: u1 * vy + u2 * v2y,
      });
    }

    return { l1, l2, ratio1, vx, vy, v2x, v2y, points };
  }, [corr, noise]);

  const toSvgX = (x: number) => 200 + x * 62;
  const toSvgY = (y: number) => 105 - y * 44;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#059669]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Live PCA Eigenvector & Matrix Compression Visualizer
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Adjust correlation ρ and noise σ to see PC1/PC2 axes rotate and explained variance shift in real time.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#059669] border border-emerald-200 font-medium">
          PC1 captures {pcaStats.ratio1.toFixed(1)}% variance
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#64748B]">Feature Correlation (ρ)</span>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  {corr.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={-0.9}
                max={0.95}
                step={0.05}
                value={corr}
                onChange={(e) => setCorr(Number(e.target.value))}
                className="w-full accent-[#059669] cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#64748B]">Orthogonal Noise (σ)</span>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  {noise.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={1.4}
                step={0.05}
                value={noise}
                onChange={(e) => setNoise(Number(e.target.value))}
                className="w-full accent-[#D97706] cursor-pointer"
              />
            </div>
          </div>

          {/* 2D Covariance Cloud + PC1 / PC2 Eigenvectors */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <svg viewBox="0 0 400 210" className="w-full h-[200px]">
              <line x1="20" y1="105" x2="380" y2="105" stroke="#E2E8F0" strokeWidth="1" />
              <line x1="200" y1="10" x2="200" y2="200" stroke="#E2E8F0" strokeWidth="1" />

              {pcaStats.points.map((pt, i) => (
                <circle
                  key={i}
                  cx={toSvgX(pt.x)}
                  cy={toSvgY(pt.y)}
                  r="3.2"
                  fill="#64748B"
                  fillOpacity="0.55"
                />
              ))}

              {/* PC1 Arrow (scaled by sqrt(lambda_1)) */}
              <line
                x1={toSvgX(-pcaStats.vx * Math.sqrt(pcaStats.l1) * 1.35)}
                y1={toSvgY(-pcaStats.vy * Math.sqrt(pcaStats.l1) * 1.35)}
                x2={toSvgX(pcaStats.vx * Math.sqrt(pcaStats.l1) * 1.35)}
                y2={toSvgY(pcaStats.vy * Math.sqrt(pcaStats.l1) * 1.35)}
                stroke="#059669"
                strokeWidth="2.5"
              />
              {/* PC2 Arrow (scaled by sqrt(lambda_2)) */}
              <line
                x1={toSvgX(-pcaStats.v2x * Math.sqrt(pcaStats.l2) * 1.35)}
                y1={toSvgY(-pcaStats.v2y * Math.sqrt(pcaStats.l2) * 1.35)}
                x2={toSvgX(pcaStats.v2x * Math.sqrt(pcaStats.l2) * 1.35)}
                y2={toSvgY(pcaStats.v2y * Math.sqrt(pcaStats.l2) * 1.35)}
                stroke="#D97706"
                strokeWidth="2.2"
              />

              <text x="16" y="22" fontSize="10" fill="#059669" fontFamily="monospace">
                PC1 λ₁={pcaStats.l1.toFixed(2)}
              </text>
              <text x="16" y="36" fontSize="10" fill="#D97706" fontFamily="monospace">
                PC2 λ₂={pcaStats.l2.toFixed(2)}
              </text>
            </svg>
          </div>
        </div>

        {/* Right 5 cols: Visual Block-Size Checker */}
        <div className="lg:col-span-5 space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#0F172A]">
              Visual Block-Size Checker
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
              Inner dims aligned ✓
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <div className="flex justify-between text-[10px]">
                <span className="text-[#64748B]">N</span>
                <span className="font-mono font-semibold tabular-nums">{samplesN}</span>
              </div>
              <input
                type="range"
                min={40}
                max={400}
                step={20}
                value={samplesN}
                onChange={(e) => setSamplesN(Number(e.target.value))}
                className="w-full accent-[#2563EB] cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px]">
                <span className="text-[#64748B]">d</span>
                <span className="font-mono font-semibold tabular-nums">{featuresD}</span>
              </div>
              <input
                type="range"
                min={4}
                max={64}
                step={4}
                value={featuresD}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFeaturesD(val);
                  if (keptK > val) setKeptK(val);
                }}
                className="w-full accent-[#059669] cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px]">
                <span className="text-[#64748B]">k</span>
                <span className="font-mono font-semibold tabular-nums">{keptK}</span>
              </div>
              <input
                type="range"
                min={1}
                max={Math.min(8, featuresD)}
                step={1}
                value={keptK}
                onChange={(e) => setKeptK(Number(e.target.value))}
                className="w-full accent-[#DB2777] cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#059669] font-semibold">
              1. Covariance Matrix: (X_c.T @ X_c) / (N-1)
            </div>
            <div className="flex items-center gap-1.5 flex-wrap bg-white border border-[#E2E8F0] rounded-lg p-2.5">
              <MatrixBlock label="X_c.T" rows={featuresD} cols={samplesN} color="#2563EB" />
              <span className="font-mono text-xs text-[#64748B]">@</span>
              <MatrixBlock label="X_c" rows={samplesN} cols={featuresD} color="#2563EB" />
              <span className="font-mono text-xs text-[#64748B]">→</span>
              <MatrixBlock label="Cov" rows={featuresD} cols={featuresD} color="#059669" />
            </div>

            <div className="text-[10px] font-mono uppercase tracking-wider text-[#DB2777] font-semibold pt-1">
              2. Subspace Projection: Z = X_c @ V_k
            </div>
            <div className="flex items-center gap-1.5 flex-wrap bg-white border border-[#E2E8F0] rounded-lg p-2.5">
              <MatrixBlock label="X_c" rows={samplesN} cols={featuresD} color="#2563EB" />
              <span className="font-mono text-xs text-[#64748B]">@</span>
              <MatrixBlock label="V_k" rows={featuresD} cols={keptK} color="#D97706" />
              <span className="font-mono text-xs text-[#64748B]">→</span>
              <MatrixBlock label="Z" rows={samplesN} cols={keptK} color="#DB2777" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MatrixBlock({
  label,
  rows,
  cols,
  color,
}: {
  label: string;
  rows: number;
  cols: number;
  color: string;
}) {
  return (
    <div
      style={{ borderColor: `${color}55`, backgroundColor: `${color}0D` }}
      className="rounded-md border px-2 py-1 text-center"
    >
      <div style={{ color }} className="text-[10px] font-mono font-semibold">
        {label}
      </div>
      <div className="text-[11px] font-mono text-[#0F172A] tabular-nums">
        ({rows}, {cols})
      </div>
    </div>
  );
}
