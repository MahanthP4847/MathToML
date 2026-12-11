'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw, Sliders, Table2 } from 'lucide-react';
import { UNDER_THE_HOOD_TRACES } from '@/lib/learning/shapeChecker';
import { TopicNode } from '@/types/portal';

interface InteractiveSimulatorProps {
  topic: TopicNode;
}

export function InteractiveSimulator({ topic }: InteractiveSimulatorProps) {
  const [resetSeed, setResetSeed] = useState(0);
  const [showAccessibleTable, setShowAccessibleTable] = useState(false);
  const trace = UNDER_THE_HOOD_TRACES[topic.id];

  const renderLab = () => {
    switch (topic.id) {
      case 'gradient-descent':
        return <GradientDescentSimulator />;
      case 'eigenvalues-pca':
        return <PcaEigenSimulator />;
      case 'softmax-cross-entropy':
        return <SoftmaxSimulator />;
      case 'partial-derivatives':
        return <PartialDerivativesSimulator />;
      case 'chain-rule':
        return <ChainRuleSimulator />;
      case 'matrix-mult-transpose':
        return <MatrixMultTransposeSimulator />;
      case 'dot-product-projections':
        return <DotProductProjectionSimulator />;
      case 'variance-covariance':
        return <VarianceCovarianceSimulator />;
      case 'eigen-basics':
        return <EigenBasicsSimulator />;
      case 'log-probability':
        return <LogProbabilitySimulator />;
    }
  };

  return (
    <div className="space-y-3">
      {/* Accessible Controls Bar: Reset + Text/Table Alternative */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-[#E2E8F0] px-4 py-2.5">
        <span className="text-xs font-medium text-[#334155]">
          Interactive {topic.shortTitle} Simulator (sliders + paired numeric inputs)
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="simulator-table-toggle"
            aria-expanded={showAccessibleTable}
            onClick={() => setShowAccessibleTable((prev) => !prev)}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-medium text-[#0F172A] cursor-pointer"
          >
            <Table2 className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
            <span>{showAccessibleTable ? 'Hide Data Table' : 'Text & Data Table'}</span>
          </button>
          <button
            type="button"
            data-testid="simulator-reset-btn"
            onClick={() => setResetSeed((s) => s + 1)}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      <div key={`${topic.id}-${resetSeed}`}>{renderLab()}</div>

      {/* Accessible Text & Data Table Alternative (WCAG §7 Simulator) */}
      {showAccessibleTable && (
        <section
          aria-label={`Accessible data summary for ${topic.title}`}
          data-testid="simulator-accessible-table"
          className="rounded-xl bg-white border border-[#E2E8F0] p-4 space-y-3 text-xs"
        >
          <div className="space-y-1">
            <h3 className="font-semibold text-[#0B132B]">
              Non-Visual Text Summary &amp; Reference Fixture ({topic.shortTitle})
            </h3>
            <p className="text-[#475569] leading-relaxed">
              {topic.ladder.visualIntuition.caption} <strong>Rule:</strong> {topic.ladder.visualIntuition.takeaway}
            </p>
          </div>
          {trace && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[11px] uppercase text-[#475569]">
                    <th className="py-1.5 pr-3">Step</th>
                    <th className="py-1.5 pr-3">Operation</th>
                    <th className="py-1.5 pr-3">Shape</th>
                    <th className="py-1.5">Deterministic Example</th>
                  </tr>
                </thead>
                <tbody>
                  {trace.steps.map((s) => (
                    <tr key={s.stepNumber} className="border-b border-[#F1F5F9]">
                      <td className="py-1.5 pr-3 font-mono">{s.stepNumber}</td>
                      <td className="py-1.5 pr-3 font-medium text-[#0F172A]">{s.operation}</td>
                      <td className="py-1.5 pr-3 font-mono text-[#1D4ED8]">{s.shapeFlow}</td>
                      <td className="py-1.5 font-mono text-[#334155]">{s.numericExample}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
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
          <Sliders className="w-4 h-4 text-[#2563EB]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Interactive &ldquo;What If&rdquo; Sliders &amp; Visual Block-Size Checker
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
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
            <SliderField
              label="Learning Rate (α)"
              valueLabel={alpha.toFixed(2)}
              min={0.02}
              max={1.08}
              step={0.02}
              value={alpha}
              onChange={setAlpha}
              accent="#2563EB"
            />
            <SliderField
              label="Initial Weight (w₀)"
              valueLabel={w0.toFixed(1)}
              min={-4.5}
              max={7.0}
              step={0.5}
              value={w0}
              onChange={setW0}
              accent="#2563EB"
            />
            <SliderField
              label="L2 Penalty (λ)"
              valueLabel={regLambda.toFixed(2)}
              min={0}
              max={0.5}
              step={0.05}
              value={regLambda}
              onChange={setRegLambda}
              accent="#D97706"
            />
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <svg viewBox="0 0 420 205" className="w-full h-[200px]">
              <line x1="20" y1="185" x2="400" y2="185" stroke="#CBD5E1" strokeWidth="1" />
              <line x1={toX(wStar)} y1="20" x2={toX(wStar)} y2="185" stroke="#CBD5E1" strokeDasharray="3 3" />
              <path d={parabolaPath} fill="none" stroke="#94A3B8" strokeWidth="2" />
              <polyline
                fill="none"
                stroke={effectiveStep >= 1.0 ? '#E11D48' : '#2563EB'}
                strokeWidth="1.75"
                strokeDasharray="4 2"
                points={trajectory.map((p) => `${toX(p.w).toFixed(1)},${toY(p.loss).toFixed(1)}`).join(' ')}
              />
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
                      : '#2563EB'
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
            <SliderField
              label="Batch Rows (N)"
              valueLabel={String(samplesN)}
              min={16}
              max={512}
              step={16}
              value={samplesN}
              onChange={setSamplesN}
              accent="#2563EB"
            />
            <SliderField
              label="Features (d)"
              valueLabel={String(featuresD)}
              min={2}
              max={32}
              step={2}
              value={featuresD}
              onChange={setFeaturesD}
              accent="#059669"
            />
          </div>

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
// 2. EIGENVALUES & PCA INTERACTIVE SIMULATOR
// ============================================================================
function PcaEigenSimulator() {
  const [corr, setCorr] = useState(0.82);
  const [noise, setNoise] = useState(0.35);
  const [samplesN, setSamplesN] = useState(160);
  const [featuresD, setFeaturesD] = useState(12);
  const [keptK, setKeptK] = useState(3);

  const pcaStats = useMemo(() => {
    const a = 1.0;
    const b = corr * (1 - noise * 0.25);
    const c = 1.0 + noise * 0.15;
    const trace = a + c;
    const disc = Math.sqrt((a - c) ** 2 + 4 * b * b);
    const l1 = Math.max(0.05, (trace + disc) / 2);
    const l2 = Math.max(0.02, (trace - disc) / 2);
    const ratio1 = (l1 / (l1 + l2)) * 100;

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
    const v2x = -vy;
    const v2y = vx;

    const points: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 36; i++) {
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
          <Sliders className="w-4 h-4 text-[#2563EB]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Live PCA Eigenvector &amp; Matrix Compression Visualizer
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Adjust correlation ρ and noise σ to see PC1/PC2 axes rotate and explained variance shift in real time.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200 font-medium">
          PC1 captures {pcaStats.ratio1.toFixed(1)}% variance
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
            <SliderField
              label="Feature Correlation (ρ)"
              valueLabel={corr.toFixed(2)}
              min={-0.9}
              max={0.95}
              step={0.05}
              value={corr}
              onChange={setCorr}
              accent="#2563EB"
            />
            <SliderField
              label="Orthogonal Noise (σ)"
              valueLabel={noise.toFixed(2)}
              min={0.15}
              max={1.4}
              step={0.05}
              value={noise}
              onChange={setNoise}
              accent="#D97706"
            />
          </div>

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
              <line
                x1={toSvgX(-pcaStats.vx * Math.sqrt(pcaStats.l1) * 1.35)}
                y1={toSvgY(-pcaStats.vy * Math.sqrt(pcaStats.l1) * 1.35)}
                x2={toSvgX(pcaStats.vx * Math.sqrt(pcaStats.l1) * 1.35)}
                y2={toSvgY(pcaStats.vy * Math.sqrt(pcaStats.l1) * 1.35)}
                stroke="#2563EB"
                strokeWidth="2.5"
              />
              <line
                x1={toSvgX(-pcaStats.v2x * Math.sqrt(pcaStats.l2) * 1.35)}
                y1={toSvgY(-pcaStats.v2y * Math.sqrt(pcaStats.l2) * 1.35)}
                x2={toSvgX(pcaStats.v2x * Math.sqrt(pcaStats.l2) * 1.35)}
                y2={toSvgY(pcaStats.v2y * Math.sqrt(pcaStats.l2) * 1.35)}
                stroke="#D97706"
                strokeWidth="2.2"
              />
              <text x="16" y="22" fontSize="10" fill="#2563EB" fontFamily="monospace">
                PC1 λ₁={pcaStats.l1.toFixed(2)}
              </text>
              <text x="16" y="36" fontSize="10" fill="#D97706" fontFamily="monospace">
                PC2 λ₂={pcaStats.l2.toFixed(2)}
              </text>
            </svg>
          </div>
        </div>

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
            <SliderField
              label="N"
              valueLabel={String(samplesN)}
              min={40}
              max={400}
              step={20}
              value={samplesN}
              onChange={setSamplesN}
              accent="#2563EB"
            />
            <SliderField
              label="d"
              valueLabel={String(featuresD)}
              min={4}
              max={64}
              step={4}
              value={featuresD}
              onChange={(val) => {
                setFeaturesD(val);
                if (keptK > val) setKeptK(val);
              }}
              accent="#059669"
            />
            <SliderField
              label="k"
              valueLabel={String(keptK)}
              min={1}
              max={Math.min(8, featuresD)}
              step={1}
              value={keptK}
              onChange={setKeptK}
              accent="#DB2777"
            />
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

// ============================================================================
// 3. SOFTMAX & CROSS-ENTROPY INTERACTIVE SIMULATOR
// ============================================================================
function SoftmaxSimulator() {
  const [logits, setLogits] = useState<[number, number, number]>([2.0, 1.0, 0.1]);
  const [trueClass, setTrueClass] = useState<0 | 1 | 2>(0);
  const [applyMaxShift, setApplyMaxShift] = useState(true);

  const classLabels = ['Class 0 (Cat)', 'Class 1 (Dog)', 'Class 2 (Fox)'];

  const stats = useMemo(() => {
    const maxZ = Math.max(...logits);
    const shifted = applyMaxShift ? logits.map((z) => z - maxZ) : [...logits];
    const exps = shifted.map((z) => Math.exp(z));
    const sumExp = exps.reduce((acc, v) => acc + v, 0);
    const probs = exps.map((e) => e / sumExp);
    const loss = -Math.log(Math.max(probs[trueClass], 1e-12));
    const grads = probs.map((p, idx) => p - (idx === trueClass ? 1 : 0));

    return { maxZ, shifted, exps, sumExp, probs, loss, grads };
  }, [logits, trueClass, applyMaxShift]);

  const updateLogit = (index: 0 | 1 | 2, val: number) => {
    setLogits((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number];
      next[index] = val;
      return next;
    });
  };

  return (
    <div
      data-testid="softmax-simulator"
      className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#2563EB]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Live Softmax Probabilities, Max-Shift Stability &amp; Cross-Entropy Loss
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Adjust raw logits z and true label y to observe exp(z - max(z)), probability normalization, -log(p_y) loss, and gradient (p_hat - y).
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-medium">
          Loss −ln(p_y) = {stats.loss.toFixed(3)}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#0F172A]">Raw Logits (z)</span>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#475569] cursor-pointer">
              <input
                type="checkbox"
                checked={applyMaxShift}
                onChange={(e) => setApplyMaxShift(e.target.checked)}
                className="accent-[#2563EB]"
              />
              Max-shift z − max(z) ({stats.maxZ.toFixed(1)})
            </label>
          </div>

          <div className="space-y-3">
            {classLabels.map((label, idx) => {
              const i = idx as 0 | 1 | 2;
              return (
                <div key={label} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#475569] font-medium">{label}</span>
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                      z_{i} = {logits[i].toFixed(1)} (shifted: {stats.shifted[i].toFixed(1)})
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={`${label} logit`}
                    min={-4}
                    max={8}
                    step={0.1}
                    value={logits[i]}
                    onChange={(e) => updateLogit(i, Number(e.target.value))}
                    className="w-full accent-[#2563EB] cursor-pointer"
                  />
                </div>
              );
            })}
          </div>

          <div className="pt-1 space-y-1.5">
            <div className="text-[11px] font-medium text-[#475569]">True Ground-Truth Class (y)</div>
            <div className="flex flex-wrap gap-1.5">
              {classLabels.map((label, idx) => {
                const i = idx as 0 | 1 | 2;
                const active = trueClass === i;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setTrueClass(i)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                        : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
            <span>Softmax Probabilities (Σ p_k = 1.000)</span>
            <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
              Σ exp = {stats.sumExp.toFixed(2)}
            </span>
          </div>

          <div className="space-y-2.5">
            {classLabels.map((label, idx) => {
              const prob = stats.probs[idx];
              const grad = stats.grads[idx];
              const isTrue = idx === trueClass;
              return (
                <div
                  key={label}
                  className={`rounded-lg border bg-white p-2.5 space-y-1.5 ${
                    isTrue ? 'border-blue-300' : 'border-[#E2E8F0]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#0F172A]">
                      {label}{' '}
                      {isTrue && (
                        <span className="ml-1 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-mono text-[#2563EB]">
                          TRUE y=1
                        </span>
                      )}
                    </span>
                    <span className="font-mono tabular-nums text-[#0F172A]">
                      p = <strong>{(prob * 100).toFixed(1)}%</strong> | grad ={' '}
                      <span className={grad < 0 ? 'text-emerald-700' : 'text-amber-700'}>
                        {grad >= 0 ? `+${grad.toFixed(3)}` : grad.toFixed(3)}
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isTrue ? 'bg-[#2563EB]' : 'bg-slate-400'
                      }`}
                      style={{ width: `${Math.max(2, prob * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[#64748B]">
            Notice: when max-shift is enabled, every exponent stays in <code className="font-mono">(0, 1]</code> while probabilities remain identical.
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4–10. INTERACTIVE CONCEPT SIMULATORS FOR ALL 7 MATH FOUNDATIONS
// ============================================================================
function PartialDerivativesSimulator() {
  const [w1, setW1] = useState(2.0);
  const [w2, setW2] = useState(1.5);
  const [activeAxis, setActiveAxis] = useState<'w1' | 'w2'>('w1');

  // L(w1, w2) = (w1 - 1)^2 + 0.8*(w2 + 0.5)^2 + 0.5*w1*w2
  const loss = (w1 - 1) ** 2 + 0.8 * (w2 + 0.5) ** 2 + 0.5 * w1 * w2;
  const grad1 = 2 * (w1 - 1) + 0.5 * w2;
  const grad2 = 1.6 * (w2 + 0.5) + 0.5 * w1;

  const activeVal = activeAxis === 'w1' ? w1 : w2;
  const activeSlope = activeAxis === 'w1' ? grad1 : grad2;

  const toX = (v: number) => ((v + 4) / 8) * 340 + 30;
  const toY = (l: number) => 165 - (Math.min(30, l) / 30) * 135;

  const slicePath = useMemo(() => {
    const pts: string[] = [];
    for (let t = -4; t <= 4; t += 0.25) {
      const val1 = activeAxis === 'w1' ? t : w1;
      const val2 = activeAxis === 'w2' ? t : w2;
      const l = (val1 - 1) ** 2 + 0.8 * (val2 + 0.5) ** 2 + 0.5 * val1 * val2;
      pts.push(`${t === -4 ? 'M' : 'L'} ${toX(t).toFixed(1)} ${toY(l).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [activeAxis, w1, w2]);

  const tangentX1 = activeVal - 1.2;
  const tangentX2 = activeVal + 1.2;
  const tangentY1 = loss + activeSlope * (tangentX1 - activeVal);
  const tangentY2 = loss + activeSlope * (tangentX2 - activeVal);

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#2563EB]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Interactive Surface Slicer: Partial Derivatives &amp; Gradient Vector
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Freeze one weight and slide the other to inspect the 1D tangent slope ∂L/∂w_j.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200">
          ∇L = [{grad1.toFixed(2)}, {grad2.toFixed(2)}]ᵀ
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <div className="flex items-center gap-1.5">
            {(['w1', 'w2'] as const).map((axis) => (
              <button
                key={axis}
                type="button"
                onClick={() => setActiveAxis(axis)}
                className={`flex-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  activeAxis === axis
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                    : 'border-[#E2E8F0] bg-white text-[#475569]'
                }`}
              >
                Slice along {axis} (freeze {axis === 'w1' ? 'w2' : 'w1'})
              </button>
            ))}
          </div>

          <SliderField
            label="Weight w₁"
            valueLabel={w1.toFixed(1)}
            min={-3.5}
            max={3.5}
            step={0.1}
            value={w1}
            onChange={setW1}
            accent="#2563EB"
          />
          <SliderField
            label="Weight w₂"
            valueLabel={w2.toFixed(1)}
            min={-3.5}
            max={3.5}
            step={0.1}
            value={w2}
            onChange={setW2}
            accent="#059669"
          />

          <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-[11px] font-mono space-y-1 tabular-nums">
            <div>Loss L(w₁, w₂) = {loss.toFixed(2)}</div>
            <div className="text-[#2563EB]">∂L/∂w₁ = {grad1.toFixed(2)}</div>
            <div className="text-[#059669]">∂L/∂w₂ = {grad2.toFixed(2)}</div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <svg viewBox="0 0 400 185" className="w-full h-[180px]">
            <line x1="30" y1="165" x2="370" y2="165" stroke="#CBD5E1" strokeWidth="1" />
            <path d={slicePath} fill="none" stroke="#64748B" strokeWidth="2" />
            <line
              x1={toX(tangentX1)}
              y1={toY(tangentY1)}
              x2={toX(tangentX2)}
              y2={toY(tangentY2)}
              stroke="#2563EB"
              strokeWidth="2.2"
              strokeDasharray="4 2"
            />
            <circle cx={toX(activeVal)} cy={toY(loss)} r="5" fill="#D97706" />
            <text x="34" y="22" fontSize="10" fill="#0F172A" fontFamily="monospace">
              Frozen {activeAxis === 'w1' ? `w2=${w2.toFixed(1)}` : `w1=${w1.toFixed(1)}`} • Tangent slope = {activeSlope.toFixed(2)}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}

function ChainRuleSimulator() {
  const [x, setX] = useState(3.0);
  const [w, setW] = useState(2.0);
  const [yTrue, setYTrue] = useState(10.0);

  const yHat = x * w;
  const err = yHat - yTrue;
  const loss = err * err;
  const outerGrad = 2 * err;
  const innerGrad = x;
  const totalGrad = outerGrad * innerGrad;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#059669]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Interactive Forward-Backward Chain Rule Lab
            </h3>
            <p className="text-[11px] text-[#64748B]">
              See how forward inputs cache x as the inner derivative ∂ŷ/∂w so backward slopes multiply cleanly.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          ∂L/∂w = {totalGrad.toFixed(2)}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
        <SliderField label="Input x" valueLabel={x.toFixed(1)} min={-4} max={5} step={0.5} value={x} onChange={setX} accent="#2563EB" />
        <SliderField label="Weight w" valueLabel={w.toFixed(1)} min={-4} max={5} step={0.5} value={w} onChange={setW} accent="#059669" />
        <SliderField label="Target y" valueLabel={yTrue.toFixed(1)} min={-6} max={14} step={1} value={yTrue} onChange={setYTrue} accent="#D97706" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-1 font-mono text-xs tabular-nums">
          <div className="text-[10px] uppercase text-[#2563EB] font-semibold">1. Forward Prediction</div>
          <div>ŷ = x · w = {yHat.toFixed(2)}</div>
          <div className="text-[11px] text-[#475569]">Inner slope ∂ŷ/∂w = x = {innerGrad.toFixed(1)}</div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-1 font-mono text-xs tabular-nums">
          <div className="text-[10px] uppercase text-amber-800 font-semibold">2. Outer Loss Slope</div>
          <div>L = (ŷ − y)² = {loss.toFixed(2)}</div>
          <div className="text-[11px] text-[#475569]">Outer ∂L/∂ŷ = 2(ŷ − y) = {outerGrad.toFixed(2)}</div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-1 font-mono text-xs tabular-nums">
          <div className="text-[10px] uppercase text-emerald-800 font-semibold">3. Multiply Backward</div>
          <div>
            ({outerGrad.toFixed(1)}) × ({innerGrad.toFixed(1)}) = <strong>{totalGrad.toFixed(2)}</strong>
          </div>
          <div className="text-[11px] text-[#475569]">Matches exact ∂L/∂w</div>
        </div>
      </div>
    </div>
  );
}

function MatrixMultTransposeSimulator() {
  const [nRows, setNRows] = useState(64);
  const [dCols, setDCols] = useState(4);
  const [opMode, setOpMode] = useState<'forward' | 'grad' | 'mismatch'>('grad');

  const leftShape: [number, number] =
    opMode === 'forward' ? [nRows, dCols] : opMode === 'grad' ? [dCols, nRows] : [dCols, 1];
  const rightShape: [number, number] =
    opMode === 'forward' ? [dCols, 1] : opMode === 'grad' ? [nRows, 1] : [nRows, dCols];

  const valid = leftShape[1] === rightShape[0];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#D97706]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Interactive Shape Alignment &amp; Transpose (.T) Sandbox
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Test valid vs invalid matrix products to see why X.T aligns batch dimension N.
            </p>
          </div>
        </div>
        <span
          className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${
            valid
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {valid ? `Valid → (${leftShape[0]}, ${rightShape[1]})` : `ValueError: ${leftShape[1]} != ${rightShape[0]}`}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
        <SliderField label="Batch Samples (N)" valueLabel={String(nRows)} min={16} max={256} step={16} value={nRows} onChange={setNRows} accent="#2563EB" />
        <SliderField label="Features (d)" valueLabel={String(dCols)} min={2} max={16} step={1} value={dCols} onChange={setDCols} accent="#059669" />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'forward' as const, label: 'Forward: X @ w' },
          { id: 'grad' as const, label: 'Gradient: X.T @ err' },
          { id: 'mismatch' as const, label: 'Broken: w @ X (no .T)' },
        ].map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setOpMode(btn.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              opMode === btn.id
                ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                : 'border-[#E2E8F0] bg-white text-[#475569]'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <MatrixBlock
          label={opMode === 'forward' ? 'X' : opMode === 'grad' ? 'X.T' : 'w'}
          rows={leftShape[0]}
          cols={leftShape[1]}
          color="#2563EB"
        />
        <span className="font-mono text-sm text-[#64748B]">@</span>
        <MatrixBlock
          label={opMode === 'forward' ? 'w' : opMode === 'grad' ? 'err' : 'X'}
          rows={rightShape[0]}
          cols={rightShape[1]}
          color="#059669"
        />
        <span className="font-mono text-sm text-[#64748B]">→</span>
        {valid ? (
          <MatrixBlock label="Output" rows={leftShape[0]} cols={rightShape[1]} color="#D97706" />
        ) : (
          <div className="rounded-md border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-mono text-rose-700">
            Mismatch: inner {leftShape[1]} ≠ {rightShape[0]}
          </div>
        )}
      </div>
    </div>
  );
}

function DotProductProjectionSimulator() {
  const [x1, setX1] = useState(3.0);
  const [x2, setX2] = useState(2.0);
  const [angleDeg, setAngleDeg] = useState(25);

  const rad = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  const dot = x1 * ux + x2 * uy;
  const px = dot * ux;
  const py = dot * uy;

  const toX = (v: number) => 180 + v * 32;
  const toY = (v: number) => 110 - v * 28;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#2563EB]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Interactive Vector Shadow &amp; Projection Lab
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Rotate unit axis û and watch the orthogonal shadow length z = x · û update in real time.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200">
          x · û = {dot.toFixed(2)} {Math.abs(dot) < 0.12 ? '(≈ Orthogonal!)' : ''}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <SliderField label="Vector x₁" valueLabel={x1.toFixed(1)} min={-4} max={4} step={0.2} value={x1} onChange={setX1} accent="#2563EB" />
          <SliderField label="Vector x₂" valueLabel={x2.toFixed(1)} min={-3} max={3} step={0.2} value={x2} onChange={setX2} accent="#2563EB" />
          <SliderField label="Unit Axis Angle (θ)" valueLabel={`${angleDeg}°`} min={0} max={180} step={5} value={angleDeg} onChange={setAngleDeg} accent="#D97706" />
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <svg viewBox="0 0 360 210" className="w-full h-[190px]">
            <line x1="20" y1="110" x2="340" y2="110" stroke="#E2E8F0" strokeWidth="1" />
            <line x1="180" y1="15" x2="180" y2="200" stroke="#E2E8F0" strokeWidth="1" />
            {/* Axis line */}
            <line
              x1={toX(-ux * 4.5)}
              y1={toY(-uy * 4.5)}
              x2={toX(ux * 4.5)}
              y2={toY(uy * 4.5)}
              stroke="#CBD5E1"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            {/* Perpendicular drop */}
            <line x1={toX(x1)} y1={toY(x2)} x2={toX(px)} y2={toY(py)} stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1.5" />
            {/* Vector x */}
            <line x1={toX(0)} y1={toY(0)} x2={toX(x1)} y2={toY(x2)} stroke="#2563EB" strokeWidth="2.5" />
            <circle cx={toX(x1)} cy={toY(x2)} r="4" fill="#2563EB" />
            {/* Projection shadow */}
            <line x1={toX(0)} y1={toY(0)} x2={toX(px)} y2={toY(py)} stroke="#059669" strokeWidth="3.2" />
            <circle cx={toX(px)} cy={toY(py)} r="4" fill="#059669" />
            {/* Unit vector u */}
            <line x1={toX(0)} y1={toY(0)} x2={toX(ux)} y2={toY(uy)} stroke="#D97706" strokeWidth="2.5" />
            <text x="14" y="22" fontSize="10" fill="#2563EB" fontFamily="monospace">
              x=[{x1.toFixed(1)}, {x2.toFixed(1)}]
            </text>
            <text x="14" y="36" fontSize="10" fill="#059669" fontFamily="monospace">
              proj=[{px.toFixed(2)}, {py.toFixed(2)}]
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}

function VarianceCovarianceSimulator() {
  const [corr, setCorr] = useState(0.75);
  const [scaleY, setScaleY] = useState(1.2);
  const [centered, setCentered] = useState(true);

  const varX = 1.0;
  const varY = scaleY * scaleY;
  const covXY = corr * scaleY;
  const offset = centered ? 0 : 2.5;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#059669]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Interactive Covariance Matrix &amp; Centering Explorer
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Vary correlation ρ, feature scale, and mean-centering to see diagonal vs off-diagonal terms in Σ.
            </p>
          </div>
        </div>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={centered}
            onChange={(e) => setCentered(e.target.checked)}
            className="accent-[#059669]"
          />
          Center Data (X − μ)
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-6 space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <SliderField label="Correlation (ρ)" valueLabel={corr.toFixed(2)} min={-0.9} max={0.9} step={0.05} value={corr} onChange={setCorr} accent="#059669" />
          <SliderField label="Feature 2 Scale (σ₂)" valueLabel={scaleY.toFixed(1)} min={0.5} max={2.0} step={0.1} value={scaleY} onChange={setScaleY} accent="#2563EB" />

          <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 font-mono text-xs tabular-nums space-y-1">
            <div className="text-[10px] uppercase text-[#64748B]">
              {centered ? 'Centered Covariance Σ' : 'Uncentered Second Moment (Skewed!)'}
            </div>
            <div>
              [ {(varX + offset * offset).toFixed(2)} &nbsp;&nbsp; {(covXY + offset * offset).toFixed(2)} ]
            </div>
            <div>
              [ {(covXY + offset * offset).toFixed(2)} &nbsp;&nbsp; {(varY + offset * offset).toFixed(2)} ]
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <svg viewBox="0 0 300 175" className="w-full h-[170px]">
            <line x1="20" y1="115" x2="280" y2="115" stroke="#CBD5E1" strokeWidth="1" />
            <line x1="120" y1="15" x2="120" y2="165" stroke="#CBD5E1" strokeWidth="1" />
            {Array.from({ length: 18 }).map((_, i) => {
              const t = (i / 17) * 2 - 1;
              const px = t * 1.4 + (centered ? 0 : 1.6);
              const py = (corr * t + ((i % 3) - 1) * 0.25) * scaleY + (centered ? 0 : 1.3);
              return (
                <circle
                  key={i}
                  cx={120 + px * 32}
                  cy={115 - py * 26}
                  r="3.2"
                  fill={centered ? '#059669' : '#D97706'}
                />
              );
            })}
            <text x="12" y="20" fontSize="10" fill="#475569" fontFamily="monospace">
              {centered ? 'Cloud centered at (0,0)' : 'Uncentered: shifted off origin!'}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}

function EigenBasicsSimulator() {
  const [stretchX, setStretchX] = useState(2.2);
  const [shear, setShear] = useState(0.0);
  const [thetaDeg, setThetaDeg] = useState(0);

  // Matrix A = [[stretchX, shear], [0, 1]] -> eigenvectors at 0 deg (lambda=stretchX) and atan((1-stretchX)/shear)
  const rad = (thetaDeg * Math.PI) / 180;
  const vx = Math.cos(rad);
  const vy = Math.sin(rad);
  const ax = stretchX * vx + shear * vy;
  const ay = vy;

  const cross = Math.abs(vx * ay - vy * ax);
  const isEigen = cross < 0.08;
  const approxLambda = vx !== 0 ? ax / vx : ay / vy;

  const toX = (v: number) => 160 + v * 42;
  const toY = (v: number) => 100 - v * 42;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#D97706]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Interactive Eigenvector Detector: Av = λv
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Rotate test vector v until Av lands on the exact same line (zero rotation!).
            </p>
          </div>
        </div>
        <span
          className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${
            isEigen
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-100 text-[#475569] border-[#E2E8F0]'
          }`}
        >
          {isEigen ? `Eigenvector Match! λ ≈ ${approxLambda.toFixed(2)}` : 'Vector Knocked Off Span'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <SliderField label="Stretch A₁₁" valueLabel={stretchX.toFixed(1)} min={0.5} max={3.0} step={0.1} value={stretchX} onChange={setStretchX} accent="#2563EB" />
          <SliderField label="Shear A₁₂" valueLabel={shear.toFixed(1)} min={-1.5} max={1.5} step={0.1} value={shear} onChange={setShear} accent="#D97706" />
          <SliderField label="Vector Angle (θ)" valueLabel={`${thetaDeg}°`} min={0} max={180} step={5} value={thetaDeg} onChange={setThetaDeg} accent="#059669" />
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <svg viewBox="0 0 320 190" className="w-full h-[180px]">
            <line x1="20" y1="100" x2="300" y2="100" stroke="#E2E8F0" strokeWidth="1" />
            <line x1="160" y1="15" x2="160" y2="180" stroke="#E2E8F0" strokeWidth="1" />
            <line
              x1={toX(-vx * 3)}
              y1={toY(-vy * 3)}
              x2={toX(vx * 3)}
              y2={toY(vy * 3)}
              stroke="#CBD5E1"
              strokeDasharray="3 3"
              strokeWidth="1.5"
            />
            <line x1={toX(0)} y1={toY(0)} x2={toX(ax)} y2={toY(ay)} stroke="#D97706" strokeWidth="2.8" />
            <line x1={toX(0)} y1={toY(0)} x2={toX(vx)} y2={toY(vy)} stroke="#2563EB" strokeWidth="2.8" />
            <text x="12" y="20" fontSize="10" fill="#2563EB" fontFamily="monospace">
              Blue: v | Amber: Av
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}

function LogProbabilitySimulator() {
  const [prob, setProb] = useState(0.5);
  const [batchN, setBatchN] = useState(50);

  const negLog = -Math.log(Math.max(prob, 1e-12));
  const rawProduct = Math.pow(prob, batchN);
  const stableLogSum = batchN * negLog;

  const toX = (p: number) => 30 + p * 330;
  const toY = (l: number) => 160 - (Math.min(5, l) / 5) * 135;

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let p = 0.02; p <= 1.0; p += 0.04) {
      const l = -Math.log(p);
      pts.push(`${p === 0.02 ? 'M' : 'L'} ${toX(p).toFixed(1)} ${toY(l).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#DB2777]" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Interactive Negative Log-Likelihood &amp; Underflow Guard
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Compare raw probability product p^N (underflows to 0!) vs stable negative log sum −N·ln(p).
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-pink-50 text-[#DB2777] border border-pink-200">
          −ln({prob.toFixed(2)}) = {negLog.toFixed(3)}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <SliderField label="True Class Prob (p)" valueLabel={prob.toFixed(2)} min={0.01} max={0.99} step={0.01} value={prob} onChange={setProb} accent="#DB2777" />
          <SliderField label="Batch Samples (N)" valueLabel={String(batchN)} min={10} max={1200} step={10} value={batchN} onChange={setBatchN} accent="#2563EB" />

          <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 font-mono text-[11px] space-y-1 tabular-nums">
            <div className={rawProduct === 0 ? 'text-rose-700 font-semibold' : 'text-[#475569]'}>
              Raw Product p^N = {rawProduct === 0 ? '0.0 (UNDERFLOW!)' : rawProduct.toExponential(2)}
            </div>
            <div className="text-emerald-700 font-semibold">
              Stable −Σln(p) = {stableLogSum.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <svg viewBox="0 0 380 180" className="w-full h-[170px]">
            <line x1="30" y1="160" x2="365" y2="160" stroke="#CBD5E1" strokeWidth="1" />
            <path d={curvePath} fill="none" stroke="#DB2777" strokeWidth="2.2" />
            <circle cx={toX(prob)} cy={toY(negLog)} r="5" fill="#2563EB" />
            <text x="40" y="24" fontSize="10" fill="#64748B" fontFamily="monospace">
              As p → 0, −ln(p) spikes to +∞
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SHARED UI PRIMITIVES
// ============================================================================
function SliderField({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
  accent,
}: {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
  accent: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px]">
        <span className="text-[#64748B]">{label}</span>
        <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
          {valueLabel}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{ accentColor: accent }}
          className="flex-1 cursor-pointer"
        />
        <input
          type="number"
          aria-label={`${label} numeric value`}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (Number.isFinite(parsed)) {
              onChange(Math.min(max, Math.max(min, parsed)));
            }
          }}
          className="w-20 min-h-[32px] px-2 py-0.5 rounded-md border border-[#CBD5E1] bg-white font-mono text-[11px] text-[#0F172A] tabular-nums"
        />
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
