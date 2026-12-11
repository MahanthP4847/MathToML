'use client';

import React, { useState } from 'react';
import { ArrowRight, Car, Music, ScanFace } from 'lucide-react';
import { usePortal } from '@/context/PortalContext';

export function RealLifeHooks() {
  const { openTopicStudio } = usePortal();
  const [eigenK, setEigenK] = useState(16);
  const [chillPreference, setChillPreference] = useState(80);
  const [brakingAlpha, setBrakingAlpha] = useState(0.35);

  // Derived Face Unlock variance captured curve (saturating curve over 4096 pixels)
  const varianceRetained = Math.min(99.4, Math.round((1 - Math.exp(-eigenK / 11)) * 1000) / 10);
  const compressionRatio = Math.round((4096 / eigenK) * 10) / 10;

  // Derived Music Cosine similarity
  const acousticVec = [chillPreference / 100, 1 - chillPreference / 100];
  const tracks = [
    { name: 'Midnight Lo-Fi', vec: [0.92, 0.39] },
    { name: 'Stadium Rock Anthem', vec: [0.18, 0.98] },
  ].map((t) => {
    const normA = Math.hypot(acousticVec[0], acousticVec[1]) || 1;
    const normB = Math.hypot(t.vec[0], t.vec[1]) || 1;
    const cos = (acousticVec[0] * t.vec[0] + acousticVec[1] * t.vec[1]) / (normA * normB);
    return { ...t, score: Math.round(cos * 100) };
  });

  // Derived Braking Loss stability
  const brakingStatus =
    brakingAlpha < 0.15
      ? { label: 'Slow Crawl', color: 'text-amber-700 bg-amber-50 border-amber-200' }
      : brakingAlpha <= 0.75
      ? { label: 'Smooth Stop', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
      : { label: 'Overshoot Oscillation', color: 'text-rose-700 bg-rose-50 border-rose-200' };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Hook 1: Face Unlock */}
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between space-y-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#059669]">
              <ScanFace className="w-3.5 h-3.5" />
              Eigenvalues & PCA
            </span>
            <span className="text-[10px] font-mono text-[#64748B]">3-Min Hook</span>
          </div>
          <h4 className="text-sm font-semibold text-[#0F172A]">Face Unlock Eigenfaces</h4>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Compress a 64×64 (4,096-dim) face portrait down to top <span className="font-mono text-[#0F172A]">k</span> principal axes.
          </p>

          <div className="pt-1 space-y-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#64748B]">Kept Eigenvectors (k)</span>
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums">{eigenK} dims</span>
            </div>
            <input
              type="range"
              min={2}
              max={64}
              value={eigenK}
              onChange={(e) => setEigenK(Number(e.target.value))}
              className="w-full accent-[#059669] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 tabular-nums">
              <span className="text-[#64748B]">
                Identity Variance: <strong className="text-emerald-700">{varianceRetained}%</strong>
              </span>
              <span className="font-mono text-[#0F172A]">{compressionRatio}× smaller</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => openTopicStudio('eigenvalues-pca')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#059669] hover:text-emerald-700"
        >
          Inspect PCA Math-to-Code X-Ray <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Hook 2: Music Recommender */}
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between space-y-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#059669]">
              <Music className="w-3.5 h-3.5" />
              Dot Product & Projections
            </span>
            <span className="text-[10px] font-mono text-[#64748B]">3-Min Hook</span>
          </div>
          <h4 className="text-sm font-semibold text-[#0F172A]">Music Mood Vector Matcher</h4>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Your listening taste is a unit vector; Spotify ranks songs by normalized dot product.
          </p>

          <div className="pt-1 space-y-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#64748B]">Chill vs. High-Energy</span>
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums">{chillPreference}% Chill</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={chillPreference}
              onChange={(e) => setChillPreference(Number(e.target.value))}
              className="w-full accent-[#059669] cursor-pointer"
            />
            <div className="space-y-1">
              {tracks.map((t) => (
                <div
                  key={t.name}
                  className="flex items-center justify-between text-[11px] bg-white border border-[#E2E8F0] rounded-md px-2.5 py-1 tabular-nums"
                >
                  <span className="text-[#0F172A] truncate">{t.name}</span>
                  <span className="font-mono font-medium text-[#059669]">{t.score}% match</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={() => openTopicStudio('dot-product-projections')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#059669] hover:text-emerald-700"
        >
          Open Dot Product Bridge <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Hook 3: Autonomous Braking */}
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between space-y-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#059669]">
              <Car className="w-3.5 h-3.5" />
              Gradient Descent
            </span>
            <span className="text-[10px] font-mono text-[#64748B]">3-Min Hook</span>
          </div>
          <h4 className="text-sm font-semibold text-[#0F172A]">Autonomous Braking Gain</h4>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Calibrate step size <span className="font-mono text-[#0F172A]">α</span> so stopping error converges cleanly without oscillation.
          </p>

          <div className="pt-1 space-y-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#64748B]">Step Multiplier (α)</span>
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums">{brakingAlpha.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1.1}
              step={0.05}
              value={brakingAlpha}
              onChange={(e) => setBrakingAlpha(Number(e.target.value))}
              className="w-full accent-[#059669] cursor-pointer"
            />
            <div className="flex items-center justify-between bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 text-[11px]">
              <span className="text-[#64748B]">Controller Behavior</span>
              <span className={`px-2 py-0.5 rounded border text-[10px] font-medium ${brakingStatus.color}`}>
                {brakingStatus.label}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => openTopicStudio('gradient-descent')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#059669] hover:text-emerald-700"
        >
          Test Live Learning Rate Curve <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
