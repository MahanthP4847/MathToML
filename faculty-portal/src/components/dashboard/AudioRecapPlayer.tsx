'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Headphones, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { TOPIC_NODES } from '@/data/curriculum';

export function AudioRecapPlayer() {
  const mlTargets = useMemo(() => TOPIC_NODES.filter((n) => n.kind === 'ml-target'), []);
  const [selectedId, setSelectedId] = useState<string>(mlTargets[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSegIndex, setActiveSegIndex] = useState(0);
  const [rate, setRate] = useState<1 | 1.25>(1);
  const [ttsAvailable, setTtsAvailable] = useState(true);

  const timerRef = useRef<number | null>(null);
  const playingRef = useRef(false);

  const topic = useMemo(
    () => mlTargets.find((t) => t.id === selectedId) ?? mlTargets[0],
    [mlTargets, selectedId]
  );
  const segments = topic.audioRecap.segments;

  const stopPlayback = () => {
    playingRef.current = false;
    setIsPlaying(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleTopicChange = (newTopicId: string) => {
    stopPlayback();
    setActiveSegIndex(0);
    setSelectedId(newTopicId);
  };

  const speakSegment = (index: number, playbackRate: number) => {
    if (!playingRef.current) return;
    if (index >= segments.length) {
      playingRef.current = false;
      setIsPlaying(false);
      setActiveSegIndex(0);
      return;
    }

    setActiveSegIndex(index);
    const segment = segments[index];
    const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
    const voices = hasSpeech ? window.speechSynthesis.getVoices() : [];

    // Sentence-chunked TTS avoids Chromium's 15s stall; fall back to timed advance if no voices
    if (hasSpeech && voices.length > 0) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(segment.text);
      utterance.rate = playbackRate;
      utterance.onend = () => {
        if (playingRef.current) {
          speakSegment(index + 1, playbackRate);
        }
      };
      utterance.onerror = () => {
        if (playingRef.current) {
          const approxMs = Math.max(2800, Math.round((segment.text.length * 55) / playbackRate));
          timerRef.current = window.setTimeout(() => speakSegment(index + 1, playbackRate), approxMs);
        }
      };
      window.speechSynthesis.speak(utterance);
    } else {
      setTtsAvailable(false);
      const approxMs = Math.max(3200, Math.round((segment.text.length * 55) / playbackRate));
      timerRef.current = window.setTimeout(() => {
        speakSegment(index + 1, playbackRate);
      }, approxMs);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      playingRef.current = true;
      setIsPlaying(true);
      speakSegment(activeSegIndex, rate);
    }
  };

  const activeSegment = segments[activeSegIndex] ?? segments[0];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 text-[#059669] flex items-center justify-center shrink-0">
            <Headphones className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-[#0F172A] truncate">3-Min Commute Audio Recap</h3>
            <p className="text-[10px] text-[#64748B] tabular-nums">
              {topic.audioRecap.durationLabel} • {ttsAvailable ? 'Web Speech Audio + Sync' : 'Read-Along Sync Mode'}
            </p>
          </div>
        </div>

        <select
          aria-label="Select audio recap topic"
          value={selectedId}
          onChange={(e) => handleTopicChange(e.target.value)}
          className="text-[11px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md px-2 py-1 text-[#0F172A] outline-none"
        >
          {mlTargets.map((t) => (
            <option key={t.id} value={t.id}>
              {t.shortTitle}
            </option>
          ))}
        </select>
      </div>

      {/* Controls + Minimalist Waveform */}
      <div className="flex items-center gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
        <button
          onClick={togglePlay}
          className="w-8 h-8 rounded-full bg-[#059669] hover:bg-emerald-700 text-white flex items-center justify-center shrink-0 transition-colors"
          aria-label={isPlaying ? 'Pause audio recap' : 'Play audio recap'}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
        </button>

        {/* Waveform Bars */}
        <div className="flex-1 flex items-center gap-1 h-6">
          {[38, 72, 52, 92, 65, 84, 42, 76, 58, 88, 48, 70, 54, 80, 40, 66].map((h, i) => {
            const passed = i / 16 <= (activeSegIndex + 1) / segments.length;
            return (
              <div
                key={i}
                className={`flex-1 rounded-full transition-all duration-300 ${
                  isPlaying
                    ? 'bg-[#059669] animate-pulse'
                    : passed
                    ? 'bg-emerald-300'
                    : 'bg-slate-200'
                }`}
                style={{ height: `${Math.max(24, isPlaying ? ((h + i * 7) % 90) + 15 : h * 0.65)}%` }}
              />
            );
          })}
        </div>

        <button
          onClick={() => setRate((r) => (r === 1 ? 1.25 : 1))}
          className="text-[10px] font-mono tabular-nums px-1.5 py-1 rounded border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]"
        >
          {rate}x
        </button>
        <button
          onClick={() => {
            stopPlayback();
            setActiveSegIndex(0);
          }}
          title="Restart recap"
          className="p-1 text-[#64748B] hover:text-[#0F172A]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Synchronized Visual Cue & Auto-Highlighting Transcript */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="inline-flex items-center gap-1 font-mono bg-emerald-50 text-[#059669] px-2 py-0.5 rounded border border-emerald-100">
            <Volume2 className="w-3 h-3" />
            {activeSegment.visualCue}
          </span>
          <span className="text-[#64748B] tabular-nums">
            Part {activeSegIndex + 1}/{segments.length}
          </span>
        </div>
        <div className="max-h-[82px] overflow-y-auto space-y-1 pr-1">
          {segments.map((seg, idx) => (
            <button
              key={seg.id}
              onClick={() => {
                setActiveSegIndex(idx);
                if (isPlaying) speakSegment(idx, rate);
              }}
              className={`w-full text-left text-[11px] leading-relaxed px-2 py-1 rounded transition-colors ${
                idx === activeSegIndex
                  ? 'bg-emerald-50/70 text-[#0F172A] font-medium'
                  : 'text-[#64748B] hover:bg-slate-50'
              }`}
            >
              {seg.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
