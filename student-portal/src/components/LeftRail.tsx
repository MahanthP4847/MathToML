'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  Home,
  LogOut,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Trash2,
  User,
} from 'lucide-react';
import { usePortal } from '@/context/PortalContext';
import { ActiveStage } from '@/types/portal';

export const PRIMARY_NAV_ITEMS: Array<{
  stage: ActiveStage;
  label: string;
  icon: React.ReactNode;
  testId: string;
}> = [
  { stage: 'home', label: 'Home', icon: <Home className="w-4 h-4" aria-hidden="true" />, testId: 'nav-home' },
  { stage: 'topics', label: 'Explore', icon: <Compass className="w-4 h-4" aria-hidden="true" />, testId: 'nav-explore' },
  {
    stage: 'my-learning',
    label: 'My Learning',
    icon: <GraduationCap className="w-4 h-4" aria-hidden="true" />,
    testId: 'nav-my-learning',
  },
];

function isExploreStage(stage: ActiveStage): boolean {
  return (
    stage === 'topics' ||
    stage === 'overview' ||
    stage === 'quiz1' ||
    stage === 'plan' ||
    stage === 'studio' ||
    stage === 'quiz2' ||
    stage === 'resources' ||
    stage === 'teaching-kit'
  );
}

export function ProfileMenu({ compact = false }: { compact?: boolean }) {
  const { state, logout, resetProgress, setActiveStage } = usePortal();
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const displayName = state.session?.name ?? 'Learner';
  const displayId = state.session?.studentId ?? 'Local';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'L';

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        setConfirmReset(false);
        triggerRef.current?.focus();
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setConfirmReset(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [open]);

  const closeMenu = () => {
    setOpen(false);
    setConfirmReset(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        data-testid={compact ? 'mobile-profile-menu-btn' : 'profile-menu-btn'}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setConfirmReset(false);
        }}
        className={`flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#2563EB] transition-colors cursor-pointer ${
          compact ? 'min-h-[36px] px-2.5 py-1' : 'w-full min-h-[44px] px-2.5 py-1.5 text-left'
        }`}
        aria-label="Open profile menu"
      >
        <div className="w-7 h-7 rounded-full bg-[#0B132B] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
          {initials}
        </div>
        {!compact && (
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-xs font-semibold text-[#0F172A] truncate">{displayName}</div>
            <div className="text-[10px] font-mono text-[#475569] truncate">{displayId}</div>
          </div>
        )}
        {compact && <User className="w-3.5 h-3.5 text-[#475569] sm:hidden" aria-hidden="true" />}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account and settings menu"
          data-testid="profile-menu-popover"
          className={`z-40 w-60 rounded-2xl bg-white border border-[#E2E8F0] shadow-lg p-1.5 space-y-0.5 ${
            compact ? 'absolute right-0 top-full mt-2' : 'absolute left-0 bottom-full mb-2'
          }`}
        >
          <div className="px-3 py-2 border-b border-[#F1F5F9]">
            <div className="text-xs font-semibold text-[#0B132B] truncate">{displayName}</div>
            <div className="text-[10px] font-mono text-[#64748B] truncate">{state.session?.email ?? displayId}</div>
          </div>

          <button
            type="button"
            role="menuitem"
            data-testid="profile-menu-goals"
            onClick={() => {
              closeMenu();
              setActiveStage('onboarding');
            }}
            className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0B132B] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
            <span>Personalize &amp; Goals</span>
          </button>

          <button
            type="button"
            role="menuitem"
            data-testid="profile-menu-settings"
            onClick={() => {
              closeMenu();
              setActiveStage('settings');
            }}
            className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0B132B] cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
            <span>Settings &amp; Privacy</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              role="menuitem"
              data-testid="profile-menu-reset"
              onClick={() => setConfirmReset(true)}
              className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs text-amber-800 hover:bg-amber-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="text-[11px] font-medium text-amber-950">Clear progress for this session?</div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="profile-menu-confirm-reset"
                  onClick={() => {
                    resetProgress();
                    closeMenu();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-[11px] text-[#334155] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="pt-1 mt-1 border-t border-[#F1F5F9] space-y-0.5">
            <button
              type="button"
              role="menuitem"
              data-testid="sign-out-btn"
              onClick={() => {
                closeMenu();
                logout(false);
              }}
              className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>

            <button
              type="button"
              role="menuitem"
              data-testid="profile-menu-wipe-signout"
              onClick={() => {
                closeMenu();
                logout(true);
              }}
              className="w-full min-h-[38px] flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[11px] text-[#475569] hover:bg-rose-50 hover:text-rose-800 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Shared Device: Wipe &amp; Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function LeftRail() {
  const {
    state,
    openExploreSection,
    setActiveStage,
    toggleSidebar,
  } = usePortal();

  const collapsed = state.sidebarCollapsed;

  const isNavActive = (stage: ActiveStage) => {
    if (stage === 'topics') {
      return isExploreStage(state.activeStage);
    }
    return state.activeStage === stage;
  };

  return (
    <aside
      aria-label="Primary navigation sidebar"
      className={`hidden md:flex sticky top-0 h-screen shrink-0 bg-white border-r border-[#E2E8F0] flex-col justify-between transition-all duration-200 select-none print:hidden ${
        collapsed ? 'w-[72px]' : 'w-[232px]'
      }`}
    >
      {/* Top Brand & Primary 3-Destination Navigation */}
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

        <nav aria-label="Main navigation" className="space-y-1">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isNavActive(item.stage);
            return (
              <button
                key={item.stage}
                type="button"
                data-testid={item.testId}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  if (item.stage === 'topics') openExploreSection('topics');
                  else setActiveStage(item.stage);
                }}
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
        </nav>
      </div>

      {/* Single Profile Menu at bottom */}
      <div className="p-3 border-t border-[#E2E8F0]">
        <ProfileMenu compact={collapsed} />
      </div>
    </aside>
  );
}

export function MobileBottomNav() {
  const { state, openExploreSection, setActiveStage } = usePortal();

  const isNavActive = (stage: ActiveStage) => {
    if (stage === 'topics') {
      return isExploreStage(state.activeStage);
    }
    return state.activeStage === stage;
  };

  return (
    <nav
      aria-label="Mobile navigation"
      data-testid="mobile-bottom-nav"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E2E8F0] px-2 py-1 grid grid-cols-3 gap-1 print:hidden"
    >
      {PRIMARY_NAV_ITEMS.map((item) => {
        const active = isNavActive(item.stage);
        return (
          <button
            key={item.stage}
            type="button"
            data-testid={`mobile-${item.testId}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              if (item.stage === 'topics') openExploreSection('topics');
              else setActiveStage(item.stage);
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium cursor-pointer ${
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
