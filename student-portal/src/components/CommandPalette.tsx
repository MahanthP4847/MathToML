'use client';

import React from 'react';
import { Command } from 'cmdk';
import {
  BookOpen,
  CalendarClock,
  Compass,
  GraduationCap,
  Home,
  LogOut,
  RotateCcw,
  Search,
  Settings,
} from 'lucide-react';
import { TOPIC_NODES } from '@/data/curriculum';
import { CURATED_RESOURCES } from '@/data/resources';
import { CONCEPTS } from '@/lib/personalization/concepts';
import { TOPIC_SEARCH_ALIASES } from '@/lib/learning/graph';
import { usePortal } from '@/context/PortalContext';
import { TopicId } from '@/types/portal';

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    selectTopic,
    setActiveStage,
    openExploreSection,
    resetProgress,
    logout,
  } = usePortal();

  if (!commandPaletteOpen) return null;

  const jumpTopic = (topicId: TopicId) => {
    selectTopic(topicId, 'studio', 'understand');
    setCommandPaletteOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick search and navigation"
        className="w-full max-w-xl rounded-2xl bg-white border border-[#E2E8F0] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command className="w-full">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E2E8F0]">
            <Search className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
            <Command.Input
              autoFocus
              placeholder="Jump to a topic, concept, symbol, or resource..."
              className="w-full text-sm text-[#0F172A] placeholder:text-[#64748B] outline-none bg-transparent"
            />
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(false)}
              className="text-[11px] font-mono text-[#64748B] border border-[#E2E8F0] rounded px-1.5 py-0.5 cursor-pointer"
            >
              ESC
            </button>
          </div>

          <Command.List className="max-h-[380px] overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs text-[#64748B]">
              No matching topics or commands found.
            </Command.Empty>

            <Command.Group heading="Destinations" className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] px-2 py-1">
              <Command.Item
                value="Home"
                onSelect={() => {
                  setActiveStage('home');
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#0F172A] aria-selected:bg-[#EFF6FF] aria-selected:text-[#1D4ED8] cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </Command.Item>
              <Command.Item
                value="Explore topics and prerequisite tree"
                onSelect={() => {
                  openExploreSection('topics');
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#0F172A] aria-selected:bg-[#EFF6FF] aria-selected:text-[#1D4ED8] cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explore Topics</span>
              </Command.Item>
              <Command.Item
                value="Explore curated resources guides videos"
                onSelect={() => {
                  openExploreSection('resources');
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#0F172A] aria-selected:bg-[#EFF6FF] aria-selected:text-[#1D4ED8] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Explore · Resources</span>
              </Command.Item>
              <Command.Item
                value="My Learning profile repair plan history"
                onSelect={() => {
                  setActiveStage('my-learning');
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#0F172A] aria-selected:bg-[#EFF6FF] aria-selected:text-[#1D4ED8] cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>My Learning</span>
              </Command.Item>
              <Command.Item
                value="Daily Quest optional challenge"
                onSelect={() => {
                  setActiveStage('daily-quest');
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#0F172A] aria-selected:bg-[#EFF6FF] aria-selected:text-[#1D4ED8] cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Optional Daily Quest</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Topics & Concepts" className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] px-2 py-1">
              {TOPIC_NODES.map((topic) => {
                const concept = CONCEPTS.find((c) => c.topicId === topic.id);
                const aliases = [
                  ...(TOPIC_SEARCH_ALIASES[topic.id] ?? []),
                  ...(concept ? [...concept.aliases, ...concept.symbols, ...concept.operators] : []),
                ].join(' ');
                return (
                  <Command.Item
                    key={topic.id}
                    value={`${topic.title} ${topic.summary} ${aliases}`}
                    onSelect={() => jumpTopic(topic.id)}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs text-[#0F172A] aria-selected:bg-[#EFF6FF] aria-selected:text-[#1D4ED8] cursor-pointer"
                  >
                    <span className="font-medium truncate">{topic.title}</span>
                    <span className="text-[10px] font-mono text-[#64748B] shrink-0">
                      {topic.kind === 'ml-target' ? 'ML Algorithm' : 'Math Foundation'}
                    </span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group heading="Curated Resources" className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] px-2 py-1">
              {CURATED_RESOURCES.filter((r) => r.published).slice(0, 6).map((res) => (
                <Command.Item
                  key={res.id}
                  value={`${res.title} ${res.gapAddressed} ${res.format}`}
                  onSelect={() => {
                    openExploreSection('resources');
                    setCommandPaletteOpen(false);
                  }}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs text-[#0F172A] aria-selected:bg-[#EFF6FF] aria-selected:text-[#1D4ED8] cursor-pointer"
                >
                  <span className="truncate">{res.title}</span>
                  <span className="text-[10px] font-mono text-[#64748B] shrink-0 uppercase">
                    {res.format}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Account & Settings" className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] px-2 py-1">
              <Command.Item
                value="Settings and privacy"
                onSelect={() => {
                  setActiveStage('settings');
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#334155] aria-selected:bg-slate-100 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Settings &amp; Privacy</span>
              </Command.Item>
              <Command.Item
                value="Reset personal progress"
                onSelect={() => {
                  resetProgress();
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#334155] aria-selected:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Personal Progress</span>
              </Command.Item>
              <Command.Item
                value="Sign out"
                onSelect={() => {
                  logout();
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-700 aria-selected:bg-rose-50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
