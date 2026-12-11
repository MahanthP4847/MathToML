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
import { usePortal } from '@/context/PortalContext';
import { TopicId } from '@/types/portal';

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    selectTopic,
    setActiveStage,
    resetProgress,
    logout,
  } = usePortal();

  if (!commandPaletteOpen) return null;

  const jumpTopic = (topicId: TopicId) => {
    selectTopic(topicId, 'overview');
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
              placeholder="Jump to a topic, math concept, or workspace..."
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

          <Command.List className="max-h-[360px] overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs text-[#64748B]">
              No matching topics or commands found.
            </Command.Empty>

            <Command.Group heading="Navigation" className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] px-2 py-1">
              {[
                { label: 'Home', stage: 'home' as const, icon: <Home className="w-3.5 h-3.5" /> },
                { label: 'Explore & Family Tree', stage: 'topics' as const, icon: <Compass className="w-3.5 h-3.5" /> },
                { label: 'My Learning', stage: 'my-learning' as const, icon: <GraduationCap className="w-3.5 h-3.5" /> },
                { label: 'Resources & Teaching Kit', stage: 'resources' as const, icon: <BookOpen className="w-3.5 h-3.5" /> },
                { label: 'Daily Quest', stage: 'daily-quest' as const, icon: <CalendarClock className="w-3.5 h-3.5" /> },
                { label: 'Settings', stage: 'settings' as const, icon: <Settings className="w-3.5 h-3.5" /> },
              ].map((item) => (
                <Command.Item
                  key={item.stage}
                  value={item.label}
                  onSelect={() => {
                    setActiveStage(item.stage);
                    setCommandPaletteOpen(false);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#0F172A] aria-selected:bg-[#EFF6FF] aria-selected:text-[#1D4ED8] cursor-pointer"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Topics (Opens Overview)" className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] px-2 py-1">
              {TOPIC_NODES.map((topic) => (
                <Command.Item
                  key={topic.id}
                  value={`${topic.title} ${topic.semesterTag} ${topic.summary}`}
                  onSelect={() => jumpTopic(topic.id)}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs text-[#0F172A] aria-selected:bg-[#EFF6FF] aria-selected:text-[#1D4ED8] cursor-pointer"
                >
                  <span className="font-medium truncate">{topic.title}</span>
                  <span className="text-[10px] font-mono text-[#64748B] shrink-0">
                    {topic.kind === 'ml-target' ? 'ML Target' : 'Foundation'}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Session" className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] px-2 py-1">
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
