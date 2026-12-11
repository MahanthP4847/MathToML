'use client';

import React from 'react';
import {
  BookOpen,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Command,
  Compass,
  GraduationCap,
  Home,
  LogOut,
  Settings,
} from 'lucide-react';
import { usePortal } from '@/context/PortalContext';
import { ActiveStage } from '@/types/portal';

const PRIMARY_NAV_ITEMS: Array<{
  stage: ActiveStage;
  label: string;
  icon: React.ReactNode;
  testId: string;
}> = [
  { stage: 'home', label: 'Home', icon: <Home className="w-4 h-4" aria-hidden="true" />, testId: 'nav-home' },
  { stage: 'topics', label: 'Explore', icon: <Compass className="w-4 h-4" aria-hidden="true" />, testId: 'nav-explore' },
  { stage: 'my-learning', label: 'My Learning', icon: <GraduationCap className="w-4 h-4" aria-hidden="true" />, testId: 'nav-my-learning' },
  { stage: 'resources', label: 'Resources', icon: <BookOpen className="w-4 h-4" aria-hidden="true" />, testId: 'nav-resources' },
  { stage: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" aria-hidden="true" />, testId: 'nav-settings' },
];

export function LeftRail() {
  const {
    state,
    logout,
    setActiveStage,
    setCommandPaletteOpen,
    toggleSidebar,
  } = usePortal();

  const collapsed = state.sidebarCollapsed;
  const displayName = state.session?.name ?? 'Student';
  const displayId = state.session?.studentId ?? 'Not signed in';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isNavActive = (stage: ActiveStage) => {
    if (stage === 'topics') {
      return (
        state.activeStage === 'topics' ||
        state.activeStage === 'overview' ||
        state.activeStage === 'quiz1' ||
        state.activeStage === 'plan' ||
        state.activeStage === 'studio' ||
        state.activeStage === 'quiz2'
      );
    }
    if (stage === 'resources') {
      return state.activeStage === 'resources' || state.activeStage === 'teaching-kit';
    }
    return state.activeStage === stage;
  };

  return (
    <aside
      aria-label="Primary navigation sidebar"
      className={`hidden md:flex sticky top-0 h-screen shrink-0 bg-white border-r border-[#E2E8F0] flex-col justify-between transition-all duration-200 select-none print:hidden ${
        collapsed ? 'w-[72px]' : 'w-[244px]'
      }`}
    >
      {/* Top Brand & Navigation */}
      <div className="p-3 space-y-5">
        <div className="flex items-center justify-between px-1.5 pt-1">
          <button
            type="button"
            onClick={() => setActiveStage('home')}
            className="flex items-center gap-2.5 text-left group cursor-pointer min-h-[40px]"
          >
            <div className="w-7 h-7 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center text-xs font-semibold shrink-0">
              M
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <div className="text-[13px] font-semibold tracking-tight text-[#0F172A]">
                  Math-to-ML
                </div>
                <div className="text-[11px] text-[#475569]">Bridge Portal</div>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-2 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Cmd+K Search Trigger */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className={`w-full min-h-[40px] flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F5F8FF] hover:bg-slate-100/80 text-[#475569] transition-colors cursor-pointer ${
            collapsed ? 'px-2.5 py-2 justify-center' : 'px-2.5 py-1.5'
          }`}
          aria-label="Search topics or math symbols (Command K)"
        >
          <span className="flex items-center gap-2 text-xs">
            <Command className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
            {!collapsed && <span>Search topics...</span>}
          </span>
          {!collapsed && (
            <kbd className="text-[10px] font-mono bg-white border border-[#E2E8F0] rounded px-1.5 py-0.5 text-[#475569]">
              ⌘K
            </kbd>
          )}
        </button>

        {/* Primary 5-Item Navigation */}
        <nav aria-label="Main navigation" className="space-y-1">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isNavActive(item.stage);
            return (
              <button
                key={item.stage}
                type="button"
                data-testid={item.testId}
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveStage(item.stage)}
                title={collapsed ? item.label : undefined}
                className={`w-full min-h-[44px] flex items-center gap-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  collapsed ? 'justify-center px-2' : 'px-3'
                } ${
                  active
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-blue-200 font-semibold'
                    : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] border border-transparent'
                }`}
              >
                {item.icon}
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-[#F1F5F9]">
            <button
              type="button"
              data-testid="nav-daily-quest"
              aria-current={state.activeStage === 'daily-quest' ? 'page' : undefined}
              onClick={() => setActiveStage('daily-quest')}
              title={collapsed ? 'Daily Quest' : undefined}
              className={`w-full min-h-[44px] flex items-center gap-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                collapsed ? 'justify-center px-2' : 'px-3'
              } ${
                state.activeStage === 'daily-quest'
                  ? 'bg-amber-50 text-amber-900 border border-amber-200 font-semibold'
                  : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] border border-transparent'
              }`}
            >
              <CalendarClock className="w-4 h-4" aria-hidden="true" />
              {!collapsed && <span className="truncate">Daily Quest</span>}
            </button>
          </div>
        </nav>
      </div>

      {/* Bottom Profile & Sign Out */}
      <div className="p-3 border-t border-[#E2E8F0] space-y-2">
        <div
          className={`flex items-center gap-2.5 px-1.5 py-1 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-[#0B132B] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="text-xs font-semibold text-[#0F172A] truncate">{displayName}</div>
              <div className="text-[10px] font-mono text-[#475569] truncate">{displayId}</div>
            </div>
          )}
        </div>

        <button
          type="button"
          data-testid="sign-out-btn"
          onClick={() => logout()}
          title={collapsed ? 'Sign Out' : undefined}
          className={`w-full min-h-[40px] flex items-center gap-2 rounded-lg text-xs font-medium text-[#475569] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer ${
            collapsed ? 'justify-center px-2' : 'px-2.5'
          }`}
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}

export function MobileBottomNav() {
  const { state, setActiveStage } = usePortal();

  const isNavActive = (stage: ActiveStage) => {
    if (stage === 'topics') {
      return (
        state.activeStage === 'topics' ||
        state.activeStage === 'overview' ||
        state.activeStage === 'quiz1' ||
        state.activeStage === 'plan' ||
        state.activeStage === 'studio' ||
        state.activeStage === 'quiz2'
      );
    }
    return state.activeStage === stage;
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E2E8F0] px-1 py-1 grid grid-cols-5 gap-0.5 print:hidden"
    >
      {PRIMARY_NAV_ITEMS.map((item) => {
        const active = isNavActive(item.stage);
        return (
          <button
            key={item.stage}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => setActiveStage(item.stage)}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium cursor-pointer ${
              active ? 'text-[#1D4ED8] bg-[#EFF6FF] font-semibold' : 'text-[#475569]'
            }`}
          >
            {item.icon}
            <span className="truncate max-w-full px-0.5">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
