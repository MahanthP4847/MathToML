'use client';

import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Command,
  Compass,
  GraduationCap,
  LayoutDashboard,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';

export function LeftRail() {
  const {
    state,
    setActiveView,
    setRole,
    openTopicStudio,
    openDiagnostic,
    setCommandPaletteOpen,
    toggleSidebar,
    resetDemoState,
    activeGapNodes,
  } = usePortal();

  const collapsed = state.sidebarCollapsed;
  const mlTargets = TOPIC_NODES.filter((n) => n.kind === 'ml-target');

  return (
    <aside
      className={`sticky top-0 h-screen shrink-0 bg-white border-r border-[#E2E8F0] flex flex-col justify-between transition-all duration-200 select-none print:hidden ${
        collapsed ? 'w-[68px]' : 'w-[248px]'
      }`}
    >
      {/* Top Brand & Navigation */}
      <div className="p-3 space-y-5">
        <div className="flex items-center justify-between px-1.5 pt-1">
          <button
            onClick={() => setActiveView('dashboard')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-7 h-7 rounded-lg bg-[#059669] text-white flex items-center justify-center text-xs font-semibold shrink-0">
              ▲
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <div className="text-[13px] font-semibold tracking-tight text-[#0F172A]">
                  MATH to ML <span className="text-[11px]">🔺️</span>
                </div>
                <div className="text-[11px] text-[#64748B]">Faculty Bridge Portal</div>
              </div>
            )}
          </button>
          <button
            onClick={toggleSidebar}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Cmd+K Search Trigger */}
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className={`w-full flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100/80 text-[#64748B] transition-colors ${
            collapsed ? 'px-2.5 py-2 justify-center' : 'px-2.5 py-1.5'
          }`}
          title="Search topics, math symbols, or jump (Cmd+K)"
        >
          <span className="flex items-center gap-2 text-xs">
            <Command className="w-3.5 h-3.5 text-[#64748B]" />
            {!collapsed && <span>Quick jump...</span>}
          </span>
          {!collapsed && (
            <kbd className="text-[10px] font-mono bg-white border border-[#E2E8F0] rounded px-1.5 py-0.5 text-[#64748B]">
              ⌘K
            </kbd>
          )}
        </button>

        {/* Core Views */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
              Workspace
            </div>
          )}
          <NavItem
            active={state.activeView === 'dashboard'}
            collapsed={collapsed}
            icon={<LayoutDashboard className="w-4 h-4" />}
            label="Student Dashboard"
            badge={activeGapNodes.length > 0 ? String(activeGapNodes.length) : undefined}
            badgeColor="amber"
            onClick={() => setActiveView('dashboard')}
          />
          <NavItem
            active={state.activeView === 'studio'}
            collapsed={collapsed}
            icon={<Compass className="w-4 h-4" />}
            label="Topic Studio"
            onClick={() => setActiveView('studio')}
          />
          <NavItem
            active={state.activeView === 'faculty'}
            collapsed={collapsed}
            icon={<GraduationCap className="w-4 h-4" />}
            label="Faculty Starter Kit"
            onClick={() => setActiveView('faculty')}
          />
        </div>

        {/* ML Modules */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
              Flagship Modules
            </div>
          )}
          {mlTargets.map((topic) => {
            const isSelected = state.activeView === 'studio' && state.selectedTopicId === topic.id;
            const mastery = state.nodeMastery[topic.id];
            return (
              <button
                key={topic.id}
                onClick={() => openTopicStudio(topic.id)}
                title={topic.title}
                className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                  isSelected
                    ? 'bg-emerald-50 text-[#059669] font-medium'
                    : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      mastery === 'solid'
                        ? 'bg-emerald-500'
                        : mastery === 'needs-refresh'
                        ? 'bg-amber-500'
                        : 'bg-slate-300'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{topic.shortTitle}</span>}
                </span>
                {!collapsed && topic.depth === 'preview' && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-[#64748B] font-medium">
                    Preview
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Quick Check Trigger */}
        {!collapsed && (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0F172A]">
              <Sparkles className="w-3.5 h-3.5 text-[#059669]" />
              5-Min Pre-Lecture Check
            </div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Calibrate prerequisite gaps before opening a module.
            </p>
            <button
              onClick={() => openDiagnostic('gradient-descent')}
              className="w-full py-1.5 px-2.5 rounded-md bg-[#059669] hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
            >
              Launch Quick Check
            </button>
          </div>
        )}
      </div>

      {/* Bottom Role Toggle & Student Metadata */}
      <div className="p-3 border-t border-[#E2E8F0] space-y-2.5">
        {!collapsed && (
          <div className="flex rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-0.5 text-[11px]">
            <button
              onClick={() => setRole('student')}
              className={`flex-1 py-1 rounded-md font-medium transition-colors ${
                state.role === 'student'
                  ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Student
            </button>
            <button
              onClick={() => setRole('faculty')}
              className={`flex-1 py-1 rounded-md font-medium transition-colors ${
                state.role === 'faculty'
                  ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Faculty
            </button>
          </div>
        )}

        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-full bg-emerald-100 text-[#059669] flex items-center justify-center text-[11px] font-semibold shrink-0">
              FC
            </div>
            {!collapsed && (
              <div className="truncate">
                <div className="text-xs font-medium text-[#0F172A] truncate">Faculty Preview</div>
                <div className="text-[10px] font-mono text-[#64748B] tabular-nums">DEMO-FACULTY</div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={resetDemoState}
              title="Reset local demo state"
              className="p-1.5 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

interface NavItemProps {
  active: boolean;
  collapsed: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: string;
  badgeColor?: 'amber' | 'indigo';
  onClick: () => void;
}

function NavItem({ active, collapsed, icon, label, badge, badgeColor = 'indigo', onClick }: NavItemProps) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors ${
        active
          ? 'bg-emerald-50/90 text-[#059669] font-medium border border-emerald-100'
          : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A] border border-transparent'
      }`}
    >
      <span className="flex items-center gap-2.5 truncate">
        {icon}
        {!collapsed && <span className="truncate">{label}</span>}
      </span>
      {!collapsed && badge && (
        <span
          className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-full font-medium ${
            badgeColor === 'amber'
              ? 'bg-amber-100 text-amber-800'
              : 'bg-emerald-100 text-[#059669]'
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
