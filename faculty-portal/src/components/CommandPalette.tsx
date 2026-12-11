'use client';

import React, { useState } from 'react';
import { Command } from 'cmdk';
import {
  Compass,
  GitBranch,
  GraduationCap,
  LayoutDashboard,
  Search,
  Sparkles,
} from 'lucide-react';
import { TOPIC_NODES } from '@/data/curriculum';
import { FACULTY_MAPPINGS } from '@/data/facultyMappings';
import { usePortal } from '@/context/PortalContext';

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveView,
    openTopicStudio,
    openDiagnostic,
    state,
  } = usePortal();
  const [search, setSearch] = useState('');

  if (!commandPaletteOpen) return null;

  const mlNodes = TOPIC_NODES.filter((n) => n.kind === 'ml-target');
  const mathNodes = TOPIC_NODES.filter((n) => n.kind === 'math-foundation');

  const closePalette = () => {
    setSearch('');
    setCommandPaletteOpen(false);
  };

  const closeAnd = (fn: () => void) => {
    closePalette();
    fn();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-slate-900/25 backdrop-blur-[2px]"
      onClick={closePalette}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white border border-[#E2E8F0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Palette" className="w-full">
          <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[#E2E8F0]">
            <Search className="w-4 h-4 text-[#64748B] shrink-0" />
            <Command.Input
              autoFocus
              value={search}
              onValueChange={setSearch}
              placeholder="Jump to ML module, math foundation node, diagnostic, or faculty glossary..."
              className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
            />
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B]">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[360px] overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs text-[#64748B]">
              No matching topics, math prerequisites, or symbols found.
            </Command.Empty>

            <Command.Group
              heading="Navigation & Quick Actions"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#64748B]"
            >
              <Command.Item
                onSelect={() => closeAnd(() => setActiveView('dashboard'))}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
              >
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Student Dashboard (3-Tier Bento Grid)
                </span>
                <span className="text-[11px] text-[#64748B]">View</span>
              </Command.Item>
              <Command.Item
                onSelect={() => closeAnd(() => setActiveView('studio'))}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
              >
                <span className="flex items-center gap-2.5">
                  <Compass className="w-3.5 h-3.5" />
                  Interactive Topic Studio
                </span>
                <span className="text-[11px] text-[#64748B]">Workspace</span>
              </Command.Item>
              <Command.Item
                onSelect={() => closeAnd(() => setActiveView('faculty'))}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
              >
                <span className="flex items-center gap-2.5">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Faculty Starter Kit & Confusion Heatmap
                </span>
                <span className="text-[11px] text-[#64748B]">Role View</span>
              </Command.Item>
              <Command.Item
                onSelect={() => closeAnd(() => openDiagnostic('gradient-descent'))}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#059669]" />
                  Take 5-Min Quick Check: Gradient Descent
                </span>
                <span className="text-[11px] text-[#059669] font-medium">Diagnostic</span>
              </Command.Item>
              <Command.Item
                onSelect={() => closeAnd(() => openDiagnostic('eigenvalues-pca'))}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#059669]" />
                  Take 5-Min Quick Check: Eigenvalues & PCA
                </span>
                <span className="text-[11px] text-[#059669] font-medium">Diagnostic</span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="AI/ML Modules"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#64748B]"
            >
              {mlNodes.map((node) => (
                <Command.Item
                  key={node.id}
                  value={`${node.title} ${node.semesterTag} ${node.summary}`}
                  onSelect={() => closeAnd(() => openTopicStudio(node.id))}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
                >
                  <span className="flex items-center gap-2.5">
                    <Compass className="w-3.5 h-3.5 text-[#059669]" />
                    <span>{node.title}</span>
                  </span>
                  <span className="text-[10px] text-[#64748B]">{node.depth === 'full' ? 'Full X-Ray' : 'Preview'}</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Foundational Math Nodes (Math Family Tree)"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#64748B]"
            >
              {mathNodes.map((node) => {
                const status = state.nodeMastery[node.id];
                return (
                  <Command.Item
                    key={node.id}
                    value={`${node.title} ${node.semesterTag} ${node.summary}`}
                    onSelect={() => closeAnd(() => openTopicStudio(node.id))}
                    className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
                  >
                    <span className="flex items-center gap-2.5">
                      <GitBranch className="w-3.5 h-3.5 text-[#64748B]" />
                      <span>{node.title}</span>
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        status === 'needs-refresh'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : status === 'solid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-[#64748B]'
                      }`}
                    >
                      {status === 'needs-refresh' ? 'Needs Refresh' : status === 'solid' ? 'Solid' : 'Unchecked'}
                    </span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group
              heading="Foundational Math ↔ ML Terminology Bridges"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#64748B]"
            >
              {FACULTY_MAPPINGS.map((row) => (
                <Command.Item
                  key={row.id}
                  value={`${row.sem1Term} ${row.mlTerm} ${row.plainBridge}`}
                  onSelect={() => closeAnd(() => openTopicStudio(row.topicId))}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
                >
                  <span className="truncate">
                    {row.sem1Term} → <span className="font-medium">{row.mlTerm}</span>
                  </span>
                  <span className="text-[10px] text-[#64748B] shrink-0 ml-2">{row.category}</span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
